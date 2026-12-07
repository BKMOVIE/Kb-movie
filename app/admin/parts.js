import Link from 'next/link';
import { naira, prettyPhone } from '@/lib/config';
import { displayTitle, titleCase } from '@/lib/films';

export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Lagos' }) : '');
export const fmtDay = (d) => (d ? new Date(d).toLocaleDateString('en-NG', { dateStyle: 'medium', timeZone: 'Africa/Lagos' }) : '');
export const vipActive = (u) => u.vip_until && new Date(u.vip_until) > new Date();
export const userName = (u) => u.full_name || (u.phone ? prettyPhone(u.phone) : u.email) || `User ${u.id}`;

const PLAN = { weekly: 'VIP Weekly', monthly: 'VIP Monthly', yearly: 'VIP Yearly' };
export const whatFor = (t) => (t.kind === 'vip' ? PLAN[t.plan] || 'VIP' : t.title ? displayTitle(t) : `Film #${t.film_id || '?'}`);

export function TxList({ rows, showUser = true }) {
  if (!rows.length) return <p className="x-sub">No payments yet.</p>;
  return (
    <ul className="a-list">
      {rows.map((t) => (
        <li key={t.reference} className="a-item">
          <div className="a-item__main">
            <b>{whatFor(t)}</b>
            <span>
              {showUser && t.user_id ? <Link href={`/admin/users/${t.user_id}`} prefetch={false}>{t.full_name || prettyPhone(t.phone) || `User ${t.user_id}`}</Link> : null}
              {showUser && t.user_id ? ' · ' : ''}{fmtDateTime(t.paid_at || t.created_at)}
            </span>
            <small className="a-ref">{t.reference}</small>
          </div>
          <div className="a-item__side">
            <b>{naira(t.amount)}</b>
            <span className={`a-pill a-pill--${t.status}`}>{titleCase(t.status)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
