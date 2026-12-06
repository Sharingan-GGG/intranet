-- One-off: the Workspace sync columns (also in tables.sql, which stays the full record).
-- Additive and idempotent; the build deployed before the sync keeps working.
begin;
alter table email_signature.staff alter column brand_id drop not null;
alter table email_signature.staff add column if not exists org_unit_path text not null default '';
alter table email_signature.staff add column if not exists synced_at timestamptz;
commit;
