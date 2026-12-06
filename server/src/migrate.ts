import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDatabaseConfig } from './db.js';

// Standalone migration runner: applies sql/schema.sql and exits non-zero on failure.
// Usage: npm run migrate (from source) or npm run migrate:prod (from dist).

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main(): Promise<void> {
  const config = getDatabaseConfig();
  if (!config) {
    throw new Error('No database configured. Set DATABASE_URL (or PGHOST/PGDATABASE/PGUSER).');
  }

  const schemaPath = path.resolve(__dirname, '../sql/schema.sql');
  if (!fs.existsSync(schemaPath)) {
    throw new Error(`Schema file not found: ${schemaPath}`);
  }
  const sql = fs.readFileSync(schemaPath, 'utf-8');

  const pool = new Pool({ ...config, max: 1 });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    const { rows } = await client.query(
      "SELECT count(*)::int AS tables FROM information_schema.tables WHERE table_schema = 'public'"
    );
    console.log(`[Pryce Migrate] Applied ${path.basename(schemaPath)}. Public tables: ${rows[0].tables}`);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('[Pryce Migrate] Migration failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
