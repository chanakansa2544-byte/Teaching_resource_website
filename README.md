# แพลตฟอร์มสื่อการสอนอีเลิร์นนิง — รายวิชา 21900-1005 เครือข่ายคอมพิวเตอร์

เว็บไซต์สื่อการสอนแบบโต้ตอบในรูปแบบ **E-Learning 3 เสาหลัก + 1 เสาเสริมปฏิบัติการ (Slides ↔ Study & Self-Check Worksheet ↔ Interactive Lab + Lab Practice & Rubric)** สำหรับนักศึกษาระดับ ปวช.1 สาขาวิชาเทคโนโลยีสารสนเทศ ครอบคลุมเนื้อหา **ครบทั้ง 6 หน่วยการเรียนรู้ (17 สัปดาห์เรียน: `w01`–`w17`)** พร้อมไดอะแกรม SVG คลังคำศัพท์ Flashcards และระบบติดตามสถานะเฉพาะเครื่องสำหรับใช้ประกอบการเรียนการสอนและงานวิจัยในชั้นเรียน (Classroom Action Research)

**เจ้าของผลงานและผู้วิจัย:** **คุณ ชนกันต์ แสงขัติย์** (Chanakan) — สาขาวิชาเทคโนโลยีสารสนเทศ วิทยาลัยเทคโนโลยีโปลิเทคนิคลานนา เชียงใหม่  
**เวอร์ชันปัจจุบัน:** **`v3.0.0` (Supabase Auth + RBAC + Cloud Sync + Teacher Dashboard + Password Reset + Design System v3.0.0 + Self-Hosted SDK)** — Branch `v3.0.0-auth-supabase` | (`main` ยังคง `v2.7.3` จนกว่าจะประกาศใช้จริง)

**GitHub Repository:** `https://github.com/chanakansa2544-byte/Teaching_resource_website.git`

---

## ประวัติการอัปเดตและแพตช์โน้ตทุกเวอร์ชัน (Patch Notes)

> หมายเหตุ: ทุกเวอร์ชันถูกแยก Branch และ Tag ไว้อย่างเป็นระบบบน GitHub โดยไม่เขียนทับโค้ดเก่า เพื่อให้สามารถตรวจสอบย้อนหลังและติดตามความก้าวหน้าได้ตลอดเวลา

