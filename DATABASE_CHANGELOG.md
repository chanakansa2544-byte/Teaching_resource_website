# Database Changelog

บันทึกการเปลี่ยนแปลง Schema และ Database Policies

| วันที่ | Migration | รายละเอียด | ผู้สร้าง | ผู้ตรวจสอบ | สถานะ |
|---|---|---|---|---|---|
| 2026-12-21 | `20261221000001_v3_auth_rbac_schema.sql` | สร้างโครงสร้างพื้นฐาน v3.0.0: ตาราง `class_codes`, `profiles`, `roster`, `progress`, `scores`, ฟังก์ชัน `is_teacher()`, trigger `handle_new_user()` (`on_auth_user_created`), RPC `teacher_release_student(text)` พร้อม RLS Policies และ column-level `revoke`/`grant` (อิง `SUPABASE_AUTH_HANDOFF.md` §4) — รันบน Dev/Test แล้ว (พบต้องเพิ่ม GRANTs ใน `000002`) | Antigravity | Pending Codex | Applied (Dev/Test) / Pending Codex Review |
| 2026-12-21 | `20261221000002_grant_authenticated_privileges.sql` | เพิ่ม explicit least-privilege `GRANT` สำหรับ role `authenticated` (และ `REVOKE ALL` จาก `anon`) หลังทดสอบจริงพบ PostgREST HTTP 403 (`permission denied for table profiles/roster`) โดยคง `profiles` ให้แก้ได้เฉพาะ `consent_at` และ `scores` แบบ append-only (`SELECT, INSERT`) — ทดสอบสดผ่าน 100% (`200`/`201`/`204`) | Antigravity | Pending Codex | Applied (Dev/Test) / Pending Codex Review |
| 2026-12-22 | `20261222000001_harden_triggers_and_release_rpc.sql` | ปรับปรุงตามผล Audit: `handle_new_user()` ใช้ `IS DISTINCT FROM` กัน `NULL email`, `teacher_release_student()` ค้นหาแบบ case-insensitive และล้าง `claimed_at = null`, และ `revoke all` บน `is_teacher()` จาก `public, anon` | Antigravity | Pending Codex | Applied (Dev/Test) / Pending Codex Review |
| 2026-12-22 | `20261222000002_security_and_scale_hardening.sql` | อุดช่องโหว่จาก Live DB & Adversarial Audit: ถอดสิทธิ์ `TRUNCATE/TRIGGER/REFERENCES` จาก `authenticated`, `revoke execute` บน `handle_new_user()`, unique index `lower(roster.student_code)`, เพิ่ม `AS RESTRICTIVE` RLS policies บน `roster` (ห้ามลบแถวที่สมัครแล้ว/ห้ามแตะแถวครู/ห้าม insert role='teacher'), trigger ล็อก `roster` claimed identity + `profiles.role/consent_at` + ห้ามเปลี่ยนอีเมล `@netlab.local`, `ALTER POLICY scores_insert_own` (`worksheet`, `<=100`), จำกัดขนาด `progress.data` (`<=64KB`), และเพิ่ม RPC `teacher_latest_scores()` แก้ปัญหาตัดที่ 1,000 แถว | Antigravity | Pending Codex | Applied (Dev/Test) / Verified 100% |
| 2026-12-22 | `20261222000003_allow_fk_cascade_on_roster_trigger.sql` | ปรับปรุง `protect_roster_claimed_identity()` ให้อนุญาต FK `ON DELETE SET NULL` cascade เมื่อลบบัญชีจาก Supabase Auth Dashboard (`auth.users -> profiles -> roster.claimed_by = NULL`) โดยยังคงบล็อกการแก้ `student_code`/`role`/`claimed_by`/`claimed_at` บนแถวที่มีบัญชีผูกอยู่ | Antigravity | Pending Codex | Applied (Dev/Test) / Verified 100% |
| 2026-12-22 | `20261222000004_password_reset_audit_log.sql` | Phase 6: สร้างตาราง `public.password_reset_logs` สำหรับบันทึกประวัติการรีเซ็ตรหัสผ่านโดยครู (ไม่เก็บรหัสผ่าน), เปิด RLS, ให้ครูอ่านได้อย่างเดียว (`SELECT` only — write ผ่าน Edge Function `service_role`) | Antigravity | Pending Codex | Applied (Dev/Test) / Verified 100% |

## Rules
- บันทึก Migration ทุกครั้ง
- ระบุผลกระทบต่อตารางและข้อมูล
- ระบุผลการตรวจสอบ RLS
- ระบุผู้อนุมัติและวัน Deploy
- ห้ามบันทึก Password, Token หรือ Secret key
