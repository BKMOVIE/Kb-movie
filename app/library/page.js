import Link from 'next/link';
import { sql } from '@/lib/db';
import { getUser, isVip } from '@/lib/auth';
import FilmCard from '@/components/FilmCard';

export const dynamic = 'force-dynamic';

export default async function Library() {
  const user = await getUser();
  if (!user) {
    return (
      <div className="form-card" style={{ textAlign: 'center' }}>
        <h2>Your library</h2>
        <p className="muted">Sign in to see the films you've bought.</p>
        <Link href="/login?next=/library" className="btn">Log in</Link>
      </div>
    );
  }
  const films = await sql`
    SELECT f.* FROM purchases p JOIN films f ON f.id = p.film_id
    WHERE p.user_id = ${user.id} ORDER BY p.created_at DESC`;
  return (
    <>
      <h1 className="page-title">Your library</h1>
      <p className="lead">
        {user.phone || user.email}
        {isVip(user) && ` · 👑 VIP until ${new Date(user.vip_until).toLocaleDateString('en-NG', { dateStyle: 'medium' })}`}
      </p>
      {films.length ? (
        <div className="grid">{films.map((f) => <FilmCard key={f.id} film={f} />)}</div>
      ) : (
        <p className="muted">No films bought yet. <Link href="/movies" style={{ color: 'var(--orange-dark)' }}>Browse movies</Link></p>
      )}
    </>
  );
}
