import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { sendPush } from '@/lib/fcm';
import { imageUrl } from '@/lib/images';
import { phoneKey } from '@/lib/config';

// Body: { title, body, imageId?, to: 'all' | phone/user id }
export async function POST(req) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const title = String(b.title || '').trim().slice(0, 120);
  const text = String(b.body || '').trim().slice(0, 2000);
  if (!title || !text) return NextResponse.json({ error: 'Title and message are required.' }, { status: 400 });

  let userId = null;
  if (b.to && b.to !== 'all') {
    const t = String(b.to).trim();
    const rows = /^\d{1,7}$/.test(t)
      ? await sql`SELECT id FROM users WHERE id = ${Number(t)}`
      : await sql`SELECT id FROM users WHERE right(regexp_replace(phone, '\\D', '', 'g'), 10) = ${phoneKey(t)} LIMIT 1`;
    if (!rows[0]) return NextResponse.json({ error: 'No user with that phone number.' }, { status: 404 });
    userId = rows[0].id;
  }
  const imageId = Number(b.imageId) || null;
  const m = (await sql`
    INSERT INTO messages (title, body, image_id, user_id) VALUES (${title}, ${text}, ${imageId}, ${userId}) RETURNING id`)[0];

  const push = await sendPush({ userId, title, body: text, imageUrl: imageUrl(imageId), link: '/inbox' });
  const note = push.configured ? `Push: ${push.sent} sent${push.failed ? `, ${push.failed} failed` : ''}${push.note ? ` (${push.note})` : ''}` : 'Push not configured';
  await sql`UPDATE messages SET push_sent = ${push.sent}, push_note = ${note} WHERE id = ${m.id}`;
  return NextResponse.json({ ok: true, id: m.id, message: `Message saved to inbox. ${note}.` });
}

export async function DELETE(req) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  const id = Number(new URL(req.url).searchParams.get('id'));
  await sql`DELETE FROM messages WHERE id = ${id}`;
  return NextResponse.json({ ok: true });
}
