/**
 * Report plumbing: the date range each report covers, and the aggregate query.
 *
 * This file is deliberately complete - it is the part of the reports feature
 * that is just SQL and calendar arithmetic. The route still has to decide how
 * to present the numbers (see services/reports.service.js, which is a TODO).
 *
 * All dates are plain 'YYYY-MM-DD' strings and are compared as SQL DATEs, so
 * nothing here depends on the server's timezone. Do not hand a JS Date to
 * these functions; format it first.
 */
import { ApiError } from '../lib/errors.js';
import { MESSAGES, SLOT_KEYS } from '../constants.js';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function daysInMonth(year, month) {
  // Day 0 of the next month is the last day of this month.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function pad(n, width = 2) {
  return String(n).padStart(width, '0');
}

export function toIsoDate(year, month, day) {
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

/**
 * Validates a 'YYYY-MM-DD' string and returns [year, month, day] as numbers.
 * Rejects both malformed strings and impossible dates like 2026-02-31.
 */
export function parseIsoDate(value, field = 'date') {
  if (typeof value !== 'string') {
    throw ApiError.badRequest(MESSAGES.invalidDate, { field });
  }
  const match = ISO_DATE.exec(value.trim());
  if (!match) {
    throw ApiError.badRequest(MESSAGES.invalidDate, { field });
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw ApiError.badRequest(MESSAGES.invalidDate, { field });
  }
  return [year, month, day];
}

/**
 * The date range for one report type, relative to the date the user selected.
 *
 *   daily          the selected date                -> 15 Oct .. 15 Oct
 *   month_to_date  1st of that month .. selected    -> 1 Oct .. 15 Oct
 *   previous_month the whole month before selected  -> 1 Sep .. 30 Sep
 *
 * Returns { from, to } as inclusive 'YYYY-MM-DD' strings.
 */
export function resolveDateRange(type, selectedDate) {
  const [year, month] = parseIsoDate(selectedDate);

  switch (type) {
    case 'daily':
      return { from: selectedDate, to: selectedDate };

    case 'month_to_date':
      return { from: toIsoDate(year, month, 1), to: selectedDate };

    case 'previous_month': {
      const prevYear = month === 1 ? year - 1 : year;
      const prevMonth = month === 1 ? 12 : month - 1;
      return {
        from: toIsoDate(prevYear, prevMonth, 1),
        to: toIsoDate(prevYear, prevMonth, daysInMonth(prevYear, prevMonth)),
      };
    }

    default:
      throw ApiError.badRequest(`Unknown report type: ${type}`);
  }
}

/** Highest, lowest, average (1 decimal) and count for one user in one range. */
export async function fetchReadingSummary(db, userId, { from, to }) {
  const { rows } = await db.query(
    `SELECT COUNT(*)::int                              AS "readingCount",
            MIN(value_mgdl)::int                       AS "lowest",
            MAX(value_mgdl)::int                       AS "highest",
            ROUND(AVG(value_mgdl)::numeric, 1)::float8 AS "average"
       FROM readings
      WHERE user_id = $1
        AND reading_date >= $2::date
        AND reading_date <= $3::date`,
    [userId, from, to],
  );

  // COUNT never returns NULL, so this row always exists. With no readings the
  // three aggregates come back NULL - the caller decides what to show.
  return rows[0];
}

/** Every reading in the range, newest day first, slots in their natural order. */
export async function fetchReadingsInRange(db, userId, { from, to }) {
  const slotOrder = SLOT_KEYS.map((key, index) => `WHEN '${key}' THEN ${index + 1}`).join(' ');

  const { rows } = await db.query(
    `SELECT id,
            reading_date::text AS date,
            slot,
            value_mgdl         AS value,
            created_at         AS "createdAt",
            updated_at         AS "updatedAt"
       FROM readings
      WHERE user_id = $1
        AND reading_date >= $2::date
        AND reading_date <= $3::date
      ORDER BY reading_date DESC,
               CASE slot ${slotOrder} ELSE ${SLOT_KEYS.length + 1} END`,
    [userId, from, to],
  );

  return rows;
}

/** Today as 'YYYY-MM-DD' in the server's local timezone. */
export function todayIso(now = new Date()) {
  return toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}
