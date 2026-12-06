'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Poster from './Poster';
import { PriceBadge } from './Badges';
import { readSaved } from './SaveButton';
import { displayTitle, titleCase } from '@/lib/films';

export default function SavedList() {
  const [films, setFilms] = useState(null);
  useEffect(() => {
    const ids = readSaved();
    if (!ids.length) { setFilms([]); return; }
    fetch(`/api/films?ids=${ids.join(',')}`).then((r) => r.json()).then((d) => setFilms(d.films || [])).catch(() => setFilms([]));
  }, []);
  if (films === null) return null;
  if (!films.length) return <p className="x-sub">Tap Save on any film and it shows up here.</p>;
  return (
    <div className="x-grid">
      {films.map((f) => (
        <Link key={f.id} href={`/film/${f.id}`} className="x-card" prefetch={false}>
          <div className="x-poster">
            <Poster src={f.poster_url} title={displayTitle(f)} sub={f.genre} />
            <span className="x-tl"><PriceBadge film={f} /></span>
          </div>
          <h3>{displayTitle(f)}</h3>
          <p>{titleCase(f.studio || f.genre) || '\u00a0'}</p>
        </Link>
      ))}
    </div>
  );
}
