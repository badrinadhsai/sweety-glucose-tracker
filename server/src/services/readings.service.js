import { pool, query } from '../db/pool.js';
import { ApiError } from '../lib/errors.js';
import {
  MESSAGES,
  MIN_VALUE,
  MAX_VALUE,
  MAX_READINGS_PER_DAY,
  SLOT_KEYS,
  SLOT_LABELS,
} from '../constants.js';
import {
  fetchReadingsInRange,
  parseIsoDate,
  toIsoDate,
  todayIso,
} from '../db/reportQueries.js';

/**
 * Readings CRUD. Every function takes the logged-in user's id and scopes its
 * SQL by user_id - a user can only ever touch their own rows.
 *
 * Validation order (the first failure wins, so this order decides which message
 * a request that breaks two rules gets):
 *
 *   1. value present          "Please enter a glucose value."
 *   2. whole number 40..600   "Value must be between 40 and 600 mg/dl."
 *   3. slot is one of four    slot required / slot invalid
 *   4. date is a real date    "Please pick a valid date."
 *   5. date is not future     "Date cannot be in the future."
 *   6. under four that day    "You can add only 4 readings per day."
 *   7. slot free that day     "You already have an After lunch reading for this date."
 *
 * Value first because it is the field the user is most likely to have left
 * empty, then the cheap format checks, then the two that need a database read.
 * The daily limit is checked before the slot clash on purpose: there are only
 * four slots, so a fifth reading on a full day always repeats a slot, and "You
 * can add only 4 readings per day." is the message that explains the real
 * problem. The slot message appears when the day still has room.
 */

const READING_COLUMNS = `
  id,
  reading_date::text AS date,
  slot,
  value_mgdl         AS value,
  created_at         AS "createdAt",
  updated_at         AS "updatedAt"
`;

function validateValue(rawValue) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    throw ApiError.badRequest(MESSAGES.valueRequired, { field: 'value' });
  }

  const value = typeof rawValue === 'number' ? rawValue : Number(String(rawValue).trim());

  // 140.5 fails here: the brief asks for a whole number of mg/dl.
  if (!Number.isFinite(value) || !Number.isInteger(value) || value < MIN_VALUE || value > MAX_VALUE) {
    throw ApiError.badRequest(MESSAGES.valueRange, { field: 'value' });
  }

  return value;
}

function validateSlot(rawSlot) {
  if (rawSlot === undefined || rawSlot === null || rawSlot === '') {
    throw ApiError.badRequest(MESSAGES.slotRequired, { field: 'slot' });
  }
  if (!SLOT_KEYS.includes(rawSlot)) {
    throw ApiError.badRequest(MESSAGES.slotInvalid, { field: 'slot' });
  }
  return rawSlot;
}

function validateDate(rawDate) {
  const date = typeof rawDate === 'string' ? rawDate.trim() : rawDate;
  // parseIsoDate rejects malformed strings and impossible dates (2026-02-31).
  parseIsoDate(date, 'date');

  if (date > todayIso()) {
    throw ApiError.badRequest(MESSAGES.dateInFuture, { field: 'date' });
  }

  return date;
}

/** The slots already taken on one day, and how many readings that day has. */
async function loadDay(userId, date, excludeReadingId = null) {
  const { rows } = await query(
    `SELECT slot, id
       FROM readings
      WHERE user_id = $1
        AND reading_date = $2::date
        AND ($3::bigint IS NULL OR id <> $3::bigint)`,
    [userId, date, excludeReadingId],
  );

  return { takenSlots: new Set(rows.map((row) => row.slot)), count: rows.length };
}

function assertSlotFree(takenSlots, slot) {
  if (takenSlots.has(slot)) {
    throw ApiError.conflict(MESSAGES.slotAlreadyUsed(SLOT_LABELS[slot]));
  }
}

function assertUnderDailyLimit(count) {
  if (count >= MAX_READINGS_PER_DAY) {
    throw ApiError.conflict(MESSAGES.dailyLimit);
  }
}

/**
 * The user's readings between from and to inclusive, newest day first, slots in
 * their natural order. Both bounds are optional: with neither, the default
 * window is the current month up to today, which is what the readings screen
 * wants when it opens.
 */
export async function listReadings({ userId, from, to }) {
  const today = todayIso();
  const [year, month] = today.split('-').map(Number);

  const rangeFrom = from ? validateRangeBound(from, 'from') : toIsoDate(year, month, 1);
  const rangeTo = to ? validateRangeBound(to, 'to') : today;

  return fetchReadingsInRange(pool, userId, { from: rangeFrom, to: rangeTo });
}

function validateRangeBound(value, field) {
  const date = typeof value === 'string' ? value.trim() : value;
  parseIsoDate(date, field);
  return date;
}

/** One reading by id, scoped to the user. Someone else's id looks missing. */
export async function getReading({ userId, readingId }) {
  if (!Number.isInteger(readingId) || readingId <= 0) {
    throw ApiError.notFound(MESSAGES.readingNotFound);
  }

  const { rows } = await query(
    `SELECT ${READING_COLUMNS} FROM readings WHERE id = $1 AND user_id = $2`,
    [readingId, userId],
  );

  if (!rows[0]) throw ApiError.notFound(MESSAGES.readingNotFound);
  return rows[0];
}

export async function createReading({ userId, input }) {
  const value = validateValue(input?.value);
  const slot = validateSlot(input?.slot);
  const date = validateDate(input?.date);

  const { takenSlots, count } = await loadDay(userId, date);
  assertUnderDailyLimit(count);
  assertSlotFree(takenSlots, slot);

  try {
    const { rows } = await query(
      `INSERT INTO readings (user_id, reading_date, slot, value_mgdl)
            VALUES ($1, $2::date, $3, $4)
         RETURNING ${READING_COLUMNS}`,
      [userId, date, slot, value],
    );
    return rows[0];
  } catch (err) {
    // Lost a race with another request for the same slot or the same 5th
    // reading: translate the database constraint into the friendly message.
    if (err.code === '23505') throw ApiError.conflict(MESSAGES.slotAlreadyUsed(SLOT_LABELS[slot]));
    throw err;
  }
}

export async function updateReading({ userId, readingId, input }) {
  const existing = await getReading({ userId, readingId });

  const value = validateValue(input?.value);
  const slot = validateSlot(input?.slot);
  const date = validateDate(input?.date);

  // The row being edited must not clash with itself.
  const { takenSlots, count } = await loadDay(userId, date, existing.id);
  assertUnderDailyLimit(count);
  assertSlotFree(takenSlots, slot);

  try {
    const { rows } = await query(
      `UPDATE readings
          SET reading_date = $3::date,
              slot         = $4,
              value_mgdl   = $5,
              updated_at   = now()
        WHERE id = $1 AND user_id = $2
        RETURNING ${READING_COLUMNS}`,
      [readingId, userId, date, slot, value],
    );

    if (!rows[0]) throw ApiError.notFound(MESSAGES.readingNotFound);
    return rows[0];
  } catch (err) {
    if (err.code === '23505') throw ApiError.conflict(MESSAGES.slotAlreadyUsed(SLOT_LABELS[slot]));
    throw err;
  }
}

export async function deleteReading({ userId, readingId }) {
  if (!Number.isInteger(readingId) || readingId <= 0) {
    throw ApiError.notFound(MESSAGES.readingNotFound);
  }

  const { rows } = await query(
    'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
    [readingId, userId],
  );

  if (!rows[0]) throw ApiError.notFound(MESSAGES.readingNotFound);
}
