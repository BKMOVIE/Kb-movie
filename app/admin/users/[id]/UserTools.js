'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../ui';

export default function UserTools({ userId, films, vip, blocked }) {
  const router = useRouter();
  const [film, setFilm] = useState('');
  const [plan, setPlan] = useState('monthly');
  const [days, setDays] = useState('');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState('');

  async function run(key, body, confirmText) {
    if (confirmText && !confirm(confirmText)) return;
    setBusy(key); setMsg({});
    try { const d = await api(`/api/admin/users/${userId}`, 'POST', body); setMsg({ [key]: { ok: true, t: d.message } }); router.refresh(); }
    catch (e) { setMsg({ [key]: { ok: false, t: e.message } }); }
    setBusy('');
  }
  const Msg = ({ k }) => (msg[k] ? <p className={msg[k].ok ? 'x-ok' : 'x-err'}>{msg[k].t}</p> : null);

  return (
    <div className="a-tools">
      <section className="a-card">
        <h3>Unlock a film</h3>
        <select className="x-input" value={film} onChange={(e) => setFilm(e.target.value)} aria-label="Film">
          <option value="">Pick a film</option>
          {films.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}
        </select>
        <button className="x-btn x-btn--accent x-btn--block" disabled={!film || busy === 'unlock'} onClick={() => run('unlock', { action: 'unlock', filmId: Number(film) })}>{busy === 'unlock' ? 'Please wait...' : 'Unlock film'}</button>
        <Msg k="unlock" />
      </section>

      <section className="a-card">
        <h3>VIP</h3>
        <div className="a-seg">
          {[['weekly', '7 days'], ['monthly', '30 days'], ['yearly', '365 days'], ['custom', 'Custom']].map(([k, l]) => (
            <button key={k} type="button" className={plan === k ? 'on' : ''} onClick={() => setPlan(k)}>{l}</button>
          ))}
        </div>
        {plan === 'custom' && <input className="x-input" inputMode="numeric" placeholder="Number of days" value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, ''))} aria-label="Days" />}
        <div className="a-row2">
          <button className="x-btn x-btn--gold" disabled={busy === 'vip' || (plan === 'custom' && !days)} onClick={() => run('vip', plan === 'custom' ? { action: 'vip', days: Number(days) } : { action: 'vip', plan })}>Give VIP</button>
          <button className="x-btn" disabled={!vip || busy === 'vip'} onClick={() => run('vip', { action: 'unvip' }, 'Remove VIP from this user?')}>Remove VIP</button>
        </div>
        <Msg k="vip" />
      </section>

      <section className="a-card">
        <h3>Reset password</h3>
        <p className="a-help">Set a temporary password, then send it to the user. They can change it in Profile.</p>
        <input className="x-input" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Temporary password (8+ characters)" aria-label="Temporary password" autoComplete="off" />
        <button className="x-btn x-btn--block" disabled={pw.length < 8 || busy === 'pw'} onClick={() => run('pw', { action: 'password', password: pw })}>Set temporary password</button>
        <Msg k="pw" />
      </section>

      <section className="a-card">
        <h3>Account</h3>
        <button className={`x-btn x-btn--block${blocked ? '' : ' a-danger'}`} disabled={busy === 'block'}
          onClick={() => run('block', { action: blocked ? 'unblock' : 'block' }, blocked ? null : 'Block this user? They will be logged out and cannot log in.')}>
          {blocked ? 'Unblock user' : 'Block user'}
        </button>
        <Msg k="block" />
      </section>
    </div>
  );
}
