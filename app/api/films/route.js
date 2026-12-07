import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { triggerNigSync } from '@/lib/nigsync';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // room for the background Nigfilm sync

// Public film cards by id, for the "Saved on this phone" list. ?ids=1,2,3
export async function GET(req) {
  triggerNigSync();
  const ids = (new URL(req.url).searchParams.get('ids') || '')
    .split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 200);
  if (!ids.length) return NextResponse.json({ films: [] });
  const rows = await sql`
    SELECT id, title, genre, studio, price, poster_url, video_url, created_at
    FROM visible_films WHERE id = ANY(${ids})`;
  const order = new Map(ids.map((id, i) => [id, i]));
  rows.sort((a, b) => order.get(a.id) - order.get(b.id));
  // video_url is reduced to its thumbnail so the player link is never exposed here
  const { posterOf } = await import('@/lib/films');
  return NextResponse.json({
    films: rows.map(({ video_url, ...f }) => ({ ...f, poster_url: posterOf({ ...f, video_url }) })),
  });
}
