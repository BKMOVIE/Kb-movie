'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { STUDIOS, GENRES } from '@/lib/config';

// Uploads a file straight from the browser to Cloudflare R2 with a progress bar.
async function uploadToR2(file, folder, onProgress) {
  const res = await fetch('/api/admin/upload-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename: file.name, contentType: file.type, folder }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Could not start upload');

  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', data.uploadUrl);
    xhr.setRequestHeader('Content-Type', file.type);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`)));
    xhr.onerror = () => reject(new Error('Upload failed. Check the R2 CORS setting.'));
    xhr.send(file);
  });
  return data.publicUrl;
}

const empty = { title: '', original_title: '', studio: STUDIOS[0], genre: GENRES[0], year: '', duration: '', actors: '', description: '', price: 200, is_featured: false };

export default function AddFilmForm() {
  const [f, setF] = useState(empty);
  const [poster, setPoster] = useState(null);
  const [backdrop, setBackdrop] = useState(null);
  const [video, setVideo] = useState(null);
  const [progress, setProgress] = useState({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (!poster || !video) return setMsg('Poster and video are required.');
    setBusy(true);
    setMsg('');
    try {
      const poster_url = await uploadToR2(poster, 'posters', (p) => setProgress((x) => ({ ...x, poster: p })));
      const backdrop_url = backdrop
        ? await uploadToR2(backdrop, 'posters', (p) => setProgress((x) => ({ ...x, backdrop: p })))
        : poster_url;
      const video_url = await uploadToR2(video, 'videos', (p) => setProgress((x) => ({ ...x, video: p })));

      const res = await fetch('/api/admin/films', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, poster_url, backdrop_url, video_url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMsg(`Done: "${f.title}" is live.`);
      setF(empty); setPoster(null); setBackdrop(null); setVideo(null); setProgress({});
      e.target.reset();
      router.refresh();
    } catch (err) {
      setMsg(`Error: ${err.message}`);
    }
    setBusy(false);
  }

  const Bar = ({ k, label }) =>
    progress[k] != null ? (
      <div className="muted">{label} {progress[k]}%<div className="progress"><div style={{ width: `${progress[k]}%` }} /></div></div>
    ) : null;

  return (
    <form className="form-card" style={{ maxWidth: 640, margin: '0' }} onSubmit={submit}>
      <h2 style={{ marginTop: 0 }}>Add a film</h2>
      <label>Title (Hausa)</label>
      <input value={f.title} onChange={set('title')} required placeholder="Sarki Algaita" />
      <label>Original title</label>
      <input value={f.original_title} onChange={set('original_title')} placeholder="Saaho" />
      <div className="filters" style={{ marginTop: 14 }}>
        <div><label style={{ marginTop: 0 }}>Studio</label>
          <select value={f.studio} onChange={set('studio')}>{STUDIOS.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label style={{ marginTop: 0 }}>Genre</label>
          <select value={f.genre} onChange={set('genre')}>{GENRES.map((g) => <option key={g}>{g}</option>)}</select></div>
        <div><label style={{ marginTop: 0 }}>Year</label><input value={f.year} onChange={set('year')} inputMode="numeric" placeholder="2026" /></div>
        <div><label style={{ marginTop: 0 }}>Duration</label><input value={f.duration} onChange={set('duration')} placeholder="2h 45m" /></div>
        <div className="full"><label style={{ marginTop: 0 }}>Price in Naira (0 = free)</label><input type="number" min="0" value={f.price} onChange={set('price')} /></div>
      </div>
      <label>Actors</label>
      <input value={f.actors} onChange={set('actors')} placeholder="Prabhas, Shraddha Kapoor" />
      <label>Description</label>
      <textarea rows={3} value={f.description} onChange={set('description')} />
      <label>Poster (portrait image) *</label>
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPoster(e.target.files[0])} required />
      <label>Wide banner (optional, for the top of Home)</label>
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setBackdrop(e.target.files[0])} />
      <label>Video file (MP4) *</label>
      <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(e) => setVideo(e.target.files[0])} required />
      <label className="check"><input type="checkbox" checked={f.is_featured} onChange={set('is_featured')} /> Show at the top of Home</label>
      <Bar k="poster" label="Poster" />
      <Bar k="backdrop" label="Banner" />
      <Bar k="video" label="Video" />
      {msg && <div className="error" style={{ color: msg.startsWith('Done') ? '#1a7f37' : undefined }}>{msg}</div>}
      <button className="btn block" style={{ marginTop: 18 }} disabled={busy}>{busy ? 'Uploading... keep this page open' : 'Upload film'}</button>
    </form>
  );
}
