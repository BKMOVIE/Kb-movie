import { SignJWT, importPKCS8 } from 'jose';
import { sql } from './db';
import { getFirebaseServiceAccount } from './settings';

let tokenCache = null;

// OAuth access token for FCM HTTP v1, from the service account (JWT bearer grant).
async function accessToken(sa) {
  if (tokenCache && tokenCache.email === sa.client_email && tokenCache.exp > Date.now() + 60000) return tokenCache.token;
  const key = await importPKCS8(sa.private_key, 'RS256');
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/firebase.messaging' })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT', kid: sa.private_key_id })
    .setIssuer(sa.client_email)
    .setSubject(sa.client_email)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  const j = await res.json();
  if (!j.access_token) throw new Error(j.error_description || j.error || 'Could not get Firebase token');
  tokenCache = { token: j.access_token, email: sa.client_email, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return j.access_token;
}

// Sends one notification to every saved browser token (all users, or one user).
// Returns { configured, sent, failed, note }.
export async function sendPush({ userId = null, title, body, imageUrl, link }) {
  const sa = await getFirebaseServiceAccount();
  if (!sa) return { configured: false, sent: 0, failed: 0, note: 'Push is not configured' };
  const tokens = userId
    ? await sql`SELECT token FROM fcm_tokens WHERE user_id = ${userId}`
    : await sql`SELECT token FROM fcm_tokens`;
  if (!tokens.length) return { configured: true, sent: 0, failed: 0, note: 'No devices have turned on notifications yet' };

  let token;
  try { token = await accessToken(sa); } catch (e) { return { configured: true, sent: 0, failed: tokens.length, note: e.message }; }
  const url = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;
  const short = String(body).slice(0, 240);
  const base = (process.env.SITE_URL || 'https://bkmovie.vercel.app').replace(/\/$/, '');
  const abs = (u) => (u && u.startsWith('/') ? base + u : u);
  imageUrl = abs(imageUrl);
  let sent = 0, failed = 0;
  const dead = [];
  const one = async ({ token: t }) => {
    const message = {
      token: t,
      notification: { title, body: short, ...(imageUrl ? { image: imageUrl } : {}) },
      webpush: {
        notification: { title, body: short, icon: `${base}/icon-192.png`, ...(imageUrl ? { image: imageUrl } : {}) },
        fcm_options: { link: abs(link || '/inbox') },
      },
      // data.url / data.image: read by the Android app (WebView wrapper) to open the right page and show the picture.
      data: { url: abs(link || '/inbox'), title: String(title), body: short, ...(imageUrl ? { image: imageUrl } : {}) },
      android: { priority: 'high', ...(imageUrl ? { notification: { image: imageUrl } } : {}) },
    };
    const r = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) });
    if (r.ok) { sent++; return; }
    failed++;
    const j = await r.json().catch(() => ({}));
    const code = JSON.stringify(j);
    if (r.status === 404 || /UNREGISTERED|registration-token-not-registered|INVALID_ARGUMENT/.test(code)) dead.push(t);
  };
  for (let i = 0; i < tokens.length; i += 25) await Promise.all(tokens.slice(i, i + 25).map(one));
  if (dead.length) await sql`DELETE FROM fcm_tokens WHERE token = ANY(${dead})`;
  return { configured: true, sent, failed, note: dead.length ? `${dead.length} old device tokens removed` : null };
}
