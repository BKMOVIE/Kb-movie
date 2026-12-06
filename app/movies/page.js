import { sql } from '@/lib/db';
import FilmCard from '@/components/FilmCard';
import { STUDIOS, GENRES } from '@/lib/config';

export const dynamic = 'force-dynamic';

export default async function Movies({ searchParams }) {
  const q = searchParams.q?.trim() || null;
  const studio = searchParams.studio || null;
  const genre = searchParams.genre || null;
  const price = searchParams.price || null; // 'free' | 'paid'
  const sort = searchParams.sort || 'new';

  const films = await sql`
    SELECT * FROM films
    WHERE (${q}::text IS NULL OR title ILIKE '%' || ${q} || '%' OR original_title ILIKE '%' || ${q} || '%')
      AND (${studio}::text IS NULL OR studio = ${studio})
      AND (${genre}::text IS NULL OR genre = ${genre})
      AND (${price}::text IS NULL OR (${price} = 'free' AND price = 0) OR (${price} = 'paid' AND price > 0))
    ORDER BY
      CASE WHEN ${sort} = 'popular' THEN views END DESC NULLS LAST,
      created_at DESC
    LIMIT 200`;

  return (
    <>
      <h1 className="page-title">Indian Hausa movies</h1>
      <p className="lead">Dubbed in Hausa by Algaita, Sultan, Yusuf Zamani, Fikira, Mega, Gwani Dub Studio and more.</p>

      <form className="filters">
        <input className="full" name="q" placeholder="🔍 Search movies" defaultValue={q || ''} />
        <select name="studio" defaultValue={studio || ''}>
          <option value="">All studios</option>
          {STUDIOS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select name="genre" defaultValue={genre || ''}>
          <option value="">All genres</option>
          {GENRES.map((g) => <option key={g}>{g}</option>)}
        </select>
        <select name="price" defaultValue={price || ''}>
          <option value="">Free & paid</option>
          <option value="free">Free</option>
          <option value="paid">Paid</option>
        </select>
        <select name="sort" defaultValue={sort}>
          <option value="new">Newest</option>
          <option value="popular">Most watched</option>
        </select>
        <button className="btn full">Apply</button>
      </form>

      {films.length ? (
        <div className="grid">{films.map((f) => <FilmCard key={f.id} film={f} />)}</div>
      ) : (
        <p className="muted">No films match. Try another search.</p>
      )}
    </>
  );
}
