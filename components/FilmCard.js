import Link from 'next/link';
import Poster from './Poster';
import SectionHead from './Section';
import { PriceBadge } from './Badges';
import { IconSparkle } from './Icons';
import { posterOf, backdropOf, isNewFilm, isSeries } from '@/lib/films';

const subOf = (f) => f.studio || (isSeries(f) ? 'Series' : f.genre) || '';

export default function FilmCard({ film, newCutoff }) {
  return (
    <Link href={`/film/${film.id}`} className="x-card" prefetch={false}>
      <div className="x-poster">
        <Poster src={posterOf(film)} title={film.title} sub={film.genre} />
        <span className="x-tl"><PriceBadge film={film} /></span>
        {isNewFilm(film, newCutoff) && <span className="x-badge x-tr">New</span>}
      </div>
      <h3>{film.title}</h3>
      <p>{subOf(film) || '\u00a0'}</p>
    </Link>
  );
}

// Wide landscape card used by "Picks for you".
export function WideCard({ film }) {
  const where = film.studio || film.genre;
  return (
    <Link href={`/film/${film.id}`} className="x-wide" prefetch={false}>
      <Poster src={backdropOf(film)} title={film.title} sub={film.genre} alt="" />
      <span className="x-wide__tl"><PriceBadge film={film} /></span>
      <div className="x-wide__copy">
        <h3>{film.title}</h3>
        {where && <p><IconSparkle />Popular in {where}</p>}
      </div>
    </Link>
  );
}

export function Row({ title, icon, films, more, newCutoff }) {
  if (!films?.length) return null;
  return (
    <>
      <SectionHead icon={icon} title={title} more={more} />
      <div className="x-row">{films.map((f) => <FilmCard key={f.id} film={f} newCutoff={newCutoff} />)}</div>
    </>
  );
}
