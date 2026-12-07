import { sql } from '@/lib/db';
import FilmCard, { Row } from '@/components/FilmCard';
import Filters from '@/components/Filters';
import { getNewCutoff } from '@/lib/queries';
import { triggerNigSync } from '@/lib/nigsync';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // room for the background Nigfilm sync

export default async function Series({ searchParams }) {
  triggerNigSync();
  const q = searchParams.q?.trim() || null;
  const price = searchParams.price || null;
  const sort = searchParams.sort || 'new';
  const [series, fresh, newCutoff] = await Promise.all([
    sql`
      SELECT * FROM visible_films
      WHERE genre ~* 'series'
        AND (${q}::text IS NULL OR title ILIKE '%' || ${q} || '%' OR studio ILIKE '%' || ${q} || '%')
        AND (${price}::text IS NULL OR (${price} = 'free' AND price = 0) OR (${price} = 'paid' AND price > 0))
      ORDER BY CASE WHEN ${sort} = 'popular' THEN views END DESC NULLS LAST, created_at DESC, id DESC
      LIMIT 300`,
    sql`SELECT * FROM visible_films WHERE genre ~* 'series' ORDER BY created_at DESC, id DESC LIMIT 8`,
    getNewCutoff(),
  ]);
  const filtering = q || price || sort === 'popular';
  return (
    <div className="x-view">
      <h1 className="x-h1">Series</h1>
      <p className="x-sub">Indian series dubbed in Hausa, episode by episode.</p>
      <Filters initial={{ q: q || '', price: price || '', sort: sort === 'popular' ? 'popular' : '' }} placeholder="Search series" />
      {!filtering && <Row title="New episodes" films={fresh} newCutoff={newCutoff} />}
      <h2 className="x-h2">{filtering ? 'Results' : 'All series'}</h2>
      {series.length ? (
        <div className="x-grid">{series.map((f) => <FilmCard key={f.id} film={f} newCutoff={newCutoff} />)}</div>
      ) : (
        <p className="x-empty">No series match.</p>
      )}
    </div>
  );
}
