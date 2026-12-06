import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import { createSession } from '@/lib/auth';

export async function POST(req) {
  const { phone, email, password, name } = await req.json();
  const n = (name || '').trim().slice(0, 120) || null;
  const p = (phone || '').replace(/\s+/g, '') || null;
  const e = (email || '').trim().toLowerCase() || null;

  if (!p && !e) return NextResponse.json({ error: 'Enter a phone number or email.' }, { status: 400 });
  if (!password || password.length < 8)
    return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });

  const exists = await sql`SELECT 1 FROM users WHERE phone = ${p} OR email = ${e} LIMIT 1`;
  if (exists.length) return NextResponse.json({ error: 'An account already uses that phone or email.' }, { status: 409 });

  const hash = await bcrypt.hash(password, 10);
  let rows;
  try {
    rows = await sql`
      INSERT INTO users (phone, email, password_hash, full_name) VALUES (${p}, ${e}, ${hash}, ${n}) RETURNING id`;
  } catch (err) {
    // full_name column missing on an older database: save without it
    if (!/full_name/.test(String(err?.message))) throw err;
    rows = await sql`
      INSERT INTO users (phone, email, password_hash) VALUES (${p}, ${e}, ${hash}) RETURNING id`;
  }
  await createSession(rows[0].id);
  return NextResponse.json({ ok: true });
}
