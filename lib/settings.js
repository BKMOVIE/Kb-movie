import crypto from 'crypto';
import { sql } from './db';

// Keys the admin Settings page manages. secret: encrypted at rest and shown masked.
export const SETTING_FIELDS = [
  { key: 'paystack_secret', label: 'Paystack secret key', secret: true, group: 'Paystack', placeholder: 'sk_live_...' },
  { key: 'paystack_public', label: 'Paystack public key', group: 'Paystack', placeholder: 'pk_live_...' },
  { key: 'bunny_api_key', label: 'Bunny Stream API key', secret: true, group: 'Bunny Stream', placeholder: 'Stream library API key' },
  { key: 'bunny_library_id', label: 'Bunny Stream library id', group: 'Bunny Stream', placeholder: '757574' },
  { key: 'firebase_web_config', label: 'Firebase web config (JSON)', group: 'Firebase', textarea: true, json: true, placeholder: '{"apiKey":"...","authDomain":"...","projectId":"...","messagingSenderId":"...","appId":"..."}' },
  { key: 'firebase_vapid_key', label: 'Firebase Web Push certificate (VAPID public key)', group: 'Firebase', placeholder: 'B...' },
  { key: 'firebase_service_account', label: 'Firebase service account (JSON)', secret: true, group: 'Firebase', textarea: true, json: true, placeholder: '{"type":"service_account",...}' },
  { key: 'vip_weekly', label: 'VIP Weekly price (Naira)', group: 'VIP prices', number: true, placeholder: '800' },
  { key: 'vip_monthly', label: 'VIP Monthly price (Naira)', group: 'VIP prices', number: true, placeholder: '1500' },
  { key: 'vip_yearly', label: 'VIP Yearly price (Naira)', group: 'VIP prices', number: true, placeholder: '15000' },
  { key: 'whatsapp', label: 'WhatsApp number', group: 'Contact', placeholder: '2348100704760' },
  { key: 'app_version_code', label: 'Version code', group: 'Android app', number: true, placeholder: '4' },
  { key: 'app_version_name', label: 'Version name', group: 'Android app', placeholder: '1.4' },
  { key: 'app_apk_url', label: 'APK URL', group: 'Android app', placeholder: 'https://bkmovie.vercel.app/app/BKMovie.apk' },
  { key: 'app_update_notes', label: 'Update notes', group: 'Android app', textarea: true, placeholder: 'Upload yana ci gaba ko ka fita' },
  { key: 'app_force_update', label: 'Force update (users must update to keep using the app)', group: 'Android app', toggle: true },
  { key: 'nig_poster_chat', label: 'Telegram chat id for posters (the bot sends the poster there, takes its file_id, then deletes it)', group: 'Nigfilm bot', placeholder: '7356306160' },
  { key: 'play_store_url', label: 'Google Play Store URL', group: 'Contact', placeholder: 'https://play.google.com/store/apps/details?id=...' },
];
const SECRET_KEYS = new Set(SETTING_FIELDS.filter((f) => f.secret).map((f) => f.key));

const encKey = () => crypto.createHash('sha256').update(`bk-settings:${process.env.JWT_SECRET || ''}`).digest();

export function encrypt(text) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', encKey(), iv);
  const ct = Buffer.concat([c.update(String(text), 'utf8'), c.final()]);
  return `enc:v1:${iv.toString('base64')}:${c.getAuthTag().toString('base64')}:${ct.toString('base64')}`;
}

export function decrypt(v) {
  if (!v || !v.startsWith('enc:v1:')) return v;
  try {
    const [, , iv, tag, ct] = v.split(':');
    const d = crypto.createDecipheriv('aes-256-gcm', encKey(), Buffer.from(iv, 'base64'));
    d.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([d.update(Buffer.from(ct, 'base64')), d.final()]).toString('utf8');
  } catch {
    return null;
  }
}

let cache = null;
let cacheAt = 0;

// All settings, decrypted. Cached for 20 seconds per server instance.
export async function getSettings() {
  if (cache && Date.now() - cacheAt < 20000) return cache;
  const rows = await sql`SELECT key, value FROM settings`;
  const out = {};
  for (const r of rows) out[r.key] = SECRET_KEYS.has(r.key) ? decrypt(r.value) : r.value;
  cache = out;
  cacheAt = Date.now();
  return out;
}

