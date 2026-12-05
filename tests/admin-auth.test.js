import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ADMIN_SESSION_DURATION_SECONDS,
  createAdminSessionCookie,
  isAdminSessionSecretConfigured,
  isAdminAuthenticated,
  requireAdmin,
} from '../api/_lib/adminAuth.js';

const secret = 'test-session-secret-with-sufficient-entropy';

function requestWithCookie(cookie) {
  return {
    headers: {
      cookie,
      host: 'loja.example',
    },
  };
}

test('accepts a valid signed admin session', () => {
  const now = 1_800_000_000_000;
  const cookie = createAdminSessionCookie({}, secret, now).split(';', 1)[0];

  assert.equal(isAdminAuthenticated(requestWithCookie(cookie), secret, now), true);
});

test('rejects a modified session signature', () => {
  const now = 1_800_000_000_000;
  const cookie = createAdminSessionCookie({}, secret, now).split(';', 1)[0];
  const tamperedCookie = `${cookie.slice(0, -1)}x`;

  assert.equal(isAdminAuthenticated(requestWithCookie(tamperedCookie), secret, now), false);
});

test('rejects expired or excessively long sessions', () => {
  const now = 1_800_000_000_000;
  const cookie = createAdminSessionCookie({}, secret, now).split(';', 1)[0];

  assert.equal(
    isAdminAuthenticated(requestWithCookie(cookie), secret, now + ADMIN_SESSION_DURATION_SECONDS * 1000),
    false,
  );
  assert.equal(
    isAdminAuthenticated(requestWithCookie(cookie), secret, now - 1_000),
    false,
  );
});

test('rejects sessions signed with a different secret', () => {
  const now = 1_800_000_000_000;
  const cookie = createAdminSessionCookie({}, secret, now).split(';', 1)[0];

  assert.equal(isAdminAuthenticated(requestWithCookie(cookie), 'different-secret', now), false);
});

test('requires a session secret with at least 32 bytes', () => {
  assert.equal(isAdminSessionSecretConfigured('short-secret'), false);
  assert.equal(isAdminSessionSecretConfigured(secret), true);
});

test('requires a valid session and same-origin requests for admin writes', () => {
  const previousSecret = process.env.ADMIN_SESSION_SECRET;
  process.env.ADMIN_SESSION_SECRET = secret;
  const response = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  try {
    process.env.ADMIN_SESSION_SECRET = 'short-secret';
    assert.equal(requireAdmin(requestWithCookie(''), response), false);
    assert.equal(response.statusCode, 503);

    process.env.ADMIN_SESSION_SECRET = secret;
    const now = Date.now();
    const cookie = createAdminSessionCookie({}, secret, now).split(';', 1)[0];

    assert.equal(requireAdmin(requestWithCookie(''), response), false);
    assert.equal(response.statusCode, 401);

    const crossOriginRequest = requestWithCookie(cookie);
    crossOriginRequest.headers.origin = 'https://other.example';
    assert.equal(requireAdmin(crossOriginRequest, response), false);
    assert.equal(response.statusCode, 403);

    const sameOriginRequest = requestWithCookie(cookie);
    sameOriginRequest.headers.origin = 'https://loja.example';
    assert.equal(requireAdmin(sameOriginRequest, response), true);
  } finally {
    if (previousSecret === undefined) delete process.env.ADMIN_SESSION_SECRET;
    else process.env.ADMIN_SESSION_SECRET = previousSecret;
  }
});
