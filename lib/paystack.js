import crypto from 'crypto';
import { sql } from './db';
import { VIP_PLANS } from './config';

const API = 'https://api.paystack.co';
const headers = () => ({
  Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
  'Content-Type': 'application/json',
});

export async function initializePayment({ email, amountNaira, reference, metadata }) {
  const res = await fetch(`${API}/transaction/initialize`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      email,
      amount: amountNaira * 100, // Paystack uses kobo
      reference,
      currency: 'NGN',
      callback_url: `${process.env.SITE_URL}/payment/callback`,
      metadata,
    }),
  });
  const json = await res.json();
  if (!json.status) throw new Error(json.message || 'Paystack initialize failed');
  return json.data.authorization_url;
}

export function validSignature(rawBody, signature) {
  if (!signature) return false;
  const hash = crypto
    .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY)
    .update(rawBody)
    .digest('hex');
  const a = Buffer.from(hash);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function verifyWithPaystack(reference) {
  const res = await fetch(`${API}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: headers(),
    cache: 'no-store',
  });
  const json = await res.json();
  return json.status ? json.data : null;
}

// Called ONLY from the webhook. Double-checks with Paystack, then unlocks.
export async function fulfillPayment(reference) {
  const rows = await sql`SELECT * FROM payments WHERE reference = ${reference}`;
  const payment = rows[0];
  if (!payment || payment.status === 'paid') return;

  const tx = await verifyWithPaystack(reference);
  if (!tx || tx.status !== 'success') return;
  if (Number(tx.amount) !== payment.amount * 100 || tx.currency !== 'NGN') {
    await sql`UPDATE payments SET status = 'failed' WHERE reference = ${reference}`;
    return;
  }

  // Atomic: only one webhook delivery can flip pending -> paid
  const updated = await sql`
    UPDATE payments SET status = 'paid', paid_at = NOW()
    WHERE reference = ${reference} AND status = 'pending'
    RETURNING *`;
  if (updated.length === 0) return;

  if (payment.kind === 'film' && payment.film_id) {
    await sql`
      INSERT INTO purchases (user_id, film_id, reference)
      VALUES (${payment.user_id}, ${payment.film_id}, ${reference})
      ON CONFLICT (user_id, film_id) DO NOTHING`;
  }

  if (payment.kind === 'vip') {
    const plan = VIP_PLANS[payment.plan];
    if (!plan) return;
    await sql`
      UPDATE users
      SET vip_until = GREATEST(COALESCE(vip_until, NOW()), NOW()) + make_interval(days => ${plan.days})
      WHERE id = ${payment.user_id}`;
  }
}
