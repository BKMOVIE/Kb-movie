// Reverse Nigfilm sync: films created / edited / hidden / deleted in BK Movie Admin are written to the old
// Nigfilm (Prisma) database so the Telegram bot @Nigfilm_bot shows them too.
//
// Mapping (BK films -> Nigfilm "Film"):
//   title        <- title (as typed)
//   description  <- description || "Fassarar <studio>" || title      (NOT NULL there)
//   category     <- genre || studio || "Indian fassara"               (NOT NULL; Studio table is empty, studioId stays NULL)
//   price        <- price (Naira, integer)
//   bunnyVideoId <- video id from the Bunny embed url; webVideoUrl <- the embed url (library 757574)
//   posterFileId <- Telegram file_id made by uploading the BK poster through the bot (sendPhoto, then deleteMessage)
//   posterUrl    <- public BK poster url
//   hiddenFromCatalog <- is_hidden (BK delete also sets it; rows are never deleted there)
//   featured/trailerEnabled false, videoFileId/trailer*/studioId/deletedAt NULL, createdAt/updatedAt NOW().
// A Nigfilm row is matched by bunnyVideoId; if one already exists it is linked, not duplicated.
// films.nig_film_id marks the link; films.source_hidden is set to the state written, so the forward sync
// (lib/nigsync.js) sees no change and never re-imports or re-hides a pushed film.
import { neon } from '@neondatabase/serverless';
import { sql, NO_STORE } from './db';
import { bunnyVideoId, posterOf } from './films';
import { getSetting } from './settings';

const SITE = 'https://bkmovie.vercel.app';
const DEFAULT_CATEGORY = 'Indian fassara';
const old = () => {
  if (!process.env.NIGFILM_DATABASE_URL) throw new Error('NIGFILM_DATABASE_URL is not set');
  return neon(process.env.NIGFILM_DATABASE_URL, NO_STORE);
};
const scrub = (e) => String(e?.message || e).replace(/postgres(ql)?:\/\/\S+/gi, '[db]').replace(/bot\d+:[\w-]+/g, 'bot[token]').slice(0, 240);
const abs = (u) => (!u ? null : /^https?:\/\//.test(u) ? u : `${SITE}${u.startsWith('/') ? '' : '/'}${u}`);

export function nigRowFrom(f) {
  const vid = (bunnyVideoId(f.video_url) || '').toLowerCase();
  const studio = (f.studio || '').trim();
  return {
    title: String(f.title || '').trim(),
    description: (f.description || '').trim() || (studio ? `Fassarar ${studio}` : String(f.title || '').trim()),
    category: (f.genre || '').trim() || studio || DEFAULT_CATEGORY,
    price: Math.max(0, Math.round(Number(f.price) || 0)),
    bunnyVideoId: vid || null,
    webVideoUrl: f.video_url || null,
    posterUrl: abs(posterOf(f)),
    hiddenFromCatalog: !!f.is_hidden,
  };
}

async function posterChat() {
  return (await getSetting('nig_poster_chat')) || process.env.NIGFILM_POSTER_CHAT_ID || null;
}

// Uploads the poster through the bot and returns its Telegram photo file_id (the message is deleted at once).
export async function telegramFileIdFor(posterUrl) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = await posterChat();
  if (!token) return { fileId: null, note: 'TELEGRAM_BOT_TOKEN missing' };
  if (!chat) return { fileId: null, note: 'no Telegram chat id for posters' };
  if (!posterUrl) return { fileId: null, note: 'no poster' };
  try {
    const img = await fetch(posterUrl, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!img.ok) return { fileId: null, note: `poster fetch ${img.status}` };
    const type = img.headers.get('content-type') || 'image/jpeg';
    const ext = /png/.test(type) ? 'png' : /webp/.test(type) ? 'webp' : 'jpg';
    const fd = new FormData();
    fd.append('chat_id', String(chat));
    fd.append('disable_notification', 'true');
    fd.append('photo', new Blob([await img.arrayBuffer()], { type }), `poster.${ext}`);
    const r = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, { method: 'POST', body: fd, signal: AbortSignal.timeout(15000) });
    const j = await r.json();
    if (!j.ok) return { fileId: null, note: `sendPhoto: ${String(j.description || r.status).slice(0, 120)}` };
    const photos = j.result.photo || [];
    const fileId = photos.length ? photos[photos.length - 1].file_id : null;
    await fetch(`https://api.telegram.org/bot${token}/deleteMessage?chat_id=${encodeURIComponent(chat)}&message_id=${j.result.message_id}`,
      { signal: AbortSignal.timeout(8000) }).catch(() => {});
    return { fileId, note: fileId ? 'poster ok' : 'no photo in reply' };
  } catch (e) {
    return { fileId: null, note: `poster: ${scrub(e)}` };
  }
}

