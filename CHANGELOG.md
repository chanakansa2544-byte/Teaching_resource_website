# ประวัติการเปลี่ยนแปลงเวอร์ชัน (CHANGELOG)

บันทึกประวัติการพัฒนาเว็บไซต์สื่อการสอนอีเลิร์นนิง **รายวิชา 21900-1005 เครือข่ายคอมพิวเตอร์** (ปวช.1 สาขาวิชาเทคโนโลยีสารสนเทศ) สำหรับงานวิจัยในชั้นเรียน  
**เจ้าของผลงานและผู้พัฒนา:** **คุณ ชนกันต์ แสงขัติย์** (Chanakan) — สาขาวิชาเทคโนโลยีสารสนเทศ วิทยาลัยเทคโนโลยีโปลิเทคนิคลานนา เชียงใหม่

---

## [v3.0.0] — 2026-12-22
- **Patch Note ฉบับเต็ม:** [`PATCH_NOTES/v3.0.0.md`](./PATCH_NOTES/v3.0.0.md)
- **Branch:** `v3.0.0-auth-supabase`

### สรุปการเปลี่ยนแปลงสำคัญ (Phases 0–6: Supabase Auth, RBAC, Cloud Sync, Teacher Dashboard & Password Reset)
- **Authentication & RBAC (Phases 1–2):** บังคับล็อกอินทั้งแอปด้วยรหัสนักเรียนและรหัสห้อง (`sessionStorage` สำหรับเครื่องห้องแล็บ), ดึงชื่อ-ห้องจาก `roster` เท่านั้น, ลบ PIN เก่าออกจากระบบ, ใช้ `profiles.role` + RLS + Triggers + `AS RESTRICTIVE` policies บังคับสิทธิ์ที่ฐานข้อมูล
- **Cloud Progress & Worksheet Scores (Phases 3–4):** ซิงก์ความก้าวหน้าข้ามอุปกรณ์ (`public.progress`), ล้างข้อมูลข้ามผู้ใช้ทั้ง Cache และ RAM 100%, บันทึกคะแนนใบงานลง `public.scores` (`append-only`)
- **Teacher Dashboard & Password Reset (Phases 5–6):** แดชบอร์ดครู `#/teacher` จัดการรายชื่อ/รหัสห้อง/ปลดบัญชี/ส่งออก CSV (PDPA) + Edge Function `teacher-reset-password` รีเซ็ตรหัสผ่านนักเรียนโดยไม่ลบความก้าวหน้าพร้อม `password_reset_logs`

---

## [Unreleased / Planned Roadmap]

แผนพัฒนาต่อเนื่องตามเอกสาร [`DEVELOPMENT_PLAN.md`](./DEVELOPMENT_PLAN.md):
- **`v3.1.0` (Phase 7 — Pre-test, Post-test, W18 Exam & CAR Consent):** เพิ่มระบบสอบและตรวจคำตอบในฐานข้อมูล (`submit_test` + `answer_keys`) และหน้าขอความยินยอมสำหรับงานวิจัย CAR แยกต่างหาก

---

## [v2.7.3] — 2026-12-19
- **Patch Note ฉบับเต็ม:** [`PATCH_NOTES/v2.7.3.md`](./PATCH_NOTES/v2.7.3.md)
- **Tag / Branch:** `v2.7.3` / `v2.7.3-verified-practice-worksheets` (และรวมเข้า `main`)

