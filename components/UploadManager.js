'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

// Global video-upload manager. Mounted once in the root layout (admins only), so an upload keeps running
// while the admin moves between pages. Browser uploads use tus-js-client (resumable, 50 MB chunks; the
// fingerprint is stored in localStorage so a closed page can resume from where it stopped). In the Android
// app (window.BKApp.uploadVideo) the upload runs in a native foreground service instead and survives
// leaving the app; its progress arrives as 'bkapp-upload-progress' window events.

const Ctx = createContext(null);
export const useUploads = () => useContext(Ctx);

const CHUNK = 50 * 1024 * 1024;
const RETRY = [0, 3000, 5000, 10000, 20000, 30000, 60000, 60000, 120000, 120000, 300000];

export const nativeUploader = () => (typeof window !== 'undefined' && window.BKApp && typeof window.BKApp.uploadVideo === 'function' ? window.BKApp : null);

async function post(url, body, method = 'POST') {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.error || `Request failed (${res.status})`);
  return d;
}

export const fmtSize = (n) => (!n ? '' : n > 1e9 ? `${(n / 1e9).toFixed(2)} GB` : `${Math.round(n / 1e6)} MB`);

export default function UploadProvider({ enabled, children }) {
  const [items, setItems] = useState({}); // filmId -> { filmId, title, progress, state, native, error }
  const ups = useRef({}); // filmId -> tus Upload (browser)
  const [pendingTick, setPendingTick] = useState(0);

  const patch = useCallback((id, p) => setItems((x) => ({ ...x, [id]: { ...(x[id] || { filmId: id }), ...p } })), []);
  const drop = useCallback((id) => setItems((x) => { const n = { ...x }; delete n[id]; return n; }), []);

  // Native (Android app) progress events + current state when the page loads.
  useEffect(() => {
    if (!enabled) return undefined;
    const onEvt = (e) => {
      const d = e.detail || {};
      if (!d.filmId) return;
      patch(d.filmId, { title: d.title, progress: d.progress ?? 0, state: d.state || 'uploading', native: true, error: d.error || null });
      if (d.state === 'done') { setPendingTick((t) => t + 1); setTimeout(() => drop(d.filmId), 8000); }
      if (d.state === 'cancelled') { drop(d.filmId); setPendingTick((t) => t + 1); }
    };
    window.addEventListener('bkapp-upload-progress', onEvt);
    try {
      const app = nativeUploader();
      const list = app && typeof app.uploadStatus === 'function' ? JSON.parse(app.uploadStatus() || '[]') : [];
      (Array.isArray(list) ? list : [list]).forEach((d) => d && d.filmId && d.state !== 'done' && onEvt({ detail: d }));
    } catch { /* old app */ }
    return () => window.removeEventListener('bkapp-upload-progress', onEvt);
  }, [enabled, patch, drop]);

  // Warn before closing / reloading the page while a browser upload is running.
  const webActive = Object.values(items).some((u) => !u.native && ['uploading', 'finishing', 'waiting'].includes(u.state));
  useEffect(() => {
    if (!webActive) return undefined;
    const h = (e) => { e.preventDefault(); e.returnValue = 'Upload yana gudana. Idan ka rufe shafin zai tsaya.'; return e.returnValue; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [webActive]);

  const finish = useCallback(async (info) => {
    patch(info.filmId, { state: 'finishing', progress: 100 });
    for (let i = 0; i < 6; i++) {
      try {
        await post(`/api/admin/films/${info.filmId}/upload-done`, { token: info.token });
        patch(info.filmId, { state: 'done', progress: 100 });
        setPendingTick((t) => t + 1);
        setTimeout(() => drop(info.filmId), 8000);
        return;
      } catch (e) {
        await new Promise((r) => setTimeout(r, 3000 * (i + 1)));
        if (i === 5) patch(info.filmId, { state: 'error', error: `Video ya hau amma ba a gama ajiyewa ba: ${e.message}` });
      }
    }
  }, [patch, drop]);

  // Browser upload. info = what /api/admin/films (upload) or /upload returns.
  const startWeb = useCallback(async (file, info) => {
    const { Upload } = await import('tus-js-client');
    const id = info.filmId;
    patch(id, { title: info.title, progress: 0, state: 'uploading', native: false, error: null, size: file.size });
    const up = new Upload(file, {
      endpoint: info.endpoint,
      chunkSize: CHUNK,
      retryDelays: RETRY,
      headers: { AuthorizationSignature: info.signature, AuthorizationExpire: String(info.expiration), VideoId: info.videoId, LibraryId: String(info.libraryId) },
      metadata: { filetype: file.type || 'video/mp4', title: info.title || file.name },
      // Same film + video + file size -> same fingerprint, so re-picking the file resumes the stored upload URL.
      fingerprint: async () => `bk-film-${id}-${info.videoId}-${file.size}`,
      storeFingerprintForResuming: true,
      removeFingerprintOnSuccess: true,
      onShouldRetry: () => true,
      onProgress: (sent, total) => patch(id, { progress: Math.min(99, Math.floor((sent / total) * 100)), state: 'uploading' }),
      onError: (err) => patch(id, { state: 'error', error: `Upload ya tsaya: ${err?.message || err}` }),
      onSuccess: () => { delete ups.current[id]; finish(info); },
    });
    ups.current[id] = up;
    const prev = await up.findPreviousUploads().catch(() => []);
    if (prev.length) up.resumeFromPreviousUpload(prev[0]);
    up.start();
  }, [patch, finish]);

  // Native upload in the Android app. uri: a content uri picked with BKApp.pickVideo (else the app opens its picker).
  const startNative = useCallback((info, uri) => {
    const app = nativeUploader();
    if (!app) return false;
    patch(info.filmId, { title: info.title, progress: 0, state: 'uploading', native: true, error: null });
    app.uploadVideo(JSON.stringify({ ...info, uri: uri || null }));
    return true;
  }, [patch]);

  // Resume a pending upload: fresh signature from the server, then the same file again.
  const resume = useCallback(async (pending, file) => {
    const info = await post(`/api/admin/films/${pending.id}/upload`, { resume: true });
    if (!file) return startNative(info, null);
    return startWeb(file, info);
  }, [startWeb, startNative]);

  const retry = useCallback((id) => { const up = ups.current[id]; if (up) { patch(id, { state: 'uploading', error: null }); up.start(); } }, [patch]);

  const cancel = useCallback(async (id) => {
    const up = ups.current[id];
    if (up) { try { await up.abort(true); } catch { /* ignore */ } delete ups.current[id]; }
    try { const app = nativeUploader(); if (app && typeof app.cancelUpload === 'function') app.cancelUpload(String(id)); } catch { /* ignore */ }
    await post(`/api/admin/films/${id}/upload`, null, 'DELETE').catch(() => {});
    drop(id);
    setPendingTick((t) => t + 1);
  }, [drop]);

  // Resume when the connection comes back (tus stops after its retry delays run out).
  useEffect(() => {
    if (!enabled) return undefined;
    const on = () => Object.entries(ups.current).forEach(([id, up]) => { patch(Number(id), { state: 'uploading', error: null }); up.start(); });
    window.addEventListener('online', on);
    return () => window.removeEventListener('online', on);
  }, [enabled, patch]);

  const value = { enabled, items, startWeb, startNative, resume, retry, cancel, pendingTick };
  const list = Object.values(items);
  return (
    <Ctx.Provider value={value}>
      {children}
      {enabled && list.length > 0 && (
        <div className="x-upchip" role="status" aria-live="polite">
          {list.map((u) => (
            <div key={u.filmId} className={`x-upchip__row is-${u.state}`}>
              <div className="x-upchip__top">
                <b>{u.state === 'done' ? 'An gama' : u.state === 'error' ? 'Upload ya tsaya' : u.state === 'finishing' ? 'Ana kammalawa' : u.state === 'waiting' ? 'Ana jiran network' : 'Ana upload'}: {u.title || `#${u.filmId}`}</b>
                <span>{u.state === 'done' ? '100%' : `${u.progress || 0}%`}</span>
              </div>
              <div className="x-upchip__bar"><div style={{ width: `${u.state === 'done' ? 100 : u.progress || 0}%` }} /></div>
              {u.error && <small>{u.error}</small>}
              {u.state === 'error' && !u.native && ups.current[u.filmId] && <button type="button" onClick={() => retry(u.filmId)}>Sake gwadawa</button>}
              {u.native && u.state !== 'done' && <small>Upload zai ci gaba ko ka fita daga app.</small>}
            </div>
          ))}
        </div>
      )}
    </Ctx.Provider>
  );
}

// "Upload bai kare ba": films whose upload stopped (page closed, app killed...). Shown at the top of Admin.
export function PendingUploads() {
  const ctx = useUploads();
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState('');
  const pick = useRef(null);
  const target = useRef(null);
  const tick = ctx?.pendingTick;

  useEffect(() => {
    let live = true;
    fetch('/api/admin/uploads', { cache: 'no-store' }).then((r) => r.json()).then((d) => { if (live) setList(d.uploads || []); }).catch(() => {});
    return () => { live = false; };
  }, [tick]);

  if (!ctx) return null;
  const shown = list.filter((p) => !ctx.items[p.id]);
  if (!shown.length) return null;

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    const p = target.current;
    if (!file || !p) return;
    if (p.upload_size && Number(p.upload_size) !== file.size) {
      setMsg(`Wannan ba fayil din ba ne (${fmtSize(file.size)}). Zabi "${p.upload_name || 'fayil din da ka zaba a baya'}" (${fmtSize(Number(p.upload_size))}).`);
      return;
    }
    setMsg('');
    try { await ctx.resume(p, file); } catch (err) { setMsg(err.message); }
  }

  function go(p) {
    target.current = p;
    setMsg('');
    if (nativeUploader()) { ctx.resume(p, null).catch((err) => setMsg(err.message)); return; }
    pick.current?.click();
  }

  return (
    <div className="a-pendup">
      <input ref={pick} type="file" accept="video/*" hidden onChange={onFile} />
      {shown.map((p) => (
        <div key={p.id} className="a-pendup__row">
          <div>
            <b>Upload bai kare ba: {p.title}</b>
            <span>{p.upload_name ? `${p.upload_name}${p.upload_size ? ` · ${fmtSize(Number(p.upload_size))}` : ''}` : 'Zabi fayil din da ka zaba a baya'}{p.is_new ? ' · film din yana boye har sai ya gama' : ''}</span>
          </div>
          <div className="a-pendup__acts">
            <button type="button" className="x-btn x-btn--accent a-btn-sm" onClick={() => go(p)}>Ci gaba</button>
            <button type="button" className="x-btn a-btn-sm" onClick={() => { if (confirm(p.is_new ? 'Soke upload? Za a goge wannan film din.' : 'Soke upload? Tsohon video zai ci gaba.')) ctx.cancel(p.id); }}>Soke</button>
          </div>
        </div>
      ))}
      {msg && <p className="x-err">{msg}</p>}
      <p className="a-help">"Ci gaba" zai tambaye ka ka sake zaben fayil din, sannan ya ci gaba daga inda ya tsaya.</p>
    </div>
  );
}
