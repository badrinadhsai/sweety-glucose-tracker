/**
 * Values shared by the API, the seed script and the tests.
 * The four slots and the error wording come straight from the brief - keep
 * them identical so the UI messages match what Kenpath asked for.
 */

export const SLOTS = [
  { key: 'morning', label: 'Morning (fasting)' },
  { key: 'after_breakfast', label: 'After breakfast' },
  { key: 'after_lunch', label: 'After lunch' },
  { key: 'after_dinner', label: 'After dinner' },
];

export const SLOT_KEYS = SLOTS.map((slot) => slot.key);

export const SLOT_LABELS = Object.fromEntries(SLOTS.map((slot) => [slot.key, slot.label]));

export const MAX_READINGS_PER_DAY = 4;
export const MIN_VALUE = 40;
export const MAX_VALUE = 600;

/** "an After lunch" / "a Morning (fasting)" - matches the brief's example wording. */
function articleFor(label) {
  return /^[aeiou]/i.test(label) ? 'an' : 'a';
}

export const MESSAGES = {
  // The five rules the brief lists, verbatim.
  valueRequired: 'Please enter a glucose value.',
  valueRange: `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`,
  slotAlreadyUsed: (slotLabel) =>
    `You already have ${articleFor(slotLabel)} ${slotLabel} reading for this date.`,
  dailyLimit: `You can add only ${MAX_READINGS_PER_DAY} readings per day.`,
  dateInFuture: 'Date cannot be in the future.',

  // The brief does not dictate wording for these. Change them if you prefer.
  invalidDate: 'Please pick a valid date.',
  slotRequired: 'Please pick a time slot.',
  slotInvalid: 'That is not one of the four time slots.',
  emailInvalid: 'Please enter a valid email address.',
  nameRequired: 'Please enter your name.',
  passwordTooShort: 'Password must be at least 8 characters.',
  emailTaken: 'An account with this email already exists.',
  credentialsInvalid: 'Email or password is incorrect.',
  readingNotFound: 'Reading not found.',
  notLoggedIn: 'Please log in to continue.',
};

export const REPORT_TYPES = ['daily', 'month_to_date', 'previous_month'];
