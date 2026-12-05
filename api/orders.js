export const config = { runtime: 'nodejs' };
import { randomBytes, randomUUID } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { hasValidOrigin, requireAdmin } from './_lib/adminAuth.js';
import { calculateOrderTotals, validateCreateOrder } from './_lib/orderValidation.js';

const sql = neon(process.env.DATABASE_URL);
const ORDER_STATUSES = new Set([
  'received',
  'confirmed',
  'preparing',
  'out_for_delivery',
  'delivered',
  'cancelled',
]);
const ORDER_PAGE_SIZE = 100;
const ORDER_ID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function normalizeRows(result) {
  const rows = Array.isArray(result) ? result : result?.rows;
  if (!Array.isArray(rows)) throw new Error('Unexpected query result');
  return rows;
}

function normalizeOrder(row) {
  return {
    ...row,
    items: typeof row.items === 'string' ? JSON.parse(row.items) : row.items,
  };
}

function parseOrderCursor(value) {
  if (value === undefined) return { ok: true, cursor: null };
  if (typeof value !== 'string' || value.length > 200) return { ok: false };

  try {
    if (Buffer.from(value, 'base64url').toString('base64url') !== value) return { ok: false };
    const parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    const createdAt = Number(parsed?.createdAt);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)
      || !Number.isSafeInteger(createdAt) || createdAt < 0
      || typeof parsed.id !== 'string' || !ORDER_ID_PATTERN.test(parsed.id)) {
      return { ok: false };
    }
    return { ok: true, cursor: { createdAt, id: parsed.id } };
  } catch {
    return { ok: false };
  }
}

function encodeOrderCursor(order) {
  return Buffer.from(JSON.stringify({
    createdAt: Number(order.createdAt),
    id: order.id,
  })).toString('base64url');
}

async function ensureOrdersTable() {
  await sql`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL UNIQUE,
      order_number TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      address_number TEXT NOT NULL,
      complement TEXT NOT NULL DEFAULT '',
      payment_method TEXT NOT NULL CHECK (payment_method IN ('pix', 'dinheiro', 'cartao')),
      items JSONB NOT NULL,
      subtotal NUMERIC NOT NULL,
      delivery_fee NUMERIC NOT NULL,
      total NUMERIC NOT NULL,
      latitude DOUBLE PRECISION,
      longitude DOUBLE PRECISION,
      status TEXT NOT NULL CHECK (status IN ('received', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')),
      consent_at BIGINT NOT NULL,
      consent_version TEXT NOT NULL,
      created_at BIGINT NOT NULL,
      updated_at BIGINT NOT NULL
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders (created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS orders_created_at_id_idx ON orders (created_at DESC, id DESC)`;
}

async function findOrderByRequestId(requestId) {
  const result = await sql`
    SELECT
      id,
      order_number AS "orderNumber",
      customer_name AS "customerName",
      customer_phone AS "customerPhone",
      postal_code AS "postalCode",
      delivery_address AS address,
      address_number AS "addressNumber",
      complement,
      payment_method AS "paymentMethod",
      items,
      subtotal,
      delivery_fee AS "deliveryFee",
      total,
      latitude,
      longitude,
      status,
      consent_at AS "consentAt",
      created_at AS "createdAt",
      updated_at AS "updatedAt"
    FROM orders
    WHERE request_id = ${requestId}
    LIMIT 1
  `;
  const rows = normalizeRows(result);
  return rows[0] ? normalizeOrder(rows[0]) : null;
}

async function findProducts(cartItems) {
  const items = [];
  for (const cartItem of cartItems) {
    const result = await sql`
      SELECT id, name, brand, price, stock, is_available AS "isAvailable"
      FROM products
      WHERE id = ${cartItem.productId}
      LIMIT 1
    `;
    const rows = normalizeRows(result);
    const product = rows[0];
    if (!product || !product.isAvailable || Number(product.stock) < cartItem.quantity) {
      return { ok: false, message: 'Um produto do pedido não está mais disponível na quantidade escolhida.' };
    }

    const unitPrice = Number(product.price);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new Error(`Invalid product price for ${product.id}`);
    }
    items.push({
      productId: product.id,
      name: product.name,
      brand: product.brand,
      quantity: cartItem.quantity,
      unitPrice,
      lineTotal: Math.round(unitPrice * 100) * cartItem.quantity / 100,
    });
  }
  return { ok: true, items };
}

