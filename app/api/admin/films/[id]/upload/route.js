import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { deleteBunnyVideo } from '@/lib/bunny';
import { bunnyVideoId } from '@/lib/films';
import { startUpload } from '@/lib/uploads';

export const dynamic = 'force-dynamic';
const deny = () => NextResponse.json({ error: 'Admins only' }, { status: 403 });

// POST { name, size } -> new Bunny video for this film (replace its video); { resume: true } -> fresh signature
// for the pending upload. Returns the TUS info + upload token.
export async function POST(req, { params }) {
  if (!(await requireAdmin())) return deny();
  const body = await req.json().catch(() => ({}));
  try {
    return NextResponse.json(await startUpload(Number(params.id), { resume: !!body.resume, name: body.name, size: body.size }));
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}

// DELETE -> cancel the pending upload. A new draft film is deleted with its Bunny video; an existing film
// keeps its old video and only the half-uploaded one is removed.
export async function DELETE(req, { params }) {
  if (!(await requireAdmin())) return deny();
  const id = Number(params.id);
  const film = (await sql`SELECT * FROM films WHERE id = ${id}`)[0];
  if (!film || film.upload_status !== 'uploading') return NextResponse.json({ ok: true, note: 'babu upload' });
  if (film.upload_video) await deleteBunnyVideo(film.upload_video);
  if (film.upload_hide_after !== null && film.is_hidden && bunnyVideoId(film.video_url) === film.upload_video) {
    await sql`DELETE FROM films WHERE id = ${id}`;
    return NextResponse.json({ ok: true, deleted: true });
  }
  await sql`UPDATE films SET upload_status = NULL, upload_video = NULL, upload_hide_after = NULL, upload_name = NULL,
              upload_size = NULL, upload_started_at = NULL WHERE id = ${id}`;
  return NextResponse.json({ ok: true });
}
