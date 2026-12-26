import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db/pool.js';
import { config } from '../config/env.js';
import { ApiError } from '../lib/errors.js';
import { MESSAGES } from '../constants.js';

const SALT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** JWT payload: sub = user id, email = for convenience in the client. */
function signToken(user) {
  return jwt.sign({ sub: String(user.id), email: user.email }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
}

/** Never let password_hash leave this file. */
function toPublicUser(row) {
  return { id: Number(row.id), name: row.name, email: row.email };
}

function normaliseSignup(input) {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  if (!name) throw ApiError.badRequest(MESSAGES.nameRequired, { field: 'name' });
  if (!EMAIL_PATTERN.test(email)) throw ApiError.badRequest(MESSAGES.emailInvalid, { field: 'email' });
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw ApiError.badRequest(MESSAGES.passwordTooShort, { field: 'password' });
  }

  return { name, email, password };
}

/**
 * Register a user.
 *
 * Emails are stored lowercased, and the unique index on lower(email) is the
 * backstop: if two requests race past the check, the second one gets a 23505
 * from Postgres and still answers 409 rather than a 500.
 */
export async function signup(input) {
  const { name, email, password } = normaliseSignup(input ?? {});
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash)
            VALUES ($1, $2, $3)
         RETURNING id, name, email`,
      [name, email, passwordHash],
    );

    const user = toPublicUser(rows[0]);
    return { token: signToken(user), user };
  } catch (err) {
    if (err.code === '23505') throw ApiError.conflict(MESSAGES.emailTaken);
    throw err;
  }
}

/**
 * Log in. Wrong password and unknown email answer the same 401 with the same
 * message, so the API does not reveal which emails have accounts.
 */
export async function login(input) {
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input?.password === 'string' ? input.password : '';

  if (!email || !password) throw ApiError.unauthorized(MESSAGES.credentialsInvalid);

  const { rows } = await query(
    'SELECT id, name, email, password_hash FROM users WHERE lower(email) = $1',
    [email],
  );

  const row = rows[0];
  const passwordMatches = row ? await bcrypt.compare(password, row.password_hash) : false;
  if (!passwordMatches) throw ApiError.unauthorized(MESSAGES.credentialsInvalid);

  const user = toPublicUser(row);
  return { token: signToken(user), user };
}
