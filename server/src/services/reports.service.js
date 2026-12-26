import { NotImplementedError } from '../lib/errors.js';

/**
 * One report: daily, month-to-date or the previous month.
 *
 * The hard parts are already written for you in db/reportQueries.js:
 *   resolveDateRange(type, selectedDate) -> { from, to }
 *   fetchReadingSummary(db, userId, { from, to })
 *       -> { readingCount, lowest, highest, average }
 *   fetchReadingsInRange(db, userId, { from, to })
 *
 * TODO(candidate): implement buildReport. This is assessed.
 *
 * Expected response shape (the React Reports page reads these fields):
 *   {
 *     type: 'daily' | 'month_to_date' | 'previous_month',
 *     from: 'YYYY-MM-DD',
 *     to:   'YYYY-MM-DD',
 *     readingCount: 0,
 *     lowest: null | number,
 *     highest: null | number,
 *     average: null | number,      // 1 decimal
 *     readings: []                 // daily only, each { id, date, slot, value }
 *   }
 *
 * Things to decide and write down in the README:
 *   - what the API returns when there are no readings (the numbers are null and
 *     readingCount is 0 - the UI shows the friendly empty state from that)
 *   - whether a daily report for a future date is an error or an empty report
 *   - how the average is rounded (the SQL already rounds to 1 decimal)
 *
 * Checked by: a day with no readings (empty, not a crash), a day with four
 * readings (highest/lowest/average correct), a month-to-date range that stops
 * at the selected date, and a monthly report that covers the whole previous
 * month and nothing from the current one.
 */
export async function buildReport({ userId, type, selectedDate }) {
  throw new NotImplementedError(`buildReport(${type})`);
}
