import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { ApiError } from '../lib/errors.js';
import { MESSAGES } from '../constants.js';

/**
 * Express middleware that guards the private routes.
 *
 * Contract the rest of the scaffold relies on:
 *   - read the token from the `Authorization: Bearer <token>` header
 *   - verify it with jsonwebtoken and config.jwt.secret
 *   - set req.user = { id, email } from the payload
 *   - call next()
 *
 * Everything that is not a valid, unexpired token fails closed with 401: no
 * header, the wrong scheme, an empty token, a tampered token, a token signed
 * with another secret, or a payload without a subject.
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    return next(ApiError.unauthorized(MESSAGES.notLoggedIn));
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    return next(ApiError.unauthorized(MESSAGES.notLoggedIn));
  }

  try {
    const payload = jwt.verify(token, config.jwt.secret);
    const id = Number(payload?.sub);

    if (!payload || typeof payload !== 'object' || !Number.isInteger(id) || id <= 0) {
      return next(ApiError.unauthorized(MESSAGES.notLoggedIn));
    }

    req.user = { id, email: payload.email };
    return next();
  } catch {
    // jwt.verify throws for expired, malformed and wrongly signed tokens. The
    // reason is deliberately not passed on - the client only needs "log in".
    return next(ApiError.unauthorized(MESSAGES.notLoggedIn));
  }
}
