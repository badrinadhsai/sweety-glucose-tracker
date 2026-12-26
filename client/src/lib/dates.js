/**
 * Date helpers. Everything the API takes and returns is a plain
 * 'YYYY-MM-DD' string, so keep dates as strings in the UI too - converting
 * through Date objects is where timezone bugs come from.
 */

/** Today as 'YYYY-MM-DD' in the browser's local timezone. */
export function todayIso(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** '2026-10-15' -> '15 Oct 2026' for display. */
export function formatDate(isoDate) {
  if (!isoDate) return '';
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** '2026-10-01' .. '2026-10-15' -> '1 Oct - 15 Oct 2026' for report headings. */
export function formatRange(from, to) {
  if (!from || !to) return '';
  if (from === to) return formatDate(from);

  const [fromYear, fromMonth, fromDay] = from.split('-').map(Number);
  const [toYear, toMonth, toDay] = to.split('-').map(Number);

  const start = new Date(Date.UTC(fromYear, fromMonth - 1, fromDay));
  const end = new Date(Date.UTC(toYear, toMonth - 1, toDay));

  const startLabel = start.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
  const endLabel = end.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

  return `${startLabel} - ${endLabel}`;
}
