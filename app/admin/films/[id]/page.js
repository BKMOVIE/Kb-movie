import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { STUDIOS, GENRES } from '@/lib/config';
import { bunnyVideoId, displayTitle, posterOf } from '@/lib/films';
import FilmForm from '../FilmForm';
import DeleteFilm from '../DeleteFilm';

export const dynamic = 'force-dynamic';

export default async function EditFilm({ params, searchParams }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const film = (await sql`SELECT * FROM films WHERE id = ${id}`)[0];
  if (!film) notFound();
  const g = await sql`SELECT DISTINCT genre FROM films WHERE genre IS NOT NULL AND genre <> '' ORDER BY genre`;
  const genres = [...new Set([...GENRES, ...g.map((r) => r.genre)])];
  const initial = {
    id: film.id, title: film.title || '', original_title: film.original_title || '', description: film.description || '',
    studio: film.studio || '', genre: film.genre || '', year: film.year ? String(film.year) : '', duration: film.duration || '',
    actors: film.actors || '', price: Number(film.price), poster_url: film.poster_url || '',
    video: bunnyVideoId(film.video_url) || film.video_url || '', is_featured: !!film.is_featured, is_hidden: !!film.is_hidden,
    poster_preview: posterOf(film) || '',
  };
  return (
    <>
      <Link href="/admin/films" className="a-back" prefetch={false}>All films</Link>
      <div className="a-head">
        <h1 className="x-h1">Edit film</h1>
        <Link href={`/film/${film.id}`} className="x-btn a-btn-sm" prefetch={false}>View on site</Link>
      </div>
      {searchParams.added && <p className="x-ok">"{displayTitle(film)}" is live on the site.</p>}
      <p className="x-sub">{displayTitle(film)} · #{film.id}</p>
      <FilmForm film={initial} studios={STUDIOS} genres={genres} />
      <div className="a-dangerzone"><DeleteFilm id={film.id} title={displayTitle(film)} after="/admin/films" /></div>
    </>
  );
}
