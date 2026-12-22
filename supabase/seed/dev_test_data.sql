-- =====================================================================
-- Seed: dev_test_data.sql (DUMMY TEST DATA ONLY)
-- Project: Teaching Resource Website (v3.0.0)
--
-- WARNING:
--   - Use ONLY in an isolated Development/Test environment.
--   - Do NOT commit or insert real student codes, names, or class codes.
--   - Idempotent via ON CONFLICT DO NOTHING.
-- =====================================================================

-- 1) Dummy class codes (for TEST classes only — NOT real IT.1101/1102/1103 codes)
insert into public.class_codes (code, class_name, active) values
  ('TEST-9K2M4',      'TEST',       true),
  ('TESTB-6Q8W3',     'TEST_B',     true),
  ('TESTCLOSED-2H5N', 'TEST',       false),
  ('STAFFTEST-4M7P2', 'STAFF_TEST', true)
on conflict (code) do nothing;

-- 2) Dummy roster entries (fictional identities only)
insert into public.roster (student_code, full_name, class_name, role) values
  ('TEST0001', 'นายทดสอบ ระบบหนึ่ง', 'TEST',       'student'),
  ('TEST0002', 'นางสาวทดสอบ ระบบสอง', 'TEST',       'student'),
  ('TEST0003', 'นายทดสอบ ต่างห้อง',   'TEST_B',     'student'),
  ('TTEST01',  'อาจารย์ทดสอบ ระบบ',   'STAFF_TEST', 'teacher'),
  ('TTEST02',  'อาจารย์ทดสอบ สอง',   'STAFF_TEST', 'teacher')
on conflict (student_code) do nothing;
