// Nigfilm sync: copies new films from the old Nigfilm (Prisma) database into BK Movie.
// - New visible films (not hidden, not deleted, title not "NOT AVAILABLE") whose Bunny video id is not in
//   our films table are inserted with the same mapping as the original import.
// - Existing matched films are only ever hidden here, and only when the old DB newly marks them hidden;
//   admin edits (title, price, genre, poster, unhide) are never overwritten.
// - Posters come from the old Telegram bot (getFile) and are stored in poster_images; Bunny thumbnail fallback.
import { neon } from '@neondatabase/serverless';
import { waitUntil } from '@vercel/functions';
import { sql, NO_STORE } from './db';
import { bunnyVideoId } from './films';

const LAZY_GAP_MIN = 10;       // public pages trigger a sync at most this often
const MAX_NEW_PER_RUN = 25;    // keep each run short; the rest follow on the next run
const BUNNY_LIB = '757574';

const isUnavailable = (t) => /^\s*not\s+available\s*$/i.test(t || '');

async function setSetting(key, value) {
  await sql`INSERT INTO settings (key, value, updated_at) VALUES (${key}, ${value}, NOW())
            ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`;
}

// Atomically claims the run: succeeds only if no run started within `gapMinutes`. Doubles as the
// concurrency guard (a run holds the claim for at least that long) and the 10-minute throttle.
async function claim(gapMinutes) {
  const gap = `${Math.max(0, gapMinutes)} minutes`;
  const r = await sql`
    INSERT INTO settings (key, value, updated_at) VALUES ('nigsync_claim', 'running', NOW())
    ON CONFLICT (key) DO UPDATE SET value = 'running', updated_at = NOW()
      WHERE (settings.value <> 'running' AND settings.updated_at <= NOW() - ${gap}::interval)
         OR (settings.value = 'running' AND settings.updated_at < NOW() - interval '5 minutes')
    RETURNING key`;
  return r.length > 0;
}
async function release() {
  await sql`UPDATE settings SET value = 'idle' WHERE key = 'nigsync_claim'`;
}

async function telegramPoster(fileId) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !fileId) return null;
  try {
    const g = await fetch(`https://api.telegram.org/bot${token}/getFile?file_id=${encodeURIComponent(fileId)}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    const j = await g.json();
    const path = j?.result?.file_path;
    if (!j.ok || !path) return null;
    const img = await fetch(`https://api.telegram.org/file/bot${token}/${path}`, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
    if (!img.ok) return null;
    const buf = Buffer.from(await img.arrayBuffer());
    if (buf.length < 500 || buf.length > 5 * 1024 * 1024) return null;
    const mime = /\.png$/i.test(path) ? 'image/png' : /\.webp$/i.test(path) ? 'image/webp' : 'image/jpeg';
    const rows = await sql`INSERT INTO poster_images (mime, data) VALUES (${mime}, decode(${buf.toString('base64')}, 'base64')) RETURNING id`;
    return `/api/poster/${rows[0].id}`;
  } catch {
    return null;
  }
}

