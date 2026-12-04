-- Database-backed RBAC. Existing accounts remain regular members.
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'member';
CREATE INDEX IF NOT EXISTS user_role_idx ON "user" (role);

-- Promote the initial platform administrator explicitly after deployment, for example:
-- UPDATE "user" SET role = 'admin' WHERE email = 'admin@example.com';
