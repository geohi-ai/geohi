-- GeoHi initial PostgreSQL schema.
-- Run this file while connected to the target database (for example: geohi).

CREATE TABLE IF NOT EXISTS "user" (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  email_verified boolean NOT NULL DEFAULT false,
  image text,
  created_at timestamp NOT NULL,
  updated_at timestamp NOT NULL
);

CREATE INDEX IF NOT EXISTS user_email_verified_idx ON "user" (email_verified);

CREATE TABLE IF NOT EXISTS session (
  id text PRIMARY KEY,
  expires_at timestamp NOT NULL,
  token text NOT NULL UNIQUE,
  created_at timestamp NOT NULL,
  updated_at timestamp NOT NULL,
  ip_address text,
  user_agent text,
  user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS session_user_id_idx ON session (user_id);
CREATE INDEX IF NOT EXISTS session_expires_at_idx ON session (expires_at);

CREATE TABLE IF NOT EXISTS account (
  id text PRIMARY KEY,
  account_id text NOT NULL,
  provider_id text NOT NULL,
  user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  access_token text,
  refresh_token text,
  id_token text,
  access_token_expires_at timestamp,
  refresh_token_expires_at timestamp,
  scope text,
  password text,
  created_at timestamp NOT NULL,
  updated_at timestamp NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS account_provider_account_idx ON account (provider_id, account_id);
CREATE INDEX IF NOT EXISTS account_user_id_idx ON account (user_id);

CREATE TABLE IF NOT EXISTS verification (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  expires_at timestamp NOT NULL,
  created_at timestamp,
  updated_at timestamp
);

CREATE INDEX IF NOT EXISTS verification_identifier_idx ON verification (identifier);
CREATE INDEX IF NOT EXISTS verification_expires_at_idx ON verification (expires_at);

CREATE TABLE IF NOT EXISTS notification (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  type text NOT NULL DEFAULT 'info',
  read_at timestamp,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS notification_user_created_idx ON notification (user_id, created_at);
CREATE INDEX IF NOT EXISTS notification_user_read_idx ON notification (user_id, read_at);

-- Keep pre-existing Better Auth databases compatible with the current schema.
-- CREATE TABLE IF NOT EXISTS does not modify a table created by an older migration.
ALTER TABLE verification
  ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP,
  ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP;

UPDATE verification
SET created_at = COALESCE(created_at, CURRENT_TIMESTAMP),
    updated_at = COALESCE(updated_at, CURRENT_TIMESTAMP)
WHERE created_at IS NULL OR updated_at IS NULL;

ALTER TABLE verification
  ALTER COLUMN created_at SET NOT NULL,
  ALTER COLUMN updated_at SET NOT NULL;

CREATE TABLE IF NOT EXISTS workspace (
  id text PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  owner_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  plan text NOT NULL DEFAULT 'free',
  created_at timestamp NOT NULL,
  updated_at timestamp NOT NULL
);

CREATE INDEX IF NOT EXISTS workspace_owner_id_idx ON workspace (owner_id);

CREATE TABLE IF NOT EXISTS workspace_member (
  id text PRIMARY KEY,
  workspace_id text NOT NULL REFERENCES workspace (id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member',
  created_at timestamp NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS workspace_member_workspace_user_idx ON workspace_member (workspace_id, user_id);
CREATE INDEX IF NOT EXISTS workspace_member_user_id_idx ON workspace_member (user_id);

CREATE TABLE IF NOT EXISTS project (
  id text PRIMARY KEY,
  workspace_id text NOT NULL REFERENCES workspace (id) ON DELETE CASCADE,
  name text NOT NULL,
  domain text NOT NULL,
  description text,
  locale text NOT NULL DEFAULT 'en-US',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL,
  updated_at timestamp NOT NULL
);

CREATE INDEX IF NOT EXISTS project_workspace_id_idx ON project (workspace_id);

CREATE TABLE IF NOT EXISTS prompt (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES project (id) ON DELETE CASCADE,
  text text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  intent text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL,
  updated_at timestamp NOT NULL
);

CREATE INDEX IF NOT EXISTS prompt_project_id_idx ON prompt (project_id);

CREATE TABLE IF NOT EXISTS prompt_run (
  id text PRIMARY KEY,
  prompt_id text NOT NULL REFERENCES prompt (id) ON DELETE CASCADE,
  provider text NOT NULL,
  model text,
  answer text,
  mentioned boolean NOT NULL DEFAULT false,
  position integer,
  raw_response jsonb,
  ran_at timestamp NOT NULL
);

CREATE INDEX IF NOT EXISTS prompt_run_prompt_id_idx ON prompt_run (prompt_id);
CREATE INDEX IF NOT EXISTS prompt_run_ran_at_idx ON prompt_run (ran_at);

CREATE TABLE IF NOT EXISTS visibility_snapshot (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES project (id) ON DELETE CASCADE,
  score integer NOT NULL,
  mention_rate integer NOT NULL DEFAULT 0,
  citation_count integer NOT NULL DEFAULT 0,
  prompt_count integer NOT NULL DEFAULT 0,
  captured_at timestamp NOT NULL
);

CREATE INDEX IF NOT EXISTS visibility_snapshot_project_captured_idx
  ON visibility_snapshot (project_id, captured_at);

CREATE TABLE IF NOT EXISTS citation (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES project (id) ON DELETE CASCADE,
  prompt_run_id text REFERENCES prompt_run (id) ON DELETE SET NULL,
  url text NOT NULL,
  title text,
  domain text NOT NULL,
  cited_at timestamp NOT NULL
);

CREATE INDEX IF NOT EXISTS citation_project_id_idx ON citation (project_id);
CREATE INDEX IF NOT EXISTS citation_prompt_run_id_idx ON citation (prompt_run_id);

CREATE TABLE IF NOT EXISTS action_item (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES project (id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  type text NOT NULL DEFAULT 'content',
  status text NOT NULL DEFAULT 'open',
  impact integer NOT NULL DEFAULT 0,
  due_at timestamp,
  created_at timestamp NOT NULL,
  updated_at timestamp NOT NULL
);

CREATE INDEX IF NOT EXISTS action_item_project_status_idx
  ON action_item (project_id, status);

CREATE TABLE IF NOT EXISTS entity_fact (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES project (id) ON DELETE CASCADE,
  fact_type text NOT NULL,
  value text NOT NULL,
  source_url text,
  confidence integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active',
  observed_at timestamp NOT NULL,
  created_at timestamp NOT NULL,
  updated_at timestamp NOT NULL
);
CREATE INDEX IF NOT EXISTS entity_fact_project_type_idx ON entity_fact (project_id, fact_type);
CREATE INDEX IF NOT EXISTS entity_fact_project_status_idx ON entity_fact (project_id, status);

CREATE TABLE IF NOT EXISTS competitor (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES project (id) ON DELETE CASCADE,
  name text NOT NULL,
  domain text,
  mention_count integer NOT NULL DEFAULT 0,
  average_position integer,
  observed_at timestamp NOT NULL,
  created_at timestamp NOT NULL,
  updated_at timestamp NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS competitor_project_name_idx ON competitor (project_id, name);
CREATE INDEX IF NOT EXISTS competitor_project_idx ON competitor (project_id);

CREATE TABLE IF NOT EXISTS observation_context (
  id text PRIMARY KEY,
  prompt_run_id text NOT NULL REFERENCES prompt_run (id) ON DELETE CASCADE,
  provider text NOT NULL,
  model text,
  locale text,
  region text,
  search_enabled boolean,
  prompt_version text,
  metadata jsonb
);
CREATE INDEX IF NOT EXISTS observation_context_run_idx ON observation_context (prompt_run_id);

CREATE TABLE IF NOT EXISTS answer_claim (
  id text PRIMARY KEY,
  prompt_run_id text NOT NULL REFERENCES prompt_run (id) ON DELETE CASCADE,
  claim text NOT NULL,
  claim_type text NOT NULL DEFAULT 'general',
  sentiment text,
  supported boolean,
  confidence integer NOT NULL DEFAULT 0,
  source_url text,
  created_at timestamp NOT NULL
);
CREATE INDEX IF NOT EXISTS answer_claim_run_idx ON answer_claim (prompt_run_id);
CREATE INDEX IF NOT EXISTS answer_claim_support_idx ON answer_claim (prompt_run_id, supported);

CREATE TABLE IF NOT EXISTS source_profile (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES project (id) ON DELETE CASCADE,
  domain text NOT NULL,
  source_type text NOT NULL DEFAULT 'web',
  citation_count integer NOT NULL DEFAULT 0,
  model_coverage integer NOT NULL DEFAULT 0,
  authority integer NOT NULL DEFAULT 0,
  last_cited_at timestamp,
  updated_at timestamp NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS source_profile_project_domain_idx ON source_profile (project_id, domain);
CREATE INDEX IF NOT EXISTS source_profile_project_authority_idx ON source_profile (project_id, authority);

CREATE TABLE IF NOT EXISTS experiment (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES project (id) ON DELETE CASCADE,
  title text NOT NULL,
  hypothesis text,
  change_url text,
  status text NOT NULL DEFAULT 'planned',
  before_snapshot_id text REFERENCES visibility_snapshot (id) ON DELETE SET NULL,
  after_snapshot_id text REFERENCES visibility_snapshot (id) ON DELETE SET NULL,
  result text,
  confidence integer NOT NULL DEFAULT 0,
  started_at timestamp,
  completed_at timestamp,
  created_at timestamp NOT NULL,
  updated_at timestamp NOT NULL
);
CREATE INDEX IF NOT EXISTS experiment_project_status_idx ON experiment (project_id, status);
