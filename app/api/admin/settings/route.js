import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { SETTING_FIELDS, saveSetting } from '@/lib/settings';

// Body: { values: { key: value } }. Empty secret fields are ignored (keeps the saved value); clear: { clear: key }.
export async function POST(req) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admins only' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const fields = new Map(SETTING_FIELDS.map((f) => [f.key, f]));
  if (b.clear && fields.has(b.clear)) {
    await saveSetting(b.clear, null);
    return NextResponse.json({ ok: true, message: 'Cleared.' });
  }
  for (const [k, raw] of Object.entries(b.values || {})) {
    const f = fields.get(k);
    if (!f) continue;
    if (f.toggle) { await saveSetting(k, raw === true || raw === '1' ? '1' : null); continue; }
    const v = String(raw ?? '').trim();
    if (f.secret && !v) continue;
    if (f.number && v && !(Number(v) > 0)) return NextResponse.json({ error: `${f.label} must be a number above 0.` }, { status: 400 });
    if (f.json && v) {
      try { JSON.parse(v); } catch { return NextResponse.json({ error: `${f.label} is not valid JSON.` }, { status: 400 }); }
    }
    await saveSetting(k, v || null);
  }
  return NextResponse.json({ ok: true, message: 'Settings saved.' });
}
