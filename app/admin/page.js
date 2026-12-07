import Link from 'next/link';
import { sql } from '@/lib/db';
import { naira } from '@/lib/config';
import { TxList } from './parts';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const [u, p, v, f, recent] = await Promise.all([
    sql`SELECT COUNT(*)::int AS n,
               COUNT(*) FILTER (WHERE created_at >= date_trunc('day', NOW() AT TIME ZONE 'Africa/Lagos') AT TIME ZONE 'Africa/Lagos')::int AS today
        FROM users`,
    sql`SELECT COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0)::int AS revenue,
               COUNT(*) FILTER (WHERE status = 'paid')::int AS sales,
               COUNT(*) FILTER (WHERE status = 'paid' AND paid_at >= date_trunc('day', NOW() AT TIME ZONE 'Africa/Lagos') AT TIME ZONE 'Africa/Lagos')::int AS today_n,
               COALESCE(SUM(amount) FILTER (WHERE status = 'paid' AND paid_at >= date_trunc('day', NOW() AT TIME ZONE 'Africa/Lagos') AT TIME ZONE 'Africa/Lagos'), 0)::int AS today_sum
        FROM payments`,
    sql`SELECT COUNT(*)::int AS n FROM users WHERE vip_until > NOW()`,
    sql`SELECT COUNT(*)::int AS n, COUNT(*) FILTER (WHERE is_hidden)::int AS hidden FROM films`,
    sql`SELECT p.*, u.full_name, u.phone, f.title FROM payments p
        LEFT JOIN users u ON u.id = p.user_id LEFT JOIN films f ON f.id = p.film_id
        ORDER BY p.created_at DESC LIMIT 8`,
  ]);
  const stats = [
    ['Users', u[0].n.toLocaleString('en-NG'), `${u[0].today} joined today`, '/admin/users'],
    ['Revenue', naira(p[0].revenue) === 'Free' ? '₦0' : naira(p[0].revenue), `${p[0].sales} paid sales`, '/admin/transactions?status=paid'],
    ["Today's sales", p[0].today_sum ? naira(p[0].today_sum) : '₦0', `${p[0].today_n} payments today`, '/admin/transactions?status=paid'],
    ['Active VIP', v[0].n.toLocaleString('en-NG'), 'members right now', '/admin/users?vip=1'],
  ];
  return (
    <>
      <h1 className="x-h1">Dashboard</h1>
      <p className="x-sub">{f[0].n} films on the site{f[0].hidden ? `, ${f[0].hidden} hidden` : ''}.</p>
      <div className="a-stats">
        {stats.map(([k, val, sub, href]) => (
          <Link key={k} href={href} className="a-stat" prefetch={false}><span>{k}</span><b>{val}</b><small>{sub}</small></Link>
        ))}
      </div>
      <div className="a-quick">
        <Link href="/admin/films/new" className="x-btn x-btn--accent" prefetch={false}>Add film</Link>
        <Link href="/admin/messages" className="x-btn" prefetch={false}>Send message</Link>
      </div>
      <h2 className="x-h2">Latest payments</h2>
      <TxList rows={recent} />
    </>
  );
}
