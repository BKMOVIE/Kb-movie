export const SITE_NAME = 'BK Movie';
export const WHATSAPP = '2348100704760';

export const STUDIOS = ['Algaita', 'Sultan', 'Yusuf Zamani', 'Fikira', 'Mega', 'Gwani Dub Studio'];
export const GENRES = ['Action', 'Drama', 'Romance', 'Comedy', 'Thriller', 'Horror'];

// VIP plans: price in Naira, length in days
export const VIP_PLANS = {
  weekly: { label: 'VIP Weekly', price: 1000, days: 7 },
  monthly: { label: 'VIP Monthly', price: 3500, days: 30 },
};

export const naira = (n) => (Number(n) === 0 ? 'Free' : `₦${Number(n).toLocaleString('en-NG')}`);
