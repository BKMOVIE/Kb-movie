// Shared film helpers: posters, series detection, labels.
import { POSTER_IDS } from './posterIds';
const BUNNY_THUMB_HOST = 'https://vz-4b3c1b70-990.b-cdn.net';

// video_url looks like https://player.mediadelivery.net/embed/757574/<videoId>
export function bunnyVideoId(videoUrl) {
  const m = /mediadelivery\.net\/embed\/\d+\/([^/?#]+)/.exec(videoUrl || '');
  return m ? m[1] : null;
}

export function bunnyThumb(videoUrl) {
  const id = bunnyVideoId(videoUrl);
  return id ? `${BUNNY_THUMB_HOST}/${id}/thumbnail.jpg` : null;
}

// Stored URLs on the Bunny thumbnail host are old auto-thumbnails; real posters win over them.
const isBunnyThumbUrl = (u) => /vz-4b3c1b70-990\.b-cdn\.net/i.test(u || '');
const customUrl = (u) => (u && u.trim() && !isBunnyThumbUrl(u) ? u.trim() : null);

// Real poster shipped with the site at /posters/<bunnyVideoId>.webp
export function localPoster(videoUrl) {
  const id = bunnyVideoId(videoUrl);
  return id && POSTER_IDS.has(id) ? `/posters/${id}.webp` : null;
}

// Priority: custom poster_url (e.g. admin upload) > real poster file > Bunny thumbnail (only if no poster file exists).
export const posterOf = (f) => customUrl(f?.poster_url) || localPoster(f?.video_url) || bunnyThumb(f?.video_url) || null;
// Hero / wide cards / film backdrop use the same poster (cropped from the top in CSS).
export const backdropOf = (f) => customUrl(f?.backdrop_url) || posterOf(f);

export const isSeries = (f) => /series/i.test(f?.genre || '');
export const isFree = (f) => Number(f?.price) === 0;

// "New" marks the most recently added titles (by id), so a bulk import does not tag everything.
export const isNewFilm = (f, cutoff) => cutoff != null && Number(f.id) > cutoff;

export const metaLine = (f) => [f.studio, f.genre, f.year, f.duration].filter(Boolean).join(' · ');

// Titles arrive from the DB mostly in ALL CAPS; show them in Title Case ("GIDAN JEGARU 5" -> "Gidan Jegaru 5").
export function titleCase(s) {
  if (!s) return '';
  return String(s)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(^|[\s\-(/"'])(\p{L})/gu, (m, sep, ch) => sep + ch.toUpperCase());
}
export const displayTitle = (f) => titleCase(f?.title);
