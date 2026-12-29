-- =====================================================================
-- Migration: 20261229000001_prepost_assessment.sql
-- Project:   Teaching Resource Website (v3.0.0)
-- Purpose:   Pre-test & Post-test (Set A, 30 items) secure assessment
--   1. public.assessment_settings (pretest / posttest open/close + timer)
--   2. public.assessment_items (RLS teacher-only; server-side answer keys)
--   3. public.assessment_submissions (one submission per student per kind)
--   4. SECURITY DEFINER RPCs:
--        - get_my_prepost_status()
--        - get_prepost_items(p_kind)      -- omits answer_key
--        - submit_prepost_assessment(p_kind, p_answers, p_duration_sec)
--        - teacher_set_assessment_open(p_kind, p_is_open)
--        - teacher_prepost_summary()
-- =====================================================================

-- 1) Assessment settings (open/close toggle + time limit)
create table if not exists public.assessment_settings (
  kind               text primary key check (kind in ('pretest', 'posttest')),
  is_open            boolean not null default false,
  time_limit_minutes integer not null default 30 check (time_limit_minutes between 5 and 180),
  updated_at         timestamptz not null default now()
);

alter table public.assessment_settings enable row level security;

revoke all on public.assessment_settings from public, anon, authenticated;
grant select on public.assessment_settings to authenticated;

drop policy if exists "assessment_settings_select_auth" on public.assessment_settings;
create policy "assessment_settings_select_auth" on public.assessment_settings
  for select to authenticated
  using (true);

insert into public.assessment_settings (kind, is_open, time_limit_minutes)
values
  ('pretest', true, 30),
  ('posttest', false, 30)
on conflict (kind) do nothing;

-- 2) Assessment items (real items & answer keys stored server-side ONLY)
create table if not exists public.assessment_items (
  set_code    text not null check (set_code in ('prepost')),
  item_no     integer not null check (item_no between 1 and 100),
  item_id     text not null,
  unit        integer not null check (unit between 1 and 6),
  week        integer not null check (week between 1 and 17),
  obj_code    text not null,
  stem        text not null,
  choices     jsonb not null,
  answer_key  text not null check (answer_key in ('ก', 'ข', 'ค', 'ง')),
  primary key (set_code, item_id)
);

alter table public.assessment_items enable row level security;

revoke all on public.assessment_items from public, anon, authenticated;
grant select on public.assessment_items to authenticated;

-- ZERO student SELECT policies; only teachers can read raw table rows directly
drop policy if exists "assessment_items_teacher_read" on public.assessment_items;
create policy "assessment_items_teacher_read" on public.assessment_items
  for select to authenticated
  using (public.is_teacher());

-- 3) Assessment submissions (1 submission per user per kind)
create table if not exists public.assessment_submissions (
  id           bigint generated always as identity primary key,
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind         text not null check (kind in ('pretest', 'posttest')),
  answers      jsonb not null,
  score        integer not null check (score >= 0),
  max_score    integer not null check (max_score > 0),
  duration_sec integer check (duration_sec is null or duration_sec >= 0),
  submitted_at timestamptz not null default now(),
  constraint assessment_submissions_score_valid check (score <= max_score),
  constraint assessment_submissions_user_kind_uniq unique (user_id, kind)
);

create index if not exists assessment_submissions_kind_idx
  on public.assessment_submissions (kind, user_id);

alter table public.assessment_submissions enable row level security;

revoke all on public.assessment_submissions from public, anon, authenticated;
grant select on public.assessment_submissions to authenticated;

drop policy if exists "assessment_submissions_select_own" on public.assessment_submissions;
create policy "assessment_submissions_select_own" on public.assessment_submissions
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "assessment_submissions_select_teacher" on public.assessment_submissions;
create policy "assessment_submissions_select_teacher" on public.assessment_submissions
  for select to authenticated
  using (public.is_teacher());

-- 4.1) RPC: get_my_prepost_status()
create or replace function public.get_my_prepost_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_settings jsonb;
  v_pre      jsonb;
  v_post     jsonb;
