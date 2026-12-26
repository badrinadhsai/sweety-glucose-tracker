import { SLOT_LABELS } from '../constants.js';
import { formatDate } from '../lib/dates.js';

/**
 * The readings for the selected day.
 *
 * TODO(candidate): the brief asks for a friendly empty state - write the
 * message and markup for "no readings on this day yet" below.
 */
export default function ReadingList({ readings, onEdit, onDelete, busyId }) {
  if (!readings.length) {
    return (
      <div className="empty-state">
        {/* TODO(candidate): friendly empty state for a day with no readings. */}
        <p className="muted">No readings for this day yet.</p>
      </div>
    );
  }

  return (
    <ul className="reading-list">
      {readings.map((reading) => (
        <li key={reading.id} className="reading-item">
          <div className="reading-main">
            <span className="reading-slot">{SLOT_LABELS[reading.slot] ?? reading.slot}</span>
            <span className="reading-value">{reading.value} mg/dl</span>
            <span className="reading-date">{formatDate(reading.date)}</span>
          </div>
          <div className="reading-actions">
            <button type="button" className="link-button" onClick={() => onEdit(reading)}>
              Edit
            </button>
            <button
              type="button"
              className="link-button danger"
              disabled={busyId === reading.id}
              onClick={() => onDelete(reading)}
            >
              {busyId === reading.id ? 'Deleting...' : 'Delete'}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
