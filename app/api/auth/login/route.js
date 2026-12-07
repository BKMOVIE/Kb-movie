import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import { createSession } from '@/lib/auth';
import { phoneKey, isOwnerPhone } from '@/lib/config';

export async function POST(req) {
  const { login, password } = await req.json();
  const id = (login || '').trim();
  const key = phoneKey(id);
  const rows = id.includes('@')
    ? await sql`SELECT id, phone, password_hash, is_blocked FROM users WHERE email = ${id.toLowerCase()} LIMIT 1`
    : await sql`
        SELECT id, phone, password_hash, is_blocked FROM users
        WHERE phone = ${id.replace(/\s+/g, '')} OR (${key.length === 10} AND right(regexp_replace(phone, '\\D', '', 'g'), 10) = ${key})
        ORDER BY (phone = ${id.replace(/\s+/g, '')}) DESC LIMIT 1`;
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password || '', user.password_hash)))
    return NextResponse.json({ error: 'Wrong phone/email or password.' }, { status: 401 });
  if (user.is_blocked) return NextResponse.json({ error: 'This account is blocked. Contact us on WhatsApp.' }, { status: 403 });
  if (isOwnerPhone(user.phone)) await sql`UPDATE users SET is_admin = TRUE WHERE id = ${user.id} AND NOT is_admin`;
  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