async function createOrder(data) {
  await ensureOrdersTable();

  const existingOrder = await findOrderByRequestId(data.requestId);
  if (existingOrder) return { order: existingOrder, created: false };

  const productResult = await findProducts(data.items);
  if (!productResult.ok) return productResult;

  const totals = calculateOrderTotals(productResult.items);
  const now = Date.now();
  const order = {
    id: randomUUID(),
    requestId: data.requestId,
    orderNumber: `LE-${new Date(now).getFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`,
    customerName: data.customerName,
    customerPhone: data.customerPhone,
    postalCode: data.postalCode,
    address: data.address,
    addressNumber: data.addressNumber,
    complement: data.complement,
    paymentMethod: data.paymentMethod,
    items: productResult.items,
    ...totals,
    latitude: data.latitude,
    longitude: data.longitude,
    status: 'received',
    consentAt: now,
    consentVersion: 'orders-v1',
    createdAt: now,
    updatedAt: now,
  };

  const result = await sql`
    INSERT INTO orders (
      id, request_id, order_number, customer_name, customer_phone, postal_code,
      delivery_address, address_number, complement, payment_method, items,
      subtotal, delivery_fee, total, latitude, longitude, status, consent_at,
      consent_version, created_at, updated_at
    )
    VALUES (
      ${order.id}, ${order.requestId}, ${order.orderNumber}, ${order.customerName},
      ${order.customerPhone}, ${order.postalCode}, ${order.address}, ${order.addressNumber},
      ${order.complement}, ${order.paymentMethod}, ${JSON.stringify(order.items)}::jsonb,
      ${order.subtotal}, ${order.deliveryFee}, ${order.total}, ${order.latitude},
      ${order.longitude}, ${order.status}, ${order.consentAt}, ${order.consentVersion},
      ${order.createdAt}, ${order.updatedAt}
    )
    RETURNING
      id,
      order_number AS "orderNumber",
      customer_name AS "customerName",
      customer_phone AS "customerPhone",
      postal_code AS "postalCode",
      delivery_address AS address,
      address_number AS "addressNumber",
      complement,
      payment_method AS "paymentMethod",
      items,
      subtotal,
      delivery_fee AS "deliveryFee",
      total,
      latitude,
      longitude,
      status,
      consent_at AS "consentAt",
      created_at AS "createdAt",
      updated_at AS "updatedAt"
  `;
  const rows = normalizeRows(result);
  if (!rows[0]) throw new Error('Order insert did not return a row');
  return { order: normalizeOrder(rows[0]), created: true };
}

async function listOrders(cursor) {
  await ensureOrdersTable();
  const result = await sql`
    SELECT
      id,
      order_number AS "orderNumber",
      customer_name AS "customerName",
      customer_phone AS "customerPhone",
      postal_code AS "postalCode",
      delivery_address AS address,
      address_number AS "addressNumber",
      complement,
      payment_method AS "paymentMethod",
      items,
      subtotal,
      delivery_fee AS "deliveryFee",
      total,
      latitude,
      longitude,
      status,
      consent_at AS "consentAt",
      created_at AS "createdAt",
      updated_at AS "updatedAt"
    FROM orders
    WHERE (
      ${cursor === null}
      OR (created_at, id) < (${cursor?.createdAt ?? 0}::bigint, ${cursor?.id ?? ''}::text)
    )
    ORDER BY created_at DESC, id DESC
    LIMIT ${ORDER_PAGE_SIZE + 1}
  `;
  const rows = normalizeRows(result);
  const hasMore = rows.length > ORDER_PAGE_SIZE;
  const items = rows.slice(0, ORDER_PAGE_SIZE).map(normalizeOrder);
  return {
    items,
    hasMore,
    nextCursor: hasMore ? encodeOrderCursor(items[items.length - 1]) : null,
  };
}

