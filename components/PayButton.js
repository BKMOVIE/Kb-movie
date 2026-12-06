'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

// kind: 'film' (with filmId) or 'vip' (with plan). Sends the user to Paystack checkout.
export default function PayButton({ kind, filmId, plan, children, className = 'x-btn x-btn--accent x-btn--block' }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();

  async function pay() {
    setBusy(true);
    setErr('');
    const res = await fetch('/api/pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, filmId, plan }),
    });
    if (res.status === 401) {
      router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    const data = await res.json();
    if (data.url) {
      location.href = data.url;
    } else {
      setErr(data.error || 'Payment could not start. Try again.');
      setBusy(false);
    }
  }

  return (
    <>
      <button className={className} onClick={pay} disabled={busy}>
        {busy ? 'Opening Paystack...' : children}
      </button>
      {err && <div className="x-err">{err}</div>}
    </>
  );
}
