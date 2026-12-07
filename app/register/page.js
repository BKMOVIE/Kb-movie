'use client';
import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthTabs from '@/components/AuthTabs';
import PasswordInput from '@/components/PasswordInput';
import { IconUserPlus } from '@/components/Icons';

function RegisterForm() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const next = useSearchParams().get('next') || '/';

  async function submit(e) {
    e.preventDefault();
    if (!agree) return setErr('Please agree to the terms first.');
    setBusy(true);
    setErr('');
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, email, password, pin }),
    });
    const data = await res.json();
    if (res.ok) { router.push(next); router.refresh(); }
    else { setErr(data.error); setBusy(false); }
  }

  return (
    <div className="x-view x-auth">
      <AuthTabs mode="register" next={next} />
      <h1 className="x-h1">Create account</h1>
      <p className="x-sub">Free. Takes 20 seconds.</p>
      <form className="x-form" onSubmit={submit}>
        <label>Full name<input className="x-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
        <label>Phone number<input className="x-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0803 123 4567" inputMode="tel" autoComplete="tel" required /></label>
        <label>Email (optional)<input className="x-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
        <label>Password<PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} autoComplete="new-password" /></label>
        <span className="x-hint">At least 8 characters.</span>
        <label>Recovery PIN<input className="x-input" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={6} pattern="\d{4,6}" placeholder="4 to 6 digits" autoComplete="off" required /></label>
        <span className="x-hint">You need this PIN to reset your password if you forget it. Keep it secret.</span>
        <label className="x-check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I agree to the terms and privacy policy</label>
        {err && <div className="x-err">{err}</div>}
        <button className="x-btn x-btn--accent x-btn--block" disabled={busy}><IconUserPlus width="18" height="18" /> {busy ? 'Please wait...' : 'Start watching'}</button>
        <Link href="/" className="x-guest">Continue as guest</Link>
      </form>
    </div>
  );
}

export default function Page() {
  return <Suspense><RegisterForm /></Suspense>;
}
