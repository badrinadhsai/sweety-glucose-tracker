/**
 * An error that is safe to show to the client, with the HTTP status to send.
 * Anything that is not an ApiError is treated as an unexpected 500.
 */
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }

  static badRequest(message, details) {
    return new ApiError(400, message, details);
  }

  static unauthorized(message = 'Please log in to continue.') {
    return new ApiError(401, message);
  }

  static notFound(message = 'Not found.') {
    return new ApiError(404, message);
  }

  static conflict(message) {
    return new ApiError(409, message);
  }
}

/**
 * Thrown by the scaffold stubs where the candidate has to write the real logic.
 * The API answers 501 so an unfinished route is obvious in the UI and in tests
 * instead of silently doing nothing.
 */
export class NotImplementedError extends Error {
  constructor(what) {
    super(`Not implemented yet: ${what}`);
    this.name = 'NotImplementedError';
    this.what = what;
  }
}
