import { ApiError } from '../lib/errors.js';
import { MESSAGES } from '../constants.js';

/**
 * Express middleware that guards the private routes.
 *
 * Contract the rest of the scaffold already relies on:
 *   - read the token from the `Authorization: Bearer <token>` header
 *   - verify it with jsonwebtoken and config.jwt.secret
 *   - set req.user = { id, email } from the payload
 *   - call next()
 *
 * Anything missing, malformed, expired or signed with the wrong secret must
 * answer 401 with the standard error shape, never 500.
 *
 * TODO(candidate): implement it. This is assessed - it is what makes "the user
 * only sees their own readings" true, so it has to fail closed.
 *
 * Expected behaviour:
 *   no header          -> 401 "Please log in to continue."
 *   "Bearer garbage"   -> 401
 *   expired token      -> 401
 *   valid token        -> next(), with req.user.id set
 *
 * Checked by: calling GET /api/readings with no token, with a tampered token,
 * and with a token signed using a different secret. All three must be 401.
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';

  // Scaffold stub: the header is parsed so you can see where the token lives,
  // but nothing is verified yet.
  if (!header.startsWith('Bearer ')) {
    return next(ApiError.unauthorized(MESSAGES.notLoggedIn));
  }

  // TODO(candidate): verify the token and attach the user.
  //   const payload = jwt.verify(header.slice('Bearer '.length), config.jwt.secret);
  //   req.user = { id: payload.sub, email: payload.email };
  //   return next();
  return next(ApiError.unauthorized(MESSAGES.notLoggedIn));
}
