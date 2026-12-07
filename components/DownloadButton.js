'use client';
import { useEffect, useState } from 'react';
import { IconDownload, IconLock, IconClose } from './Icons';

// Download tile. With access it opens the MP4 from Bunny; without, it shows the unlock prompt (children = Buy / VIP buttons).
export default function DownloadButton({ filmId, unlocked, title, children }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open]);

  if (unlocked) {
    return <a href={`/api/download/${filmId}`} className="x-act" rel="nofollow"><IconDownload />Download</a>;
  }
  return (
    <>
      <button type="button" className="x-act" onClick={() => setOpen(true)} aria-haspopup="dialog"><IconDownload />Download</button>
      {open && (
        <div className="x-scrim open" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="x-sheet" role="dialog" aria-modal="true" aria-label="Unlock to download">
            <button type="button" className="x-icon x-sheet__x" aria-label="Close" onClick={() => setOpen(false)}><IconClose /></button>
            <IconLock className="x-sheet__lock" />
            <h2>Unlock to download</h2>
            <p>Buy {title} or get VIP to download it and watch offline.</p>
            <div className="x-unlock__acts">{children}</div>
          </div>
        </div>
      )}
    </>
  );
}
