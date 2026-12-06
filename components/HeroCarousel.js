'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Poster from './Poster';
import { IconPlayOutline, IconInfo } from './Icons';

// slides: [{ id, title, img, meta, isNew, priceLabel, free, watchHref }]
export default function HeroCarousel({ slides }) {
  const ref = useRef(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => setActive(Math.round(el.scrollLeft / Math.max(el.clientWidth, 1)));
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => {
      const el = ref.current;
      if (!el) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % slides.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    }, 6000);
    return () => clearInterval(t);
  }, [slides.length]);

  return (
    <section className="x-hero">
      <div className="x-slides" ref={ref}>
        {slides.map((s, i) => (
          <div className="x-slide" key={s.id}>
            <Poster src={s.img} title={s.title} sub={s.meta} alt={s.title} eager={i === 0} />
            <Link href={`/film/${s.id}`} className="x-slide__hit" aria-label={`${s.title} details`} prefetch={false} />
            <div className="x-slide__copy">
              <div className="x-slide__badges">
                {s.isNew && <span className="x-badge">New</span>}
                <span className={s.free ? 'x-badge x-badge--free' : 'x-badge x-badge--dark'}>{s.priceLabel}</span>
                {s.tag && <span className="x-slide__tag">{s.tag}</span>}
              </div>
              <h2>{s.title}</h2>
              {s.meta && <p>{s.meta}</p>}
              <div className="x-slide__acts">
                <Link href={s.watchHref} className="x-btn x-btn--accent" prefetch={false}><IconPlayOutline width="18" height="18" /> Watch now</Link>
                <Link href={`/film/${s.id}`} className="x-btn x-btn--ghost" prefetch={false}><IconInfo width="18" height="18" /> Details</Link>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="x-dots">
        {slides.map((s, i) => <span key={s.id} className={i === active ? 'on' : ''} />)}
      </div>
    </section>
  );
}