### สรุปการเปลี่ยนแปลงสำคัญ (System-Verified Practice Checklist & 6-Format Creative Worksheets)
- **Checklist ปฏิบัติการแบบตรวจสอบโดยระบบ (Anti-Skip — ครบ `88 / 88` ขั้นตอน 17 สัปดาห์):** ยกเลิกช่อง `<input type="checkbox">` ที่กดติ๊กข้ามเองได้ทั้งหมดใน `unit-workspace.js` และเพิ่มเกณฑ์ตรวจสอบจริง (`answer` 37, `choice` 31, `evidence` 20) ใน `practice-data.js` ป้องกันการข้ามและการพิมพ์ตัวอักษรซ้ำ ระบบปลดล็อก `✓` ให้เฉพาะเมื่อผ่านเกณฑ์จริงเท่านั้น
- **ใบงานสร้างสรรค์ 6 รูปแบบครบ 17 สัปดาห์ (`94` ข้อใน `demo-content.js`, `content-u12.js`, `content-u34.js`, `content-u56.js`):** เพิ่มรูปแบบ **จับคู่ (`matching`)**, **เรียงลำดับ (`ordering` ด้วยปุ่ม ▲/▼)**, **จัดหมวดหมู่ (`classify` ด้วย Pill Chips)**, **ตอบสั้น/CLI (`input`)**, และ **วิเคราะห์ปลายเปิดเชิงปฏิบัติ (`analysis` พร้อมตรวจประเด็นหลักตาม Rubric + แนวคำตอบตัวอย่าง)** ลดข้อปรนัย 4 ตัวเลือกเหลือเพียง 7 ข้อทั้งภาคเรียน (ทุกสัปดาห์มี >= 5 รูปแบบ)
- **CSS Light/Dark/Mobile & Progress Copy:** เพิ่มสไตล์รองรับทุกกิจกรรมใน `app.css` (ไม่ล้นจอ `390×844`, ปุ่ม >= 44px) และปรับข้อความเกณฑ์ใน `progress-view.js`
- **Playwright Full Suite (`npm test`):** ผ่าน **`43 / 43 PASS`** (รวม Test 14, 18, 21, `learning-ux.spec.mjs`, `regression.spec.mjs R9`)

---

## [v2.7.2] — 2026-12-19
- **Patch Note ฉบับเต็ม:** [`PATCH_NOTES/v2.7.2.md`](./PATCH_NOTES/v2.7.2.md)
- **Tag / Branch:** `v2.7.2` / `v2.7.2-full-visual-slides` (และรวมเข้า `main`)

### สรุปการเปลี่ยนแปลงสำคัญ (Full 17-Week Visual Slides 100% + 20 SVG Diagrams + Focus Mode & Diagram Lightbox)
- **ขยายไดอะแกรม Vector SVG ครบทั้ง 17 สัปดาห์ (`12 → 20` ภาพ ใน `diagrams.js`):** เพิ่ม 8 ภาพใหม่ (`binary-8bit-weights`, `ipv6-compression`, `subnet-troubleshoot-flow`, `linux-chmod-ntfs`, `dns-resolution-flow`, `soho-rack-topology`, `cloud-321-backup`, `cyberlaw-papa-trends`) ฝังครบ 17/17 สัปดาห์ทั้งใน Slides และ Study รองรับ Light/Dark WCAG AA และ Offline 100%
- **อัปเกรดสไลด์เชิงภาพครบ `128 / 128` หน้า (`100%`):** อัปเกรดอีก 14 สัปดาห์ที่เหลือ (`demo-content.js`, `content-u12.js`, `content-u34.js`, `content-u56.js`) ให้มีองค์ประกอบภาพ (`keyStats`, `visualCards`, `compare`, `steps`, `cliExample`, `diagram`, `split`) ครบทุกหน้าเกินเกณฑ์ `>= 90%`
- **เพิ่ม Slide Focus Mode & Diagram Zoom Lightbox (`unit-workspace.js`, `app.css`):** โหมดอ่านสไลด์เต็มจอและหน้าต่างซูมดูแผนภาพ SVG รองรับคีย์บอร์ด `Escape` และคืน Focus ถูกต้อง
- **Playwright Full Suite (`npm test`):** ผ่าน **`42 / 42 PASS`** (ตรวจครบ 20 ไดอะแกรม SVG ใน Light & Dark + Focus Mode + Lightbox + Mobile `390×844`)

---

## [v2.7.1] — 2026-12-19

