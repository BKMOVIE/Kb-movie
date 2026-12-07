'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export async function api(url, method = 'POST', body) {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// Resizes an image file in the browser to ~480px wide WebP and returns a data URL.
export async function resizeToWebp(file, width = 480) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('Could not read that image.')); i.src = url; });
    const w = Math.min(width, img.naturalWidth);
    const h = Math.round((img.naturalHeight / img.naturalWidth) * w);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    let data = c.toDataURL('image/webp', 0.82);
    if (!data.startsWith('data:image/webp')) data = c.toDataURL('image/jpeg', 0.85);
    return data;
  } finally { URL.revokeObjectURL(url); }
}

export async function uploadImage(file, width) {
  const data = await resizeToWebp(file, width);
  return api('/api/admin/image', 'POST', { data });
}

const TABS = [
  ['/admin', 'Dashboard'], ['/admin/users', 'Users'], ['/admin/transactions', 'Transactions'],
  ['/admin/films', 'Films'], ['/admin/messages', 'Messages'], ['/admin/settings', 'Settings'],
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="a-nav" aria-label="Admin">
      {TABS.map(([href, label]) => {
        const on = href === '/admin' ? path === '/admin' : path.startsWith(href);
        return <Link key={href} href={href} className={on ? 'on' : ''} prefetch={false}>{label}</Link>;
      })}
    </nav>
  );
}

// A button that calls the API and refreshes the page; optional confirm text.
export function ActButton({ url, method = 'POST', body, confirmText, children, className = 'x-btn', done }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const router = useRouter();
  async function go() {
    if (confirmText && !confirm(confirmText)) return;
    setBusy(true); setMsg('');
    try { const d = await api(url, method, body); setMsg(d.message || ''); done ? done(d) : router.refresh(); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  }
  return (
    <>
      <button type="button" className={className} onClick={go} disabled={busy}>{busy ? 'Please wait...' : children}</button>
      {msg && <span className="a-msg">{msg}</span>}
    </>
  );
}
