import { naira } from './config';
import { getVipPlans } from './settings';

// VIP plan cards with prices from admin Settings (defaults 800 / 1,500 / 15,000).
export const vipPlanList = async () =>
  Object.entries(await getVipPlans()).map(([key, p]) => ({ key, label: p.label, price: naira(p.price), per: p.per || `${p.days} days`, days: p.days }));

export const fmtDate = (d) => new Date(d).toLocaleDateString('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' });
