-- 001_init.sql
-- Initial schema for Sweety: users and their glucose readings.
--
-- The CHECK constraints and the unique index below are a safety net at the
-- database level. They are NOT a substitute for the app-level validation the
-- brief asks for: the app has to check first and return the friendly message
-- ("Value must be between 40 and 600 mg/dl.", "You already have an After lunch
-- reading for this date.", ...). These constraints only make sure bad data can
-- never be stored if a check is missed.

CREATE TABLE IF NOT EXISTS users (
  id            BIGSERIAL   PRIMARY KEY,
  name          TEXT        NOT NULL,
  email         TEXT        NOT NULL,
  password_hash TEXT        NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Emails are compared case-insensitively ("Badri@x.com" == "badri@x.com").
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_uniq ON users (lower(email));

CREATE TABLE IF NOT EXISTS readings (
  id           BIGSERIAL   PRIMARY KEY,
  user_id      BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  reading_date DATE        NOT NULL,
  slot         TEXT        NOT NULL,
  value_mgdl   INTEGER     NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT readings_slot_valid
    CHECK (slot IN ('morning', 'after_breakfast', 'after_lunch', 'after_dinner')),
  CONSTRAINT readings_value_range
    CHECK (value_mgdl BETWEEN 40 AND 600)
);

-- One reading per slot per day, per user.
CREATE UNIQUE INDEX IF NOT EXISTS readings_one_per_slot_per_day
  ON readings (user_id, reading_date, slot);

-- The list screen and every report filter by user + date.
CREATE INDEX IF NOT EXISTS readings_user_date_idx
  ON readings (user_id, reading_date DESC);
