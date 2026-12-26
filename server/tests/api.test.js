/**
 * API tests: auth, the guard, the five validation rules, ownership and the
 * three reports.
 *
 * These run against a real PostgreSQL database - the app's own queries, not a
 * mock - so point DATABASE_URL (or the PG* variables) at a dev database that
 * has had `npm run db:migrate` applied:
 *
 *   createdb sweety && npm run db:migrate && npm test
 *
 * Every test creates its own users with unique emails and deletes them
 * afterwards (readings cascade), so the suite is safe to run repeatedly and
 * alongside the seed data.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { startTestServer, api } from './helpers.js';
import { query, closePool } from '../src/db/pool.js';
import { config } from '../src/config/env.js';
import { MESSAGES } from '../src/constants.js';

const server = await startTestServer();
const createdUserIds = [];

test.after(async () => {
  if (createdUserIds.length) {
    await query('DELETE FROM users WHERE id = ANY($1::bigint[])', [createdUserIds]);
  }
  await server.close();
  await closePool();
});

let counter = 0;
function uniqueEmail(prefix = 'test') {
  counter += 1;
  return `${prefix}.${Date.now()}.${counter}@sweety.test`;
}

/** A fresh signed-up user with a token. */
async function newUser(overrides = {}) {
  const email = overrides.email ?? uniqueEmail();
  const password = overrides.password ?? 'Glucose123';
  const res = await api(server.baseUrl, '/api/auth/signup', {
    method: 'POST',
    body: { name: overrides.name ?? 'Test Patient', email, password },
  });
  assert.equal(res.status, 201, `signup failed: ${JSON.stringify(res.body)}`);
  createdUserIds.push(res.body.user.id);
  return { ...res.body, email, password };
}

function pastDate(daysAgo = 1) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function todayIso() {
  return pastDate(0);
}

async function addReading(token, body) {
  return api(server.baseUrl, '/api/readings', { method: 'POST', token, body });
}

// ---------------------------------------------------------------- signup

test('signup stores a bcrypt hash and never the password', async () => {
  const email = uniqueEmail('hash');
  const res = await api(server.baseUrl, '/api/auth/signup', {
    method: 'POST',
    body: { name: 'Hash Check', email, password: 'Glucose123' },
  });

  assert.equal(res.status, 201);
  createdUserIds.push(res.body.user.id);
  assert.ok(res.body.token, 'a token comes back');
  assert.equal(res.body.user.email, email);
  assert.equal(res.body.user.password, undefined, 'no password in the response');
  assert.equal(res.body.user.password_hash, undefined, 'no hash in the response');

  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [res.body.user.id]);
  assert.match(rows[0].password_hash, /^\$2/, 'bcrypt hash starts with $2');
  assert.notEqual(rows[0].password_hash, 'Glucose123');
});

test('signup rejects a duplicate email whatever its letter case', async () => {
  const user = await newUser();

  const res = await api(server.baseUrl, '/api/auth/signup', {
    method: 'POST',
    body: { name: 'Same Person', email: user.email.toUpperCase(), password: 'Glucose123' },
  });

  assert.equal(res.status, 409);
  assert.equal(res.body.error.message, MESSAGES.emailTaken);
});

test('signup validates name, email and password length', async () => {
  const cases = [
    [{ name: '', email: uniqueEmail(), password: 'Glucose123' }, MESSAGES.nameRequired],
    [{ name: 'No Email', email: 'not-an-email', password: 'Glucose123' }, MESSAGES.emailInvalid],
    [{ name: 'Short Pass', email: uniqueEmail(), password: 'short' }, MESSAGES.passwordTooShort],
  ];

  for (const [body, message] of cases) {
    const res = await api(server.baseUrl, '/api/auth/signup', { method: 'POST', body });
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.error.message, message);
  }
});

// ---------------------------------------------------------------- login

test('login accepts the right password and rejects the wrong one', async () => {
  const user = await newUser();

  const ok = await api(server.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: user.email, password: user.password },
  });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.token);

  const wrong = await api(server.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: user.email, password: 'WrongPassword1' },
  });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.body.error.message, MESSAGES.credentialsInvalid);
});

