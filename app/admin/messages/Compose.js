'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, uploadImage } from '../ui';

export default function Compose() {
  const [to, setTo] = useState('all');
  const [phone, setPhone] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [img, setImg] = useState(null); // { id, url }
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const router = useRouter();

  async function onImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy('img'); setMsg(null);
    try { setImg(await uploadImage(file, 800)); } catch (err) { setMsg({ ok: false, t: err.message }); }
    setBusy('');
  }

  async function send(e) {
    e.preventDefault();
    if (to === 'one' && !phone.trim()) return setMsg({ ok: false, t: "Enter the user's phone number." });
    if (to === 'all' && !confirm('Send this message to every user?')) return;
    setBusy('send'); setMsg(null);
    try {
      const d = await api('/api/admin/messages', 'POST', { title, body, imageId: img?.id, to: to === 'all' ? 'all' : phone });
      setMsg({ ok: true, t: d.message });
      setTitle(''); setBody(''); setImg(null); e.target.reset();
      router.refresh();
    } catch (err) { setMsg({ ok: false, t: err.message }); }
    setBusy('');
  }

  return (
    <form className="x-form a-form a-card" onSubmit={send}>
      <div className="a-seg">
        <button type="button" className={to === 'all' ? 'on' : ''} onClick={() => setTo('all')}>All users</button>
        <button type="button" className={to === 'one' ? 'on' : ''} onClick={() => setTo('one')}>One user</button>
      </div>
      {to === 'one' && <label>User phone<input className="x-input" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="0803 123 4567" /></label>}
      <label>Title<input className="x-input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required placeholder="New film: Sarki Algaita" /></label>
      <label>Message<textarea className="x-input a-textarea" rows={4} value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} required /></label>
      <div className="a-field">
        <span className="a-label">Image (optional)</span>
        <input type="file" accept="image/*" onChange={onImage} aria-label="Message image" />
        {busy === 'img' && <p className="a-help">Uploading image...</p>}
        {img && <div className="a-imgprev"><img src={img.url} alt="" /><button type="button" className="x-btn a-btn-sm" onClick={() => setImg(null)}>Remove</button></div>}
      </div>
      {msg && <p className={msg.ok ? 'x-ok' : 'x-err'}>{msg.t}</p>}
      <button className="x-btn x-btn--accent x-btn--block" disabled={!!busy}>{busy === 'send' ? 'Sending...' : 'Send message'}</button>
    </form>
  );
}
