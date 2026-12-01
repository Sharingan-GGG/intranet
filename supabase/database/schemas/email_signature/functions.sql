-- The two functions the intranet calls (src/lib/signature-generator/generatorData.ts and
-- accountActions.ts), plus removal of the standalone repo's Supabase-token functions.

-- 1. Remove the standalone-only functions. They read auth.jwt()/auth.uid(), which the intranet
--    doesn't use. The last three were in an earlier version of the standalone repo and are
--    still on staging.
DROP FUNCTION IF EXISTS email_signature.save_my_staff(text, text, text, text, text, text, text, text);
DROP FUNCTION IF EXISTS email_signature.my_staff();
DROP FUNCTION IF EXISTS email_signature.is_owner();
DROP FUNCTION IF EXISTS email_signature.is_admin();
DROP FUNCTION IF EXISTS email_signature.my_admin_role();
DROP FUNCTION IF EXISTS email_signature.my_directory_id();
DROP FUNCTION IF EXISTS email_signature.my_directory_user();
DROP FUNCTION IF EXISTS email_signature.staff_directory();
DROP FUNCTION IF EXISTS email_signature.staff_directory_all();

-- 2. staff_for_user(): one person's staff row (or nothing), given their public.users.id and
--    sign-in email. The first time, a row an admin created or imported for that email gets
--    linked to them.
--    Called by the intranet server with the SESSION user's id and email (never browser input).
create or replace function email_signature.staff_for_user(p_user_id varchar, p_email text)
returns setof email_signature.staff
language plpgsql volatile security definer set search_path = ''
as $$
declare
  mail text := lower(trim(coalesce(p_email, '')));
begin
  if p_user_id is null or not exists (select 1 from public.users where id = p_user_id) then
    return;
  end if;

  if mail <> '' and not exists (select 1 from email_signature.staff where user_id = p_user_id) then
    update email_signature.staff set user_id = p_user_id, updated_at = now()
    where user_id is null and email = mail;
  end if;

  return query select * from email_signature.staff where user_id = p_user_id limit 1;
end;
$$;

-- 3. save_staff_for_user(): saves one person's own details, creating their row on the first
--    save. Only these fields can change; email, user_id and active can't.
--    Called by the intranet server with the SESSION user's id and email.
create or replace function email_signature.save_staff_for_user(
  p_user_id varchar,
  p_email text,
  p_brand_id text,
  p_first_name text,
  p_last_name text,
  p_job_title text,
  p_phone text,
  p_direct_line text,
  p_hours text,
  p_photo_url text
)
returns email_signature.staff
language plpgsql volatile security definer set search_path = ''
as $$
declare
  mail text := lower(trim(coalesce(p_email, '')));
  me email_signature.staff;
begin
  if mail = '' then
    raise exception 'Please sign in first.' using errcode = '42501';
  end if;

  -- staff.user_id must point at an Intranet user (public.users)
  if p_user_id is null or not exists (select 1 from public.users where id = p_user_id) then
    raise exception 'Your Intranet account isn''t set up yet. Please contact an admin.' using errcode = '42501';
  end if;

  -- The app checks these too; checking here as well stops anyone calling this directly
  if coalesce(trim(p_first_name), '') = '' or coalesce(trim(p_last_name), '') = '' then
    raise exception 'First and last name are required.' using errcode = '22023';
  end if;
  if greatest(length(p_first_name), length(p_last_name), length(p_job_title), length(p_phone),
              length(p_direct_line), length(p_hours), length(p_photo_url)) > 200 then
    raise exception 'Each field can be at most 200 characters.' using errcode = '22023';
  end if;
  if coalesce(p_photo_url, '') <> '' and p_photo_url not like 'https://%' then
    raise exception 'The photo link must start with https://' using errcode = '22023';
  end if;

  select * into me from email_signature.staff_for_user(p_user_id, mail);

  if found then
    if not me.active then
      raise exception 'Your signature has been switched off. Please contact an admin.' using errcode = '42501';
    end if;
    update email_signature.staff set
      brand_id = p_brand_id,
      first_name = trim(p_first_name),
      last_name = trim(p_last_name),
      job_title = coalesce(trim(p_job_title), ''),
      phone = coalesce(trim(p_phone), ''),
      direct_line = coalesce(trim(p_direct_line), ''),
      hours = coalesce(trim(p_hours), ''),
      photo_url = coalesce(trim(p_photo_url), ''),
      updated_at = now()
    where id = me.id
    returning * into me;
  else
    insert into email_signature.staff (user_id, email, brand_id, first_name, last_name, job_title, phone, direct_line, hours, photo_url)
    values (p_user_id, mail, p_brand_id, trim(p_first_name), trim(p_last_name), coalesce(trim(p_job_title), ''),
            coalesce(trim(p_phone), ''), coalesce(trim(p_direct_line), ''), coalesce(trim(p_hours), ''),
            coalesce(trim(p_photo_url), ''))
    returning * into me;
  end if;

  insert into email_signature.audit_log (actor_email, action, entity, entity_id)
  values (mail, 'self-update', 'staff', me.id::text);

  return me;
end;
$$;

-- 4. These trust the id they're given, so only the intranet server may run them.
--    SECURITY DEFINER as payload_app, which owns public.users and the staff table.
ALTER FUNCTION email_signature.staff_for_user(varchar, text) OWNER TO payload_app;
ALTER FUNCTION email_signature.save_staff_for_user(varchar, text, text, text, text, text, text, text, text, text) OWNER TO payload_app;

REVOKE EXECUTE ON FUNCTION email_signature.staff_for_user(varchar, text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION email_signature.save_staff_for_user(varchar, text, text, text, text, text, text, text, text, text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION email_signature.staff_for_user(varchar, text) TO payload_app;
GRANT EXECUTE ON FUNCTION email_signature.save_staff_for_user(varchar, text, text, text, text, text, text, text, text, text) TO payload_app;
