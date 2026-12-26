import { ApiError } from '../lib/errors.js';
import { REPORT_TYPES } from '../constants.js';
import { pool } from '../db/pool.js';
import {
  fetchReadingSummary,
  fetchReadingsInRange,
  parseIsoDate,
  resolveDateRange,
} from '../db/reportQueries.js';

/**
 * One report: daily, month-to-date or the previous month.
 *
 * Decisions written down here and in the README:
 *   - With no readings, readingCount is 0 and lowest/highest/average are null.
 *     The API answers 200, not 404: "no readings" is a normal state the UI
 *     renders as a friendly empty state.
 *   - A daily report for a future date is an empty report, not an error. The
 *     date is a real date, there is simply nothing in it yet. Only the write
 *     endpoints reject future dates.
 *   - The average is rounded to one decimal by the SQL
 *     (ROUND(AVG(value_mgdl)::numeric, 1)) so every client sees the same number.
 *   - Only the daily report carries the reading list; the two range reports
 *     carry just the summary.
 */
export async function buildReport({ userId, type, selectedDate }) {
  if (!REPORT_TYPES.includes(type)) {
    throw ApiError.badRequest(`Unknown report type: ${type}`);
  }

  parseIsoDate(selectedDate, 'date');
  const { from, to } = resolveDateRange(type, selectedDate);

  const summary = await fetchReadingSummary(pool, userId, { from, to });

  const report = {
    type,
    from,
    to,
    readingCount: summary?.readingCount ?? 0,
    lowest: summary?.lowest ?? null,
    highest: summary?.highest ?? null,
    average: summary?.average ?? null,
    readings: [],
  };

  if (type === 'daily') {
    report.readings = await fetchReadingsInRange(pool, userId, { from, to });
  }

  return report;
}