export default async function handler(req, res) {
  if (req.method === 'POST') {
    if (!hasValidOrigin(req)) {
      res.status(403).json({ ok: false, message: 'Origem da requisição não autorizada.' });
      return;
    }

    let body = req.body || {};
    try {
      if (typeof body === 'string') body = body ? JSON.parse(body) : {};
      if (Buffer.isBuffer(body)) body = body.length ? JSON.parse(body.toString('utf8')) : {};
    } catch {
      res.status(400).json({ ok: false, message: 'Corpo da requisição inválido.' });
      return;
    }

    const validation = validateCreateOrder(body);
    if (!validation.ok) {
      res.status(400).json({ ok: false, message: validation.message });
      return;
    }

    try {
      const result = await createOrder(validation.value);
      if (!result.order) {
        res.status(409).json({ ok: false, message: result.message });
        return;
      }
      res.setHeader('Cache-Control', 'no-store');
      res.status(result.created ? 201 : 200).json({ ok: true, order: result.order });
    } catch (error) {
      if (error?.code === '23505') {
        try {
          const existingOrder = await findOrderByRequestId(validation.value.requestId);
          if (existingOrder) {
            res.setHeader('Cache-Control', 'no-store');
            res.status(200).json({ ok: true, order: existingOrder });
            return;
          }
        } catch (lookupError) {
          console.error('Failed to resolve duplicate order request', lookupError);
        }
      }
      console.error('Failed to create order', error);
      res.status(500).json({ ok: false, message: 'Não foi possível registrar o pedido. Tente novamente.' });
    }
    return;
  }

  if (req.method === 'GET') {
    if (!requireAdmin(req, res)) return;
    const parsedCursor = parseOrderCursor(req.query?.cursor);
    if (!parsedCursor.ok) {
      res.status(400).json({ ok: false, message: 'Cursor de paginação inválido.' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    try {
      const page = await listOrders(parsedCursor.cursor);
      res.status(200).json({ ok: true, ...page });
    } catch (error) {
      console.error('Failed to list orders', error);
      res.status(500).json({ ok: false, message: 'Não foi possível carregar os pedidos.' });
    }
    return;
  }

  if (req.method === 'PATCH') {
    if (!requireAdmin(req, res)) return;
    const id = typeof req.query?.id === 'string' ? req.query.id : '';
    if (!id) {
      res.status(400).json({ ok: false, message: 'ID do pedido obrigatório.' });
      return;
    }

    let body = req.body || {};
    try {
      if (typeof body === 'string') body = body ? JSON.parse(body) : {};
      if (Buffer.isBuffer(body)) body = body.length ? JSON.parse(body.toString('utf8')) : {};
    } catch {
      res.status(400).json({ ok: false, message: 'Corpo da requisição inválido.' });
      return;
    }
    if (!ORDER_STATUSES.has(body.status)) {
      res.status(400).json({ ok: false, message: 'Status do pedido inválido.' });
      return;
    }

    try {
      await ensureOrdersTable();
      const result = await sql`
        UPDATE orders
        SET status = ${body.status}, updated_at = ${Date.now()}
        WHERE id = ${id}
        RETURNING
          id,
          order_number AS "orderNumber",
          customer_name AS "customerName",
          customer_phone AS "customerPhone",
          postal_code AS "postalCode",
          delivery_address AS address,
          address_number AS "addressNumber",
          complement,
          payment_method AS "paymentMethod",
          items,
          subtotal,
          delivery_fee AS "deliveryFee",
          total,
          latitude,
          longitude,
          status,
          consent_at AS "consentAt",
          created_at AS "createdAt",
          updated_at AS "updatedAt"
      `;
      const rows = normalizeRows(result);
      if (!rows[0]) {
        res.status(404).json({ ok: false, message: 'Pedido não encontrado.' });
        return;
      }
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json({ ok: true, item: normalizeOrder(rows[0]) });
    } catch (error) {
      console.error('Failed to update order status', error);
      res.status(500).json({ ok: false, message: 'Não foi possível atualizar o pedido.' });
    }
    return;
  }

  if (req.method === 'DELETE') {
    if (!requireAdmin(req, res)) return;
    const id = typeof req.query?.id === 'string' ? req.query.id : '';
    if (!id) {
      res.status(400).json({ ok: false, message: 'ID do pedido obrigatório.' });
      return;
    }

    try {
      await ensureOrdersTable();
      const result = await sql`
        DELETE FROM orders
        WHERE id = ${id}
        RETURNING id
      `;
      const rows = normalizeRows(result);
      if (!rows.length) {
        res.status(404).json({ ok: false, message: 'Pedido não encontrado.' });
        return;
      }
      res.status(200).json({ ok: true });
    } catch (error) {
      console.error('Failed to delete order', error);
      res.status(500).json({ ok: false, message: 'Não foi possível excluir o pedido.' });
    }
    return;
  }

  res.status(405).json({ ok: false, message: 'Método não permitido.' });
}
