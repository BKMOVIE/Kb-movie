import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { embedUrl, deleteBunnyVideo, createTusUpload } from '@/lib/bunny';
import { uploadInfo } from '@/lib/uploads';
import { bunnyVideoId } from '@/lib/films';
import { imageIdFromUrl } from '@/lib/images';
import { getBunny } from '@/lib/settings';
import { pushFilm, hideDeleted } from '@/lib/nigpush';

export const maxDuration = 60;

// Mirror a change to the old Nigfilm DB (Telegram bot). Never blocks or fails the BK save.
async function nig(fn) {
  try { const r = await fn(); return r ? { ok: !!r.ok, note: r.note } : null; }
  catch (e) { return { ok: false, note: 'kuskure' }; }
}
const nigMsg = (n) => (n ? (n.ok ? 'Nigfilm: an tura' : `Nigfilm: kuskure (${n.note})`) : undefined);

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
  if (!f.title) return NextResponse.json({ error: 'Title is required.' }, { status: 400 });
  // Upload flow: save the film first as a hidden draft with its Bunny video created up front; the video
  // uploads afterwards (browser or app) and /api/admin/films/<id>/upload-done makes it live.
  if (body.upload) {
    let t;
    try { t = await createTusUpload(f.title); } catch (e) { return NextResponse.json({ error: e.message }, { status: 400 }); }
    const u = typeof body.upload === 'object' ? body.upload : {};
    const lib = (await getBunny()).libraryId;
    const rows = await sql`
      INSERT INTO films (title, original_title, studio, genre, year, duration, actors, description,
                         price, poster_url, backdrop_url, video_url, is_featured, is_hidden,
                         upload_status, upload_video, upload_hide_after, upload_name, upload_size, upload_started_at)
      VALUES (${f.title}, ${f.original_title}, ${f.studio}, ${f.genre}, ${f.year}, ${f.duration}, ${f.actors},
              ${f.description}, ${f.price}, ${f.poster_url}, ${f.poster_url}, ${embedUrl(lib, t.videoId)}, ${f.is_featured}, TRUE,
              'uploading', ${t.videoId}, ${f.is_hidden}, ${u.name ? String(u.name).slice(0, 200) : null}, ${Number(u.size) || null}, NOW())
      RETURNING *`;
    return NextResponse.json({ id: rows[0].id, draft: true, upload: await uploadInfo(rows[0], t) });
  }
  const video_url = await videoUrlFrom(body);
  if (!video_url) return NextResponse.json({ error: 'Add a Bunny video id or upload a video.' }, { status: 400 });
  const rows = await sql`
    INSERT INTO films (title, original_title, studio, genre, year, duration, actors, description,
                       price, poster_url, backdrop_url, video_url, is_featured, is_hidden)
    VALUES (${f.title}, ${f.original_title}, ${f.studio}, ${f.genre}, ${f.year}, ${f.duration}, ${f.actors},
            ${f.description}, ${f.price}, ${f.poster_url}, ${f.poster_url}, ${video_url}, ${f.is_featured}, ${f.is_hidden})
    RETURNING *`;
  const vid = bunnyVideoId(video_url);
  if (vid) await sql`DELETE FROM deleted_videos WHERE vid = ${vid.toLowerCase()}`;
  const n = await nig(() => pushFilm(rows[0], { mode: 'create' }));
  return NextResponse.json({ id: rows[0].id, nigfilm: n, message: nigMsg(n) });
}

