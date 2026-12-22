-- =====================================================================
-- Migration: 20261222000001_harden_triggers_and_release_rpc.sql
-- Project:   Teaching Resource Website (v3.0.0)
-- Purpose:   Address Phase 0 security & correctness audit findings:
--              1) handle_new_user(): use IS DISTINCT FROM for NULL-safe
--                 @netlab.local email verification.
--              2) teacher_release_student(): case-insensitive student_code
--                 lookup and clear roster.claimed_at on release.
--              3) is_teacher(): explicit EXECUTE revoke from PUBLIC/anon.
-- Status:    DRAFT / PENDING APPLY & CODEX REVIEW
-- =====================================================================

-- 1) Harden handle_new_user(): NULL-safe email check via IS DISTINCT FROM
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  v_code  text := upper(trim(coalesce(new.raw_user_meta_data->>'class_code','')));
  v_sid   text := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'student_code',''), '\s', '', 'g'));
  v_class text;
  r       public.roster%rowtype;
begin
  select class_name into v_class
  from public.class_codes where code = v_code and active;
  if v_class is null then raise exception 'invalid_class_code'; end if;

  if lower(new.email) is distinct from (v_sid || '@netlab.local') then
    raise exception 'email_mismatch';
  end if;

  select * into r from public.roster
  where lower(student_code) = v_sid and class_name = v_class
  for update;
  if not found then raise exception 'not_in_roster'; end if;
  if r.claimed_by is not null then raise exception 'already_claimed'; end if;

  insert into public.profiles (id, role) values (new.id, r.role);
  update public.roster
     set claimed_by = new.id, claimed_at = now()
   where student_code = r.student_code;
  return new;
end;
$$;

-- 2) Harden teacher_release_student(): case-insensitive match + clear claimed_at
create or replace function public.teacher_release_student(p_student_code text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  v_code text;
  v_uid  uuid;
begin
  if not public.is_teacher() then raise exception 'forbidden'; end if;
  select student_code, claimed_by into v_code, v_uid
    from public.roster
   where lower(student_code) = lower(trim(coalesce(p_student_code, '')))
     and role = 'student'
   for update;
  if v_code is null then return; end if;
  update public.roster
     set claimed_by = null, claimed_at = null
   where student_code = v_code;
  if v_uid is not null then
    delete from auth.users where id = v_uid;
  end if;
end;
$$;
revoke all on function public.teacher_release_student(text) from public, anon;
grant execute on function public.teacher_release_student(text) to authenticated;

-- 3) Explicit EXECUTE restriction on is_teacher()
revoke all on function public.is_teacher() from public, anon;
grant execute on function public.is_teacher() to authenticated;