- ปรับหน้าหลักและหัวบทเรียนให้เริ่มเรียนและสลับกิจกรรมได้ชัดเจนขึ้น
- ย่อตัวเลือกบทเรียนและสารบัญสไลด์บนมือถือ พร้อมเพิ่มทางลัดไปเนื้อหาและใบงาน
- จำสไลด์และกิจกรรมล่าสุดบนเบราว์เซอร์ รักษาสถานะแล็บขณะสลับกิจกรรมในบทเดียวกัน
- ปรับเกณฑ์เรียนแล้วตามผลใบงานหรือรายการฝึกปฏิบัติ พร้อมทดสอบการนำทางและการจัดวาง
- อ่านรายละเอียดได้ที่ [แพตช์โน้ต v2.7.1](./PATCH_NOTES/v2.7.1.md)

---

## [v2.7.0] — 2026-12-19
- **Patch Note ฉบับเต็ม:** [`PATCH_NOTES/v2.7.0.md`](./PATCH_NOTES/v2.7.0.md)
- **Tag / Branch:** `v2.7.0` / `v2.7.0-visual-slides-pilot` (และรวมเข้า `main`)

### สรุปการเปลี่ยนแปลงสำคัญ (Visual Slide Engine + 3-Week Pilot `w03`, `w06`, `w11` + Compact Header)
- **สร้าง Visual Slide Engine 5 รูปแบบ + Split View + Progress Bar (`unit-workspace.js`, `app.css`):** รองรับ `keyStats`, `visualCards`, `compare`, `steps`, `cliExample` และ `layout: 'split'` ที่ปรับเรียงอัตโนมัติบนมือถือ `390px` และคมชัดทั้ง Light/Dark Mode
- **ขยายคลังไดอะแกรม SVG จาก 9 → 12 ภาพ (`diagrams.js`):** เพิ่ม `p2p-vs-client-server` (`w03`), `network-devices-wifi` (`w06`) และ `vm-network-modes` (`w11`) พร้อมฝังในทั้งหน้าสไลด์และใบเนื้อหา Study
- **ต้นแบบ 3 สัปดาห์ครบ 100% (`w03`, `w06`, `w11` = 19/19 สไลด์):** เปลี่ยนสไลด์ข้อความล้วนเป็นสไลด์เชิงภาพครบทุกหน้า + ปรับกระชับส่วนหัวห้องเรียน (`.unit-switcher`, `.workspace-header`)
- **Playwright E2E & Regression (`npm test`):** ขยาย Test 15 ตรวจครบ 12 ไดอะแกรม SVG + เพิ่ม Test 19 ตรวจ Visual Slide Engine ผ่าน **`28/28 PASS`**

---

## [v2.6.1] — 2026-12-19
- **Patch Note ฉบับเต็ม:** [`PATCH_NOTES/v2.6.1.md`](./PATCH_NOTES/v2.6.1.md)
- **Tag / Branch:** `v2.6.1` / `v2.6.1-student-ui-cleanup` (และรวมเข้า `main`)

### สรุปการเปลี่ยนแปลงสำคัญ (Student-Facing UI Cleanup & Phase 2 Teacher Panel Deferral)
- **นำหน้า "สรุปเดโม" (`#/demo-guide`) ออกจากเว็บจริง:** ลบออกจาก Topbar, Mobile Drawer, Footer, หน้าหลัก, หน้าแผน 17 สัปดาห์ และ Modal แผนเฟส 2 พร้อม Redirect `#/demo-guide` → `#/home`
- **ปรับหน้า "คู่มือครู & สถานะ" → "ความก้าวหน้า" (`#/progress`):** แสดงเฉพาะสรุปความก้าวหน้าการเรียนบนเครื่องนี้ (แถบความคืบหน้า, Flashcards, ตาราง 17 สัปดาห์ 7 คอลัมน์) โดยสร้าง `assets/js/views/progress-view.js` แทน `teacher-guide-view.js` และ Redirect `#/teacher-guide` → `#/progress`
- **ย้ายแผงควบคุมครูผู้สอนและคู่มือการสอนครูไปเก็บไว้ในแผนเฟส 2 (`v3.0.0`):** นำปุ่มปลดล็อกครู ฟอร์ม PIN และการ์ดคู่มือครูออกจากหน้าเว็บฝั่งผู้เรียน และระบุไว้ในแผนเฟส 2 ของ `course-data.js` และ `DEVELOPMENT_PLAN.md`
- **อัปเดต Playwright Test Suite & Dual Independent QA:** ผ่าน `27/27 PASS` และ `32/32` JS syntax

