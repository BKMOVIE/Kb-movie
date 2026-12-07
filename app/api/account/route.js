import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import { getUser } from '@/lib/auth';

// Profile updates. Body: { action: 'profile', name, email } | { action: 'pin', current, pin } | { action: 'password', current, password }
export async function POST(req) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });
  const b = await req.json().catch(() => ({}));

  if (b.action === 'profile') {
    const name = (b.name || '').trim().slice(0, 120) || null;
    const email = (b.email || '').trim().toLowerCase() || null;
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: 'That email does not look right.' }, { status: 400 });
    if (email) {
      const taken = await sql`SELECT 1 FROM users WHERE email = ${email} AND id <> ${user.id}`;
      if (taken.length) return NextResponse.json({ error: 'Another account uses that email.' }, { status: 409 });
    }
    await sql`UPDATE users SET full_name = ${name}, email = ${email} WHERE id = ${user.id}`;
    return NextResponse.json({ ok: true, message: 'Profile saved.' });
  }

  const rows = await sql`SELECT password_hash FROM users WHERE id = ${user.id}`;
  if (!(await bcrypt.compare(b.current || '', rows[0].password_hash)))
    return NextResponse.json({ error: 'Your current password is wrong.' }, { status: 401 });

  if (b.action === 'pin') {
    if (!/^\d{4,6}$/.test(b.pin || '')) return NextResponse.json({ error: 'Recovery PIN must be 4 to 6 digits.' }, { status: 400 });
    await sql`UPDATE users SET recovery_pin_hash = ${await bcrypt.hash(b.pin, 10)} WHERE id = ${user.id}`;
    return NextResponse.json({ ok: true, message: 'Recovery PIN saved.' });
  }
  if (b.action === 'password') {
    if ((b.password || '').length < 8) return NextResponse.json({ error: 'New password must be at least 8 characters.' }, { status: 400 });
    await sql`UPDATE users SET password_hash = ${await bcrypt.hash(b.password, 10)} WHERE id = ${user.id}`;
    return NextResponse.json({ ok: true, message: 'Password changed.' });
  }
  return NextResponse.json({ error: 'Bad request' }, { status: 400 });
}
