import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { runNigSync } from '@/lib/nigsync';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Admin > Films "Sync Nigfilm yanzu": runs now unless a sync is already in progress.
export async function POST() {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  const r = await runNigSync({ gapMinutes: 0, trigger: 'admin' });
  if (r.skipped) return NextResponse.json({ message: 'Ana kan yin sync yanzu, jira kaɗan.' });
  if (!r.ok) return NextResponse.json({ error: `Sync ya kasa: ${r.error}` }, { status: 500 });
  return NextResponse.json({ ...r, message: `An gama: sababbi ${r.added}${r.remaining ? ` (saura ${r.remaining})` : ''}${r.hidden ? `, an ɓoye ${r.hidden}` : ''}.` });
}
