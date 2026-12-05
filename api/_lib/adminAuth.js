import { createHmac, timingSafeEqual } from 'node:crypto';

export const ADMIN_SESSION_COOKIE = 'admin_session';
export const ADMIN_SESSION_DURATION_SECONDS = 60 * 60 * 8;

export function isAdminSessionSecretConfigured(secret = process.env.ADMIN_SESSION_SECRET) {
  return typeof secret === 'string' && Buffer.byteLength(secret, 'utf8') >= 32;
}

function getCookieValue(req, name) {
  const cookies = req.headers?.cookie || '';
  const prefix = `${name}=`;
  const cookie = cookies.split(';').map(value => value.trim()).find(value => value.startsWith(prefix));
  return cookie ? cookie.slice(prefix.length) : '';
}

function createSignature(expiresAt, secret) {
  return createHmac('sha256', secret).update(String(expiresAt)).digest('base64url');
}

function isValidSignature(actual, expected) {
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}

function isSecureRequest(req) {
  const forwardedProto = req.headers?.['x-forwarded-proto']?.split(',')[0].trim();
  return process.env.NODE_ENV === 'production' || forwardedProto === 'https';
}

export function hasValidOrigin(req) {
  const origin = req.headers?.origin;
  if (!origin) return true;

  const host = req.headers?.['x-forwarded-host'] || req.headers?.host;
  if (!host) return false;

  try {
    const parsedOrigin = new URL(origin);
    return ['http:', 'https:'].includes(parsedOrigin.protocol)
      && parsedOrigin.host.toLowerCase() === host.split(',')[0].trim().toLowerCase();
  } catch {
    return false;
  }
}

export function isAdminAuthenticated(req, secret = process.env.ADMIN_SESSION_SECRET, now = Date.now()) {
  if (!secret) return false;

  const [expiresAtValue, signature, ...rest] = getCookieValue(req, ADMIN_SESSION_COOKIE).split('.');
  if (!expiresAtValue || !signature || rest.length > 0) return false;

  const expiresAt = Number(expiresAtValue);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;
  if (expiresAt > now + ADMIN_SESSION_DURATION_SECONDS * 1000) return false;

  return isValidSignature(signature, createSignature(expiresAt, secret));
}

export function requireAdmin(req, res) {
  if (!isAdminSessionSecretConfigured()) {
    res.status(503).json({ ok: false, message: 'A autenticação administrativa não está configurada.' });
    return false;
  }
  if (!hasValidOrigin(req)) {
    res.status(403).json({ ok: false, message: 'Origem da requisição não autorizada.' });
    return false;
  }
  if (!isAdminAuthenticated(req)) {
    res.status(401).json({ ok: false, message: 'Sessão administrativa inválida ou expirada.' });
    return false;
  }
  return true;
}

export function createAdminSessionCookie(req, secret = process.env.ADMIN_SESSION_SECRET, now = Date.now()) {
  if (!isAdminSessionSecretConfigured(secret)) {
    throw new Error('ADMIN_SESSION_SECRET must contain at least 32 bytes');
  }

  const expiresAt = now + ADMIN_SESSION_DURATION_SECONDS * 1000;
  const token = `${expiresAt}.${createSignature(expiresAt, secret)}`;
  const secure = isSecureRequest(req) ? '; Secure' : '';
  return `${ADMIN_SESSION_COOKIE}=${token}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${ADMIN_SESSION_DURATION_SECONDS}${secure}`;
}

export function clearAdminSessionCookie(req) {
  const secure = isSecureRequest(req) ? '; Secure' : '';
  return `${ADMIN_SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0${secure}`;
}

export function safeStringEqual(actual, expected) {
  const actualBuffer = Buffer.from(String(actual));
  const expectedBuffer = Buffer.from(String(expected));
  return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer);
}
