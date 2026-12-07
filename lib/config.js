export const SITE_NAME = 'BK Movie';
export const WHATSAPP = '2348100704760';

export const STUDIOS = ['Algaita', 'Sultan', 'Yusuf Zamani', 'Fikira', 'Mega', 'Gwani Dub Studio'];
export const GENRES = ['Action', 'Drama', 'Romance', 'Comedy', 'Thriller', 'Horror'];


export const naira = (n) => (Number(n) === 0 ? 'Free' : `₦${Number(n).toLocaleString('en-NG')}`);

// VIP prices, WhatsApp number and the Play Store link live in admin Settings (lib/settings.js).
// Owner phone: gets admin rights automatically on sign up / log in.
export const OWNER_PHONES = ['08100704760', '+2348100704760', '2348100704760'];

// Last 10 digits of a Nigerian phone, so 0810..., +234810... and 234810... all match.
export const phoneKey = (p) => String(p || '').replace(/\D/g, '').slice(-10);
export const isOwnerPhone = (p) => phoneKey(p) === '8100704760';
export const prettyPhone = (digits) => {
  const d = String(digits || '').replace(/\D/g, '');
  const local = d.startsWith('234') ? `0${d.slice(3)}` : d;
  return local.length === 11 ? `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}` : local;
};
