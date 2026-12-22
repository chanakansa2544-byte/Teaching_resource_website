-- =====================================================================
-- Migration: 20261222000002_security_and_scale_hardening.sql
-- Project:   Teaching Resource Website (v3.0.0)
-- Purpose:   Close all Phase 0-5 Live DB & Adversarial Audit findings:
--   1. Revoke TRUNCATE/TRIGGER/REFERENCES from authenticated on
--      class_codes, roster, progress; revoke EXECUTE on handle_new_user()
--   2. Case-insensitive unique index on lower(roster.student_code)
--   3. Granular roster RLS policies (student-only mutations, no deleting
--      claimed rows, no inserting role='teacher')
--   4. BEFORE UPDATE trigger protecting claimed roster identity
--   5. Hardened teacher_release_student() checking profiles.role='student'
--      and refusing self-deletion
--   6. BEFORE UPDATE trigger on profiles protecting role and consent_at
--   7. BEFORE UPDATE OF email trigger on auth.users blocking @netlab.local
--      email change DoS
--   8. scores_insert_own restricted to kind='worksheet' AND max_score<=100
--   9. progress.data size limit (<= 65536 bytes)
--  10. teacher_latest_scores() RPC bypassing PostgREST 1,000-row cap
-- =====================================================================

-- 1) Least-privilege table & function grants
revoke all on public.class_codes, public.roster, public.progress from authenticated;
grant select, insert, update, delete on public.class_codes, public.roster, public.progress to authenticated;

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- 2) Case-insensitive uniqueness for student_code
create unique index if not exists roster_student_code_lower_uidx
  on public.roster (lower(student_code));

-- 3) Restrictive RLS policies on roster (AND-combined with roster_teacher_all)
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'roster' and policyname = 'roster_restrict_insert_student'
  ) then
    create policy "roster_restrict_insert_student" on public.roster
      as restrictive for insert to authenticated
      with check (role = 'student' and claimed_by is null and claimed_at is null);
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'roster' and policyname = 'roster_restrict_update_student'
  ) then
    create policy "roster_restrict_update_student" on public.roster
      as restrictive for update to authenticated
      using (role = 'student')
      with check (role = 'student');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'roster' and policyname = 'roster_restrict_delete_unclaimed_student'
  ) then
    create policy "roster_restrict_delete_unclaimed_student" on public.roster
      as restrictive for delete to authenticated
      using (role = 'student' and claimed_by is null);
  end if;
end;
$$;

-- 4) Protect claimed roster rows from identity/role/ownership desync
create or replace function public.protect_roster_claimed_identity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.claimed_by is not null
     and current_setting('app.releasing_student', true) is distinct from '1' then
    if new.student_code is distinct from old.student_code
       or new.role is distinct from old.role
       or new.claimed_by is distinct from old.claimed_by
       or new.claimed_at is distinct from old.claimed_at then
      raise exception 'cannot_modify_claimed_identity';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.protect_roster_claimed_identity() from public, anon, authenticated;

drop trigger if exists trg_protect_roster_claimed_identity on public.roster;
create trigger trg_protect_roster_claimed_identity
  before update on public.roster
  for each row execute function public.protect_roster_claimed_identity();

-- 5) Harden teacher_release_student(): verify profiles.role = 'student' & block self-delete
create or replace function public.teacher_release_student(p_student_code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_uid  uuid;
  v_profile_role text;
begin
  if not public.is_teacher() then
    raise exception 'forbidden';
  end if;

  select r.student_code, r.claimed_by, p.role
    into v_code, v_uid, v_profile_role
    from public.roster r
    left join public.profiles p on p.id = r.claimed_by
   where lower(r.student_code) = lower(trim(coalesce(p_student_code, '')))
     and r.role = 'student'
   for update of r;

  if v_code is null then
    return;
  end if;

  if v_uid is not null then
    if v_uid = (select auth.uid()) then
      raise exception 'cannot_release_self';
    end if;
    if v_profile_role is not null and v_profile_role <> 'student' then
      raise exception 'cannot_release_non_student';
    end if;
  end if;

  perform set_config('app.releasing_student', '1', true);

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

-- 6) Protect profiles.role (immutable) and profiles.consent_at (write-once once set)
create or replace function public.protect_profile_role_and_consent()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    raise exception 'cannot_modify_role';
  end if;
  if old.consent_at is not null and new.consent_at is distinct from old.consent_at then
    raise exception 'consent_already_recorded';
  end if;
  return new;
end;
$$;

revoke all on function public.protect_profile_role_and_consent() from public, anon, authenticated;

drop trigger if exists trg_protect_profile_role_and_consent on public.profiles;
create trigger trg_protect_profile_role_and_consent
  before update on public.profiles
  for each row execute function public.protect_profile_role_and_consent();

-- 7) Prevent @netlab.local email change DoS via auth.updateUser({ email })
create or replace function public.prevent_netlab_email_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is distinct from old.email
     and lower(coalesce(old.email, '')) like '%@netlab.local' then
    raise exception 'email_change_disabled';
  end if;
  return new;
end;
$$;

revoke all on function public.prevent_netlab_email_change() from public, anon, authenticated;

drop trigger if exists trg_prevent_netlab_email_change on auth.users;
create trigger trg_prevent_netlab_email_change
  before update of email on auth.users
  for each row execute function public.prevent_netlab_email_change();

-- 8) Restrict scores_insert_own to worksheet <= 100
alter policy "scores_insert_own" on public.scores
  with check (
    user_id = (select auth.uid())
    and kind = 'worksheet'
    and max_score <= 100
  );

-- 9) Enforce progress JSONB size limit (64 KB)
alter table public.progress
  drop constraint if exists progress_data_size_limit;
alter table public.progress
  add constraint progress_data_size_limit
  check (pg_column_size(data) <= 65536);

-- 10) Teacher-only latest score RPC (avoids PostgREST 1,000-row cap)
create or replace function public.teacher_latest_scores()
returns table (
  user_id uuid,
  week text,
  kind text,
  score numeric,
  max_score numeric,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_teacher() then
    raise exception 'forbidden';
  end if;

  return query
  select distinct on (s.user_id)
         s.user_id,
         s.week,
         s.kind,
         s.score,
         s.max_score,
         s.created_at
    from public.scores s
   order by s.user_id, s.created_at desc, s.id desc;
end;
$$;

revoke all on function public.teacher_latest_scores() from public, anon;
grant execute on function public.teacher_latest_scores() to authenticated;
