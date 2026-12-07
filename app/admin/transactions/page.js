import Link from 'next/link';
import { sql } from '@/lib/db';
import { naira, phoneKey } from '@/lib/config';
import { TxList } from '../parts';
import { IconSearch } from '@/components/Icons';

export const dynamic = 'force-dynamic';

export default async function Transactions({ searchParams }) {
  const status = ['paid', 'pending', 'failed'].includes(searchParams.status) ? searchParams.status : '';
  const kind = ['film', 'vip'].includes(searchParams.kind) ? searchParams.kind : '';
  const q = (searchParams.q || '').trim();
  const digits = phoneKey(q);
  const rows = await sql`
    SELECT p.*, u.full_name, u.phone, f.title FROM payments p
    LEFT JOIN users u ON u.id = p.user_id LEFT JOIN films f ON f.id = p.film_id
    WHERE (${status} = '' OR p.status = ${status}) AND (${kind} = '' OR p.kind = ${kind})
      AND (${q} = '' OR p.reference ILIKE '%' || ${q} || '%' OR f.title ILIKE '%' || ${q} || '%' OR u.full_name ILIKE '%' || ${q} || '%'
           OR (${digits} <> '' AND regexp_replace(u.phone, '\\D', '', 'g') LIKE '%' || ${digits} || '%'))
    ORDER BY p.created_at DESC LIMIT 300`;
  const total = rows.filter((r) => r.status === 'paid').reduce((s, r) => s + Number(r.amount), 0);
  const link = (o) => {
    const p = new URLSearchParams({ ...(status && { status }), ...(kind && { kind }), ...(q && { q }), ...o });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/admin/transactions${p.toString() ? `?${p}` : ''}`;
  };
  return (
    <>
      <h1 className="x-h1">Transactions</h1>
      <p className="x-sub">{rows.length} shown{rows.length === 300 ? ' (newest 300)' : ''} · Paid total {total ? naira(total) : '₦0'}</p>
      <form className="a-search" action="/admin/transactions">
        <div className="x-searchbar"><IconSearch /><input className="x-input" type="search" name="q" defaultValue={q} placeholder="Reference, film, name or phone" aria-label="Search payments" /></div>
        {status && <input type="hidden" name="status" value={status} />}
        {kind && <input type="hidden" name="kind" value={kind} />}
      </form>
      <div className="a-chips">
        {[['', 'All'], ['paid', 'Paid'], ['pending', 'Pending'], ['failed', 'Failed']].map(([v, l]) => (
          <Link key={l} href={link({ status: v })} className={status === v ? 'on' : ''} prefetch={false}>{l}</Link>
        ))}
        <span className="a-chips__sep" />
        {[['', 'Any'], ['film', 'Films'], ['vip', 'VIP']].map(([v, l]) => (
          <Link key={l} href={link({ kind: v })} className={kind === v ? 'on' : ''} prefetch={false}>{l}</Link>
        ))}
      </div>
      <TxList rows={rows} />
    </>
  );
}
