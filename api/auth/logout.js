import { clearAdminSessionCookie } from '../_lib/adminAuth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, message: 'Método não permitido' });
    return;
  }
  res.setHeader('Set-Cookie', clearAdminSessionCookie(req));
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ ok: true, message: 'Sessão encerrada' });
}
