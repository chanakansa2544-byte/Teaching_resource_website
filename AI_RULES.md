# AI Rules — Teaching Resource Website

## Project Context
- เว็บไซต์ Teaching Resource Website
- ใช้ HTML, CSS และ JavaScript ตามโครงสร้างเดิม
- ใช้ Supabase สำหรับ Database และ Authentication
- ใช้ GitHub Pages สำหรับเผยแพร่เว็บไซต์
- อ่าน SUPABASE_AUTH_HANDOFF.md ก่อนทำงานเกี่ยวกับ Login

## Security Rules
- ใช้ข้อมูล TEST เท่านั้นระหว่างพัฒนา
- ห้ามนำรายชื่อนักเรียนจริงเข้า Repository
- ห้ามนำไฟล์ XLSX, CSV หรือ private data ขึ้น GitHub
- ห้ามใส่ Secret key หรือ service_role key ใน Frontend
- ห้ามแก้ Production Database โดยไม่ได้รับอนุมัติ
- ทุกตารางที่มีข้อมูลส่วนบุคคลต้องมี RLS และ Policies
- ห้ามเชื่อถือ role ที่ผู้ใช้ส่งมาจาก Browser
- ห้ามให้นักเรียนอ่านหรือแก้ไขข้อมูลของคนอื่น

## Database Rules
- ทุกการเปลี่ยน Schema ต้องมี SQL Migration
- ห้ามแก้ Migration ที่เคยนำไปใช้แล้วโดยไม่วิเคราะห์ผลกระทบ
- ต้องตรวจ Foreign Keys, Constraints, Indexes และ RLS
- ต้องมีแผน Rollback สำหรับการเปลี่ยนแปลงที่มีความเสี่ยง
- ห้ามรัน db push หรือ db reset กับ Production โดยอัตโนมัติ
- ต้องรักษา API เดิมของ progress-store.js

## Workflow
1. วิเคราะห์ความต้องการ
2. ตรวจสอบไฟล์และ Schema เดิม
3. เสนอแผนการเปลี่ยนแปลง
4. สร้างโค้ดและ Migration
5. ให้ Codex ตรวจสอบ
6. ทดสอบด้วยข้อมูล TEST
7. รายงานผลและความเสี่ยง
8. รอเจ้าของระบบอนุมัติ
9. จึงดำเนินการกับ Production

## Completion Report
เมื่อทำงานเสร็จ ต้องรายงาน:
- ไฟล์ที่เพิ่ม/แก้ไข
- ตารางที่ได้รับผลกระทบ
- Migration ที่สร้าง
- RLS Policies ที่เพิ่ม/แก้ไข
- ผลการทดสอบ
- ความเสี่ยงและข้อจำกัด
- คำสั่งที่เจ้าของระบบต้องอนุมัติ
