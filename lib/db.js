import { neon } from '@neondatabase/serverless';

let client;
// Usage: const rows = await sql`SELECT * FROM films WHERE id = ${id}`;
export function sql(strings, ...values) {
  if (!client) client = neon(process.env.DATABASE_URL);
  return client(strings, ...values);
}
