import { SignJWT, jwtVerify } from 'jose';
import { sql } from './db';
import { createTusUpload, signTus, deleteBunnyVideo } from './bunny';

// Background video uploads (see films.upload_* columns).
// upload_hide_after: NULL = the film already existed (replacing its video, keep its visibility);
//                    TRUE/FALSE = a new draft film, the visibility the admin chose for when the upload finishes.

const key = () => new TextEncoder().encode(process.env.JWT_SECRET);
const SITE = (process.env.SITE_URL || 'https://bkmovie.vercel.app').replace(/\/$/, '');

// Short-lived token for one film + one Bunny video, so the Android upload service (no cookies) can
// refresh its TUS signature and report the upload finished. Valid 7 days.
export async function uploadToken(filmId, videoId) {
  return new SignJWT({ fid: Number(filmId), vid: String(videoId), p: 'upload' })
    .setProtectedHeader({ alg: 'HS256' }).setExpirationTime('7d').sign(key());
}

export async function checkUploadToken(token, filmId) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(String(token), key());
    if (payload.p !== 'upload' || Number(payload.fid) !== Number(filmId)) return null;
    return payload;
  } catch { return null; }
}

export function tokenFrom(req, body) {
  const h = req.headers.get('authorization') || '';
  if (/^Bearer\s+/i.test(h)) return h.replace(/^Bearer\s+/i, '').trim();
  return body?.token || new URL(req.url).searchParams.get('token') || null;
}

// What the browser (tus-js-client) or the app (native TUS) needs to upload one film's video.
export async function uploadInfo(film, tus) {
  const t = tus || (await signTus(film.upload_video, 24));
  return {
    filmId: film.id,
    title: film.title,
    ...t,
    token: await uploadToken(film.id, t.videoId),
    doneUrl: `${SITE}/api/admin/films/${film.id}/upload-done`,
    signUrl: `${SITE}/api/admin/films/${film.id}/upload-sign`,
    expectSize: film.upload_size ? Number(film.upload_size) : null,
    expectName: film.upload_name || null,
  };
}

// Start a new upload for an existing film (replace its video), or resume the pending one with fresh signatures.
export async function startUpload(filmId, { resume = false, name = null, size = null } = {}) {
  const film = (await sql`SELECT * FROM films WHERE id = ${filmId}`)[0];
  if (!film) throw new Error('Film not found');
  if (resume) {
    if (film.upload_status !== 'uploading' || !film.upload_video) throw new Error('Babu upload da ke jira a wannan film din.');
    return uploadInfo(film);
  }
  const t = await createTusUpload(film.title);
  // A new file replaces an unfinished one: its half-uploaded Bunny video is no longer needed.
  if (film.upload_status === 'uploading' && film.upload_video) await deleteBunnyVideo(film.upload_video);
  const isDraft = film.upload_status === 'uploading' && film.upload_hide_after !== null;
  const rows = await sql`
    UPDATE films SET upload_status = 'uploading', upload_video = ${t.videoId},
      upload_name = ${name ? String(name).slice(0, 200) : null}, upload_size = ${Number(size) || null}, upload_started_at = NOW(),
      upload_hide_after = ${isDraft ? film.upload_hide_after : null}
    WHERE id = ${filmId} RETURNING *`;
  return uploadInfo(rows[0], t);
}

export async function pendingUploads() {
  return sql`SELECT id, title, upload_video, upload_name, upload_size, upload_started_at,
                    (upload_hide_after IS NOT NULL) AS is_new
             FROM films WHERE upload_status = 'uploading' ORDER BY upload_started_at DESC NULLS LAST LIMIT 50`;
}
