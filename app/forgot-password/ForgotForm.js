'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PasswordInput from '@/components/PasswordInput';
import { IconKey, IconShield } from '@/components/Icons';

// 0803 123 4567 / 234803... / +234803... -> +2348031234567
const toE164 = (p) => {
  const d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('234') && d.length === 13) return `+${d}`;
  if (d.startsWith('0') && d.length === 11) return `+234${d.slice(1)}`;
  if (d.length === 10) return `+234${d}`;
  return null;
};

export default function ForgotForm({ firebaseConfig, whatsapp }) {
  const [mode, setMode] = useState(firebaseConfig ? 'sms' : 'pin');
  const [step, setStep] = useState('phone'); // sms: phone -> code -> done
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const confirmRef = useRef(null);
  const verifierRef = useRef(null);
  const router = useRouter();

  async function finish(body) {
    const res = await fetch('/api/auth/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || 'Could not reset your password.');
    setStep('done');
    setTimeout(() => { router.push('/'); router.refresh(); }, 1500);
  }

  async function sendCode(e) {
    e.preventDefault();
    setErr('');
    const e164 = toE164(phone);
    if (!e164) return setErr('Enter the phone number on your account, like 0803 123 4567.');
    setBusy(true);
    try {
      const { initializeApp, getApps } = await import('firebase/app');
      const { getAuth, RecaptchaVerifier, signInWithPhoneNumber } = await import('firebase/auth');
      const app = getApps()[0] || initializeApp(firebaseConfig);
      const auth = getAuth(app);
      if (!verifierRef.current) verifierRef.current = new RecaptchaVerifier(auth, 'x-recaptcha', { size: 'invisible' });
      confirmRef.current = await signInWithPhoneNumber(auth, e164, verifierRef.current);
      setStep('code');
    } catch (e2) {
      const c = String(e2?.code || e2?.message || '');
      setErr(/too-many|quota/.test(c) ? 'SMS limit reached for today. Use your recovery PIN instead, or try tomorrow.'
        : /invalid-phone/.test(c) ? 'That phone number is not valid.'
        : 'Could not send the SMS code. Try again, or use your recovery PIN.');
      try { verifierRef.current?.clear(); } catch { /* ignore */ }
      verifierRef.current = null;
    }
    setBusy(false);
  }

  async function confirmCode(e) {
    e.preventDefault();
    setErr('');
    if (password.length < 8) return setErr('New password must be at least 8 characters.');
    setBusy(true);
    try {
      const cred = await confirmRef.current.confirm(code.trim());
      const idToken = await cred.user.getIdToken();
      await finish({ method: 'firebase', idToken, phone, password });
      cred.user.auth.signOut().catch(() => {});
    } catch (e2) {
      setErr(/invalid-verification-code|code-expired/.test(String(e2?.code)) ? 'That code is wrong or expired.' : e2.message);
    }
    setBusy(false);
  }

  async function pinReset(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try { await finish({ method: 'pin', phone, pin, password }); } catch (e2) { setErr(e2.message); }
    setBusy(false);
  }

  if (step === 'done') {
    return (
      <div className="x-view x-auth">
        <div className="x-empty"><IconShield /><h2>Password changed</h2><p>You are logged in. Taking you home...</p></div>
      </div>
    );
  }

  return (
    <div className="x-view x-auth">
      <Link href="/login" className="x-backlink" prefetch={false}>Back to log in</Link>
      <h1 className="x-h1">Reset password</h1>
      <p className="x-sub">{mode === 'sms' ? 'We will text a code to the phone number on your account.' : 'Use the phone number and recovery PIN you set when you signed up.'}</p>

      {firebaseConfig && (
        <div className="x-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'sms'} className={mode === 'sms' ? 'on' : ''} onClick={() => { setMode('sms'); setErr(''); }}>SMS code</button>
          <button type="button" role="tab" aria-selected={mode === 'pin'} className={mode === 'pin' ? 'on' : ''} onClick={() => { setMode('pin'); setErr(''); }}>Recovery PIN</button>
        </div>
      )}

      {mode === 'sms' && step === 'phone' && (
        <form className="x-form" onSubmit={sendCode}>
          <label>Phone number<input className="x-input" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="0803 123 4567" required /></label>
          {err && <div className="x-err">{err}</div>}
          <div id="x-recaptcha" />
          <button className="x-btn x-btn--accent x-btn--block" disabled={busy}>{busy ? 'Sending code...' : 'Send code'}</button>
        </form>
      )}

      {mode === 'sms' && step === 'code' && (
        <form className="x-form" onSubmit={confirmCode}>
          <p className="x-hint">Code sent to {phone}. <button type="button" className="x-linkbtn" onClick={() => { setStep('phone'); setCode(''); }}>Change number</button></p>
          <label>6-digit code<input className="x-input" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required /></label>
          <label>New password<PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} autoComplete="new-password" /></label>
          <span className="x-hint">At least 8 characters.</span>
          {err && <div className="x-err">{err}</div>}
          <button className="x-btn x-btn--accent x-btn--block" disabled={busy}><IconKey width="18" height="18" /> {busy ? 'Please wait...' : 'Set new password'}</button>
        </form>
      )}

      {mode === 'pin' && (
        <form className="x-form" onSubmit={pinReset}>
          <label>Phone number<input className="x-input" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="0803 123 4567" required /></label>
          <label>Recovery PIN<input className="x-input" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} inputMode="numeric" maxLength={6} autoComplete="off" placeholder="4 to 6 digits" required /></label>
          <label>New password<PasswordInput value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} autoComplete="new-password" /></label>
          <span className="x-hint">At least 8 characters.</span>
          {err && <div className="x-err">{err}</div>}
          <button className="x-btn x-btn--accent x-btn--block" disabled={busy}><IconKey width="18" height="18" /> {busy ? 'Please wait...' : 'Set new password'}</button>
        </form>
      )}

      <p className="x-or">No PIN and no SMS? <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hi BK Movie, I forgot my password.')}`} target="_blank" rel="noopener">Message us on WhatsApp</a></p>
    </div>
  );
}
