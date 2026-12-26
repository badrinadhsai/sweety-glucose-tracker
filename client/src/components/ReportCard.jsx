import { SLOT_LABELS } from '../constants.js';
import { formatRange } from '../lib/dates.js';

/**
 * One report: highest, lowest, average (1 decimal) and count, with a friendly
 * empty state for a period that has no readings yet.
 */
export default function ReportCard({ title, report, loading, error }) {
  return (
    <section className="report-card">
      <header className="report-card-header">
        <h2>{title}</h2>
        {report ? <p className="muted">{formatRange(report.from, report.to)}</p> : null}
      </header>

      {loading ? <p className="muted">Loading...</p> : null}
      {error ? (
        <p className="error-banner" role="alert">
          {error}
        </p>
      ) : null}

      {report && !loading && !error ? (
        report.readingCount === 0 ? (
          <div className="empty-state">
            <p className="empty-title">No readings in this period</p>
            <p className="muted">
              Nothing was recorded between {formatRange(report.from, report.to)}, so there is
              no average to show yet.
            </p>
          </div>
        ) : (
          <dl className="report-stats">
            <div>
              <dt>Highest</dt>
              <dd>{report.highest} mg/dl</dd>
            </div>
            <div>
              <dt>Lowest</dt>
              <dd>{report.lowest} mg/dl</dd>
            </div>
            <div>
              <dt>Average</dt>
              <dd>{Number(report.average).toFixed(1)} mg/dl</dd>
            </div>
            <div>
              <dt>Readings</dt>
              <dd>{report.readingCount}</dd>
            </div>
          </dl>
        )
      ) : null}

      {report?.readings?.length ? (
        <ul className="report-reading-list">
          {report.readings.map((reading) => (
            <li key={reading.id}>
              <span className="reading-slot">{SLOT_LABELS[reading.slot] ?? reading.slot}</span>
              <span>{reading.value} mg/dl</span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
