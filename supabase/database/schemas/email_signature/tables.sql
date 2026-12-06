-- The four tables. CREATE ... IF NOT EXISTS, so on staging (where the standalone 001 already
-- ran) this only changes ownership, RLS and grants.
-- 2. admins: who may sign in to the admin portal, and what they may do.
--    'owner' can delete staff and brands; 'editor' can do everything else.
-- -----------------------------------------------------------------------------
create table if not exists email_signature.admins (
  email       text        primary key,                -- always stored in lowercase
  role        text        not null default 'editor',
  created_at  timestamptz not null default now(),

  constraint admins_email_lowercase check (email = lower(email)),
  constraint admins_role_valid      check (role in ('owner', 'editor'))
);


-- -----------------------------------------------------------------------------
-- 3. brands: one row per brand.
-- -----------------------------------------------------------------------------
create table if not exists email_signature.brands (
  id          text        primary key,                -- slug: 'ctg', 'fbtc', 'rat-nz'
  name        text        not null,                   -- shown in drop-downs
  sort_order  integer     not null default 0,         -- order in the brand drop-down
  config      jsonb       not null,                   -- the full Brand object (src/lib/signature-generator/types.ts)
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  constraint brands_id_slug          check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint brands_config_is_object check (jsonb_typeof(config) = 'object')
);


-- -----------------------------------------------------------------------------
-- 4. staff: one row per person, with the details they saved in the generator.
-- -----------------------------------------------------------------------------
create table if not exists email_signature.staff (
  id           uuid        primary key default gen_random_uuid(),

  -- Who. The Intranet user's id (public.users.id, found by matching their sign-in email).
  -- varchar to match public.users.id (a foreign key needs the same type).
  -- Filled in automatically the first time they open the generator (staff_for_user() in functions.sql).
  -- Null = an admin added/imported them and they haven't opened it yet.
  user_id      varchar     unique,

  brand_id     text        not null,
  first_name   text        not null,
  last_name    text        not null,
  email        text        not null unique,           -- their SIGN-IN email, lowercase (used to link user_id)
  job_title    text        not null default '',
  department   text        not null default '',       -- for your records; not shown in the signature
  phone        text        not null default '',       -- office / main number
  direct_line  text        not null default '',       -- direct line ("D:" on airfare brands)
  hours        text        not null default '',       -- blank = use the brand's default hours
  photo_url    text        not null default '',
  active       boolean     not null default true,     -- false = can't open or save their signature
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  -- If the Intranet user is deleted, keep the signature details but drop the link.
  constraint staff_user_fk  foreign key (user_id)  references public.users (id) on delete set null,
  -- A brand that staff still use can't be deleted (the admin page shows a friendly message).
  constraint staff_brand_fk foreign key (brand_id) references email_signature.brands (id),
  constraint staff_email_lowercase check (email = lower(email))
);

create index if not exists staff_brand_idx on email_signature.staff (brand_id);

-- 2026-12-02: people are synced from Google Workspace (src/lib/signature-generator/workspace.ts).
-- Additive, so a build from before the sync keeps working against the same table.
--   brand_id      nullable: synced people have no brand; it's picked in the browser now
--   org_unit_path the Workspace OU, e.g. '/Consultants'
--   synced_at     last copied from Workspace (null = never)
-- Columns reused for Workspace values: phone = work phone (else mobile),
-- direct_line = Employee_Information.Second_Phone, hours = Working_Hours, photo_url = Photo,
-- active = not suspended and still in Workspace.
alter table email_signature.staff alter column brand_id drop not null;
alter table email_signature.staff add column if not exists org_unit_path text not null default '';
alter table email_signature.staff add column if not exists synced_at timestamptz;


-- -----------------------------------------------------------------------------
-- 5. audit_log: one row per change (admin portal changes and people saving their details).
--    Rows are never edited or deleted through the app.
-- -----------------------------------------------------------------------------
create table if not exists email_signature.audit_log (
  id           bigint      generated always as identity primary key,  -- 1, 2, 3...
  actor_email  text        not null,
  action       text        not null,                  -- e.g. 'create', 'self-update'
  entity       text        not null,                  -- e.g. 'staff', 'brand'
  entity_id    text,
  details      jsonb,
  created_at   timestamptz not null default now()
);

create index if not exists audit_log_created_idx on email_signature.audit_log (created_at desc);


-- -----------------------------------------------------------------------------
-- 6. Ownership and access.
--    payload_app owns the tables, so RLS (on, with no policies) never applies to it, while any
--    other role that somehow got a grant would see nothing. The standalone repo's policies were
--    written for Supabase sign-in tokens (auth.jwt()), which the intranet doesn't use.
-- -----------------------------------------------------------------------------
ALTER TABLE email_signature.admins    OWNER TO payload_app;
ALTER TABLE email_signature.brands    OWNER TO payload_app;
ALTER TABLE email_signature.staff     OWNER TO payload_app;
ALTER TABLE email_signature.audit_log OWNER TO payload_app;

ALTER TABLE email_signature.admins    ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_signature.brands    ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_signature.staff     ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_signature.audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Signed-in people read brands" ON email_signature.brands;
DROP POLICY IF EXISTS "Admins manage brands"         ON email_signature.brands;
DROP POLICY IF EXISTS "Admins manage staff"          ON email_signature.staff;
DROP POLICY IF EXISTS "Admins can read admins"       ON email_signature.admins;
DROP POLICY IF EXISTS "Owners manage admins"         ON email_signature.admins;
DROP POLICY IF EXISTS "Admins read the log"          ON email_signature.audit_log;
DROP POLICY IF EXISTS "Admins write the log"         ON email_signature.audit_log;

REVOKE ALL ON ALL TABLES    IN SCHEMA email_signature FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA email_signature FROM PUBLIC, anon, authenticated, service_role;
