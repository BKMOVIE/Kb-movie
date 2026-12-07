import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { sql } from './db';

const COOKIE = 'bk_session';
const key = () => new TextEncoder().encode(process.env.JWT_SECRET);

export async function createSession(userId) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('30d')
    .sign(key());
  cookies().set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSession() {
  cookies().delete(COOKIE);
}

export async function getUser() {
  const token = cookies().get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    const rows = await sql`
      SELECT id, phone, email, full_name, is_admin, is_blocked, vip_until, created_at,
             (recovery_pin_hash IS NOT NULL) AS has_pin
      FROM users WHERE id = ${payload.uid}`;
    const u = rows[0];
    return u && !u.is_blocked ? u : null;
  } catch {
    return null;
  }
}

export function isVip(user) {
  return !!(user?.vip_until && new Date(user.vip_until) > new Date());
}

// A film opens only if it is free, the user is VIP, or a webhook-confirmed purchase exists.
export async function hasAccess(user, film) {
  if (Number(film.price) === 0) return true;
  if (!user) return false;
  if (isVip(user)) return true;
  const rows = await sql`
    SELECT 1 FROM purchases WHERE user_id = ${user.id} AND film_id = ${film.id} LIMIT 1`;
  return rows.length > 0;
}

// For admin API routes: the signed-in admin, or null.
export async function requireAdmin() {
  const user = await getUser();
  return user?.is_admin ? user : null;
}