| เวอร์ชัน / Tag | Branch | วันที่อัปเดต | สรุปสิ่งที่อัปเดตและพัฒนาในเวอร์ชันนี้ | แพตช์โน้ตฉบับเต็ม |
|---|---|---|---|---|
| **`v3.0.0`** *(กำลังเตรียมปล่อย)* | `v3.0.0-auth-supabase` | 2026-12-28 | **Authentication Gate, RBAC, Cloud Sync, Teacher Dashboard & Design System v3.0.0:** ล็อกอินด้วยรหัสนักเรียน (PostgreSQL RLS + Supabase Auth), ซิงก์ความก้าวหน้า + คะแนนใบงาน + คิวออฟไลน์, แดชบอร์ดครู (`#/teacher`), ตรวจความก้าวหน้า 17 สัปดาห์รายคน (`#/progress`), รีเซ็ตรหัสผ่านผ่าน Edge Function, Self-Host `supabase-js` และโทเคนสี WCAG AA 90/90 | [`PATCH_NOTES/v3.0.0.md`](./PATCH_NOTES/v3.0.0.md) |
| **`v2.7.3`** *(Production `main`)* | `v2.7.3-verified-practice-worksheets` / `main` | 2026-12-19 | **System-Verified Practice Checklist & Creative 6-Format Worksheets (ครบ 17 สัปดาห์):** ยกเลิกช่องติ๊กข้ามเอง เปลี่ยนเป็นระบบตรวจหลักฐานจริง `88/88` ขั้นตอน (`answer`/`choice`/`evidence`) และยกระดับใบงานทั้ง 17 สัปดาห์ (`94` ข้อ) เป็น 6 รูปแบบสร้างสรรค์ (`จับคู่`, `เรียงลำดับ`, `จัดหมวดหมู่`, `ตอบสั้น/CLI`, `วิเคราะห์ปลายเปิดพร้อม Rubric`, `เลือกตอบสถานการณ์`) | [`PATCH_NOTES/v2.7.3.md`](./PATCH_NOTES/v2.7.3.md) |
| **`v2.7.2`** | `v2.7.2-full-visual-slides` | 2026-12-19 | **100% Visual Slides & 20 SVG Diagrams (ครบ 17/17 สัปดาห์):** เพิ่มไดอะแกรม SVG 8 ภาพใหม่ (`12 → 20` ภาพ ครบทุกสัปดาห์ทั้ง Slides & Study), อัปเกรดสไลด์เชิงภาพครบ `128/128` หน้า (`100%` ทะลุเกณฑ์ `>= 90%`), และเพิ่ม **Slide Focus Mode** + **Diagram Zoom Lightbox** | [`PATCH_NOTES/v2.7.2.md`](./PATCH_NOTES/v2.7.2.md) |
| **`v2.7.1`** | `v2.7.1-guided-learning` | 2026-12-19 | **Guided Learning & Mobile Navigation:** ปรับหน้าหลักเริ่มจากสไลด์และเรียนต่อจากกิจกรรมล่าสุด, ย่อเมนู/สารบัญบนมือถือ, เพิ่มทางลัดและสารบัญใบเนื้อหา/ใบงาน, คงสถานะแล็บขณะสลับกิจกรรมในบทเดียวกัน, ปรับเกณฑ์เรียนแล้ว และแก้คำอธิบาย 1000BASE-T ครบทั้งเนื้อหาและแผนภาพ | [`PATCH_NOTES/v2.7.1.md`](./PATCH_NOTES/v2.7.1.md) |
| **`v2.7.0`** | `v2.7.0-visual-slides-pilot` | 2026-12-19 | **Visual Slide Engine & ต้นแบบ 3 สัปดาห์ (`w03`, `w06`, `w11`):** เพิ่มโครงสร้างสไลด์เชิงภาพ 5 รูปแบบ (`keyStats`, `visualCards`, `compare`, `steps`, `cliExample`) + Split View + Slide Progress Bar, ขยายไดอะแกรม SVG จาก 9 → 12 ภาพ, อัปเกรดสไลด์ 3 สัปดาห์ต้นแบบครบ 19/19 หน้า, และกระชับส่วนหัวห้องเรียน | [`PATCH_NOTES/v2.7.0.md`](./PATCH_NOTES/v2.7.0.md) |
| **`v2.6.1`** | `v2.6.1-student-ui-cleanup` | 2026-12-19 | **ปรับหน้าเว็บผู้เรียนให้สะอาดขึ้น & แยกเครื่องมือครูไปเฟส 2:** นำหน้า "สรุปเดโม" ออกจากเมนูและหน้าเว็บจริง, เปลี่ยนหน้า "คู่มือครู & สถานะ" เป็น **"ความก้าวหน้า" (`#/progress`)** แสดงเฉพาะสรุปความก้าวหน้าผู้เรียน 17 สัปดาห์, และย้ายแผงควบคุมครูผู้สอน + คู่มือการสอนครูไปเก็บไว้ในแผนเฟส 2 (`v3.0.0`) | [`PATCH_NOTES/v2.6.1.md`](./PATCH_NOTES/v2.6.1.md) |
| **`v2.6.0`** | `v2.6-phase-a` | 2026-12-19 | **Phase A — ปฏิบัติการจริง 17 สัปดาห์ & เครื่องมือชั้นเรียน:** เพิ่มเสาเสริม "คู่มือปฏิบัติการ & Rubric Checklist (`w01`–`w17`)", 9 ไดอะแกรม SVG, คลังคำศัพท์ & Flashcards 48 คำ (`#/glossary`), Topbar Global Search, และหน้าคู่มือครู & สถานะการเรียนเฉพาะเครื่อง (`#/teacher-guide`) พร้อมแผงควบคุมครูแบบล็อก *(PIN รุ่นเก่าถูกยกเลิกใน `v3.0.0` เปลี่ยนเป็น Supabase RBAC)* | [`PATCH_NOTES/v2.6.0.md`](./PATCH_NOTES/v2.6.0.md) |
| **`v2.5.0`** | `v2.5-units-5-6` | 2026-12-18 | **ครบสมบูรณ์ 100% ทั้ง 6 หน่วย / 17 สัปดาห์ (`w14, w16, w17`):** เพิ่มสไลด์, ใบเนื้อหา, ใบงาน และ 3 ห้องแล็บสุดท้าย (SOHO Designer & Packet Tracer LED, Search Operators & Cloud/3-2-1, พ.ร.บ. คอมพิวเตอร์ฯ & จรรยาบรรณ) ครบทุกสัปดาห์เรียนของภาคเรียน | [`PATCH_NOTES/v2.5.0.md`](./PATCH_NOTES/v2.5.0.md) |
| **`v2.4.0`** | `v2.4-units-3-4` | 2026-12-18 | **หน่วยที่ 3–4 ครบสมบูรณ์ 100% (`w07, w10, w11, w12`):** เพิ่มสไลด์, ใบเนื้อหา, ใบงาน และ 4 ห้องแล็บใหม่ (TCP/IP Encapsulation & Ports, Subnetting & Helpdesk L1–L7, NOS & VM Network Modes, Linux `chmod` & NTFS Effective Permissions) | [`PATCH_NOTES/v2.4.0.md`](./PATCH_NOTES/v2.4.0.md) |
| **`v2.3.0`** | `v2.3-units-1-2` | 2026-12-18 | **หน่วยที่ 1–2 ครบสมบูรณ์ 100% (`w01, w02, w03, w05, w06`):** เพิ่มสไลด์, ใบเนื้อหา, ใบงาน และ 5 ห้องแล็บใหม่ (Duplex, PAN–WAN, P2P/Client-Server, เข้าหัวสาย T568A/B & ตู้แร็ค, อุปกรณ์ & Wi-Fi AP) + จัดกลุ่มหน้าหลักตามหน่วย + Smart Unit Switcher + สุ่มลำดับตัวเลือก ก–ง | [`PATCH_NOTES/v2.3.0.md`](./PATCH_NOTES/v2.3.0.md) |
| **`v2.2.0-demo`** | `v2.2-security-guard` | 2026-12-17 | **ระบบป้องกันในห้องเรียน (Anti-Tamper & F12 Guard):** บล็อก `F12`, `Ctrl+Shift+I/J/C`, `Ctrl+U`, `Ctrl+S`, คลิกขวา Inspect, คืนค่าคะแนนใบงานอัตโนมัติเมื่อถูกแก้ DOM, และคีย์ลัดผู้สอน `Ctrl+Alt+Shift+D` | [`PATCH_NOTES/v2.2.0-demo.md`](./PATCH_NOTES/v2.2.0-demo.md) |
| **`v2.1.0-demo`** | `v2.1-ux-polish` | 2026-12-17 | **ปรับ UX ให้ง่ายขึ้น & คมชัดในโหมดมืด:** ลดความซ้ำซ้อนหน้าหลัก ใส่ขั้นตอน 3 ขั้น, แยกสีประจำบทเรียน, เพิ่มแถบสลับบทเรียนด่วน, และปรับ Dark Mode แยก 4 ระดับให้ไม่กลืนกัน | [`PATCH_NOTES/v2.1.0-demo.md`](./PATCH_NOTES/v2.1.0-demo.md) |
| **`v2.0.0-demo`** | `v2.0-demo` | 2026-12-17 | **เปิดตัวระบบ E-Learning 3 เสาหลัก:** เพิ่ม Slide Viewer, Study & Worksheet Self-Check, ทางลัดย้อนทบทวน, แผนผัง 17 สัปดาห์ (`#/roadmap`), หน่วยสาธิตใหม่ `w04`, อัปเกรด `w08/w09/w13/w15` รองรับมือถือ `390px` | [`PATCH_NOTES/v2.0.0-demo.md`](./PATCH_NOTES/v2.0.0-demo.md) |
| **`v1.0.0-original`** | `v1.0-original` | 2026-12-14 | **เวอร์ชันต้นฉบับ:** พอร์ทัลรวมแล็บโต้ตอบ 4 สัปดาห์ (`w08`, `w09`, `w13`, `w15`) เก็บสำรองครบ 7 ไฟล์ไว้ที่ `archive/v1.0-original/` | [`PATCH_NOTES/v1.0.0.md`](./PATCH_NOTES/v1.0.0.md) |

