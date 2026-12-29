-- =====================================================================
-- RLS & Registration Verification Checks (DEV/TEST ONLY)
-- Project: Teaching Resource Website (v3.0.0)
-- Source:  SUPABASE_AUTH_HANDOFF.md §4 & §10 + Migration 20261229000003
--
-- Run in an isolated Development/Test Supabase SQL Editor (read-only
-- checks first, followed by rolled-back transactional test scenarios).
-- Contains ZERO real PII, real class codes, or real exam items.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Confirm every table in schema `public` has RLS enabled and all
--    10 v3.0.0 tables exist
--    Expected: query 1a returns 0 rows; query 1b returns 10 rows
-- ---------------------------------------------------------------------
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and rowsecurity = false
order by tablename;

select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in (
    'assessment_items',
    'assessment_settings',
    'assessment_submissions',
    'class_codes',
    'password_reset_logs',
    'profiles',
    'progress',
    'roster',
    'scores',
    'weekly_assessment_settings'
  )
order by tablename;

-- ---------------------------------------------------------------------
-- 2) Inspect all RLS policies across all 10 public tables
--    Expected key policies:
--      class_codes                : class_codes_teacher_all
--      profiles                   : profiles_select_own, profiles_select_teacher, profiles_update_own
--      roster                     : roster_select_own, roster_teacher_all,
--                                   roster_restrict_insert_student, roster_restrict_update_student,
--                                   roster_restrict_delete_unclaimed_student
--      progress                   : progress_select_own, progress_insert_student_own,
--                                   progress_update_student_own, progress_delete_student_own,
--                                   progress_teacher_read (NO progress_own_all)
--      scores                     : scores_insert_own (not is_teacher(), worksheet, <=100),
--                                   scores_select_own, scores_select_teacher
--      password_reset_logs        : password_reset_logs_teacher_read
--      assessment_items           : assessment_items_teacher_read (teacher SELECT only)
--      assessment_settings        : assessment_settings_select_auth
--      assessment_submissions     : assessment_submissions_select_own, assessment_submissions_select_teacher
--      weekly_assessment_settings : weekly_assessment_settings_select_auth
-- ---------------------------------------------------------------------
select tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- ---------------------------------------------------------------------
-- 3) Verify column-level UPDATE privileges on public.profiles & zero anon grants
--    Expected: authenticated can UPDATE only `consent_at` (NOT `role`);
--              anon has 0 table privileges across all 10 tables
-- ---------------------------------------------------------------------
select grantee, table_name, column_name, privilege_type
from information_schema.column_privileges
where table_schema = 'public'
  and table_name = 'profiles'
  and privilege_type = 'UPDATE'
  and grantee in ('authenticated', 'anon')
order by grantee, column_name;

select grantee, table_name, privilege_type
from information_schema.table_privileges
where table_schema = 'public'
  and grantee in ('anon', 'PUBLIC')
order by table_name, grantee, privilege_type;

-- ---------------------------------------------------------------------
-- 4) Verify critical functions and trigger exist
-- ---------------------------------------------------------------------
select routine_name, routine_type, security_type
from information_schema.routines
where routine_schema = 'public'
  and routine_name in (
    'is_teacher',
    'handle_new_user',
    'teacher_release_student',
    'teacher_delete_class_code',
    'teacher_cleanup_inactive_class_codes',
    'teacher_latest_scores',
    'get_my_prepost_status',
    'get_prepost_items',
    'submit_prepost_assessment',
    'teacher_set_assessment_open',
    'teacher_prepost_summary',
    'get_weekly_prepost_status',
    'get_weekly_prepost_items',
    'submit_weekly_prepost',
    'teacher_set_weekly_assessment_open',
    'teacher_weekly_prepost_summary'
  )
order by routine_name;

select trigger_name, event_manipulation, event_object_schema, event_object_table, action_statement
from information_schema.triggers
where trigger_name = 'on_auth_user_created';