async function findNig(db, vid) {
  if (!vid) return null;
  const rows = await db`SELECT id, "hiddenFromCatalog", "deletedAt", "posterFileId" FROM "Film"
                        WHERE lower("bunnyVideoId") = ${vid} ORDER BY ("hiddenFromCatalog" OR "deletedAt" IS NOT NULL), id DESC`;
  return rows[0] || null;
}

async function mark(id, { ok, note, nigId, hidden }) {
  if (!id) return;
  await sql`UPDATE films SET nig_push_ok = ${ok}, nig_push_note = ${note}, nig_pushed_at = NOW(),
              nig_film_id = COALESCE(${nigId ?? null}::int, nig_film_id),
              source_hidden = COALESCE(${hidden ?? null}::boolean, source_hidden)
            WHERE id = ${id}`;
}

// The insert as it would run; used by pushFilm and by the dry run.
export function buildInsert(row, posterFileId) {
  return {
    text: `INSERT INTO "Film" (title, description, category, price, "posterFileId", "videoFileId", "createdAt", "webVideoUrl",
             "bunnyVideoId", featured, "posterUrl", "trailerBunnyVideoId", "trailerEnabled", "trailerUrl", "updatedAt",
             "studioId", "deletedAt", "hiddenFromCatalog")
           VALUES ($1, $2, $3, $4, $5, NULL, NOW(), $6, $7, FALSE, $8, NULL, FALSE, NULL, NOW(), NULL, NULL, $9)`,
    params: [row.title, row.description, row.category, row.price, posterFileId, row.webVideoUrl, row.bunnyVideoId, row.posterUrl, row.hiddenFromCatalog],
  };
}

/**
 * Push one BK film to Nigfilm.
 * mode: 'create' (insert if missing, else just link) | 'edit' (update fields that changed vs prev)
 *       | 'full' (retry button: insert if missing, else update title/category/price/hidden, add a missing poster)
 *       | 'hide' (only hiddenFromCatalog)
 * film: the BK row after the change. prev: the BK row before (edit).
 * Never throws; returns { ok, note, nigId }.
 */
export async function pushFilm(film, { mode = 'full', prev = null } = {}) {
  let res;
  try {
    res = await doPush(film, mode, prev);
  } catch (e) {
    res = { ok: false, note: scrub(e) };
  }
  try { await mark(film?.id, res); } catch { /* status is best effort */ }
  return res;
}