---

## [v2.6.0] — 2026-12-19
- **Patch Note ฉบับเต็ม:** [`PATCH_NOTES/v2.6.0.md`](./PATCH_NOTES/v2.6.0.md)
- **Tag / Branch:** `v2.6.0` / `v2.6-phase-a` (และรวมเข้า `main`)

### สรุปการเปลี่ยนแปลงสำคัญ (Phase A: Lab Practice & Rubric, SVG Diagrams, Glossary & Flashcards, Global Search, Local Progress & Locked Teacher Panel)
- **เสาเสริม "คู่มือปฏิบัติการจริง & Rubric" ครบ 17 สัปดาห์ (`w01`–`w17`):** ดึงขั้นตอนปฏิบัติและเกณฑ์ประเมินจาก `แผนรายสัปดาห์\แผนปฏิบัติ` มาเป็นแท็บที่ 4 (`#/unit/<id>/practice`, `assets/js/content/practice-data.js`) พร้อม Interactive Practice Checklist และตาราง Rubric ระดับ `ดี / พอใช้ / ปรับปรุง`
- **9 ไดอะแกรม Vector SVG (`assets/js/diagrams.js`):** ฝังประกอบสไลด์และใบเนื้อหาสำคัญ (`comm-duplex`, `network-scope`, `topology-types`, `osi-7-layers`, `t568ab-pinout`, `tcpip-encapsulation`, `subnet-cidr`, `dhcp-dora`, `firewall-dmz`) รองรับ Light/Dark Mode และ Responsive
- **คลังคำศัพท์ & Flashcards 48 คำ (`#/glossary`):** คำศัพท์ ปวช.1 (8 คำ × 6 หน่วย) ใน `assets/js/content/glossary-data.js` และ `glossary-view.js` พร้อมโหมดพลิกการ์ด โหมดตาราง ตัวกรองหน่วย/สถานะ สุ่มลำดับ และบันทึกความจำลงเครื่อง
- **Topbar Global Search & Responsive Unification (`<= 1024px`):** ค้นหาสัปดาห์ สไลด์ ใบเนื้อหา ปฏิบัติการ และคำศัพท์ได้ทันที (คีย์ลัด `/`) พร้อมสลับเป็นปุ่มค้นหามือถือและยุบเมนูเข้า Drawer ที่ `<= 1024px` ไม่ล้นจอ `390x844`
- **หน้า "คู่มือครู & สถานะการเรียนเฉพาะเครื่อง" (`#/teacher-guide`) & `netlab-progress-v1`:** แสดงป้าย `✓ เรียนแล้ว` บนหน้าหลัก แผน 17 สัปดาห์ และหัวข้อบทเรียนแบบ Local-Only พร้อม **แผงควบคุมครูแบบล็อกเป็นค่าเริ่มต้น** (เดิมใช้คีย์ลัด `Ctrl+Alt+Shift+D` หรือ PIN — ถูกยกเลิกใน `v3.0.0` และเปลี่ยนเป็น Supabase RBAC `role === 'teacher'`)
- **คงขอบเขตตามนโยบาย & อัปเดตเอกสารครบชุด:** ยังไม่เปิดใช้โหมดสอบ (`w18`), ระบบล็อกอิน หรือฐานข้อมูลหลังบ้าน; คง `security-guard.js` และ `archive/v1.0-original/`; อัปเดต `package.json`, `DEVELOPMENT_PLAN.md`, `DEMO_SUMMARY.md`, `PATCH_NOTES/v2.6.0.md`, `CHANGELOG.md` และ `README.md` โดยระบุผู้จัดทำ **คุณ ชนกันต์ แสงขัติย์**

