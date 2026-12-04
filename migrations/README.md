# PostgreSQL migrations

The initial migration includes the Better Auth tables (`user`, `session`,
`account`, and `verification`) followed by the GeoHi brand and GEO data
tables.

Apply `migrations/0010_registration_activation.sql` to add activation codes and
the registration setting. The activation requirement defaults to off.
Apply `migrations/0011_activation_code_usage.sql` to record the first
successful registration for each activation code. Registrations before
this migration did not store the code used.

From a PostgreSQL client:

```sh
psql "$DATABASE_URL" -f migrations/0000_initial.sql
```

For a new local database, connect to a maintenance database as an administrator
and run `migrations/create-database.sql` first. `CREATE DATABASE` must be run
outside a transaction and cannot be executed after connecting to `geohi`.

The application uses text IDs because Better Auth generates IDs in the adapter.
Timestamps intentionally match the existing Drizzle schema (`timestamp` without
timezone); send UTC values from the application.

Apply `migrations/0001_rbac.sql` after the initial schema, then
`migrations/0002_rbac_tables.sql` to create normalized RBAC tables. The latter
adds `role`, `menu`, `permission`, `user_role`, `role_menu`, and
`role_permission`, and backfills each existing user to the matching system role.
After the existing migrations through `0005_waiting_list_without_verification.sql`,
apply `migrations/0006_notification_data.sql` to store structured links from
collection-complete notifications to their result runs.
Apply `migrations/0007_waiting_list_consent.sql` to add an optional consent
timestamp for early-access email sign-ups. Existing rows remain without a
consent timestamp; new submissions must explicitly consent.
After `migrations/0008_competitor_comparison.sql`, apply
`migrations/0009_brands_without_workspaces.sql` to move each existing
brand to its owner's account, rename GEO table relationships from projects to
brands, retain plan cadence on the account, and remove workspace and invitation
tables.
Apply `migrations/0012_user_ban.sql` to add the account ban status used by the
administrator user directory.

Apply `migrations/0013_nuxt_collection_and_drafts.sql` before starting the
updated GeoHi server. For an upgrade from separate data services, stop the
old scheduler and worker before applying this migration. Use the same
PostgreSQL database so the existing drafts, schedules, and captures are
available to GeoHi after the upgrade. Start the GeoHi Node server to process
pending brand collections and scheduled jobs.