export async function getSetting(key) {
  return (await getSettings())[key] || null;
}

export async function saveSetting(key, value) {
  const v = value == null || value === '' ? null : SECRET_KEYS.has(key) ? encrypt(value) : String(value);
  if (v == null) await sql`DELETE FROM settings WHERE key = ${key}`;
  else await sql`INSERT INTO settings (key, value, updated_at) VALUES (${key}, ${v}, NOW())
                 ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;
  cache = null;
}

export const mask = (v) => (v ? `•••• ${String(v).slice(-4)}` : '');

// ---- derived values used across the site ----
export async function getVipPlans() {
  const s = await getSettings();
  const n = (k, d) => (Number(s[k]) > 0 ? Math.round(Number(s[k])) : d);
  return {
    weekly: { label: 'VIP Weekly', price: n('vip_weekly', 800), days: 7, per: 'per week' },
    monthly: { label: 'VIP Monthly', price: n('vip_monthly', 1500), days: 30, per: 'per month' },
    yearly: { label: 'VIP Yearly', price: n('vip_yearly', 15000), days: 365, per: 'per year' },
  };
}

export async function getPaystackSecret() {
  return (await getSetting('paystack_secret')) || process.env.PAYSTACK_SECRET_KEY || null;
}

export async function getBunny() {
  const s = await getSettings();
  return {
    apiKey: s.bunny_api_key || process.env.BUNNY_STREAM_API_KEY || null,
    libraryId: s.bunny_library_id || process.env.BUNNY_LIBRARY_ID || '757574',
  };
}

function parseJson(v) {
  if (!v) return null;
  try { return JSON.parse(v); } catch { return null; }
}

// Firebase web config (public) + VAPID key; null when not set up.
// Vercel env (NEXT_PUBLIC_FIREBASE_CONFIG / NEXT_PUBLIC_FIREBASE_VAPID_KEY) is read first; admin Settings fill any gap.
export async function getFirebaseWeb() {
  const s = await getSettings();
  const envCfg = parseJson(process.env.NEXT_PUBLIC_FIREBASE_CONFIG);
  const cfg = envCfg?.apiKey && envCfg?.projectId ? envCfg : parseJson(s.firebase_web_config);
  if (!cfg?.apiKey || !cfg?.projectId) return null;
  return { config: cfg, vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || s.firebase_vapid_key || null };
}

// Service account for FCM sends: FIREBASE_SERVICE_ACCOUNT env first, then admin Settings.
export async function getFirebaseServiceAccount() {
  const ok = (sa) => (sa?.private_key && sa?.client_email ? sa : null);
  return ok(parseJson(process.env.FIREBASE_SERVICE_ACCOUNT)) || ok(parseJson(await getSetting('firebase_service_account')));
}

// Which Firebase values are coming from Vercel env (shown on the Settings page).
export const firebaseEnvStatus = () => ({
  firebase_web_config: !!parseJson(process.env.NEXT_PUBLIC_FIREBASE_CONFIG)?.apiKey,
  firebase_vapid_key: !!process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
  firebase_service_account: !!parseJson(process.env.FIREBASE_SERVICE_ACCOUNT)?.private_key,
});

export async function getContact() {
  const s = await getSettings();
  return {
    whatsapp: (s.whatsapp || '2348100704760').replace(/\D/g, ''),
    playStoreUrl: s.play_store_url || process.env.NEXT_PUBLIC_PLAY_STORE_URL || '',
  };
}

// Latest Android app release, read by the app's update check (GET /api/app/version).
export async function getAppVersion() {
  const s = await getSettings();
  const code = Number(s.app_version_code);
  return {
    versionCode: Number.isInteger(code) && code > 0 ? code : 5,
    versionName: s.app_version_name || '1.4',
    apkUrl: s.app_apk_url || 'https://bkmovie.vercel.app/app/BKMovie.apk',
    notes: s.app_update_notes || 'Upload yana ci gaba ko ka fita',
    force: s.app_force_update === '1',
  };
}
