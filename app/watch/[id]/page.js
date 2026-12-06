import { notFound, redirect } from 'next/navigation';
import { sql } from '@/lib/db';
import { getUser, hasAccess } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function Watch({ params }) {
  const rows = await sql`SELECT * FROM films WHERE id = ${Number(params.id)}`;
  const film = rows[0];
  if (!film) notFound();

  const user = await getUser();
  if (!(await hasAccess(user, film))) redirect(`/film/${film.id}#buy`);

  await sql`UPDATE films SET views = views + 1 WHERE id = ${film.id}`;

  return (
    <>
      <video
        className="player"
        src={film.video_url}
        poster={film.backdrop_url || film.poster_url || undefined}
        controls
        autoPlay
        playsInline
        controlsList="nodownload"
      />
      <h1 style={{ margin: '14px 0 4px' }}>{film.title}</h1>
      <div className="muted">{[film.studio, film.genre, film.duration].filter(Boolean).join(' · ')}</div>
    </>
  );
}
