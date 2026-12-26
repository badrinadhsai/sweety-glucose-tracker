# Sweety - Blood Glucose Tracker

A small web app where a patient records up to four blood glucose readings a day
and looks at daily, month-to-date and monthly reports.

**Stack:** Node.js + Express, PostgreSQL, React (Vite).

## Status at this commit

Pushed on 26 December 2026 while the assessed work is still in progress. These
are the parts I have actually run, on a clean checkout:

- `cd server && npm install && npm test` - **13 tests pass, 0 fail**, and they
  need no database (report date ranges, report aggregates, the health route, the
  404 shape, the auth guard on private routes).
- `cd client && npm install && npm run build` - the production build succeeds
  (Vite, 48 modules, output in `dist/`).

Written but not covered by those tests, because they need a local PostgreSQL:
the migration runner (`npm run db:migrate`) and the seed script
(`npm run db:seed`).

Stubbed today, answering **501 Not Implemented**: signup, login, the JWT auth
middleware, all five reading CRUD handlers, `buildReport`, and the UI empty
states and client-side validation. Each one is tagged `TODO(candidate)` in the
code and listed in `TODO.md`. Nothing outside the list above has been verified
to work, and none of it should be read as finished.

> **Read this first.** This repository is a *scaffold*, not a finished
> submission. The structure, the database, the API wiring, the seed data, the
> report queries and the React shell are in place. The parts the assessment is
> actually about - the validation rules, the auth logic, the CRUD handlers, the
> report composition - are marked `TODO(candidate)` and currently answer
> **501 Not Implemented**. `TODO.md` lists all of them. Nothing here is meant to
> be submitted as-is.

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
| Signup / login logic | **TODO** |
| Auth middleware (JWT verification) | **TODO** |
| Reading CRUD handlers and the five validation rules | **TODO** |
| Report composition (`buildReport`) | **TODO** |
| Friendly empty states, client-side validation | **TODO** |
| Tests for auth, readings, reports | **TODO** |

## What is left (see `TODO.md`)

Every TODO in the code is tagged `TODO(candidate)` and comes with a note on what
is expected and how it will be checked. Run `grep -rn "TODO(candidate)" .` to see
them all in place.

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

```bash
cd server && npm test
```

The suite uses Node's built-in test runner plus `fetch`, so it needs no extra
dependency. It currently covers the report date ranges, the health route, the
404 shape and the auth guard on private routes. Tests for signup, login, the
five validation rules and the three reports are the next thing to add.

## Notes

**Assumptions**

- *To be filled in as the implementation grows.* Every assumption made along the
  way belongs here.

**What I would improve with more time**

- *To be filled in.*

## Bonus tasks

None of the optional tasks are done. The scaffold deliberately leaves them out
so they stay optional: pagination, charts, full Docker setup (the
`docker-compose.dev.yml` here only starts PostgreSQL for local development),
frontend tests, Redis report caching, BullMQ reminder job, doctor role.
