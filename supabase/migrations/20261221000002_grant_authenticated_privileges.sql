-- =====================================================================
-- Migration: 20261221000002_grant_authenticated_privileges.sql
-- Project:   Teaching Resource Website (v3.0.0)
-- Purpose:   Explicit least-privilege GRANTs for role `authenticated`
--            (RLS policies remain the row-level enforcement boundary).
-- Context:   Live E2E test on 2026-12-21 showed Supabase Auth accepted
--            '@netlab.local' (HTTP 200), while PostgREST returned HTTP 403
--            ("permission denied for table profiles/roster") because new
--            Supabase projects do not auto-grant public table privileges.
-- Status:    DRAFT / PENDING CODEX REVIEW (Ready for Dev/Test apply)
-- =====================================================================

-- Ensure authenticated can resolve schema public; deny anon on all app tables
grant usage on schema public to authenticated;
revoke all on public.class_codes, public.profiles, public.roster, public.progress, public.scores from anon;

-- class_codes: RLS restricts ALL operations to public.is_teacher()
grant select, insert, update, delete on public.class_codes to authenticated;

-- profiles: SELECT allowed (RLS: own + teacher), UPDATE ONLY on consent_at (NEVER role)
revoke all on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (consent_at) on public.profiles to authenticated;

-- roster: RLS restricts students to SELECT own row only; teachers get full access
grant select, insert, update, delete on public.roster to authenticated;

-- progress: RLS restricts users to own row; teachers get SELECT
grant select, insert, update, delete on public.progress to authenticated;

-- scores: append-only (NO UPDATE/DELETE); RLS restricts INSERT/SELECT
revoke all on public.scores from authenticated;
grant select, insert on public.scores to authenticated;

-- Identity/sequence usage for inserts (e.g. scores.id)
grant usage, select on all sequences in schema public to authenticated;
