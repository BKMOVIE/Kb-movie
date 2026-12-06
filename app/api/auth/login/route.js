import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import { createSession } from '@/lib/auth';

export async function POST(req) {
  const { login, password } = await req.json();
  const id = (login || '').trim();
  const rows = await sql`
    SELECT id, password_hash FROM users
    WHERE phone = ${id.replace(/\s+/g, '')} OR email = ${id.toLowerCase()} LIMIT 1`;
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password || '', user.password_hash)))
    return NextResponse.json({ error: 'Wrong phone/email or password.' }, { status: 401 });
  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
