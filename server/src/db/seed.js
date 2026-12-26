/**
 * Seed script: one demo user plus fake readings, so the app and both reports
 * have something to show on a fresh database.
 *
 *   npm run db:seed
 *
 * Everything here is made up. No real patient data, ever.
 * Re-running is safe: it deletes this user's readings and reinserts them.
 */
import bcrypt from 'bcryptjs';
import { pool, closePool } from './pool.js';
import { SLOTS } from '../constants.js';
import { daysInMonth, toIsoDate, todayIso } from './reportQueries.js';

export const DEMO_USER = {
  name: 'Demo Patient',
  email: 'demo@sweety.test',
  password: 'Demo@1234',
};

// Small deterministic PRNG so the same seed data comes out on every machine.
let rngState = 987654321;
function random() {
  rngState = (rngState * 1103515245 + 12345) % 2147483648;
  return rngState / 2147483648;
}
function pick(min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** A plausible fasting/after-meal glucose value, with the odd high reading. */
function glucoseValue(slotKey) {
  const base = slotKey === 'morning' ? 95 : 125;
  const value = base + pick(0, 45);
  return value > 165 ? value + pick(20, 60) : value;
}

function addDays(isoDate, delta) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + delta);
  return toIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/** Every day from `from` to `to` inclusive, as ISO strings. */
function dateRange(from, to) {
  const days = [];
  let cursor = from;
  while (cursor <= to) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);

  const { rows: userRows } = await pool.query(
    `INSERT INTO users (name, email, password_hash)
          VALUES ($1, lower($2), $3)
     ON CONFLICT ((lower(email))) DO UPDATE
            SET name = EXCLUDED.name,
                password_hash = EXCLUDED.password_hash
       RETURNING id`,
    [DEMO_USER.name, DEMO_USER.email, passwordHash],
  );
  const userId = userRows[0].id;

  await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);

  const today = todayIso();
  const [todayYear, todayMonth] = today.split('-').map(Number);

  // Previous calendar month: every day, all four slots, except one day with
  // only two readings so the "partial day" case is visible.
  const prevYear = todayMonth === 1 ? todayYear - 1 : todayYear;
  const prevMonth = todayMonth === 1 ? 12 : todayMonth - 1;
  const prevFrom = toIsoDate(prevYear, prevMonth, 1);
  const prevTo = toIsoDate(prevYear, prevMonth, daysInMonth(prevYear, prevMonth));

  // Current month up to today.
  const currentFrom = toIsoDate(todayYear, todayMonth, 1);

  const plan = [];

  const prevDays = dateRange(prevFrom, prevTo);
  prevDays.forEach((date, index) => {
    // One deliberately thin day mid-month, and one empty day.
    if (index === 9) {
      plan.push({ date, slot: 'morning', value: glucoseValue('morning') });
      plan.push({ date, slot: 'after_dinner', value: glucoseValue('after_dinner') });
      return;
    }
    if (index === 17) return;
    for (const slot of SLOTS) {
      plan.push({ date, slot: slot.key, value: glucoseValue(slot.key) });
    }
  });

  const currentDays = dateRange(currentFrom, today);
  currentDays.forEach((date, index) => {
    if (index === currentDays.length - 1) {
      // Today: leave two slots free so the add-reading form has room to work.
      plan.push({ date, slot: 'morning', value: glucoseValue('morning') });
      plan.push({ date, slot: 'after_breakfast', value: glucoseValue('after_breakfast') });
      return;
    }
    const slotsToFill = index % 3 === 0 ? SLOTS.slice(0, 2) : SLOTS;
    for (const slot of slotsToFill) {
      plan.push({ date, slot: slot.key, value: glucoseValue(slot.key) });
    }
  });

  // Chunk the insert so we stay well under PostgreSQL's parameter limit.
  // Placeholders are numbered per chunk, not globally.
  const CHUNK = 200;
  for (let start = 0; start < plan.length; start += CHUNK) {
    const chunk = plan.slice(start, start + CHUNK);
    const params = [];
    const tuples = chunk.map((entry, index) => {
      const base = index * 4;
      params.push(userId, entry.date, entry.slot, entry.value);
      return `($${base + 1}, $${base + 2}::date, $${base + 3}, $${base + 4})`;
    });

    await pool.query(
      `INSERT INTO readings (user_id, reading_date, slot, value_mgdl)
            VALUES ${tuples.join(', ')}
       ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
      params,
    );
  }

  const { rows: counts } = await pool.query(
    `SELECT COUNT(*)::int AS total,
            COUNT(DISTINCT reading_date)::int AS days
       FROM readings
      WHERE user_id = $1`,
    [userId],
  );

  console.log('Seed complete.');
  console.log(`  user    ${DEMO_USER.email} / ${DEMO_USER.password}  (id ${userId})`);
  console.log(`  readings ${counts[0].total} across ${counts[0].days} days`);
  console.log(`  range   ${prevFrom} .. ${today}`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => closePool());
