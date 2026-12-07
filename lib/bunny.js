import crypto from 'crypto';
import { getBunny } from './settings';

export const BUNNY_CDN = 'https://vz-4b3c1b70-990.b-cdn.net';
export const embedUrl = (libraryId, videoId) => `https://player.mediadelivery.net/embed/${libraryId}/${videoId}`;

// Creates an empty video in the Stream library and returns what the browser needs for a direct TUS upload.
export async function createTusUpload(title) {
  const { apiKey, libraryId } = await getBunny();
  if (!apiKey) throw new Error('Add the Bunny Stream API key in Admin > Settings first, or paste a Bunny video id instead.');
  const res = await fetch(`https://video.bunnycdn.com/library/${libraryId}/videos`, {
    method: 'POST',
    headers: { AccessKey: apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ title: String(title || 'Untitled').slice(0, 200) }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.guid) throw new Error(j.Message || `Bunny refused the request (${res.status}). Check the API key in Settings.`);
  const expiration = Math.floor(Date.now() / 1000) + 24 * 3600;
  const signature = crypto.createHash('sha256').update(`${libraryId}${apiKey}${expiration}${j.guid}`).digest('hex');
  return { videoId: j.guid, libraryId: String(libraryId), expiration, signature, endpoint: 'https://video.bunnycdn.com/tusupload' };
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
