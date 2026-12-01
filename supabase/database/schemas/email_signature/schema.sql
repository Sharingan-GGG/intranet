-- Signature Generator (/signature-generator). Idempotent: safe on a fresh database and on one
-- that already has the standalone repo's 001/002/004 (staging did).
CREATE SCHEMA IF NOT EXISTS email_signature AUTHORIZATION postgres;

COMMENT ON SCHEMA email_signature IS
  'Email signature generator: brands, staff signature details, admins, activity log. People live in public.users.';

-- payload_app is the role the intranet server connects as (src/lib/signature-generator/pg.ts).
-- It owns everything below, so it reads and writes without RLS getting in the way.
-- CREATE as well as USAGE: Postgres only lets a role own objects in a schema it can create in.
GRANT USAGE, CREATE ON SCHEMA email_signature TO payload_app;

-- Nothing else reaches this schema. The standalone app read it through the Data API as
-- `authenticated`; the intranet never queries from the browser.
REVOKE ALL ON SCHEMA email_signature FROM PUBLIC, anon, authenticated, service_role;
