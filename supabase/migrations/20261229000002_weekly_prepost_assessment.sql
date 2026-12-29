-- =====================================================================
-- Migration: 20261229000002_weekly_prepost_assessment.sql
-- Project:   Teaching Resource Website (v3.0.0)
-- Purpose:   Per-week Pre-test & Post-test (Weeks 1-17, 10 items/week)
--   1. Allow set_code = 'weekly' in public.assessment_items
--   2. public.weekly_assessment_settings (w01..w17 x pretest/posttest)
--   3. Upgrade public.assessment_submissions for unique (user_id, week, kind)
--   4. SECURITY DEFINER RPCs:
--        - get_weekly_prepost_status(p_week default null)
--        - get_weekly_prepost_items(p_week, p_kind)     -- omits answer_key
--        - submit_weekly_prepost(p_week, p_kind, p_answers, p_duration_sec)
--        - teacher_set_weekly_assessment_open(p_week, p_kind, p_is_open)
--        - teacher_weekly_prepost_summary()
-- =====================================================================

-- 1) Relax assessment_items.set_code to allow 'weekly' alongside 'prepost'
alter table public.assessment_items
  drop constraint if exists assessment_items_set_code_check;

alter table public.assessment_items
  add constraint assessment_items_set_code_check
  check (set_code in ('prepost', 'weekly'));

create index if not exists assessment_items_set_week_idx
  on public.assessment_items (set_code, week, item_no);

-- 2) Per-week assessment settings (open/close toggle + time limit)
create table if not exists public.weekly_assessment_settings (
  week               text not null check (week ~ '^w(0[1-9]|1[0-7])$'),
  kind               text not null check (kind in ('pretest', 'posttest')),
  is_open            boolean not null default true,
  time_limit_minutes integer not null default 15 check (time_limit_minutes between 5 and 120),
  updated_at         timestamptz not null default now(),
  primary key (week, kind)
);

alter table public.weekly_assessment_settings enable row level security;

revoke all on public.weekly_assessment_settings from public, anon, authenticated;
grant select on public.weekly_assessment_settings to authenticated;

drop policy if exists "weekly_assessment_settings_select_auth" on public.weekly_assessment_settings;
create policy "weekly_assessment_settings_select_auth" on public.weekly_assessment_settings
  for select to authenticated
  using (true);

insert into public.weekly_assessment_settings (week, kind, is_open, time_limit_minutes)
select 'w' || lpad(gs::text, 2, '0'), k.kind, true, 15
  from generate_series(1, 17) as gs
  cross join (values ('pretest'), ('posttest')) as k(kind)
on conflict (week, kind) do nothing;

-- 3) Upgrade assessment_submissions to track per-week submissions
alter table public.assessment_submissions
  add column if not exists week text not null default 'w01';

alter table public.assessment_submissions
  drop constraint if exists assessment_submissions_week_check;

alter table public.assessment_submissions
  add constraint assessment_submissions_week_check
  check (week ~ '^w(0[1-9]|1[0-7])$');

alter table public.assessment_submissions
  drop constraint if exists assessment_submissions_user_kind_uniq;

alter table public.assessment_submissions
  drop constraint if exists assessment_submissions_user_week_kind_uniq;

alter table public.assessment_submissions
  add constraint assessment_submissions_user_week_kind_uniq
  unique (user_id, week, kind);

create index if not exists assessment_submissions_week_kind_idx
  on public.assessment_submissions (week, kind, user_id);

