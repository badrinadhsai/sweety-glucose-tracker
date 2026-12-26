# TODO

The required work from the brief is done and covered by the tests in
`server/tests`. What is left is the bonus list at the bottom, plus the
submission steps in section 7.

Work top to bottom - the later items need the earlier ones.

## 1. Auth (required) - done

- [x] `server/src/services/auth.service.js` - `signup()`
  validate name / email / password, reject duplicate emails (case-insensitive)
  with 409, hash with bcrypt, insert, sign a JWT, return `{ token, user }`.
  Checked by: the stored `password_hash` starts with `$2` and never equals the
  password; a second signup with the same email in different case is a 409.
- [x] `server/src/services/auth.service.js` - `login()`
  look up by lowercased email, `bcrypt.compare`, one identical 401 message for
  both wrong password and unknown email.
- [x] `server/src/middleware/auth.js` - `requireAuth()`
  verify the Bearer token, set `req.user = { id, email }`, fail closed with 401.
  Checked by: no token, garbage token, expired token, token signed with another
  secret - all 401.

## 2. Readings CRUD (required) - done

- [x] `createReading()` - the five validation rules, in a deliberate order
- [x] `listReadings()` - reuse `fetchReadingsInRange()`; decide the default window
- [x] `getReading()` - scoped to the user; someone else's id is a 404
- [x] `updateReading()` - same rules, but the row being edited does not clash
      with itself; set `updated_at`
- [x] `deleteReading()` - scoped to the user; 404 when nothing was deleted

Checked by: each rule on its own, values 39 / 40 / 600 / 601, 140.5 (not whole),
tomorrow's date, a second reading in a slot that is already used, and a fifth
reading on a full day.

## 3. Reports (required) - done

- [x] `server/src/services/reports.service.js` - `buildReport()`
  use `resolveDateRange()` and `fetchReadingSummary()`; add the reading list for
  the daily report. Decide what an empty report returns and what a future date
  does, and write both down in the README Notes.

Checked by: a day with no readings, a day with four, month-to-date stopping at
the selected date, and a monthly report that contains nothing from the current
month.

## 4. UI (required) - done

- [x] `client/src/components/ReadingList.jsx` - friendly empty state
- [x] `client/src/components/ReportCard.jsx` - friendly empty state
- [x] `client/src/components/ReadingForm.jsx` - validate before sending, same
      wording as the server
- [x] `client/src/pages/SignupPage.jsx` - validate before sending

## 5. Tests (required by the brief: "a few meaningful tests") - done

- [x] signup: hashed password, duplicate email, bad input
- [x] login: correct, wrong password, unknown email
- [x] readings: one test per validation rule
- [x] reports: ranges and the empty case

## 6. README (required by the brief) - done

- [x] Notes -> assumptions
- [x] Notes -> what you would improve with more time
- [x] the order you chose for the validation rules, and why

## 7. Submission

- [ ] a public GitHub repository with regular commits, not one big commit
- [ ] screenshots or a 2-3 minute screen recording of the app working
- [ ] reply in the Kenpath thread with the repo link and the screenshots

## Bonus (optional, only after the required parts work)

- [ ] pagination on `GET /readings`
- [ ] line chart of the month (Recharts)
- [ ] full `docker-compose.yml` with the app, not just PostgreSQL
- [ ] React Testing Library tests for the reading form
- [ ] Redis caching of reports, cleared on write
- [ ] BullMQ daily reminder job
- [ ] doctor role that can view assigned patients' reports
