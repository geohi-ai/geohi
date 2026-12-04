ALTER TABLE activation_code ADD COLUMN IF NOT EXISTS first_used_at timestamp;

CREATE INDEX IF NOT EXISTS activation_code_created_idx ON activation_code (created_at, id);
