import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { todayIso } from '../lib/dates.js';
import ReportCard from '../components/ReportCard.jsx';

/**
 * Three reports for one selected date:
 *   Daily          the selected date
 *   Month to date  1st of that month .. selected date
 *   Monthly        the whole previous month
 *
 * The server decides the ranges (server/src/db/reportQueries.js); this page
 * only asks for them.
 */
export default function ReportsPage() {
  const [date, setDate] = useState(todayIso());
  const [state, setState] = useState({
    daily: { report: null, loading: true, error: null },
    monthToDate: { report: null, loading: true, error: null },
    monthly: { report: null, loading: true, error: null },
  });

  useEffect(() => {
    let cancelled = false;

    setState((prev) => ({
      daily: { ...prev.daily, loading: true, error: null },
      monthToDate: { ...prev.monthToDate, loading: true, error: null },
      monthly: { ...prev.monthly, loading: true, error: null },
    }));

    const loaders = [
      ['daily', api.dailyReport(date)],
      ['monthToDate', api.monthToDateReport(date)],
      ['monthly', api.monthlyReport(date)],
    ];

    for (const [key, promise] of loaders) {
      promise
        .then((data) => {
          if (cancelled) return;
          setState((prev) => ({
            ...prev,
            [key]: { report: data.report, loading: false, error: null },
          }));
        })
        .catch((err) => {
          if (cancelled) return;
          setState((prev) => ({
            ...prev,
            [key]: { report: null, loading: false, error: err.message },
          }));
        });
    }

    return () => {
      cancelled = true;
    };
  }, [date]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p className="muted">Highest, lowest, average and how many readings.</p>
        </div>

        <label className="field field-inline">
          <span>Selected date</span>
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
      </div>

      <div className="report-grid">
        <ReportCard title="Daily" {...state.daily} />
        <ReportCard title="Month to date" {...state.monthToDate} />
        <ReportCard title="Previous month" {...state.monthly} />
      </div>
    </div>
  );
}
