CREATE TABLE IF NOT EXISTS registration_settings (
  id text PRIMARY KEY,
  activation_required boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS activation_code (
  id text PRIMARY KEY,
  code text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL DEFAULT now()
);
