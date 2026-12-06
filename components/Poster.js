'use client';
import { useEffect, useRef, useState } from 'react';

// Shows the film image; if it is missing or fails to load (even before hydration), shows the title-name card instead.
export default function Poster({ src, title, sub, alt, eager = false, className }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [src]);
  if (!src || failed) {
    return <div className="x-namecard"><span>{title}</span>{sub && <small>{sub}</small>}</div>;
  }
  return (
    <img
      ref={ref}
      src={src}
      alt={alt ?? `${title} poster`}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
