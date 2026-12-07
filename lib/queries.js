import { sql } from './db';
import { STUDIOS } from './config';

// Titles with an id above this cutoff are the 20 most recently added and get the "New" badge.
export async function getNewCutoff() {
  const r = await sql`SELECT id FROM films ORDER BY id DESC OFFSET 20 LIMIT 1`;
  return r[0] ? Number(r[0].id) : 0;
}

// Counts per dubbing studio; the studio name may sit in either the studio or the genre column.
export async function getStudioCounts() {
  const rows = await sql`SELECT studio, genre FROM visible_films`;
  const out = {};
  for (const s of STUDIOS) {
    const k = s.toLowerCase();
    out[s] = rows.filter((r) => `${r.studio || ''} ${r.genre || ''}`.toLowerCase().includes(k)).length;
  }
  return out;
}

// Optional films columns (year, duration...) may be missing on older databases.
let colCache;
export async function filmColumns() {
  if (!colCache) {
    const r = await sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'films'`;
    colCache = new Set(r.map((x) => x.column_name));
  }
  return colCache;
}
