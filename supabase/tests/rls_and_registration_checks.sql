-- =====================================================================
-- RLS & Registration Verification Checks (DEV/TEST ONLY)
-- Project: Teaching Resource Website (v3.0.0)
-- Source:  SUPABASE_AUTH_HANDOFF.md §4 & §10
--
-- Run in an isolated Development/Test Supabase SQL Editor (read-only
-- checks first, followed by manual/transactional test scenarios).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Confirm every table in schema `public` has RLS enabled
--    Expected: 0 rows returned (all tables have rowsecurity = true)
-- ---------------------------------------------------------------------
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and rowsecurity = false
order by tablename;

-- ---------------------------------------------------------------------
-- 2) Inspect all RLS policies on v3.0.0 tables
--    Expected policies:
--      class_codes : class_codes_teacher_all
--      profiles    : profiles_select_own, profiles_select_teacher, profiles_update_own
--      roster      : roster_select_own, roster_teacher_all
--      progress    : progress_own_all, progress_teacher_read
--      scores      : scores_insert_own, scores_select_own, scores_select_teacher
-- ---------------------------------------------------------------------
select tablename, policyname, permissive, roles, cmd
from pg_policies
where schemaname = 'public'
  and tablename in ('class_codes', 'profiles', 'roster', 'progress', 'scores')
order by tablename, policyname;

-- ---------------------------------------------------------------------
-- 3) Verify column-level UPDATE privileges on public.profiles
--    Expected: authenticated can UPDATE only `consent_at` (NOT `role`)
-- ---------------------------------------------------------------------
select grantee, table_name, column_name, privilege_type
from information_schema.column_privileges
where table_schema = 'public'
  and table_name = 'profiles'
  and privilege_type = 'UPDATE'
  and grantee in ('authenticated', 'anon')
order by grantee, column_name;

-- ---------------------------------------------------------------------
-- 4) Verify critical functions and trigger exist
--    Expected: is_teacher, handle_new_user, teacher_release_student,
--              and trigger on_auth_user_created on auth.users
-- ---------------------------------------------------------------------
select routine_name, routine_type, security_type
from information_schema.routines
where routine_schema = 'public'
  and routine_name in ('is_teacher', 'handle_new_user', 'teacher_release_student')
order by routine_name;

select trigger_name, event_manipulation, event_object_schema, event_object_table, action_statement
from information_schema.triggers
where trigger_name = 'on_auth_user_created';

-- ---------------------------------------------------------------------
-- 5) Verify EXECUTE grants on teacher_release_student(text)
--    Expected: `anon` and `PUBLIC` do NOT have EXECUTE; `authenticated` does
-- ---------------------------------------------------------------------
select grantee, privilege_type
from information_schema.routine_privileges
where routine_schema = 'public'
  and routine_name = 'teacher_release_student'
order by grantee, privilege_type;

-- ---------------------------------------------------------------------
-- 6) Manual / API Acceptance Scenarios (SUPABASE_AUTH_HANDOFF.md §10)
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
--        As student, call rpc('teacher_release_student', { p_student_code: 'TEST0001' })
--        -> fails with forbidden.
--    [I] Cross-student isolation:
--        As TEST0001, SELECT roster/progress/scores of TEST0002 -> 0 rows.
--        As TEST0001, SELECT class_codes -> 0 rows.
--    [J] Teacher access & release:
--        Signup TTEST01 with 'STAFFTEST-4M7P2' -> profiles.role='teacher'.
--        Can read all roster/class_codes/progress/scores and call
--        teacher_release_student('TEST0002') -> cascades auth.users,
--        profiles, progress, scores and resets roster.claimed_by to NULL.
--    [K] Scores immutability:
--        As student, INSERT valid score (0 <= score <= max_score, w01..w18) -> succeeds.
--        As student, UPDATE or DELETE scores -> 0 rows / blocked (no policy).
-- ---------------------------------------------------------------------
