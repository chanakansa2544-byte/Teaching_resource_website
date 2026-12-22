-- =====================================================================
-- Migration: 20261222000003_allow_fk_cascade_on_roster_trigger.sql
-- Project:   Teaching Resource Website (v3.0.0)
-- Purpose:   Allow FK ON DELETE SET NULL cascade when deleting a user
--            from Supabase Auth Dashboard (auth.users -> profiles ->
--            roster.claimed_by = NULL), while still blocking any client
--            attempt to mutate student_code, role, claimed_by, or
--            claimed_at on claimed roster rows.
-- =====================================================================

create or replace function public.protect_roster_claimed_identity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.claimed_by is not null
     and current_setting('app.releasing_student', true) is distinct from '1'
     and not (
       new.claimed_by is null
       and new.student_code is not distinct from old.student_code
       and new.role is not distinct from old.role
       and new.claimed_at is not distinct from old.claimed_at
       and not exists (select 1 from public.profiles where id = old.claimed_by)
     ) then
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