begin
  if v_uid is null then
    raise exception 'unauthenticated';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'kind', s.kind,
        'is_open', s.is_open,
        'time_limit_minutes', s.time_limit_minutes,
        'updated_at', s.updated_at
      )
      order by case s.kind when 'pretest' then 1 else 2 end
    ),
    '[]'::jsonb
  )
  into v_settings
  from public.assessment_settings s
  where s.kind in ('pretest', 'posttest');

  select jsonb_build_object(
    'kind', sub.kind,
    'score', sub.score,
    'max_score', sub.max_score,
    'pct', round((sub.score::numeric / sub.max_score::numeric) * 100),
    'duration_sec', sub.duration_sec,
    'submitted_at', sub.submitted_at
  )
  into v_pre
  from public.assessment_submissions sub
  where sub.user_id = v_uid and sub.kind = 'pretest';

  select jsonb_build_object(
    'kind', sub.kind,
    'score', sub.score,
    'max_score', sub.max_score,
    'pct', round((sub.score::numeric / sub.max_score::numeric) * 100),
    'duration_sec', sub.duration_sec,
    'submitted_at', sub.submitted_at
  )
  into v_post
  from public.assessment_submissions sub
  where sub.user_id = v_uid and sub.kind = 'posttest';

  return jsonb_build_object(
    'settings', v_settings,
    'submissions', jsonb_build_object(
      'pretest', v_pre,
      'posttest', v_post
    )
  );
end;
$$;

revoke all on function public.get_my_prepost_status() from public, anon;
grant execute on function public.get_my_prepost_status() to authenticated;

-- 4.2) RPC: get_prepost_items(p_kind) -- intentionally omits answer_key!
create or replace function public.get_prepost_items(p_kind text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid        uuid := auth.uid();
  v_is_teacher boolean := public.is_teacher();
  v_setting    record;
  v_sub        jsonb;
  v_items      jsonb;
begin
  if v_uid is null then
    raise exception 'unauthenticated';
  end if;
  if p_kind not in ('pretest', 'posttest') then
    raise exception 'invalid_kind';
  end if;

  select kind, is_open, time_limit_minutes
    into v_setting
    from public.assessment_settings
   where kind = p_kind;

  if not found then
    return jsonb_build_object('status', 'closed', 'items', '[]'::jsonb);
  end if;

  if not v_is_teacher then
    select jsonb_build_object(
      'kind', sub.kind,
      'score', sub.score,
      'max_score', sub.max_score,
      'pct', round((sub.score::numeric / sub.max_score::numeric) * 100),
      'duration_sec', sub.duration_sec,
      'submitted_at', sub.submitted_at
    )
    into v_sub
    from public.assessment_submissions sub
    where sub.user_id = v_uid and sub.kind = p_kind;

    if v_sub is not null then
      return jsonb_build_object(
        'status', 'already_submitted',
        'submission', v_sub,
        'items', '[]'::jsonb
      );
    end if;

    if not v_setting.is_open then
      return jsonb_build_object(
        'status', 'closed',
        'time_limit_minutes', v_setting.time_limit_minutes,
        'items', '[]'::jsonb
      );
    end if;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'item_no', i.item_no,
        'item_id', i.item_id,
        'unit', i.unit,
        'week', i.week,
        'stem', i.stem,
        'choices', i.choices
      )
      order by i.item_no
    ),
    '[]'::jsonb
  )
  into v_items
  from public.assessment_items i
  where i.set_code = 'prepost';

  return jsonb_build_object(
    'status', 'open',
    'is_preview', v_is_teacher,
    'time_limit_minutes', v_setting.time_limit_minutes,
    'items', v_items
  );
end;
$$;

revoke all on function public.get_prepost_items(text) from public, anon;
grant execute on function public.get_prepost_items(text) to authenticated;

