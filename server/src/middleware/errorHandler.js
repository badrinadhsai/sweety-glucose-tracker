import { ApiError, NotImplementedError } from '../lib/errors.js';

/** Unknown paths answer with the same JSON error shape as everything else. */
export function notFound(req, res) {
  res.status(404).json({ error: { message: `No route for ${req.method} ${req.originalUrl}` } });
}

// eslint-disable-next-line no-unused-vars -- Express identifies error handlers by arity
export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({
      error: { message: err.message, ...(err.details ? { details: err.details } : {}) },
    });
  }

  if (err instanceof NotImplementedError) {
    return res.status(501).json({
      error: {
        message: err.message,
        hint: 'This part of the assessment is still a TODO. See the README TODO list.',
      },
    });
  }

  // PostgreSQL: unique_violation. Backstop only: the services check the rules
  // first and answer with the brief's own wording, so reaching this means a
  // request slipped past those checks (for example two racing inserts).
  if (err.code === '23505') {
    return res.status(409).json({ error: { message: 'That record already exists.' } });
  }

  // PostgreSQL: check_violation (value out of range, unknown slot).
  if (err.code === '23514') {
    return res.status(400).json({ error: { message: 'That reading is not valid.' } });
  }

  console.error('[error]', err);
  return res.status(500).json({ error: { message: 'Something went wrong. Please try again.' } });
}
