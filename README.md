# Sweety - Blood Glucose Tracker

A small web app where a patient records up to four blood glucose readings a day
and looks at daily, month-to-date and monthly reports.

**Stack:** Node.js + Express, PostgreSQL, React (Vite).

## What works

The required parts of the brief are implemented and tested: sign up, log in, the
JWT guard, all five reading handlers with the five validation rules, the three
reports, and the client-side validation and empty states.

Verified on a clean checkout:

- `cd server && npm install && npm test` - **35 tests pass, 0 fail** against a
  real PostgreSQL database: auth (hash storage, duplicate email, both login
  failures), the guard (no token, tampered, wrong secret, expired), every
  validation rule with its boundaries, ownership, and the three reports.
- `cd client && npm install && npm run build` - the production build succeeds.
- The app runs end to end against the dev Postgres: sign up, add readings, see
  them listed, and read the daily, month-to-date and previous-month reports.
  Screenshots of exactly that are in `docs/screenshots/`.

Only the bonus tasks are left undone; they are listed at the end of this file
and none of them are claimed anywhere.

---

## What is already done

| Area | State |
| --- | --- |
| Repository layout, `package.json` files, `.gitignore` | done |
| PostgreSQL schema + migration runner (`001_init.sql`) | done |
| Environment config with fail-fast checks, `.env.example` | done |
| Express app, route wiring, JSON error handler, CORS, request logging | done |
| Report date ranges + aggregate SQL (`db/reportQueries.js`) with tests | done |
| Seed script (demo user + fake readings) | done |
| React app shell, routing, auth context, API client, pages, styles | done |
| Signup / login logic (bcrypt, JWT) | done |
| Auth middleware (JWT verification) | done |
| Reading CRUD handlers and the five validation rules | done |
| Report composition (`buildReport`) | done |
| Friendly empty states, client-side validation | done |
| Tests for auth, readings, reports | done |

## What is left

Nothing from the required list. The optional bonus tasks are the only things
still open, and `TODO.md` tracks them.

---

## Prerequisites

- Node.js 20 or newer
- PostgreSQL 14 or newer, running locally (or via the included
  `docker-compose.dev.yml`)

## Setup

```bash
# 1. database (pick one)
docker compose -f docker-compose.dev.yml up -d      # Docker route
# or create it yourself:
#   createdb sweety
#   psql -c "CREATE USER sweety WITH PASSWORD 'sweety';"
#   psql -c "GRANT ALL PRIVILEGES ON DATABASE sweety TO sweety;"

# 2. server
cd server
cp .env.example .env        # then edit DATABASE_URL / PG* and JWT_SECRET
npm install
npm run db:migrate          # create the tables
npm run db:seed             # demo user + sample readings
npm run dev                 # http://localhost:4000

# 3. client (second terminal)
cd client
cp .env.example .env        # optional; the dev proxy needs nothing
npm install
npm run dev                 # http://localhost:5173
```

The seed script prints the demo login:

```
demo@sweety.test / Demo@1234
```

All seed data is generated sample data. There is no real patient information
anywhere in this repository.

## Scripts

**server**

| Command | What it does |
| --- | --- |
| `npm run dev` | start the API with nodemon on `PORT` (4000) |
| `npm start` | start the API without nodemon |
| `npm run db:migrate` | apply pending migrations |
| `npm run db:migrate -- --fresh` | drop the schema and reapply everything (destroys data) |
| `npm run db:seed` | create the demo user and sample readings |
| `npm run db:reset` | `--fresh` migrate, then seed |
| `npm test` | run the server tests (`node --test`) |

**client**

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on 5173, proxying `/api` to 4000 |
| `npm run build` | production build into `dist/` |
| `npm run preview` | serve the production build |

## Project structure

