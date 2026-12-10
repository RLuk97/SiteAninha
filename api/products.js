export const config = { runtime: 'nodejs' };
import { neon } from '@neondatabase/serverless';
import { requireAdmin } from './_lib/adminAuth.js';
import { ensureOrdersTable } from './_lib/orderSchema.js';
const sql = neon(process.env.DATABASE_URL);

const seedProducts = [
  { id: 'natura-ilia-ser', name: 'Natura Ilía Ser', description: 'Fragrância da linha Ilía Ser.', price: 140, category: 'perfumes', brand: 'Natura', image: 'https://production.na01.natura.com/on/demandware.static/-/Sites-natura-br-storefront-catalog/default/dw1cc72748/Produtos/NATBRA-102419_1.jpg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'natura-ilia-dual', name: 'Natura Ilía Dual', description: 'Fragrância da linha Ilía Dual.', price: 140, category: 'perfumes', brand: 'Natura', image: 'https://production.na01.natura.com/dw/image/v2/BFKR_PRD/on/demandware.static/-/Sites-natura-br-storefront-catalog/default/dw0ee674b0/produto-joia/background/desktop/231246.jpg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'natura-ilia-segredo', name: 'Natura Ilía Segredo', description: 'Fragrância da linha Ilía Segredo.', price: 140, category: 'perfumes', brand: 'Natura', image: 'https://production.na01.natura.com/on/demandware.static/-/Sites-natura-br-storefront-catalog/default/dw7f1fd8f7/Produtos/NATBRA-258114_1.jpg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'natura-ilia-completa', name: 'Natura Ilía Completa', description: 'Fragrância da linha Ilía Completa.', price: 150, category: 'perfumes', brand: 'Natura', image: 'https://down-br.img.susercontent.com/file/br-11134207-7r98o-lql7rb1veof39b', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'natura-ilia-plena', name: 'Natura Ilía Plena', description: 'Fragrância da linha Ilía Plena.', price: 150, category: 'perfumes', brand: 'Natura', image: 'https://americanas.vtexassets.com/arquivos/ids/8093130-768-auto/7515211899_1_xlarge.webp?quality=9&v=638752359734770000', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'natura-humor-primeiro', name: 'Natura Humor Primeiro', description: 'Fragrância da linha Natura Humor Primeiro.', price: 160, category: 'perfumes', brand: 'Natura', image: 'https://production.na01.natura.com/dw/image/v2/BFKR_PRD/on/demandware.static/-/Sites-natura-br-storefront-catalog/default/dw206fc33f/Produtos/NATBRA-86723_1.jpg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'natura-luna-rose', name: 'Natura Luna Rosé', description: 'Fragrância da linha Natura Luna Rosé.', price: 185, category: 'perfumes', brand: 'Natura', image: 'https://m.media-amazon.com/images/I/51lMixIpP+L._AC_SX679_.jpg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'natura-ekos-frescor-maracuja', name: 'Natura Ekos Frescor Maracujá', description: 'Fragrância fresca de maracujá da linha Natura Ekos.', price: 124.9, category: 'perfumes', brand: 'Natura', image: 'https://dcdn-us.mitiendanube.com/stores/002/066/913/products/copia-de-b50-sandstone-b70-smooth-taupe_20241121_191006_0000-c320a67fe7c58e334317322270153220-640-0.webp', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'natura-kaiak-oceano', name: 'Natura Kaiak Oceano', description: 'Fragrância da linha Natura Kaiak Oceano.', price: 150, category: 'perfumes', brand: 'Natura', image: 'https://down-br.img.susercontent.com/file/48b6d70f3ce590db39a2a1e395babec2', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'natura-nature-pula-pula', name: 'Natura Naturé Pula Pula', description: 'Colônia infantil Natura Naturé Pula Pula.', price: 80, category: 'colonias', brand: 'Natura', image: 'https://production.na01.natura.com/on/demandware.static/-/Sites-natura-br-storefront-catalog/default/dw8fe42d54/produto-joia/background/mobile/128758.jpg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'natura-nature-pique-pega', name: 'Natura Naturé Pique Pega', description: 'Colônia infantil Natura Naturé Pique Pega.', price: 80, category: 'colonias', brand: 'Natura', image: 'https://down-br.img.susercontent.com/file/br-11134207-7r98o-mbg63nc0jvjse0', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'avon-petit-attitude-lavande', name: 'Avon Petit Attitude Lavande', description: 'Fragrância da linha Avon Petit Attitude Lavande.', price: 64, category: 'colonias', brand: 'Avon', image: 'https://a-static.mlcdn.com.br/420x420/perfume-petit-lavande-avon-feminino-50ml-original-lacrado-natura/vitalitystorebr/40024/c7e56efcb944e5f71f5c513028966bdc.jpeg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'natura-tododia-algodao', name: 'Natura Tododia Algodão', description: 'Produto de cuidado corporal Natura Tododia Algodão.', price: 87.9, category: 'corpo', brand: 'Natura', image: 'https://production.na01.natura.com/on/demandware.static/-/Sites-natura-pe-storefront-catalog/default/dweeff2eea/products/NATPER-72221_1.jpg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'natura-tododia-maca-caramelada-baunilha', name: 'Natura Tododia Maçã Caramelada e Baunilha', description: 'Produto de cuidado corporal Natura Tododia Maçã Caramelada e Baunilha.', price: 90, category: 'corpo', brand: 'Natura', image: 'https://production.na01.natura.com/on/demandware.static/-/Sites-natura-br-storefront-catalog/default/dwa5b12817/NATBRA-181013_1.jpg?q=80&sw=300', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'natura-tododia-morango-baunilha-dourada', name: 'Natura Tododia Morango e Baunilha Dourada', description: 'Produto de cuidado corporal Natura Tododia Morango e Baunilha Dourada.', price: 87.9, category: 'corpo', brand: 'Natura', image: 'https://production.na01.natura.com/on/demandware.static/-/Sites-natura-br-storefront-catalog/default/dw3c33553d/Produtos/NATBRA-205937_1.jpg?q=80&sw=300', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'avon-aquavibe-pitanga-1l', name: 'Avon Aquavibe Pitanga 1L', description: 'Body splash Avon Aquavibe Pitanga, embalagem de 1 litro.', price: 80, category: 'colonias', brand: 'Avon', image: 'assets/images/aquavibe-pitanga.svg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'avon-aquavibe-lavanda-1l', name: 'Avon Aquavibe Lavanda 1L', description: 'Body splash Avon Aquavibe Lavanda, embalagem de 1 litro.', price: 80, category: 'colonias', brand: 'Avon', image: 'assets/images/aquavibe-lavanda.svg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'avon-aquavibe-baby-smell-1l', name: 'Avon Aquavibe Baby Smell 1L', description: 'Body splash Avon Aquavibe Baby Smell, embalagem de 1 litro.', price: 80, category: 'colonias', brand: 'Avon', image: 'assets/images/aquavibe-baby-smell.svg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'avon-aquavibe-pretty-blue-250ml', name: 'Avon Aquavibe Pretty Blue 250ml', description: 'Body splash Avon Aquavibe Pretty Blue, embalagem de 250 ml.', price: 35, category: 'colonias', brand: 'Avon', image: 'assets/images/aquavibe-pretty-blue.svg', stock: 2, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'avon-aquavibe-jabuticaba-250ml', name: 'Avon Aquavibe Jabuticaba 250ml', description: 'Body splash Avon Aquavibe Jabuticaba, embalagem de 250 ml.', price: 35, category: 'colonias', brand: 'Avon', image: 'assets/images/aquavibe-jabuticaba.svg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'avon-aquavibe-lavanda-250ml', name: 'Avon Aquavibe Lavanda 250ml', description: 'Body splash Avon Aquavibe Lavanda, embalagem de 250 ml.', price: 35, category: 'colonias', brand: 'Avon', image: 'assets/images/aquavibe-lavanda.svg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
  { id: 'avon-aquavibe-baby-smell-250ml', name: 'Avon Aquavibe Baby Smell 250ml', description: 'Body splash Avon Aquavibe Baby Smell, embalagem de 250 ml.', price: 35, category: 'colonias', brand: 'Avon', image: 'assets/images/aquavibe-baby-smell.svg', stock: 1, isAvailable: true, createdAt: Date.now(), updatedAt: Date.now() },
];

async function ensureTable() {
  await sql`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price NUMERIC NOT NULL,
      stock INTEGER NOT NULL,
      category TEXT NOT NULL,
      brand TEXT NOT NULL,
      image TEXT NOT NULL,
      is_available BOOLEAN NOT NULL,
      created_at BIGINT NOT NULL,
      updated_at BIGINT NOT NULL
    )
  `;
}

function normalizeRows(result) {
  const rows = Array.isArray(result) ? result : result?.rows;
  if (!Array.isArray(rows)) throw new Error('Unexpected query result');
  return rows;
}

async function selectProducts() {
  const result = await sql`
    SELECT
      product.id,
      product.name,
      product.description,
      product.price,
      product.stock AS "physicalStock",
      GREATEST(
        product.stock - COALESCE(SUM((item->>'quantity')::INTEGER), 0),
        0
      )::INTEGER AS stock,
      COALESCE(SUM((item->>'quantity')::INTEGER), 0)::INTEGER AS "reservedStock",
      product.category,
      product.brand,
      product.image,
      (
        product.is_available
        AND product.stock - COALESCE(SUM((item->>'quantity')::INTEGER), 0) > 0
      ) AS "isAvailable",
      product.created_at AS "createdAt",
      product.updated_at AS "updatedAt"
    FROM products AS product
    LEFT JOIN order_stock_reservations AS reservation
      ON reservation.status = 'active' AND reservation.expires_at > ${Date.now()}
    LEFT JOIN orders AS reserved_order
      ON reserved_order.id = reservation.order_id AND reserved_order.status = 'received'
    LEFT JOIN LATERAL jsonb_array_elements(
      CASE WHEN reserved_order.id IS NULL THEN '[]'::jsonb ELSE reservation.items END
    ) AS item ON item->>'productId' = product.id
    GROUP BY product.id
    ORDER BY product.created_at DESC
  `;
  return normalizeRows(result);
}

async function listProducts() {
  await ensureTable();
  await ensureOrdersTable(sql);
  const rows = await selectProducts();
  if (rows.length === 0) {
    for (const p of seedProducts) {
      await sql`
        INSERT INTO products (id, name, description, price, stock, category, brand, image, is_available, created_at, updated_at)
        VALUES (${p.id}, ${p.name}, ${p.description}, ${p.price}, ${p.stock}, ${p.category}, ${p.brand}, ${p.image}, ${p.isAvailable}, ${p.createdAt}, ${p.updatedAt})
        ON CONFLICT (id) DO NOTHING
      `;
    }
    return selectProducts();
  }

  await sql`
    DELETE FROM products
    WHERE id IN ('1', '2', '3', '4', '5', '6', '7', '8')
  `;
  for (const p of seedProducts) {
    await sql`
      INSERT INTO products (id, name, description, price, stock, category, brand, image, is_available, created_at, updated_at)
      VALUES (${p.id}, ${p.name}, ${p.description}, ${p.price}, ${p.stock}, ${p.category}, ${p.brand}, ${p.image}, ${p.isAvailable}, ${p.createdAt}, ${p.updatedAt})
      ON CONFLICT (id) DO NOTHING
    `;
  }
  return selectProducts();
}

function parseJson(req) {
  if (req.body !== undefined) {
    try {
      if (typeof req.body === 'string') {
        return Promise.resolve(req.body ? JSON.parse(req.body) : {});
      }
      if (Buffer.isBuffer(req.body)) {
        return Promise.resolve(req.body.length ? JSON.parse(req.body.toString('utf8')) : {});
      }
      return Promise.resolve(req.body || {});
    } catch (error) {
      return Promise.reject(error);
    }
  }

  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      try {
        const s = Buffer.concat(chunks).toString('utf8');
        resolve(s ? JSON.parse(s) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

export default async function handler(req, res) {
  const method = req.method;
  if (method === 'GET') {
    const items = await listProducts();
    res.status(200).json({ ok: true, items });
    return;
  }
  if (method === 'POST') {
    if (!requireAdmin(req, res)) return;
    try {
      const data = await parseJson(req);
      const required = ['name', 'description', 'price', 'stock', 'category', 'brand', 'image', 'isAvailable'];
      for (const key of required) {
        if (data[key] === undefined || data[key] === null) {
          res.status(400).json({ ok: false, message: `Campo obrigatório: ${key}` });
          return;
        }
      }
      await ensureTable();
      const newItem = {
        id: Date.now().toString(),
        name: data.name,
        description: data.description,
        price: data.price,
        stock: data.stock,
        category: data.category,
        brand: data.brand,
        image: data.image,
        isAvailable: !!data.isAvailable,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await sql`
        INSERT INTO products (id, name, description, price, stock, category, brand, image, is_available, created_at, updated_at)
        VALUES (${newItem.id}, ${newItem.name}, ${newItem.description}, ${newItem.price}, ${newItem.stock}, ${newItem.category}, ${newItem.brand}, ${newItem.image}, ${newItem.isAvailable}, ${newItem.createdAt}, ${newItem.updatedAt})
      `;
      res.status(201).json({
        ok: true,
        item: {
          ...newItem,
          physicalStock: newItem.stock,
          stock: Math.max(0, newItem.stock),
          reservedStock: 0,
          isAvailable: newItem.isAvailable && newItem.stock > 0,
        },
      });
      return;
    } catch {
      res.status(500).json({ ok: false, message: 'Falha ao criar produto' });
      return;
    }
  }
  if (method === 'PUT') {
    if (!requireAdmin(req, res)) return;
    const id = req.query?.id;
    if (!id) {
      res.status(400).json({ ok: false, message: 'ID do produto obrigatório' });
      return;
    }
    try {
      const data = await parseJson(req);
      await ensureTable();
      await ensureOrdersTable(sql);
      const updatedAt = Date.now();
      const result = await sql`
        WITH reservation_totals AS (
          SELECT COALESCE(SUM((item->>'quantity')::INTEGER), 0) AS reserved
          FROM order_stock_reservations AS reservation
          JOIN orders AS reserved_order ON reserved_order.id = reservation.order_id
          CROSS JOIN LATERAL jsonb_array_elements(reservation.items) AS item
          WHERE reservation.status = 'active'
            AND reservation.expires_at > ${updatedAt}
            AND reserved_order.status = 'received'
            AND item->>'productId' = ${id}
        )
        UPDATE products AS product SET
          name = ${data.name},
          description = ${data.description},
          price = ${data.price},
          stock = ${data.stock},
          category = ${data.category},
          brand = ${data.brand},
          image = ${data.image},
          is_available = CASE
            WHEN ${data.stock} <= reservation_totals.reserved AND ${!!data.isAvailable} = FALSE
              THEN product.is_available
            ELSE ${!!data.isAvailable}
          END,
          updated_at = ${updatedAt}
        FROM reservation_totals
        WHERE product.id = ${id}
          AND ${data.stock} >= reservation_totals.reserved
        RETURNING
          product.id,
          product.name,
          product.description,
          product.price,
          product.stock AS "physicalStock",
          GREATEST(product.stock - reservation_totals.reserved, 0)::INTEGER AS stock,
          reservation_totals.reserved::INTEGER AS "reservedStock",
          product.category,
          product.brand,
          product.image,
          (
            product.is_available
            AND product.stock - reservation_totals.reserved > 0
          ) AS "isAvailable",
          product.created_at AS "createdAt",
          product.updated_at AS "updatedAt"
      `;
      const rows = normalizeRows(result);
      if (!rows.length) {
        const existing = await sql`SELECT id FROM products WHERE id = ${id} LIMIT 1`;
        if (!normalizeRows(existing).length) {
          res.status(404).json({ ok: false, message: 'Produto não encontrado' });
          return;
        }
        res.status(409).json({
          ok: false,
          message: 'O estoque não pode ser reduzido abaixo da quantidade reservada em pedidos pendentes.',
        });
        return;
      }
      res.status(200).json({ ok: true, item: rows[0] });
      return;
    } catch (error) {
      console.error('Failed to update product', error);
      res.status(500).json({
        ok: false,
        message: 'Falha ao atualizar produto',
        code: error?.code || error?.name || 'UnknownError',
      });
      return;
    }
  }
  if (method === 'DELETE') {
    if (!requireAdmin(req, res)) return;
    const id = req.query?.id;
    if (!id) {
      res.status(400).json({ ok: false, message: 'ID do produto obrigatório' });
      return;
    }
    try {
      await ensureTable();
      await ensureOrdersTable(sql);
      const result = await sql`
        DELETE FROM products
        WHERE id = ${id}
          AND NOT EXISTS (
            SELECT 1
            FROM order_stock_reservations AS reservation
            JOIN orders AS reserved_order ON reserved_order.id = reservation.order_id
            CROSS JOIN LATERAL jsonb_array_elements(reservation.items) AS item
            WHERE item->>'productId' = products.id
              AND reserved_order.status <> 'cancelled'
              AND (
                reservation.status = 'committed'
                OR (reservation.status = 'active'
                  AND reservation.expires_at > ${Date.now()})
              )
          )
        RETURNING id
      `;
      const rows = normalizeRows(result);
      if (!rows.length) {
        const existing = await sql`SELECT id FROM products WHERE id = ${id} LIMIT 1`;
        if (!normalizeRows(existing).length) {
          res.status(404).json({ ok: false, message: 'Produto não encontrado' });
          return;
        }
        res.status(409).json({
          ok: false,
          message: 'Não é possível excluir um produto vinculado a pedidos reservados ou confirmados.',
        });
        return;
      }
      res.status(200).json({ ok: true });
      return;
    } catch (error) {
      console.error('Failed to delete product', error);
      res.status(500).json({
        ok: false,
        message: 'Falha ao excluir produto',
        code: error?.code || error?.name || 'UnknownError',
      });
      return;
    }
  }
  res.status(405).json({ ok: false, message: 'Método não permitido' });
}
