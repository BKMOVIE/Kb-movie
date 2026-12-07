import { sql } from './db';

// Messages a user sees: broadcasts sent after they joined (plus the last few before), and ones sent to them.
export async function unreadCount(user) {
  if (!user) return 0;
  const r = await sql`
    SELECT COUNT(*)::int AS n FROM messages m
    WHERE (m.user_id IS NULL OR m.user_id = ${user.id})
      AND m.created_at > ${user.created_at}::timestamptz - INTERVAL '14 days'
      AND NOT EXISTS (SELECT 1 FROM message_reads r WHERE r.message_id = m.id AND r.user_id = ${user.id})`;
  return r[0].n;
}

export async function inboxFor(user) {
  return sql`
    SELECT m.id, m.title, m.body, m.image_id, m.created_at,
           EXISTS (SELECT 1 FROM message_reads r WHERE r.message_id = m.id AND r.user_id = ${user.id}) AS read
    FROM messages m
    WHERE (m.user_id IS NULL OR m.user_id = ${user.id})
      AND m.created_at > ${user.created_at}::timestamptz - INTERVAL '14 days'
    ORDER BY m.created_at DESC LIMIT 100`;
}

export async function markAllRead(user, ids) {
  if (!ids.length) return;
  await sql`INSERT INTO message_reads (user_id, message_id) SELECT ${user.id}, x FROM unnest(${ids}::int[]) AS x ON CONFLICT DO NOTHING`;
}
