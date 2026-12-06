'use client';
import { useState } from 'react';
import { IconShare } from './Icons';

export default function ShareButton({ title }) {
  const [done, setDone] = useState(false);
  async function share() {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2000); }
    } catch (e) { /* cancelled */ }
  }
  return <button type="button" className="x-act" onClick={share}><IconShare />{done ? 'Link copied' : 'Share'}</button>;
}
