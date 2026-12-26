import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { MAX_READINGS_PER_DAY } from '../constants.js';
import { formatDate, todayIso } from '../lib/dates.js';
import ErrorBanner from '../components/ErrorBanner.jsx';
import ReadingForm from '../components/ReadingForm.jsx';
import ReadingList from '../components/ReadingList.jsx';

export default function ReadingsPage() {
  const [date, setDate] = useState(todayIso());
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadReadings = useCallback(async (day) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listReadings({ from: day, to: day });
      setReadings(data.readings ?? []);
    } catch (err) {
      setError(err.message);
      setReadings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReadings(date);
    setEditing(null);
  }, [date, loadReadings]);

  async function handleSubmit(payload) {
    // Errors are rethrown so <ReadingForm> can show them next to the fields.
    if (editing) {
      await api.updateReading(editing.id, payload);
    } else {
      await api.createReading(payload);
    }
    setEditing(null);
    await loadReadings(date);
  }

  async function handleDelete(reading) {
    const confirmed = window.confirm(`Delete the ${reading.value} mg/dl reading?`);
    if (!confirmed) return;

    setBusyId(reading.id);
    try {
      await api.deleteReading(reading.id);
      if (editing?.id === reading.id) setEditing(null);
      await loadReadings(date);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const atLimit = readings.length >= MAX_READINGS_PER_DAY;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Readings</h1>
          <p className="muted">{formatDate(date)}</p>
        </div>

        <label className="field field-inline">
          <span>Date</span>
          <input
            type="date"
            value={date}
            max={todayIso()}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
      </div>

      <ErrorBanner message={error} />

      <div className="two-column">
        <section className="panel">
          <div className="panel-header">
            <h2>This day</h2>
            <span className="muted">
              {readings.length} of {MAX_READINGS_PER_DAY} readings
            </span>
          </div>

          {loading ? <p className="muted">Loading...</p> : null}
          {!loading ? (
            <ReadingList
              readings={readings}
              onEdit={setEditing}
              onDelete={handleDelete}
              busyId={busyId}
            />
          ) : null}
        </section>

        <section className="panel">
          {atLimit && !editing ? (
            // A day holds four readings, so the form is replaced by the reason
            // and a pointer to the way out. The API enforces the same rule.
            <div className="empty-state">
              <p className="empty-title">All four readings are in for this day</p>
              <p className="muted">
                Edit or delete one of the readings on the left if you need to change a value.
              </p>
            </div>
          ) : (
            <ReadingForm
              date={date}
              reading={editing}
              onSubmit={handleSubmit}
              onCancel={editing ? () => setEditing(null) : undefined}
            />
          )}
        </section>
      </div>
    </div>
  );
}
