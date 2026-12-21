-- =====================================================================
-- Migration: 20261221000001_v3_auth_rbac_schema.sql
-- Project:   Teaching Resource Website (v3.0.0)
-- Source:    SUPABASE_AUTH_HANDOFF.md §4
-- Status:    DRAFT / PENDING CODEX REVIEW (NOT DEPLOYED TO PRODUCTION)
--
-- IMPORTANT NOTES:
--   1. Do NOT run `supabase db push` or apply to Production until Codex
--      reviews this migration and the owner explicitly approves deployment.
--   2. The synthetic email domain '@netlab.local' used in handle_new_user()
--      MUST match the frontend `toEmail()` helper in assets/js/auth-store.js.
--   3. Contains NO real student data, NO real class codes, and NO secrets.
--   4. Rollback notes (DEV/TEST only, never run blindly on Production):
--        drop trigger if exists on_auth_user_created on auth.users;
--        drop function if exists public.handle_new_user();
--        drop function if exists public.teacher_release_student(text);
--        drop table if exists public.scores;
--        drop table if exists public.progress;
--        drop table if exists public.roster;
--        drop function if exists public.is_teacher();
--        drop table if exists public.profiles;
--        drop table if exists public.class_codes;
-- =====================================================================

-- =========================================================
-- 1) รหัสห้อง: ด่านแรกที่คุมว่าใครสมัครได้
-- =========================================================
create table public.class_codes (
  code       text primary key check (code = upper(code)),
  class_name text not null,                 -- ต้องตรงกับ roster.class_name เช่น 'IT.1101'
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.class_codes enable row level security;

-- =========================================================
-- 2) profiles: บทบาทของบัญชี (ข้อมูลตัวตนอยู่ใน roster)
-- =========================================================
create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'student'
             check (role in ('student','teacher')),
  consent_at timestamptz,                    -- เวลาที่ยอมรับการเก็บข้อมูล
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- ฟังก์ชันเช็คครู (security definer กัน policy เรียกตารางตัวเองวนซ้ำ)
create or replace function public.is_teacher()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'teacher'
  );
$$;

create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "profiles_select_teacher" on public.profiles
  for select to authenticated using (public.is_teacher());
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- ผู้ใช้แก้ได้แค่ consent_at ห้ามแก้ role เอง
revoke update on public.profiles from authenticated;
grant  update (consent_at) on public.profiles to authenticated;

-- =========================================================
-- 3) roster: รายชื่อจริงจากครู (ตัวยืนยันตัวตน)
--    นักเรียนอ่านได้เฉพาะแถวของตัวเอง ครูจัดการได้ทั้งหมด
-- =========================================================
create table public.roster (
  student_code text primary key
               check (student_code ~ '^[A-Za-z0-9]{3,20}$'),
  full_name    text not null,                -- มาจากไฟล์รายชื่อ (มีคำนำหน้า)
  class_name   text not null,                -- 'IT.1101' | 'IT.1102' | 'IT.1103'
  role         text not null default 'student'
               check (role in ('student','teacher')),
  claimed_by   uuid unique references public.profiles(id) on delete set null,
  claimed_at   timestamptz
);
create index roster_class_idx on public.roster (class_name);
alter table public.roster enable row level security;

create policy "roster_select_own" on public.roster
  for select to authenticated using (claimed_by = auth.uid());
create policy "roster_teacher_all" on public.roster
  for all to authenticated
  using (public.is_teacher()) with check (public.is_teacher());

create policy "class_codes_teacher_all" on public.class_codes
  for all to authenticated
  using (public.is_teacher()) with check (public.is_teacher());