---

## [v2.5.0] — 2026-12-18
- **Patch Note ฉบับเต็ม:** [`PATCH_NOTES/v2.5.0.md`](./PATCH_NOTES/v2.5.0.md)
- **Tag / Branch:** `v2.5.0` / `v2.5-units-5-6` (และ `main`)

### สรุปการเปลี่ยนแปลงสำคัญ (Units 5–6 Complete: Weeks 14, 16, 17 — Full 17-Week Coverage)
- **ครบสมบูรณ์ 100% ทั้ง 6 หน่วยการเรียนรู้ (17 สัปดาห์เรียน `w01`–`w17`):** เพิ่มสไลด์, ใบเนื้อหา, ใบงานตรวจคำตอบ และ 3 ห้องแล็บใหม่ (`SOHO Designer & Packet Tracer LED`, `Advanced Search & Cloud/3-2-1 Backup`, `พ.ร.บ. คอมพิวเตอร์ฯ & จรรยาบรรณ PAPA / 5G / Wi-Fi 7`)
- **อัปเดตหน้าแผน 17 สัปดาห์และหน้าสรุปเดโม (`#/roadmap`, `#/demo-guide`):** สะท้อนความสมบูรณ์ครบทุกหน่วยพร้อมขอบเขตเฟส 2 (`v3.0.0`)
- **ผ่าน Dual Independent QA Audit & Playwright (`17/17 PASS`)**

---

## [v2.4.0] — 2026-12-18
- **Patch Note ฉบับเต็ม:** [`PATCH_NOTES/v2.4.0.md`](./PATCH_NOTES/v2.4.0.md)
- **Tag / Branch:** `v2.4.0` / `v2.4-units-3-4`

### สรุปการเปลี่ยนแปลงสำคัญ (Units 3–4 Complete: Weeks 7, 10, 11, 12)
- **หน่วยที่ 3 และ 4 ครบสมบูรณ์ 100% (`w07`, `w10`, `w11`, `w12`):** เพิ่มสไลด์, ใบเนื้อหา, ใบงานตรวจคำตอบ และ 4 ห้องแล็บใหม่ (`TCP/IP Encapsulation & Ports`, `Subnetting & Helpdesk Tickets L1–L7`, `NOS & VM Network Modes`, `Linux chmod & Windows NTFS/Share`)
- **แยกสัปดาห์ที่ 10 เต็มรูปแบบ:** แยกบทเรียนและห้องแล็บของสัปดาห์ที่ 10 ออกจากสัปดาห์ที่ 9 อย่างสมบูรณ์
- **ผ่าน Dual Independent QA Audit & Playwright (`16/16 PASS`)**

---

## [v2.3.0] — 2026-12-18
- **Patch Note ฉบับเต็ม:** [`PATCH_NOTES/v2.3.0.md`](./PATCH_NOTES/v2.3.0.md)
- **Tag / Branch:** `v2.3.0` / `v2.3-units-1-2` (และอัปเดต `main`)

### สรุปการเปลี่ยนแปลงสำคัญ (Units 1–2 Complete: Weeks 1, 2, 3, 5, 6)
- **หน่วยที่ 1 และ 2 ครบสมบูรณ์ 100% (`w01`, `w02`, `w03`, `w05`, `w06`):** เพิ่มสไลด์, ใบเนื้อหา, ใบงานตรวจคำตอบ และ 5 ห้องแล็บโต้ตอบใหม่ (`Simplex/Duplex`, `PAN–WAN & IEEE`, `P2P vs Client-Server`, `T568A/B Cable Tester & Rack U`, `Devices & Wi-Fi AP`)
- **หน้าหลักจัดกลุ่มตามหน่วย + Smart Unit Switcher:** เพิ่มตัวกรองตามหน่วยการเรียนบนหน้าแรก และเมนูสลับบทเรียนแบบจัดกลุ่ม (`<optgroup>`) + ปุ่มก่อนหน้า/ถัดไป รองรับการขยายครบทั้งเทอมโดยไม่ลายตา
- **สุ่มลำดับตัวเลือก ก–ง ในใบงาน:** ปรับการเรียงตัวเลือกใน `unit-workspace.js` แบบ Deterministic ตามรหัสข้อ
- **ผ่าน Dual Independent QA Audit & Playwright (`15/15 PASS`)**

