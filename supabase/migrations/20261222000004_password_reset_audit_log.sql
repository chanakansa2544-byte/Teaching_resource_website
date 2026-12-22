-- =====================================================================
-- Migration: 20261222000004_password_reset_audit_log.sql
-- Project:   Teaching Resource Website (v3.0.0)
-- Purpose:   Phase 6 — Audit log table for teacher-triggered password
--            resets via Supabase Edge Function (`teacher-reset-password`).
--            ZERO passwords are stored. Inserts are service_role-only.
-- =====================================================================

create table if not exists public.password_reset_logs (
  id             bigint generated always as identity primary key,
  teacher_id     uuid not null references auth.users(id) on delete cascade,
  student_code   text not null,
  target_user_id uuid references auth.users(id) on delete set null,
  created_at     timestamptz not null default now()
);

create index if not exists password_reset_logs_created_idx
  on public.password_reset_logs (created_at desc);

alter table public.password_reset_logs enable row level security;

revoke all on public.password_reset_logs from public, anon, authenticated;
grant select on public.password_reset_logs to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'password_reset_logs'
      and policyname = 'password_reset_logs_teacher_read'
  ) then
    create policy "password_reset_logs_teacher_read" on public.password_reset_logs
      for select to authenticated
      using (public.is_teacher());
  end if;
end;
$$;
