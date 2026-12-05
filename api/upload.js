export const config = { runtime: 'nodejs' };
import { put } from '@vercel/blob';
import { requireAdmin } from './_lib/adminAuth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, message: 'Método não permitido' });
    return;
  }
  if (!requireAdmin(req, res)) return;
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    res.status(503).json({
      ok: false,
      message: 'Armazenamento de imagens não configurado. Conecte uma loja Vercel Blob ao projeto e habilite BLOB_READ_WRITE_TOKEN.',
    });
    return;
  }

  const filename = (req.query?.filename) || `upload-${Date.now()}`;
  const contentType = req.headers['content-type'] || 'application/octet-stream';
  try {
    const buffer = Buffer.isBuffer(req.body)
      ? req.body
      : await new Promise((resolve, reject) => {
        const chunks = [];
        req.on('data', c => chunks.push(c));
        req.on('end', () => resolve(Buffer.concat(chunks)));
        req.on('error', reject);
      });
    if (!buffer.length) {
      res.status(400).json({ ok: false, message: 'O arquivo enviado está vazio.' });
      return;
    }

    const blob = await put(filename, buffer, { access: 'public', contentType });
    res.status(200).json({ ok: true, url: blob.url, filename });
  } catch (err) {
    console.error('Image upload failed:', err);
    res.status(500).json({
      ok: false,
      message: 'Falha ao armazenar a imagem. Verifique a configuração da loja Vercel Blob.',
      code: typeof err?.code === 'string' ? err.code : undefined,
    });
  }
}
