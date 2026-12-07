'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import PasswordInput from '@/components/PasswordInput';

async function post(body) {
  const res = await fetch('/api/account', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || 'Something went wrong.');
  return d.message;
}

function Box({ title, children, onSubmit, msg, busy, button }) {
  return (
    <form className="x-form x-box" onSubmit={onSubmit}>
      <h2>{title}</h2>
      {children}
      {msg && <p className={msg.ok ? 'x-ok' : 'x-err'}>{msg.t}</p>}
      <button className="x-btn x-btn--accent x-btn--block" disabled={busy}>{busy ? 'Please wait...' : button}</button>
    </form>
  );
}

export default function ProfileForms({ name: n0, email: e0, hasPin }) {
  const router = useRouter();
  const [name, setName] = useState(n0);
  const [email, setEmail] = useState(e0);
  const [pinCur, setPinCur] = useState('');
  const [pin, setPin] = useState('');
  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState({});
  const [busy, setBusy] = useState('');

  const run = (k, body, reset) => async (e) => {
    e.preventDefault();
    setBusy(k); setMsg({});
    try { const t = await post(body); setMsg({ [k]: { ok: true, t } }); reset && reset(); router.refresh(); }
    catch (err) { setMsg({ [k]: { ok: false, t: err.message } }); }
    setBusy('');
  };

  return (
    <>
      <Box title="Profile" button="Save profile" busy={busy === 'p'} msg={msg.p} onSubmit={run('p', { action: 'profile', name, email })}>
        <label>Full name<input className="x-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
        <label>Email (optional)<input className="x-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@mail.com" /></label>
      </Box>
      <Box title={hasPin ? 'Change recovery PIN' : 'Set a recovery PIN'} button="Save PIN" busy={busy === 'k'} msg={msg.k}
        onSubmit={run('k', { action: 'pin', current: pinCur, pin }, () => { setPin(''); setPinCur(''); })}>
        <p className="x-hint">4 to 6 digits. You use it with your phone number to reset a forgotten password.</p>
        <label>Recovery PIN<input className="x-input" inputMode="numeric" pattern="\d{4,6}" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} autoComplete="off" required /></label>
        <label>Current password<PasswordInput value={pinCur} onChange={(e) => setPinCur(e.target.value)} autoComplete="current-password" /></label>
      </Box>
      <Box title="Change password" button="Change password" busy={busy === 'w'} msg={msg.w}
        onSubmit={run('w', { action: 'password', current: cur, password: pw }, () => { setCur(''); setPw(''); })}>
        <label>Current password<PasswordInput value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" /></label>
        <label>New password<PasswordInput value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} autoComplete="new-password" /></label>
      </Box>
    </>
  );
}
