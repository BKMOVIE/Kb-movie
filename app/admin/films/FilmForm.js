'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, uploadImage } from '../ui';

const blank = { title: '', original_title: '', description: '', studio: '', genre: '', year: '', duration: '', actors: '', price: 200, free: false, poster_url: '', video: '', is_featured: false, is_hidden: false };

// Add / edit a film. Poster is resized in the browser and stored in the database.
// Video: paste a Bunny video id, or upload a file straight to Bunny Stream (TUS, resumable).
export default function FilmForm({ film, studios, genres }) {
  const editing = !!film?.id;
  const [f, setF] = useState(film ? { ...blank, ...film, free: Number(film.price) === 0 } : blank);
  const [videoMode, setVideoMode] = useState(editing ? 'id' : 'upload');
  const [videoFile, setVideoFile] = useState(null);
  const [progress, setProgress] = useState(null);
  const [posterBusy, setPosterBusy] = useState(false);
  const [preview, setPreview] = useState(film?.poster_preview || '');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function onPoster(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPosterBusy(true); setMsg(null);
    try { const d = await uploadImage(file, 480); setF((x) => ({ ...x, poster_url: d.url })); setPreview(d.url); }
    catch (err) { setMsg({ ok: false, t: err.message }); }
    setPosterBusy(false);
  }

  async function uploadVideo() {
    const t = await api('/api/admin/bunny-upload', 'POST', { title: f.title });
    const { Upload } = await import('tus-js-client');
    await new Promise((resolve, reject) => {
      const up = new Upload(videoFile, {
        endpoint: t.endpoint,
        retryDelays: [0, 3000, 5000, 10000, 20000, 60000],
        chunkSize: 50 * 1024 * 1024,
        headers: { AuthorizationSignature: t.signature, AuthorizationExpire: String(t.expiration), VideoId: t.videoId, LibraryId: t.libraryId },
        metadata: { filetype: videoFile.type || 'video/mp4', title: f.title },
        onError: (err) => reject(new Error(`Video upload failed: ${err.message || err}`)),
        onProgress: (sent, total) => setProgress(Math.round((sent / total) * 100)),
        onSuccess: resolve,
      });
      up.findPreviousUploads().then((prev) => { if (prev.length) up.resumeFromPreviousUpload(prev[0]); up.start(); });
    });
    return t.videoId;
  }

  async function submit(e) {
    e.preventDefault();
    setMsg(null);
    if (!f.title.trim()) return setMsg({ ok: false, t: 'Title is required.' });
    if (videoMode === 'upload' && !videoFile && !editing) return setMsg({ ok: false, t: 'Choose a video file, or switch to Bunny video id.' });
    if (videoMode === 'id' && !String(f.video).trim()) return setMsg({ ok: false, t: 'Paste the Bunny video id.' });
    setBusy(true);
    try {
      let video = f.video;
      if (videoMode === 'upload' && videoFile) video = await uploadVideo();
      const { poster_preview, ...rest } = f;
      const body = { ...rest, video };
      if (editing) {
        const d = await api('/api/admin/films', 'PUT', { ...body, id: film.id });
        setMsg({ ok: true, t: `Saved. The site shows the changes now.${d.message ? ` ${d.message}.` : ''}` });
        router.refresh();
      } else {
        const d = await api('/api/admin/films', 'POST', body);
        setMsg({ ok: true, t: `"${f.title}" is live on the site.${d.message ? ` ${d.message}.` : ''}` });
        router.push(`/admin/films/${d.id}?added=1`);
      }
    } catch (err) {
      setMsg({ ok: false, t: err.message });
    }
    setBusy(false);
  }

  return (
    <form className="x-form a-form" onSubmit={submit}>
      <label>Title<input className="x-input" value={f.title} onChange={set('title')} required placeholder="Sarki Algaita" /></label>
      <label>Original title<input className="x-input" value={f.original_title || ''} onChange={set('original_title')} placeholder="Saaho" /></label>
      <label>Description<textarea className="x-input a-textarea" rows={4} value={f.description || ''} onChange={set('description')} /></label>
      <div className="a-grid2">
        <label>Studio (category)
          <input className="x-input" list="studios" value={f.studio || ''} onChange={set('studio')} placeholder="Algaita" />
          <datalist id="studios">{studios.map((s) => <option key={s} value={s} />)}</datalist>
        </label>
        <label>Genre
          <input className="x-input" list="genres" value={f.genre || ''} onChange={set('genre')} placeholder="Action" />
          <datalist id="genres">{genres.map((g) => <option key={g} value={g} />)}</datalist>
        </label>
        <label>Year<input className="x-input" inputMode="numeric" value={f.year || ''} onChange={set('year')} placeholder="2026" /></label>
        <label>Duration<input className="x-input" value={f.duration || ''} onChange={set('duration')} placeholder="2h 45m" /></label>
      </div>
      <label>Actors<input className="x-input" value={f.actors || ''} onChange={set('actors')} placeholder="Prabhas, Shraddha Kapoor" /></label>
      <div className="a-grid2">
        <label>Price (Naira)<input className="x-input" type="number" min="0" value={f.free ? 0 : f.price} onChange={set('price')} disabled={f.free} /></label>
        <label className="x-check a-checkpad"><input type="checkbox" checked={f.free} onChange={set('free')} /> Free film</label>
      </div>

      <div className="a-field">
        <span className="a-label">Poster</span>
        <div className="a-posterpick">
          <div className="a-posterpick__img">{preview ? <img src={preview} alt="" /> : <span>No poster</span>}</div>
          <div>
            <input type="file" accept="image/*" onChange={onPoster} aria-label="Poster image" />
            <p className="a-help">{posterBusy ? 'Uploading poster...' : 'Portrait image. It is resized to 480px and saved automatically.'}</p>
          </div>
        </div>
      </div>

      <div className="a-field">
        <span className="a-label">Video</span>
        <div className="a-seg">
          <button type="button" className={videoMode === 'upload' ? 'on' : ''} onClick={() => setVideoMode('upload')}>Upload file</button>
          <button type="button" className={videoMode === 'id' ? 'on' : ''} onClick={() => setVideoMode('id')}>Bunny video id</button>
        </div>
        {videoMode === 'upload' ? (
          <>
            <input type="file" accept="video/*" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} aria-label="Video file" />
            <p className="a-help">{editing ? 'Choose a file only to replace the current video. ' : ''}Uploads straight to Bunny Stream. Keep this page open until it finishes.</p>
          </>
        ) : (
          <>
            <input className="x-input" value={f.video || ''} onChange={set('video')} placeholder="e.g. 64432a3d-8d70-4282-9476-2c5b959692be" />
            <p className="a-help">From Bunny Stream: Library, video, copy the Video ID (or paste the embed link).</p>
          </>
        )}
        {progress != null && <div className="a-progress"><div style={{ width: `${progress}%` }} /><span>{progress}%</span></div>}
      </div>

      <label className="x-check"><input type="checkbox" checked={f.is_featured} onChange={set('is_featured')} /> Show at the top of Home</label>
      <label className="x-check"><input type="checkbox" checked={f.is_hidden} onChange={set('is_hidden')} /> Hidden (not shown on the site)</label>
      {msg && <p className={msg.ok ? 'x-ok' : 'x-err'}>{msg.t}</p>}
      <button className="x-btn x-btn--accent x-btn--block" disabled={busy || posterBusy}>
        {busy ? (progress != null && progress < 100 ? `Uploading video ${progress}%...` : 'Saving...') : editing ? 'Save changes' : 'Add film'}
      </button>
    </form>
  );
}
