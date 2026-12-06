-- Run this once in Neon: Dashboard > SQL Editor > paste > Run

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  phone         TEXT UNIQUE,
  full_name     TEXT,
  email         TEXT UNIQUE,
  password_hash TEXT NOT NULL,
  is_admin      BOOLEAN NOT NULL DEFAULT FALSE,
  vip_until     TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS films (
  id             SERIAL PRIMARY KEY,
  title          TEXT NOT NULL,
  original_title TEXT,
  studio         TEXT,
  genre          TEXT,
  year           INT,
  duration       TEXT,
  actors         TEXT,
  description    TEXT,
  price          INT NOT NULL DEFAULT 200,      -- Naira. 0 = free
  poster_url     TEXT,
  backdrop_url   TEXT,
  video_url      TEXT NOT NULL,
  is_featured    BOOLEAN NOT NULL DEFAULT FALSE,
  views          INT NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
  reference  TEXT PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id),
  kind       TEXT NOT NULL,                     -- 'film' or 'vip'
  film_id    INT REFERENCES films(id) ON DELETE SET NULL,
  plan       TEXT,                              -- 'weekly' or 'monthly'
  amount     INT NOT NULL,                      -- Naira
  status     TEXT NOT NULL DEFAULT 'pending',   -- pending | paid | failed
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at    TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS purchases (
  id         SERIAL PRIMARY KEY,
  user_id    INT NOT NULL REFERENCES users(id),
  film_id    INT NOT NULL REFERENCES films(id) ON DELETE CASCADE,
  reference  TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, film_id)
);

-- After you register on the site, make yourself admin (change the phone):
-- UPDATE users SET is_admin = TRUE WHERE phone = '08100704760';
