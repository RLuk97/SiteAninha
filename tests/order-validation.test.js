import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateOrderTotals, validateCreateOrder } from '../api/_lib/orderValidation.js';

const validPayload = {
  requestId: '4b9e6d5f-0fa3-4f66-87d1-92d7847081f3',
  consent: true,
  customerName: 'Cliente',
  customerPhone: '(92) 99999-1234',
  postalCode: '69000-000',
  address: 'Rua das Flores, Manaus',
  addressNumber: '10',
  complement: '',
  paymentMethod: 'pix',
  items: [{ productId: 'produto-1', quantity: 1 }],
  latitude: null,
  longitude: null,
};

test('validates checkout data and normalizes CEP and product IDs', () => {
  const result = validateCreateOrder(validPayload);

  assert.equal(result.ok, true);
  assert.equal(result.value.postalCode, '69000000');
  assert.deepEqual(result.value.items, [{ productId: 'produto-1', quantity: 1 }]);
  assert.equal(result.value.latitude, null);
});

test('requires explicit consent and valid customer and item data', () => {
  assert.equal(validateCreateOrder({ ...validPayload, consent: false }).ok, false);
  assert.equal(validateCreateOrder({ ...validPayload, customerName: '' }).ok, false);
  assert.equal(validateCreateOrder({ ...validPayload, items: [{ productId: 'produto-1', quantity: 0 }] }).ok, false);
});

test('accepts GPS coordinates only as a valid complete pair', () => {
  assert.equal(validateCreateOrder({ ...validPayload, latitude: -3.1, longitude: -60.0 }).ok, true);
  assert.equal(validateCreateOrder({ ...validPayload, latitude: -3.1 }).ok, false);
  assert.equal(validateCreateOrder({ ...validPayload, latitude: 91, longitude: 0 }).ok, false);
});

test('calculates totals from server-side prices using cents', () => {
  assert.deepEqual(
    calculateOrderTotals([
      { unitPrice: 26.9, quantity: 1 },
      { unitPrice: 17.9, quantity: 2 },
    ]),
    { subtotal: 62.7, deliveryFee: 15, total: 77.7 },
  );
  assert.deepEqual(
    calculateOrderTotals([{ unitPrice: 200, quantity: 1 }]),
    { subtotal: 200, deliveryFee: 0, total: 200 },
  );
});
