# Database Changelog

บันทึกการเปลี่ยนแปลง Schema และ Database Policies

| วันที่ | Migration | รายละเอียด | ผู้สร้าง | ผู้ตรวจสอบ | สถานะ |
|---|---|---|---|---|---|
| 2026-12-21 | `20261221000001_v3_auth_rbac_schema.sql` | สร้างโครงสร้างพื้นฐาน v3.0.0: ตาราง `class_codes`, `profiles`, `roster`, `progress`, `scores`, ฟังก์ชัน `is_teacher()`, trigger `handle_new_user()` (`on_auth_user_created`), RPC `teacher_release_student(text)` พร้อม RLS Policies และ column-level `revoke`/`grant` (อิง `SUPABASE_AUTH_HANDOFF.md` §4) — **ยังไม่ Deploy** | Antigravity | Pending Codex | Pending Codex Review (Not Deployed) |

## Rules
- บันทึก Migration ทุกครั้ง
- ระบุผลกระทบต่อตารางและข้อมูล
- ระบุผลการตรวจสอบ RLS
- ระบุผู้อนุมัติและวัน Deploy
- ห้ามบันทึก Password, Token หรือ Secret key
