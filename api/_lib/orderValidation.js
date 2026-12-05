const PAYMENT_METHODS = new Set(['pix', 'dinheiro', 'cartao']);
const ORDER_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isText(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength;
}

export function validateCreateOrder(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, message: 'Dados do pedido inválidos.' };
  }
  if (!ORDER_ID_PATTERN.test(data.requestId || '')) {
    return { ok: false, message: 'Identificador do pedido inválido.' };
  }
  if (data.consent !== true) {
    return { ok: false, message: 'É necessário autorizar o uso dos dados para processar o pedido.' };
  }
  if (!isText(data.customerName, 100)) {
    return { ok: false, message: 'Informe um nome válido.' };
  }
  if (!isText(data.customerPhone, 30) || data.customerPhone.replace(/\D/g, '').length < 8
    || data.customerPhone.replace(/\D/g, '').length > 15) {
    return { ok: false, message: 'Informe um telefone válido.' };
  }
  const postalCode = typeof data.postalCode === 'string' ? data.postalCode.replace(/\D/g, '') : '';
  if (!/^\d{8}$/.test(postalCode)) {
    return { ok: false, message: 'Informe um CEP válido.' };
  }
  if (!isText(data.address, 200) || !isText(data.addressNumber, 30)) {
    return { ok: false, message: 'Informe o endereço e o número.' };
  }
  if (typeof data.complement !== 'string' || data.complement.trim().length > 100) {
    return { ok: false, message: 'O complemento do endereço é inválido.' };
  }
  if (!PAYMENT_METHODS.has(data.paymentMethod)) {
    return { ok: false, message: 'Forma de pagamento inválida.' };
  }
  if (!Array.isArray(data.items) || data.items.length < 1 || data.items.length > 30) {
    return { ok: false, message: 'O pedido deve conter entre 1 e 30 produtos.' };
  }

  const productIds = new Set();
  const items = [];
  for (const item of data.items) {
    if (!item || typeof item !== 'object' || !isText(item.productId, 100)
      || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
      return { ok: false, message: 'Um ou mais produtos do pedido são inválidos.' };
    }
    const productId = item.productId.trim();
    if (productIds.has(productId)) {
      return { ok: false, message: 'O pedido contém produtos repetidos.' };
    }
    productIds.add(productId);
    items.push({ productId, quantity: item.quantity });
  }

  const hasLatitude = data.latitude !== null && data.latitude !== undefined;
  const hasLongitude = data.longitude !== null && data.longitude !== undefined;
  if (hasLatitude !== hasLongitude) {
    return { ok: false, message: 'As coordenadas de localização estão incompletas.' };
  }
  const latitude = hasLatitude ? Number(data.latitude) : null;
  const longitude = hasLongitude ? Number(data.longitude) : null;
  if (hasLatitude && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
    || !Number.isFinite(longitude) || longitude < -180 || longitude > 180)) {
    return { ok: false, message: 'As coordenadas de localização são inválidas.' };
  }

  return {
    ok: true,
    value: {
      requestId: data.requestId.toLowerCase(),
      customerName: data.customerName.trim(),
      customerPhone: data.customerPhone.trim(),
      postalCode,
      address: data.address.trim(),
      addressNumber: data.addressNumber.trim(),
      complement: data.complement.trim(),
      paymentMethod: data.paymentMethod,
      items,
      latitude,
      longitude,
    },
  };
}

export function calculateOrderTotals(items, deliveryFee = 15, freeDeliveryThreshold = 200) {
  const subtotalCents = items.reduce(
    (total, item) => total + Math.round(Number(item.unitPrice) * 100) * item.quantity,
    0,
  );
  const deliveryFeeCents = subtotalCents >= Math.round(freeDeliveryThreshold * 100)
    ? 0
    : Math.round(deliveryFee * 100);

  return {
    subtotal: subtotalCents / 100,
    deliveryFee: deliveryFeeCents / 100,
    total: (subtotalCents + deliveryFeeCents) / 100,
  };
}
