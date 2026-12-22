# Database Changelog

บันทึกการเปลี่ยนแปลง Schema และ Database Policies

| วันที่ | Migration | รายละเอียด | ผู้สร้าง | ผู้ตรวจสอบ | สถานะ |
|---|---|---|---|---|---|
| 2026-12-21 | `20261221000001_v3_auth_rbac_schema.sql` | สร้างโครงสร้างพื้นฐาน v3.0.0: ตาราง `class_codes`, `profiles`, `roster`, `progress`, `scores`, ฟังก์ชัน `is_teacher()`, trigger `handle_new_user()` (`on_auth_user_created`), RPC `teacher_release_student(text)` พร้อม RLS Policies และ column-level `revoke`/`grant` (อิง `SUPABASE_AUTH_HANDOFF.md` §4) — รันบน Dev/Test แล้ว (พบต้องเพิ่ม GRANTs ใน `000002`) | Antigravity | Pending Codex | Applied (Dev/Test) / Pending Codex Review |
| 2026-12-21 | `20261221000002_grant_authenticated_privileges.sql` | เพิ่ม explicit least-privilege `GRANT` สำหรับ role `authenticated` (และ `REVOKE ALL` จาก `anon`) หลังทดสอบจริงพบ PostgREST HTTP 403 (`permission denied for table profiles/roster`) โดยคง `profiles` ให้แก้ได้เฉพาะ `consent_at` และ `scores` แบบ append-only (`SELECT, INSERT`) — ทดสอบสดผ่าน 100% (`200`/`201`/`204`) | Antigravity | Pending Codex | Applied (Dev/Test) / Pending Codex Review |
| 2026-12-22 | `20261222000001_harden_triggers_and_release_rpc.sql` | ปรับปรุงตามผล Audit: `handle_new_user()` ใช้ `IS DISTINCT FROM` กัน `NULL email`, `teacher_release_student()` ค้นหาแบบ case-insensitive และล้าง `claimed_at = null`, และ `revoke all` บน `is_teacher()` จาก `public, anon` | Antigravity | Pending Codex | Pending Apply & Codex Review |

## Rules
- บันทึก Migration ทุกครั้ง
- ระบุผลกระทบต่อตารางและข้อมูล
- ระบุผลการตรวจสอบ RLS
- ระบุผู้อนุมัติและวัน Deploy
- ห้ามบันทึก Password, Token หรือ Secret key
