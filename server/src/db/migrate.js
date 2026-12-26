/**
 * Tiny migration runner: applies every .sql file in server/migrations once, in
 * filename order, inside a transaction, and records it in schema_migrations.
 *
 *   npm run db:migrate           apply pending migrations
 *   npm run db:migrate -- --fresh drop the public schema first (DESTROYS DATA)
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, closePool } from './pool.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.resolve(here, '../../migrations');

async function ensureMigrationsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename   TEXT        PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

async function applyMigration(file) {
  const sql = await readFile(path.join(migrationsDir, file), 'utf8');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
    await client.query('COMMIT');
    console.log(`  applied  ${file}`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw new Error(`Migration ${file} failed: ${err.message}`);
  } finally {
    client.release();
  }
}

async function main() {
  const fresh = process.argv.includes('--fresh');

  if (fresh) {
    await pool.query('DROP SCHEMA public CASCADE');
    await pool.query('CREATE SCHEMA public');
    console.log('Dropped and recreated schema "public".');
  }

  await ensureMigrationsTable();

  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();
  const { rows } = await pool.query('SELECT filename FROM schema_migrations');
  const done = new Set(rows.map((row) => row.filename));

  for (const file of files) {
    if (done.has(file)) {
      console.log(`  skipped  ${file}`);
      continue;
    }
    await applyMigration(file);
  }

  console.log('Migrations up to date.');
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => closePool());