- ดูบันทึกประวัติการเปลี่ยนแปลงเรียงลำดับทั้งหมดได้ที่ [`CHANGELOG.md`](./CHANGELOG.md)
- ดูแผนการพัฒนาครบทุกหน่วยการเรียนรู้และแผนเฟส 2 (`v3.0.0`) ได้ที่ [`DEVELOPMENT_PLAN.md`](./DEVELOPMENT_PLAN.md)
- ดูสรุปความสามารถและเทียบเวอร์ชันอย่างละเอียดได้ที่ [`DEMO_SUMMARY.md`](./DEMO_SUMMARY.md)

---

## จุดเด่นและขอบเขตในเวอร์ชัน `v2.7.3` (System-Verified Practice + Creative 6-Format Worksheets + 100% Visual Slides)

1. **ระบบ Checklist ปฏิบัติการแบบตรวจยืนยันโดยระบบ & ใบงานสร้างสรรค์ 6 รูปแบบ (`v2.7.3`):**
   - **Checklist ตรวจหลักฐานจริงครบ `88 / 88` ขั้นตอน (`w01`–`w17`):** ยกเลิกการติ๊กข้ามเอง เปลี่ยนเป็นภารกิจตรวจหลักฐาน 3 แบบ (`answer`, `choice`, `evidence`) พร้อมระบบกันพิมพ์ซ้ำและคำแนะนำ ระบบจะปลดล็อก `✓ ผ่านการตรวจสอบแล้ว` ให้เฉพาะเมื่อผ่านเกณฑ์จริง
   - **ใบงานสร้างสรรค์ 6 รูปแบบครบ `17 / 17` สัปดาห์ (`94` ข้อ):** จับคู่ (`matching`), เรียงลำดับ (`ordering` ▲/▼), จัดหมวดหมู่ (`classify` Pill Chips), ตอบสั้น/คำสั่ง CLI (`input`), วิเคราะห์กรณีศึกษาปลายเปิดพร้อมตรวจประเด็นหลักตาม Rubric + แนวคำตอบตัวอย่าง (`analysis`), และเลือกตอบสถานการณ์ (`choice`)
