import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { getUser } from '@/lib/auth';

// Saves this browser's FCM token for the signed-in user.
export async function POST(req) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'login' }, { status: 401 });
  const { token, platform } = await req.json().catch(() => ({}));
  const pf = platform === 'android' ? 'android' : 'web';
  if (!token || token.length > 4096) return NextResponse.json({ error: 'Bad token' }, { status: 400 });
  await sql`INSERT INTO fcm_tokens (token, user_id, platform, updated_at) VALUES (${token}, ${user.id}, ${pf}, NOW())
            ON CONFLICT (token) DO UPDATE SET user_id = EXCLUDED.user_id, platform = EXCLUDED.platform, updated_at = NOW()`;
  return NextResponse.json({ ok: true });
}
