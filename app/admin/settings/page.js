import { SETTING_FIELDS, getSettings, mask, firebaseEnvStatus } from '@/lib/settings';
import SettingsForm from './SettingsForm';

export const dynamic = 'force-dynamic';

export default async function Settings() {
  const s = await getSettings();
  const env = firebaseEnvStatus();
  const fields = SETTING_FIELDS.map((f) => ({
    ...f,
    value: f.toggle ? s[f.key] === '1' : f.secret ? '' : s[f.key] || '',
    saved: f.secret ? mask(s[f.key]) : '',
    env: !!env[f.key],
  }));
  const envNotes = {
    paystack: !s.paystack_secret && !!process.env.PAYSTACK_SECRET_KEY,
  };
  return (
    <>
      <h1 className="x-h1">Settings</h1>
      <p className="x-sub">Keys are encrypted before they are saved. Saved secret keys show only their last 4 characters.</p>
      <SettingsForm fields={fields} envNotes={envNotes} webhook={`${(process.env.SITE_URL || 'https://bkmovie.vercel.app').replace(/\/$/, '')}/api/paystack/webhook`} />
    </>
  );
}
