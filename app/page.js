import Link from 'next/link';
import { sql } from '@/lib/db';
import { getUser, hasAccess, isVip } from '@/lib/auth';
import { Row, WideCard } from '@/components/FilmCard';
import SectionHead from '@/components/Section';
import HeroCarousel from '@/components/HeroCarousel';
import VipCard from '@/components/VipCard';
import { IconSparkle, IconTrend, IconTv, IconNew, IconMic } from '@/components/Icons';
import { STUDIOS, naira } from '@/lib/config';
import { backdropOf, isFree, displayTitle } from '@/lib/films';
import { getNewCutoff, getStudioCounts } from '@/lib/queries';
import { vipPlanList, fmtDate } from '@/lib/vip';
import { studioColor, initials } from '@/lib/studios';
import { triggerNigSync } from '@/lib/nigsync';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // room for the background Nigfilm sync

export default async function Home() {
  triggerNigSync();
  const [heroRows, latest, popular, series, newCutoff, studioCounts, user] = await Promise.all([
    sql`SELECT * FROM visible_films WHERE genre IS NULL OR genre !~* 'series' ORDER BY is_featured DESC, created_at DESC, id DESC LIMIT 5`,
    sql`SELECT * FROM visible_films WHERE genre IS NULL OR genre !~* 'series' ORDER BY created_at DESC, id DESC LIMIT 18`,
    sql`SELECT * FROM visible_films ORDER BY views DESC, id DESC LIMIT 12`,
    sql`SELECT * FROM visible_films WHERE genre ~* 'series' ORDER BY created_at DESC, id DESC LIMIT 12`,
    getNewCutoff(),
    getStudioCounts(),
    getUser(),
  ]);
  const picks = latest.slice(0, 4);
  const newReleases = latest.slice(4);
  const trending = await sql`SELECT * FROM visible_films WHERE id <> ALL(${latest.map((f) => f.id)}) ORDER BY views DESC, created_at DESC, id DESC LIMIT 12`;

  const slides = await Promise.all(
    heroRows.map(async (f) => ({
      id: f.id,
      title: displayTitle(f),
      img: backdropOf(f),
      meta: [f.duration, f.genre].filter(Boolean).join(' · '),
      tag: f.studio ? `${f.studio} · HD` : 'HD',
      isNew: newCutoff != null && f.id > newCutoff,
      priceLabel: naira(f.price),
      free: isFree(f),
      watchHref: (await hasAccess(user, f)) ? `/watch/${f.id}` : `/film/${f.id}`,
    }))
  );

  return (
    <div className="x-view">
      {slides.length ? (
        <HeroCarousel slides={slides} />
      ) : (
        <div className="x-empty"><h2>No films yet</h2><p>Log in as admin and add your first film.</p><Link href="/admin" className="x-btn x-btn--accent">Go to Admin</Link></div>
      )}

      {picks.length > 0 && (
        <>
          <SectionHead icon={IconSparkle} title="Picks for you" more="/movies" />
          <div className="x-wides">{picks.map((f) => <WideCard key={f.id} film={f} />)}</div>
        </>
      )}
      <Row icon={IconTrend} title="Trending" films={trending} more="/movies?sort=popular" newCutoff={newCutoff} />
      <Row icon={IconTv} title="Popular series" films={series} more="/series" newCutoff={newCutoff} />
      <Row icon={IconTrend} title="Most watched this week" films={popular} more="/movies?sort=popular" newCutoff={newCutoff} />
      <Row icon={IconNew} title="New releases" films={newReleases} more="/movies" newCutoff={newCutoff} />

      <VipCard plans={await vipPlanList()} activeUntil={isVip(user) ? fmtDate(user.vip_until) : null} />

      <SectionHead icon={IconMic} title="Dubbing studios" more="/movies" moreLabel="All studios" />
      <div className="x-studios">
        {STUDIOS.map((s, i) => {
          const n = studioCounts[s] || 0;
          return (
            <Link key={s} className="x-studio" href={`/movies?studio=${encodeURIComponent(s)}`} prefetch={false}>
              <i style={{ background: studioColor(i) }}>{initials(s)}</i>
              <span>{s}</span>
              <small>{n} title{n === 1 ? '' : 's'}</small>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
