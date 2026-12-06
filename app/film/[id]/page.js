import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { getUser, hasAccess, isVip } from '@/lib/auth';
import PayButton from '@/components/PayButton';
import Poster from '@/components/Poster';
import ShareButton from '@/components/ShareButton';
import SaveButton from '@/components/SaveButton';
import { Row } from '@/components/FilmCard';
import { PriceBadge } from '@/components/Badges';
import { IconPlay, IconPlayOutline, IconCrown, IconLock, IconTicket, IconTv, IconFilm } from '@/components/Icons';
import { naira } from '@/lib/config';
import { posterOf, backdropOf, isSeries, isFree, displayTitle } from '@/lib/films';
import { getNewCutoff } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function FilmPage({ params }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const rows = await sql`SELECT * FROM films WHERE id = ${id}`;
  const film = rows[0];
  if (!film) notFound();

  const series = isSeries(film);
  const [user, newCutoff, more] = await Promise.all([
    getUser(),
    getNewCutoff(),
    series
      ? sql`SELECT * FROM films WHERE id <> ${film.id} AND genre ~* 'series' ORDER BY created_at DESC, id DESC LIMIT 12`
      : sql`SELECT * FROM films WHERE id <> ${film.id} AND (genre IS NULL OR genre !~* 'series') ORDER BY (studio IS NOT DISTINCT FROM ${film.studio}) DESC, created_at DESC, id DESC LIMIT 12`,
  ]);
  const unlocked = await hasAccess(user, film);
  const kicker = [film.studio && `Fassarar ${film.studio}`, film.genre].filter(Boolean).join(' · ');
  const isNew = newCutoff != null && film.id > newCutoff;

  return (
    <div className="x-view" style={{ paddingTop: 0 }}>
      {unlocked ? (
        <div className="x-back">
          <Poster src={backdropOf(film)} title={film.title} alt="" eager />
          <Link href={`/watch/${film.id}`} className="x-play" aria-label={`Play ${film.title}`} prefetch={false}><IconPlay /></Link>
        </div>
      ) : (
        <div className="x-unlock" id="buy">
          <Poster src={backdropOf(film)} title="" alt="" eager />
          <div className="x-unlock__copy">
            <IconLock className="x-unlock__lock" />
            <h2>Unlock to watch</h2>
            <p>Unlock the full {series ? 'episode' : 'film'} to keep watching.</p>
            <div className="x-unlock__acts">
              <PayButton kind="film" filmId={film.id} className="x-btn x-btn--accent"><IconTicket width="18" height="18" /> Buy {naira(film.price)}</PayButton>
              <Link href="/vip" className="x-btn x-btn--gold"><IconCrown width="18" height="18" /> Get VIP</Link>
            </div>
          </div>
        </div>
      )}

      <div className="x-dhead">
        <div className="x-poster"><Poster src={posterOf(film)} title={displayTitle(film)} sub={film.genre} eager /></div>
        <div className="x-dhead__body">
          {kicker && <div className="x-kicker">{kicker}</div>}
          <h1>{displayTitle(film)}</h1>
          {film.original_title && <p>Original title: {film.original_title}</p>}
          <p>{[film.duration, 'HD', film.year].filter(Boolean).join(' · ')}</p>
          <div className="x-badges">
            <PriceBadge film={film} />
            {isNew && <span className="x-badge">New</span>}
            {film.genre && <span className="x-badge x-badge--line">{film.genre}</span>}
          </div>
        </div>
      </div>

      <div className="x-acts">
        <SaveButton id={film.id} />
        <ShareButton title={displayTitle(film)} />
        {unlocked ? (
          <Link href={`/watch/${film.id}`} className="x-act" prefetch={false}><IconPlayOutline />{isFree(film) ? 'Watch free' : 'Watch'}</Link>
        ) : (
          <Link href="/vip" className="x-act"><IconCrown />{isVip(user) ? 'VIP active' : 'VIP'}</Link>
        )}
      </div>

      {unlocked && (
        <Link href={`/watch/${film.id}`} className="x-btn x-btn--accent x-btn--block" prefetch={false}>
          <IconPlayOutline width="18" height="18" /> Watch now
        </Link>
      )}

      <div className="x-info">
        {film.studio && <div><span>Dubbed by</span><Link href={`/movies?studio=${encodeURIComponent(film.studio)}`} prefetch={false}>{film.studio}</Link></div>}
        {film.original_title && <div><span>Original</span><span>{film.original_title}</span></div>}
        {film.actors && <div><span>Actors</span><span className="x-accent">{film.actors}</span></div>}
        <div><span>Type</span><span>{series ? 'Series' : 'Film'}</span></div>
      </div>
      {film.description && <p className="x-desc">{film.description}</p>}

      <Row icon={series ? IconTv : IconFilm} title={series ? 'More series' : 'More films'} films={more} newCutoff={newCutoff} />
    </div>
  );
}