// Edit a film: PUT { id, ...fields }, or quick toggle PUT { id, is_hidden }
export async function PUT(req) {
  if (!(await requireAdmin())) return deny();
  const body = await req.json();
  const id = Number(body.id);
  if (body.toggleHidden !== undefined) {
    // A new film still uploading stays hidden; remember the choice for when the upload finishes.
    const d = await sql`UPDATE films SET upload_hide_after = ${!!body.toggleHidden}
                        WHERE id = ${id} AND upload_status = 'uploading' AND upload_hide_after IS NOT NULL RETURNING id`;
    if (d.length) return NextResponse.json({ ok: true, message: 'Upload bai kare ba: za a yi haka idan ya gama' });
    const r = await sql`UPDATE films SET is_hidden = ${!!body.toggleHidden} WHERE id = ${id} RETURNING *`;
    const n = r[0] ? await nig(() => pushFilm(r[0], { mode: 'hide' })) : null;
    return NextResponse.json({ ok: true, nigfilm: n, message: nigMsg(n) });
  }
  const f = clean(body);
  const video_url = await videoUrlFrom(body);
  if (!f.title || !video_url) return NextResponse.json({ error: 'Title and video are required.' }, { status: 400 });
  const old = await sql`SELECT * FROM films WHERE id = ${id}`;
  if (!old[0]) return NextResponse.json({ error: 'Film not found' }, { status: 404 });
  // Draft still uploading: keep it hidden and its video id; store the chosen visibility for upload-done.
  if (old[0].upload_status === 'uploading' && old[0].upload_hide_after !== null) {
    await sql`
      UPDATE films SET title = ${f.title}, original_title = ${f.original_title}, studio = ${f.studio}, genre = ${f.genre},
        year = ${f.year}, duration = ${f.duration}, actors = ${f.actors}, description = ${f.description}, price = ${f.price},
        poster_url = ${f.poster_url}, backdrop_url = ${f.poster_url}, is_featured = ${f.is_featured}, upload_hide_after = ${f.is_hidden}
      WHERE id = ${id}`;
    return NextResponse.json({ ok: true, message: 'Upload bai kare ba tukuna' });
  }
  // Keep the old backdrop unless it was just the old poster.
  const backdrop = !old[0].backdrop_url || old[0].backdrop_url === old[0].poster_url ? f.poster_url : old[0].backdrop_url;
  const upd = await sql`
    UPDATE films SET title = ${f.title}, original_title = ${f.original_title}, studio = ${f.studio}, genre = ${f.genre},
      year = ${f.year}, duration = ${f.duration}, actors = ${f.actors}, description = ${f.description}, price = ${f.price},
      poster_url = ${f.poster_url}, backdrop_url = ${backdrop}, video_url = ${video_url},
      is_featured = ${f.is_featured}, is_hidden = ${f.is_hidden}
    WHERE id = ${id} RETURNING *`;
  const n = upd[0] ? await nig(() => pushFilm(upd[0], { mode: 'edit', prev: old[0] })) : null;
  return NextResponse.json({ ok: true, nigfilm: n, message: nigMsg(n) });
}

// Delete: DELETE /api/admin/films?id=12[&video=1 to also delete the Bunny video]
export async function DELETE(req) {
  if (!(await requireAdmin())) return deny();
  const q = new URL(req.url).searchParams;
  const id = Number(q.get('id'));
  const rows = await sql`DELETE FROM films WHERE id = ${id} RETURNING poster_url, video_url, upload_video, upload_status`;
  let n = null;
  if (rows[0]) {
    const vid = bunnyVideoId(rows[0].video_url);
    if (vid) await sql`INSERT INTO deleted_videos (vid) VALUES (${vid.toLowerCase()}) ON CONFLICT (vid) DO UPDATE SET deleted_at = NOW()`;
    n = await nig(() => hideDeleted(rows[0]));
    const img = imageIdFromUrl(rows[0].poster_url);
    if (img) await sql`DELETE FROM poster_images WHERE id = ${img}`;
    if (q.get('video') === '1') await deleteBunnyVideo(bunnyVideoId(rows[0].video_url));
    // An unfinished upload's Bunny video is useless without the film.
    if (rows[0].upload_status === 'uploading' && rows[0].upload_video && (q.get('video') !== '1' || rows[0].upload_video !== bunnyVideoId(rows[0].video_url))) {
      await deleteBunnyVideo(rows[0].upload_video);
    }
  }
  return NextResponse.json({ ok: true, nigfilm: n, message: nigMsg(n) });
}
