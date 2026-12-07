import { neon } from '@neondatabase/serverless';

// Bump when the statements below change; each server instance checks once and migrates if needed.
const SCHEMA_VERSION = '6';

const MIGRATIONS = [
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS recovery_pin_hash TEXT`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS is_hidden BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS original_title TEXT`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS year INT`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS duration TEXT`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS actors TEXT`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS backdrop_url TEXT`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS views INT NOT NULL DEFAULT 0`,
  `ALTER TABLE payments ADD COLUMN IF NOT EXISTS note TEXT`,
  // Nigfilm sync: last hidden state seen in the old DB, so only a change to hidden hides a film here.
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS source_hidden BOOLEAN`,
  // Reverse sync to Nigfilm: linked old-DB row id and the last push result (lib/nigpush.js).
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS nig_film_id INT`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS nig_push_ok BOOLEAN`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS nig_push_note TEXT`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS nig_pushed_at TIMESTAMPTZ`,
  // Bunny video ids of films deleted in BK: the forward sync never re-imports them.
  `CREATE TABLE IF NOT EXISTS deleted_videos (vid TEXT PRIMARY KEY, deleted_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS poster_images (id SERIAL PRIMARY KEY, mime TEXT NOT NULL DEFAULT 'image/webp', data BYTEA NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS messages (id SERIAL PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, image_id INT, user_id INT REFERENCES users(id) ON DELETE CASCADE, push_sent INT NOT NULL DEFAULT 0, push_note TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  `CREATE TABLE IF NOT EXISTS message_reads (user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE, message_id INT NOT NULL REFERENCES messages(id) ON DELETE CASCADE, read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY (user_id, message_id))`,
  `CREATE TABLE IF NOT EXISTS fcm_tokens (token TEXT PRIMARY KEY, user_id INT REFERENCES users(id) ON DELETE CASCADE, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  `ALTER TABLE fcm_tokens ADD COLUMN IF NOT EXISTS platform TEXT NOT NULL DEFAULT 'web'`,
  `CREATE TABLE IF NOT EXISTS reset_attempts (id SERIAL PRIMARY KEY, k TEXT NOT NULL, ok BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`,
  `CREATE INDEX IF NOT EXISTS reset_attempts_k ON reset_attempts (k, created_at)`,
  `CREATE INDEX IF NOT EXISTS messages_user ON messages (user_id, created_at)`,
  // Background video uploads: the film is saved first (as a hidden draft for new films), the video
  // uploads to Bunny afterwards (browser or Android app), then upload-done makes it live.
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS upload_status TEXT`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS upload_video TEXT`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS upload_hide_after BOOLEAN`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS upload_name TEXT`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS upload_size BIGINT`,
  `ALTER TABLE films ADD COLUMN IF NOT EXISTS upload_started_at TIMESTAMPTZ`,
  // Public pages read this view so hidden films never show on the site.
  `DROP VIEW IF EXISTS visible_films`,
  `CREATE VIEW visible_films AS SELECT * FROM films WHERE NOT is_hidden`,
  `INSERT INTO settings (key, value) VALUES ('schema_v', '${SCHEMA_VERSION}') ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
];

let client;
let ready;
// cache: 'no-store' — Neon queries go over fetch, and Next.js would otherwise keep identical queries
// (same SQL + params) in its data cache and return stale rows.
export const NO_STORE = { fetchOptions: { cache: 'no-store' } };
const raw = () => (client ||= neon(process.env.DATABASE_URL, NO_STORE));

async function migrate() {
  const c = raw();
  try {
    const r = await c(`SELECT value FROM settings WHERE key = 'schema_v'`);
    if (r[0]?.value === SCHEMA_VERSION) return;
  } catch { /* settings table not there yet */ }
  for (const q of MIGRATIONS) await c(q);
}

export function ensureSchema() {
  if (!ready) ready = migrate().catch((e) => { ready = null; throw e; });
  return ready;
}

// Usage: const rows = await sql`SELECT * FROM films WHERE id = ${id}`;
export async function sql(strings, ...values) {
  await ensureSchema();
  return raw()(strings, ...values);
}
