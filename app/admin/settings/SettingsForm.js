'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../ui';

export default function SettingsForm({ fields, envNotes, webhook }) {
  const groups = [...new Set(fields.map((f) => f.group))];
  const [vals, setVals] = useState(Object.fromEntries(fields.map((f) => [f.key, f.value])));
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState('');
  const router = useRouter();

  async function save(group) {
    setBusy(group); setMsg({});
    const values = Object.fromEntries(fields.filter((f) => f.group === group).map((f) => [f.key, vals[f.key]]));
    try {
      const d = await api('/api/admin/settings', 'POST', { values });
      setMsg({ [group]: { ok: true, t: d.message } });
      setVals((v) => ({ ...v, ...Object.fromEntries(fields.filter((f) => f.group === group && f.secret).map((f) => [f.key, ''])) }));
      router.refresh();
    } catch (e) { setMsg({ [group]: { ok: false, t: e.message } }); }
    setBusy('');
  }
  async function clear(f) {
    if (!confirm(`Remove the saved ${f.label}?`)) return;
    try { await api('/api/admin/settings', 'POST', { clear: f.key }); router.refresh(); } catch (e) { alert(e.message); }
  }

  return (
    <div className="a-settings">
      {groups.map((g) => (
        <section key={g} className="a-card x-form">
          <h3>{g}</h3>
          {g === 'Paystack' && <p className="a-help">Webhook URL for Paystack (Settings, API Keys and Webhooks): <code className="a-code">{webhook}</code>{envNotes.paystack ? ' The secret key is currently read from the server environment.' : ''}</p>}
          {g === 'Android app' && <p className="a-help">The app checks <code className="a-code">/api/app/version</code> on start. Raise the version code when you upload a new APK; empty fields use the built-in defaults.</p>}
          {g === 'Firebase' && <p className="a-help">Values set on the server (Vercel) are used first; anything saved here fills the gaps.</p>}
          {fields.filter((f) => f.group === g).map((f) => (
            f.toggle ? (
            <label key={f.key} className="x-check"><input type="checkbox" checked={!!vals[f.key]} onChange={(e) => setVals({ ...vals, [f.key]: e.target.checked })} /> {f.label}</label>
            ) : (
            <label key={f.key}>
              <span className="a-labelrow">{f.label}{f.env && <em className="a-pill a-pill--paid">Set on server</em>}{f.saved && <em className="a-pill">Saved {f.saved}</em>}</span>
              {f.textarea ? (
                <textarea className={`x-input a-textarea${f.json ? ' a-mono' : ''}`} rows={4} value={vals[f.key]} placeholder={f.saved ? 'Saved. Paste a new value to replace it.' : f.placeholder} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} spellCheck={false} autoComplete="off" />
              ) : (
                <input className="x-input" type={f.secret ? 'password' : 'text'} inputMode={f.number ? 'numeric' : undefined} value={vals[f.key]} placeholder={f.saved ? 'Saved. Type a new value to replace it.' : f.placeholder} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} autoComplete="off" />
              )}
              {f.secret && f.saved && <button type="button" className="a-link" onClick={() => clear(f)}>Remove saved value</button>}
            </label>
            )
          ))}
          {msg[g] && <p className={msg[g].ok ? 'x-ok' : 'x-err'}>{msg[g].t}</p>}
          <button type="button" className="x-btn x-btn--accent x-btn--block" disabled={busy === g} onClick={() => save(g)}>{busy === g ? 'Saving...' : `Save ${g}`}</button>
        </section>
      ))}
    </div>
  );
}
