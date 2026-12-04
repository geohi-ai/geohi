ALTER TABLE project RENAME TO brand;
ALTER TABLE brand ADD COLUMN owner_id text;
UPDATE brand
SET owner_id = workspace.owner_id
FROM workspace
WHERE brand.workspace_id = workspace.id;
ALTER TABLE brand ALTER COLUMN owner_id SET NOT NULL;
ALTER TABLE brand ADD CONSTRAINT brand_owner_id_user_id_fk
  FOREIGN KEY (owner_id) REFERENCES "user" (id) ON DELETE CASCADE;
ALTER TABLE brand DROP COLUMN workspace_id;
DROP INDEX IF EXISTS project_workspace_id_idx;
CREATE INDEX brand_owner_id_idx ON brand (owner_id);

DO $$
DECLARE
  item record;
BEGIN
  FOR item IN
    SELECT table_name
    FROM information_schema.columns
    WHERE table_schema = current_schema() AND column_name = 'project_id'
  LOOP
    EXECUTE format('ALTER TABLE %I RENAME COLUMN project_id TO brand_id', item.table_name);
  END LOOP;

  FOR item IN
    SELECT relation.relname AS table_name, constraint_row.conname AS constraint_name
    FROM pg_constraint constraint_row
    JOIN pg_class relation ON relation.oid = constraint_row.conrelid
    JOIN pg_namespace namespace ON namespace.oid = relation.relnamespace
    WHERE namespace.nspname = current_schema() AND constraint_row.conname LIKE '%project%'
  LOOP
    EXECUTE format('ALTER TABLE %I RENAME CONSTRAINT %I TO %I', item.table_name, item.constraint_name, replace(item.constraint_name, 'project', 'brand'));
  END LOOP;

  FOR item IN
    SELECT indexname FROM pg_indexes
    WHERE schemaname = current_schema() AND indexname LIKE '%project%'
  LOOP
    EXECUTE format('ALTER INDEX %I RENAME TO %I', item.indexname, replace(item.indexname, 'project', 'brand'));
  END LOOP;
END $$;

UPDATE notification
SET data = (data - 'projectId') || jsonb_build_object('brandId', data->'projectId')
WHERE data ? 'projectId';

DROP TABLE IF EXISTS workspace_invitation;
DROP TABLE IF EXISTS workspace_member;
DROP TABLE IF EXISTS workspace;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'free';