-- 4.1) RPC: get_weekly_prepost_status(p_week default null)
create or replace function public.get_weekly_prepost_status(p_week text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid         uuid := auth.uid();
  v_settings    jsonb;
  v_submissions jsonb;
begin
  if v_uid is null then
    raise exception 'unauthenticated';
  end if;

  if p_week is not null and p_week !~ '^w(0[1-9]|1[0-7])$' then
    raise exception 'invalid_week';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'week', s.week,
        'kind', s.kind,
        'is_open', s.is_open,
        'time_limit_minutes', s.time_limit_minutes,
        'updated_at', s.updated_at
      )
      order by s.week, case s.kind when 'pretest' then 1 else 2 end
    ),
    '[]'::jsonb
  )
  into v_settings
  from public.weekly_assessment_settings s
  where p_week is null or s.week = p_week;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'week', sub.week,
        'kind', sub.kind,
        'score', sub.score,
        'max_score', sub.max_score,
        'pct', round((sub.score::numeric / sub.max_score::numeric) * 100),
        'duration_sec', sub.duration_sec,
        'submitted_at', sub.submitted_at
      )
      order by sub.week, case sub.kind when 'pretest' then 1 else 2 end
    ),
    '[]'::jsonb
  )
  into v_submissions
  from public.assessment_submissions sub
  where sub.user_id = v_uid
    and (p_week is null or sub.week = p_week);

  return jsonb_build_object(
    'settings', v_settings,
    'submissions', v_submissions
  );
end;
$$;

revoke all on function public.get_weekly_prepost_status(text) from public, anon;
grant execute on function public.get_weekly_prepost_status(text) to authenticated;

