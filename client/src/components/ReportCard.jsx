import { SLOT_LABELS } from '../constants.js';
import { formatRange } from '../lib/dates.js';

/**
 * One report: highest, lowest, average (1 decimal) and count.
 *
 * TODO(candidate): the empty state is a required feature ("If there are no
 * readings, show a friendly empty state"), not a nicety. Decide what it says
 * and render it in the readingCount === 0 branch.
 *
 * TODO(bonus): a line chart of the month (Recharts or similar) fits under the
 * numbers - that is one of the optional tasks.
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
            {/* TODO(candidate): friendly empty state for a report with no readings. */}
            <p className="muted">No readings in this period.</p>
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
