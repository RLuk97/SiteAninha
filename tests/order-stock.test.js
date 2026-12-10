import assert from 'node:assert/strict';
import test from 'node:test';
import { getAvailableStock, isOrderReservationExpired, ORDER_RESERVATION_DURATION_MS } from '../api/_lib/orderStock.js';

test('available stock subtracts reservations without going below zero', () => {
  assert.equal(getAvailableStock(5, 2), 3);
  assert.equal(getAvailableStock(1, 4), 0);
});

test('received orders expire at the reservation deadline', () => {
  const now = 1_000_000;
  assert.equal(ORDER_RESERVATION_DURATION_MS, 60 * 60 * 1000);
  assert.equal(isOrderReservationExpired({
    status: 'received',
    reservationExpiresAt: now + 1,
  }, now), false);
  assert.equal(isOrderReservationExpired({
    status: 'received',
    reservationExpiresAt: now,
  }, now), true);
  assert.equal(isOrderReservationExpired({
    status: 'confirmed',
    reservationExpiresAt: now - 1,
  }, now), false);
});
