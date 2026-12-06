import Link from 'next/link';
import { naira } from '@/lib/config';

const isNew = (f) => Date.now() - new Date(f.created_at).getTime() < 14 * 24 * 3600 * 1000;

export default function FilmCard({ film }) {
  const free = Number(film.price) === 0;
  return (
    <Link href={`/film/${film.id}`} className="card">
      <div className="poster">
        {film.poster_url ? <img src={film.poster_url} alt={film.title} loading="lazy" /> : <div className="name-poster"><span>{film.title}</span>{film.genre && <small>{film.genre}</small>}</div>}
        <div className="badges">
          <span className={`badge ${free ? 'free' : ''}`}>{naira(film.price)}</span>
          {isNew(film) && <span className="badge orange">New</span>}
        </div>
      </div>
      <div className="title">{film.title}</div>
      <div className="sub">{film.studio || film.genre || ' '}</div>
    </Link>
  );
}