async function doSync() {
  if (!process.env.NIGFILM_DATABASE_URL) throw new Error('NIGFILM_DATABASE_URL is not set');
  const old = neon(process.env.NIGFILM_DATABASE_URL, NO_STORE);
  const src = await old(`SELECT "title", "description", "category", "price", "posterFileId", "webVideoUrl", "bunnyVideoId",
                                "createdAt", "deletedAt", "hiddenFromCatalog"
                         FROM "Film" WHERE "bunnyVideoId" IS NOT NULL AND "bunnyVideoId" <> ''`);

  const ours = await sql`SELECT id, video_url, source_hidden FROM films`;
  // Films deleted in BK (their Nigfilm rows are hidden by lib/nigpush.js) are never re-imported.
  const gone = new Set((await sql`SELECT vid FROM deleted_videos`).map((r) => r.vid));
  const byVid = new Map();
  for (const f of ours) {
    const v = bunnyVideoId(f.video_url);
    if (v) byVid.set(v.toLowerCase(), f);
  }

  // One row per video id; a visible row wins over hidden duplicates.
  const isHid = (r) => !!r.hiddenFromCatalog || !!r.deletedAt || isUnavailable(r.title);
  const perVid = new Map();
  for (const r of src) {
    const vid = String(r.bunnyVideoId).trim().toLowerCase();
    const prev = perVid.get(vid);
    if (!prev || (isHid(prev) && !isHid(r))) perVid.set(vid, r);
  }

  const hideIds = [];
  const markVisible = [];
  const markHidden = [];
  const toAdd = [];
  for (const [vid, r] of perVid) {
    const srcHidden = isHid(r);
    const mine = byVid.get(vid);
    if (mine) {
      if (!mine.id || mine.source_hidden === srcHidden) continue;
      // First sight (null) counts as "was visible": every imported film was visible at import time.
      if (srcHidden && mine.source_hidden !== true) hideIds.push(mine.id);
      else (srcHidden ? markHidden : markVisible).push(mine.id);
      mine.source_hidden = srcHidden;
      continue;
    }
    if (!srcHidden && !gone.has(vid) && String(r.title || '').trim()) {
      toAdd.push(r);
    }
  }
  if (hideIds.length) await sql`UPDATE films SET is_hidden = TRUE, source_hidden = TRUE WHERE id = ANY(${hideIds})`;
  if (markHidden.length) await sql`UPDATE films SET source_hidden = TRUE WHERE id = ANY(${markHidden})`;
  if (markVisible.length) await sql`UPDATE films SET source_hidden = FALSE WHERE id = ANY(${markVisible})`;
  const hidden = hideIds.length;

  toAdd.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  const batch = toAdd.slice(0, MAX_NEW_PER_RUN);
  const added = [];
  let posters = 0;
  for (const r of batch) {
    const vid = String(r.bunnyVideoId).trim().toLowerCase();
    const videoUrl = /mediadelivery\.net\/embed\/\d+\//.test(r.webVideoUrl || '') ? r.webVideoUrl.trim()
      : `https://player.mediadelivery.net/embed/${BUNNY_LIB}/${vid}`;
    const poster = await telegramPoster(r.posterFileId); // null -> site falls back to the Bunny thumbnail
    if (poster) posters++;
    const price = Math.max(0, Math.round(Number(r.price) || 0));
    const ins = await sql`
      INSERT INTO films (title, genre, description, price, video_url, poster_url, is_featured, created_at, source_hidden)
      VALUES (${String(r.title).trim()}, ${(r.category || '').trim() || null}, ${(r.description || '').trim() || null},
              ${price}, ${videoUrl}, ${poster}, FALSE, ${r.createdAt ? new Date(r.createdAt) : new Date()}, FALSE)
      RETURNING id, title`;
    added.push({ id: ins[0].id, title: ins[0].title, poster: !!poster });
  }

  return {
    sourceTotal: src.length,
    sourceVisible: [...perVid.values()].filter((r) => !isHid(r)).length,
    found: toAdd.length,
    added: added.length,
    postersFromTelegram: posters,
    remaining: toAdd.length - added.length,
    hidden,
    titles: added.map((a) => a.title),
  };
}

// Runs a sync if none ran in the last `gapMinutes` (0 = run now unless one is in progress).
export async function runNigSync({ gapMinutes = LAZY_GAP_MIN, trigger = 'lazy' } = {}) {
  if (!(await claim(gapMinutes))) return { skipped: true };
  const started = Date.now();
  let result;
  try {
    result = { ok: true, ...(await doSync()) };
  } catch (e) {
    result = { ok: false, error: String(e?.message || e).replace(/postgres(ql)?:\/\/\S+/gi, '[db]').slice(0, 300) };
  }
  result.trigger = trigger;
  result.at = new Date().toISOString();
  result.ms = Date.now() - started;
  try {
    await setSetting('nigsync_last', JSON.stringify(result));
  } finally {
    await release();
  }
  return result;
}

export async function getLastNigSync() {
  const r = await sql`SELECT value FROM settings WHERE key = 'nigsync_last'`;
  try { return r[0] ? JSON.parse(r[0].value) : null; } catch { return null; }
}

// For public pages: starts a background sync if the last one started over 10 minutes ago.
// Never blocks or throws; on Vercel waitUntil keeps the function alive until the sync finishes.
export function triggerNigSync() {
  if (!process.env.NIGFILM_DATABASE_URL) return;
  const p = (async () => {
    const r = await sql`SELECT 1 FROM settings WHERE key = 'nigsync_claim'
                        AND (value = 'running' OR updated_at > NOW() - interval '10 minutes')`;
    if (!r.length) await runNigSync({ trigger: 'lazy' });
  })().catch(() => {});
  try { waitUntil(p); } catch { /* outside a request: the promise still runs */ }
}
