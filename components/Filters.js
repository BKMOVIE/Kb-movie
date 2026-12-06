'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { IconSearch } from './Icons';

export default function Filters({ initial, studios, genres, years, focus, placeholder = 'Search films' }) {
  const router = useRouter();
  const path = usePathname();
  const [v, setV] = useState(initial);
  const input = useRef(null);
  const first = useRef(true);

  useEffect(() => { if (focus) input.current?.focus(); }, [focus]);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => {
      const p = new URLSearchParams();
      Object.entries(v).forEach(([k, val]) => val && p.set(k, val));
      router.replace(`${path}${p.toString() ? `?${p}` : ''}`, { scroll: false });
    }, 350);
    return () => clearTimeout(t);
  }, [v, path, router]);

  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  return (
    <form className="x-searchform" onSubmit={(e) => e.preventDefault()} role="search">
      <div className="x-searchbar">
        <IconSearch />
        <input ref={input} className="x-input" type="search" name="q" placeholder={placeholder} aria-label={placeholder} value={v.q} onChange={set('q')} />
      </div>
      <div className="x-filters">
        {studios && (
          <select aria-label="Studio" value={v.studio} onChange={set('studio')}>
            <option value="">All studios</option>
            {studios.map((s) => <option key={s}>{s}</option>)}
          </select>
        )}
        {genres && (
          <select aria-label="Genre" value={v.genre} onChange={set('genre')}>
            <option value="">All genres</option>
            {genres.map((g) => <option key={g}>{g}</option>)}
          </select>
        )}
        <select aria-label="Price" value={v.price} onChange={set('price')}>
          <option value="">Free &amp; paid</option>
          <option value="free">Free</option>
          <option value="paid">Paid</option>
        </select>
        {years && years.length > 0 && (
          <select aria-label="Year" value={v.year} onChange={set('year')}>
            <option value="">Any year</option>
            {years.map((y) => <option key={y}>{y}</option>)}
          </select>
        )}
        <select aria-label="Sort" value={v.sort} onChange={set('sort')}>
          <option value="">Newest</option>
          <option value="popular">Most watched</option>
        </select>
      </div>
    </form>
  );
}