test('login answers the same 401 for an unknown email', async () => {
  const res = await api(server.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: uniqueEmail('nobody'), password: 'Glucose123' },
  });

  assert.equal(res.status, 401);
  assert.equal(res.body.error.message, MESSAGES.credentialsInvalid);
});

test('login is case-insensitive on the email', async () => {
  const user = await newUser();

  const res = await api(server.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: user.email.toUpperCase(), password: user.password },
  });

  assert.equal(res.status, 200);
});

// ---------------------------------------------------------------- guard

test('the auth guard fails closed', async () => {
  const user = await newUser();
  const validToken = user.token;

  const noHeader = await api(server.baseUrl, '/api/readings');
  assert.equal(noHeader.status, 401);
  assert.equal(noHeader.body.error.message, MESSAGES.notLoggedIn);

  const garbage = await api(server.baseUrl, '/api/readings', { token: 'garbage' });
  assert.equal(garbage.status, 401);

  const tampered = await api(server.baseUrl, '/api/readings', { token: `${validToken}x` });
  assert.equal(tampered.status, 401);

  const wrongSecret = jwt.sign({ sub: String(user.user.id), email: user.email }, 'another-secret', {
    expiresIn: '1h',
  });
  const wrongSecretRes = await api(server.baseUrl, '/api/readings', { token: wrongSecret });
  assert.equal(wrongSecretRes.status, 401);

  const expired = jwt.sign({ sub: String(user.user.id), email: user.email }, config.jwt.secret, {
    expiresIn: -10,
  });
  const expiredRes = await api(server.baseUrl, '/api/readings', { token: expired });
  assert.equal(expiredRes.status, 401);

  const valid = await api(server.baseUrl, '/api/readings', { token: validToken });
  assert.equal(valid.status, 200, 'a real token still works');
});

// ---------------------------------------------------------------- readings

test('a reading can be created, listed, edited and deleted', async () => {
  const user = await newUser();
  const date = pastDate(3);

  const created = await addReading(user.token, { date, slot: 'morning', value: 118 });
  assert.equal(created.status, 201);
  assert.equal(created.body.reading.value, 118);
  assert.equal(created.body.reading.date, date);
  assert.equal(created.body.reading.slot, 'morning');

  const id = created.body.reading.id;

  const listed = await api(server.baseUrl, `/api/readings?from=${date}&to=${date}`, {
    token: user.token,
  });
  assert.equal(listed.status, 200);
  assert.equal(listed.body.readings.length, 1);

  const updated = await api(server.baseUrl, `/api/readings/${id}`, {
    method: 'PUT',
    token: user.token,
    body: { date, slot: 'morning', value: 132 },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.reading.value, 132);

  const deleted = await api(server.baseUrl, `/api/readings/${id}`, {
    method: 'DELETE',
    token: user.token,
  });
  assert.equal(deleted.status, 204);

  const gone = await api(server.baseUrl, `/api/readings/${id}`, { token: user.token });
  assert.equal(gone.status, 404);
  assert.equal(gone.body.error.message, MESSAGES.readingNotFound);
});

test('value is required', async () => {
  const user = await newUser();

  for (const value of [undefined, '', null]) {
    const res = await addReading(user.token, { date: pastDate(2), slot: 'morning', value });
    assert.equal(res.status, 400, `value ${JSON.stringify(value)}`);
    assert.equal(res.body.error.message, MESSAGES.valueRequired);
  }
});

test('value must be a whole number between 40 and 600', async () => {
  const user = await newUser();
  const date = pastDate(4);

  for (const value of [39, 601, 140.5, -5, 'abc']) {
    const res = await addReading(user.token, { date, slot: 'morning', value });
    assert.equal(res.status, 400, `value ${value}`);
    assert.equal(res.body.error.message, MESSAGES.valueRange, `value ${value}`);
  }

  // The boundaries themselves are allowed.
  const low = await addReading(user.token, { date, slot: 'morning', value: 40 });
  assert.equal(low.status, 201);

  const high = await addReading(user.token, { date, slot: 'after_breakfast', value: 600 });
  assert.equal(high.status, 201);
});

test('the slot must be one of the four', async () => {
  const user = await newUser();

  const missing = await addReading(user.token, { date: pastDate(5), slot: '', value: 100 });
  assert.equal(missing.status, 400);
  assert.equal(missing.body.error.message, MESSAGES.slotRequired);

  const unknown = await addReading(user.token, { date: pastDate(5), slot: 'midnight', value: 100 });
  assert.equal(unknown.status, 400);
  assert.equal(unknown.body.error.message, MESSAGES.slotInvalid);
});

test('the date must be real and cannot be in the future', async () => {
  const user = await newUser();

  const impossible = await addReading(user.token, { date: '2026-02-31', slot: 'morning', value: 100 });
  assert.equal(impossible.status, 400);
  assert.equal(impossible.body.error.message, MESSAGES.invalidDate);

  const future = new Date();
  future.setDate(future.getDate() + 1);
  const pad = (n) => String(n).padStart(2, '0');
  const tomorrow = `${future.getFullYear()}-${pad(future.getMonth() + 1)}-${pad(future.getDate())}`;

  const res = await addReading(user.token, { date: tomorrow, slot: 'morning', value: 100 });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.message, MESSAGES.dateInFuture);

  const today = await addReading(user.token, { date: todayIso(), slot: 'morning', value: 100 });
  assert.equal(today.status, 201, 'today is allowed');
});

