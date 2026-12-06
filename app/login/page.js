'use client';
import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthTabs from '@/components/AuthTabs';
import PasswordInput from '@/components/PasswordInput';
import { IconLogin } from '@/components/Icons';
import { WHATSAPP } from '@/lib/config';

function LoginForm() {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const next = useSearchParams().get('next') || '/';

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login, password }),
    });
    const data = await res.json();
    if (res.ok) { router.push(next); router.refresh(); }
    else { setErr(data.error); setBusy(false); }
  }

  return (
    <div className="x-view x-auth">
      <AuthTabs mode="login" next={next} />
      <h1 className="x-h1">Log in</h1>
      <p className="x-sub">Welcome back. Use your phone number or email.</p>
      <form className="x-form" onSubmit={submit}>
        <label>Phone or email<input className="x-input" value={login} onChange={(e) => setLogin(e.target.value)} placeholder="0803 123 4567 or you@mail.com" autoComplete="username" required /></label>
        <label>Password<PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
        <a className="x-forgot" href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hi BK Movie, I forgot my password.')}`} target="_blank" rel="noopener">Forgot password?</a>
        {err && <div className="x-err">{err}</div>}
        <button className="x-btn x-btn--accent x-btn--block" disabled={busy}><IconLogin width="18" height="18" /> {busy ? 'Please wait...' : 'Log in'}</button>
        <Link href="/" className="x-guest">Continue as guest</Link>
      </form>
    </div>
  );
}

export default function Page() {
  return <Suspense><LoginForm /></Suspense>;
}