---

## [v2.2.0-demo] — 2026-12-17
- **Patch Note ฉบับเต็ม:** [`PATCH_NOTES/v2.2.0-demo.md`](./PATCH_NOTES/v2.2.0-demo.md)
- **Tag / Branch:** `v2.2.0-demo` / `v2.2-security-guard` (และอัปเดต `main`)

### สรุปการเปลี่ยนแปลงสำคัญ (Classroom Anti-Tamper & DevTools Protection)
- **ป้องกันการกด F12 และปุ่มลัดนักพัฒนา (`assets/js/security-guard.js`):** บล็อก `F12`, `Ctrl+Shift+I/J/C`, `Ctrl+U`, `Ctrl+S` และคลิกขวา Inspect บนเนื้อหา พร้อมแถบแจ้งเตือนแบบไม่รบกวนการเรียน
- **ป้องกันการแอบแก้คะแนนในใบงาน (`MutationObserver`):** หากมีการแก้ตัวเลขคะแนนบนหน้าเว็บผ่าน Inspect Element ระบบจะดีดคะแนนกลับเป็นค่าจริงอัตโนมัติทันที
- **ตรวจจับการเปิด DevTools + ปุ่มลัดผู้สอน:** แสดงหน้าต่างเตือนเมื่อเปิด DevTools และมีคีย์ลัดเฉพาะผู้สอน `Ctrl+Alt+Shift+D` สำหรับปลดล็อกชั่วคราว
- **ชุดทดสอบความปลอดภัยอัตโนมัติ (`R5`):** เพิ่มการทดสอบยืนยันใน Playwright (`14/14 PASS`)

---

## [v2.1.0-demo] — 2026-12-17
- **Patch Note ฉบับเต็ม:** [`PATCH_NOTES/v2.1.0-demo.md`](./PATCH_NOTES/v2.1.0-demo.md)
- **Tag / Branch:** `v2.1.0-demo` / `v2.1-ux-polish` (และอัปเดต `main`)

### สรุปการเปลี่ยนแปลงสำคัญ (UX Clarity & High-Contrast Dark Mode)
- **หน้าหลักอ่านง่ายและรู้ทันทีว่าต้องเริ่มตรงไหน:** ยุบส่วนหัว Hero ให้มีปุ่มหลักชัดเจน ใส่กล่องขั้นตอนเริ่มต้น 3 ขั้นแทนแถวการ์ดซ้อนกัน ดึงบทเรียนพร้อมใช้ 5 สัปดาห์ขึ้นมาเป็นจุดโฟกัสหลัก
- **แยกสีประจำแต่ละบทเรียนไม่ให้เหมือนกันหมด:** กำหนดสีเอกลักษณ์ให้ทั้ง 5 บท (`ส.4`, `ส.8`, `ส.9–10`, `ส.13`, `ส.15`) พร้อมลำดับปุ่มหลัก/ปุ่มรองที่ชัดเจน และแถบภาพรวม 6 หน่วยแบบกะทัดรัด
- **เพิ่มแถบสลับบทเรียนด่วนในหน้าห้องเรียน (`unit-switcher`):** สลับระหว่าง 5 บทเรียนได้ใน 1 คลิก, ยุบจุดประสงค์การเรียนรู้เป็นปุ่มกดเปิด (`<details>`), และปรับแถบ `review-bridge` ให้เพรียวไม่รกตา
- **อัปเกรดโหมดมืดไม่ให้สีกลืนกัน:** แยกความสว่างพื้นผิว 4 ระดับชัดเจน, เส้นขอบทึบคมชัด, ช่องกรอกข้อมูลแยกสีพื้น และปรับ contrast ปุ่ม/ตัวเลขแสดงผลในทุกหน้าแล็บให้ผ่านเกณฑ์ WCAG AA