test('only one reading per slot per day', async () => {
  const user = await newUser();
  const date = pastDate(6);

  const first = await addReading(user.token, { date, slot: 'after_lunch', value: 140 });
  assert.equal(first.status, 201);

  const second = await addReading(user.token, { date, slot: 'after_lunch', value: 150 });
  assert.equal(second.status, 409);
  assert.equal(second.body.error.message, MESSAGES.slotAlreadyUsed('After lunch'));
});

test('a day holds at most four readings', async () => {
  const user = await newUser();
  const date = pastDate(7);

  for (const slot of ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']) {
    const res = await addReading(user.token, { date, slot, value: 120 });
    assert.equal(res.status, 201, slot);
  }

  const fifth = await addReading(user.token, { date, slot: 'morning', value: 130 });
  assert.equal(fifth.status, 409);
  assert.equal(fifth.body.error.message, MESSAGES.dailyLimit);
});

test('editing a reading does not clash with itself', async () => {
  const user = await newUser();
  const date = pastDate(8);

  const created = await addReading(user.token, { date, slot: 'after_dinner', value: 155 });
  assert.equal(created.status, 201);

  const updated = await api(server.baseUrl, `/api/readings/${created.body.reading.id}`, {
    method: 'PUT',
    token: user.token,
    body: { date, slot: 'after_dinner', value: 160 },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.reading.value, 160);
});

test("one user cannot see or touch another user's readings", async () => {
  const owner = await newUser();
  const other = await newUser();

  const created = await addReading(owner.token, {
    date: pastDate(9),
    slot: 'morning',
    value: 111,
  });
  const id = created.body.reading.id;

  const list = await api(server.baseUrl, `/api/readings?from=${pastDate(9)}&to=${pastDate(9)}`, {
    token: other.token,
  });
  assert.equal(list.status, 200);
  assert.equal(list.body.readings.length, 0, "other user's day is empty");

  const read = await api(server.baseUrl, `/api/readings/${id}`, { token: other.token });
  assert.equal(read.status, 404);

  const write = await api(server.baseUrl, `/api/readings/${id}`, {
    method: 'PUT',
    token: other.token,
    body: { date: pastDate(9), slot: 'morning', value: 999 },
  });
  assert.equal(write.status, 404);

  const remove = await api(server.baseUrl, `/api/readings/${id}`, {
    method: 'DELETE',
    token: other.token,
  });
  assert.equal(remove.status, 404);

  const stillThere = await api(server.baseUrl, `/api/readings/${id}`, { token: owner.token });
  assert.equal(stillThere.status, 200);
  assert.equal(stillThere.body.reading.value, 111);
});

// ---------------------------------------------------------------- reports

test('a daily report with no readings is empty, not an error', async () => {
  const user = await newUser();

  const res = await api(server.baseUrl, `/api/reports/daily?date=${pastDate(20)}`, {
    token: user.token,
  });

  assert.equal(res.status, 200);
  assert.deepEqual(res.body.report, {
    type: 'daily',
    from: pastDate(20),
    to: pastDate(20),
    readingCount: 0,
    lowest: null,
    highest: null,
    average: null,
    readings: [],
  });
});

test('the daily report lists the readings and the summary', async () => {
  const user = await newUser();
  const date = pastDate(11);
  const values = { morning: 95, after_breakfast: 142, after_lunch: 168, after_dinner: 121 };

  for (const [slot, value] of Object.entries(values)) {
    const res = await addReading(user.token, { date, slot, value });
    assert.equal(res.status, 201, slot);
  }

  const res = await api(server.baseUrl, `/api/reports/daily?date=${date}`, { token: user.token });
  assert.equal(res.status, 200);

  const report = res.body.report;
  assert.equal(report.readingCount, 4);
  assert.equal(report.lowest, 95);
  assert.equal(report.highest, 168);
  // (95 + 142 + 168 + 121) / 4 = 131.5
  assert.equal(report.average, 131.5);
  assert.equal(report.readings.length, 4);
  // Slots come back in their natural order, not insertion order.
  assert.deepEqual(
    report.readings.map((reading) => reading.slot),
    ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'],
  );
});

test('the average is rounded to one decimal', async () => {
  const user = await newUser();
  const date = pastDate(12);

  await addReading(user.token, { date, slot: 'morning', value: 100 });
  await addReading(user.token, { date, slot: 'after_breakfast', value: 100 });
  await addReading(user.token, { date, slot: 'after_lunch', value: 101 });

  const res = await api(server.baseUrl, `/api/reports/daily?date=${date}`, { token: user.token });
  assert.equal(res.body.report.average, 100.3); // 301 / 3 = 100.333...
});

test('month to date stops at the selected date', async () => {
  const user = await newUser();
  const selected = pastDate(14);
  const [year, month] = selected.split('-').map(Number);
  const firstOfMonth = `${year}-${String(month).padStart(2, '0')}-01`;

  // One reading inside the window and one the day after the selected date.
  const inside = firstOfMonth === selected ? pastDate(14) : firstOfMonth;
  const after = pastDate(13);

  await addReading(user.token, { date: inside, slot: 'morning', value: 110 });
  await addReading(user.token, { date: after, slot: 'morning', value: 300 });

  const res = await api(server.baseUrl, `/api/reports/month-to-date?date=${selected}`, {
    token: user.token,
  });

  assert.equal(res.status, 200);
  assert.equal(res.body.report.type, 'month_to_date');
  assert.equal(res.body.report.from, firstOfMonth);
  assert.equal(res.body.report.to, selected);
  assert.equal(res.body.report.readingCount, 1, 'the later reading is outside the range');
  assert.equal(res.body.report.highest, 110);
});

test('the monthly report covers the previous month and nothing from this one', async () => {
  const user = await newUser();
  const today = new Date();
  const thisMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

  const previous = new Date(today.getFullYear(), today.getMonth() - 1, 15);
  const prevIso = `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, '0')}-15`;

  await addReading(user.token, { date: prevIso, slot: 'morning', value: 90 });
  await addReading(user.token, { date: prevIso, slot: 'after_dinner', value: 180 });

  // A reading in the current month must not leak into the previous-month report.
  const currentDay = `${thisMonth}-01`;
  if (currentDay <= todayIso()) {
    await addReading(user.token, { date: currentDay, slot: 'morning', value: 400 });
  }

  const res = await api(server.baseUrl, `/api/reports/monthly?date=${todayIso()}`, {
    token: user.token,
  });

  assert.equal(res.status, 200);
  assert.equal(res.body.report.type, 'previous_month');
  assert.equal(res.body.report.readingCount, 2);
  assert.equal(res.body.report.lowest, 90);
  assert.equal(res.body.report.highest, 180);
  assert.equal(res.body.report.average, 135);
  assert.deepEqual(res.body.report.readings, [], 'only the daily report carries the list');
});

test('a report needs a real date', async () => {
  const user = await newUser();

  const res = await api(server.baseUrl, '/api/reports/daily?date=not-a-date', { token: user.token });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.message, MESSAGES.invalidDate);
});
