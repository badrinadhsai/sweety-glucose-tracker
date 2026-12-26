/**
 * Tests for the report date ranges. These are the scaffold's own tests - they
 * keep the ranges honest while you build on top of them.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveDateRange, daysInMonth } from '../src/db/reportQueries.js';

test('daily report covers exactly the selected date', () => {
  assert.deepEqual(resolveDateRange('daily', '2026-10-15'), {
    from: '2026-10-15',
    to: '2026-10-15',
  });
});

test('month-to-date runs from the 1st to the selected date', () => {
  assert.deepEqual(resolveDateRange('month_to_date', '2026-10-15'), {
    from: '2026-10-01',
    to: '2026-10-15',
  });
});

test('monthly report covers the whole previous month', () => {
  assert.deepEqual(resolveDateRange('previous_month', '2026-10-15'), {
    from: '2026-09-01',
    to: '2026-09-30',
  });
});

test('monthly report in January reaches back into the previous year', () => {
  assert.deepEqual(resolveDateRange('previous_month', '2026-01-05'), {
    from: '2025-12-01',
    to: '2025-12-31',
  });
});

test('monthly report handles February in a leap year', () => {
  assert.deepEqual(resolveDateRange('previous_month', '2028-03-01'), {
    from: '2028-02-01',
    to: '2028-02-29',
  });
});

test('month-to-date on the 1st covers one day only', () => {
  assert.deepEqual(resolveDateRange('month_to_date', '2026-05-01'), {
    from: '2026-05-01',
    to: '2026-05-01',
  });
});

test('an impossible date is rejected', () => {
  assert.throws(() => resolveDateRange('daily', '2026-02-31'), /valid date/);
});

test('a malformed date is rejected', () => {
  assert.throws(() => resolveDateRange('daily', '15/10/2026'), /valid date/);
});

test('an unknown report type is rejected', () => {
  assert.throws(() => resolveDateRange('yearly', '2026-10-15'), /Unknown report type/);
});

test('daysInMonth knows the short months', () => {
  assert.equal(daysInMonth(2026, 2), 28);
  assert.equal(daysInMonth(2028, 2), 29);
  assert.equal(daysInMonth(2026, 4), 30);
  assert.equal(daysInMonth(2026, 12), 31);
});
