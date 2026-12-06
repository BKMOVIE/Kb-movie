import Link from 'next/link';
import { sql } from '@/lib/db';
import FilmCard from '@/components/FilmCard';
import PayButton from '@/components/PayButton';
import { STUDIOS, VIP_PLANS, naira } from '@/lib/config';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [featured, latest, popular] = await Promise.all([
    sql`SELECT * FROM films ORDER BY is_featured DESC, created_at DESC LIMIT 1`,
    sql`SELECT * FROM films ORDER BY created_at DESC LIMIT 12`,
    sql`SELECT * FROM films ORDER BY views DESC, created_at DESC LIMIT 12`,
  ]);
  const hero = featured[0];

  return (
    <>
      {hero ? (
        <section className="hero">
          {(hero.backdrop_url || hero.poster_url) && <img src={hero.backdrop_url || hero.poster_url} alt="" />}
          <div className="shade" />
          <div className="content">
            <div className="badges">
              <span className="badge orange">New</span>
              <span className="badge">{naira(hero.price)}</span>
              {hero.studio && <span className="badge">{hero.studio} · HD</span>}
            </div>
            <h1>{hero.title}</h1>
            <div>{[hero.duration, hero.genre].filter(Boolean).join(' · ')}</div>
            <div className="actions">
              <Link href={`/film/${hero.id}`} className="btn">▶ Watch now</Link>
              <Link href={`/film/${hero.id}`} className="btn ghost">ⓘ Details</Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="form-card" style={{ textAlign: 'center' }}>
          <h2>No films yet</h2>
          <p className="muted">Log in as admin and add your first film.</p>
          <Link href="/admin" className="btn">Go to Admin</Link>
        </section>
      )}

      {latest.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>✨ New films</h2><Link href="/movies?sort=new">See all ›</Link></div>
          <div className="row">{latest.map((f) => <FilmCard key={f.id} film={f} />)}</div>
        </section>
      )}

      {popular.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>🔥 Most watched</h2><Link href="/movies?sort=popular">See all ›</Link></div>
          <div className="row">{popular.map((f) => <FilmCard key={f.id} film={f} />)}</div>
        </section>
      )}

      <section className="vip">
        <span className="badge gold">👑 BK Movie VIP</span>
        <h2>Every VIP film.<br />Zero ads.</h2>
        <p style={{ opacity: 0.8 }}>One membership, every film unlocked.</p>
        <ul>
          <li>Stream every film in HD</li>
          <li>No ads</li>
          <li>Pay by card, bank transfer or USSD with Paystack</li>
        </ul>
        <div className="plans">
          {Object.entries(VIP_PLANS).map(([key, p]) => (
            <div className="plan" key={key}>
              <div>{p.label}</div>
              <div className="price">{naira(p.price)}</div>
              <PayButton kind="vip" plan={key} className="btn gold block">Get VIP</PayButton>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head"><h2>🎙 Dubbing studios</h2></div>
        <div className="studios">
          {STUDIOS.map((s) => (
            <Link key={s} href={`/movies?studio=${encodeURIComponent(s)}`} className="studio">
              <div className="mark">{s.slice(0, 2).toUpperCase()}</div>
              {s}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
