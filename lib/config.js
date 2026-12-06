export const SITE_NAME = 'BK Movie';
export const WHATSAPP = '2348100704760';

export const STUDIOS = ['Algaita', 'Sultan', 'Yusuf Zamani', 'Fikira', 'Mega', 'Gwani Dub Studio'];
export const GENRES = ['Action', 'Drama', 'Romance', 'Comedy', 'Thriller', 'Horror'];

// VIP plans: price in Naira, length in days
export const VIP_PLANS = {
  weekly: { label: 'VIP Weekly', price: 800, days: 7, per: 'per week' },      // 80000 kobo
  monthly: { label: 'VIP Monthly', price: 1500, days: 30, per: 'per month' }, // 150000 kobo
  yearly: { label: 'VIP Yearly', price: 15000, days: 365, per: 'per year' },  // 1500000 kobo
};

export const naira = (n) => (Number(n) === 0 ? 'Free' : `₦${Number(n).toLocaleString('en-NG')}`);

// Google Play listing for the Android app. The footer badge shows only when this is set.
export const PLAY_STORE_URL = process.env.NEXT_PUBLIC_PLAY_STORE_URL || '';
