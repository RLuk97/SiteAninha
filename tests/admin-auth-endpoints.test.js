import assert from 'node:assert/strict';
import test from 'node:test';
import login from '../api/auth/login.js';
import logout from '../api/auth/logout.js';
import session from '../api/auth/session.js';

function createResponse() {
  return {
    headers: {},
    statusCode: null,
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('login issues an HttpOnly session cookie, session verifies it, and logout clears it', async () => {
  const previousEnvironment = {
    ADMIN_USER: process.env.ADMIN_USER,
    ADMIN_PASS: process.env.ADMIN_PASS,
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
  };
  process.env.ADMIN_USER = 'test-admin';
  process.env.ADMIN_PASS = 'test-password';
  process.env.ADMIN_SESSION_SECRET = 'test-session-secret-with-sufficient-entropy';

  try {
    const loginResponse = createResponse();
    await login(
      {
        method: 'POST',
        headers: { 'x-forwarded-proto': 'https' },
        body: { user: 'test-admin', pass: 'test-password' },
      },
      loginResponse,
    );
    assert.equal(loginResponse.statusCode, 200);
    assert.match(loginResponse.headers['Set-Cookie'], /HttpOnly/);
    assert.match(loginResponse.headers['Set-Cookie'], /Secure/);
    assert.match(loginResponse.headers['Set-Cookie'], /SameSite=Strict/);

    const cookie = loginResponse.headers['Set-Cookie'].split(';', 1)[0];
    const sessionResponse = createResponse();
    await session(
      { method: 'GET', headers: { cookie } },
      sessionResponse,
    );
    assert.equal(sessionResponse.statusCode, 200);
    assert.equal(sessionResponse.body.authenticated, true);

    const logoutResponse = createResponse();
    await logout({ method: 'POST', headers: {} }, logoutResponse);
    assert.equal(logoutResponse.statusCode, 200);
    assert.match(logoutResponse.headers['Set-Cookie'], /Max-Age=0/);

    const expiredSessionResponse = createResponse();
    await session(
      { method: 'GET', headers: { cookie: logoutResponse.headers['Set-Cookie'].split(';', 1)[0] } },
      expiredSessionResponse,
    );
    assert.equal(expiredSessionResponse.statusCode, 401);
  } finally {
    for (const [key, value] of Object.entries(previousEnvironment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('login rejects invalid credentials', async () => {
  const previousEnvironment = {
    ADMIN_USER: process.env.ADMIN_USER,
    ADMIN_PASS: process.env.ADMIN_PASS,
    ADMIN_SESSION_SECRET: process.env.ADMIN_SESSION_SECRET,
  };
  process.env.ADMIN_USER = 'test-admin';
  process.env.ADMIN_PASS = 'test-password';
  process.env.ADMIN_SESSION_SECRET = 'test-session-secret-with-sufficient-entropy';

  try {
    const response = createResponse();
    await login(
      { method: 'POST', headers: {}, body: { user: 'test-admin', pass: 'wrong-password' } },
      response,
    );
    assert.equal(response.statusCode, 401);
    assert.equal(response.headers['Set-Cookie'], undefined);
  } finally {
    for (const [key, value] of Object.entries(previousEnvironment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
