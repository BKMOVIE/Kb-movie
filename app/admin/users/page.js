import Link from 'next/link';
import { sql } from '@/lib/db';
import { prettyPhone, phoneKey } from '@/lib/config';
import { fmtDay, vipActive, userName } from '../parts';
import { IconSearch, IconChevron } from '@/components/Icons';

export const dynamic = 'force-dynamic';

export default async function Users({ searchParams }) {
  const q = (searchParams.q || '').trim();
  const vip = searchParams.vip === '1';
  const digits = phoneKey(q);
  const rows = await sql`
    SELECT u.id, u.full_name, u.phone, u.email, u.created_at, u.vip_until, u.is_admin, u.is_blocked,
           (SELECT COUNT(*)::int FROM purchases p WHERE p.user_id = u.id) AS films
    FROM users u
    WHERE (${q} = '' OR u.full_name ILIKE '%' || ${q} || '%' OR u.email ILIKE '%' || ${q} || '%'
           OR (${digits} <> '' AND regexp_replace(u.phone, '\\D', '', 'g') LIKE '%' || ${digits} || '%'))
      AND (NOT ${vip} OR u.vip_until > NOW())
    ORDER BY u.created_at DESC
    LIMIT 200`;
  return (
    <>
      <h1 className="x-h1">Users</h1>
      <p className="x-sub">{vip ? 'Active VIP members. ' : ''}Showing {rows.length}{rows.length === 200 ? ' (newest 200)' : ''}.</p>
      <form className="a-search" action="/admin/users">
        <div className="x-searchbar"><IconSearch /><input className="x-input" type="search" name="q" defaultValue={q} placeholder="Name, phone or email" aria-label="Search users" /></div>
        {vip && <input type="hidden" name="vip" value="1" />}
      </form>
      <div className="a-chips">
        <Link href="/admin/users" className={!vip ? 'on' : ''} prefetch={false}>All</Link>
        <Link href="/admin/users?vip=1" className={vip ? 'on' : ''} prefetch={false}>VIP</Link>
      </div>
      {rows.length ? (
        <ul className="a-list">
          {rows.map((u) => (
            <li key={u.id}>
              <Link href={`/admin/users/${u.id}`} className="a-item a-item--link" prefetch={false}>
                <div className="a-item__main">
                  <b>{userName(u)}{u.is_admin && <span className="a-pill">Admin</span>}{u.is_blocked && <span className="a-pill a-pill--failed">Blocked</span>}</b>
                  <span>{u.phone ? prettyPhone(u.phone) : u.email || 'No phone'} · Joined {fmtDay(u.created_at)}</span>
                  <span>{vipActive(u) ? <em className="a-vip">VIP until {fmtDay(u.vip_until)}</em> : 'No VIP'} · {u.films} film{u.films === 1 ? '' : 's'}</span>
                </div>
                <IconChevron className="a-chev" />
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="x-sub">No users match.</p>}
    </>
  );
}