-- 4.2) RPC: get_weekly_prepost_items(p_week, p_kind) -- intentionally omits answer_key!
create or replace function public.get_weekly_prepost_items(
  p_week text,
  p_kind text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid        uuid := auth.uid();
  v_is_teacher boolean := public.is_teacher();
  v_week_num   integer;
  v_peer_kind  text;
  v_setting    record;
  v_sub        jsonb;
  v_peer_sub   jsonb;
  v_items      jsonb;
begin
  if v_uid is null then
    raise exception 'unauthenticated';
  end if;
  if p_week is null or p_week !~ '^w(0[1-9]|1[0-7])$' then
    raise exception 'invalid_week';
  end if;
  if p_kind not in ('pretest', 'posttest') then
    raise exception 'invalid_kind';
  end if;

  v_week_num := substring(p_week from 2)::integer;
  v_peer_kind := case when p_kind = 'pretest' then 'posttest' else 'pretest' end;

  select week, kind, is_open, time_limit_minutes
    into v_setting
    from public.weekly_assessment_settings
   where week = p_week and kind = p_kind;

  if not found then
    return jsonb_build_object(
      'status', 'closed',
      'week', p_week,
      'kind', p_kind,
      'items', '[]'::jsonb
    );
  end if;

  if not v_is_teacher then
    select jsonb_build_object(
      'week', sub.week,
      'kind', sub.kind,
      'score', sub.score,
      'max_score', sub.max_score,
      'pct', round((sub.score::numeric / sub.max_score::numeric) * 100),
      'duration_sec', sub.duration_sec,
      'submitted_at', sub.submitted_at
    )
    into v_peer_sub
    from public.assessment_submissions sub
    where sub.user_id = v_uid and sub.week = p_week and sub.kind = v_peer_kind;

    select jsonb_build_object(
      'week', sub.week,
      'kind', sub.kind,
      'score', sub.score,
      'max_score', sub.max_score,
      'pct', round((sub.score::numeric / sub.max_score::numeric) * 100),
      'duration_sec', sub.duration_sec,
      'submitted_at', sub.submitted_at
    )
    into v_sub
    from public.assessment_submissions sub
    where sub.user_id = v_uid and sub.week = p_week and sub.kind = p_kind;

    if v_sub is not null then
      return jsonb_build_object(
        'status', 'already_submitted',
        'week', p_week,
        'kind', p_kind,
        'submission', v_sub,
        'peer_submission', v_peer_sub,
        'items', '[]'::jsonb
      );
    end if;

    if not v_setting.is_open then
      return jsonb_build_object(
        'status', 'closed',
        'week', p_week,
        'kind', p_kind,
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
  where i.set_code = 'weekly' and i.week = v_week_num;

  return jsonb_build_object(
    'status', 'open',
    'is_preview', v_is_teacher,
    'week', p_week,
    'kind', p_kind,
    'time_limit_minutes', v_setting.time_limit_minutes,
    'peer_submission', v_peer_sub,
    'items', v_items
  );
end;
$$;

revoke all on function public.get_weekly_prepost_items(text, text) from public, anon;
grant execute on function public.get_weekly_prepost_items(text, text) to authenticated;

-- 4.3) RPC: submit_weekly_prepost(p_week, p_kind, p_answers, p_duration_sec)
create or replace function public.submit_weekly_prepost(
  p_week text,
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
  v_week_num   integer;
  v_peer_kind  text;
  v_is_open    boolean;
  v_existing   record;
  v_peer_sub   jsonb;
  v_score      integer := 0;
  v_max_score  integer := 0;
  v_pct        integer := 0;
  v_submitted  timestamptz := now();
  v_dur        integer;
begin
  if v_uid is null then
    raise exception 'unauthenticated';
  end if;
  if p_week is null or p_week !~ '^w(0[1-9]|1[0-7])$' then
    raise exception 'invalid_week';
  end if;
  if p_kind not in ('pretest', 'posttest') then
    raise exception 'invalid_kind';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then
    raise exception 'invalid_answers';
  end if;

  v_week_num := substring(p_week from 2)::integer;
  v_peer_kind := case when p_kind = 'pretest' then 'posttest' else 'pretest' end;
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
   where i.set_code = 'weekly' and i.week = v_week_num;

  if v_max_score <= 0 then
    raise exception 'assessment_bank_empty';
  end if;

  v_pct := round((v_score::numeric / v_max_score::numeric) * 100)::integer;

  -- Teacher preview mode: grade & return without writing student records
  if v_is_teacher then
    return jsonb_build_object(
      'already_submitted', false,
      'is_preview', true,
      'week', p_week,
      'kind', p_kind,
      'score', v_score,
      'max_score', v_max_score,
      'pct', v_pct,
      'submitted_at', v_submitted,
      'peer_submission', null
    );
  end if;

  select jsonb_build_object(
    'week', sub.week,
    'kind', sub.kind,
    'score', sub.score,
    'max_score', sub.max_score,
    'pct', round((sub.score::numeric / sub.max_score::numeric) * 100),
    'duration_sec', sub.duration_sec,
    'submitted_at', sub.submitted_at
  )
  into v_peer_sub
  from public.assessment_submissions sub
  where sub.user_id = v_uid and sub.week = p_week and sub.kind = v_peer_kind;

  select score, max_score, duration_sec, submitted_at
    into v_existing
    from public.assessment_submissions
   where user_id = v_uid and week = p_week and kind = p_kind;

  if found then
    return jsonb_build_object(
      'already_submitted', true,
      'is_preview', false,
      'week', p_week,
      'kind', p_kind,
      'score', v_existing.score,
      'max_score', v_existing.max_score,
      'pct', round((v_existing.score::numeric / v_existing.max_score::numeric) * 100)::integer,
      'submitted_at', v_existing.submitted_at,
      'peer_submission', v_peer_sub
    );
  end if;

  select is_open into v_is_open
    from public.weekly_assessment_settings
   where week = p_week and kind = p_kind;

  if coalesce(v_is_open, false) = false then
    raise exception 'assessment_closed';
  end if;

  insert into public.assessment_submissions (
    user_id, week, kind, answers, score, max_score, duration_sec, submitted_at
  )
  values (v_uid, p_week, p_kind, p_answers, v_score, v_max_score, v_dur, v_submitted)
  on conflict (user_id, week, kind) do nothing
  returning submitted_at into v_submitted;

  if v_submitted is null then
    select score, max_score, submitted_at
      into v_existing
      from public.assessment_submissions
     where user_id = v_uid and week = p_week and kind = p_kind;
    return jsonb_build_object(
      'already_submitted', true,
      'is_preview', false,
      'week', p_week,
      'kind', p_kind,
      'score', v_existing.score,
      'max_score', v_existing.max_score,
      'pct', round((v_existing.score::numeric / v_existing.max_score::numeric) * 100)::integer,
      'submitted_at', v_existing.submitted_at,
      'peer_submission', v_peer_sub
    );
  end if;

  insert into public.scores (user_id, week, kind, score, max_score, created_at)
  values (v_uid, p_week, p_kind, v_score, v_max_score, v_submitted);

  return jsonb_build_object(
    'already_submitted', false,
    'is_preview', false,
    'week', p_week,
    'kind', p_kind,
    'score', v_score,
    'max_score', v_max_score,
    'pct', v_pct,
    'submitted_at', v_submitted,
    'peer_submission', v_peer_sub
  );
end;
$$;

revoke all on function public.submit_weekly_prepost(text, text, jsonb, integer) from public, anon;
grant execute on function public.submit_weekly_prepost(text, text, jsonb, integer) to authenticated;

-- 4.4) RPC: teacher_set_weekly_assessment_open(p_week, p_kind, p_is_open)
create or replace function public.teacher_set_weekly_assessment_open(
  p_week text,
  p_kind text,
  p_is_open boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer := 0;
begin
  if not public.is_teacher() then
    raise exception 'forbidden';
  end if;
  if p_week is null or (p_week <> 'all' and p_week !~ '^w(0[1-9]|1[0-7])$') then
    raise exception 'invalid_week';
  end if;
  if p_kind not in ('pretest', 'posttest', 'all') then
    raise exception 'invalid_kind';
  end if;

  update public.weekly_assessment_settings
     set is_open = coalesce(p_is_open, false),
         updated_at = now()
   where (p_week = 'all' or week = p_week)
     and (p_kind = 'all' or kind = p_kind);

  get diagnostics v_count = row_count;

  return jsonb_build_object(
    'ok', true,
    'week', p_week,
    'kind', p_kind,
    'is_open', coalesce(p_is_open, false),
    'updated_count', v_count
  );
end;
$$;

revoke all on function public.teacher_set_weekly_assessment_open(text, text, boolean) from public, anon;
grant execute on function public.teacher_set_weekly_assessment_open(text, text, boolean) to authenticated;

-- 4.5) RPC: teacher_weekly_prepost_summary()
create or replace function public.teacher_weekly_prepost_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_res jsonb;
begin
  if not public.is_teacher() then
    raise exception 'forbidden';
  end if;

  with per_week as (
    select sub.user_id,
           sub.week,
           jsonb_build_object(
             'pretest', (jsonb_agg(jsonb_build_object(
               'score', sub.score,
               'max_score', sub.max_score,
               'pct', round((sub.score::numeric / sub.max_score::numeric) * 100),
               'submitted_at', sub.submitted_at
             )) filter (where sub.kind = 'pretest'))->0,
             'posttest', (jsonb_agg(jsonb_build_object(
               'score', sub.score,
               'max_score', sub.max_score,
               'pct', round((sub.score::numeric / sub.max_score::numeric) * 100),
               'submitted_at', sub.submitted_at
             )) filter (where sub.kind = 'posttest'))->0
           ) as wk_obj,
           count(*) filter (where sub.kind = 'pretest')::integer as pre_cnt,
           count(*) filter (where sub.kind = 'posttest')::integer as post_cnt
      from public.assessment_submissions sub
     group by sub.user_id, sub.week
  ),
  per_user as (
    select pw.user_id,
           sum(pw.pre_cnt)::integer as pretest_done,
           sum(pw.post_cnt)::integer as posttest_done,
           jsonb_object_agg(pw.week, pw.wk_obj order by pw.week) as by_week
      from per_week pw
     group by pw.user_id
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'user_id', pu.user_id,
        'pretest_done', pu.pretest_done,
        'posttest_done', pu.posttest_done,
        'by_week', pu.by_week
      )
    ),
    '[]'::jsonb
  )
  into v_res
  from per_user pu;

  return v_res;
end;
$$;

revoke all on function public.teacher_weekly_prepost_summary() from public, anon;
grant execute on function public.teacher_weekly_prepost_summary() to authenticated;
