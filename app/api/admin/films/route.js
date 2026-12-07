import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { embedUrl, deleteBunnyVideo } from '@/lib/bunny';
import { bunnyVideoId } from '@/lib/films';
import { imageIdFromUrl } from '@/lib/images';
import { getBunny } from '@/lib/settings';

const deny = () => NextResponse.json({ error: 'Admins only' }, { status: 403 });

// Accepts a full Bunny embed/play URL or a bare video id.
async function videoUrlFrom(f) {
  const v = String(f.video || f.video_url || '').trim();
  if (!v) return null;
  if (/^https?:\/\//.test(v)) {
    const id = bunnyVideoId(v) || (/\/play\/(\d+)\/([0-9a-f-]{36})/i.exec(v) || [])[2];
    if (id) return embedUrl((/(?:embed|play)\/(\d+)\//.exec(v) || [])[1] || (await getBunny()).libraryId, id);
    return v;
  }
  if (/^[0-9a-f-]{36}$/i.test(v)) return embedUrl((await getBunny()).libraryId, v.toLowerCase());
  return null;
}

function clean(f) {
  return {
    title: String(f.title || '').trim().slice(0, 200),
    original_title: (f.original_title || '').trim() || null,
    studio: (f.studio || '').trim() || null,
    genre: (f.genre || '').trim() || null,
    year: /^\d{4}$/.test(String(f.year || '')) ? Number(f.year) : null,
    duration: (f.duration || '').trim() || null,
    actors: (f.actors || '').trim() || null,
    description: (f.description || '').trim() || null,
    price: f.free ? 0 : Math.max(0, Math.round(Number(f.price ?? 200) || 0)),
    poster_url: (f.poster_url || '').trim() || null,
    is_featured: !!f.is_featured,
    is_hidden: !!f.is_hidden,
  };
}

// Add a film. It shows on the site at once (all public pages are dynamic).
export async function POST(req) {
  if (!(await requireAdmin())) return deny();
  const body = await req.json();
  const f = clean(body);
  const video_url = await videoUrlFrom(body);
  if (!f.title) return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
  if (!video_url) return NextResponse.json({ error: 'Add a Bunny video id or upload a video.' }, { status: 400 });
  const rows = await sql`
    INSERT INTO films (title, original_title, studio, genre, year, duration, actors, description,
                       price, poster_url, backdrop_url, video_url, is_featured, is_hidden)
    VALUES (${f.title}, ${f.original_title}, ${f.studio}, ${f.genre}, ${f.year}, ${f.duration}, ${f.actors},
            ${f.description}, ${f.price}, ${f.poster_url}, ${f.poster_url}, ${video_url}, ${f.is_featured}, ${f.is_hidden})
    RETURNING id`;
  return NextResponse.json({ id: rows[0].id });
}

// Edit a film: PUT { id, ...fields }, or quick toggle PUT { id, is_hidden }
export async function PUT(req) {
  if (!(await requireAdmin())) return deny();
  const body = await req.json();
  const id = Number(body.id);
  if (body.toggleHidden !== undefined) {
    await sql`UPDATE films SET is_hidden = ${!!body.toggleHidden} WHERE id = ${id}`;
    return NextResponse.json({ ok: true });
  }
  const f = clean(body);
  const video_url = await videoUrlFrom(body);
  if (!f.title || !video_url) return NextResponse.json({ error: 'Title and video are required.' }, { status: 400 });
  const old = await sql`SELECT poster_url, backdrop_url FROM films WHERE id = ${id}`;
  if (!old[0]) return NextResponse.json({ error: 'Film not found' }, { status: 404 });
  // Keep the old backdrop unless it was just the old poster.
  const backdrop = !old[0].backdrop_url || old[0].backdrop_url === old[0].poster_url ? f.poster_url : old[0].backdrop_url;
  await sql`
    UPDATE films SET title = ${f.title}, original_title = ${f.original_title}, studio = ${f.studio}, genre = ${f.genre},
      year = ${f.year}, duration = ${f.duration}, actors = ${f.actors}, description = ${f.description}, price = ${f.price},
      poster_url = ${f.poster_url}, backdrop_url = ${backdrop}, video_url = ${video_url},
      is_featured = ${f.is_featured}, is_hidden = ${f.is_hidden}
    WHERE id = ${id}`;
  return NextResponse.json({ ok: true });
}

// Delete: DELETE /api/admin/films?id=12[&video=1 to also delete the Bunny video]
export async function DELETE(req) {
  if (!(await requireAdmin())) return deny();
  const q = new URL(req.url).searchParams;
  const id = Number(q.get('id'));
  const rows = await sql`DELETE FROM films WHERE id = ${id} RETURNING poster_url, video_url`;
  if (rows[0]) {
    const img = imageIdFromUrl(rows[0].poster_url);
    if (img) await sql`DELETE FROM poster_images WHERE id = ${img}`;
    if (q.get('video') === '1') await deleteBunnyVideo(bunnyVideoId(rows[0].video_url));
  }
  return NextResponse.json({ ok: true });
}
