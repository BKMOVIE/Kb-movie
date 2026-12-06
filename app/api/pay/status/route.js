import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Read-only: the callback page polls this until the webhook marks the payment paid.
export async function GET(req) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'login' }, { status: 401 });
  const reference = new URL(req.url).searchParams.get('reference');
  const rows = await sql`
    SELECT status, kind, film_id FROM payments
    WHERE reference = ${reference} AND user_id = ${user.id}`;
  if (!rows[0]) return NextResponse.json({ error: 'not found' }, { status: 404 });
  return NextResponse.json(rows[0]);
}
