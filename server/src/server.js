import { app } from './app.js';
import { config } from './config/env.js';
import { pool } from './db/pool.js';

const server = app.listen(config.port, () => {
  console.log(`Sweety API listening on http://localhost:${config.port}`);
});

// Fail loudly and early if the database is unreachable, instead of on the first
// request.
pool
  .query('SELECT 1')
  .then(() => console.log('Database connection OK'))
  .catch((err) => {
    console.error(`Database connection FAILED: ${err.message}`);
    console.error('Check DATABASE_URL / PG* in .env and that PostgreSQL is running.');
  });

function shutdown(signal) {
  console.log(`\n${signal} received, shutting down.`);
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
