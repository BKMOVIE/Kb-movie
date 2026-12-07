'use client';
import { useEffect, useState } from 'react';
import { IconBell, IconClose } from './Icons';

let fbCfg = null;

// Android app (WebView): native FCM token comes from window.BKApp or the 'bkapp-fcm-token' event.
export const inAndroidApp = () => typeof window !== 'undefined' && !!window.BKApp;
const saveToken = (token, platform) =>
  fetch('/api/push/token', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, platform }) }).catch(() => {});
function hookAndroid() {
  let sent = null;
  const send = (t) => { if (t && t !== sent) { sent = t; saveToken(t, 'android'); } };
  try { send(window.BKApp.getFcmToken && window.BKApp.getFcmToken()); } catch { /* bridge not ready */ }
  const on = (e) => send(e.detail);
  window.addEventListener('bkapp-fcm-token', on);
  return () => window.removeEventListener('bkapp-fcm-token', on);
}

// Registers the service worker, asks permission and saves this browser's FCM token. Returns the permission state.
export async function enablePush() {
  try {
    if (!fbCfg) fbCfg = await fetch('/api/push/config').then((r) => r.json());
    if (!fbCfg?.config || !fbCfg?.vapidKey) return 'unsupported';
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return perm;
    const reg = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    const { initializeApp, getApps } = await import('firebase/app');
    const { getMessaging, getToken, isSupported } = await import('firebase/messaging');
    if (!(await isSupported())) return 'unsupported';
    const app = getApps()[0] || initializeApp(fbCfg.config);
    const token = await getToken(getMessaging(app), { vapidKey: fbCfg.vapidKey, serviceWorkerRegistration: reg });
    if (token) await saveToken(token, 'web');
    return 'granted';
  } catch (e) {
    console.warn('push setup failed', e);
    return 'default';
  }
}

// Shown to signed-in users when push is configured: refreshes the token when already allowed,
// otherwise offers a small "Turn on notifications" bar (once a week at most after "Not now").
export default function PushSetup({ web }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (inAndroidApp()) return hookAndroid(); // the app has its own notification permission; no browser prompt
    if (!web || typeof Notification === 'undefined' || !('serviceWorker' in navigator)) return;
    if (Notification.permission === 'granted') { enablePush(); return; }
    if (Notification.permission === 'denied') return;
    let last = 0;
    try { last = Number(localStorage.getItem('bk-push-ask') || 0); } catch { /* ignore */ }
    if (Date.now() - last > 7 * 864e5) setShow(true);
  }, [web]);
  if (!show) return null;
  const later = () => { try { localStorage.setItem('bk-push-ask', String(Date.now())); } catch { /* ignore */ } setShow(false); };
  return (
    <div className="x-pushbar" role="dialog" aria-label="Notifications">
      <IconBell />
      <span>Turn on notifications for new films and messages?</span>
      <button type="button" className="x-btn x-btn--accent" onClick={async () => { later(); await enablePush(); }}>Turn on</button>
      <button type="button" className="x-icon" aria-label="Not now" onClick={later}><IconClose /></button>
    </div>
  );
}
