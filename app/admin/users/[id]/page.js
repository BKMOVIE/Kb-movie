import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { prettyPhone } from '@/lib/config';
import { displayTitle } from '@/lib/films';
import { TxList, fmtDay, fmtDateTime, vipActive, userName } from '../../parts';
import { ActButton } from '../../ui';
import UserTools from './UserTools';

export const dynamic = 'force-dynamic';

export default async function UserDetail({ params }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const u = (await sql`SELECT * FROM users WHERE id = ${id}`)[0];
  if (!u) notFound();
  const [owned, txs, films] = await Promise.all([
    sql`SELECT p.film_id, p.reference, p.created_at, f.title FROM purchases p JOIN films f ON f.id = p.film_id WHERE p.user_id = ${id} ORDER BY p.created_at DESC`,
    sql`SELECT p.*, f.title FROM payments p LEFT JOIN films f ON f.id = p.film_id WHERE p.user_id = ${id} ORDER BY p.created_at DESC LIMIT 100`,
    sql`SELECT id, title FROM films ORDER BY title`,
  ]);
  const ownedIds = new Set(owned.map((o) => o.film_id));
  return (
    <>
      <Link href="/admin/users" className="a-back" prefetch={false}>All users</Link>
      <h1 className="x-h1">{userName(u)}</h1>
      <p className="x-sub">User #{u.id}{u.is_admin ? ' · Admin' : ''}{u.is_blocked ? ' · Blocked' : ''}</p>
      <dl className="a-dl">
        <div><dt>Phone</dt><dd>{u.phone ? prettyPhone(u.phone) : 'None'}</dd></div>
        <div><dt>Email</dt><dd>{u.email || 'None'}</dd></div>
        <div><dt>Joined</dt><dd>{fmtDateTime(u.created_at)}</dd></div>
        <div><dt>VIP</dt><dd>{vipActive(u) ? `Active until ${fmtDateTime(u.vip_until)}` : u.vip_until ? `Ended ${fmtDay(u.vip_until)}` : 'Never'}</dd></div>
        <div><dt>Recovery PIN</dt><dd>{u.recovery_pin_hash ? 'Set' : 'Not set'}</dd></div>
      </dl>

      <UserTools userId={u.id} films={films.filter((f) => !ownedIds.has(f.id)).map((f) => ({ id: f.id, title: displayTitle(f) }))} vip={vipActive(u)} blocked={u.is_blocked} />

      <h2 className="x-h2">Films owned ({owned.length})</h2>
      {owned.length ? (
        <ul className="a-list">
          {owned.map((o) => (
            <li key={o.film_id} className="a-item">
              <div className="a-item__main">
                <b><Link href={`/film/${o.film_id}`} prefetch={false}>{displayTitle(o)}</Link></b>
                <span>{o.reference?.startsWith('admin_') ? 'Given by admin' : 'Bought'} · {fmtDay(o.created_at)}</span>
              </div>
              <div className="a-item__side">
                <ActButton url={`/api/admin/users/${u.id}`} body={{ action: 'revoke', filmId: o.film_id }} confirmText={`Remove "${displayTitle(o)}" from this user?`} className="x-btn a-btn-sm">Revoke</ActButton>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="x-sub">No films yet.</p>}

      <h2 className="x-h2">Transactions</h2>
      <TxList rows={txs} showUser={false} />
    </>
  );
}
