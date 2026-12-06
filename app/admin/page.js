import { redirect } from 'next/navigation';
import { sql } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { naira } from '@/lib/config';
import AddFilmForm from './AddFilmForm';
import DeleteButton from './DeleteButton';

export const dynamic = 'force-dynamic';

export default async function Admin() {
  const user = await getUser();
  if (!user) redirect('/login?next=/admin');
  if (!user.is_admin) return <p className="form-card">This page is for admins only.</p>;

  const [films, stats] = await Promise.all([
    sql`SELECT id, title, studio, price, views, created_at FROM films ORDER BY created_at DESC`,
    sql`SELECT
          COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0) AS revenue,
          COUNT(*) FILTER (WHERE status = 'paid') AS sales,
          COUNT(*) FILTER (WHERE status = 'paid' AND paid_at > NOW() - INTERVAL '1 day') AS today
        FROM payments`,
  ]);
  const s = stats[0];

  return (
    <div className="x-view x-admin">
      <h1 className="page-title">Admin</h1>
      <p className="lead">
        Revenue {naira(s.revenue)} · {s.sales} paid sales · {s.today} in the last 24 hours
      </p>

      <AddFilmForm />

      <h2 style={{ marginTop: 32 }}>Films ({films.length})</h2>
      <div style={{ overflowX: 'auto' }}>
        <table>
          <thead><tr><th>Title</th><th>Studio</th><th>Price</th><th>Views</th><th></th></tr></thead>
          <tbody>
            {films.map((f) => (
              <tr key={f.id}>
                <td><a href={`/film/${f.id}`}>{f.title}</a></td>
                <td>{f.studio}</td>
                <td>{naira(f.price)}</td>
                <td>{f.views}</td>
                <td><DeleteButton id={f.id} title={f.title} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
