import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import { createSession } from '@/lib/auth';
import { phoneKey, isOwnerPhone } from '@/lib/config';

export async function POST(req) {
  const { phone, email, password, name, pin } = await req.json();
  const n = (name || '').trim().slice(0, 120) || null;
  const p = (phone || '').replace(/[\s-]+/g, '') || null;
  const e = (email || '').trim().toLowerCase() || null;

  if (!p) return NextResponse.json({ error: 'Enter your phone number.' }, { status: 400 });
  if (phoneKey(p).length !== 10) return NextResponse.json({ error: 'Enter a valid phone number, like 0803 123 4567.' }, { status: 400 });
  if (e && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return NextResponse.json({ error: 'That email does not look right.' }, { status: 400 });
  if (!password || password.length < 8)
    return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
  if (!/^\d{4,6}$/.test(pin || ''))
    return NextResponse.json({ error: 'Recovery PIN must be 4 to 6 digits.' }, { status: 400 });

  const exists = await sql`
    SELECT 1 FROM users
    WHERE right(regexp_replace(phone, '\\D', '', 'g'), 10) = ${phoneKey(p)} OR (${e}::text IS NOT NULL AND email = ${e}) LIMIT 1`;
  if (exists.length) return NextResponse.json({ error: 'An account already uses that phone or email.' }, { status: 409 });

  const [hash, pinHash] = await Promise.all([bcrypt.hash(password, 10), bcrypt.hash(pin, 10)]);
  const rows = await sql`
    INSERT INTO users (phone, email, password_hash, full_name, recovery_pin_hash, is_admin)
    VALUES (${p}, ${e}, ${hash}, ${n}, ${pinHash}, ${isOwnerPhone(p)}) RETURNING id`;
  await createSession(rows[0].id);
  return NextResponse.json({ ok: true });
}
