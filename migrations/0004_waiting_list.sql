CREATE TABLE IF NOT EXISTS waiting_list (id text PRIMARY KEY, email text NOT NULL UNIQUE, verified_at timestamp NOT NULL, created_at timestamp NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS waiting_list_verified_at_idx ON waiting_list (verified_at);
CREATE TABLE IF NOT EXISTS waiting_list_verification (id text PRIMARY KEY, email text NOT NULL, token_hash text NOT NULL UNIQUE, expires_at timestamp NOT NULL, created_at timestamp NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS waiting_list_verification_email_idx ON waiting_list_verification (email);
CREATE INDEX IF NOT EXISTS waiting_list_verification_expires_at_idx ON waiting_list_verification (expires_at);
