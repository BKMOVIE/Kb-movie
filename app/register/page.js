'use client';
import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

function RegisterForm() {
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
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
      body: JSON.stringify({ phone, email, password }),
    });
    const data = await res.json();
    if (res.ok) { router.push(next); router.refresh(); }
    else { setErr(data.error); setBusy(false); }
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <h1 style={{ marginTop: 0 }}>Create account</h1>
      <label>Phone number</label>
      <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0803 123 4567" inputMode="tel" />
      <label>Email <span className="muted">(optional if you gave a phone)</span></label>
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <label>Password</label>
      <div style={{ position: 'relative' }}>
        <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
        <button type="button" onClick={() => setShow(!show)} className="icon-btn" style={{ position: 'absolute', right: 4, top: 3 }}>👁</button>
      </div>
      <div className="muted" style={{ marginTop: 6 }}>At least 8 characters.</div>
      <label className="check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I agree to the terms and privacy policy</label>
      {err && <div className="error">{err}</div>}
      <button className="btn block" style={{ marginTop: 18 }} disabled={busy}>{busy ? 'Please wait…' : '👤 Start watching'}</button>
      <p className="muted" style={{ textAlign: 'center' }}>
        Have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} style={{ color: 'var(--orange-dark)', fontWeight: 700 }}>Log in</Link>
        {' · '}<Link href="/">Continue as guest</Link>
      </p>
    </form>
  );
}

export default function Page() {
  return <Suspense><RegisterForm /></Suspense>;
}
