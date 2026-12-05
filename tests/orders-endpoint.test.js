import assert from 'node:assert/strict';
import test from 'node:test';

process.env.DATABASE_URL = 'postgresql://test:test@localhost/test';
process.env.ADMIN_SESSION_SECRET = 'test-session-secret-with-at-least-32-bytes';

const { default: ordersHandler } = await import('../api/orders.js');
const { createAdminSessionCookie } = await import('../api/_lib/adminAuth.js');

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(name, value) {
      this.headers[name] = value;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('rejects order creation from a different origin', async () => {
  const res = createResponse();

  await ordersHandler({
    method: 'POST',
    headers: { origin: 'https://other.example', host: 'shop.example' },
    body: {},
  }, res);

  assert.equal(res.statusCode, 403);
  assert.equal(res.body.ok, false);
});

test('requires a valid checkout payload before accessing the database', async () => {
  const res = createResponse();

  await ordersHandler({
    method: 'POST',
    headers: { origin: 'https://shop.example', host: 'shop.example' },
    body: {},
  }, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.ok, false);
});

test('protects order listing with an admin session', async () => {
  const res = createResponse();

  await ordersHandler({ method: 'GET', headers: {} }, res);

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.ok, false);
});

test('rejects invalid order pagination cursors before accessing the database', async () => {
  const headers = { origin: 'https://shop.example', host: 'shop.example' };
  const cookie = createAdminSessionCookie({ headers }).split(';')[0];
  const res = createResponse();

  await ordersHandler({
    method: 'GET',
    headers: { ...headers, cookie },
    query: { cursor: 'not-a-valid-cursor' },
  }, res);

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.ok, false);
});
