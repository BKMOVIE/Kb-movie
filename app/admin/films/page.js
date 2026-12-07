import Link from 'next/link';
import { sql } from '@/lib/db';
import { naira } from '@/lib/config';
import { posterOf, displayTitle, titleCase } from '@/lib/films';
import Poster from '@/components/Poster';
import { IconSearch } from '@/components/Icons';
import { ActButton } from '../ui';
import DeleteFilm from './DeleteFilm';
import { getLastNigSync } from '@/lib/nigsync';

export const dynamic = 'force-dynamic';

export default async function Films({ searchParams }) {
  const q = (searchParams.q || '').trim();
  const show = ['hidden', 'visible'].includes(searchParams.show) ? searchParams.show : '';
  const rows = await sql`
    SELECT f.*, (SELECT COUNT(*)::int FROM purchases p WHERE p.film_id = f.id) AS buyers FROM films f
    WHERE (${q} = '' OR f.title ILIKE '%' || ${q} || '%' OR f.studio ILIKE '%' || ${q} || '%' OR f.original_title ILIKE '%' || ${q} || '%')
      AND (${show} = '' OR (${show} = 'hidden' AND f.is_hidden) OR (${show} = 'visible' AND NOT f.is_hidden))
    ORDER BY f.created_at DESC, f.id DESC LIMIT 400`;
  const last = await getLastNigSync();
  const lastAt = last?.at ? new Date(last.at).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : null;
  return (
    <>
      <div className="a-head">
        <h1 className="x-h1">Films</h1>
        <Link href="/admin/films/new" className="x-btn x-btn--accent" prefetch={false}>Add film</Link>
      </div>
      <p className="x-sub">{rows.length} film{rows.length === 1 ? '' : 's'}. New films show on the site straight away.</p>
      <div className="a-sync">
        <div className="a-sync__info">
          <b>Nigfilm sync</b>
          <span>
            {lastAt
              ? last.ok
                ? `Na ƙarshe: ${lastAt} · sababbi ${last.added}${last.remaining ? ` (saura ${last.remaining})` : ''}${last.hidden ? ` · an ɓoye ${last.hidden}` : ''}`
                : `Na ƙarshe: ${lastAt} · ya kasa: ${last.error}`
              : 'Ba a taɓa yi ba tukuna.'}
          </span>
        </div>
        <ActButton url="/api/admin/nigsync" className="x-btn a-btn-sm">Sync Nigfilm yanzu</ActButton>
      </div>
      <form className="a-search" action="/admin/films">
        <div className="x-searchbar"><IconSearch /><input className="x-input" type="search" name="q" defaultValue={q} placeholder="Search title or studio" aria-label="Search films" /></div>
        {show && <input type="hidden" name="show" value={show} />}
      </form>
      <div className="a-chips">
        {[['', 'All'], ['visible', 'On site'], ['hidden', 'Hidden']].map(([v, l]) => (
          <Link key={l} href={`/admin/films?${new URLSearchParams({ ...(q && { q }), ...(v && { show: v }) })}`} className={show === v ? 'on' : ''} prefetch={false}>{l}</Link>
        ))}
      </div>
      <ul className="a-list">
        {rows.map((f) => (
          <li key={f.id} className="a-film">
            <div className="a-film__poster"><Poster src={posterOf(f)} title={displayTitle(f)} alt="" /></div>
            <div className="a-film__body">
              <b>{displayTitle(f)}</b>
              <span>{[titleCase(f.studio), f.genre].filter(Boolean).join(' · ') || 'No studio'}</span>
              <span>{naira(f.price)} · {f.views} views · {f.buyers} bought{f.is_hidden ? ' · ' : ''}{f.upload_status === 'uploading' ? <em className="a-pill">Ana upload</em> : f.is_hidden && <em className="a-pill a-pill--failed">Hidden</em>}</span>
              {f.nig_push_ok != null && (
                <span title={f.nig_push_note || ''}>
                  <em className={`a-pill ${f.nig_push_ok ? 'a-pill--paid' : 'a-pill--failed'}`}>{f.nig_push_ok ? 'Nigfilm: an tura' : 'Nigfilm: kuskure'}</em>
                  {!f.nig_push_ok && f.nig_push_note ? ` ${f.nig_push_note}` : ''}
                </span>
              )}
              <div className="a-film__acts">
                <Link href={`/admin/films/${f.id}`} className="x-btn a-btn-sm" prefetch={false}>Edit</Link>
                <ActButton url="/api/admin/films" method="PUT" body={{ id: f.id, toggleHidden: !f.is_hidden }} className="x-btn a-btn-sm">{f.is_hidden ? 'Show' : 'Hide'}</ActButton>
                <ActButton url="/api/admin/nigpush" body={{ id: f.id }} className="x-btn a-btn-sm">Tura zuwa Nigfilm</ActButton>
                <DeleteFilm id={f.id} title={displayTitle(f)} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
