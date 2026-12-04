-- Normalized platform RBAC. The legacy user.role column is retained for
-- Better Auth compatibility; user_role is the canonical assignment table.

CREATE TABLE IF NOT EXISTS role (
  id text PRIMARY KEY,
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  description text,
  is_system boolean NOT NULL DEFAULT false,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS role_name_idx ON role (name);

CREATE TABLE IF NOT EXISTS menu (
  id text PRIMARY KEY,
  parent_id text REFERENCES menu (id) ON DELETE SET NULL,
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  path text,
  icon text,
  type text NOT NULL DEFAULT 'menu',
  sort integer NOT NULL DEFAULT 0,
  visible boolean NOT NULL DEFAULT true,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS menu_parent_sort_idx ON menu (parent_id, sort);

CREATE TABLE IF NOT EXISTS permission (
  id text PRIMARY KEY,
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  description text,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS permission_name_idx ON permission (name);

CREATE TABLE IF NOT EXISTS user_role (
  user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  role_id text NOT NULL REFERENCES role (id) ON DELETE CASCADE,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, role_id)
);
CREATE INDEX IF NOT EXISTS user_role_role_id_idx ON user_role (role_id);

CREATE TABLE IF NOT EXISTS role_menu (
  role_id text NOT NULL REFERENCES role (id) ON DELETE CASCADE,
  menu_id text NOT NULL REFERENCES menu (id) ON DELETE CASCADE,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (role_id, menu_id)
);
CREATE INDEX IF NOT EXISTS role_menu_menu_id_idx ON role_menu (menu_id);

CREATE TABLE IF NOT EXISTS role_permission (
  role_id text NOT NULL REFERENCES role (id) ON DELETE CASCADE,
  permission_id text NOT NULL REFERENCES permission (id) ON DELETE CASCADE,
  created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (role_id, permission_id)
);
CREATE INDEX IF NOT EXISTS role_permission_permission_id_idx ON role_permission (permission_id);

-- Baseline roles and permissions are deterministic so this migration is
-- idempotent and can safely run against an existing installation.
INSERT INTO role (id, name, code, description, is_system)
VALUES
  ('role-admin', 'Administrator', 'admin', 'Full platform access', true),
  ('role-member', 'Member', 'member', 'Standard platform access', true)
ON CONFLICT (code) DO NOTHING;

INSERT INTO permission (id, name, code, description)
VALUES
  ('permission-platform-admin', 'Platform administration', 'platform:admin', 'Manage platform-wide resources'),
  ('permission-workspace-read', 'Read workspaces', 'workspace:read', 'View workspaces and projects'),
  ('permission-workspace-write', 'Manage workspaces', 'workspace:write', 'Create and edit workspaces and projects')
ON CONFLICT (code) DO NOTHING;

INSERT INTO user_role (user_id, role_id)
SELECT u.id, CASE WHEN u.role = 'admin' THEN 'role-admin' ELSE 'role-member' END
FROM "user" u
ON CONFLICT (user_id, role_id) DO NOTHING;

INSERT INTO role_permission (role_id, permission_id)
SELECT 'role-admin', id FROM permission
ON CONFLICT (role_id, permission_id) DO NOTHING;
INSERT INTO role_permission (role_id, permission_id)
SELECT 'role-member', id FROM permission WHERE code IN ('workspace:read', 'workspace:write')
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO menu (id, name, code, path, type, sort)
VALUES
  ('menu-dashboard', 'Dashboard', 'dashboard', '/dashboard', 'menu', 10),
  ('menu-prompts', 'Prompt Universe', 'prompts', '/dashboard?tab=prompts', 'menu', 20),
  ('menu-experiments', 'Experiments', 'experiments', '/dashboard?tab=experiments', 'menu', 30),
  ('menu-citations', 'Citation Influence', 'citations', '/dashboard?tab=citations', 'menu', 40),
  ('menu-admin', 'Administration', 'admin', '/dashboard?tab=admin', 'menu', 90)
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_menu (role_id, menu_id)
SELECT r.id, m.id
FROM role r
JOIN menu m ON (r.code = 'admin' OR m.code <> 'admin')
WHERE r.code IN ('admin', 'member')
ON CONFLICT (role_id, menu_id) DO NOTHING;
