# `email_signature` schema

Backs the Signature Generator at `/signature-generator` (see `src/app/signature-generator/README.md`).
It was ported from the standalone repo's `supabase/001_tables.sql`, `002_rls.sql` and
`004_seed.sql` (commit `f3e3289`), with these changes:

- `payload_app` **owns** the tables and the two functions. The intranet server connects as
  `payload_app` through a direct `pg` pool, so it doesn't go through RLS and doesn't need a
  service-role key or Exposed schemas.
- RLS stays **on with no policies**. The standalone policies and the functions that read a
  Supabase sign-in token (`my_staff`, `save_my_staff`, `my_admin_role`, `my_directory_id`,
  `is_admin`, `is_owner`, plus the older `my_directory_user`, `staff_directory`,
  `staff_directory_all`) are dropped.
- `anon`, `authenticated` and `service_role` get nothing. Only `payload_app` can run
  `staff_for_user` and `save_staff_for_user`.
- Every file is idempotent. On a fresh database it creates everything. On one that already has
  the standalone install (staging did), it changes ownership and grants and removes the leftovers.

Like `audit` and `cybersecurity_quiz`, this schema is **not** part of Payload's migrations. These
files are the checked-in record and are applied by hand.

## Layout

```
schema.sql      CREATE SCHEMA + schema grants
tables.sql      admins, brands, staff (FK → public.users), audit_log; owner, RLS, grants
functions.sql   staff_for_user, save_staff_for_user; drops the token-based functions
seed.sql        the 9 starting brands and the first owner (ON CONFLICT DO NOTHING)
2026-12-02-workspace-sync.sql   one-off: brand_id nullable, org_unit_path, synced_at (also in tables.sql)
```

`save_staff_for_user` is no longer called by the code (people don't save any more). It stays
until every environment runs the Workspace-sync build, then can be dropped.

## Applying

`payload_app` cannot create schemas, so this runs as `postgres`. Bundle the files in order:

```bash
D=supabase/database/schemas/email_signature
cat $D/schema.sql $D/tables.sql $D/functions.sql $D/seed.sql > /tmp/email-signature-schema.sql
```

- **Staging:** from a directory outside the repo (the CLI otherwise trips over `.env.local`):
  `npx supabase db query -f /tmp/email-signature-schema.sql --remote=mckqcwpnaouqrfnoxils`

## Applied

| Environment | State |
|---|---|
| Staging (`mckqcwpnaouqrfnoxils`) | Applied 2026-12-01 (in one transaction) on top of the standalone install. `payload_app` owns the 4 tables and 2 functions; 0 policies; 9 brands and the `ben@` owner kept. Read and `staff_for_user` verified as `payload_app`. `2026-12-02-workspace-sync.sql` applied 2026-12-02 as `payload_app` (table owner, so no `postgres` needed). |