2. **สไลด์เชิงภาพครบ `128 / 128` หน้า (`100%`) + 20 ไดอะแกรม SVG ครบทั้ง 17 สัปดาห์ (`w01`–`w17`):**
   - **Visual Slide Engine 5 รูปแบบ + Focus Mode + Diagram Lightbox:** รองรับ `keyStats`, `visualCards`, `compare`, `steps`, `cliExample`, `layout: 'split'`, โหมดอ่านสไลด์เต็มจอ (`โหมดอ่านเต็มจอ`) และปุ่มขยายดูแผนภาพ SVG ชัดๆ (`ขยายภาพ`) พร้อมปุ่มลัดคีย์บอร์ด `Escape`
   - **20 ไดอะแกรม Vector SVG (`diagrams.js`):** ครอบคลุมครบ 17/17 สัปดาห์ทั้งในหน้าสไลด์และใบเนื้อหา (`comm-duplex`, `network-scope`, `p2p-vs-client-server`, `topology-types`, `osi-7-layers`, `t568ab-pinout`, `network-devices-wifi`, `tcpip-encapsulation`, `binary-8bit-weights`, `subnet-cidr`, `ipv6-compression`, `subnet-troubleshoot-flow`, `vm-network-modes`, `linux-chmod-ntfs`, `dhcp-dora`, `dns-resolution-flow`, `soho-rack-topology`, `firewall-dmz`, `cloud-321-backup`, `cyberlaw-papa-trends`)
   - **เสาที่ 1–4 ครบทุกสัปดาห์:** สไลด์เนื้อหา ↔ ใบเนื้อหาและใบงานตรวจคำตอบ (มีสารบัญและทางลัดไปใบงาน) ↔ ห้องแล็บโต้ตอบ (คงสถานะแล็บเมื่อสลับแท็บในบทเดียวกัน) + คู่มือปฏิบัติการจริง & Rubric Checklist
