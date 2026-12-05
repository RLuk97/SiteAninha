import { isAdminAuthenticated, isAdminSessionSecretConfigured } from '../_lib/adminAuth.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, message: 'Método não permitido' });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  if (!isAdminSessionSecretConfigured()) {
    res.status(503).json({ ok: false, message: 'A autenticação administrativa não está configurada.' });
    return;
  }
  if (!isAdminAuthenticated(req)) {
    res.status(401).json({ ok: false, authenticated: false, message: 'Sessão administrativa inválida ou expirada.' });
    return;
  }
  res.status(200).json({ ok: true, authenticated: true });
}
