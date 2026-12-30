-- Randevu demo şeması (PostgreSQL)

CREATE TABLE IF NOT EXISTS shops (
  id          SERIAL PRIMARY KEY,
  slug        TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  open_hour   INT  NOT NULL DEFAULT 9,   -- 09:00
  close_hour  INT  NOT NULL DEFAULT 19,  -- 19:00
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS services (
  id           SERIAL PRIMARY KEY,
  shop_id      INT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  duration_min INT  NOT NULL CHECK (duration_min > 0),
  price_try    INT  NOT NULL CHECK (price_try >= 0)
);

CREATE TABLE IF NOT EXISTS appointments (
  id             SERIAL PRIMARY KEY,
  shop_id        INT NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  service_id     INT NOT NULL REFERENCES services(id),
  customer_name  TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  starts_at      TIMESTAMPTZ NOT NULL,
  ends_at        TIMESTAMPTZ NOT NULL,
  status         TEXT NOT NULL DEFAULT 'booked',  -- booked | cancelled
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS appointments_shop_time_idx
  ON appointments (shop_id, starts_at);