async function doPush(film, mode, prev) {
  if (!film) return { ok: false, note: 'film not found' };
  const row = nigRowFrom(film);
  if (!row.bunnyVideoId) return { ok: false, note: 'babu Bunny video id' };
  const db = old();
  const hit = await findNig(db, row.bunnyVideoId);

  if (!hit) {
    if (mode === 'hide') return { ok: true, note: 'not in Nigfilm' };
    const poster = await telegramFileIdFor(row.posterUrl);
    const q = buildInsert(row, poster.fileId);
    const ins = await db(`${q.text} RETURNING id`, q.params);
    return { ok: true, nigId: ins[0].id, hidden: row.hiddenFromCatalog, note: `an saka #${ins[0].id}${poster.fileId ? '' : ` (${poster.note})`}` };
  }

  if (mode === 'create') return { ok: true, nigId: hit.id, note: `already in Nigfilm #${hit.id}` };

  const set = {};
  if (mode === 'hide') set.hiddenFromCatalog = row.hiddenFromCatalog;
  else if (mode === 'full') Object.assign(set, { title: row.title, category: row.category, price: row.price, hiddenFromCatalog: row.hiddenFromCatalog });
  else {
    const p = prev ? nigRowFrom(prev) : {};
    for (const k of ['title', 'category', 'price', 'hiddenFromCatalog']) if (!prev || p[k] !== row[k]) set[k] = row[k];
    if (prev && p.posterUrl !== row.posterUrl) set._poster = true;
  }
  let posterNote = '';
  if (set._poster || (mode === 'full' && !hit.posterFileId)) {
    const poster = await telegramFileIdFor(row.posterUrl);
    if (poster.fileId) { set.posterFileId = poster.fileId; set.posterUrl = row.posterUrl; } else posterNote = ` (${poster.note})`;
  }
  delete set._poster;
  const keys = Object.keys(set);
  if (!keys.length) return { ok: true, nigId: hit.id, note: `babu canji #${hit.id}` };
  const cols = keys.map((k, i) => `"${k}" = $${i + 1}`).join(', ');
  await db(`UPDATE "Film" SET ${cols}, "updatedAt" = NOW() WHERE id = $${keys.length + 1}`, [...keys.map((k) => set[k]), hit.id]);
  const hidden = 'hiddenFromCatalog' in set ? set.hiddenFromCatalog : undefined;
  return { ok: true, nigId: hit.id, hidden, note: `an sabunta #${hit.id}: ${keys.join(', ')}${posterNote}` };
}

// BK delete: hide the matching Nigfilm rows (never delete there). `film` is the deleted BK row.
export async function hideDeleted(film) {
  try {
    const vid = (bunnyVideoId(film?.video_url) || '').toLowerCase();
    if (!vid) return { ok: true, note: 'babu Bunny id' };
    const r = await old()`UPDATE "Film" SET "hiddenFromCatalog" = TRUE, "updatedAt" = NOW()
                          WHERE lower("bunnyVideoId") = ${vid} AND NOT "hiddenFromCatalog" RETURNING id`;
    return { ok: true, note: `an ɓoye ${r.length}` };
  } catch (e) {
    return { ok: false, note: scrub(e) };
  }
}

// Dry run: builds the insert for a BK film and runs it inside a transaction that is always rolled back
// (the last statement fails on purpose and returns the inserted row in its error text). Nothing is kept.
export async function dryRunInsert(film, { bunnyVideoIdOverride } = {}) {
  const row = nigRowFrom(film);
  if (bunnyVideoIdOverride) row.bunnyVideoId = bunnyVideoIdOverride;
  const q = buildInsert(row, 'DRYRUN_FILE_ID');
  const db = old();
  let inserted = null;
  let error = null;
  try {
    await db.transaction((tx) => [
      tx(q.text, q.params),
      tx(`SELECT (SELECT 'ROW>' || row_to_json(f)::text FROM "Film" f WHERE id = currval('"Film_id_seq"'))::int`),
    ]);
    error = 'transaction did not roll back!';
  } catch (e) {
    const m = /ROW>(\{.*\})/s.exec(String(e.message));
    if (m) { try { inserted = JSON.parse(m[1]); } catch { inserted = m[1].slice(0, 600); } }
    else error = scrub(e);
  }
  const left = await db`SELECT COUNT(*)::int n FROM "Film" WHERE "bunnyVideoId" = ${row.bunnyVideoId}`;
  return { row, insertSql: q.text.replace(/\s+/g, ' '), inserted, error, rowsLeftWithThatVideoId: left[0].n };
}
