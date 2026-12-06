'use client';
import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';

// Paystack sends the user back here. We do NOT unlock anything here:
// we only wait until the webhook has confirmed the payment in the database.
function Waiting() {
  const params = useSearchParams();
  const reference = params.get('reference') || params.get('trxref');
  const router = useRouter();
  const [state, setState] = useState('checking');

  useEffect(() => {
    if (!reference) { setState('missing'); return; }
    let tries = 0;
    const timer = setInterval(async () => {
      tries++;
      const res = await fetch(`/api/pay/status?reference=${encodeURIComponent(reference)}`, { cache: 'no-store' });
      if (res.ok) {
        const p = await res.json();
        if (p.status === 'paid') {
          clearInterval(timer);
          setState('paid');
          router.refresh();
          setTimeout(() => router.push(p.kind === 'film' && p.film_id ? `/watch/${p.film_id}` : '/vip'), 1200);
          return;
        }
        if (p.status === 'failed') { clearInterval(timer); setState('failed'); return; }
      }
      if (tries >= 30) { clearInterval(timer); setState('slow'); }
    }, 2000);
    return () => clearInterval(timer);
  }, [reference, router]);

  const msg = {
    checking: ['⏳ Confirming your payment…', 'This usually takes a few seconds. Please keep this page open.'],
    paid: ['✅ Payment confirmed!', 'Opening your film now…'],
    failed: ['❌ Payment not completed', 'No money was taken for this film. Please try again.'],
    slow: ['⏳ Still confirming', 'Paystack has not confirmed yet. Refresh this page in a minute, or contact us on WhatsApp with your reference.'],
    missing: ['Something went wrong', 'No payment reference was found.'],
  }[state];

  return (
    <div className="form-card" style={{ textAlign: 'center' }}>
      <h2>{msg[0]}</h2>
      <p className="muted">{msg[1]}</p>
      {reference && <p className="muted">Reference: {reference}</p>}
      {state !== 'checking' && state !== 'paid' && <Link href="/" className="btn">Back home</Link>}
    </div>
  );
}

export default function Page() {
  return <Suspense><Waiting /></Suspense>;
}
