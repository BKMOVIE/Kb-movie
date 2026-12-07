import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { embedUrl, bunnyVideoInfo } from '@/lib/bunny';
import { getBunny } from '@/lib/settings';
import { pushFilm } from '@/lib/nigpush';
import { checkUploadToken, tokenFrom } from '@/lib/uploads';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// The video finished uploading to Bunny: point the film at it and make a new draft visible (or keep the
// admin's chosen visibility). Auth: admin cookie, or the upload token (the Android service has no cookies).
// Body: { token?, dry?: true (validate + report, change nothing), test?: true (admin only: skip the Nigfilm push) }
export async function POST(req, { params }) {
  const id = Number(params.id);
  const body = await req.json().catch(() => ({}));
  const tok = await checkUploadToken(tokenFrom(req, body), id);
  const admin = tok ? null : await requireAdmin();
  if (!tok && !admin) return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  const film = (await sql`SELECT * FROM films WHERE id = ${id}`)[0];
  if (!film) return NextResponse.json({ error: 'Film not found' }, { status: 404 });
  const lib = (await getBunny()).libraryId;
  if (film.upload_status !== 'uploading' || !film.upload_video) {
    // Already finished (a retry after a lost response): fine if it is the same video.
    const same = tok ? film.video_url === embedUrl(lib, tok.vid) : true;
    return NextResponse.json({ ok: same, already: true, id, hidden: film.is_hidden }, { status: same ? 200 : 409 });
  }
  if (tok && tok.vid !== film.upload_video) return NextResponse.json({ error: 'An canza video din wannan film', stale: true }, { status: 409 });
  const bunny = await bunnyVideoInfo(film.upload_video);
  if (bunny?.missing) return NextResponse.json({ error: 'Bunny bai san wannan video ba', bunny }, { status: 409 });
  const isNew = film.upload_hide_after !== null;
  const hidden = isNew ? film.upload_hide_after : film.is_hidden;
  const plan = { id, isNew, video: film.upload_video, hidden, bunny };
  if (body.dry) return NextResponse.json({ ok: true, dry: true, ...plan });

  const rows = await sql`
    UPDATE films SET video_url = ${embedUrl(lib, film.upload_video)}, is_hidden = ${hidden},
      upload_status = NULL, upload_video = NULL, upload_hide_after = NULL, upload_name = NULL, upload_size = NULL, upload_started_at = NULL
    WHERE id = ${id} AND upload_status = 'uploading' AND upload_video = ${film.upload_video} RETURNING *`;
  if (!rows[0]) return NextResponse.json({ ok: true, already: true, id });
  await sql`DELETE FROM deleted_videos WHERE vid = ${film.upload_video.toLowerCase()}`;
  let nigfilm = null;
  if (!(admin && body.test)) {
    try {
      const r = await pushFilm(rows[0], isNew ? { mode: 'create' } : { mode: 'edit', prev: film });
      nigfilm = r ? { ok: !!r.ok, note: r.note } : null;
    } catch { nigfilm = { ok: false, note: 'kuskure' }; }
  }
  return NextResponse.json({ ok: true, ...plan, nigfilm });
}