---

## [v2.0.0-demo] — 2026-12-17
- **Patch Note ฉบับเต็ม:** [`PATCH_NOTES/v2.0.0-demo.md`](./PATCH_NOTES/v2.0.0-demo.md)
- **สรุปเทียบแผนพัฒนา:** [`DEMO_SUMMARY.md`](./DEMO_SUMMARY.md)
- **Tag / Branch:** `v2.0.0-demo` / `v2.0-demo` (และ `main`)

### สรุปการเปลี่ยนแปลงสำคัญ
- **ยกระดับเป็นแพลตฟอร์ม E-Learning 3 เสาหลัก:** เชื่อมโยง **สไลด์บทเรียน (`slides`) ↔ ใบเนื้อหาและใบงานตรวจคำตอบ (`study`) ↔ กิจกรรมโต้ตอบ (`lab`)** ด้วยสะพานเชื่อมโยงสองทิศทาง (`lab-review-bridge`)
- **Design System ใหม่ & Responsive Mobile:** ธีม Light Default ("Crisp Academic Studio") + ปุ่มสลับ Dark Mode, ฟอนต์ `IBM Plex Sans Thai` + `JetBrains Mono`, Vector SVG Icons ทั้งระบบ, แก้ไขปัญหาหน้าจอล้นบนมือถือ `390x844` ในทุกแล็บ
- **เพิ่มหน่วยสาธิตใหม่ `w04` (สัปดาห์ที่ 4):** OSI 7 Layers & PDU Builder + Media & Topology Advisor Lab พร้อมสไลด์และใบงาน
- **อัปเกรดแล็บเดิม 4 หน่วย (`w08`, `w09` [W9–10], `w13`, `w15`):** แยกเป็นโมดูลใต้ `window.NetLab`, เพิ่มสไลด์สรุปและใบงานตรวจคำตอบพร้อมเฉลยครบทุกหน่วย, รักษา URL เดิมใน `labs/*.html`
- **แผนผังหลักสูตรครบ 17 สัปดาห์:** หน้า `#/roadmap` กรองได้ตามหน่วยการเรียนรู้ที่ 1–6 และสถานะ พร้อมหน้า `#/demo-guide` และป้ายแจ้งขอบเขตแผนเฟส 2 (ยังไม่เปิด Login ตามขอบเขต R3)
- **คลังเก็บเวอร์ชันเดิม & ชุดทดสอบ:** สำรองโค้ด `v1.0.0` ไว้ที่ [`archive/v1.0-original/`](./archive/v1.0-original/) และเพิ่มชุดทดสอบอัตโนมัติ Playwright (`tests/e2e.spec.mjs`)

---

## [v1.0.0-original] — 2026-12-14
- **Patch Note ฉบับเต็ม:** [`PATCH_NOTES/v1.0.0.md`](./PATCH_NOTES/v1.0.0.md)
- **Tag / Branch:** `v1.0.0-original` / `v1.0-original` (`3c9fec8fe3b73dd836db7be583c7a0325493e679`)
- **คลังเก็บในโปรเจกต์:** [`archive/v1.0-original/`](./archive/v1.0-original/)

### สรุปเวอร์ชันเริ่มต้น
- พอร์ทัลรวมสื่อโต้ตอบ 4 สัปดาห์ (`index.html` + `labs/w08-binary-subnet.html`, `w09-ipv6-cli-lab.html`, `w13-dhcp-dns.html`, `w15-firewall-phishing.html`) พร้อมเผยแพร่บน GitHub Pages (`main / (root)` + `.nojekyll`)
