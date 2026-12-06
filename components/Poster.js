'use client';
import { useState } from 'react';

// Shows the film image; if it is missing or fails to load, shows the title-name card instead.
export default function Poster({ src, title, sub, alt, eager = false, className }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return <div className="x-namecard"><span>{title}</span>{sub && <small>{sub}</small>}</div>;
  }
  return (
    <img
      src={src}
      alt={alt ?? `${title} poster`}
      className={className}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
