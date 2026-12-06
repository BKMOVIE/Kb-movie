import { VIP_PLANS, naira } from './config';

export const vipPlanList = () =>
  Object.entries(VIP_PLANS).map(([key, p]) => ({ key, label: p.label, price: naira(p.price), per: p.per || `${p.days} days`, days: p.days }));

export const fmtDate = (d) => new Date(d).toLocaleDateString('en-NG', { dateStyle: 'medium' });
