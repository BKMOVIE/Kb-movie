import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';

const DAYS = { weekly: 7, monthly: 30, yearly: 365 };

// Body: { action, ... } — unlock | revoke | vip | unvip | password | block | unblock
export async function POST(req, { params }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  const id = Number(params.id);
  const b = await req.json().catch(() => ({}));
  const u = (await sql`SELECT id, is_admin FROM users WHERE id = ${id}`)[0];
  if (!u) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  switch (b.action) {
    case 'unlock': {
      const filmId = Number(b.filmId);
      const f = await sql`SELECT id, title FROM films WHERE id = ${filmId}`;
      if (!f[0]) return NextResponse.json({ error: 'Pick a film' }, { status: 400 });
      await sql`INSERT INTO purchases (user_id, film_id, reference) VALUES (${id}, ${filmId}, ${`admin_${Date.now()}_${id}_${filmId}`})
                ON CONFLICT (user_id, film_id) DO NOTHING`;
      return NextResponse.json({ ok: true, message: `Unlocked "${f[0].title}".` });
    }
    case 'revoke':
      await sql`DELETE FROM purchases WHERE user_id = ${id} AND film_id = ${Number(b.filmId)}`;
      return NextResponse.json({ ok: true, message: 'Film removed from this user.' });
    case 'vip': {
      const days = DAYS[b.plan] || Math.round(Number(b.days));
      if (!(days > 0 && days <= 3650)) return NextResponse.json({ error: 'Enter the number of days (1 to 3650).' }, { status: 400 });
      const r = await sql`
        UPDATE users SET vip_until = GREATEST(COALESCE(vip_until, NOW()), NOW()) + make_interval(days => ${days})
        WHERE id = ${id} RETURNING vip_until`;
      return NextResponse.json({ ok: true, message: `VIP added: ${days} days.`, vip_until: r[0].vip_until });
    }
    case 'unvip':
      await sql`UPDATE users SET vip_until = NULL WHERE id = ${id}`;
      return NextResponse.json({ ok: true, message: 'VIP removed.' });
    case 'password': {
      if ((b.password || '').length < 8) return NextResponse.json({ error: 'Temporary password must be at least 8 characters.' }, { status: 400 });
      await sql`UPDATE users SET password_hash = ${await bcrypt.hash(b.password, 10)} WHERE id = ${id}`;
      return NextResponse.json({ ok: true, message: 'Password reset. Give the user the temporary password.' });
    }
    case 'block':
      if (u.id === admin.id) return NextResponse.json({ error: 'You cannot block yourself.' }, { status: 400 });
      await sql`UPDATE users SET is_blocked = TRUE WHERE id = ${id}`;
      return NextResponse.json({ ok: true, message: 'User blocked.' });
    case 'unblock':
      await sql`UPDATE users SET is_blocked = FALSE WHERE id = ${id}`;
      return NextResponse.json({ ok: true, message: 'User unblocked.' });
    default:
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  }
}
