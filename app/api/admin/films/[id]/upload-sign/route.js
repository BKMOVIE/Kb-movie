import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { signTus } from '@/lib/bunny';
import { checkUploadToken, tokenFrom } from '@/lib/uploads';

export const dynamic = 'force-dynamic';

// Fresh TUS signature for a pending upload. Auth: admin cookie, or the upload token (Android upload service).
export async function POST(req, { params }) {
  const id = Number(params.id);
  const body = await req.json().catch(() => ({}));
  const tok = await checkUploadToken(tokenFrom(req, body), id);
  if (!tok && !(await requireAdmin())) return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  const film = (await sql`SELECT id, upload_status, upload_video FROM films WHERE id = ${id}`)[0];
  if (!film) return NextResponse.json({ error: 'Film not found' }, { status: 404 });
  if (film.upload_status !== 'uploading' || !film.upload_video) return NextResponse.json({ error: 'Babu upload da ke jira', done: true }, { status: 409 });
  if (tok && tok.vid !== film.upload_video) return NextResponse.json({ error: 'An canza video din wannan film', stale: true }, { status: 409 });
  return NextResponse.json(await signTus(film.upload_video, 24));
}
