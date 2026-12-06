import Link from 'next/link';
import { sql } from '@/lib/db';
import { getUser, isVip } from '@/lib/auth';
import FilmCard from '@/components/FilmCard';
import SectionHead from '@/components/Section';
import SavedList from '@/components/SavedList';
import { IconBookmark, IconHeart, IconLogout, IconCrown } from '@/components/Icons';
import { fmtDate } from '@/lib/vip';
import { getNewCutoff } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function Library() {
  const user = await getUser();
  if (!user) {
    return (
      <div className="x-view">
        <h1 className="x-h1">Library</h1>
        <div className="x-empty">
          <IconBookmark />
          <h2>Sign in to see the films you bought</h2>
          <p>Films you buy show up here.</p>
          <Link href="/login?next=/library" className="x-btn x-btn--accent" style={{ marginTop: 16 }}>Log in</Link>
        </div>
        <SectionHead icon={IconHeart} title="Saved on this phone" />
        <SavedList />
      </div>
    );
  }
  const [films, newCutoff] = await Promise.all([
    sql`SELECT f.* FROM purchases p JOIN films f ON f.id = p.film_id WHERE p.user_id = ${user.id} ORDER BY p.created_at DESC`,
    getNewCutoff(),
  ]);
  const vip = isVip(user);
  return (
    <div className="x-view">
      <h1 className="x-h1">Library</h1>
      <p className="x-sub">{user.phone || user.email}{vip && ` · VIP until ${fmtDate(user.vip_until)}`}</p>
      <div className="x-acc">
        {!vip && <Link href="/vip" className="x-btn x-btn--gold"><IconCrown width="18" height="18" /> Get VIP</Link>}
        {user.is_admin && <Link href="/admin" className="x-btn">Admin</Link>}
        <form action="/api/auth/logout" method="post"><button className="x-btn"><IconLogout width="18" height="18" /> Log out</button></form>
      </div>
      <SectionHead icon={IconBookmark} title="Bought films" />
      {films.length ? (
        <div className="x-grid">{films.map((f) => <FilmCard key={f.id} film={f} newCutoff={newCutoff} />)}</div>
      ) : (
        <p className="x-sub">No films bought yet. <Link href="/movies" className="x-accent">Browse movies</Link></p>
      )}
      <SectionHead icon={IconHeart} title="Saved on this phone" />
      <SavedList />
    </div>
  );
}