3. **Guided Learning, คลังคำศัพท์ Flashcards และ Global Search:**
   - **เรียนต่อจากกิจกรรมล่าสุด (Continue Learning):** เริ่มเรียนจากสไลด์และกลับไปยังกิจกรรม/สไลด์ล่าสุดได้จากหน้าหลัก พร้อมย่อเมนู/สารบัญบนมือถือ (`<= 640px`, ปุ่ม `>= 48px`)
   - **คลังคำศัพท์ & Flashcards (`#/glossary`):** 48 คำศัพท์ ปวช.1 (8 คำ × 6 หน่วย) พลิกการ์ด กรองหน่วย/สถานะ สุ่มลำดับ และบันทึกสถานะการจำลงเครื่อง
   - **Topbar Global Search:** ค้นหาสัปดาห์ สไลด์ ใบเนื้อหา ปฏิบัติการ และคำศัพท์ได้ทันทีจากทุกหน้า (กด `/` บนคีย์บอร์ด) พร้อมปรับ Breakpoint มือถือ/แท็บเล็ตที่ `<= 1024px`
4. **ระบบบัญชีผู้เรียน สิทธิ์ครู และความก้าวหน้าข้ามอุปกรณ์ (`v3.0.0`):**
   - **Authentication & RBAC (`#/login` & Supabase RLS):** บังคับเข้าสู่ระบบด้วยรหัสนักเรียน (สังเคราะห์ `@netlab.local`), เก็บ Session ใน `sessionStorage` ปลอดภัยสำหรับเครื่องห้องแล็บ, อ่านสิทธิ์ `student`/`teacher` จากตาราง `profiles`/`roster` และเปิดใช้หน้า `labs/*.html` แบบติด Auth Gate
   - **Cloud Sync & Offline Queue (`progress-store.js`):** ซิงก์ `netlab-progress-v1` ลงตาราง `public.progress` และบันทึกคะแนนใบงานลง `public.scores` พร้อมคิวส่งซ้ำใน `localStorage['netlab-pending-scores']` เมื่อออฟไลน์หรือเน็ตสะดุด
   - **Teacher Dashboard & Student Progress Inspector (`#/teacher` & `#/progress`):** สรุปยอดสมัครรายห้อง, เพิ่ม/แก้ไข/ปลดบัญชี, สร้าง/คัดลอก/ปิดรหัสห้อง, รีเซ็ตรหัสผ่านผ่าน Edge Function `teacher-reset-password`, ส่งออก CSV (มีคำเตือน PDPA) และดูความก้าวหน้านักเรียนรายคนครบทั้ง 17 สัปดาห์
   - **ป้องกันการแอบแก้หน้าเว็บ (`security-guard.js`):** บล็อก `F12`, `Ctrl+Shift+I/J/C/K`, `Ctrl+U`, `Ctrl+S`, คลิกขวา Inspect และคืนค่าคะแนนใบงานอัตโนมัติหากถูกแก้ DOM (ยกเว้นอัตโนมัติเมื่อเข้าสู่ระบบเป็นสิทธิ์ครู หรือกด `Ctrl+Alt+Shift+D`)
