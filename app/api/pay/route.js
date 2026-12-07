import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { sql } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { initializePayment } from '@/lib/paystack';
import { getVipPlans } from '@/lib/settings';

// Body: { kind: 'film', filmId } or { kind: 'vip', plan: 'weekly' | 'monthly' | 'yearly' }
// VIP amounts come from admin Settings (Naira); initializePayment sends kobo: 80000 / 150000 / 1500000.
export async function POST(req) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'login' }, { status: 401 });

  const body = await req.json();
  let amount, filmId = null, plan = null;

  if (body.kind === 'film') {
    const rows = await sql`SELECT id, price FROM visible_films WHERE id = ${Number(body.filmId)}`;
    // (hidden films cannot be bought)
    if (!rows[0]) return NextResponse.json({ error: 'Film not found' }, { status: 404 });
    if (Number(rows[0].price) === 0) return NextResponse.json({ error: 'This film is free' }, { status: 400 });
    amount = rows[0].price;
    filmId = rows[0].id;
  } else if (body.kind === 'vip' && (await getVipPlans())[body.plan]) {
    amount = (await getVipPlans())[body.plan].price;
    plan = body.plan;
  } else {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }

  const reference = `bk_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  await sql`
    INSERT INTO payments (reference, user_id, kind, film_id, plan, amount)
    VALUES (${reference}, ${user.id}, ${body.kind}, ${filmId}, ${plan}, ${amount})`;

  // Paystack needs an email; phone-only users get a placeholder address
  const email = user.email || `${user.phone || 'user' + user.id}@users.bkmovie.app`;

  try {
    const url = await initializePayment({
      email,
      amountNaira: amount,
      reference,
      metadata: { user_id: user.id, kind: body.kind, film_id: filmId, plan },
    });
    return NextResponse.json({ url });
  } catch (err) {
    await sql`UPDATE payments SET status = 'failed' WHERE reference = ${reference}`;
    return NextResponse.json({ error: err.message }, { status: 502 });
  }
}
