import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { getUser, hasAccess } from '@/lib/auth';
import PayButton from '@/components/PayButton';
import { naira } from '@/lib/config';

export const dynamic = 'force-dynamic';

export default async function FilmPage({ params }) {
  const rows = await sql`SELECT * FROM films WHERE id = ${Number(params.id)}`;
  const film = rows[0];
  if (!film) notFound();

  const user = await getUser();
  const unlocked = await hasAccess(user, film);

  return (
    <>
      <section className="hero" style={{ minHeight: 220 }}>
        {(film.backdrop_url || film.poster_url) && <img src={film.backdrop_url || film.poster_url} alt="" />}
        <div className="shade" />
        <div className="content" style={{ minHeight: 220, alignItems: 'center', justifyContent: 'center' }}>
          <Link href={unlocked ? `/watch/${film.id}` : '#buy'} className="btn" style={{ borderRadius: 999, width: 72, height: 72, fontSize: 28 }}>▶</Link>
        </div>
      </section>

      <div className="detail-top">
        <div className="poster" style={{ position: 'relative' }}>{film.poster_url ? <img src={film.poster_url} alt={film.title} /> : <div className="name-poster"><span>{film.title}</span>{film.genre && <small>{film.genre}</small>}</div>}</div>
        <div>
          <div className="kicker">{[film.studio && `Fassarar ${film.studio}`, film.genre].filter(Boolean).join(' · ')}</div>
          <h1 style={{ margin: '6px 0' }}>{film.title}</h1>
          {film.original_title && <div className="muted">Original title: {film.original_title}</div>}
          <div className="muted">{[film.duration, 'HD', film.year].filter(Boolean).join(' · ')}</div>
          <div className="badges" style={{ marginTop: 10 }}>
            <span className={`badge ${Number(film.price) === 0 ? 'free' : 'orange'}`}>{naira(film.price)}</span>
            {film.genre && <span className="badge">{film.genre}</span>}
          </div>
        </div>
      </div>

      <div id="buy" style={{ margin: '20px 0' }}>
        {unlocked ? (
          <Link href={`/watch/${film.id}`} className="btn block">▶ Watch now</Link>
        ) : (
          <>
            <PayButton kind="film" filmId={film.id}>Pay {naira(film.price)} to watch</PayButton>
            <p className="muted" style={{ textAlign: 'center' }}>
              Or <Link href="/vip" style={{ color: 'var(--orange-dark)', fontWeight: 700 }}>get VIP</Link> and watch every film.
            </p>
          </>
        )}
      </div>

      <div className="info">
        {film.studio && <div><span>Dubbed by</span><span>{film.studio}</span></div>}
        {film.original_title && <div><span>Original</span><span>{film.original_title}</span></div>}
        {film.actors && <div><span>Actors</span><span>{film.actors}</span></div>}
      </div>
      {film.description && <p>{film.description}</p>}
    </>
  );
}
