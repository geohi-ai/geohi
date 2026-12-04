CREATE TABLE IF NOT EXISTS collection_capture (
  id text PRIMARY KEY,
  project_id text NOT NULL REFERENCES project (id) ON DELETE CASCADE,
  captured_at timestamp NOT NULL,
  created_at timestamp NOT NULL
);
CREATE INDEX IF NOT EXISTS collection_capture_project_captured_idx
  ON collection_capture (project_id, captured_at);

ALTER TABLE prompt_run
  ADD COLUMN IF NOT EXISTS collection_id text REFERENCES collection_capture (id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS prompt_run_collection_idx ON prompt_run (collection_id);

ALTER TABLE visibility_snapshot
  ADD COLUMN IF NOT EXISTS collection_id text REFERENCES collection_capture (id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS visibility_snapshot_collection_idx ON visibility_snapshot (collection_id);

CREATE TABLE IF NOT EXISTS competitor_observation (
  id text PRIMARY KEY,
  collection_id text NOT NULL REFERENCES collection_capture (id) ON DELETE CASCADE,
  name text NOT NULL,
  domain text,
  mention_count integer NOT NULL DEFAULT 0,
  average_position integer,
  observed_at timestamp NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS competitor_observation_collection_name_idx
  ON competitor_observation (collection_id, name);
CREATE INDEX IF NOT EXISTS competitor_observation_collection_mentions_idx
  ON competitor_observation (collection_id, mention_count);

DELETE FROM menu WHERE code = 'experiments';
INSERT INTO menu (id, name, code, path, type, sort)
VALUES ('menu-competitors', 'Competitor Comparison', 'competitors', '/dashboard?tab=competitors', 'menu', 30)
ON CONFLICT (code) DO NOTHING;
INSERT INTO role_menu (role_id, menu_id)
SELECT role.id, menu.id
FROM role CROSS JOIN menu
WHERE role.code IN ('admin', 'member') AND menu.code = 'competitors'
ON CONFLICT (role_id, menu_id) DO NOTHING;

DO $$
BEGIN
  IF to_regclass('experiment') IS NOT NULL AND to_regclass('archived_experiment') IS NULL THEN
    ALTER TABLE experiment RENAME TO archived_experiment;
  END IF;
  IF to_regclass('experiment_project_status_idx') IS NOT NULL
    AND to_regclass('archived_experiment_project_status_idx') IS NULL THEN
    ALTER INDEX experiment_project_status_idx RENAME TO archived_experiment_project_status_idx;
  END IF;
END $$;
