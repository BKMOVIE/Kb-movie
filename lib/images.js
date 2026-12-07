import { sql } from './db';

const MAX = 1.5 * 1024 * 1024; // 1.5 MB after client-side resize

// Saves an uploaded image (base64 data URL or plain base64) to poster_images; returns its id.
export async function saveImage(dataUrl) {
  const m = /^data:(image\/(?:webp|jpeg|png));base64,(.+)$/.exec(dataUrl || '');
  const mime = m ? m[1] : 'image/webp';
  const b64 = m ? m[2] : dataUrl;
  if (!b64 || Buffer.from(b64, 'base64').length > MAX) throw new Error('Image is missing or too large.');
  const rows = await sql`INSERT INTO poster_images (mime, data) VALUES (${mime}, decode(${b64}, 'base64')) RETURNING id`;
  return rows[0].id;
}

export const imageUrl = (id) => (id ? `/api/poster/${id}` : null);
export const imageIdFromUrl = (u) => {
  const m = /^\/api\/poster\/(\d+)$/.exec(u || '');
  return m ? Number(m[1]) : null;
};
