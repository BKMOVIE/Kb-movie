import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { getUser, hasAccess } from '@/lib/auth';
import PayButton from '@/components/PayButton';
import Poster from '@/components/Poster';
import ShareButton from '@/components/ShareButton';
import SaveButton from '@/components/SaveButton';
import DownloadButton from '@/components/DownloadButton';
import { Row } from '@/components/FilmCard';
import { PriceBadge } from '@/components/Badges';
import { IconPlay, IconPlayOutline, IconCrown, IconLock, IconTicket, IconTv, IconFilm } from '@/components/Icons';
import { naira, STUDIOS } from '@/lib/config';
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
      ? sql`SELECT * FROM visible_films WHERE id <> ${film.id} AND genre ~* 'series' ORDER BY created_at DESC, id DESC LIMIT 12`
      : sql`SELECT * FROM visible_films WHERE id <> ${film.id} AND (genre IS NULL OR genre !~* 'series') ORDER BY (studio IS NOT DISTINCT FROM ${film.studio}) DESC, created_at DESC, id DESC LIMIT 12`,
  ]);
  const unlocked = await hasAccess(user, film);
  // Hidden films stay reachable for admins and for people who already paid for them.
  if (film.is_hidden && !user?.is_admin && !(unlocked && !isFree(film))) notFound();
  const buyButtons = (
    <>
      <PayButton kind="film" filmId={film.id} className="x-btn x-btn--accent"><IconTicket width="18" height="18" /> Buy {naira(film.price)}</PayButton>
      <Link href="/vip" className="x-btn x-btn--gold"><IconCrown width="18" height="18" /> Get VIP</Link>
    </>
  );
  // Studio column is often empty; fall back to the studio named in the genre (e.g. "Sultan Hausa").
  const genreStudio = !film.studio && film.genre ? STUDIOS.find((s) => film.genre.toLowerCase().includes(s.toLowerCase())) : null;
  const dubbedBy = film.studio || (genreStudio ? (film.genre.replace(/\s*series\s*$/i, '').trim() || genreStudio) : null);
  const dubbedKey = film.studio || genreStudio;
  const kicker = [dubbedBy && `Fassarar ${dubbedBy}`, film.genre !== dubbedBy && film.genre].filter(Boolean).join(' · ');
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
            <div className="x-unlock__acts">{buyButtons}</div>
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
        <DownloadButton filmId={film.id} unlocked={unlocked} title={displayTitle(film)}>{buyButtons}</DownloadButton>
      </div>

      {unlocked && (
        <Link href={`/watch/${film.id}`} className="x-btn x-btn--accent x-btn--block" prefetch={false}>
          <IconPlayOutline width="18" height="18" /> Watch now
        </Link>
      )}

      <div className="x-info">
        {dubbedBy && <div><span>Dubbed by</span><Link href={`/movies?studio=${encodeURIComponent(dubbedKey)}`} prefetch={false}>{dubbedBy}</Link></div>}
        {film.original_title && <div><span>Original</span><span>{film.original_title}</span></div>}
        {film.actors && <div><span>Actors</span><span className="x-accent">{film.actors}</span></div>}
        {film.year && <div><span>Year</span><span>{film.year}</span></div>}
        {film.duration && <div><span>Duration</span><span>{film.duration}</span></div>}
        <div><span>Type</span><span>{series ? 'Series' : 'Film'}</span></div>
        <div><span>Price</span><span>{isFree(film) ? 'Free' : `${naira(film.price)} or VIP`}</span></div>
      </div>
      {film.description && <p className="x-desc">{film.description}</p>}

      <Row icon={series ? IconTv : IconFilm} title={series ? 'More series' : 'More films'} films={more} newCutoff={newCutoff} />
    </div>
  );
}
