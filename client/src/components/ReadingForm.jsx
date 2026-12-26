import { useEffect, useState } from 'react';
import ErrorBanner from './ErrorBanner.jsx';
import { SLOTS } from '../constants.js';

/**
 * Add or edit one reading.
 *
 * Props:
 *   date        the day being edited ('YYYY-MM-DD')
 *   reading     the reading to edit, or null when adding
 *   onSubmit    async (payload) => void; the page calls the API and rethrows
 *               the error, which this form shows
 *   onCancel    () => void
 */
export default function ReadingForm({ date, reading, onSubmit, onCancel }) {
  const [slot, setSlot] = useState(reading?.slot ?? SLOTS[0].key);
  const [value, setValue] = useState(reading ? String(reading.value) : '');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  // Switching from add to edit (or cancelling) resets the fields.
  useEffect(() => {
    setSlot(reading?.slot ?? SLOTS[0].key);
    setValue(reading ? String(reading.value) : '');
    setError(null);
  }, [reading, date]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);

    // TODO(candidate): validate before sending. The API is the source of truth
    // for the messages (server/src/constants.js MESSAGES), but a quick check
    // here saves a round trip for the obvious cases:
    //   - value empty            -> "Please enter a glucose value."
    //   - not a whole 40..600    -> "Value must be between 40 and 600 mg/dl."
    // Keep the wording identical to the server so the user sees one message,
    // not two different ones for the same mistake.

    setSaving(true);
    try {
      await onSubmit({ date, slot, value: Number(value) });
      setValue('');
    } catch (err) {
      // The server's message is already user-facing ("You already have an
      // After lunch reading for this date."), so show it as-is.
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="reading-form" onSubmit={handleSubmit}>
      <h2>{reading ? 'Edit reading' : 'Add a reading'}</h2>

      <div className="field-row">
        <label className="field">
          <span>Time slot</span>
          <select value={slot} onChange={(event) => setSlot(event.target.value)}>
            {SLOTS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Glucose (mg/dl)</span>
          <input
            type="number"
            inputMode="numeric"
            min={40}
            max={600}
            step={1}
            placeholder="e.g. 118"
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
      </div>

      <ErrorBanner message={error} />

      <div className="form-actions">
        <button type="submit" className="primary" disabled={saving}>
          {saving ? 'Saving...' : reading ? 'Save changes' : 'Add reading'}
        </button>
        {onCancel ? (
          <button type="button" className="secondary" onClick={onCancel}>
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}
