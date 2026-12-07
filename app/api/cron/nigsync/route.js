import { NextResponse } from 'next/server';
import { runNigSync, getLastNigSync } from '@/lib/nigsync';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Daily Vercel cron (vercel.json). Throttled to one run per 10 minutes, so calling it is harmless.
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const r = await runNigSync({ gapMinutes: 10, trigger: 'cron' });
  if (r.skipped) {
    const last = await getLastNigSync();
    return NextResponse.json({ skipped: true, last: last && { ok: last.ok, at: last.at, trigger: last.trigger, found: last.found, added: last.added, remaining: last.remaining, hidden: last.hidden, error: last.error } });
  }
  return NextResponse.json(r);
}
