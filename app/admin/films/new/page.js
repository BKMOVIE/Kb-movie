import Link from 'next/link';
import { sql } from '@/lib/db';
import { STUDIOS, GENRES } from '@/lib/config';
import FilmForm from '../FilmForm';

export const dynamic = 'force-dynamic';

export default async function NewFilm() {
  const g = await sql`SELECT DISTINCT genre FROM films WHERE genre IS NOT NULL AND genre <> '' ORDER BY genre`;
  const genres = [...new Set([...GENRES, ...g.map((r) => r.genre)])];
  return (
    <>
      <Link href="/admin/films" className="a-back" prefetch={false}>All films</Link>
      <h1 className="x-h1">Add film</h1>
      <p className="x-sub">It appears on the site as soon as you save.</p>
      <FilmForm studios={STUDIOS} genres={genres} />
    </>
  );
}