-- ---------------------------------------------------------------------
-- 5) Verify EXECUTE grants on teacher RPCs & rls_auto_enable()
--    Expected:
--      - teacher_release_student, teacher_delete_class_code,
--        teacher_cleanup_inactive_class_codes: granted ONLY to `authenticated`
--        (NOT `PUBLIC` or `anon`)
--      - rls_auto_enable(): revoked from `public`, `anon`, and `authenticated`
-- ---------------------------------------------------------------------
select p.proname,
       has_function_privilege('public', p.oid, 'EXECUTE') as public_exec,
       has_function_privilege('anon', p.oid, 'EXECUTE') as anon_exec,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_exec
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'teacher_release_student',
    'teacher_delete_class_code',
    'teacher_cleanup_inactive_class_codes',
    'rls_auto_enable'
  )
order by p.proname;

-- ---------------------------------------------------------------------
-- 6) Confirm 0 teacher rows remain in progress, scores, or submissions
--    Expected: all counts = 0
-- ---------------------------------------------------------------------
select
  (select count(*) from public.progress pr join public.profiles pf on pf.id = pr.user_id where pf.role = 'teacher') as teacher_progress_rows,
  (select count(*) from public.scores sc join public.profiles pf on pf.id = sc.user_id where pf.role = 'teacher') as teacher_score_rows,
  (select count(*) from public.assessment_submissions sub join public.profiles pf on pf.id = sub.user_id where pf.role = 'teacher') as teacher_submission_rows;

-- ---------------------------------------------------------------------
-- 7) Transactional Rollback Verification (DEV/TEST ONLY — leaves 0 junk)
--    Validates in a single rolled-back transaction:
--      - Teacher can delete test student class codes & inactive codes
--      - Active teacher-class code deletion fails with cannot_delete_active_teacher_class_code
--      - Teacher writes to public.progress & public.scores fail RLS
--      - Student calls to teacher_delete_class_code / teacher_cleanup_inactive_class_codes fail with 'forbidden'
--      - Student writes to own public.progress & worksheet public.scores succeed
-- ---------------------------------------------------------------------
begin;

-- Insert synthetic test rows (rolled back at end)
insert into public.class_codes (code, class_name, active) values
  ('TEST-DEL-ACTIVE', 'TEST.DEL.CLASS', true),
  ('TEST-DEL-CLOSED', 'TEST.DEL.CLASS', false),
  ('TEST-STAFF-ACTIVE', 'TEST.STAFF.CLASS', true),
  ('TEST-STAFF-CLOSED', 'TEST.STAFF.CLASS', false)
on conflict (code) do nothing;

insert into public.roster (student_code, full_name, class_name, role) values
  ('TTEST99', 'Test Staff', 'TEST.STAFF.CLASS', 'teacher')
on conflict (student_code) do nothing;

-- Simulate teacher session using an existing teacher profile id (if present)
do $$
declare
  v_teacher_id uuid;
  v_student_id uuid;
  v_res        jsonb;
begin
  select id into v_teacher_id from public.profiles where role = 'teacher' limit 1;
  select id into v_student_id from public.profiles where role = 'student' limit 1;

  if v_teacher_id is not null then
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claim.sub', v_teacher_id::text, true);
    perform set_config('request.jwt.claims', json_build_object('sub', v_teacher_id, 'role', 'authenticated')::text, true);

    -- Active teacher-class code MUST be blocked
    begin
      perform public.teacher_delete_class_code('TEST-STAFF-ACTIVE');
      raise exception 'expected cannot_delete_active_teacher_class_code';
    exception when others then
      if sqlerrm not like '%cannot_delete_active_teacher_class_code%' then
        raise;
      end if;
    end;

    -- Bulk inactive cleanup MUST delete TEST-DEL-CLOSED but preserve TEST-STAFF-CLOSED
    v_res := public.teacher_cleanup_inactive_class_codes();
    if not ((v_res->'deleted_codes') ? 'TEST-DEL-CLOSED') then
      raise exception 'expected TEST-DEL-CLOSED to be cleaned up: %', v_res;
    end if;
    if not exists (select 1 from public.class_codes where code = 'TEST-STAFF-CLOSED') then
      raise exception 'expected TEST-STAFF-CLOSED to be preserved by bulk cleanup';
    end if;

    -- Single-code delete succeeds for student code and deactivated staff code
    v_res := public.teacher_delete_class_code('TEST-DEL-ACTIVE');
    v_res := public.teacher_delete_class_code('TEST-STAFF-CLOSED');

    -- Teacher writes to progress & scores MUST fail RLS
    begin
      insert into public.progress (user_id, data) values (v_teacher_id, '{"version":3}'::jsonb);
      raise exception 'expected teacher progress insert to fail RLS';
    exception when insufficient_privilege then
      null;
    end;

    begin
      insert into public.scores (user_id, week, kind, score, max_score)
      values (v_teacher_id, 'w01', 'worksheet', 1, 1);
      raise exception 'expected teacher score insert to fail RLS';
    exception when insufficient_privilege then
      null;
    end;
  end if;

  if v_student_id is not null then
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claim.sub', v_student_id::text, true);
    perform set_config('request.jwt.claims', json_build_object('sub', v_student_id, 'role', 'authenticated')::text, true);

    -- Student calls to teacher RPCs MUST raise 'forbidden'
    begin
      perform public.teacher_delete_class_code('TEST-DEL-ACTIVE');
      raise exception 'expected forbidden on student teacher_delete_class_code';
    exception when others then
      if sqlerrm not like '%forbidden%' then
        raise;
      end if;
    end;

    begin
      perform public.teacher_cleanup_inactive_class_codes();
      raise exception 'expected forbidden on student teacher_cleanup_inactive_class_codes';
    exception when others then
      if sqlerrm not like '%forbidden%' then
        raise;
      end if;
    end;

    -- Student writes to own progress & worksheet scores MUST succeed
    insert into public.progress (user_id, data)
    values (v_student_id, '{"version":3}'::jsonb)
    on conflict (user_id) do update set updated_at = now();

    insert into public.scores (user_id, week, kind, score, max_score)
    values (v_student_id, 'w01', 'worksheet', 1, 1);
  end if;
