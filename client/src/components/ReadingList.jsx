import { SLOT_LABELS } from '../constants.js';
import { formatDate } from '../lib/dates.js';

/** The readings for the selected day, with a friendly empty state. */
export default function ReadingList({ readings, onEdit, onDelete, busyId }) {
  if (!readings.length) {
    return (
      <div className="empty-state">
        <p className="empty-title">Nothing recorded for this day yet</p>
        <p className="muted">
          Add your first reading with the form beside this list. You can record up to four a
          day, one for each time slot.
        </p>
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
