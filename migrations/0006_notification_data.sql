ALTER TABLE notification
  ADD COLUMN IF NOT EXISTS data jsonb;
