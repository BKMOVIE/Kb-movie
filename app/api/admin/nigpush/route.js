import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { pushFilm } from '@/lib/nigpush';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Admin > Films "Tura zuwa Nigfilm": (re)sends one film to the old Nigfilm DB / Telegram bot.
export async function POST(req) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  const { id } = await req.json().catch(() => ({}));
  const rows = await sql`SELECT * FROM films WHERE id = ${Number(id)}`;
  if (!rows[0]) return NextResponse.json({ error: 'Film not found' }, { status: 404 });
  const r = await pushFilm(rows[0], { mode: 'full' });
  if (!r.ok) return NextResponse.json({ error: `Nigfilm: kuskure (${r.note})` }, { status: 502 });
  return NextResponse.json({ ok: true, message: `Nigfilm: an tura (${r.note})` });
}
