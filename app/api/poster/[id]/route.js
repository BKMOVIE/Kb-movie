import { sql } from '@/lib/db';

export const dynamic = 'force-dynamic';

// Serves admin-uploaded posters and message images from the database. Ids never change content, so cache for a year.
export async function GET(req, { params }) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) return new Response('Not found', { status: 404 });
  const rows = await sql`SELECT mime, encode(data, 'base64') AS b64 FROM poster_images WHERE id = ${id}`;
  if (!rows[0]) return new Response('Not found', { status: 404 });
  return new Response(Buffer.from(rows[0].b64, 'base64'), {
    headers: {
      'Content-Type': rows[0].mime,
      'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
    },
  });
}
