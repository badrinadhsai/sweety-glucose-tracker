import { NotImplementedError } from '../lib/errors.js';

/**
 * Readings CRUD. Every function takes the logged-in user's id and must scope
 * its SQL by user_id - a user can only ever touch their own rows.
 *
 * Row shape returned to the API:
 *   { id, date: 'YYYY-MM-DD', slot, value, createdAt, updatedAt }
 *
 * TODO(candidate): implement all five. This is assessed.
 */

export async function listReadings({ userId, from, to }) {
  // Expected: return the user's readings between from and to (inclusive),
  // newest date first, slots in the order Morning, After breakfast, After
  // lunch, After dinner.
  //
  // db/reportQueries.js already has fetchReadingsInRange() that does exactly
  // this - reuse it instead of writing the SQL again.
  //
  // from/to are optional. If they are missing, decide what the default window
  // is (e.g. the current month) and write that down in the README.
  throw new NotImplementedError('listReadings');
}

export async function getReading({ userId, readingId }) {
  // Expected: one reading by id, scoped to userId. Another user's id must look
  // exactly like a missing id: 404 MESSAGES.readingNotFound, never 403.
  throw new NotImplementedError('getReading');
}

export async function createReading({ userId, input }) {
  // Expected: validate, then insert. The five rules from the brief, in an
  // order you choose - but the order decides which message a request that
  // breaks two rules gets, so pick deliberately and note it in the README:
  //
  //   value required      -> MESSAGES.valueRequired
  //   whole 40..600       -> MESSAGES.valueRange  (40 and 600 are allowed)
  //   slot is one of four -> MESSAGES.slotInvalid
  //   date is real        -> MESSAGES.invalidDate
  //   date not in future  -> MESSAGES.dateInFuture
  //   slot free that day  -> MESSAGES.slotAlreadyUsed(label)
  //   under 4 that day    -> MESSAGES.dailyLimit
  //
  // "Future" means later than today in the server's local timezone; today
  // itself is allowed. Compare 'YYYY-MM-DD' strings - do not use a Date's
  // time-of-day.
  //
  // The unique index on (user_id, reading_date, slot) and the CHECK constraints
  // are a backstop only. Check first, so the user gets the friendly message.
  //
  // Checked by: each rule individually, the boundary values 39/40/600/601,
  // 140.5 (not a whole number), tomorrow, and a second After lunch for a day
  // that already has one.
  throw new NotImplementedError('createReading');
}

export async function updateReading({ userId, readingId, input }) {
  // Expected: same validation as create, except the row being edited must not
  // count as a clash with itself when the slot and date are unchanged.
  // Set updated_at = now(). 404 if the row is not this user's.
  throw new NotImplementedError('updateReading');
}

export async function deleteReading({ userId, readingId }) {
  // Expected: delete scoped to userId. 404 if nothing was deleted.
  throw new NotImplementedError('deleteReading');
}
