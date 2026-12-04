BEGIN;

CREATE TABLE IF NOT EXISTS captures (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  query TEXT NOT NULL,
  request JSONB NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('queued','active','completed','failed')),
  result JSONB,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS captures_provider_created_idx ON captures (provider, created_at DESC);

CREATE TABLE IF NOT EXISTS content_optimization_draft (
  id TEXT PRIMARY KEY,
  brand_id TEXT NOT NULL REFERENCES brand(id) ON DELETE CASCADE,
  prompt_id TEXT NOT NULL REFERENCES prompt(id) ON DELETE CASCADE,
  target_website TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  optimized_prompt TEXT NOT NULL,
  locale TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS content_optimization_brand_created_idx
  ON content_optimization_draft (brand_id, created_at DESC);

-- Preserve earlier drafts while moving generation from target sites to prompts.
ALTER TABLE content_optimization_draft
  ALTER COLUMN target_website DROP NOT NULL,
  ALTER COLUMN optimized_prompt DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS research JSONB NOT NULL DEFAULT '{}'::jsonb;

-- General article drafts do not require a GEO prompt.
ALTER TABLE content_optimization_draft ALTER COLUMN prompt_id DROP NOT NULL;

CREATE TABLE IF NOT EXISTS collection_schedule (
  id TEXT PRIMARY KEY,
  brand_id TEXT NOT NULL REFERENCES brand(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
  run_time TEXT NOT NULL,
  weekday TEXT NOT NULL,
  timezone TEXT NOT NULL,
  member_id TEXT NOT NULL,
  provider_ids TEXT[] NOT NULL,
  prompt_scope TEXT NOT NULL CHECK (prompt_scope IN ('tracked', 'all')),
  enabled BOOLEAN NOT NULL DEFAULT true,
  next_run TIMESTAMPTZ,
  last_job_id TEXT REFERENCES captures(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS collection_schedule_brand_idx
  ON collection_schedule (brand_id, created_at DESC);
CREATE INDEX IF NOT EXISTS collection_schedule_due_idx
  ON collection_schedule (next_run) WHERE enabled;

ALTER TABLE captures ADD COLUMN IF NOT EXISTS dispatch_pending BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS captures_dispatch_pending_idx
  ON captures (created_at, id) WHERE dispatch_pending;

ALTER TABLE captures ADD COLUMN IF NOT EXISTS progress JSONB;

-- A legacy worker may have written results before updating its queue status.
UPDATE captures c
SET status='completed', dispatch_pending=false, error=NULL, updated_at=now()
FROM collection_capture r
WHERE c.id=r.id AND c.query=r.brand_id
  AND c.status IN ('queued', 'active')
  AND c.provider IN ('brand-collection', 'project-collection');

-- The PostgreSQL queue can continue brand jobs from the legacy Redis queue.
UPDATE captures
SET dispatch_pending=true
WHERE status IN ('queued', 'active') AND NOT dispatch_pending
  AND provider IN ('brand-collection', 'project-collection');

COMMIT;
