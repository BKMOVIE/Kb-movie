import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getUser, hasAccess } from '@/lib/auth';
import { bunnyVideoId } from '@/lib/films';
import { bestMp4 } from '@/lib/bunny';

export const dynamic = 'force-dynamic';

// Sends users who own the film (or VIP / free film) to the MP4 file on Bunny.
export async function GET(req, { params }) {
  const id = Number(params.id);
  const film = (await sql`SELECT * FROM films WHERE id = ${id}`)[0];
  if (!film) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const user = await getUser();
  if (!(await hasAccess(user, film))) return NextResponse.redirect(new URL(`/film/${id}#buy`, req.url));
  const vid = bunnyVideoId(film.video_url);
  const mp4 = vid ? await bestMp4(vid) : /\.mp4(\?|$)/i.test(film.video_url) ? film.video_url : null;
  if (!mp4) return new NextResponse('This film is not ready for download yet. Please try again later.', { status: 404, headers: { 'Content-Type': 'text/plain' } });
  return NextResponse.redirect(mp4, 302);
}
