import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { sql } from '@/lib/db';
import { getUser, hasAccess } from '@/lib/auth';
import { backdropOf, displayTitle } from '@/lib/films';

export const dynamic = 'force-dynamic';

export default async function Watch({ params }) {
  const id = Number(params.id);
  if (!Number.isInteger(id)) notFound();
  const rows = await sql`SELECT * FROM films WHERE id = ${id}`;
  const film = rows[0];
  if (!film) notFound();

  const user = await getUser();
  const ok = await hasAccess(user, film);
  if (film.is_hidden && !user?.is_admin && !(ok && Number(film.price) > 0)) notFound();
  if (!ok) redirect(`/film/${film.id}#buy`);

  await sql`UPDATE films SET views = views + 1 WHERE id = ${film.id}`;

  return (
    <div className="x-view">
      {/mediadelivery\.net|b-cdn\.net\/.*embed/.test(film.video_url) ? (
        <div className="x-player">
          <iframe
            src={`${film.video_url}?autoplay=true&preload=true&responsive=true`}
            allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            loading="lazy"
            title={film.title}
          />
        </div>
      ) : (
        <div className="x-player">
          <video
            src={film.video_url}
            poster={backdropOf(film) || undefined}
            controls
            autoPlay
            playsInline
            controlsList="nodownload"
          />
        </div>
      )}
      <h1 className="x-h1" style={{ marginTop: 16 }}>{displayTitle(film)}</h1>
      <p className="x-sub">{[film.studio, film.genre, film.duration].filter(Boolean).join(' · ')}</p>
      <Link href={`/film/${film.id}`} className="x-btn">Details</Link>
    </div>
  );
}
