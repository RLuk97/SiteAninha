import {
  createAdminSessionCookie,
  isAdminSessionSecretConfigured,
  safeStringEqual,
} from '../_lib/adminAuth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, message: 'Método não permitido' });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  const { ADMIN_USER, ADMIN_PASS, ADMIN_SESSION_SECRET } = process.env;
  if (!ADMIN_USER || !ADMIN_PASS || !isAdminSessionSecretConfigured(ADMIN_SESSION_SECRET)) {
    res.status(503).json({ ok: false, message: 'A autenticação administrativa não está configurada.' });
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
  const user = typeof body.user === 'string' ? body.user : '';
  const pass = typeof body.pass === 'string' ? body.pass : '';

  const userMatches = safeStringEqual(user, ADMIN_USER);
  const passwordMatches = safeStringEqual(pass, ADMIN_PASS);
  if (!userMatches || !passwordMatches) {
    res.status(401).json({ ok: false, message: 'Usuário ou senha incorretos.' });
    return;
  }

  res.setHeader('Set-Cookie', createAdminSessionCookie(req));
  res.status(200).json({ ok: true, message: 'Login realizado' });
}