5. **สรุปบทเรียนทั้งหมด 6 หน่วยการเรียนรู้ (`w01`–`w17`):**
   - **หน่วยที่ 1 (`w01`–`w03`):** พื้นฐานสื่อสาร & Duplex, PAN–WAN & มาตรฐาน IEEE, P2P vs Client-Server
   - **หน่วยที่ 2 (`w04`–`w06`):** OSI 7 Layers & สื่อกลาง, เข้าหัวสาย T568A/B & ตู้แร็ค 19", อุปกรณ์เครือข่าย & Wi-Fi AP
   - **หน่วยที่ 3 (`w07`–`w10`):** TCP/IP & Ports, Binary 8 บิต & Subnetting, IPv6/ncpa.cpl/CLI, Subnetting เชิงลึก & Helpdesk Tickets L1–L7
   - **หน่วยที่ 4 (`w11`–`w13`):** NOS & โหมดเครือข่าย VM, สิทธิ์ไฟล์ `chmod` & NTFS, บริการ DHCP (DORA) & DNS `nslookup`
   - **หน่วยที่ 5 (`w14`–`w15`):** ออกแบบ SOHO, Rack Mount 19" & Packet Tracer Link-LED, Firewall ACL & Phishing Forensics
   - **หน่วยที่ 6 (`w16`–`w17`):** Search Operators & Cloud 3-2-1 Backup, พ.ร.บ. คอมพิวเตอร์ฯ & จรรยาบรรณ PAPA / 5G / Wi-Fi 7
6. **ขอบเขตในระยะถัดไป (`v3.1+`):**
   - **ระบบข้อสอบปลายภาค (`w18`) และ Pre-test / Post-test Flow + CAR Analytics:** หน้าทำแบบทดสอบวัดผลก่อน-หลังเรียน + RPC สรุป `mean / S.D.` รายสัปดาห์ สำหรับงานวิจัยในชั้นเรียน
   - **Offline Read-Only Mode & Consent v2:** Service Worker สำหรับอ่านสไลด์/แล็บเมื่อไม่มีอินเทอร์เน็ตเต็มรูปแบบ และปุ่มเปลี่ยนรหัสผ่านด้วยตนเองสำหรับผู้เรียน/ครู

---

## โครงสร้างไฟล์และการแยกเวอร์ชัน

