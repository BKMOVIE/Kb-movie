import crypto from 'crypto';
import { getBunny } from './settings';

export const BUNNY_CDN = 'https://vz-4b3c1b70-990.b-cdn.net';
export const embedUrl = (libraryId, videoId) => `https://player.mediadelivery.net/embed/${libraryId}/${videoId}`;

export const TUS_ENDPOINT = 'https://video.bunnycdn.com/tusupload';

// Signed TUS headers for an existing Stream video (signature valid `hours`, default 24h).
export async function signTus(videoId, hours = 24) {
  const { apiKey, libraryId } = await getBunny();
  if (!apiKey) throw new Error('Add the Bunny Stream API key in Admin > Settings first, or paste a Bunny video id instead.');
  const expiration = Math.floor(Date.now() / 1000) + Math.round(hours * 3600);
  const signature = crypto.createHash('sha256').update(`${libraryId}${apiKey}${expiration}${videoId}`).digest('hex');
  return { videoId, libraryId: String(libraryId), expiration, signature, endpoint: TUS_ENDPOINT };
}

// Creates an empty video in the Stream library and returns what the browser/app needs for a direct TUS upload.
export async function createTusUpload(title) {
  const { apiKey, libraryId } = await getBunny();
  if (!apiKey) throw new Error('Add the Bunny Stream API key in Admin > Settings first, or paste a Bunny video id instead.');
  const res = await fetch(`https://video.bunnycdn.com/library/${libraryId}/videos`, {
    method: 'POST',
    headers: { AccessKey: apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ title: String(title || 'Untitled').slice(0, 200) }),
    cache: 'no-store',
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.guid) throw new Error(j.Message || `Bunny refused the request (${res.status}). Check the API key in Settings.`);
  return signTus(j.guid, 24);
}

// Bunny's view of a video: status 0 created, 1 uploaded, 2 processing, 3 transcoding, 4 finished, 5 error, 6 upload failed.
export async function bunnyVideoInfo(videoId) {
  const { apiKey, libraryId } = await getBunny();
  if (!apiKey || !videoId) return null;
  try {
    const r = await fetch(`https://video.bunnycdn.com/library/${libraryId}/videos/${videoId}`, { headers: { AccessKey: apiKey, Accept: 'application/json' }, cache: 'no-store' });
    if (!r.ok) return { missing: r.status === 404 };
    const j = await r.json();
    return { status: j.status, storageSize: j.storageSize, length: j.length, encodeProgress: j.encodeProgress };
  } catch { return null; }
}

export async function deleteBunnyVideo(videoId) {
  const { apiKey, libraryId } = await getBunny();
  if (!apiKey || !videoId) return;
  await fetch(`https://video.bunnycdn.com/library/${libraryId}/videos/${videoId}`, { method: 'DELETE', headers: { AccessKey: apiKey } }).catch(() => {});
}

// Highest MP4 rendition that exists on the CDN (library has MP4 fallback on; most films are 480p).
export async function bestMp4(videoId) {
  for (const r of ['1080p', '720p', '480p', '360p', '240p']) {
    const u = `${BUNNY_CDN}/${videoId}/play_${r}.mp4`;
    try {
      const h = await fetch(u, { method: 'HEAD', cache: 'no-store' });
      if (h.ok) return u;
    } catch { /* try next */ }
  }
  return null;
}