```
.
├── server
│   ├── migrations/001_init.sql        users + readings, indexes, constraints
│   ├── src
│   │   ├── app.js                     Express app: middleware, routes, errors
│   │   ├── server.js                  listens, checks the DB, graceful shutdown
│   │   ├── config/env.js              reads .env, fails fast on bad config
│   │   ├── constants.js               slots, limits, all user-facing messages
│   │   ├── db/pool.js                 pg Pool
│   │   ├── db/migrate.js              tiny migration runner
│   │   ├── db/seed.js                 demo user + fake readings
│   │   ├── db/reportQueries.js        date ranges + aggregate SQL  (done)
│   │   ├── lib/                       ApiError, asyncHandler
│   │   ├── middleware/auth.js         requireAuth                    (TODO)
│   │   ├── middleware/errorHandler.js JSON error shape, pg error mapping
│   │   ├── routes/                    wiring for auth, readings, reports
│   │   └── services/                  the business logic              (TODO)
│   └── tests/                         node:test + fetch, no extra deps
└── client
    └── src
        ├── api/client.js              fetch wrapper, token, error messages
        ├── auth/AuthContext.jsx       session in memory + localStorage
        ├── components/                Layout, forms, list, report card
        ├── pages/                     Login, Signup, Readings, Reports
        └── lib/dates.js               YYYY-MM-DD helpers
```

## Data model

```
users     id, name, email, password_hash, created_at
readings  id, user_id -> users, reading_date, slot, value_mgdl,
          created_at, updated_at
```

- `slot` is one of `morning`, `after_breakfast`, `after_lunch`, `after_dinner`.
- A unique index on `(user_id, reading_date, slot)` allows one reading per slot
  per day.
- `CHECK` constraints keep `value_mgdl` between 40 and 600 and the slot valid.
- These constraints are a backstop. The API must still validate first so the
  user gets the friendly message instead of a database error.

## API

All responses are JSON. Errors always look like:

```json
{ "error": { "message": "Value must be between 40 and 600 mg/dl." } }
```

| Method | Path | Body / query | Success |
| --- | --- | --- | --- |
| GET | `/api/health` | - | `200 { status }` |
| POST | `/api/auth/signup` | `{ name, email, password }` | `201 { token, user }` |
| POST | `/api/auth/login` | `{ email, password }` | `200 { token, user }` |
| GET | `/api/readings` | `?from=&to=` | `200 { readings: [...] }` |
| GET | `/api/readings/:id` | - | `200 { reading }` |
| POST | `/api/readings` | `{ date, slot, value }` | `201 { reading }` |
| PUT | `/api/readings/:id` | `{ date, slot, value }` | `200 { reading }` |
| DELETE | `/api/readings/:id` | - | `204` |
| GET | `/api/reports/daily` | `?date=YYYY-MM-DD` | `200 { report }` |
| GET | `/api/reports/month-to-date` | `?date=` | `200 { report }` |
| GET | `/api/reports/monthly` | `?date=` | `200 { report }` |

Everything under `/api/readings` and `/api/reports` requires
`Authorization: Bearer <token>`.

A reading looks like:

```json
{ "id": 12, "date": "2026-10-15", "slot": "after_lunch", "value": 142 }
```

A report looks like:

```json
{
  "type": "daily",
  "from": "2026-10-15",
  "to": "2026-10-15",
  "readingCount": 3,
  "lowest": 96,
  "highest": 152,
  "average": 124.7,
  "readings": [{ "id": 12, "date": "2026-10-15", "slot": "after_lunch", "value": 142 }]
}
```

`readings` is only included on the daily report. With no readings the three
numbers are `null` and `readingCount` is `0`.

## Report ranges

| Report | Covers | Example for 15 Oct 2026 |
| --- | --- | --- |
| Daily | the selected date | 15 Oct |
| Month to date | 1st of the month .. selected date | 1 Oct - 15 Oct |
| Monthly | the whole previous month | 1 Sep - 30 Sep |

## Validation rules

These are enforced by the API and the message is shown in the UI as-is.

| Rule | Message |
| --- | --- |
| Value is required | Please enter a glucose value. |
| Whole number, 40-600 | Value must be between 40 and 600 mg/dl. |
| One reading per slot per day | You already have an After lunch reading for this date. |
| Maximum four per day | You can add only 4 readings per day. |
| No future dates | Date cannot be in the future. |

## Tests

The tests talk to the real API over HTTP and use the real database, so they need
a migrated database before they run:

