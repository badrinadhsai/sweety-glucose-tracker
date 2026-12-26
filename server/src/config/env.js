import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV || 'development';

function int(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function resolveJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length > 0) return secret;
  if (nodeEnv === 'production') {
    throw new Error('JWT_SECRET is required when NODE_ENV=production. Set it in .env.');
  }
  // Dev/test convenience only, so a fresh clone can boot before .env is filled in.
  console.warn('[config] JWT_SECRET is not set - using an insecure development default.');
  return 'dev-only-insecure-secret-do-not-use-in-production';
}

// DATABASE_URL wins; otherwise node-postgres falls back to the PG* variables.
const db = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.PGHOST || 'localhost',
      port: int(process.env.PGPORT, 5432),
      user: process.env.PGUSER || 'sweety',
      password: process.env.PGPASSWORD || 'sweety',
      database: process.env.PGDATABASE || 'sweety',
    };

export const config = {
  nodeEnv,
  port: int(process.env.PORT, 4000),
  db,
  jwt: {
    secret: resolveJwtSecret(),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