-- 4.3) RPC: submit_prepost_assessment(p_kind, p_answers, p_duration_sec)
create or replace function public.submit_prepost_assessment(
  p_kind text,
  p_answers jsonb,
  p_duration_sec integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid        uuid := auth.uid();
  v_is_teacher boolean := public.is_teacher();
  v_is_open    boolean;
  v_existing   record;
  v_score      integer := 0;
  v_max_score  integer := 0;
  v_pct        integer := 0;
  v_submitted  timestamptz := now();
  v_week       text;
  v_dur        integer;
begin
  if v_uid is null then
    raise exception 'unauthenticated';
  end if;
  if p_kind not in ('pretest', 'posttest') then
    raise exception 'invalid_kind';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then
    raise exception 'invalid_answers';
  end if;

  v_dur := case
    when p_duration_sec is null then null
    when p_duration_sec < 0 then 0
    when p_duration_sec > 86400 then 86400
    else p_duration_sec
  end;

  select count(*)::integer,
         coalesce(sum(case when (p_answers ->> i.item_id) = i.answer_key then 1 else 0 end), 0)::integer
    into v_max_score, v_score
    from public.assessment_items i
   where i.set_code = 'prepost';

  if v_max_score <= 0 then
    raise exception 'assessment_bank_empty';
  end if;

  v_pct := round((v_score::numeric / v_max_score::numeric) * 100)::integer;

  -- Teacher preview mode: grade & return without writing student records
  if v_is_teacher then
    return jsonb_build_object(
      'already_submitted', false,
      'is_preview', true,
      'kind', p_kind,
      'score', v_score,
      'max_score', v_max_score,
      'pct', v_pct,
      'submitted_at', v_submitted
    );
  end if;

  -- Serialize per-user/kind check to prevent duplicate submissions
  select score, max_score, duration_sec, submitted_at
    into v_existing
    from public.assessment_submissions
   where user_id = v_uid and kind = p_kind;

  if found then
    return jsonb_build_object(
      'already_submitted', true,
      'is_preview', false,
      'kind', p_kind,
      'score', v_existing.score,
      'max_score', v_existing.max_score,
      'pct', round((v_existing.score::numeric / v_existing.max_score::numeric) * 100)::integer,
      'submitted_at', v_existing.submitted_at
    );
  end if;

  select is_open into v_is_open
    from public.assessment_settings
   where kind = p_kind;

  if coalesce(v_is_open, false) = false then
    raise exception 'assessment_closed';
  end if;

  insert into public.assessment_submissions (user_id, kind, answers, score, max_score, duration_sec, submitted_at)
  values (v_uid, p_kind, p_answers, v_score, v_max_score, v_dur, v_submitted)
  on conflict (user_id, kind) do nothing
  returning submitted_at into v_submitted;

  if v_submitted is null then
    select score, max_score, submitted_at
      into v_existing
      from public.assessment_submissions
     where user_id = v_uid and kind = p_kind;
    return jsonb_build_object(
      'already_submitted', true,
      'is_preview', false,
      'kind', p_kind,
      'score', v_existing.score,
      'max_score', v_existing.max_score,
      'pct', round((v_existing.score::numeric / v_existing.max_score::numeric) * 100)::integer,
      'submitted_at', v_existing.submitted_at
    );
  end if;

  v_week := case when p_kind = 'pretest' then 'w01' else 'w17' end;
  insert into public.scores (user_id, week, kind, score, max_score, created_at)
  values (v_uid, v_week, p_kind, v_score, v_max_score, v_submitted);

  return jsonb_build_object(
    'already_submitted', false,
    'is_preview', false,
    'kind', p_kind,
    'score', v_score,
    'max_score', v_max_score,
    'pct', v_pct,
    'submitted_at', v_submitted
  );
end;
$$;

revoke all on function public.submit_prepost_assessment(text, jsonb, integer) from public, anon;
grant execute on function public.submit_prepost_assessment(text, jsonb, integer) to authenticated;

-- 4.4) RPC: teacher_set_assessment_open(p_kind, p_is_open)
create or replace function public.teacher_set_assessment_open(p_kind text, p_is_open boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row record;
begin
  if not public.is_teacher() then
    raise exception 'forbidden';
  end if;
  if p_kind not in ('pretest', 'posttest') then
    raise exception 'invalid_kind';
  end if;

  update public.assessment_settings
     set is_open = coalesce(p_is_open, false),
         updated_at = now()
   where kind = p_kind
   returning kind, is_open, time_limit_minutes, updated_at into v_row;

  return jsonb_build_object(
    'kind', v_row.kind,
    'is_open', v_row.is_open,
    'time_limit_minutes', v_row.time_limit_minutes,
    'updated_at', v_row.updated_at
  );
end;
$$;

revoke all on function public.teacher_set_assessment_open(text, boolean) from public, anon;
grant execute on function public.teacher_set_assessment_open(text, boolean) to authenticated;

-- 4.5) RPC: teacher_prepost_summary()
create or replace function public.teacher_prepost_summary()
returns table (
  user_id        uuid,
  pretest_score  integer,
  pretest_max    integer,
  pretest_at     timestamptz,
  posttest_score integer,
  posttest_max   integer,
  posttest_at    timestamptz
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
  select sub.user_id,
         max(case when sub.kind = 'pretest' then sub.score end)::integer as pretest_score,
         max(case when sub.kind = 'pretest' then sub.max_score end)::integer as pretest_max,
         max(case when sub.kind = 'pretest' then sub.submitted_at end) as pretest_at,
         max(case when sub.kind = 'posttest' then sub.score end)::integer as posttest_score,
         max(case when sub.kind = 'posttest' then sub.max_score end)::integer as posttest_max,
         max(case when sub.kind = 'posttest' then sub.submitted_at end) as posttest_at
    from public.assessment_submissions sub
   group by sub.user_id;
end;
$$;

revoke all on function public.teacher_prepost_summary() from public, anon;
grant execute on function public.teacher_prepost_summary() to authenticated;
