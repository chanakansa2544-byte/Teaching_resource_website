/* ==========================================================================
   NetLab 21900-1005 — Units 5-6 Content Modules
   Weeks: w14 (SOHO & Packet Tracer), w16 (Advanced Search & Cloud),
          w17 (Next-Gen Tech, Cyber Law & Ethics)
   Grounded in: สไลด์สอน, ใบเนื้อหา, ใบงาน + เฉลย สัปดาห์ที่ 14, 16, 17
   Author & Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};
  NetLab.DEMO_UNITS = NetLab.DEMO_UNITS || {};

  /* ========================================================================
     UNIT w14 — สัปดาห์ที่ 14: การออกแบบเครือข่าย SOHO และการใช้ Cisco Packet Tracer
     ======================================================================== */
  NetLab.DEMO_UNITS.w14 = {
    id: 'w14',
    weekLabel: 'สัปดาห์ที่ 14',
    title: 'การออกแบบเครือข่าย SOHO และการใช้ Cisco Packet Tracer',
    objectives: [
      'อธิบายหลักการวิเคราะห์ความต้องการ 5 ด้าน และเลือกสถาปัตยกรรมเครือข่าย SOHO LAN หรือ Enterprise LAN ให้เหมาะกับขนาดองค์กรได้',
      'จำแนกองค์ประกอบและเขียนผังเครือข่ายทางกายภาพ (Physical Diagram) ควบคู่ผังเชิงตรรกะ (Logical Diagram) พร้อมกฎ 100 เมตรและเผื่อพอร์ต 30% ได้',
      'ออกแบบ จัดวางอุปกรณ์ เลือกชนิดสายสัญญาณ กำหนดค่า Cisco IOS CLI พื้นฐาน และทดสอบส่ง PDU ใน Cisco Packet Tracer ได้ถูกต้อง'
    ],
    slides: [
      {
        num: 1,
        tag: '5.1 • สถานการณ์จริงหน้างาน',
        title: 'เปิดออฟฟิศใหม่ ทำไมเน็ตล่มตั้งแต่วันแรก?',
        lead: 'การซื้ออุปกรณ์มาติดตั้งทันทีโดยไม่ออกแบบและจำลองล่วงหน้า มักเกิดปัญหาพอร์ตเต็ม อับสัญญาณ และสายยาวเกินมาตรฐาน',
        keyStats: [
          { value: '15 คน', label: 'พนักงานในออฟฟิศใหม่', note: 'ใช้ PC โน้ตบุ๊ก กล้อง IP และมือถือพร้อมกัน' },
          { value: '125 ม.', label: 'ระยะสาย UTP ที่เกินมาตรฐาน', note: 'เกิน 100 ม. จนสัญญาณลดทอนและหลุดบ่อย' },
          { value: '100%', label: 'จำลองก่อนซื้อจริง', note: 'ตรวจผัง IP และลิงก์ใน Packet Tracer' }
        ],
        visualCards: [
          {
            icon: 'users',
            badge: 'Situation',
            title: 'ออฟฟิศใหม่ 15 คน + อุปกรณ์หลายชนิด',
            desc: 'ต้องเชื่อมทั้งพีซีตั้งโต๊ะ โน้ตบุ๊ก เครื่องพิมพ์ กล้อง IP และสมาร์ตโฟนผ่าน LAN และ Wi-Fi พร้อมกัน'
          },
          {
            icon: 'alert',
            badge: 'Complication',
            title: 'พอร์ตเต็ม & สายยาวเกินมาตรฐาน',
            desc: 'ซื้อ Switch 16 พอร์ตพอดีเป๊ะจนเพิ่มเครื่องไม่ได้ และลากสาย UTP ยาว 125 ม. จนสัญญาณตกหลุดบ่อย'
          },
          {
            icon: 'network',
            badge: 'Engineering Solution',
            title: 'วิเคราะห์ 5 ด้าน + จำลองก่อนเดินสาย',
            desc: 'วางผัง Physical/Logical ครบชุด Gateway Router + Switch + AP แล้วจำลองใน Cisco Packet Tracer 100%'
          }
        ],
        bullets: [
          'องค์ประกอบหลักเครือข่าย SOHO: SOHO Gateway Router + Switch + Access Point + End Devices (PC, Printer, กล้อง IP)'
        ],
        takeaway: 'ออกแบบบนกระดาษและจำลองใน Packet Tracer ก่อนเดินสายจริง ช่วยลดงบแก้หน้างานและกันพอร์ตเต็มตั้งแต่เริ่มต้น'
      },
      {
        num: 2,
        tag: '5.1.1 • 2 กฎเหล็กงานวางระบบ',
        title: '2 กฎเหล็ก SOHO: สาย UTP ≤ 100 ม. & เผื่อพอร์ต ≥ 30%',
        diagram: 'soho-rack-topology',
        lead: 'ตัวเลขมาตรฐานเชิงวิศวกรรมที่ช่างเครือข่ายต้องยึดถือทุกครั้งเมื่อวางแปลนสายสัญญาณและเลือกขนาด Switch',
        keyStats: [
          { value: '≤ 100 ม.', label: 'ระยะสายทองแดง UTP', note: 'เกิน 100 ม. ใช้ Fiber หรือ Switch กลางทาง' },
          { value: '≥ 30%', label: 'กฎเผื่อขยายตัว (Spare)', note: 'เผื่อพอร์ตว่างบน Switch และช่วงหมายเลข IP' },
          { value: '24 พอร์ต', label: 'รุ่น Switch ที่เหมาะสม', note: '15 จุด × 1.3 = 19.5 → ปัดขึ้นเป็น 24 พอร์ต' }
        ],
        bullets: [
          'กฎระยะสายทองแดง ≤ 100 เมตร: สาย UTP Cat5e/Cat6 จะเกิดสัญญาณลดทอน (Attenuation) เมื่อยาวเกิน 100 ม. ต่อช่วง',
          'ทางแก้เมื่อเกิน 100 เมตร: เปลี่ยนไปใช้สายใยแก้วนำแสง (Fiber Optic) หรือวาง Switch กระจายสัญญาณจุดกลางทาง',
          'กฎเผื่อขยายตัว ≥ 30% (Spare Capacity): เผื่อพอร์ตว่างบน Switch และช่วงหมายเลข IP ไว้ 20–30% เสมอ',
          'ตัวอย่างคำนวณ: มีอุปกรณ์ต่อสาย 15 จุด -> เผื่อ 30% = 15 × 1.3 = 19.5 (20 พอร์ต) -> ต้องเลือก Switch 24 พอร์ต ไม่ใช่ 16 พอร์ต'
        ],
        takeaway: 'จำสูตรสั้นๆ: พอร์ตที่ต้องเตรียม = จำนวนจุดใช้งานจริง × 1.3 แล้วปัดขึ้นไปหารุ่น Switch มาตรฐาน (8 / 16 / 24 / 48 พอร์ต)'
      },
      {
        num: 3,
        tag: '5.1.1 • Needs Analysis 5 ด้าน',
        title: 'วิเคราะห์ความต้องการ 5 ด้านก่อนวางระบบเครือข่าย',
        lead: 'กรอบการสำรวจหน้างานอย่างเป็นระบบ เพื่อให้เครือข่ายเสถียร คุ้มค่า และขยายต่อได้ใน 2–3 ปีข้างหน้า',
        keyStats: [
          { value: '5 ด้าน', label: 'กรอบสำรวจหน้างาน', note: 'ตรวจครบทั้งคน อาคาร ทราฟฟิก งบ และการขยายตัว' },
          { value: '1 Gbps', label: 'ความเร็ว LAN มาตรฐาน', note: 'รองรับทั้งงานทั่วไป ประชุมวิดีโอ และ NAS' },
          { value: '2–3 ปี', label: 'ระยะเผื่อการขยายตัว', note: 'เลือก Switch รองรับ VLAN / PoE เผื่อโต' }
        ],
        steps: [
          { label: 'ด้านที่ 1', title: 'จำนวนผู้ใช้และพอร์ต', desc: 'นับ PC, โน้ตบุ๊ก, Printer, กล้อง IP, Access Point และจุดสำรองให้ครบทุกจุด' },
          { label: 'ด้านที่ 2', title: 'โครงสร้างอาคารและระยะสาย', desc: 'ตรวจผนังปูนบัง Wi-Fi วัดระยะสาย UTP ≤ 100 ม. และตำแหน่งตู้ Rack 19"' },
          { label: 'ด้านที่ 3', title: 'ปริมาณ Traffic & ความเร็ว', desc: 'แยกงานทั่วไป (เว็บ/อีเมล) กับงานหนัก (ประชุมวิดีโอ, NAS) ยึด LAN 1 Gbps' },
          { label: 'ด้านที่ 4', title: 'งบประมาณ (Budget)', desc: 'เลือกอุปกรณ์คุ้มค่าตรงสเปก ไม่ลดเกรดสายฝังผนัง (ควรใช้ Cat6 แท้)' },
          { label: 'ด้านที่ 5', title: 'การขยายตัว (Scalability)', desc: 'เผื่อพอร์ตว่าง ≥ 30% และเลือกรุ่นที่รองรับ VLAN หรือ PoE สำหรับอนาคต' }
        ],
        takeaway: 'ห้ามประหยัดงบด้วยการลดสเปกสายสัญญาณฝังผนัง เพราะค่ารื้อเดินสายใหม่แพงกว่าค่าอุปกรณ์หลายเท่า'
      },
      {
        num: 4,
        tag: '5.1.1 • สถาปัตยกรรม LAN',
        title: 'เปรียบเทียบสถาปัตยกรรม: SOHO LAN vs Enterprise LAN',
        lead: 'เลือกโครงสร้างเครือข่ายให้เหมาะกับจำนวนเครื่อง ระดับความเสถียร และทีมผู้ดูแลระบบขององค์กร',
        compare: {
          left: {
            title: 'SOHO LAN (สำนักงานเล็ก / บ้าน)',
            badge: '5–25 เครื่อง',
            items: [
              'ใช้ All-in-One Router รวม Router + Switch + AP ในตัวเดียว',
              'โครงสร้าง Flat LAN 1–2 วง IP ตั้งค่าผ่านหน้าเว็บได้ง่าย',
              'ประหยัดงบประมาณ เหมาะกับคลินิก ร้านกาแฟ และโฮมออฟฟิศ'
            ]
          },
          right: {
            title: 'Enterprise LAN (องค์กรขนาดกลาง–ใหญ่)',
            badge: '50–1,000+ เครื่อง',
            items: [
              'แยกอุปกรณ์เฉพาะทาง: Firewall/Router + Core/Access Switch + PoE AP',
              'แบ่ง Multi-VLAN แยกแผนกและสิทธิ์ความปลอดภัยอย่างชัดเจน',
              'มี Redundancy ลิงก์สำรอง + UPS ตู้ Rack บริหารผ่าน CLI/Controller'
            ]
          }
        },
        table: {
          headers: ['มิติเปรียบเทียบ', 'SOHO LAN (สำนักงานเล็ก/บ้าน)', 'Enterprise LAN (องค์กรขนาดกลาง–ใหญ่)'],
          rows: [
            ['จำนวนเครื่อง', '5 – 25 เครื่อง (1 ห้อง / 1 ชั้น)', '50 – 1,000+ เครื่อง (หลายชั้น / หลายอาคาร)'],
            ['อุปกรณ์หลัก', 'All-in-One Router (รวม Router+SW+AP)', 'แยก Firewall/Router + Core/Access Switch + AP'],
            ['การแบ่งวง IP', 'Flat LAN (1–2 วงซับเน็ต ไม่ซับซ้อน)', 'แบ่ง Multi-VLAN แยกแผนกและสิทธิ์ความปลอดภัย'],
            ['ความเสถียร (HA)', 'Single Link (มีจุดอ่อนจุดเดียว)', 'Redundancy ลิงก์สำรอง + PoE + UPS ตู้ Rack'],
            ['การดูแลรักษา', 'ตั้งค่าผ่านหน้าเว็บได้ง่าย ประหยัดงบ', 'บริหารผ่าน CLI/Controller โดยผู้ดูแลมืออาชีพ']
          ]
        },
        takeaway: 'เมื่อองค์กรโตเกิน 25 เครื่องหรือต้องการแยกแผนกความปลอดภัย ควรขยับจาก All-in-One ไปสู่โครงสร้างแยก Router + Managed Switch'
      },
      {
        num: 5,
        tag: '5.1.2 • แบบแปลนมาตรฐาน 2 ชนิด',
        title: 'ผัง Physical Diagram vs ผัง Logical Diagram',
        lead: 'เอกสารคู่บุญของวิศวกรเครือข่าย: ผังกายภาพใช้คุมทีมช่างเดินสาย ส่วนผังตรรกะใช้คุมการตั้งค่า IP และความปลอดภัย',
        compare: {
          left: {
            title: 'Physical Diagram (ผังทางกายภาพ)',
            badge: 'ทีมช่างเดินสาย & อาคาร',
            items: [
              'แสดงแปลนห้อง ตำแหน่งตู้ Rack 19", Patch Panel (IDC Punch-Down) และ Wall Outlet',
              'ระบุชนิดสาย ระยะสายจริง (เมตร) เพื่อคุมไม่ให้ UTP เกิน 100 ม.',
              'กำหนดจุดติดเพดาน PoE Access Point และป้ายสาย (Labeling) ตรงกันทุกจุด'
            ]
          },
          right: {
            title: 'Logical Diagram (ผังเชิงตรรกะ)',
            badge: 'Network Admin & Security',
            items: [
              'แสดงสัญลักษณ์อุปกรณ์สากล หมายเลข IP, Subnet Mask (/24) และ Default Gateway',
              'ระบุ VLAN ID และชื่อพอร์ตชัดเจน เช่น G0/0, G0/1, Fa0/1',
              'ตัวอย่าง: VLAN 10 บัญชี (192.168.10.0/24, GW .1 ที่ G0/0) และ VLAN 20 ไอที (.20.0/24 ที่ G0/1)'
            ]
          }
        },
        table: {
          headers: ['รายการเปรียบเทียบ', 'Physical Diagram (ทางกายภาพ)', 'Logical Diagram (เชิงตรรกะ)'],
          rows: [
            ['ข้อมูลที่เน้นแสดง', 'แปลนห้อง ตู้ Rack ชนิดสาย ระยะทาง (เมตร) จุด PoE', 'IP Address, Subnet Mask, Gateway, VLAN, ชื่อพอร์ต'],
            ['ผู้ใช้งานหลัก', 'ช่างติดตั้งสาย ช่างไฟฟ้า และฝ่ายอาคารสถานที่', 'ผู้ดูแลระบบเครือข่าย (Network Admin) และฝ่าย Security'],
            ['ประโยชน์หน้างาน', 'คำนวณความยาวสาย คุมไม่ให้เกิน 100 ม. และติดป้ายสาย', 'ตั้งค่า Router/Firewall และไล่แก้ปัญหาเส้นทางแพ็กเก็ต']
          ]
        },
        takeaway: 'ต้องจัดทำทั้ง Physical และ Logical Diagram ควบคู่กันเสมอ และติดป้ายกำกับ (Labeling) ตรงกันระหว่างปลั๊กผนังกับ Patch Panel'
      },
      {
        num: 6,
        tag: '5.1.3 • Cisco Packet Tracer',
        title: 'อุปกรณ์ สายสัญญาณ และไฟสถานะลิงก์ใน Packet Tracer',
        lead: 'ซอฟต์แวร์จำลองเครือข่ายจาก Cisco ใช้สร้างผัง ต่อสาย และสังเกตไฟสถานะลิงก์ (Link-LED) เพื่อตรวจจุดบกพร่อง',
        visualCards: [
          {
            icon: 'network',
            badge: 'Straight-Through',
            title: 'สายตรง (เส้นทึบดำ)',
            desc: 'ใช้ต่ออุปกรณ์ต่างชนิดกัน เช่น PC ↔ Switch, Router ↔ Switch และ AP ↔ Switch'
          },
          {
            icon: 'shuffle',
            badge: 'Crossover',
            title: 'สายไขว้ (เส้นประดำ)',
            desc: 'ใช้ต่ออุปกรณ์ชนิดเดียวกัน เช่น Switch ↔ Switch, Router ↔ PC (เมื่อไม่มี Auto-MDIX)'
          },
          {
            icon: 'check-circle',
            badge: 'Green / Amber',
            title: 'ไฟเขียว & ไฟส้มกะพริบ',
            desc: 'สามเหลี่ยมเขียว = ลิงก์ Up พร้อมรับส่ง | วงกลมส้มกะพริบ = Switch กำลังตรวจ STP (~30 วินาที)'
          },
          {
            icon: 'x-circle',
            badge: 'Red Link-LED',
            title: 'ไฟสามเหลี่ยมสีแดง (Down)',
            desc: 'พอร์ต Router ปิดค่าเริ่มต้นต้องสั่ง no shutdown หรือต่อสายผิดชนิด / สาย Serial ขาด Clock Rate'
          }
        ],
        bullets: [
          'กดปุ่ม Fast Forward Time ใน Packet Tracer เพื่อข้ามช่วงรอ STP (~30 วินาที) ให้ไฟส้มเปลี่ยนเป็นเขียวได้ทันที',
          'หากใช้สาย Serial DCE (มีรูปนาฬิกา) ต้องกำหนดคำสั่ง clock rate 64000 และสั่ง no shutdown ทั้งสองฝั่ง'
        ],
        takeaway: 'พอร์ตของ Cisco Router จะอยู่ในสถานะ Administratively Down (ไฟแดง) เสมอจนกว่าผู้ดูแลจะพิมพ์คำสั่ง no shutdown'
      },
      {
        num: 7,
        tag: '5.1.3 • Cisco IOS CLI & PDU',
        title: 'ชุดคำสั่ง Cisco IOS CLI พื้นฐาน และการส่ง Simple PDU',
        layout: 'split',
        lead: 'ลำดับโหมดคำสั่งสำหรับเปิดใช้งานพอร์ต Router และเข้าใจสาเหตุที่ Ping/PDU ครั้งแรกขึ้น Failed',
        steps: [
          { label: 'User → Priv', title: 'พิมพ์ enable', desc: 'เปลี่ยนจากโหมด User EXEC (>) เข้าสู่ Privileged EXEC (#)' },
          { label: 'Global Config', title: 'configure terminal + hostname', desc: 'ตั้งชื่ออุปกรณ์ เช่น hostname R1_PoliChiangMai ให้ตรงกับ Logical Diagram' },
          { label: 'Interface Config', title: 'ตั้ง IP + สั่ง no shutdown', desc: 'กำหนด IP/Mask ให้ G0/0 แล้วเปิดพอร์ตจนไฟแดงเปลี่ยนเป็นเขียวทันที' },
          { label: 'Simulation PDU', title: 'ส่ง Simple PDU 2 ครั้ง', desc: 'ครั้งแรกมักขึ้น Failed เพราะรอ ARP หา MAC ปลายทาง ครั้งที่สองขึ้น Successful 100%' }
        ],
        cliExample: {
          title: 'Cisco IOS CLI — Router R1 (GigabitEthernet 0/0)',
          lines: [
            { kind: 'cmd', text: 'Router> enable' },
            { kind: 'cmd', text: 'Router# configure terminal' },
            { kind: 'cmd', text: 'Router(config)# hostname R1_PoliChiangMai' },
            { kind: 'cmd', text: 'R1_PoliChiangMai(config)# interface GigabitEthernet 0/0' },
            { kind: 'cmd', text: 'R1_PoliChiangMai(config-if)# ip address 192.168.1.1 255.255.255.0' },
            { kind: 'cmd', text: 'R1_PoliChiangMai(config-if)# no shutdown' },
            { kind: 'ok', text: '%LINK-5-CHANGED: Interface GigabitEthernet0/0, changed state to up' },
            { kind: 'warn', text: 'Simple PDU ครั้งที่ 1: Failed (รอ ARP) → ครั้งที่ 2: Successful 100%' }
          ]
        },
        takeaway: 'พร้อมฝึกคำนวณพอร์ต SOHO กฎ 30% + กฎ 100 ม. และวิเคราะห์ไฟสถานะลิงก์ Packet Tracer 4 กรณีในแท็บ "กิจกรรมโต้ตอบ" ได้เลย'
      }
    ],
    study: {
      summary: 'บทเรียนสัปดาห์ที่ 14 ครอบคลุมหลักการออกแบบระบบเครือข่ายสำหรับสำนักงานขนาดเล็ก (SOHO) ตั้งแต่การวิเคราะห์ความต้องการ 5 ด้าน กฎวิศวกรรมสาย 100 เมตรและเผื่อพอร์ต 30% การเขียนผัง Physical และ Logical Diagram ตลอดจนการจำลองเครือข่ายและตั้งค่า Cisco IOS CLI บนโปรแกรม Cisco Packet Tracer',
      sections: [
        {
          heading: '1. การวิเคราะห์ความต้องการ 5 ด้าน และสถาปัตยกรรม SOHO vs Enterprise LAN',
          body: 'การวางระบบเครือข่ายที่ได้มาตรฐานต้องเริ่มจากการวิเคราะห์ความต้องการของระบบ (Needs Analysis) ครบทั้ง 5 ด้าน ได้แก่ (1) จำนวนผู้ใช้งานและอุปกรณ์ปลายทางเพื่อคำนวณจำนวนพอร์ต Switch และขนาดวง IP (2) โครงสร้างอาคาร ผนังกั้นสัญญาณ Wi-Fi และระยะทางเดินสายซึ่งสาย UTP Cat6 ยาวได้ไม่เกิน 100 เมตรต่อช่วง (3) ปริมาณทราฟฟิกและความเร็วมาตรฐาน 1 Gbps (4) งบประมาณที่คุ้มค่าโดยไม่ลดเกรดสายสัญญาณ และ (5) การขยายตัวในอนาคต (Scalability) โดยเผื่อพอร์ตว่างและ IP สำรองไว้อย่างน้อย 20–30% เสมอ',
          table: {
            headers: ['ประเด็นเปรียบเทียบ', 'SOHO LAN (สำนักงานเล็ก/บ้าน)', 'Enterprise Campus LAN (องค์กรใหญ่)'],
            rows: [
              ['จำนวนอุปกรณ์', 'ประมาณ 5 – 25 เครื่อง', '50 – 1,000+ เครื่อง (หลายชั้น/หลายอาคาร)'],
              ['อุปกรณ์เครือข่ายหลัก', 'All-in-One Wireless Router', 'Firewall/Router, Core Switch, Access Switch, AP แยกชัดเจน'],
              ['โครงสร้างวง IP', 'Flat Network (1–2 วง)', 'Multi-VLAN แยกตามแผนกและนโยบายความปลอดภัย'],
              ['ความเสถียรและสำรอง', 'Single Link (Single Point of Failure)', 'Redundancy ลิงก์สำรอง + UPS + จ่ายไฟ PoE ผ่านตู้ Rack']
            ]
          },
          callout: 'สูตรคำนวณพอร์ต Switch เผื่อโต 30%: หากมีอุปกรณ์ต่อสายทั้งหมด 15 จุด ต้องคำนวณ 15 × 1.3 = 19.5 พอร์ต -> เลือกใช้ Switch ขนาด 24 พอร์ต เพื่อให้เหลือพอร์ตว่างสำหรับกล้อง IP เครื่องพิมพ์ หรือพนักงานใหม่ในอนาคต'
        },
        {
          heading: '2. ผัง Physical Diagram, ตู้ Rack Patch Panel และผัง Logical Diagram',
          diagram: 'soho-rack-topology',
          body: 'ก่อนติดตั้งจริงต้องจัดทำแผนผัง 2 ชุดคู่กัน: (1) Physical Network Diagram แสดงแปลนห้อง ตำแหน่งตู้ Rack 19 นิ้ว ระยะสายเคเบิลจริงเป็นเมตร จุดติดเพดาน Access Point (PoE) และแผง Patch Panel ซึ่งรับสายฝังผนังจาก Wall Outlet มาเข้าสายด้านหลังด้วยเทคนิค IDC Punch-Down แล้วต่อสาย Patch Cord ด้านหน้าเข้า Switch เพื่อให้ติดป้าย (Labeling) และซ่อมบำรุงง่าย และ (2) Logical Network Diagram แสดงสัญลักษณ์มาตรฐานสากล หมายเลข IP, Subnet Mask (/24), Default Gateway, VLAN ID และชื่ออินเทอร์เฟซ (G0/0, G0/1, Fa0/1)',
          table: {
            headers: ['องค์ประกอบ', 'Physical Diagram', 'Logical Diagram'],
            rows: [
              ['จุดประสงค์หลัก', 'ใช้คุมงานเดินสาย ติดตั้งตู้ Rack และวัดระยะ ≤ 100 ม.', 'ใช้ตั้งค่า IP, Routing, VLAN, Firewall และไล่แก้ปัญหา'],
              ['ข้อมูลเฉพาะในผัง', 'แปลนห้อง ผนัง ตู้ Rack, Patch Panel, ความยาวสาย (ม.)', 'IP/Subnet, Gateway, VLAN ID, Interface (G0/0, Fa0/1)'],
              ['การจัดระเบียบตู้ Rack', 'Patch Panel + Cable Management + ป้าย Labeling ครบ', 'ชื่ออุปกรณ์ (Hostname) ตรงกับป้ายในตู้ Rack']
            ]
          }
        },
        {
          heading: '3. การจำลองเครือข่ายด้วย Cisco Packet Tracer และชนิดสายสัญญาณ',
          body: 'Cisco Packet Tracer ช่วยจำลองอุปกรณ์จริง เช่น Router Cisco 2911/1941, Switch Catalyst 2960, Wireless Access Point, Server และ PC โดยหลักการเลือกสายเคเบิลทองแดงมี 2 แบบหลักคือ Copper Straight-Through ใช้ต่ออุปกรณ์ต่างชนิดกัน (เช่น PC–Switch, Router–Switch, AP–Switch) และ Copper Crossover ใช้ต่ออุปกรณ์ชนิดเดียวกัน (เช่น Switch–Switch, PC–PC) นอกจากนี้ไฟสถานะลิงก์ (Link-LED) ช่วยบอกอาการได้ทันที: สามเหลี่ยมเขียว = ลิงก์พร้อมใช้งาน, วงกลมส้มกะพริบ = สวิตช์กำลังตรวจ Spanning Tree Protocol (~30 วินาที), สามเหลี่ยมแดง = ลิงก์ดับหรือพอร์ต Router ยังปิดอยู่, และสาย Serial ที่มีรูปนาฬิกา (DCE) ต้องกำหนด clock rate ด้วย',
          table: {
            headers: ['ไฟสถานะใน Packet Tracer', 'ความหมายทางเทคนิค', 'แนวทางแก้ไข / ตรวจสอบ'],
            rows: [
              ['สามเหลี่ยมสีเขียว (Green)', 'Link Up / Protocol Up พร้อมรับส่งข้อมูล', 'ใช้งานได้ปกติ ตรวจเช็ก IP/Gateway ต่อได้'],
              ['วงกลมสีส้มกะพริบ (Amber)', 'Switch กำลังตรวจลูปด้วย Spanning Tree (STP ~30 วิ)', 'รอ ~30 วินาที หรือกด Fast Forward Time'],
              ['สามเหลี่ยมสีแดง (Red)', 'พอร์ตถูกปิด (Shutdown), เครื่องดับ หรือสายผิดชนิด', 'สั่ง no shutdown บน Router หรือเปลี่ยนเป็นสาย Crossover'],
              ['สาย Serial สีแดง + นาฬิกา', 'พอร์ต Serial DCE ยังไม่กำหนด Clock Rate หรือยังปิดอยู่', 'สั่ง clock rate 64000 ฝั่ง DCE และ no shutdown ทั้ง 2 ฝั่ง']
            ]
          }
        },
        {
          heading: '4. ชุดคำสั่ง Cisco IOS CLI พื้นฐาน และโหมดจำลองแพ็กเก็ต (Simulation Mode)',
          body: 'ในการตั้งค่า Router Cisco ผ่านหน้าจอ CLI ต้องไล่เข้าโหมดตามลำดับและเปิดใช้งานอินเทอร์เฟซด้วยคำสั่ง no shutdown เสมอ เมื่อทดสอบส่ง Simple PDU (ICMP) ข้ามวงเครือข่ายในครั้งแรก (First Attempt) ระบบมักแสดงสถานะ Failed ชั่วคราวเนื่องจาก Router ต้องใช้แพ็กเก็ตแรกส่งคำร้อง ARP เพื่อค้นหา MAC Address ของอุปกรณ์ปลายทาง และเมื่อกดส่งซ้ำครั้งที่สอง (Second Attempt) แพ็กเก็ตจะส่งถึงปลายทางแบบ Successful 100% พร้อมเปลี่ยน Source/Destination MAC ที่ระดับ Layer 2 เมื่อผ่าน Router',
          table: {
            headers: ['โหมดการทำงาน (Mode)', 'คำสั่ง Cisco IOS CLI', 'หน้าที่ / ผลลัพธ์ของคำสั่ง'],
            rows: [
              ['User EXEC (>)', 'enable', 'เข้าสู่โหมด Privileged EXEC (#) เพื่อบริหารจัดการขั้นสูง'],
              ['Privileged EXEC (#)', 'configure terminal', 'เข้าสู่โหมด Global Configuration (config)#'],
              ['Global Config', 'hostname R1_PoliChiangMai', 'ตั้งชื่อโฮสต์ของอุปกรณ์เราเตอร์ตามมาตรฐานองค์กร'],
              ['Global Config', 'interface GigabitEthernet 0/0', 'เลือกอินเทอร์เฟซ G0/0 เพื่อตั้งค่าหมายเลขไอพี'],
              ['Interface Config', 'ip address 192.168.1.1 255.255.255.0', 'กำหนด IP Address และ Subnet Mask ให้พอร์ตเกตเวย์'],
              ['Interface Config', 'no shutdown', 'เปิดใช้งานพอร์ต ทำให้สถานะไฟเปลี่ยนจากสีแดงเป็นสีเขียว']
            ]
          }
        }
      ]
    },
    worksheet: {
      title: 'ใบงานที่ 14: การออกแบบเครือข่าย SOHO และจำลองระบบด้วย Cisco Packet Tracer',
      totalScore: 10,
      items: [
        {
          id: 'w14-q1',
          type: 'matching',
          points: 2,
          prompt: 'ภารกิจตรวจเช็กหน้างาน Packet Tracer: จับคู่ไฟสถานะลิงก์ (Link-LED) และองค์ประกอบตู้ Rack ทางซ้าย ให้ตรงกับความหมายหรือวิธีแก้ไขทางขวา',
          pairs: [
            {
              left: 'สามเหลี่ยมสีเขียว (Green LED)',
              right: 'Link Up / Protocol Up ลิงก์เชื่อมต่อพร้อมรับส่งข้อมูลแล้ว'
            },
            {
              left: 'วงกลมสีส้มกะพริบ (Amber LED)',
              right: 'Switch กำลังตรวจลูป STP (~30 วินาที) กด Fast Forward Time ได้'
            },
            {
              left: 'สามเหลี่ยมสีแดง (Red LED) บนพอร์ต Router',
              right: 'พอร์ตถูกปิดค่าเริ่มต้น ต้องพิมพ์คำสั่ง no shutdown เพื่อเปิดลิงก์'
            },
            {
              left: 'Patch Panel ในตู้ Rack 19 นิ้ว',
              right: 'แผงรวมสายฝังผนังเข้าหัว IDC Punch-Down และติดป้าย Labeling ง่ายต่อการซ่อมบำรุง'
            }
          ],
          explanation: 'การอ่านไฟ Link-LED ช่วยวินิจฉัยปัญหาใน Packet Tracer ได้ทันที (เขียว=พร้อม, ส้ม=รอ STP, แดง=Shutdown/สายผิด) ส่วน Patch Panel ในตู้ Rack 19 นิ้วช่วยจัดระเบียบสายฝังผนังจาก Wall Outlet ก่อนต่อเข้า Switch'
        },
        {
          id: 'w14-q2',
          type: 'classify',
          points: 2,
          prompt: 'ช่างเดินสายต้องเลือกสายทองแดงให้ถูกคู่! จำแนกการเชื่อมต่ออุปกรณ์ใน Cisco Packet Tracer ต่อไปนี้ว่าต้องใช้สายตรง (Straight-Through) หรือสายไขว้ (Crossover)',
          categories: ['Straight-Through (สายตรง)', 'Crossover (สายไขว้)'],
          cases: [
            {
              text: 'เชื่อมต่อ PC พนักงาน เข้ากับพอร์ต Fa0/1 ของ Switch Catalyst 2960',
              category: 'Straight-Through (สายตรง)'
            },
            {
              text: 'เชื่อมต่อ Router Cisco 2911 (G0/0) เข้ากับพอร์ต Uplink ของ Switch',
              category: 'Straight-Through (สายตรง)'
            },
            {
              text: 'เชื่อมต่อ Switch ชั้น 1 เข้ากับ Switch ชั้น 2 โดยตรง (ไม่มี Auto-MDIX)',
              category: 'Crossover (สายไขว้)'
            },
            {
              text: 'เชื่อมต่อ Router เข้ากับ PC โดยตรงเพื่อทดสอบลิงก์แบบจุดต่อจุด',
              category: 'Crossover (สายไขว้)'
            }
          ],
          explanation: 'หลักจำง่ายๆ: อุปกรณ์ต่างชนิดกัน (PC–Switch, Router–Switch, AP–Switch) ใช้สายตรง Straight-Through ส่วนอุปกรณ์ชนิดเดียวกัน (Switch–Switch, PC–PC, Router–PC ซึ่งขา Tx/Rx ตรงกัน) ใช้สายไขว้ Crossover'
        },
        {
          id: 'w14-q3',
          type: 'ordering',
          points: 2,
          prompt: 'จำลองบทบาทผู้ดูแลระบบตั้งค่า Router R1 ใน Cisco Packet Tracer: เรียงลำดับขั้นตอนตั้งค่าพอร์ต GigabitEthernet 0/0 จากเริ่มต้นจนทดสอบส่งข้อมูลสำเร็จ',
          correctOrder: [
            'พิมพ์ enable เพื่อเข้าสู่โหมด Privileged EXEC (#) จากโหมด User EXEC (>)',
            'พิมพ์ configure terminal เพื่อเข้าสู่โหมด Global Configuration (config)#',
            'พิมพ์ interface GigabitEthernet 0/0 เพื่อเลือกพอร์ตที่ต้องการกำหนดค่า',
            'กำหนด IP และเปิดพอร์ตด้วยคำสั่ง ip address 192.168.1.1 255.255.255.0 และ no shutdown',
            'ส่ง Simple PDU ทดสอบ 2 ครั้ง (ครั้งแรกสร้างตาราง ARP, ครั้งที่สองขึ้น Successful 100%)'
          ],
          explanation: 'การตั้งค่า Cisco IOS ต้องไต่ระดับโหมดตามลำดับ User (>) → Privileged (#) → Global Config (config)# → Interface (config-if)# เพื่อตั้ง IP และเปิดพอร์ต จากนั้นทดสอบส่ง PDU 2 ครั้งเพื่อให้ ARP ค้นหา MAC ปลายทางก่อน'
        },
        {
          id: 'w14-q4',
          type: 'input',
          points: 2,
          prompt: 'ในโปรแกรม Cisco Packet Tracer เมื่อต่อสายจาก Router Cisco 2911 (G0/0) เข้ากับ Switch แล้วไฟสถานะยังเป็นสามเหลี่ยมสีแดง ต้องพิมพ์คำสั่ง Cisco IOS ใดในโหมด Interface Config เพื่อเปิดใช้งานพอร์ตให้ไฟเปลี่ยนเป็นสีเขียว?',
          placeholder: 'พิมพ์คำสั่ง Cisco IOS เช่น no ...',
          answer: 'no shutdown',
          acceptedAnswers: ['no shutdown', 'no shut', 'no sh', 'NO SHUTDOWN', 'NO SHUT'],
          explanation: 'พอร์ตของ Cisco Router ถูกปิดโดยค่าเริ่มต้น (Administratively Down) ต้องพิมพ์คำสั่ง no shutdown (หรือย่อ no shut) ในโหมด Interface Config เพื่อให้ลิงก์เปลี่ยนเป็น Up (ไฟสีเขียว)'
        },
        {
          id: 'w14-q5',
          type: 'analysis',
          points: 2,
          prompt: 'กรณีศึกษาหน้างาน: ออฟฟิศเปิดใหม่มีจุดต่อสาย LAN ทั้งหมด 15 จุด และต้องลากสายจากตู้ Rack หลักไปยังห้องประชุมอีกฝั่งระยะทาง 125 เมตร จงวิเคราะห์และเสนอแนวทางออกแบบระบบที่ถูกต้อง โดยระบุ (1) ขนาด Switch ที่เหมาะสมตามกฎเผื่อโต 30% (2) วิธีแก้ปัญหาระยะสาย 125 เมตร และ (3) การจัดระเบียบในตู้ Rack / แบ่งผังหรือ VLAN',
          placeholder: 'เช่น ต้องใช้ Switch 24 พอร์ตเพราะ 15×1.3 = 19.5 พอร์ต ส่วนระยะสาย 125 เมตรเกินกฎ 100 เมตรของ UTP จึงควรใช้ Fiber Optic หรือวาง Switch กลางทาง พร้อมจัด Patch Panel และเขียนผัง Physical/Logical...',
          minLength: 20,
          requiredConcepts: 2,
          rubricConcepts: [
            {
              label: 'กฎเผื่อพอร์ต ≥ 30% เลือก Switch 24 พอร์ต',
              keywords: ['24', '24 พอร์ต', '30%', 'เผื่อพอร์ต', '19.5', '20 พอร์ต', 'scalability', 'เผื่อขยาย']
            },
            {
              label: 'กฎสาย UTP ≤ 100 เมตร และทางแก้ด้วย Fiber / Switch กลางทาง',
              keywords: ['100', '100 เมตร', '100 ม', 'fiber', 'ไฟเบอร์', 'ใยแก้ว', 'switch กลาง', 'สวิตช์กลาง', 'ลดทอน', 'attenuation']
            },
            {
              label: 'การจัดตู้ Rack / Patch Panel / ผัง Physical & Logical หรือ VLAN',
              keywords: ['rack', 'ตู้แร็ก', 'patch panel', 'label', 'ป้าย', 'vlan', 'physical', 'logical', 'ผัง']
            }
          ],
          sampleAnswer: '1) คำนวณพอร์ตเผื่อโต 30%: 15 × 1.3 = 19.5 พอร์ต จึงต้องเลือก Switch 24 พอร์ต (ไม่ใช่ 16 พอร์ต) 2) ระยะสาย 125 เมตรเกินกฎมาตรฐานสาย UTP 100 เมตร ทำให้สัญญาณลดทอน ต้องเปลี่ยนเป็นสาย Fiber Optic หรือวาง Switch กระจายจุดกลางทาง 3) จัดระเบียบสายในตู้ Rack 19 นิ้วผ่าน Patch Panel ติดป้าย Labeling และจัดทำผัง Physical คู่กับ Logical Diagram (หรือแบ่ง VLAN แยกแผนก)',
          explanation: 'การออกแบบ SOHO ที่ดีต้องยึด 2 กฎเหล็ก (สาย UTP ≤ 100 ม. และเผื่อพอร์ต ≥ 30% → 24 พอร์ต) ควบคู่การจัดระเบียบตู้ Rack ผ่าน Patch Panel และทำผัง Physical/Logical ให้ครบก่อนเดินสายจริง'
        }
      ]
    }
  };

  /* ========================================================================
     UNIT w16 — สัปดาห์ที่ 16: การสืบค้นข้อมูลขั้นสูงและบริการบนระบบ Cloud
     ======================================================================== */
  NetLab.DEMO_UNITS.w16 = {
    id: 'w16',
    weekLabel: 'สัปดาห์ที่ 16',
    title: 'การสืบค้นข้อมูลขั้นสูงและบริการบนระบบ Cloud',
    objectives: [
      'อธิบายกลไกการทำงานของ Search Engine 3 ขั้น และใช้คำสั่ง Search Operators 6 รูปแบบร่วมกับเกณฑ์ CRAAP ค้นหาเอกสารเทคนิคทางการได้',
      'จำแนกบริการ Cloud Computing ทั้ง 3 รูปแบบ (IaaS, PaaS, SaaS) และขอบเขตความรับผิดชอบระหว่างผู้ให้บริการกับผู้ใช้งานได้ถูกต้อง',
      'กำหนดสิทธิ์การแชร์ไฟล์บน Cloud Storage (Viewer, Commenter, Editor) และวางแผนสำรองข้อมูลตามกฎสากล 3-2-1 Backup Rule ได้'
    ],
    slides: [
      {
        num: 1,
        tag: '6.1 • สถานการณ์จริงหน้างาน',
        title: 'ค้นหาเจอช้า & ไฟล์หายเมื่อคอมพ์พัง',
        lead: 'งานเครือข่ายยุคใหม่ต้องสืบค้นคู่มือทางการได้ในไม่กี่วินาที และจัดเก็บ/สำรองข้อมูลบน Cloud อย่างปลอดภัย',
        keyStats: [
          { value: '6 คำสั่ง', label: 'Search Operators หลัก', note: 'กรองผลนับล้านให้เหลือเฉพาะคู่มือทางการ' },
          { value: '5 เกณฑ์', label: 'CRAAP Checklist', note: 'ตรวจความน่าเชื่อถือก่อนนำไปตั้งค่าจริง' },
          { value: '3-2-1', label: 'กฎสำรองข้อมูลสากล', note: 'ป้องกันไฟล์หายจากเครื่องพังและ Ransomware' }
        ],
        visualCards: [
          {
            icon: 'search',
            badge: 'Situation',
            title: 'เปิดสเปกอุปกรณ์ด่วนข้ามหลายเครื่อง',
            desc: 'ช่างเทคนิคต้องค้นคู่มือเราเตอร์/Switch อย่างรวดเร็ว และสลับทำงานข้าม Laptop, Tablet และมือถือ'
          },
          {
            icon: 'alert',
            badge: 'Complication',
            title: 'เจอเว็บโฆษณา & แชร์ผิดสิทธิ์ / Ransomware',
            desc: 'ค้นกว้างเจอแต่ร้านค้า แชร์ลิงก์ผิดสิทธิ์จนไฟล์ถูกแก้ และพึ่ง Auto-Sync จนมัลแวร์ซิงค์ล็อกไฟล์ขึ้น Cloud'
          },
          {
            icon: 'shield',
            badge: 'Solution',
            title: 'Search Operators + CRAAP + Cloud 3-2-1',
            desc: 'ใช้ 6 Operators กรองเอกสารทางการ ประเมินด้วย CRAAP คุมสิทธิ์ Cloud Storage และสำรองตามกฎ 3-2-1'
          }
        ],
        takeaway: 'ความเร็วในการหาคู่มือที่ถูกต้อง + วินัยการตั้งสิทธิ์และสำรองข้อมูล 3-2-1 คือเกราะป้องกันสำคัญของช่างไอที'
      },
      {
        num: 2,
        tag: '6.1.1 • กลไก Search Engine',
        title: 'เบื้องหลัง 3 ขั้นของ Search Engine: Crawling → Indexing → Ranking',
        lead: 'Search Engine ไม่ได้วิ่งไปค้นหน้าเว็บทั่วโลกสดๆ ตอนเรากด Enter แต่ค้นจากฐานข้อมูลดัชนีที่จัดเตรียมไว้แล้ว',
        keyStats: [
          { value: 'Crawler', label: 'บอทไต่เก็บหน้าเว็บ', note: 'เก็บข้อความ หัวเรื่อง และลิงก์ล่วงหน้าตลอดเวลา' },
          { value: 'Index DB', label: 'ฐานข้อมูลดัชนีกลาง', note: 'ค้นจากดัชนีที่จัดหมวดแล้ว จึงตอบกลับในเสี้ยววินาที' },
          { value: 'SERP', label: 'ผลลัพธ์จัดอันดับ', note: 'เรียงตามความตรงประเด็น ความน่าเชื่อถือ และ HTTPS' }
        ],
        steps: [
          { label: 'ขั้นที่ 1', title: 'Crawling (ไต่เก็บข้อมูล)', desc: 'ส่งบอทอัตโนมัติ (Web Crawler / Spider) วิ่งตามลิงก์เก็บข้อความ หัวเรื่อง และแท็กทั่วอินเทอร์เน็ต' },
          { label: 'ขั้นที่ 2', title: 'Indexing (จัดทำดัชนี)', desc: 'วิเคราะห์แยกคำสำคัญ (Keywords) นามสกุลไฟล์ และจัดเรียงลงฐานข้อมูลดัชนีขนาดมหึมา' },
          { label: 'ขั้นที่ 3', title: 'Ranking (จัดอันดับ SERP)', desc: 'อัลกอริทึมเทียบความตรงประเด็น ความทันสมัย ความน่าเชื่อถือ และ HTTPS เพื่อจัดลำดับแสดงผล' }
        ],
        takeaway: 'เพราะ Search Engine ค้นจากดัชนี (Index) การใส่ Search Operators จึงสั่งกรองฐานข้อมูลได้แม่นยำและตัดโฆษณาออกได้ทันที'
      },
      {
        num: 3,
        tag: '6.1.1 • 6 Search Operators',
        title: 'กรวยกรองผลลัพธ์ (Search Funnel) ด้วย 6 Search Operators',
        layout: 'split',
        lead: 'ลดผลลัพธ์นับสิบล้านหน้าที่ปนเว็บขายของ ให้เหลือเฉพาะคู่มือ PDF ทางการจากผู้ผลิตโดยตรง',
        steps: [
          { label: 'กว้างมาก', title: '"SOHO design" → 10,000,000+ หน้า', desc: 'ปนเว็บขายของ รีวิว และบทความทั่วไปที่ไม่ได้มาตรฐาน' },
          { label: 'กรองโดเมน', title: 'ใส่ site:cisco.com → ~12,000 หน้า', desc: 'จำกัดเฉพาะเอกสารจากเว็บไซต์ผู้ผลิต Cisco โดยตรง' },
          { label: 'เจาะไฟล์', title: 'ใส่ filetype:pdf -gaming → 3 Official PDFs!', desc: 'ได้คู่มือ PDF ทางการพร้อมใช้งานทันที ตัดโฆษณาเกมมิ่งออก 100%' }
        ],
        cliExample: {
          title: 'Search Query Funnel — กรองผลจาก 10M+ เหลือ 3 Official PDFs',
          lines: [
            { kind: 'warn', text: 'Query 1: SOHO design                    -> ~10,000,000+ results' },
            { kind: 'normal', text: 'Query 2: site:cisco.com "SOHO design"   -> ~12,000 results' },
            { kind: 'cmd', text: 'Query 3: site:cisco.com filetype:pdf "Catalyst 2960" datasheet -gaming' },
            { kind: 'ok', text: 'Result : 3 Official Cisco PDF Datasheets (ตรงสเปก 100%)' }
          ]
        },
        table: {
          headers: ['Operator', 'หน้าที่และการทำงาน', 'ตัวอย่างคำสั่งใช้งานจริง'],
          rows: [
            ['"..."', 'ค้นหาข้อความเรียงตรงตัวทุกอักษร', '"Cisco Packet Tracer" lab'],
            ['site:', 'จำกัดผลลัพธ์เฉพาะโดเมนหรือเว็บที่ระบุ', 'site:cisco.com VLAN config'],
            ['filetype:', 'เจาะจงนามสกุลไฟล์เอกสาร (pdf, pptx, png)', 'filetype:pdf RFC 1918 IP'],
            ['-', 'ตัดผลลัพธ์ที่มีคำที่ไม่ต้องการออกทันที', 'wifi router specs -gaming'],
            ['OR', 'ค้นหาคำทางเลือกคำใดคำหนึ่ง (พิมพ์ตัวใหญ่)', 'WPA2 OR WPA3 wireless'],
            ['intitle:', 'ค้นหาเฉพาะหน้าเว็บที่มีคำนั้นในหัวเรื่อง', 'intitle:"subnet mask" guide']
          ]
        },
        takeaway: 'ผสานหลาย Operators ในบรรทัดเดียว เช่น site:cisco.com filetype:pdf "Catalyst 2960" datasheet -gaming เพื่อเจอเอกสารตรงสเปก 100%'
      },
      {
        num: 4,
        tag: '6.1.1 • Syntax Traps',
        title: 'กฎไวยากรณ์ 3 ข้อที่ห้ามพลาด (Exam Alert!)',
        layout: 'split',
        lead: 'จุดผิดพลาดเล็กน้อยด้านการเว้นวรรคและตัวพิมพ์ใหญ่ ทำให้ตัวกรอง Search Operators ไม่ทำงาน',
        bullets: [
          '1. ห้ามเว้นวรรคหลังโคลอน (:) — ต้องพิมพ์ site:cisco.com หรือ filetype:pdf ติดกันทันที',
          '2. ห้ามเว้นวรรคหลังเครื่องหมายลบ (-) — ต้องพิมพ์ -gaming ติดกันทันทีเพื่อตัดคำนั้นออก',
          '3. คำว่า OR ต้องพิมพ์ตัวพิมพ์ใหญ่ทั้งหมด — หากพิมพ์ or ตัวเล็ก ระบบจะมองเป็นคำเชื่อมทั่วไป'
        ],
        cliExample: {
          title: 'ตัวอย่างคำสั่งค้นหาจริงจากใบงานที่ 16',
          lines: [
            { kind: 'cmd', text: '"Event ID 4013" "DNS Server" site:learn.microsoft.com' },
            { kind: 'ok', text: '✓ ค้น Error 4013 ตรงตัวจากเอกสารทางการของ Microsoft' },
            { kind: 'cmd', text: '"T568B" diagram filetype:png OR filetype:jpg' },
            { kind: 'ok', text: '✓ ได้ผังสีสายแลน T568B ทั้งไฟล์ PNG และ JPG' },
            { kind: 'warn', text: '✗ ผิด: site: cisco.com filetype: pdf - gaming or datasheet' }
          ]
        },
        compare: {
          left: {
            title: 'รูปแบบที่ถูกต้อง ✓',
            badge: 'ตัวกรองทำงาน 100%',
            items: [
              'site:cisco.com filetype:pdf (ไม่มีช่องว่างหลังโคลอน)',
              'datasheet -gaming (ไม่มีช่องว่างหลังเครื่องหมายลบ)',
              'filetype:png OR filetype:jpg (OR ตัวพิมพ์ใหญ่ทั้งหมด)'
            ]
          },
          right: {
            title: 'รูปแบบที่ผิด ✗ (กับดักข้อสอบ)',
            badge: 'ตัวกรองไม่ทำงาน',
            items: [
              'site: cisco.com หรือ filetype: pdf (เผลอเคาะเว้นวรรค)',
              'datasheet - gaming (เว้นวรรคหลังลบ ระบบไม่ตัดคำ)',
              'WPA2 or WPA3 (พิมพ์ or ตัวเล็กไม่ถือเป็นตัวดำเนินการ)'
            ]
          }
        },
        takeaway: 'ตรวจ 3 จุดก่อนกดค้นหาทุกครั้ง: หลัง : ติดกัน, หลัง - ติดกัน, และ OR ตัวพิมพ์ใหญ่เสมอ'
      },
      {
        num: 5,
        tag: '6.1.1 • เกณฑ์ CRAAP 5 ข้อ',
        title: 'ประเมินความน่าเชื่อถือสารสนเทศด้วย CRAAP Checklist',
        lead: 'ก่อนนำค่าสเปก คำสั่งตั้งค่า หรือไดรเวอร์ไปใช้บนระบบจริง ต้องประเมินแหล่งที่มาด้วยหลัก CRAAP 5 ข้อ',
        visualCards: [
          {
            icon: 'clock',
            badge: 'C — Currency',
            title: 'เช็กความทันสมัย',
            desc: 'ดูปีที่เผยแพร่และเวอร์ชันเฟิร์มแวร์ล่าสุด ไม่นำคู่มือตกรุ่นมาตั้งค่าอุปกรณ์ใหม่'
          },
          {
            icon: 'award',
            badge: 'A — Authority',
            title: 'โดเมนทางการเชื่อถือสูงสุด',
            desc: 'ผู้ผลิต (cisco.com, intel.com), สถาบันการศึกษา (.ac.th, .edu), รัฐ (.go.th), ietf.org, ieee.org'
          },
          {
            icon: 'check-circle',
            badge: 'R & A',
            title: 'ตรงรุ่น & แม่นยำตรวจสอบได้',
            desc: 'ตรงรุ่นอุปกรณ์ที่กำลังซ่อม มีแหล่งอ้างอิงชัดเจน และตัวเลขสเปกตรงกันหลายแหล่ง'
          },
          {
            icon: 'shield',
            badge: 'P — Purpose',
            title: 'แยกความรู้จากโฆษณาแฝง',
            desc: 'ระวังเว็บโฆษณาแฝงหรือลิงก์โหลดไดรเวอร์ปลอมที่อาจแถมมัลแวร์ทำระบบล่ม'
          }
        ],
        table: {
          headers: ['เกณฑ์ CRAAP', 'คำถามหลัก', 'จุดตรวจสอบสำคัญ'],
          rows: [
            ['C — Currency', 'เผยแพร่/อัปเดตเมื่อไร?', 'วันที่ปรับปรุงล่าสุด ไม่ใช้คู่มือตกรุ่น'],
            ['R — Relevance', 'ตรงกับโจทย์เทคนิคไหม?', 'ตรงรุ่นอุปกรณ์และระดับความลึกที่ต้องการ'],
            ['A — Authority', 'ใครเป็นผู้เขียน/เจ้าของ?', 'โดเมนผู้ผลิต, .ac.th, .go.th, ietf.org'],
            ['A — Accuracy', 'ข้อมูลถูกต้องแค่ไหน?', 'มีแหล่งอ้างอิง ตัวเลขสเปกตรงกันหลายแหล่ง'],
            ['P — Purpose', 'สร้างเพื่อจุดประสงค์ใด?', 'ให้ความรู้วิชาการ vs โฆษณาแฝงขายสินค้า']
          ]
        },
        takeaway: 'อย่าโหลดไดรเวอร์หรือก๊อปคำสั่งจากเว็บโฆษณาแฝงที่ไร้แหล่งอ้างอิง เพราะอาจติดมัลแวร์หรือทำระบบล่ม'
      },
      {
        num: 6,
        tag: '6.1.2 • Cloud Services 3 ชั้น',
        title: 'Cloud Computing: เปรียบเทียบ IaaS, PaaS และ SaaS',
        lead: 'เปลี่ยนจากการซื้อเซิร์ฟเวอร์ตั้งเอง (On-Premises) มาใช้บริการคลาวด์แบบ On-Demand, Pay-as-you-go และ Elastic Scale',
        keyStats: [
          { value: 'On-Demand', label: 'เปิดใช้ได้ทันที', note: 'ไม่ต้องรอสั่งซื้อและติดตั้งเซิร์ฟเวอร์เอง' },
          { value: 'Pay-as-you-go', label: 'จ่ายตามการใช้งานจริง', note: 'ลดต้นทุนฮาร์ดแวร์และค่าไฟห้องเซิร์ฟเวอร์' },
          { value: 'Elastic Scale', label: 'ขยาย–ลดขนาดยืดหยุ่น', note: 'เพิ่มทรัพยากรรองรับผู้ใช้จำนวนมากได้ทันที' }
        ],
        visualCards: [
          {
            icon: 'server',
            badge: 'IaaS',
            title: 'Infrastructure as a Service',
            desc: 'เช่าฮาร์ดแวร์เสมือน (VM, Network, Storage) ผู้ใช้ลงและดูแล OS/App เอง เช่น AWS EC2, Google Compute Engine'
          },
          {
            icon: 'cpu',
            badge: 'PaaS',
            title: 'Platform as a Service',
            desc: 'ผู้ให้บริการดูแล OS และ Runtime ให้พร้อม นักพัฒนาแค่เขียนโค้ดและจัดการข้อมูล เช่น Firebase, Google App Engine'
          },
          {
            icon: 'globe',
            badge: 'SaaS',
            title: 'Software as a Service',
            desc: 'ซอฟต์แวร์พร้อมใช้งานทันทีผ่านเบราว์เซอร์ ผู้ให้บริการดูแลครบ 100% เช่น Google Workspace, Microsoft 365, Google Drive'
          }
        ],
        table: {
          headers: ['รูปแบบบริการ', 'ผู้ให้บริการดูแล', 'ผู้ใช้งานดูแล', 'ตัวอย่างบริการจริง'],
          rows: [
            ['On-Premises', 'ไม่มี (องค์กรดูแลเองทั้งหมด)', 'Hardware, Network, OS, App, Data', 'ตู้ Rack Server ในห้องวิทยาเขต'],
            ['IaaS', 'Hardware, Network, Virtualization', 'OS, Runtime, Application, Data', 'AWS EC2, Google Compute Engine, Azure VM'],
            ['PaaS', 'Hardware, Virtualization, OS, Runtime', 'Application Code และ Data', 'Firebase, Google App Engine, Heroku'],
            ['SaaS', 'ดูแลระบบทั้งหมดถึงตัวซอฟต์แวร์', 'จัดการไฟล์ข้อมูลและสิทธิ์ผู้ใช้', 'Google Drive/Docs, Microsoft 365, Canva']
          ]
        },
        takeaway: 'ไล่ความรับผิดชอบง่ายๆ: IaaS คุมเองถึง OS, PaaS คุมเฉพาะโค้ดกับข้อมูล, ส่วน SaaS เปิดเบราว์เซอร์ใช้งานได้ทันที'
      },
      {
        num: 7,
        tag: '6.1.2 • Access Control & 3-2-1',
        title: 'สิทธิ์แชร์ Cloud Storage และกฎสำรองข้อมูลสากล 3-2-1',
        diagram: 'cloud-321-backup',
        lead: 'ป้องกันข้อมูลรั่วไหลด้วยการกำหนดสิทธิ์แบบน้อยที่สุด (Least Privilege) และป้องกันไฟล์หาย/Ransomware ด้วยกฎ 3-2-1',
        keyStats: [
          { value: '3 ชุด', label: '3 Copies (สำเนาข้อมูล)', note: '1 ชุดต้นฉบับใช้งาน + 2 ชุดสำรอง' },
          { value: '2 สื่อ', label: '2 Different Media', note: 'กระจายสื่อต่างชนิด เช่น SSD + NAS HDD' },
          { value: '1 Off-site', label: '1 ชุดนอกสถานที่', note: 'Cloud เข้ารหัส AES-256 + Version History' }
        ],
        visualCards: [
          {
            icon: 'lock',
            badge: 'Viewer',
            title: 'ผู้ดู (อ่านอย่างเดียว)',
            desc: 'เปิดอ่านเอกสารได้อย่างเดียว สามารถปิดสิทธิ์ดาวน์โหลด/พิมพ์สำหรับไฟล์สำคัญได้'
          },
          {
            icon: 'clipboard',
            badge: 'Commenter',
            title: 'ผู้แสดงความคิดเห็น',
            desc: 'ตรวจทานและพิมพ์ข้อเสนอแนะได้ แต่ไม่สามารถแก้ไขเนื้อหาต้นฉบับโดยตรง'
          },
          {
            icon: 'users',
            badge: 'Editor',
            title: 'ผู้แก้ไขร่วมกัน',
            desc: 'แก้ไขไฟล์ร่วมกันแบบ Real-time ควรจำกัดสิทธิ์เฉพาะอีเมลสมาชิกในทีมเท่านั้น'
          }
        ],
        bullets: [
          'กู้คืนจาก Ransomware: ห้ามจ่ายค่าไถ่เด็ดขาด! ให้ตัดเน็ตเครื่องที่ติดทันที → ล้างเครื่อง Clean Install → กู้ไฟล์จาก Cloud Version History หรือ Air-gapped Backup'
        ],
        takeaway: 'Auto-Sync อย่างเดียวไม่ใช่การสำรองข้อมูลที่สมบูรณ์ เพราะหากติด Ransomware ไฟล์ที่ถูกเข้ารหัสจะซิงค์ทับบน Cloud ด้วย จึงต้องมี Version History หรือ Air-gap เสมอ'
      }
    ],
    study: {
      summary: 'บทเรียนสัปดาห์ที่ 16 ครอบคลุมกลไกการทำงานของ Search Engine, เทคนิคการสืบค้นสารสนเทศทางเทคนิคด้วย 6 Search Operators และการประเมินความน่าเชื่อถือด้วยเกณฑ์ CRAAP ควบคู่กับการใช้งานบริการ Cloud Computing (IaaS/PaaS/SaaS), การกำหนดสิทธิ์แชร์ไฟล์ และการวางแผนสำรองข้อมูลตามกฎสากล 3-2-1',
      sections: [
        {
          heading: '1. กลไก Search Engine และ 6 คำสั่ง Search Operators ขั้นสูง',
          body: 'เครื่องมือค้นหา (Search Engine) ทำงานผ่าน 3 ขั้นตอนต่อเนื่องคือ (1) Crawling ส่ง Web Crawler/Spider ไต่เก็บหน้าเว็บ (2) Indexing แยกคำหลักและจัดทำดัชนีลงฐานข้อมูล และ (3) Ranking จัดอันดับผลลัพธ์ (SERP) ตามความตรงประเด็นและความน่าเชื่อถือ ช่างเครือข่ายจึงใช้ 6 Search Operators เพื่อกรองดัชนีให้เหลือเฉพาะเอกสารทางการได้อย่างแม่นยำ',
          table: {
            headers: ['ตัวดำเนินการ', 'ความหมายและการทำงาน', 'ตัวอย่างคำสั่งเชิงช่าง', 'ผลลัพธ์ที่ได้'],
            rows: [
              ['"คำตรงตัว"', 'ค้นหาวลีเรียงต่อกันตรงตัวทุกอักษร', '"Event ID 4013" "DNS Server"', 'พบบทความแก้ Error 4013 ตรงจุด'],
              ['site:', 'จำกัดเฉพาะโดเมนหรือเว็บไซต์ที่ระบุ', 'site:cisco.com catalyst 2960', 'ได้ข้อมูลทางการจากเว็บ Cisco เท่านั้น'],
              ['filetype:', 'ค้นเจาะจงตามนามสกุลไฟล์เอกสาร/ภาพ', 'filetype:pdf RFC 1918 IP', 'ได้เอกสารมาตรฐาน RFC 1918 ไฟล์ PDF'],
              ['-คำต้องห้าม', 'ตัดผลลัพธ์ที่มีคำนั้นออกทันที', 'wifi router specs -gaming', 'ได้สเปกเราเตอร์โดยตัดโฆษณารุ่นเกมมิ่ง'],
              ['OR', 'รวมผลที่มีคำใดคำหนึ่ง (พิมพ์ตัวใหญ่)', '"T568B" filetype:png OR filetype:jpg', 'ได้ผังสีสายแลนทั้งแบบ PNG และ JPG'],
              ['intitle:', 'ค้นเฉพาะหน้าที่มีคำนั้นในชื่อเรื่อง', 'intitle:"subnet mask" guide', 'พบบทความสอนคำนวณ Subnet โดยตรง']
            ]
          },
          callout: 'Syntax Traps 3 ข้อที่ห้ามพลาด: (1) ห้ามเว้นวรรคหลัง site: และ filetype: (2) ห้ามเว้นวรรคหลังเครื่องหมายลบ - และ (3) ตัวดำเนินการ OR ต้องพิมพ์เป็นตัวพิมพ์ใหญ่ทั้งหมด'
        },
        {
          heading: '2. การประเมินความน่าเชื่อถือแหล่งข้อมูลด้วยเกณฑ์ CRAAP',
          body: 'หลังสืบค้นพบเอกสาร ต้องตรวจสอบคุณภาพสารสนเทศทุกครั้งด้วยหลัก CRAAP Checklist 5 ประการ เพื่อป้องกันการนำค่าสเปกเก่าหรือข้อมูลผิดพลาดไปตั้งค่าบนอุปกรณ์เครือข่ายจริง',
          table: {
            headers: ['อักษรย่อ', 'ความหมาย', 'แนวทางตรวจสอบสำหรับงานไอที'],
            rows: [
              ['C — Currency', 'ความทันสมัย', 'เช็กปีที่เผยแพร่ เวอร์ชันเฟิร์มแวร์ และความสอดคล้องกับมาตรฐานปัจจุบัน'],
              ['R — Relevance', 'ความตรงประเด็น', 'เนื้อหาตรงกับรุ่นอุปกรณ์และปัญหาที่กำลังแก้ไขหรือไม่'],
              ['A — Authority', 'ความน่าเชื่อถือของผู้เขียน', 'ตรวจสอบโดเมนทางการ เช่น .ac.th, .go.th, cisco.com, learn.microsoft.com, ietf.org'],
              ['A — Accuracy', 'ความถูกต้องแม่นยำ', 'มีแหล่งอ้างอิงที่ตรวจสอบย้อนกลับได้ และค่าพารามิเตอร์ตรงกันหลายแหล่ง'],
              ['P — Purpose', 'วัตถุประสงค์', 'แยกให้ออกระหว่างคู่มือวิชาการที่ให้ความรู้ กับบทความโฆษณาขายสินค้า']
            ]
          }
        },
        {
          heading: '3. Cloud Computing และขอบเขตความรับผิดชอบ (IaaS / PaaS / SaaS)',
          body: 'Cloud Computing ช่วยให้องค์กรเข้าถึงทรัพยากรคอมพิวเตอร์ผ่านอินเทอร์เน็ตแบบ On-Demand, จ่ายตามจริง (Pay-as-you-go) และขยายขนาดยืดหยุ่น (Elastic Scalability) โดยแบ่งเป็น 3 ชั้นบริการหลักตามขอบเขตความรับผิดชอบร่วมกัน (Shared Responsibility)',
          table: {
            headers: ['ชั้นบริการ', 'ความหมาย', 'ส่วนที่ผู้ใช้ต้องดูแลเอง', 'ตัวอย่างการใช้งาน'],
            rows: [
              ['IaaS', 'Infrastructure as a Service (เช่าโครงสร้างพื้นฐาน)', 'OS, แพตช์ความปลอดภัย, แอปพลิเคชัน, ข้อมูล', 'AWS EC2, Google Compute Engine, Azure VM'],
              ['PaaS', 'Platform as a Service (เช่าแพลตฟอร์มพัฒนา)', 'ซอร์สโค้ดแอปพลิเคชัน และข้อมูล', 'Firebase, Google App Engine, Render'],
              ['SaaS', 'Software as a Service (เช่าซอฟต์แวร์พร้อมใช้)', 'จัดการไฟล์ข้อมูลและการตั้งสิทธิ์เข้าถึง', 'Google Workspace, Microsoft 365, Google Drive']
            ]
          }
        },
        {
          heading: '4. การกำหนดสิทธิ์ Cloud Storage และกฎสำรองข้อมูล 3-2-1 Backup Rule',
          diagram: 'cloud-321-backup',
          body: 'การใช้งาน Cloud Storage (Google Drive / OneDrive) ในทีมต้องกำหนดสิทธิ์การแชร์ให้เหมาะกับบทบาท ได้แก่ Viewer (ดูอย่างเดียว ปิดการดาวน์โหลดได้สำหรับเอกสารสำคัญ), Commenter (แสดงความคิดเห็นตรวจงานได้แต่แก้ต้นฉบับไม่ได้) และ Editor (แก้ไขร่วมกันแบบ Real-time โดยจำกัดเฉพาะอีเมลสมาชิก) ส่วนการสำรองข้อมูลเพื่อรับมือฮาร์ดดิสก์เสีย ภัยพิบัติ หรือ Ransomware ต้องยึดกฎ 3-2-1 เสมอ',
          table: {
            headers: ['องค์ประกอบกฎ 3-2-1', 'ความหมายและวิธีปฏิบัติจริง', 'ตัวอย่างสื่อและมาตรการป้องกัน'],
            rows: [
              ['3 ชุดข้อมูล (3 Copies)', 'เก็บต้นฉบับใช้งานจริง 1 ชุด + ชุดสำรองอีก 2 ชุด', 'Server NVMe SSD + Local NAS + Cloud Storage'],
              ['2 ชนิดสื่อ (2 Different Media)', 'กระจายบนสื่อบันทึกต่างชนิดกัน ป้องกันพังพร้อมกัน', 'NVMe SSD บนเซิร์ฟเวอร์ + HDD (RAID-1) บน NAS'],
              ['1 ชุดนอกสถานที่ (1 Off-site)', 'เก็บอย่างน้อย 1 ชุดนอกอาคาร ป้องกันไฟไหม้/น้ำท่วม/โจรกรรม', 'Cloud Storage เข้ารหัส AES-256 + เปิด Version History / Air-gap']
            ]
          },
          callout: 'แนวทางกู้คืนเมื่อโดน Ransomware: ห้ามจ่ายค่าไถ่โดยเด็ดขาด ให้ (1) ถอดสายแลน/ปิด Wi-Fi ตัดเครื่องออกจากเครือข่ายทันที (2) ฟอร์แมตลง OS ใหม่แบบ Clean Install และ (3) กู้ไฟล์จาก Cloud Version History หรือ Air-gapped Backup ย้อนกลับก่อนเวลาเกิดเหตุ'
        }
      ]
    },
    worksheet: {
      title: 'ใบงานที่ 16: การสืบค้นข้อมูลสารสนเทศทางเทคนิคและการใช้บริการ Cloud Storage',
      totalScore: 10,
      items: [
        {
          id: 'w16-q1',
          type: 'matching',
          points: 2,
          prompt: 'ภารกิจกรองข้อมูลขั้นเทพ: จับคู่ Search Operator ทางซ้าย ให้ตรงกับหน้าที่การกรองผลลัพธ์ทางขวา',
          pairs: [
            {
              left: 'site:cisco.com',
              right: 'จำกัดผลลัพธ์เฉพาะเว็บไซต์หรือโดเมนทางการที่ระบุเท่านั้น'
            },
            {
              left: 'filetype:pdf',
              right: 'ค้นหาเจาะจงเฉพาะไฟล์เอกสารตามนามสกุลที่ต้องการ (เช่น PDF, PPTX)'
            },
            {
              left: '"Catalyst 2960"',
              right: 'ค้นหาวลีที่เรียงคำตรงตัวทุกอักษร ไม่แยกคำออกจากกัน'
            },
            {
              left: '-gaming',
              right: 'ตัดหน้าเว็บหรือโฆษณาที่มีคำไม่ต้องการออกจากผลลัพธ์ทันที'
            }
          ],
          explanation: 'การใช้ Search Operators 4 ตัวนี้ร่วมกันโดยไม่เว้นวรรคหลังโคลอน (:) และเครื่องหมายลบ (-) จะช่วยกรองผลนับล้านให้เหลือเฉพาะคู่มือทางการที่แม่นยำ'
        },
        {
          id: 'w16-q2',
          type: 'ordering',
          points: 2,
          prompt: 'เบื้องหลัง Search Engine ทำงานอย่างไร? เรียงลำดับขั้นตอนตั้งแต่บอทเก็บข้อมูลเว็บจนถึงการตรวจสอบเอกสารก่อนนำไปใช้งานจริง',
          correctOrder: [
            'Crawling — ส่งบอท Web Crawler / Spider ไต่ตามลิงก์เพื่อเก็บเนื้อหาหน้าเว็บทั่วอินเทอร์เน็ต',
            'Indexing — แยกคำสำคัญ (Keywords) นามสกุลไฟล์ และจัดเรียงลงฐานข้อมูลดัชนีกลาง',
            'Ranking — อัลกอริทึมจัดอันดับผลลัพธ์ (SERP) ตามความตรงประเด็น ความน่าเชื่อถือ และ HTTPS',
            'CRAAP Check — ช่างเทคนิคประเมินความทันสมัย แหล่งที่มาทางการ และความถูกต้องก่อนนำไปตั้งค่าจริง'
          ],
          explanation: 'Search Engine ไม่ได้วิ่งไปค้นสดตอนกด Enter แต่ทำงานตามลำดับ Crawling → Indexing → Ranking แล้วผู้ใช้งานต้องตรวจสอบคุณภาพข้อมูลด้วยเกณฑ์ CRAAP (Currency, Relevance, Authority, Accuracy, Purpose) เสมอ'
        },
        {
          id: 'w16-q3',
          type: 'classify',
          points: 2,
          prompt: 'แยกชั้น Cloud ให้แม่น! จำแนกสถานการณ์การใช้งานและบริการ Cloud ต่อไปนี้ให้อยู่ในกลุ่ม IaaS, PaaS หรือ SaaS',
          categories: ['IaaS', 'PaaS', 'SaaS'],
          cases: [
            {
              text: 'เช่าเครื่องเสมือน AWS EC2 / Google Compute Engine แล้วต้องติดตั้งและอัปเดต OS Linux เอง',
              category: 'IaaS'
            },
            {
              text: 'นำซอร์สโค้ดเว็บแอปขึ้นรันบน Firebase / Google App Engine โดยไม่ต้องจัดการ OS เอง',
              category: 'PaaS'
            },
            {
              text: 'เปิดเบราว์เซอร์ทำงานเอกสารร่วมกันบน Google Workspace และแชร์ไฟล์สิทธิ์ Commenter บน Google Drive',
              category: 'SaaS'
            },
            {
              text: 'ใช้งานชุดสำนักงานออนไลน์ Microsoft 365 และออกแบบสไลด์บน Canva โดยผู้ให้บริการดูแลระบบทั้งหมด',
              category: 'SaaS'
            }
          ],
          explanation: 'แบ่งตามขอบเขตความรับผิดชอบ: IaaS เช่าโครงสร้างพื้นฐานและดูแล OS เอง, PaaS โฟกัสเฉพาะโค้ดและข้อมูลโดยผู้ให้บริการดูแล OS/Runtime, ส่วน SaaS คือซอฟต์แวร์พร้อมใช้งานผ่านเบราว์เซอร์ทันที'
        },
        {
          id: 'w16-q4',
          type: 'input',
          points: 2,
          prompt: 'ภารกิจค้นหาคู่มือทางการ (ห้ามเว้นวรรคหลังโคลอน!): จงพิมพ์คำสั่ง Google Search เพื่อค้นหาเอกสารนามสกุล PDF จากเว็บไซต์ cisco.com โดยเรียงจากตัวกรองโดเมน ตามด้วยตัวกรองนามสกุลไฟล์ (โครงสร้าง: site:... filetype:...)',
          placeholder: 'พิมพ์คำสั่ง เช่น site:example.com filetype:docx',
          answer: 'site:cisco.com filetype:pdf',
          acceptedAnswers: [
            'site:cisco.com filetype:pdf',
            'filetype:pdf site:cisco.com',
            'site:cisco.com filetype:pdf "catalyst 2960"',
            'site:cisco.com filetype:pdf "catalyst 2960" -gaming',
            'site:cisco.com filetype:pdf "catalyst 2960" datasheet -gaming'
          ],
          explanation: 'กฎ Syntax Traps ข้อสำคัญ: ห้ามเว้นวรรคหลังเครื่องหมายโคลอน (:) ต้องพิมพ์ site:cisco.com และ filetype:pdf ติดกันทันที เพื่อให้ Google ประมวลผลตัวกรองโดเมนและนามสกุลไฟล์ได้อย่างถูกต้อง'
        },
        {
          id: 'w16-q5',
          type: 'analysis',
          points: 2,
          prompt: 'สถานการณ์ฉุกเฉิน: เครื่องคอมพิวเตอร์ในสำนักงานติดมัลแวร์เรียกค่าไถ่ (Ransomware) และโฟลเดอร์ Cloud เปิด Auto-Sync ไว้ทำให้ไฟล์บน Cloud ถูกเข้ารหัสตามไปด้วย จงอธิบาย (1) วิธีวางแผนสำรองข้อมูลตามกฎ 3-2-1 Backup Rule ให้สมบูรณ์ และ (2) ขั้นตอนรับมือและกู้คืนข้อมูลอย่างปลอดภัยเมื่อเกิดเหตุ Ransomware',
          placeholder: 'อธิบายหลักสำรองข้อมูล 3-2-1 และขั้นตอนตัดการเชื่อมต่อ ล้างเครื่อง และกู้คืนข้อมูลอย่างปลอดภัย...',
          minLength: 20,
          requiredConcepts: 2,
          rubricConcepts: [
            {
              label: 'หลักการกฎสำรองข้อมูล 3-2-1 (3 ชุด / 2 สื่อ / 1 นอกสถานที่)',
              keywords: ['3-2-1', '3 ชุด', '2 ชนิด', '2 สื่อ', '1 ชุดนอกสถานที่', 'off-site', 'นอกสถานที่', 'nas', 'cloud']
            },
            {
              label: 'ห้ามจ่ายค่าไถ่และตัดเครื่องออกจากเครือข่ายทันที',
              keywords: ['ห้ามจ่าย', 'ไม่จ่าย', 'ค่าไถ่', 'ตัดเน็ต', 'ถอดสาย', 'ปิด wi-fi', 'ตัดเครือข่าย', 'clean install', 'ลง os ใหม่', 'ฟอร์แมต']
            },
            {
              label: 'การกู้คืนจาก Version History หรือ Air-gapped Backup',
              keywords: ['version history', 'เวอร์ชัน', 'ย้อนกลับ', 'air-gap', 'air-gapped', 'กู้ไฟล์', 'กู้คืน', 'สำรองออฟไลน์', 'aes-256']
            }
          ],
          sampleAnswer: '1) วางแผนสำรองข้อมูลตามกฎ 3-2-1 Backup Rule: เก็บข้อมูล 3 ชุด บนสื่อบันทึก 2 ชนิดที่ต่างกัน (เช่น SSD เครื่องหลัก + HDD บน NAS) และเก็บอย่างน้อย 1 ชุดนอกสถานที่ (Off-site) บน Cloud ที่เข้ารหัสและเปิด Version History หรือมี Air-gapped Backup 2) เมื่อติด Ransomware ห้ามจ่ายค่าไถ่ ให้ตัดเน็ต/ถอดสายแลนทันที ล้างเครื่อง Clean Install ลง OS ใหม่ แล้วกู้คืนไฟล์จาก Version History หรือชุดสำรองแบบ Air-gap ย้อนกลับก่อนเวลาเกิดเหตุ',
          explanation: 'Auto-Sync เพียงอย่างเดียวไม่สามารถป้องกัน Ransomware ได้เพราะไฟล์ที่ถูกเข้ารหัสจะซิงค์ทับทันที การยึดกฎ 3-2-1 ควบคู่ Version History / Air-gap และการตัดเน็ต-ล้างเครื่อง-กู้คืนโดยไม่จ่ายค่าไถ่คือมาตรฐานการรับมือที่ปลอดภัยที่สุด'
        }
      ]
    }
  };

  /* ========================================================================
     UNIT w17 — สัปดาห์ที่ 17: แนวโน้มเทคโนโลยีเครือข่าย พ.ร.บ. คอมพิวเตอร์ฯ และจรรยาบรรณไอที
     ======================================================================== */
  NetLab.DEMO_UNITS.w17 = {
    id: 'w17',
    weekLabel: 'สัปดาห์ที่ 17',
    title: 'แนวโน้มเทคโนโลยีเครือข่าย พ.ร.บ. คอมพิวเตอร์ฯ และจรรยาบรรณไอที',
    objectives: [
      'อธิบายแนวโน้มเทคโนโลยีเครือข่ายยุคใหม่ ได้แก่ IoT & Edge Computing, 5G/6G, Wi-Fi 7 (MLO), IPv6 และ SDN / AI-Ops ได้อย่างถูกต้อง',
      'วิเคราะห์พฤติกรรมและระบุมาตราความผิดพร้อมบทลงโทษสำคัญตาม พ.ร.บ. ว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์ พ.ศ. 2550 และ (ฉบับที่ 2) พ.ศ. 2560 ได้',
      'ประยุกต์ใช้หลักจรรยาบรรณวิชาชีพไอที 4 ประการ (PAPA) ในการปฏิบัติงานดูแลระบบเครือข่ายอย่างมีความรับผิดชอบได้'
    ],
    slides: [
      {
        num: 1,
        tag: '6.2 • ภาพรวมและสถานการณ์',
        title: 'ทำไมเครือข่ายยุคใหม่ต้องทั้ง "เร็ว (< 5 ms)" และ "ถูกกฎหมาย"?',
        diagram: 'cyberlaw-papa-trends',
        lead: 'เมื่อเซ็นเซอร์ IoT นับพันเชื่อมต่อพร้อมกัน ความหน่วงต่ำ การควบคุมอัตโนมัติ และการปฏิบัติตาม พ.ร.บ.คอมพิวเตอร์ฯ คือหัวใจหลัก',
        keyStats: [
          { value: '< 5 ms', label: 'ความหน่วง Edge Computing', note: 'ตัดสินใจฉุกเฉินหน้างานทันท่วงที' },
          { value: '≥ 90 วัน', label: 'เก็บ Traffic Log (ม.26)', note: 'หน้าที่ตามกฎหมายของสถานศึกษา/องค์กร' },
          { value: '4 หลัก', label: 'จรรยาบรรณไอที PAPA', note: 'Privacy • Accuracy • Property • Accessibility' }
        ],
        visualCards: [
          {
            icon: 'cpu',
            badge: 'Situation',
            title: 'อาคารและโรงงานติด IoT นับพันจุด',
            desc: 'กล้องอัจฉริยะและเซ็นเซอร์อุตสาหกรรมส่งข้อมูลผ่านเครือข่ายความเร็วสูงตลอด 24 ชั่วโมง'
          },
          {
            icon: 'alert',
            badge: 'Complication',
            title: 'ดีเลย์สูง (~48 ms) & เสี่ยงผิดกฎหมาย',
            desc: 'ส่งข้อมูลดิบขึ้น Cloud ทั้งหมดทำให้คอขวด และหากไม่เก็บ Log หรือใช้สิทธิ์ผิดจะผิด พ.ร.บ.คอมพิวเตอร์ฯ'
          },
          {
            icon: 'shield',
            badge: 'Solution',
            title: 'Edge + SDN ควบคู่ พ.ร.บ.ฯ & PAPA',
            desc: 'ประมวลผลหน้างานด้วย Edge (< 5 ms) + คุมศูนย์กลางด้วย SDN พร้อมเก็บ Log ≥ 90 วันและยึดจรรยาบรรณ'
          }
        ],
        takeaway: 'ความเก่งด้านเทคนิคเครือข่ายต้องเดินคู่กับความรับผิดชอบทางกฎหมายและจรรยาบรรณวิชาชีพเสมอ'
      },
      {
        num: 2,
        tag: '6.2.1 • IoT & Edge Computing',
        title: 'IoT ส่งขึ้น Cloud ล้วน (~48 ms) vs Edge Computing (< 5 ms)',
        lead: 'วาง Edge Gateway ประมวลผลใกล้เซ็นเซอร์หน้างาน ช่วยลดความหน่วง ประหยัดแบนด์วิดท์ และทำงานต่อได้แม้เน็ตหลุด',
        keyStats: [
          { value: '~48 ms', label: 'Remote Cloud ล้วน', note: 'ความหน่วงสูง (~30–80 ms) และเปลือง WAN' },
          { value: '3.2 ms', label: 'Edge Computing หน้างาน', note: 'ต่ำกว่า 5 ms เหมาะกับรถไร้คนขับและหุ่นยนต์' },
          { value: 'Offline Buffer', label: 'ทำงานต่อได้แม้เน็ตหลุด', note: 'บันทึกชั่วคราวและสั่งงานภายในต่ออัตโนมัติ' }
        ],
        compare: {
          left: {
            title: 'ส่งขึ้น Remote Cloud ล้วน',
            badge: 'Latency ~30–80 ms',
            items: [
              'ต้องส่งข้อมูลดิบจากเซ็นเซอร์ทั้งหมดข้าม WAN ทำให้เกิดคอขวดและดีเลย์สูง',
              'เปลืองแบนด์วิดท์อินเทอร์เน็ตและค่าส่งข้อมูลซ้ำซ้อนจำนวนมาก',
              'เมื่ออินเทอร์เน็ต WAN หลุด อุปกรณ์หน้างานอาจหยุดชะงักทันที'
            ]
          },
          right: {
            title: 'ประมวลผลที่ Edge Computing',
            badge: 'Latency < 5 ms',
            items: [
              'ลดความหน่วงเหลือระดับ 3.2 ms ตอบสนองเหตุฉุกเฉินและควบคุมเครื่องจักรได้ทันเวลา',
              'คัดกรองข้อมูลซ้ำซ้อนหน้างาน ส่งเฉพาะค่าผิดปกติหรือสรุปรายชั่วโมงขึ้น Cloud',
              'มี Offline Buffer ทำงานและสั่งงานอุปกรณ์ภายในต่อได้แม้เน็ตภายนอกหลุด'
            ]
          }
        },
        takeaway: 'Edge Computing ไม่ได้มาแทน Cloud แต่ทำงานร่วมกัน: Edge ตัดสินใจด่วนหน้างาน (< 5 ms), Cloud วิเคราะห์สถิติและ AI ภาพรวม'
      },
      {
        num: 3,
        tag: '6.2.1 • 5G/6G, Wi-Fi 7 & IPv6',
        title: 'มาตรฐานการเชื่อมต่อแห่งอนาคต: 5G/6G, Wi-Fi 7 และ IPv6',
        lead: 'โครงสร้างไร้สายความเร็วสูงพิเศษควบคู่พื้นที่แอดเดรส 128 บิต เพื่อรองรับอุปกรณ์ IoT นับหมื่นล้านชิ้นทั่วโลก',
        keyStats: [
          { value: '10–20 Gbps', label: 'เครือข่าย 5G', note: 'Latency ~1 ms • 1M อุปกรณ์/ตร.กม.' },
          { value: '100+ Gbps', label: 'เครือข่าย 6G', note: 'Latency < 0.1 ms • Sub-THz + AI-Native' },
          { value: '~46 Gbps', label: 'Wi-Fi 7 (802.11be)', note: 'Multi-Link Operation (MLO) รวมหลายย่าน' },
          { value: '128 บิต', label: 'แอดเดรส IPv6', note: '3.4×10^38 IP แก้ปัญหา IPv4 หมดโลก' }
        ],
        bullets: [
          'IoT หนาแน่นระดับ 1 ล้านอุปกรณ์/ตร.กม. ต้องการทั้งแบนด์วิดท์สูงจาก 5G/Wi-Fi 7 และพื้นที่แอดเดรสจาก IPv6 แทน IPv4 ที่หมดโลกแล้ว'
        ],
        table: {
          headers: ['เทคโนโลยี', 'ความเร็ว / ขนาด', 'จุดเด่นสำคัญ', 'การประยุกต์ใช้งาน'],
          rows: [
            ['5G', '10 – 20 Gbps', 'Latency ~1 ms, รองรับ 1M อุปกรณ์/ตร.กม.', 'โรงงานอัจฉริยะ, IoT หนาแน่น, รถไร้คนขับ'],
            ['6G', '100+ Gbps', 'Latency < 0.1 ms, Sub-THz + AI-Native', 'การสื่อสารโฮโลแกรม, การแพทย์ทางไกลขั้นสูง'],
            ['Wi-Fi 7 (802.11be)', 'สูงสุด ~46 Gbps', 'MLO (Multi-Link Operation) รวมหลายย่านความถี่', 'สตรีมมิ่ง 8K, งาน AR/VR, ออฟฟิศยุคใหม่'],
            ['IPv6', '128 บิต (3.4×10^38 IP)', 'แก้ปัญหา IPv4 32-bit หมดโลก รองรับความปลอดภัยดีขึ้น', 'จัดสรร IP ให้ทุกอุปกรณ์ IoT ทั่วโลก']
          ]
        },
        takeaway: 'จำคีย์เวิร์ดสอบ: Wi-Fi 7 = IEEE 802.11be + MLO (~46 Gbps), 5G = 1 ms / 1M devices/km², IPv6 = 128 บิต'
      },
      {
        num: 4,
        tag: '6.2.1 • SDN & AI-Ops',
        title: 'SDN (Software-Defined Networking) และเครือข่ายอัจฉริยะ AI-Ops',
        lead: 'เปลี่ยนจากการล็อกอินตั้งค่า CLI ทีละสวิตช์ มาเป็นการแยก Control Plane ไว้ที่ศูนย์กลางและสั่งงานอัตโนมัติ',
        compare: {
          left: {
            title: 'เครือข่ายแบบดั้งเดิม (Traditional)',
            badge: 'ตั้งค่าทีละสวิตช์',
            items: [
              'Switch ทุกตัวผูก Control Plane และ Data Plane ไว้ด้วยกัน',
              'มีอุปกรณ์ 24–200 ตัวต้องล็อกอิน CLI ตั้งค่าทีละเครื่อง',
              'ใช้เวลานาน เสี่ยงพิมพ์ผิด (Human Error) และสลับเส้นทางช้า'
            ]
          },
          right: {
            title: 'SDN + AI-Ops ยุคใหม่',
            badge: 'ควบคุมศูนย์กลางอัตโนมัติ',
            items: [
              'แยก Control Plane มารวมที่ SDN Controller และปล่อย Switch ทำ Data Plane',
              'ส่งนโยบายลงทุกสวิตช์ครั้งเดียวผ่าน OpenFlow / Southbound API (Zero-Touch)',
              'AI Self-Healing วิเคราะห์ Telemetry สลับเส้นทางสำรองและบล็อกภัยคุกคามอัตโนมัติ'
            ]
          }
        },
        steps: [
          { label: 'ชั้นแอป', title: 'Application & AI-Ops', desc: 'วิเคราะห์ Telemetry ตรวจจับสายหลุด คอขวด หรือภัยคุกคามแล้วทำ Self-Healing อัตโนมัติ' },
          { label: 'สมองกลาง', title: 'SDN Controller (Control Plane)', desc: 'รวมศูนย์การตัดสินใจเส้นทางและนโยบายความปลอดภัยไว้จุดเดียว' },
          { label: 'ช่องสั่งการ', title: 'OpenFlow / Southbound API', desc: 'ผลักค่า Config ลงอุปกรณ์เครือข่ายทั้งหมดพร้อมกัน (Zero-Touch Provisioning)' },
          { label: 'ชั้นส่งข้อมูล', title: 'Switches (Data Plane)', desc: 'โฟกัสการส่งต่อแพ็กเก็ตความเร็วสูงตามตารางเส้นทางที่ Controller กำหนด' }
        ],
        takeaway: 'หัวใจของ SDN คือ "แยก Control Plane ออกจาก Data Plane" แก้นโยบายครั้งเดียวที่ Controller มีผลครบทุก Switch ทันที'
      },
      {
        num: 5,
        tag: '6.2.2 • พ.ร.บ. คอมพิวเตอร์ฯ (1)',
        title: 'ฐานความผิดต่อระบบและข้อมูลคอมพิวเตอร์ (มาตรา 5, 6, 7, 9, 10)',
        lead: 'พระราชบัญญัติว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์ พ.ศ. 2550 และ (ฉบับที่ 2) พ.ศ. 2560 ที่นักศึกษาไอทีต้องรู้',
        keyStats: [
          { value: '6 ด. / 1 หมื่น', label: 'มาตรา 5', note: 'เข้าถึงระบบคอมพิวเตอร์โดยมิชอบ' },
          { value: '1 ปี / 2 หมื่น', label: 'มาตรา 6', note: 'เปิดเผยรหัส/มาตรการป้องกันโดยมิชอบ' },
          { value: '2 ปี / 4 หมื่น', label: 'มาตรา 7', note: 'เข้าถึงข้อมูลคอมพิวเตอร์โดยมิชอบ' },
          { value: '5 ปี / 1 แสน', label: 'มาตรา 9–10', note: 'ทำลาย/แก้ข้อมูล หรือยิง DoS/DDoS' }
        ],
        bullets: [
          'ความผิดกลุ่มนี้คุ้มครองทั้ง "ตัวระบบคอมพิวเตอร์" และ "ข้อมูลคอมพิวเตอร์" จากการแอบเข้าถึง แก้ไข ทำลาย หรือโจมตีระบบ'
        ],
        table: {
          headers: ['มาตรา', 'ฐานความผิด', 'ตัวอย่างพฤติกรรม', 'โทษสูงสุด'],
          rows: [
            ['มาตรา 5', 'เข้าถึงระบบคอมพิวเตอร์โดยมิชอบ', 'แอบเดารหัส Wi-Fi / ล็อกอินเครื่องผู้อื่น', 'คุก ≤ 6 เดือน หรือปรับ ≤ 10,000 บาท'],
            ['มาตรา 6', 'ล่วงรู้มาตรการป้องกันแล้วเปิดเผยโดยมิชอบ', 'นำรหัสผ่านเซิร์ฟเวอร์องค์กรไปแจกผู้อื่น', 'คุก ≤ 1 ปี หรือปรับ ≤ 20,000 บาท'],
            ['มาตรา 7', 'เข้าถึงข้อมูลคอมพิวเตอร์ที่มีการป้องกันโดยมิชอบ', 'แอบเปิดอ่าน/คัดลอกไฟล์ฐานข้อมูลลับ', 'คุก ≤ 2 ปี หรือปรับ ≤ 40,000 บาท'],
            ['มาตรา 9', 'ทำลาย แก้ไข เปลี่ยนแปลงข้อมูลผู้อื่นโดยมิชอบ', 'ลบไฟล์งาน/แก้ข้อมูลบนเซิร์ฟเวอร์โดยไม่มีสิทธิ์', 'คุก ≤ 5 ปี หรือปรับ ≤ 100,000 บาท'],
            ['มาตรา 10', 'รบกวน ขัดขวาง ทำให้ระบบผู้อื่นทำงานไม่ได้', 'ยิง DoS/DDoS หรือปล่อยมัลแวร์จนระบบล่ม', 'คุก ≤ 5 ปี หรือปรับ ≤ 100,000 บาท']
          ]
        },
        takeaway: 'จำขั้นบันไดโทษง่ายๆ: ม.5 เข้าระบบ (6 เดือน/1 หมื่น) → ม.6 เผยรหัส (1 ปี/2 หมื่น) → ม.7 เข้าข้อมูล (2 ปี/4 หมื่น) → ม.9–10 ทำลาย/DDoS (5 ปี/1 แสน)'
      },
      {
        num: 6,
        tag: '6.2.2 • พ.ร.บ. คอมพิวเตอร์ฯ (2)',
        title: 'สแปม ข้อมูลเท็จ ตัดต่อภาพ และหน้าที่เก็บ Log (มาตรา 11, 14, 16, 26)',
        lead: 'มาตราที่ปรับปรุงชัดเจนใน พ.ร.บ. คอมพิวเตอร์ฯ ฉบับที่ 2 พ.ศ. 2560 เกี่ยวข้องโดยตรงกับการใช้โซเชียลและงานผู้ดูแลระบบ',
        visualCards: [
          {
            icon: 'alert',
            badge: 'มาตรา 11',
            title: 'ปลอมแหล่งที่มา & ส่งสแปม',
            desc: 'วรรค 1 ปลอม/ปกปิดแหล่งที่มารบกวน (ปรับ ≤ 1 แสน) | วรรค 2 สแปมไร้ปุ่ม Unsubscribe (ปรับ ≤ 2 แสน)'
          },
          {
            icon: 'shield',
            badge: 'มาตรา 14',
            title: 'ข้อมูลปลอม/เท็จ & ลามกสาธารณะ',
            desc: 'นำเข้าข้อมูลปลอม/เท็จที่กระทบประชาชนหรือความมั่นคง หรือข้อมูลลามกสาธารณะ (คุก ≤ 5 ปี หรือปรับ ≤ 1 แสน)'
          },
          {
            icon: 'x-circle',
            badge: 'มาตรา 16',
            title: 'ตัดต่อภาพทำให้เสียชื่อเสียง',
            desc: 'นำเข้าภาพสร้าง/ตัดต่อ/ดัดแปลงทำให้ผู้อื่นเสียชื่อเสียง ถูกดูหมิ่น หรืออับอาย (คุก ≤ 3 ปี และปรับ ≤ 2 แสน)'
          },
          {
            icon: 'clock',
            badge: 'มาตรา 26',
            title: 'หน้าที่เก็บ Traffic Log ≥ 90 วัน',
            desc: 'ผู้ให้บริการ สถานศึกษา และองค์กรต้องเก็บรักษาข้อมูลจราจรทางคอมพิวเตอร์ไว้ไม่น้อยกว่า 90 วัน (ฝ่าฝืนปรับ ≤ 5 แสน)'
          }
        ],
        takeaway: 'ผู้ดูแลเครือข่ายโรงเรียน/องค์กรต้องตั้งค่า Syslog เก็บ Traffic Log อย่างน้อย 90 วันตามมาตรา 26 เพื่อเป็นหลักฐานเมื่อเกิดเหตุไซเบอร์'
      },
      {
        num: 7,
        tag: '6.2.2 • จรรยาบรรณไอที PAPA',
        title: 'จรรยาบรรณวิชาชีพไอที 4 หลัก (PAPA) และกรณีศึกษา Admin',
        lead: 'หลักจริยธรรมสารสนเทศ 4 ประการที่ช่างเทคนิคเครือข่ายและผู้ดูแลระบบต้องยึดถือตลอดการทำงาน',
        visualCards: [
          {
            icon: 'lock',
            badge: 'P — Privacy',
            title: 'ความเป็นส่วนตัว',
            desc: 'เคารพข้อมูลส่วนบุคคล ไม่แอบเปิดอ่านหรือคัดลอกข้อมูลผู้อื่นแม้ตนจะมีสิทธิ์ Administrator'
          },
          {
            icon: 'check-circle',
            badge: 'A — Accuracy',
            title: 'ความถูกต้องแม่นยำ',
            desc: 'ตรวจสอบความถูกต้องของข้อมูลและรายงาน ไม่บิดเบือนหรือปลอมแปลงบันทึก Log'
          },
          {
            icon: 'award',
            badge: 'P — Property',
            title: 'ทรัพย์สินทางปัญญา',
            desc: 'ไม่ละเมิดลิขสิทธิ์ซอฟต์แวร์ ใช้โปรแกรมถูกกฎหมาย และให้เครดิตแหล่งที่มาเสมอ'
          },
          {
            icon: 'users',
            badge: 'A — Accessibility',
            title: 'การเข้าถึงอย่างเหมาะสม',
            desc: 'ออกแบบระบบให้ผู้มีสิทธิ์เข้าถึงได้เท่าเทียม และป้องกันการเข้าถึงข้อมูลโดยมิชอบ'
          }
        ],
        compare: {
          left: {
            title: 'แนวปฏิบัติ Admin ที่ยึดหลัก PAPA ✓',
            badge: 'มืออาชีพ',
            items: [
              'ใช้สิทธิ์ Administrator เฉพาะงานบำรุงรักษาและป้องกันระบบตามขอบเขตหน้าที่',
              'ไม่เปิดอ่านหรือคัดลอกไฟล์ส่วนบุคคล/ไฟล์เงินเดือนของผู้บริหาร',
              'เก็บรักษาบันทึก Log ให้ถูกต้องครบ ≥ 90 วันโดยไม่แก้ไขปลอมแปลง'
            ]
          },
          right: {
            title: 'กรณีศึกษานายสมชาย (ละเมิดจรรยาบรรณ ✗)',
            badge: 'ผิด Privacy + ม.7',
            items: [
              'ใช้สิทธิ์ Admin แอบคัดลอกไฟล์เงินเดือนผู้บริหารลงแฟลชไดรฟ์กลับบ้าน',
              'ผิดจรรยาบรรณข้อ Privacy อย่างร้ายแรง ทำลายความไว้วางใจขององค์กร',
              'เข้าข่ายผิด พ.ร.บ. คอมพิวเตอร์ฯ มาตรา 7 (คุก ≤ 2 ปี หรือปรับ ≤ 40,000 บาท)'
            ]
          }
        },
        takeaway: 'สิทธิ์ Administrator มีไว้เพื่อ "ดูแลและปกป้องระบบ" ไม่ใช่เพื่อแอบดูข้อมูลส่วนตัวของผู้อื่น — ลองฝึกตัดสินคดีในแท็บ "กิจกรรมโต้ตอบ" ได้เลย'
      }
    ],
    study: {
      summary: 'บทเรียนสัปดาห์ที่ 17 ครอบคลุมแนวโน้มเทคโนโลยีเครือข่ายอนาคต (IoT & Edge Computing, 5G/6G, Wi-Fi 7, IPv6, SDN & AI-Ops) ควบคู่สาระสำคัญของ พ.ร.บ. ว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์ พ.ศ. 2550 และ (ฉบับที่ 2) พ.ศ. 2560 มาตรา 5–26 และจรรยาบรรณวิชาชีพไอที 4 หลัก (PAPA)',
      sections: [
        {
          heading: '1. แนวโน้มเทคโนโลยีเครือข่ายยุคใหม่: IoT, Edge, 5G/6G, Wi-Fi 7 และ IPv6',
          body: 'เมื่ออุปกรณ์ IoT (เซ็นเซอร์ กล้องอัจฉริยะ เครื่องจักรโรงงาน) เพิ่มขึ้นหลายหมื่นล้านชิ้น การส่งข้อมูลดิบทั้งหมดขึ้น Remote Cloud ทำให้เกิดความหน่วงสูง (~30–80 ms) และเปลืองแบนด์วิดท์ WAN จึงเกิดสถาปัตยกรรม Edge Computing ที่นำหน่วยประมวลผลมาตั้งไว้ที่ขอบเครือข่ายหน้างาน ทำให้ลดความหน่วงลงต่ำกว่า 5 ms (Latency < 5 ms) กรองข้อมูลก่อนส่งขึ้น Cloud และทำงานต่อเนื่องได้แม้เน็ต WAN หลุด ควบคู่กับการพัฒนาเทคโนโลยีไร้สายและแอดเดรสยุคใหม่',
          table: {
            headers: ['เทคโนโลยี', 'คุณสมบัติเด่นและตัวเลขสำคัญ', 'บทบาทในเครือข่ายอนาคต'],
            rows: [
              ['IoT & Edge Computing', 'Latency < 5 ms (เทียบ Cloud ~48 ms), มี Offline Buffer', 'รถยนต์ไร้คนขับ, หุ่นยนต์โรงงาน, อาคารอัจฉริยะ'],
              ['5G / 6G', '5G: 10–20 Gbps / 1 ms / 1M devices/km² | 6G: 100+ Gbps / <0.1 ms', 'เชื่อมโยง IoT หนาแน่น การแพทย์ทางไกล โฮโลแกรม'],
              ['Wi-Fi 7 (IEEE 802.11be)', 'ความเร็วสูงสุด ~46 Gbps ด้วย Multi-Link Operation (MLO)', 'ส่งพร้อมกันหลายย่านความถี่ รองรับวิดีโอ 8K และ AR/VR'],
              ['IPv6', 'ขนาด 128 บิต (รองรับ 3.4 × 10^38 หมายเลขไอพี)', 'แก้ปัญหา IPv4 32 บิตหมดโลก รองรับอุปกรณ์ IoT ทั่วโลก']
            ]
          }
        },
        {
          heading: '2. การบริหารจัดการเครือข่ายอัตโนมัติด้วย SDN และ AI-Ops',
          body: 'เครือข่ายแบบดั้งเดิมผูกส่วนตัดสินใจเส้นทาง (Control Plane) และส่วนส่งต่อแพ็กเก็ต (Data Plane) ไว้ในอุปกรณ์แต่ละตัว ทำให้เมื่อองค์กรมีสวิตช์หลายสิบตัวต้องเข้าไปตั้งค่าทีละเครื่องผ่าน CLI เทคโนโลยี SDN (Software-Defined Networking) จึงแยก Control Plane มารวมศูนย์ที่ SDN Controller และสั่งการอุปกรณ์ทั้งหมดผ่านโปรโตคอล OpenFlow / Southbound API (Zero-Touch Provisioning) เมื่อผสานกับ AI-Ops ระบบสามารถทำ AI Self-Healing สลับเส้นทางสำรองเมื่อสายขาด และบล็อกภัยคุกคามอัตโนมัติได้ทันที'
        },
        {
          heading: '3. สาระสำคัญ พ.ร.บ. ว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์ พ.ศ. 2550 & 2560',
          body: 'นักศึกษาและผู้ดูแลเครือข่ายต้องปฏิบัติตาม พ.ร.บ. คอมพิวเตอร์ฯ อย่างเคร่งครัด โดยเฉพาะฐานความผิดต่อระบบและข้อมูล (มาตรา 5–10), สแปม (มาตรา 11), ข้อมูลเท็จ/ปลอม (มาตรา 14), การตัดต่อภาพทำให้ผู้อื่นเสียชื่อเสียง (มาตรา 16) และหน้าที่เก็บข้อมูลจราจรทางคอมพิวเตอร์ขององค์กร/สถานศึกษา (มาตรา 26)',
          table: {
            headers: ['มาตรา', 'สาระสำคัญของความผิด / หน้าที่', 'บทลงโทษสูงสุด'],
            rows: [
              ['มาตรา 5', 'เข้าถึงระบบคอมพิวเตอร์ที่มีมาตรการป้องกันโดยมิชอบ', 'จำคุกไม่เกิน 6 เดือน หรือปรับไม่เกิน 10,000 บาท หรือทั้งจำทั้งปรับ'],
              ['มาตรา 6', 'ล่วงรู้มาตรการป้องกันการเข้าถึงระบบแล้วเปิดเผยโดยมิชอบ', 'จำคุกไม่เกิน 1 ปี หรือปรับไม่เกิน 20,000 บาท หรือทั้งจำทั้งปรับ'],
              ['มาตรา 7', 'เข้าถึงข้อมูลคอมพิวเตอร์ที่มีมาตรการป้องกันโดยมิชอบ', 'จำคุกไม่เกิน 2 ปี หรือปรับไม่เกิน 40,000 บาท หรือทั้งจำทั้งปรับ'],
              ['มาตรา 9', 'ทำให้เสียหาย ทำลาย แก้ไข เปลี่ยนแปลงข้อมูลผู้อื่นโดยมิชอบ', 'จำคุกไม่เกิน 5 ปี หรือปรับไม่เกิน 100,000 บาท หรือทั้งจำทั้งปรับ'],
              ['มาตรา 10', 'รบกวน ขัดขวาง ชะลอ ทำให้ระบบผู้อื่นทำงานไม่ได้ (DoS/DDoS)', 'จำคุกไม่เกิน 5 ปี หรือปรับไม่เกิน 100,000 บาท หรือทั้งจำทั้งปรับ'],
              ['มาตรา 11', 'วรรค 1: ปลอมแหล่งที่มารบกวน | วรรค 2: สแปมไม่มีปุ่มบอกเลิก', 'วรรค 1: ปรับ ≤ 100,000 บาท | วรรค 2: ปรับ ≤ 200,000 บาท'],
              ['มาตรา 14', 'นำเข้าข้อมูลปลอม/เท็จ กระทบประชาชน/ความมั่นคง หรือข้อมูลลามก', 'จำคุกไม่เกิน 5 ปี หรือปรับไม่เกิน 100,000 บาท หรือทั้งจำทั้งปรับ'],
              ['มาตรา 16', 'นำเข้าภาพสร้าง/ตัดต่อ/ดัดแปลง ทำให้ผู้อื่นเสียชื่อเสียงหรืออับอาย', 'จำคุกไม่เกิน 3 ปี และปรับไม่เกิน 200,000 บาท'],
              ['มาตรา 26', 'หน้าที่ผู้ให้บริการ/องค์กร เก็บข้อมูลจราจรทางคอมพิวเตอร์ (Log)', 'ต้องเก็บ Log ไว้ไม่น้อยกว่า 90 วัน (ฝ่าฝืนปรับไม่เกิน 500,000 บาท)']
            ]
          }
        },
        {
          heading: '4. จรรยาบรรณวิชาชีพเทคโนโลยีสารสนเทศ 4 หลัก (PAPA) และกรณีศึกษา',
          diagram: 'cyberlaw-papa-trends',
          body: 'หลักจรรยาบรรณสากล PAPA ประกอบด้วย (1) Privacy การเคารพความเป็นส่วนตัวและไม่แอบดูข้อมูลลูกค้า/องค์กร (2) Accuracy การรับรองความถูกต้องแม่นยำของข้อมูลไม่ปลอมแปลง (3) Property การเคารพทรัพย์สินทางปัญญาไม่ใช้ซอฟต์แวร์เถื่อน และ (4) Accessibility การจัดสิทธิ์เข้าถึงข้อมูลอย่างเป็นธรรมและปลอดภัย',
          callout: 'กรณีศึกษานายสมชาย (ใบงานที่ 17): ช่างเทคนิคใช้สิทธิ์ Administrator แอบคัดลอกไฟล์บัญชีเงินเดือนผู้บริหารลงแฟลชไดรฟ์กลับบ้าน ถือว่าผิดจรรยาบรรณ Privacy อย่างร้ายแรง ละเมิดความไว้วางใจองค์กร และเข้าข่ายความผิดตาม พ.ร.บ. คอมพิวเตอร์ฯ มาตรา 7'
        }
      ]
    },
    worksheet: {
      title: 'ใบงานที่ 17: แนวโน้มเทคโนโลยีเครือข่าย พ.ร.บ. คอมพิวเตอร์ฯ และจรรยาบรรณวิชาชีพไอที',
      totalScore: 10,
      items: [
        {
          id: 'w17-q1',
          type: 'matching',
          points: 2,
          prompt: 'ภารกิจวินิจฉัยกฎหมายไซเบอร์: จับคู่มาตรา พ.ร.บ. คอมพิวเตอร์ฯ ทางซ้าย ให้ตรงกับฐานความผิดและบทลงโทษทางขวา',
          pairs: [
            {
              left: 'มาตรา 5',
              right: 'เข้าถึงระบบคอมพิวเตอร์ที่มีมาตรการป้องกันโดยมิชอบ (คุก ≤ 6 เดือน หรือปรับ ≤ 10,000 บาท)'
            },
            {
              left: 'มาตรา 7',
              right: 'เข้าถึงข้อมูลคอมพิวเตอร์ที่มีมาตรการป้องกันโดยมิชอบ (คุก ≤ 2 ปี หรือปรับ ≤ 40,000 บาท)'
            },
            {
              left: 'มาตรา 9',
              right: 'ทำลาย แก้ไข เปลี่ยนแปลงข้อมูลคอมพิวเตอร์ของผู้อื่นโดยมิชอบ (คุก ≤ 5 ปี หรือปรับ ≤ 100,000 บาท)'
            },
            {
              left: 'มาตรา 14',
              right: 'นำเข้าข้อมูลปลอม/เท็จที่กระทบประชาชนหรือความมั่นคง หรือข้อมูลลามกสาธารณะ (คุก ≤ 5 ปี หรือปรับ ≤ 100,000 บาท)'
            }
          ],
          explanation: 'จำขั้นบันไดความผิด พ.ร.บ. คอมพิวเตอร์ฯ: ม.5 เข้าระบบ (6 เดือน/1 หมื่น) → ม.7 เข้าข้อมูล (2 ปี/4 หมื่น) → ม.9 แก้/ทำลายข้อมูล และ ม.14 นำเข้าข้อมูลเท็จ/ปลอม (5 ปี/1 แสน)'
        },
        {
          id: 'w17-q2',
          type: 'classify',
          points: 2,
          prompt: 'จรรยาบรรณวิชาชีพไอที PAPA: จำแนกพฤติกรรมในงานดูแลเครือข่ายต่อไปนี้ว่าเกี่ยวข้องกับหลักจรรยาบรรณข้อใด',
          categories: [
            'Privacy (ความเป็นส่วนตัว)',
            'Accuracy (ความถูกต้องแม่นยำ)',
            'Property (ทรัพย์สินทางปัญญา)',
            'Accessibility (การเข้าถึงอย่างเหมาะสม)'
          ],
          cases: [
            {
              text: 'ผู้ดูแลระบบไม่แอบเปิดอ่านอีเมลส่วนตัวหรือคัดลอกไฟล์เงินเดือนพนักงาน แม้ตนจะมีสิทธิ์ Admin',
              category: 'Privacy (ความเป็นส่วนตัว)'
            },
            {
              text: 'ช่างเครือข่ายบันทึกรายงานเหตุขัดข้องตามความจริง ไม่ปลอมแปลงหรือลบแก้ไขไฟล์ Traffic Log',
              category: 'Accuracy (ความถูกต้องแม่นยำ)'
            },
            {
              text: 'องค์กรติดตั้งซอฟต์แวร์ลิขสิทธิ์ถูกต้องตามกฎหมาย ไม่ใช้โปรแกรมเถื่อนหรือแคร็กในห้องปฏิบัติการ',
              category: 'Property (ทรัพย์สินทางปัญญา)'
            },
            {
              text: 'ออกแบบระบบ Wi-Fi และกำหนดสิทธิ์ผู้ใช้งานให้บุคลากรที่มีสิทธิ์เข้าถึงระบบได้อย่างเท่าเทียมและปลอดภัย',
              category: 'Accessibility (การเข้าถึงอย่างเหมาะสม)'
            }
          ],
          explanation: 'หลัก PAPA ทั้ง 4 ข้อเป็นกรอบจริยธรรมของคนไอที: Privacy คุ้มครองข้อมูลส่วนบุคคล, Accuracy รักษาความถูกต้องไม่ปลอมแปลงข้อมูล, Property เคารพลิขสิทธิ์/ทรัพย์สินทางปัญญา และ Accessibility จัดสิทธิ์การเข้าถึงอย่างเป็นธรรม'
        },
        {
          id: 'w17-q3',
          type: 'ordering',
          points: 2,
          prompt: 'โครงสร้างเครือข่ายยุคใหม่ SDN & AI-Ops ทำงานอย่างไรเมื่อสายสัญญาณเส้นหนึ่งขาด? เรียงลำดับขั้นตอนการควบคุมและกู้คืนอัตโนมัติ (Self-Healing) จากเริ่มต้นจนส่งแพ็กเก็ตต่อได้',
          correctOrder: [
            'Switches (Data Plane) ตรวจพบพอร์ตล่มและส่งข้อมูล Telemetry แจ้งเตือนขึ้นสู่ระบบกลาง',
            'Application & AI-Ops วิเคราะห์ข้อมูล Telemetry เพื่อตรวจจับจุดเสียและคำนวณแผนกู้คืน',
            'SDN Controller (Control Plane) ตัดสินใจปรับตารางเส้นทางสำรองและนโยบายความปลอดภัยจากศูนย์กลาง',
            'ส่งคำสั่งผ่าน OpenFlow / Southbound API ลงทุกสวิตช์พร้อมกัน (Zero-Touch) เพื่อให้ส่งต่อแพ็กเก็ตต่อได้ทันที'
          ],
          explanation: 'หัวใจของ SDN คือแยก Control Plane ไว้ที่ SDN Controller เพื่อสั่งการ Switch (Data Plane) ผ่าน OpenFlow/Southbound API โดยทำงานคู่กับ AI-Ops ในการวิเคราะห์ Telemetry และทำ Self-Healing อัตโนมัติ'
        },
        {
          id: 'w17-q4',
          type: 'input',
          points: 2,
          prompt: 'ตาม พ.ร.บ. ว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์ มาตรา 26 สถานศึกษา องค์กร และผู้ให้บริการอินเทอร์เน็ต มีหน้าที่ต้องเก็บรักษาข้อมูลจราจรทางคอมพิวเตอร์ (Traffic Log) ไว้อย่างน้อยกี่วัน? (ตอบเป็นตัวเลข)',
          placeholder: 'พิมพ์จำนวนวัน เช่น 30',
          answer: '90',
          acceptedAnswers: ['90', '90 วัน', 'ไม่น้อยกว่า 90 วัน', '90 days'],
          explanation: 'มาตรา 26 กำหนดให้ผู้ให้บริการและองค์กรที่ให้บริการเครือข่ายต้องเก็บรักษาข้อมูลจราจรทางคอมพิวเตอร์ (Traffic Log) ไว้ไม่น้อยกว่า 90 วัน (หากฝ่าฝืนมีโทษปรับไม่เกิน 500,000 บาท)'
        },
        {
          id: 'w17-q5',
          type: 'analysis',
          points: 2,
          prompt: 'กรณีศึกษาจริยธรรมผู้ดูแลระบบ: นายสมชายเป็นช่างเทคนิคไอทีที่มีสิทธิ์ Administrator และแอบใช้สิทธิ์ดังกล่าวเปิดคัดลอกไฟล์บัญชีเงินเดือนผู้บริหารลงแฟลชไดรฟ์กลับบ้าน จงวิเคราะห์ว่า (1) พฤติกรรมนี้ละเมิดหลักจรรยาบรรณ PAPA ข้อใด (2) เข้าข่ายผิด พ.ร.บ. คอมพิวเตอร์ฯ มาตราใด และ (3) แนวปฏิบัติที่ถูกต้องของ Admin มืออาชีพควรเป็นอย่างไร',
          placeholder: 'ระบุหลักจรรยาบรรณ PAPA ที่ละเมิด มาตรา พ.ร.บ. คอมพิวเตอร์ฯ ที่เกี่ยวข้อง และแนวปฏิบัติของ Admin มืออาชีพ...',
          minLength: 20,
          requiredConcepts: 2,
          rubricConcepts: [
            {
              label: 'ระบุการละเมิดหลักจรรยาบรรณ Privacy (ความเป็นส่วนตัว)',
              keywords: ['privacy', 'ความเป็นส่วนตัว', 'ส่วนตัว', 'papa', 'จรรยาบรรณ']
            },
            {
              label: 'เชื่อมโยงความผิด พ.ร.บ. คอมพิวเตอร์ฯ มาตรา 7 (เข้าถึงข้อมูลโดยมิชอบ)',
              keywords: ['มาตรา 7', 'ม.7', 'section 7', 'computer crime', 'เข้าถึงข้อมูล', 'โดยมิชอบ', '2 ปี', '40,000', '4 หมื่น', 'พ.ร.บ.']
            },
            {
              label: 'เสนอแนวปฏิบัติ Admin มืออาชีพ (ใช้สิทธิ์เฉพาะดูแลระบบ / ไม่แอบดูหรือคัดลอก)',
              keywords: ['ดูแลระบบ', 'ปกป้องระบบ', 'ไม่แอบดู', 'ไม่คัดลอก', 'ตามขอบเขต', 'ตามหน้าที่', 'รายงาน', 'ไม่ละเมิด', 'ความลับ', 'least privilege', 'confidential', 'admin']
            }
          ],
          sampleAnswer: '1) ละเมิดจรรยาบรรณไอทีข้อ Privacy (ความเป็นส่วนตัว) อย่างร้ายแรง เพราะแอบเข้าถึงข้อมูลลับที่ไม่ได้รับอนุญาต 2) เข้าข่ายความผิดตาม พ.ร.บ. คอมพิวเตอร์ฯ มาตรา 7 ฐานเข้าถึงข้อมูลคอมพิวเตอร์ที่มีมาตรการป้องกันโดยมิชอบ (โทษจำคุกไม่เกิน 2 ปี หรือปรับไม่เกิน 40,000 บาท) 3) Admin มืออาชีพต้องใช้สิทธิ์ Administrator เฉพาะงานบำรุงรักษาและปกป้องระบบตามขอบเขตหน้าที่ ห้ามเปิดอ่านหรือคัดลอกข้อมูลส่วนตัวและไฟล์ลับขององค์กรโดยเด็ดขาด',
          explanation: 'สิทธิ์ Administrator มีไว้เพื่อดูแลและปกป้องเสถียรภาพของระบบ ไม่ใช่สิทธิพิเศษในการเข้าถึงข้อมูลส่วนตัวของผู้อื่น การแอบคัดลอกข้อมูลลับจึงผิดทั้งหลัก Privacy ในกรอบ PAPA และ พ.ร.บ. คอมพิวเตอร์ฯ มาตรา 7'
        }
      ]
    }
  };
})(window);
