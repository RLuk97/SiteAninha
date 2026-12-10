export const ORDER_RESERVATION_DURATION_MS = 60 * 60 * 1000;

export function getAvailableStock(stock, reservedStock = 0) {
  const physicalStock = Number(stock);
  const reserved = Number(reservedStock);
  if (!Number.isFinite(physicalStock) || !Number.isFinite(reserved)) return 0;
  return Math.max(0, Math.trunc(physicalStock) - Math.max(0, Math.trunc(reserved)));
}

export function isOrderReservationExpired(order, now = Date.now()) {
  if (order?.status !== 'received') return false;
  const expiresAt = Number(order.reservationExpiresAt);
  return !Number.isFinite(expiresAt) || expiresAt <= now;
}