```bash
createdb sweety
cd server
cp .env.example .env         # or export DATABASE_URL
npm install
npm run db:migrate
npm test
```

`npm test` uses Node's built-in test runner plus `fetch`, so there is no test
framework to install. 35 tests:

| Area | Covered |
| --- | --- |
| Auth | password stored as a bcrypt hash and never returned, duplicate email in any letter case is a 409, name/email/password validation, login success, wrong password and unknown email answering the same 401, case-insensitive login |
| Guard | no header, garbage token, tampered token, token signed with another secret, expired token - all 401; a real token still works |
| Readings | create/list/edit/delete round trip, value required, whole number 40-600 with 39/601/140.5 rejected and 40/600 accepted, slot required and validated, impossible date, future date rejected while today is allowed, one reading per slot per day, four per day, editing a reading does not clash with itself, another user's reading is a 404 on read, edit and delete |
| Reports | empty day is an empty report not an error, a day with four readings returns the right lowest/highest/average and lists them in slot order, the average rounds to one decimal, month-to-date stops at the selected date, the previous-month report excludes the current month, an invalid date is a 400 |
| Scaffold | report date ranges, leap year and January edge cases, the health route, the 404 shape, the auth guard on private routes |

Every test creates its own users with unique emails and deletes them afterwards
(readings cascade), so the suite is safe to run repeatedly and next to the seed
data.

## Notes

**Assumptions**

- **Validation order.** Value present, then whole number 40-600, then the slot,
  then the date format, then the future check, then the daily limit, then the
  slot clash. The first failure wins, so the order decides which message a
  request that breaks two rules gets. Value comes first because it is the field
  most often left empty; the two database-backed rules come last so a bad
  request never costs a query. The daily limit is checked before the slot clash
  on purpose: there are only four slots, so a fifth reading on a full day always
  repeats a slot, and "You can add only 4 readings per day." explains the real
  problem. The slot message appears when the day still has room.
- **`GET /readings` with no dates** defaults to the current month up to today,
  which is the window the readings screen wants when it opens. The screen itself
  always sends `from` and `to` for the selected day.
- **A daily report for a future date is an empty report**, not an error. The
  date is real, there is simply nothing in it yet; only the write endpoints
  reject future dates. The UI also caps its date picker at today.
- **An empty report is a 200 with `readingCount: 0` and `null` aggregates**, not
  a 404. "No readings" is a normal state, and the card renders a friendly empty
  state from those three nulls.
- **The average is rounded in SQL** (`ROUND(AVG(...), 1)`) so every client sees
  the same number rather than each rounding differently.
- **Emails are stored lowercased** and compared with `lower(email)`, backed by a
  unique index on `lower(email)`, so `Badri@x.com` and `badri@x.com` are the
  same account.
- **The JWT lives in localStorage** and is sent as `Authorization: Bearer`. That
  is simple and works, but it is readable by any script on the page; an
  httpOnly cookie would be the production choice.
- **"Today" is the server's local date** for the future-date rule, and the
  browser's local date in the date picker. Everything crossing the API is a
  plain `YYYY-MM-DD` string, never a `Date`, so no timezone can shift a day.
- **Sample data only.** The seed script generates its readings from a
  deterministic PRNG; there is no real patient data anywhere.

**What I would improve with more time**

- Refresh tokens or an httpOnly session cookie instead of a token in
  localStorage, plus a logout that revokes it.
- Pagination on `GET /readings` and a date-range picker, so a year of readings
  does not arrive in one response.
- A line chart of the month, and a simple trend indicator against the previous
  month, since that is what a patient actually wants to see.
- React Testing Library tests for the reading form and the empty states.
- Structured logging with request ids, and a health check that also probes the
  database rather than only the process.
- Rate limiting on the auth routes.

## Bonus tasks

None of the optional tasks are done. The scaffold deliberately leaves them out
so they stay optional: pagination, charts, full Docker setup (the
`docker-compose.dev.yml` here only starts PostgreSQL for local development),
frontend tests, Redis report caching, BullMQ reminder job, doctor role.