```text
เว็ปสื่อการสอน/
├── index.html                        # หน้าแอปหลัก E-Learning SPA (v2.7.3)
├── .nojekyll                         # กำหนดให้ GitHub Pages เสิร์ฟไฟล์ Static ตรงๆ
├── .gitignore                        # ยกเว้น node_modules/, playwright-report/, test-results/
├── DEVELOPMENT_PLAN.md               # แผนการพัฒนาฉบับสมบูรณ์ครบ 17 สัปดาห์ + Phase A + แผนเฟส 2
├── DEMO_SUMMARY.md                   # สรุปเปรียบเทียบ v1.0 vs v2.5.0 vs v2.6.0 vs แผนเฟส 2
├── CHANGELOG.md                      # ประวัติการเปลี่ยนแปลงทุกเวอร์ชัน
├── PATCH_NOTES/                      # แพตช์โน้ตฉบับเต็มแยกตามแต่ละเวอร์ชัน (v1.0.0 – v2.7.3)
│   └── v2.7.3.md                     # แพตช์โน้ต v2.7.3 (Verified Practice Checklist & 6-Format Worksheets)
├── archive/
│   └── v1.0-original/                # สำเนาโค้ดต้นฉบับ v1.0.0 (7 ไฟล์ ไม่แก้ไข)
├── assets/
│   ├── css/                          # Design System Tokens v3.0.0 (WCAG AA 90/90) & App Stylesheet
│   ├── vendor/                       # ไลบรารีในเครื่อง (Self-hosted supabase.min.js v2.99.3)
│   └── js/
│       ├── icons.js                  # Bootstrap window.NetLab, SVG Icons, Theme & escapeHtml
│       ├── course-data.js            # ข้อมูลหลักสูตร 6 หน่วย 17 สัปดาห์ & แผนเฟส 2
│       ├── diagrams.js               # 20 ไดอะแกรม Vector SVG ครบ 17/17 สัปดาห์ประกอบสไลด์และใบเนื้อหา
│       ├── demo-content.js           # เนื้อหาชุดหลัก (w04, w08, w09, w13, w15)
│       ├── content/                  # เนื้อหาครบทุกสัปดาห์ (u12, u34, u56), practice-data.js (17 สัปดาห์), glossary-data.js (48 คำ)
│       ├── supabase-client.js        # ตัวเชื่อมต่อ Supabase Auth & PostgREST (sessionStorage)
│       ├── auth-store.js             # จัดการ Session, สิทธิ์ student/teacher (frozen) และสมัครสมาชิก
│       ├── progress-store.js         # ซิงก์ความก้าวหน้า/คะแนนใบงาน + คิวออฟไลน์ (netlab-pending-scores)
│       ├── security-guard.js         # ระบบป้องกัน F12, คลิกขวา, แก้คะแนน DOM & รองรับสิทธิ์ครู
│       ├── views/
│       │   ├── login-view.js         # หน้าเข้าสู่ระบบ & สมัครสมาชิก (#/login)
│       │   ├── teacher-view.js       # แดชบอร์ดครูผู้สอน (#/teacher)
│       │   ├── unit-workspace.js     # หน้า 3-Pillar + เสาเสริม Practice & Rubric + Smart Unit Switcher
│       │   ├── glossary-view.js      # หน้าคลังคำศัพท์ & Flashcards 48 คำ (#/glossary)
│       │   └── progress-view.js      # สรุปความก้าวหน้าผู้เรียน / ตัวตรวจ 17 สัปดาห์สำหรับครู (#/progress)
│       ├── labs/                     # โมดูลกิจกรรมโต้ตอบครบทั้ง 17 สัปดาห์ (w01–w17)
│       └── app.js                    # Auth Route Guard, Hash Router, Global Search & Guided Course Hub
├── supabase/                         # SQL Migrations (RLS/Triggers) & Edge Functions (`teacher-reset-password`)
├── .github/workflows/playwright.yml  # GitHub Actions CI ตรวจ Syntax + รัน Playwright ทุก Push/PR
├── labs/                             # ลิงก์เดิมจาก v1.0 (อัปเกรด Wrapper + Auth Gate)
├── package.json                      # เวอร์ชัน 3.0.0 และสคริปต์รัน Playwright E2E Tests
├── playwright.config.mjs             # ค่าคอนฟิก Playwright
└── tests/                            # ชุดทดสอบอัตโนมัติ (Auth/RBAC, Chaos Matrix, E2E, Sync, Regression, Teacher)
```

---

## วิธีทดสอบรันบนเครื่องและ GitHub Pages

### รันทดสอบในเครื่อง (Local Development & Preview)
```powershell
python -m http.server 8080
```
จากนั้นเปิดเบราว์เซอร์ไปที่ `http://127.0.0.1:8080/` (สามารถเปิดเทียบกับเวอร์ชันเดิมได้ที่ `http://127.0.0.1:8080/archive/v1.0-original/index.html`)

### รันชุดทดสอบอัตโนมัติ (Playwright E2E & Regression)
```powershell
npm test
```

### การเผยแพร่ผ่าน GitHub Pages
1. ตั้งค่า GitHub Repository **Settings → Pages → Build and deployment → Source: `Deploy from a branch`**
2. เลือก Branch **`main`** โฟลเดอร์ **`/ (root)`** (GitHub Pages จะอ่าน `index.html` และ `.nojekyll` โดยอัตโนมัติ)

---

*พัฒนาและเรียบเรียงโดย **คุณ ชนกันต์ แสงขัติย์** (Chanakan) — สาขาวิชาเทคโนโลยีสารสนเทศ วิทยาลัยเทคโนโลยีโปลิเทคนิคลานนา เชียงใหม่*
