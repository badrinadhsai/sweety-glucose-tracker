/**
 * Kept in sync by hand with server/src/constants.js.
 * If you change the slots, change them in both places.
 */
export const SLOTS = [
  { key: 'morning', label: 'Morning (fasting)' },
  { key: 'after_breakfast', label: 'After breakfast' },
  { key: 'after_lunch', label: 'After lunch' },
  { key: 'after_dinner', label: 'After dinner' },
];

export const SLOT_LABELS = Object.fromEntries(SLOTS.map((slot) => [slot.key, slot.label]));

export const MAX_READINGS_PER_DAY = 4;
export const MIN_VALUE = 40;
export const MAX_VALUE = 600;
