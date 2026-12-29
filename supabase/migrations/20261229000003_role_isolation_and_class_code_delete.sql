-- =====================================================================
-- Migration: 20261229000003_role_isolation_and_class_code_delete.sql
-- Project:   Teaching Resource Website (v3.0.0)
-- Purpose:   Role Isolation, Teacher Class-Code Delete RPCs & DB Hygiene
--   1. public.teacher_delete_class_code(p_code text)
--      - Teacher-only RPC to safely delete unused/test class codes while
--        blocking active teacher/staff class codes and returning student
--        roster impact counts (zero cascade to existing accounts/scores).
--   2. public.teacher_cleanup_inactive_class_codes()
--      - Teacher-only bulk cleanup of deactivated non-teacher class codes.
--   3. DB-level isolation of teacher personal progress & worksheet scores:
--      - Remove stale teacher rows from public.progress.
--      - Replace progress_own_all with student-only write policies
--        (not public.is_teacher()) while preserving progress_teacher_read.
--      - Restrict scores_insert_own with (not public.is_teacher()).
--   4. Security Advisor hygiene:
--      - Revoke EXECUTE on public.rls_auto_enable() from public, anon, authenticated.
--
-- IMPORTANT NOTES:
--   - Contains NO real student PII, NO real class codes, and NO exam items.
--   - Rollback SQL (DEV/TEST only — review before running on Production):
--       drop function if exists public.teacher_delete_class_code(text);
--       drop function if exists public.teacher_cleanup_inactive_class_codes();
--       drop policy if exists "progress_select_own" on public.progress;
--       drop policy if exists "progress_insert_student_own" on public.progress;
--       drop policy if exists "progress_update_student_own" on public.progress;
--       drop policy if exists "progress_delete_student_own" on public.progress;
--       create policy "progress_own_all" on public.progress
--         for all to authenticated
--         using (user_id = auth.uid()) with check (user_id = auth.uid());
--       alter policy "scores_insert_own" on public.scores
--         with check (
--           user_id = (select auth.uid())
--           and kind = 'worksheet'
--           and max_score <= 100
--         );
-- =====================================================================

-- 1) Teacher Class-Code Delete RPC
create or replace function public.teacher_delete_class_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code        text;
  v_row         record;
  v_has_teacher boolean := false;
  v_total       integer := 0;
  v_claimed     integer := 0;
begin
  if not public.is_teacher() then
    raise exception 'forbidden';
  end if;

  v_code := upper(trim(coalesce(p_code, '')));
  if v_code = '' then
    raise exception 'invalid_class_code';
  end if;

  select code, class_name, active
    into v_row
    from public.class_codes
   where code = v_code
   for update;

  if not found then
    raise exception 'class_code_not_found';
  end if;

  v_has_teacher := exists (
    select 1
      from public.roster
     where class_name = v_row.class_name
       and role = 'teacher'
  );

  if v_row.active and v_has_teacher then
    raise exception 'cannot_delete_active_teacher_class_code';
  end if;

  select count(*)::integer,
         count(claimed_by)::integer
    into v_total, v_claimed
    from public.roster
   where class_name = v_row.class_name
     and role = 'student';

  delete from public.class_codes
   where code = v_code;

  return jsonb_build_object(
    'ok', true,
    'deleted_code', v_row.code,
    'class_name', v_row.class_name,
    'was_active', v_row.active,
    'has_teacher_roster', v_has_teacher,
    'roster_student_count', v_total,
    'claimed_student_count', v_claimed
  );
end;
$$;

revoke all on function public.teacher_delete_class_code(text) from public, anon;
grant execute on function public.teacher_delete_class_code(text) to authenticated;

-- 2) Safe Inactive Class-Code Cleanup RPC (excludes active & teacher-class codes)
create or replace function public.teacher_cleanup_inactive_class_codes()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
  v_codes jsonb := '[]'::jsonb;
begin
  if not public.is_teacher() then
    raise exception 'forbidden';
  end if;

  with deleted as (
    delete from public.class_codes cc
     where cc.active = false
       and not exists (
         select 1
           from public.roster r
          where r.class_name = cc.class_name
            and r.role = 'teacher'
       )
    returning cc.code
  )
  select count(*)::integer,
         coalesce(jsonb_agg(d.code order by d.code), '[]'::jsonb)
    into v_count, v_codes
    from deleted d;

  return jsonb_build_object(
    'ok', true,
    'deleted_count', v_count,
    'deleted_codes', v_codes
  );
end;
$$;

revoke all on function public.teacher_cleanup_inactive_class_codes() from public, anon;
grant execute on function public.teacher_cleanup_inactive_class_codes() to authenticated;

-- 3) DB-Level Isolation of Teacher Personal Progress & Worksheet Scores
delete from public.progress
 where user_id in (
   select id
     from public.profiles
    where role = 'teacher'
 );

drop policy if exists "progress_own_all" on public.progress;
drop policy if exists "progress_select_own" on public.progress;
drop policy if exists "progress_insert_student_own" on public.progress;
drop policy if exists "progress_update_student_own" on public.progress;
drop policy if exists "progress_delete_student_own" on public.progress;

create policy "progress_select_own" on public.progress
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "progress_insert_student_own" on public.progress
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and not public.is_teacher()
  );

create policy "progress_update_student_own" on public.progress
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and not public.is_teacher()
  )
  with check (
    user_id = (select auth.uid())
    and not public.is_teacher()
  );

create policy "progress_delete_student_own" on public.progress
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    and not public.is_teacher()
  );

alter policy "scores_insert_own" on public.scores
  with check (
    user_id = (select auth.uid())
    and not public.is_teacher()
    and kind = 'worksheet'
    and max_score <= 100
  );

-- 4) Security Advisor Hygiene: prevent anon/authenticated execution of event-trigger helper
do $$
begin
  if exists (
    select 1
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname = 'rls_auto_enable'
       and pg_get_function_identity_arguments(p.oid) = ''
  ) then
    revoke all on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;