-- =========================================================
-- 4) trigger สมัครใหม่: ตรวจทุกอย่างที่ฝั่งฐานข้อมูล
--    ผิดข้อใดข้อหนึ่ง -> raise exception -> การสมัครล้มเหลวทั้งหมด
--    role มาจาก roster เท่านั้น
--    หมายเหตุ: '@netlab.local' ต้องตรงกับโดเมนสมมติที่ใช้ในโค้ดฝั่งเว็บ
-- =========================================================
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
  -- (1) รหัสห้องต้องถูกและเปิดอยู่
  select class_name into v_class
  from public.class_codes where code = v_code and active;
  if v_class is null then raise exception 'invalid_class_code'; end if;

  -- (2) อีเมลสมมติต้องตรงกับรหัสนักเรียน (กันส่ง metadata ของคนอื่นมาสมัคร)
  if lower(new.email) <> v_sid || '@netlab.local' then
    raise exception 'email_mismatch';
  end if;

  -- (3) รหัสนักเรียนต้องอยู่ในรายชื่อของห้องนี้ และยังไม่มีใครใช้สมัคร
  select * into r from public.roster
  where lower(student_code) = v_sid and class_name = v_class
  for update;
  if not found then raise exception 'not_in_roster'; end if;
  if r.claimed_by is not null then raise exception 'already_claimed'; end if;

  -- (4) สร้างโปรไฟล์ด้วย role จากรายชื่อ แล้วผูกบัญชีกับแถวรายชื่อ
  insert into public.profiles (id, role) values (new.id, r.role);
  update public.roster
     set claimed_by = new.id, claimed_at = now()
   where student_code = r.student_code;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- 5) RPC ให้ครูปลดบัญชีนักเรียน (กรณีมีคนสมัครสวมรหัส หรือสมัครผิด)
--    ลบบัญชี + progress + scores ของบัญชีนั้น แล้วเจ้าของรหัสตัวจริงสมัครใหม่ได้
--    ต้องทดสอบว่ารันได้ในโปรเจกต์จริง ถ้าไม่ได้ให้ใช้ Edge Function (หัวข้อ 6 ข้อ 5)
-- =========================================================
create or replace function public.teacher_release_student(p_student_code text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare v_uid uuid;
begin
  if not public.is_teacher() then raise exception 'forbidden'; end if;
  select claimed_by into v_uid from public.roster
   where student_code = p_student_code and role = 'student';
  if v_uid is null then return; end if;
  delete from auth.users where id = v_uid;   -- cascade -> profiles/progress/scores, roster.claimed_by = null
end;
$$;
revoke all on function public.teacher_release_student(text) from public, anon;
grant execute on function public.teacher_release_student(text) to authenticated;

-- =========================================================
-- 6) progress: ความก้าวหน้าการเรียน (แทน localStorage)
--    เริ่มแบบง่าย: JSON ก้อนเดียวต่อผู้ใช้ (ดูโครงสร้างจริงใน progress-store.js)
-- =========================================================
create table public.progress (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;

create policy "progress_own_all" on public.progress
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "progress_teacher_read" on public.progress
  for select to authenticated using (public.is_teacher());

-- =========================================================
-- 7) scores: คะแนนใบงาน / pre-test / post-test / ข้อสอบ
--    ไม่มี policy update/delete = บันทึกแล้วแก้ไม่ได้
-- =========================================================
create table public.scores (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid()
             references auth.users(id) on delete cascade,
  week       text not null check (week ~ '^w(0[1-9]|1[0-8])$'),
  kind       text not null
             check (kind in ('worksheet','pretest','posttest','exam')),
  score      numeric not null check (score >= 0),
  max_score  numeric not null check (max_score > 0),
  created_at timestamptz not null default now(),
  constraint score_not_over_max check (score <= max_score)
);
create index scores_user_week_idx on public.scores (user_id, week);
alter table public.scores enable row level security;

create policy "scores_insert_own" on public.scores
  for insert to authenticated with check (user_id = auth.uid());
create policy "scores_select_own" on public.scores
  for select to authenticated using (user_id = auth.uid());
create policy "scores_select_teacher" on public.scores
  for select to authenticated using (public.is_teacher());
