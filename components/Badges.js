import { naira } from '@/lib/config';
import { IconCrown } from './Icons';

export function PriceBadge({ film, vip }) {
  if (Number(film.price) === 0) return <span className="x-badge x-badge--free">Free</span>;
  if (vip) return <span className="x-badge x-badge--vip"><IconCrown />VIP</span>;
  return <span className="x-badge x-badge--dark">{naira(film.price)}</span>;
}
