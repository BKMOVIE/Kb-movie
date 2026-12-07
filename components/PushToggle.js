'use client';
import { useEffect, useState } from 'react';
import { enablePush, inAndroidApp } from './PushSetup';
import { IconBell } from './Icons';

// "Turn on notifications" row for the Inbox page.
export default function PushToggle() {
  const [state, setState] = useState('loading');
  useEffect(() => {
    if (inAndroidApp()) return setState('app');
    if (typeof Notification === 'undefined' || !('serviceWorker' in navigator)) return setState('unsupported');
    setState(Notification.permission);
  }, []);
  async function on() {
    setState('working');
    setState(await enablePush());
  }
  if (state === 'loading') return null;
  if (state === 'app') return null;
  if (state === 'granted') return <p className="x-note-line"><IconBell /> Notifications are on for this phone.</p>;
  if (state === 'unsupported') return <p className="x-note-line">This browser cannot show notifications.</p>;
  if (state === 'denied') return <p className="x-note-line">Notifications are blocked. Allow them in your browser settings for this site.</p>;
  return (
    <div className="x-pushrow">
      <IconBell />
      <span>Get a notification when we post news or new films.</span>
      <button type="button" className="x-btn x-btn--accent" onClick={on} disabled={state === 'working'}>{state === 'working' ? 'Turning on...' : 'Turn on'}</button>
    </div>
  );
}
