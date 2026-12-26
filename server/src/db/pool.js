import pg from 'pg';
import { config } from '../config/env.js';

const { Pool } = pg;

export const pool = new Pool({
  ...config.db,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

// A pooled client can die while idle (db restart, network). Log it instead of
// letting an unhandled 'error' event take the process down.
pool.on('error', (err) => {
  console.error('[db] idle client error:', err.message);
});

/** Shorthand for pool.query - one statement, parameters always bound. */
export function query(text, params) {
  return pool.query(text, params);
}

export async function closePool() {
  await pool.end();
}
