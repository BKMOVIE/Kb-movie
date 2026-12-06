'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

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
    <form className="form-card" onSubmit={submit}>
      <h1 style={{ marginTop: 0 }}>Log in</h1>
      <label>Phone number or email</label>
      <input value={login} onChange={(e) => setLogin(e.target.value)} placeholder="0803 123 4567" required />
      <label>Password</label>
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      {err && <div className="error">{err}</div>}
      <button className="btn block" style={{ marginTop: 18 }} disabled={busy}>{busy ? 'Please wait…' : 'Log in'}</button>
      <p className="muted" style={{ textAlign: 'center' }}>
        New here? <Link href={`/register?next=${encodeURIComponent(next)}`} style={{ color: 'var(--orange-dark)', fontWeight: 700 }}>Create an account</Link>
      </p>
    </form>
  );
}

export default function Page() {
  return <Suspense><LoginForm /></Suspense>;
}
