import { sql } from '@/lib/db';
import FilmCard from '@/components/FilmCard';
import Filters from '@/components/Filters';
import { STUDIOS } from '@/lib/config';
import { getNewCutoff, filmColumns } from '@/lib/queries';
import { triggerNigSync } from '@/lib/nigsync';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // room for the background Nigfilm sync

export default async function Movies({ searchParams }) {
  triggerNigSync();
  const q = searchParams.q?.trim() || null;
  const studio = searchParams.studio || null;
  const genre = searchParams.genre || null;
  const price = searchParams.price || null; // 'free' | 'paid'
  const sort = searchParams.sort || 'new';
  const hasYear = (await filmColumns()).has('year');
  const year = hasYear && /^\d{4}$/.test(searchParams.year || '') ? Number(searchParams.year) : null;

  const [films, genreRows, total, newCutoff, yearRows] = await Promise.all([
    hasYear ? sql`
      SELECT * FROM visible_films
      WHERE (genre IS NULL OR genre !~* 'series')
        AND (${q}::text IS NULL OR title ILIKE '%' || ${q} || '%' OR original_title ILIKE '%' || ${q} || '%' OR studio ILIKE '%' || ${q} || '%')
        AND (${studio}::text IS NULL OR studio ILIKE '%' || ${studio} || '%' OR genre ILIKE '%' || ${studio} || '%')
        AND (${genre}::text IS NULL OR genre = ${genre})
        AND (${year}::int IS NULL OR year = ${year})
        AND (${price}::text IS NULL OR (${price} = 'free' AND price = 0) OR (${price} = 'paid' AND price > 0))
      ORDER BY
        CASE WHEN ${sort} = 'popular' THEN views END DESC NULLS LAST,
        created_at DESC, id DESC
      LIMIT 300` : sql`
      SELECT * FROM visible_films
      WHERE (genre IS NULL OR genre !~* 'series')
        AND (${q}::text IS NULL OR title ILIKE '%' || ${q} || '%' OR original_title ILIKE '%' || ${q} || '%' OR studio ILIKE '%' || ${q} || '%')
        AND (${studio}::text IS NULL OR studio ILIKE '%' || ${studio} || '%' OR genre ILIKE '%' || ${studio} || '%')
        AND (${genre}::text IS NULL OR genre = ${genre})
        AND (${price}::text IS NULL OR (${price} = 'free' AND price = 0) OR (${price} = 'paid' AND price > 0))
      ORDER BY
        CASE WHEN ${sort} = 'popular' THEN views END DESC NULLS LAST,
        created_at DESC, id DESC
      LIMIT 300`,
    sql`SELECT DISTINCT genre FROM visible_films WHERE genre IS NOT NULL AND genre <> '' AND genre !~* 'series' ORDER BY genre`,
    sql`SELECT COUNT(*)::int AS n FROM visible_films WHERE genre IS NULL OR genre !~* 'series'`,
    getNewCutoff(),
    hasYear ? sql`SELECT DISTINCT year FROM visible_films WHERE year IS NOT NULL ORDER BY year DESC` : [],
  ]);

  return (
    <div className="x-view">
      <h1 className="x-h1">Indian Hausa movies</h1>
      <p className="x-sub">{total[0].n} films. Dubbed in Hausa by Algaita, Sultan, Yusuf Zamani, Fikira, Mega, Gwani Dub Studio and more.</p>
      <Filters
        initial={{ q: q || '', studio: studio || '', genre: genre || '', price: price || '', year: year ? String(year) : '', sort: sort === 'popular' ? 'popular' : '' }}
        studios={STUDIOS}
        genres={genreRows.map((r) => r.genre)}
        years={yearRows.map((r) => String(r.year))}
        focus={searchParams.focus === '1'}
      />
      {films.length ? (
        <div className="x-grid">{films.map((f) => <FilmCard key={f.id} film={f} newCutoff={newCutoff} />)}</div>
      ) : (
        <p className="x-empty">No films match.</p>
      )}
    </div>
  );
}
