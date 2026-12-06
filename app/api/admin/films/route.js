import { NextResponse } from 'next/server';
import { deleteByUrl } from '@/lib/r2';
import { sql } from '@/lib/db';
import { getUser } from '@/lib/auth';

async function requireAdmin() {
  const user = await getUser();
  return user?.is_admin ? user : null;
}

// Add a film
export async function POST(req) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  const f = await req.json();
  if (!f.title || !f.video_url) return NextResponse.json({ error: 'Title and video are required' }, { status: 400 });

  const rows = await sql`
    INSERT INTO films (title, original_title, studio, genre, year, duration, actors, description,
                       price, poster_url, backdrop_url, video_url, is_featured)
    VALUES (${f.title}, ${f.original_title || null}, ${f.studio || null}, ${f.genre || null},
            ${f.year ? Number(f.year) : null}, ${f.duration || null}, ${f.actors || null},
            ${f.description || null}, ${Number(f.price) || 0}, ${f.poster_url || null},
            ${f.backdrop_url || f.poster_url || null}, ${f.video_url}, ${!!f.is_featured})
    RETURNING id`;
  return NextResponse.json({ id: rows[0].id });
}

// Delete a film: DELETE /api/admin/films?id=12
export async function DELETE(req) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  const id = Number(new URL(req.url).searchParams.get('id'));
  const rows = await sql`DELETE FROM films WHERE id = ${id} RETURNING poster_url, backdrop_url, video_url`;
  if (rows[0]) {
    for (const u of new Set(Object.values(rows[0]))) await deleteByUrl(u);
  }
  return NextResponse.json({ ok: true });
}
