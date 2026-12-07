import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import { phoneKey } from '@/lib/config';
import { getFirebaseWeb } from '@/lib/settings';
import { verifyFirebaseIdToken } from '@/lib/firebaseVerify';
import { createSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const LIMIT_PER_PHONE = 5; // wrong PINs per phone per 15 minutes
const LIMIT_PER_IP = 20;

// Body: { method: 'pin', phone, pin, password } or { method: 'firebase', idToken, password }
export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const password = body.password || '';
  if (password.length < 8) return NextResponse.json({ error: 'New password must be at least 8 characters.' }, { status: 400 });
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';

  let user;
  if (body.method === 'firebase') {
    const fb = await getFirebaseWeb();
    if (!fb) return NextResponse.json({ error: 'SMS reset is not set up.' }, { status: 400 });
    let claims;
    try { claims = await verifyFirebaseIdToken(body.idToken || '', fb.config.projectId); }
    catch { return NextResponse.json({ error: 'The SMS code could not be confirmed. Try again.' }, { status: 401 }); }
    const key = phoneKey(claims.phone_number);
    if (key.length !== 10) return NextResponse.json({ error: 'No phone number on that code.' }, { status: 400 });
    if (body.phone && phoneKey(body.phone) !== key) return NextResponse.json({ error: 'Phone number does not match.' }, { status: 400 });
    const rows = await sql`SELECT id, is_blocked FROM users WHERE right(regexp_replace(phone, '\\D', '', 'g'), 10) = ${key} LIMIT 1`;
    user = rows[0];
    if (!user) return NextResponse.json({ error: 'No account uses that phone number.' }, { status: 404 });
  } else {
    const key = phoneKey(body.phone);
    if (key.length !== 10) return NextResponse.json({ error: 'Enter the phone number on your account.' }, { status: 400 });
    if (!/^\d{4,6}$/.test(body.pin || '')) return NextResponse.json({ error: 'Enter your 4 to 6 digit recovery PIN.' }, { status: 400 });
    const [byPhone, byIp] = await Promise.all([
      sql`SELECT COUNT(*)::int AS n FROM reset_attempts WHERE k = ${'p:' + key} AND NOT ok AND created_at > NOW() - INTERVAL '15 minutes'`,
      sql`SELECT COUNT(*)::int AS n FROM reset_attempts WHERE k = ${'ip:' + ip} AND NOT ok AND created_at > NOW() - INTERVAL '15 minutes'`,
    ]);
    if (byPhone[0].n >= LIMIT_PER_PHONE || byIp[0].n >= LIMIT_PER_IP)
      return NextResponse.json({ error: 'Too many tries. Wait 15 minutes and try again.' }, { status: 429 });
    const rows = await sql`
      SELECT id, is_blocked, recovery_pin_hash FROM users
      WHERE right(regexp_replace(phone, '\\D', '', 'g'), 10) = ${key} LIMIT 1`;
    const u = rows[0];
    const ok = !!(u?.recovery_pin_hash && (await bcrypt.compare(body.pin, u.recovery_pin_hash)));
    if (!ok) {
      await sql`INSERT INTO reset_attempts (k) VALUES (${'p:' + key}), (${'ip:' + ip})`;
      await sql`DELETE FROM reset_attempts WHERE created_at < NOW() - INTERVAL '1 day'`;
      const msg = u && !u.recovery_pin_hash
        ? 'This account has no recovery PIN yet. Contact us on WhatsApp to reset your password.'
        : 'Phone number or recovery PIN is wrong.';
      return NextResponse.json({ error: msg }, { status: 401 });
    }
    user = u;
  }
  if (user.is_blocked) return NextResponse.json({ error: 'This account is blocked. Contact us on WhatsApp.' }, { status: 403 });
  const hash = await bcrypt.hash(password, 10);
  await sql`UPDATE users SET password_hash = ${hash} WHERE id = ${user.id}`;
  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