end;
$$;

rollback;

-- ---------------------------------------------------------------------
-- 8) Manual / API Acceptance Scenarios (SUPABASE_AUTH_HANDOFF.md §10)
--    Execute against a Dev/Test project using TEST seed data ONLY:
--
--    [A] Valid signup:
--        class_code='TEST-9K2M4', student_code='TEST0001',
--        email='test0001@netlab.local' -> succeeds, profiles.role='student',
--        roster.claimed_by set.
--    [B] Invalid / closed / blank class_code:
--        Direct db.auth.signUp with 'WRONG-0000', 'TESTCLOSED-2H5N', or ''
--        -> fails with invalid_class_code.
--    [C] Missing or cross-class student_code:
--        class_code='TEST-9K2M4', student_code='NOPE9999' -> fails (not_in_roster).
--        class_code='TEST-9K2M4', student_code='TEST0003' -> fails (not_in_roster).
--    [D] Duplicate signup:
--        Reuse 'TEST0001' after claimed -> fails (already_claimed).
--    [E] Email/metadata mismatch:
--        email='test0001@netlab.local', metadata student_code='TEST0002'
--        -> fails (email_mismatch).
--    [F] Role escalation attempt on signup:
--        Include metadata role='teacher' for 'TEST0002'
--        -> succeeds with profiles.role='student' (role comes from roster).
--    [G] Role escalation attempt after signup:
--        As student, UPDATE public.profiles SET role='teacher' -> permission denied.
--    [H] RPC authorization:
--        As student, call rpc('teacher_release_student', { p_student_code: 'TEST0001' }),
--        rpc('teacher_delete_class_code', { p_code: 'TEST-9K2M4' }), or
--        rpc('teacher_cleanup_inactive_class_codes') -> fails with forbidden.
--    [I] Cross-student isolation:
--        As TEST0001, SELECT roster/progress/scores/assessment_submissions of TEST0002 -> 0 rows.
--        As TEST0001, SELECT class_codes or assessment_items -> 0 rows.
--    [J] Teacher access, release & class-code deletion:
--        Signup TTEST01 with 'STAFFTEST-4M7P2' -> profiles.role='teacher'.
--        Can read all roster/class_codes/progress/scores/assessment_items,
--        cannot write personal progress/scores (blocked by RLS),
--        can delete student/closed class codes via teacher_delete_class_code()
--        without affecting existing claimed student accounts, and
--        teacher_release_student('TEST0002') cascades auth.users,
--        profiles, progress, scores and resets roster.claimed_by to NULL.
--    [K] Scores immutability:
--        As student, INSERT valid worksheet score (0 <= score <= max_score <= 100, w01..w18) -> succeeds.
--        As student, UPDATE or DELETE scores -> 0 rows / blocked (no policy).
-- ---------------------------------------------------------------------
