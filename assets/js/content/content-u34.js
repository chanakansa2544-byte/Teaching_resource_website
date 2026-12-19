/* ==========================================================================
   NetLab 21900-1005 — Course Content Module: Units 3-4 (Weeks 7, 10, 11, 12)
   Grounded in: 21900-1005 เครือข่ายคอมพิวเตอร์ (สไลด์สอน, ใบเนื้อหา, ใบงาน + เฉลย)
   Author & Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   สาขาวิชาเทคโนโลยีสารสนเทศ วิทยาลัยเทคโนโลยีโปลิเทคนิคลานนา เชียงใหม่
   ========================================================================== */
(function (global) {
  'use strict';

  global.NetLab = global.NetLab || {};
  global.NetLab.DEMO_UNITS = global.NetLab.DEMO_UNITS || {};

  /* ========================================================================
     UNIT w07 — สัปดาห์ที่ 7: แบบจำลอง TCP/IP, โพรโทคอลสำคัญ และหมายเลขพอร์ตสื่อสาร
     ======================================================================== */
  global.NetLab.DEMO_UNITS.w07 = {
    id: 'w07',
    weekLabel: 'สัปดาห์ที่ 7',
    title: 'แบบจำลอง TCP/IP, โพรโทคอลสำคัญ และหมายเลขพอร์ตสื่อสาร',
    objectives: [
      'อธิบายโครงสร้างแบบจำลอง TCP/IP 4 Layers และเปรียบเทียบความสัมพันธ์กับแบบจำลอง OSI 7 Layers ได้ถูกต้อง',
      'อธิบายลำดับการห่อหุ้มข้อมูล (Data Encapsulation), หน่วยข้อมูล (PDU: Data → Segment → Packet → Frame → Bits) และถอดรหัส (De-encapsulation) ได้',
      'จำแนกความแตกต่างระหว่าง TCP กับ UDP และระบุหน้าที่โพรโทคอลสำคัญ (IP, ARP, ICMP, DHCP, DNS, HTTP/HTTPS, FTP, SSH) พร้อมหมายเลขพอร์ตมาตรฐานได้'
    ],
    slides: [
      {
        num: 1,
        tag: '3.1 • ภาพรวมบทเรียน',
        title: 'แบบจำลอง TCP/IP, โพรโทคอลสำคัญ และหมายเลขพอร์ตสื่อสาร',
        lead: 'เจาะลึกสถาปัตยกรรมเครือข่ายที่อินเทอร์เน็ตและอุปกรณ์จริงใช้งานทุกวัน ตั้งแต่การห่อหุ้มข้อมูล 4 ชั้นไปจนถึงหมายเลขพอร์ต 0–65535',
        keyStats: [
          { value: '4 Layers', label: 'แบบจำลอง TCP/IP', note: 'มาตรฐานที่อุปกรณ์จริงใช้' },
          { value: '5 ระดับ PDU', label: 'ลำดับการห่อหุ้มข้อมูล', note: 'Data → Bits' },
          { value: '0–65535', label: 'หมายเลขพอร์ต 16 บิต', note: 'แยกช่องบริการในเครื่องเดียว' }
        ],
        visualCards: [
          { icon: 'layers', badge: '3.1.1', title: 'TCP/IP 4 Layers vs OSI', desc: 'เทียบความสัมพันธ์ชั้นต่อชั้นระหว่างแบบจำลอง TCP/IP 4 ชั้น กับ OSI 7 ชั้น' },
          { icon: 'shuffle', badge: '3.1.2', title: 'Encapsulation & PDU', desc: 'ติดตามการเติมและแกะ Header ทีละชั้นตั้งแต่ Data, Segment, Packet, Frame จนถึง Bits' },
          { icon: 'globe', badge: '3.2.1', title: 'โพรโทคอลหลักบนเครือข่าย', desc: 'แยกหน้าที่ TCP, UDP, IP, ARP, ICMP, DHCP, DNS, HTTP/HTTPS และ FTP' },
          { icon: 'sliders', badge: '3.2.2', title: 'หมายเลขพอร์ตสื่อสาร', desc: 'จำแนกช่วงพอร์ต IANA และพอร์ตบริการยอดนิยมที่ช่างเครือข่ายต้องจำแม่น' }
        ],
        takeaway: 'อุปกรณ์ทุกเครื่องบนอินเทอร์เน็ตสื่อสารบน TCP/IP 4 ชั้น พร้อมระบุทั้ง IP (เลขที่บ้าน) และ Port (เลขห้องบริการ) เพื่อให้ข้อมูลวิ่งเข้าถูกโปรแกรม'
      },
      {
        num: 2,
        tag: '3.1.1 • TCP/IP 4 Layers vs OSI',
        title: 'เทียบชั้นต่อชั้น: ทำไมอินเทอร์เน็ตจริงจึงใช้ TCP/IP 4 ชั้น?',
        lead: 'TCP/IP Model ยุบรวมกลุ่มชั้นสื่อสารของ OSI 7 ชั้นให้กระชับ คล่องตัว และตรงกับการทำงานจริงของ Windows, Linux, สมาร์ตโฟน และเราเตอร์',
        keyStats: [
          { value: 'L5–L7 → 4', label: 'Application (ยุบ 3)', note: 'แอป + เข้ารหัส + เซสชัน' },
          { value: 'L4 → 3', label: 'Transport (คงเดิม 1)', note: 'TCP / UDP + Port' },
          { value: 'L3 → 2', label: 'Internet (คงเดิม 1)', note: 'IP + เลือกเส้นทาง' },
          { value: 'L1–L2 → 1', label: 'Network Access (ยุบ 2)', note: 'MAC + Frame + Bits' }
        ],
        visualCards: [
          { icon: 'globe', badge: 'ชั้น 4', title: 'Application Layer', desc: 'รวม OSI L7, L6, L5 — ติดต่อผู้ใช้ เข้ารหัส TLS จัดรูปแบบ และดูแลเซสชัน' },
          { icon: 'sliders', badge: 'ชั้น 3', title: 'Transport Layer', desc: 'ตรงกับ OSI L4 — แบ่งข้อมูลเป็น Segment ระบุหมายเลขพอร์ต และคุมความถูกต้อง' },
          { icon: 'compass', badge: 'ชั้น 2', title: 'Internet Layer', desc: 'ตรงกับ OSI L3 — กำหนด Logical IP Address และเลือกเส้นทางข้ามเครือข่าย' },
          { icon: 'network', badge: 'ชั้น 1', title: 'Network Access Layer', desc: 'รวม OSI L2, L1 — จัดการ MAC Address สร้าง Frame เติม FCS และส่งบิตผ่านสาย/คลื่น' }
        ],
        table: {
          headers: ['TCP/IP (4 Layers)', 'เทียบเท่า OSI (7 Layers)', 'หน้าที่หลักในระบบเครือข่ายจริง', 'ตัวอย่างโพรโทคอล / อุปกรณ์'],
          rows: [
            ['4. Application', 'L7 Application, L6 Presentation, L5 Session', 'ติดต่อผู้ใช้ เข้ารหัส จัดรูปแบบ และจัดการเซสชัน', 'HTTP, HTTPS, DNS, DHCP, FTP, SSH, SMTP'],
            ['3. Transport', 'L4 Transport', 'แบ่งข้อมูลเป็น Segment ระบุพอร์ต คุมความถูกต้อง', 'TCP (น่าเชื่อถือ) / UDP (รวดเร็ว)'],
            ['2. Internet', 'L3 Network', 'กำหนด IP Address และเลือกเส้นทางข้ามเครือข่าย', 'IPv4, IPv6, ICMP (ping), ARP, Router'],
            ['1. Network Access', 'L2 Data Link, L1 Physical', 'จัดการ MAC Address สร้าง Frame และส่งบิต 0/1', 'Ethernet (802.3), Wi-Fi (802.11), Switch, NIC']
          ]
        },
        takeaway: 'จำความสัมพันธ์ 3-1-1-2: ชั้นบนยุบ 3 (L5–L7 → Application), กลางคงเดิม 1-1 (Transport/Internet), ล่างยุบ 2 (L1–L2 → Network Access)'
      },
      {
        num: 3,
        tag: '3.1.2 • Encapsulation & PDU',
        title: 'ข้อมูล 1 ข้อความถูกห่อหุ้มเป็น PDU กี่ชั้นกว่าจะวิ่งออกสายแลน?',
        layout: 'split',
        diagram: 'tcpip-encapsulation',
        lead: 'เมื่อสั่งเปิดเว็บไซต์ https://www.lannapoly.ac.th ข้อมูลจะถูกเติมส่วนหัว (Header) กำกับทีละชั้นจากบนลงล่าง',
        steps: [
          { label: 'L4 Application', title: 'Data (ข้อมูลต้นฉบับ)', desc: 'คำขอหน้าเว็บ (HTTP GET) ที่เข้ารหัส TLS พร้อมส่งออกจากเบราว์เซอร์' },
          { label: 'L3 Transport', title: 'Segment / Datagram', desc: 'เติม TCP/UDP Header ระบุ Source Port (สุ่มฝั่ง Client) + Dest Port (:443)' },
          { label: 'L2 Internet', title: 'Packet (แพ็กเก็ต IP)', desc: 'เติม IP Header ระบุ Source IP + Dest IP เพื่อหาเส้นทางข้าม Router' },
          { label: 'L1 Link (L2)', title: 'Frame (เฟรม MAC + FCS)', desc: 'เติม MAC ต้นทาง/ปลายทาง และ Trailer (FCS) ตรวจบิตเพี้ยน' },
          { label: 'L1 Physical', title: 'Bits (สัญญาณ 0/1)', desc: 'แปลงเป็นสัญญาณไฟฟ้า แสง หรือคลื่นวิทยุ (010110...) วิ่งออกสื่อกลาง' }
        ],
        table: {
          headers: ['ลำดับชั้น', 'ชื่อ PDU', 'ส่วนหัวที่แนบเพิ่ม (Header / Trailer)', 'ข้อมูลอ้างอิงสำคัญ'],
          rows: [
            ['4. Application', 'Data', 'คำขอแอปพลิเคชัน + การเข้ารหัส TLS', 'URL / ข้อความ / ไฟล์'],
            ['3. Transport', 'Segment / Datagram', 'TCP หรือ UDP Header', 'Source Port / Destination Port'],
            ['2. Internet', 'Packet', 'IPv4 หรือ IPv6 Header', 'Source IP / Destination IP'],
            ['1. Network Access (L2)', 'Frame', 'Ethernet/Wi-Fi MAC Header + FCS', 'Source MAC / Destination MAC'],
            ['1. Network Access (L1)', 'Bits', 'สัญญาณกายภาพบนสาย/อากาศ', 'บิต 0 และ 1']
          ]
        },
        takeaway: 'ท่องลำดับ PDU ให้ขึ้นใจ: Data → Segment → Packet → Frame → Bits (D-S-P-F-B)'
      },
      {
        num: 4,
        tag: '3.1.2 • Encapsulation vs De-encapsulation',
        title: 'เหมือนส่งพัสดุไปรษณีย์: ฝั่งส่งแพ็กกล่อง — ฝั่งรับแกะทีละชั้น',
        lead: 'กระบวนการส่งและรับข้อมูลทำงานสมมาตรกันระหว่างฝั่งผู้ส่ง (บนลงล่าง) และฝั่งผู้รับ (ล่างขึ้นบน)',
        compare: {
          left: {
            title: 'ฝั่งส่ง — Encapsulation',
            badge: 'บนลงล่าง (L4 → L1)',
            items: [
              'สร้าง Data จากแอปพลิเคชันแล้วแบ่งเป็น Segment ติดหมายเลข Port',
              'ห่อเป็น Packet ติด Source/Dest IP เพื่อเดินทางข้ามเราเตอร์',
              'ห่อเป็น Frame ติด MAC + FCS แล้วส่งออกสื่อกลางเป็น Bits'
            ]
          },
          right: {
            title: 'ฝั่งรับ — De-encapsulation',
            badge: 'ล่างขึ้นบน (L1 → L4)',
            items: [
              'รับ Bits ประกอบกลับเป็น Frame ตรวจ MAC ปลายทาง & FCS แล้วแกะออก',
              'ตรวจ Dest IP ใน Packet ว่าตรงเครื่องตน แล้วแกะส่งต่อชั้น Transport',
              'อ่าน Dest Port (เช่น :443) เพื่อส่ง Data เข้าโปรแกรม Web Server ถูกตัว'
            ]
          }
        },
        steps: [
          { label: 'ผู้ส่ง (Client)', title: 'ห่อ Header 4 ชั้น', desc: 'เบราว์เซอร์แนบ Port 443, IP ปลายทาง และ MAC ของ Gateway' },
          { label: 'สื่อกลาง / เราเตอร์', title: 'ส่งต่อข้ามเครือข่าย', desc: 'Switch ดู MAC ส่วน Router แกะ Frame ดู IP แล้วเปลี่ยน MAC ใหม่ทุก Hop' },
          { label: 'ผู้รับ (Server)', title: 'แกะ Header ทีละชั้น', desc: 'NIC ตรวจ MAC & FCS → OS ตรวจ IP → ชั้น Transport ตรวจพอร์ต :443' },
          { label: 'แอปปลายทาง', title: 'ส่งมอบ Data ถูกบริการ', desc: 'Web Server (HTTPS) รับคำขอและส่งหน้าเว็บกลับโดยไม่ปะปนกับบริการอื่น' }
        ],
        takeaway: 'Encapsulation = เติม Header จากชั้น 4 ลงชั้น 1 ส่วน De-encapsulation = ตรวจสอบและแกะ Header จากชั้น 1 ขึ้นชั้น 4'
      },
      {
        num: 5,
        tag: '3.2.1 • TCP vs UDP และโพรโทคอลโครงสร้าง',
        title: 'TCP vs UDP และ 3 โพรโทคอลพื้นฐาน (IP • ARP • ICMP)',
        lead: 'งานแต่ละประเภทต้องการสมดุลระหว่าง "ความถูกต้องครบถ้วน 100%" กับ "ความเร็วหน่วงต่ำ" แตกต่างกัน',
        compare: {
          left: {
            title: 'TCP (Connection-oriented)',
            badge: 'ครบถ้วน 100%',
            items: [
              'จับมือ 3 ขั้นตอน (3-Way Handshake: SYN → SYN-ACK → ACK)',
              'ตรวจสอบความครบถ้วน เรียงลำดับ และส่งซ้ำเมื่อแพ็กเก็ตตกหล่น',
              'เหมาะกับเว็บ (HTTP/HTTPS), อีเมล (SMTP), โอนไฟล์ (FTP), SSH'
            ]
          },
          right: {
            title: 'UDP (Connectionless)',
            badge: 'เร็ว หน่วงต่ำ',
            items: [
              'ส่งข้อมูลทันทีไม่ต้องจับมือ ไม่รอตอบรับ และไม่ส่งซ้ำ',
              'ส่วนหัวขนาดเล็ก น้ำหนักเบา ค่าความหน่วง (Latency) ต่ำมาก',
              'เหมาะกับสตรีมสด วิดีโอคอล เกมออนไลน์ รวมถึง DNS และ DHCP'
            ]
          }
        },
        visualCards: [
          { icon: 'compass', badge: 'L2 Internet', title: 'IP (IPv4 / IPv6)', desc: 'กำหนดที่อยู่เชิงตรรกะ (Logical IP) และหาเส้นทางส่ง Packet ข้าม Router' },
          { icon: 'shuffle', badge: 'LAN Mapping', title: 'ARP (Address Resolution)', desc: 'แปลง IP Address เป็น MAC Address ในวง LAN เดียวกัน (เช็กด้วย arp -a)' },
          { icon: 'terminal', badge: 'Diagnostic', title: 'ICMP (Control Message)', desc: 'ส่งสัญญาณทดสอบการเข้าถึงและรายงาน Error ผ่านคำสั่ง ping และ tracert' }
        ],
        table: {
          headers: ['โพรโทคอล', 'ระดับชั้น', 'ลักษณะการทำงานเด่น', 'ตัวอย่างการใช้งานจริง'],
          rows: [
            ['TCP', '3. Transport', 'จับมือ 3 ขั้น (SYN/SYN-ACK/ACK) ส่งซ้ำเมื่อตกหล่น', 'HTTP/HTTPS, FTP, SSH, SMTP'],
            ['UDP', '3. Transport', 'ไม่จับมือ ไม่ส่งซ้ำ น้ำหนักเบา ความหน่วงต่ำ', 'สตรีมมิง, เกมออนไลน์, วิดีโอคอล, DNS, DHCP'],
            ['IP (v4/v6)', '2. Internet', 'กำหนด Logical IP และหาเส้นทางข้ามเครือข่าย', 'การส่งแพ็กเก็ตบน LAN และอินเทอร์เน็ต'],
            ['ARP', '2. Internet / Link', 'แปลง IP เป็น MAC ภายในวง LAN เดียวกัน', 'คำสั่ง arp -a แสดงตาราง IP ↔ MAC'],
            ['ICMP', '2. Internet', 'ตรวจสอบการเชื่อมต่อและรายงานความผิดพลาดเส้นทาง', 'คำสั่ง ping และ tracert']
          ]
        },
        takeaway: 'อยากครบ 100% ยอมช้านิดเลือก TCP — อยากเร็วเรียลไทม์ไม่รอส่งซ้ำเลือก UDP'
      },
      {
        num: 6,
        tag: '3.2.1 • โพรโทคอลระดับ Application',
        title: 'เบื้องหลังการเปิดเว็บ 1 ครั้ง: DHCP • DNS • HTTP/HTTPS • FTP',
        layout: 'split',
        lead: 'ก่อนหน้าเว็บจะปรากฏบนเบราว์เซอร์ โพรโทคอลระดับ Application หลายตัวทำงานประสานกันโดยอัตโนมัติ',
        steps: [
          { label: 'UDP 67/68', title: 'DHCP ขอรับค่า IP อัตโนมัติ', desc: 'แจก IP, Subnet Mask, Default Gateway และ DNS ทันทีที่ต่อสายแลน/Wi-Fi (กระบวนการ DORA)' },
          { label: 'UDP/TCP 53', title: 'DNS แปลงชื่อโดเมนเป็น IP', desc: 'ทำหน้าที่เหมือนสมุดโทรศัพท์อินเทอร์เน็ต แปลง google.com เป็นหมายเลข IP ปลายทาง' },
          { label: 'TCP 80/443', title: 'HTTP / HTTPS รับ-ส่งหน้าเว็บ', desc: 'เชื่อมต่อข้อมูลเว็บและ API โดย HTTPS (:443) เข้ารหัส TLS/SSL ป้องกันดักขโมยรหัสผ่าน' },
          { label: 'TCP 20/21', title: 'FTP โอนถ่ายไฟล์ขนาดใหญ่', desc: 'อัปโหลด/ดาวน์โหลดไฟล์ โดยแยกช่องควบคุมคำสั่ง (Port 21) และช่องโอนข้อมูล (Port 20)' }
        ],
        cliExample: {
          title: 'Command Prompt — ตรวจ DHCP & DNS จริง',
          lines: [
            { kind: 'cmd', text: 'C:\\> ipconfig /all | findstr "DHCP IPv4 DNS"' },
            { kind: 'ok', text: '   DHCP Enabled . . . . . : Yes' },
            { kind: 'ok', text: '   IPv4 Address . . . . . : 192.168.10.25' },
            { kind: 'normal', text: '   DNS Servers  . . . . . : 8.8.8.8' },
            { kind: 'cmd', text: 'C:\\> nslookup www.lannapoly.ac.th' },
            { kind: 'ok', text: '   Name:    www.lannapoly.ac.th' },
            { kind: 'ok', text: '   Address: 202.29.52.10  -> พร้อมเชื่อม HTTPS :443' }
          ]
        },
        takeaway: 'ลำดับจริงเมื่อต่อเน็ตเปิดเว็บ: DHCP ขอเลข IP → DNS แปลชื่อเว็บเป็น IP → TCP จับมือ 3 ขั้น → HTTPS รับหน้าเว็บแบบเข้ารหัส'
      },
      {
        num: 7,
        tag: '3.2.2 • หมายเลขพอร์ตสื่อสาร 0–65535',
        title: 'IP Address คือเลขที่บ้าน — Port Number คือเลขห้องบริการ',
        layout: 'split',
        lead: 'หมายเลขพอร์ตขนาด 16 บิต (0–65535) ช่วยให้คอมพิวเตอร์ 1 เครื่องเปิดเว็บ แชต และโอนไฟล์พร้อมกันได้โดยข้อมูลไม่ปะปนกัน',
        keyStats: [
          { value: '0 – 1023', label: 'Well-Known Ports', note: 'บริการมาตรฐานสากล' },
          { value: '1024 – 49151', label: 'Registered Ports', note: 'แอปพลิเคชัน / ฐานข้อมูล' },
          { value: '49152 – 65535', label: 'Dynamic / Private', note: 'พอร์ตสุ่มชั่วคราวฝั่ง Client' }
        ],
        bullets: [
          'Well-Known (0–1023): จองให้บริการหลัก เช่น FTP (20/21), SSH (22), Telnet (23), SMTP (25), DNS (53), DHCP (67/68), HTTP (80), HTTPS (443)',
          'Registered (1024–49151): ลงทะเบียนให้แอปและฐานข้อมูล เช่น SQL Server (1433), MySQL (3306), RDP (3389)',
          'Dynamic (49152–65535): OS สุ่มเปิดชั่วคราวฝั่ง Client ทุกครั้งที่เปิดแท็บเบราว์เซอร์เชื่อมต่อเซิร์ฟเวอร์',
          'คำสั่งตรวจสอบจริงบน Windows: netstat -an แสดงสถานะ LISTENING (รอรับบริการ) และ ESTABLISHED (กำลังเชื่อมต่ออยู่)'
        ],
        cliExample: {
          title: 'Command Prompt — ตรวจพอร์ตเปิดใช้งานจริง',
          lines: [
            { kind: 'cmd', text: 'C:\\> netstat -an' },
            { kind: 'normal', text: 'Proto  Local Address        Foreign Address       State' },
            { kind: 'ok', text: 'TCP    0.0.0.0:80           0.0.0.0:0             LISTENING' },
            { kind: 'ok', text: 'TCP    0.0.0.0:3389         0.0.0.0:0             LISTENING' },
            { kind: 'ok', text: 'TCP    192.168.10.25:51420  142.250.190.46:443    ESTABLISHED' },
            { kind: 'warn', text: '# Client สุ่มพอร์ต :51420 -> เข้า HTTPS :443 ปลายทาง' }
          ]
        },
        table: {
          headers: ['บริการ / โพรโทคอล', 'Transport', 'Port มาตรฐาน', 'หน้าที่การใช้งานจริง'],
          rows: [
            ['FTP', 'TCP', '20 / 21', 'รับ-ส่งไฟล์ (21 ควบคุมคำสั่ง, 20 โอนถ่ายข้อมูล)'],
            ['SSH / Telnet', 'TCP', '22 / 23', 'รีโมตควบคุม CLI (SSH เข้ารหัสปลอดภัย, Telnet ไม่เข้ารหัส)'],
            ['SMTP', 'TCP', '25', 'ส่งออกจดหมายอิเล็กทรอนิกส์ (Mail Transfer)'],
            ['DNS', 'UDP / TCP', '53', 'แปลงชื่อโดเมนเว็บไซต์เป็นหมายเลข IP Address'],
            ['DHCP', 'UDP', '67 / 68', 'แจกค่า IP, Mask, Gateway, DNS อัตโนมัติ (67 Server, 68 Client)'],
            ['HTTP / HTTPS', 'TCP', '80 / 443', 'รับ-ส่งหน้าเว็บไซต์ (443 เข้ารหัสด้วย TLS/SSL)'],
            ['RDP', 'TCP / UDP', '3389', 'Remote Desktop ควบคุมหน้าจอ Windows ระยะไกล']
          ]
        },
        takeaway: 'เช็กพอร์ตจริงในห้องแล็บได้ทันทีด้วย netstat -an และตรวจสอบคู่ IP ↔ MAC ด้วย arp -a และ ipconfig /all'
      }
    ],
    study: {
      summary: 'บทเรียนสัปดาห์ที่ 7 ครอบคลุมแบบจำลอง TCP/IP 4 ชั้นและจุดเชื่อมโยงกับ OSI 7 ชั้น กระบวนการห่อหุ้มข้อมูล (Encapsulation) และหน่วยข้อมูล (PDU) การทำงานของโพรโทคอลสำคัญ (TCP, UDP, IP, ARP, ICMP, DHCP, DNS, HTTP/HTTPS, FTP, SSH) รวมถึงช่วงหมายเลขพอร์ต 0–65535 และคำสั่ง CLI ตรวจสอบจริง',
      sections: [
        {
          heading: '1. แบบจำลอง TCP/IP 4 Layers และความสัมพันธ์กับ OSI 7 Layers',
          body: 'แม้แบบจำลอง OSI 7 Layers จะเป็นมาตรฐานอ้างอิงเชิงทฤษฎี แต่ระบบปฏิบัติการและอุปกรณ์เครือข่ายจริงทั้งหมด (Windows, Linux, สมาร์ตโฟน และเราเตอร์) ทำงานบนแบบจำลอง TCP/IP 4 ชั้น ได้แก่ ชั้นที่ 4 Application Layer (รวม OSI ชั้น 5–7), ชั้นที่ 3 Transport Layer (ตรงกับ OSI ชั้น 4), ชั้นที่ 2 Internet Layer (ตรงกับ OSI ชั้น 3) และชั้นที่ 1 Network Access Layer หรือ Link Layer (รวม OSI ชั้น 1–2) ช่วยให้การออกแบบและวิเคราะห์ปัญหาเครือข่ายกระชับตรงกับการใช้งานจริง',
          table: {
            headers: ['ชั้นใน TCP/IP (4→1)', 'ตรงกับ OSI ชั้นใด', 'หน่วยข้อมูล (PDU)', 'สิ่งที่แนบเพิ่ม / ที่อยู่อ้างอิง', 'โพรโทคอล / อุปกรณ์'],
            rows: [
              ['4. Application Layer', 'OSI ชั้น 5, 6, 7', 'Data', 'ข้อมูลผู้ใช้ + การเข้ารหัส TLS', 'HTTP, HTTPS, DNS, DHCP, FTP, SSH'],
              ['3. Transport Layer', 'OSI ชั้น 4', 'Segment / Datagram', 'TCP/UDP Header (Source/Dest Port)', 'TCP, UDP'],
              ['2. Internet Layer', 'OSI ชั้น 3', 'Packet', 'IP Header (Source/Dest IP)', 'IPv4/IPv6, ARP, ICMP / Router'],
              ['1. Network Access Layer', 'OSI ชั้น 1, 2', 'Frame → Bits (0/1)', 'MAC Header + FCS แล้วแปลงเป็นบิต', 'Ethernet, Wi-Fi / Switch, NIC, สาย UTP']
            ]
          }
        },
        {
          heading: '2. กระบวนการห่อหุ้มข้อมูล (Encapsulation) และถอดรหัส (De-encapsulation)',
          diagram: 'tcpip-encapsulation',
          body: 'เมื่อผู้ใช้งานเปิดเว็บไซต์ https://www.lannapoly.ac.th ข้อมูลจะเดินทางจากชั้นบนลงล่างผ่านกระบวนการ Encapsulation โดยเติม Header ประจำแต่ละชั้นทำให้ PDU เปลี่ยนตามลำดับคือ Data → Segment → Packet → Frame → Bits และเมื่อวิ่งผ่านสื่อกลางถึงเซิร์ฟเวอร์ปลายทาง จะเกิดกระบวนการ Decapsulation แกะซองย้อนกลับจากล่างขึ้นบน (Bits → Frame → Packet → Segment → Data) เพื่อนำส่งให้โปรแกรมปลายทางตามหมายเลขพอร์ตได้อย่างถูกต้อง',
          callout: 'ข้อควรจำ: คำสั่ง CLI ตรวจสอบตัวตนและการเชื่อมต่อ TCP/IP บน Windows ได้แก่ ipconfig /all (ดู MAC, IPv4, Mask, Gateway), arp -a (ดูตารางจับคู่ IP ↔ MAC ภายใน LAN) และ netstat -an (ดูพอร์ต LISTENING ที่เปิดรอรับบริการ และ ESTABLISHED ที่กำลังเชื่อมต่ออยู่)'
        },
        {
          heading: '3. ความแตกต่างระหว่าง TCP กับ UDP และโพรโทคอลสำคัญ',
          body: 'ในชั้น Transport มีโพรโทคอลหลัก 2 ชนิด ได้แก่ TCP (Transmission Control Protocol) ที่ทำงานแบบ Connection-oriented จับมือ 3 ขั้นตอน (3-Way Handshake: SYN → SYN-ACK → ACK) ตรวจสอบความครบถ้วน เรียงลำดับ และส่งซ้ำเมื่อแพ็กเก็ตหาย จึงเหมาะกับเว็บ อีเมล และโอนไฟล์ ส่วน UDP (User Datagram Protocol) ทำงานแบบ Connectionless ส่งทันทีไม่รอตอบรับและไม่ส่งซ้ำ มีความหน่วงต่ำมาก เหมาะกับสตรีมสด วิดีโอคอล เกมออนไลน์ รวมถึงคำขอสั้นๆ อย่าง DNS และ DHCP นอกจากนี้ยังมีโพรโทคอลสนับสนุนสำคัญคือ IP (เลือกเส้นทาง), ARP (แปลง IP เป็น MAC), ICMP (ใช้ในคำสั่ง ping/tracert), DHCP (แจก IP อัตโนมัติแบบ DORA), DNS (แปลงชื่อโดเมนเป็น IP), HTTP/HTTPS (รับส่งเว็บ) และ FTP (รับส่งไฟล์)',
          table: {
            headers: ['โพรโทคอล', 'ชั้นใน TCP/IP', 'รูปแบบการทำงานเด่น', 'ตัวอย่างใช้งานจริง'],
            rows: [
              ['TCP', '3. Transport', 'จับมือ 3 ขั้น (SYN/SYN-ACK/ACK) ตรวจ error ส่งซ้ำได้', 'HTTP/HTTPS, FTP, SSH, SMTP'],
              ['UDP', '3. Transport', 'ไม่จับมือ ไม่ส่งซ้ำ ส่งทันที ความเร็วสูง หน่วงต่ำ', 'สตรีมวิดีโอ/เกมออนไลน์, DNS, DHCP'],
              ['ARP', '2. Internet / Link', 'สอบถามหา MAC Address จาก IP ในวง LAN เดียวกัน', 'คำสั่ง arp -a ตรวจสอบตารางจับคู่'],
              ['ICMP', '2. Internet', 'ส่งสัญญาณทดสอบการเข้าถึงและรายงาน error เส้นทาง', 'คำสั่ง ping และ tracert'],
              ['DHCP', '4. Application (UDP)', 'แจก IP, Mask, Gateway, DNS อัตโนมัติ (DORA)', 'ต่อ Wi-Fi หรือสายแลนแล้วได้เน็ตทันที'],
              ['DNS', '4. Application (UDP/TCP)', 'แปลงชื่อโดเมน (เช่น google.com) เป็นหมายเลข IP', 'พิมพ์ชื่อเว็บในเบราว์เซอร์ได้ทันที']
            ]
          }
        },
        {
          heading: '4. หมายเลขพอร์ตสื่อสาร (Port Numbers: 0–65535)',
          body: 'หมายเลขพอร์ตมีขนาด 16 บิต (0–65535) ทำหน้าที่เสมือนเลขห้องบริการภายในเครื่องที่มี IP เดียวกัน โดยเขียนคู่กันเป็น IP:Port เช่น 142.250.190.46:443 มาตรฐาน IANA แบ่งออกเป็น 3 ช่วง ได้แก่ Well-Known Ports (0–1023) สำหรับบริการมาตรฐาน, Registered Ports (1024–49151) สำหรับแอปและฐานข้อมูล และ Dynamic/Private Ports (49152–65535) สำหรับพอร์ตชั่วคราวที่ OS สุ่มเปิดฝั่ง Client',
          table: {
            headers: ['ช่วงพอร์ต (IANA)', 'ชื่อเรียกกลุ่ม', 'ตัวอย่างพอร์ตสำคัญ'],
            rows: [
              ['0 – 1023', 'Well-Known Ports', '20/21 FTP, 22 SSH, 23 Telnet, 25 SMTP, 53 DNS, 67/68 DHCP, 80 HTTP, 443 HTTPS'],
              ['1024 – 49151', 'Registered Ports', '1433 SQL Server, 3306 MySQL, 3389 RDP'],
              ['49152 – 65535', 'Dynamic / Private Ports', 'พอร์ตชั่วคราวฝั่ง Client (เช่น 51420) เมื่อเปิดเบราว์เซอร์เชื่อมต่อเว็บ']
            ]
          }
        }
      ]
    },
    worksheet: {
      title: 'ใบงานที่ 7: การตรวจสอบการทำงานของ TCP/IP โพรโทคอล และหมายเลขพอร์ตสื่อสาร',
      totalScore: 10,
      items: [
        {
          id: 'w07-q1',
          type: 'matching',
          points: 2,
          prompt: 'ภารกิจเปิดพอร์ต Firewall: จับคู่หมายเลขพอร์ตมาตรฐาน (Well-Known Port) ให้ตรงกับบริการเครือข่ายที่ใช้งานจริง',
          pairs: [
            { left: 'TCP Port 22', right: 'SSH — รีโมตควบคุม CLI แบบเข้ารหัสปลอดภัย' },
            { left: 'UDP / TCP Port 53', right: 'DNS — แปลงชื่อโดเมนเว็บไซต์เป็นหมายเลข IP' },
            { left: 'TCP Port 80', right: 'HTTP — รับ-ส่งหน้าเว็บไซต์แบบไม่เข้ารหัส' },
            { left: 'TCP Port 443', right: 'HTTPS — รับ-ส่งหน้าเว็บไซต์แบบเข้ารหัส TLS/SSL' }
          ],
          explanation: 'ตามใบเนื้อหาและเฉลยใบงานที่ 7: SSH ใช้ TCP 22, DNS ใช้ UDP/TCP 53, HTTP ใช้ TCP 80 และ HTTPS ใช้ TCP 443 เพื่อรับ-ส่งหน้าเว็บแบบเข้ารหัสด้วย TLS/SSL'
        },
        {
          id: 'w07-q2',
          type: 'ordering',
          points: 2,
          prompt: 'ภารกิจติดตามพัสดุข้อมูล: เรียงลำดับหน่วยข้อมูล (PDU) ในกระบวนการห่อหุ้มข้อมูล (Data Encapsulation) จากชั้นบนสุดลงสู่สายสัญญาณให้ถูกต้อง',
          correctOrder: [
            'Data (ชั้น Application — คำขอเปิดเว็บหรือข้อความจากแอป)',
            'Segment (ชั้น Transport — เติม TCP/UDP Header และหมายเลข Port)',
            'Packet (ชั้น Internet — เติม IP Header ระบุ Source/Dest IP)',
            'Frame (ชั้น Network Access L2 — เติม MAC Address และ FCS)',
            'Bits (ชั้น Network Access L1 — แปลงเป็นสัญญาณไฟฟ้า/แสง 0 และ 1)'
          ],
          explanation: 'ตามใบเนื้อหาและเฉลยใบงานที่ 7 กิจกรรมที่ 2: ฝั่งผู้ส่งจะห่อหุ้มข้อมูลจากบนลงล่างตามลำดับ D-S-P-F-B คือ Data → Segment → Packet → Frame → Bits'
        },
        {
          id: 'w07-q3',
          type: 'classify',
          points: 2,
          prompt: 'ภารกิจเลือกโพรโทคอลชั้น Transport: จำแนกงานเครือข่ายต่อไปนี้ว่าควรใช้ TCP (ครบถ้วน 100%) หรือ UDP (เร็ว หน่วงต่ำ)',
          categories: ['TCP (Connection-oriented)', 'UDP (Connectionless)'],
          cases: [
            { text: 'เปิดหน้าเว็บไซต์ธนาคารและรับ-ส่งข้อมูล HTTPS (:443) ที่ห้ามบิตตกหล่น', category: 'TCP (Connection-oriented)' },
            { text: 'ประชุมวิดีโอคอล (Video Call) และการถ่ายทอดสดที่ต้องการความหน่วงต่ำ', category: 'UDP (Connectionless)' },
            { text: 'อัปโหลด/ดาวน์โหลดไฟล์ขนาดใหญ่ผ่านโพรโทคอล FTP (:20/21)', category: 'TCP (Connection-oriented)' },
            { text: 'เล่นเกมออนไลน์แบบเรียลไทม์และส่งคำขอ DHCP/DNS แบบสั้นและรวดเร็ว', category: 'UDP (Connectionless)' }
          ],
          explanation: 'TCP จับมือ 3 ขั้น (SYN → SYN-ACK → ACK) ตรวจความครบถ้วนและส่งซ้ำจึงเหมาะกับ HTTPS/FTP ส่วน UDP ไม่รอตอบรับและไม่ส่งซ้ำ มีค่าหน่วงต่ำ จึงเหมาะกับวิดีโอคอล เกมออนไลน์ และคำขอสั้นอย่าง DNS/DHCP'
        },
        {
          id: 'w07-q4',
          type: 'input',
          points: 2,
          prompt: 'ภารกิจช่างหน้างาน CLI: โพรโทคอล ARP ทำหน้าที่แปลงหมายเลข IP Address เป็น MAC Address ในวง LAN เดียวกัน หากต้องการตรวจสอบตารางจับคู่ IP ↔ MAC บน Windows Command Prompt ต้องพิมพ์คำสั่งใด?',
          placeholder: 'พิมพ์คำสั่ง CLI เช่น cmd -x',
          answer: 'arp -a',
          acceptedAnswers: ['arp -a', 'arp /a'],
          explanation: 'ตามเฉลยใบงานที่ 7 กิจกรรมที่ 1 และ 3: ARP (Address Resolution Protocol) ทำหน้าที่จับคู่ IP กับ MAC ภายในวง LAN และตรวจสอบตารางบน Windows ได้ด้วยคำสั่ง arp -a (ส่วนเช็กพอร์ตที่เปิดอยู่ใช้ netstat -an)'
        },
        {
          id: 'w07-q5',
          type: 'analysis',
          points: 2,
          prompt: 'ภารกิจวิเคราะห์ปัญหา Packet Loss: สัญญาณ Wi-Fi ในห้องเรียนเกิดแพ็กเก็ตตกหล่น (Packet Loss) 10% พร้อมกันระหว่างที่นักเรียน A กำลังดาวน์โหลดไฟล์ PDF (TCP) และนักเรียน B กำลังวิดีโอคอลสด (UDP) จงวิเคราะห์ว่าอาการของทั้งสองคนจะต่างกันอย่างไรเพราะกลไกใดของ TCP และ UDP?',
          placeholder: 'วิเคราะห์เปรียบเทียบกลไกส่งซ้ำของ TCP กับการส่งทันทีไม่รอของ UDP (อย่างน้อย 20 ตัวอักษร)...',
          minLength: 20,
          requiredConcepts: 2,
          rubricConcepts: [
            {
              label: 'กลไก TCP: ตรวจจับและส่งซ้ำ (Retransmission) ทำให้ดาวน์โหลดช้าลงแต่ได้ไฟล์ครบสมบูรณ์',
              keywords: ['tcp', 'ส่งซ้ำ', 'retransmi', 'ครบ', 'ช้า', 'ตรวจสอบ', 'รอ', 'ไม่เสีย', 'สมบูรณ์']
            },
            {
              label: 'กลไก UDP: ไม่ส่งซ้ำ (Connectionless) ทำให้ภาพ/เสียงกระตุกหรือขาดหายชั่วขณะแต่ยังคุยสดต่อเนื่องได้',
              keywords: ['udp', 'ไม่ส่งซ้ำ', 'กระตุก', 'ขาดหาย', 'หน่วง', 'เรียลไทม์', 'ข้าม', 'ทันที', 'ภาพแตก', 'เสียงขาด']
            },
            {
              label: 'เชื่อมโยงจุดเด่นของงาน (ไฟล์เน้นถูกต้อง 100% ส่วนสตรีมสดเน้นความต่อเนื่อง)',
              keywords: ['ถูกต้อง', 'ไฟล์', 'วิดีโอ', 'สด', 'ต่อเนื่อง', 'latency', 'realtime', 'real-time']
            }
          ],
          sampleAnswer: 'นักเรียน A ที่ดาวน์โหลดไฟล์ผ่าน TCP จะดาวน์โหลดช้าลงเพราะ TCP ตรวจสอบความครบถ้วนและสั่งส่งซ้ำแพ็กเก็ตที่หาย ทำให้ได้ไฟล์สมบูรณ์ไม่เสีย ส่วนนักเรียน B ที่วิดีโอคอลผ่าน UDP จะเกิดอาการภาพกระตุกหรือเสียงขาดหายชั่วขณะ เพราะ UDP ไม่รอตอบรับและไม่ส่งซ้ำเพื่อรักษาความต่อเนื่องแบบเรียลไทม์',
          explanation: 'TCP ยอมสละความเร็วเพื่อส่งซ้ำให้ข้อมูลครบ 100% ไฟล์จึงไม่เสียหาย ส่วน UDP ยอมปล่อยแพ็กเก็ตที่หล่นผ่านไปโดยไม่ส่งซ้ำ (ภาพ/เสียงจึงสะดุดสั้นๆ) เพื่อไม่ให้การสนทนาสดดีเลย์ค้าง'
        }
      ]
    }
  };

  /* ========================================================================
     UNIT w10 — สัปดาห์ที่ 10: การวิเคราะห์ปัญหาเครือข่ายและบูรณาการ IP Subnet
     ======================================================================== */
  global.NetLab.DEMO_UNITS.w10 = {
    id: 'w10',
    weekLabel: 'สัปดาห์ที่ 10',
    title: 'การวิเคราะห์ปัญหาเครือข่ายและบูรณาการ IP Subnet (/25–/28)',
    objectives: [
      'คำนวณแบ่งเครือข่ายย่อยขั้นประยุกต์ (/25–/28) เพื่อระบุ Subnet Mask, Block Size, Network ID, ช่วง Usable Host และ Broadcast ID ได้ถูกต้อง',
      'เชื่อมโยงอาการเสียของระบบเครือข่ายเข้ากับระดับชั้น OSI (L1–L7) และอุปกรณ์หรือโพรโทคอลต้นเหตุได้อย่างเป็นระบบ',
      'อ่านและวิเคราะห์ผลคำสั่ง CLI (ipconfig /all, ping, tracert, arp -a, nslookup) เพื่อวินิจฉัยจุดเสียและเลือกวิธีแก้ไขที่แม่นยำได้'
    ],
    slides: [
      {
        num: 1,
        tag: '3.2.7 • สถานการณ์หน้างาน',
        title: 'เครื่อง #26 ออกเน็ตไม่ได้ ทั้งที่เครื่อง #16 ข้าง ๆ ใช้งานปกติ!',
        layout: 'split',
        lead: 'ก่อนรีสตาร์ตเครื่องหรือเดินถอดสายมั่ว ช่างเครือข่ายมืออาชีพต้องวินิจฉัยด้วยหลักฐานจริงอย่างเป็นระบบ',
        keyStats: [
          { value: '169.254.x.x', label: 'IP แบบ APIPA', note: 'ขอ IP จาก DHCP ไม่สำเร็จ' },
          { value: 'PC #16 ปกติ', label: 'ตัดขอบเขตปัญหา', note: 'WAN/Router กลางไม่ได้ล่ม' },
          { value: 'OSI + CLI', label: 'หลักช่างมืออาชีพ', note: 'ยืนยันด้วยหลักฐานไม่เดาสุ่ม' }
        ],
        visualCards: [
          { icon: 'alert', badge: 'เครื่อง #26', title: 'ขึ้นไอคอนลูกโลก + APIPA', desc: 'เสียบสายแลนแล้วแต่ติดต่อขอ IP จาก DHCP ไม่ได้ จึงได้เลขชั่วคราว 169.254.44.19' },
          { icon: 'check-circle', badge: 'เครื่อง #16', title: 'ต่อ Switch เดียวกันแต่ออกเน็ตได้', desc: 'ชี้ว่าสายหลัก WAN และเราเตอร์กลางทำงานปกติ ปัญหาจำกัดอยู่เฉพาะจุดเชื่อมต่อของ #26' },
          { icon: 'search', badge: 'แนวทาง', title: 'แยกขอบเขตทีละชั้น OSI', desc: 'เช็กสาย/พอร์ต Switch/VLAN และบริการ DHCP แล้วยืนยันผลด้วยคำสั่ง CLI' }
        ],
        cliExample: {
          title: 'Command Prompt — ผลตรวจบนเครื่อง #26',
          lines: [
            { kind: 'cmd', text: 'C:\\> ipconfig /all' },
            { kind: 'normal', text: 'Ethernet adapter Ethernet0:' },
            { kind: 'normal', text: '   DHCP Enabled . . . . . . : Yes' },
            { kind: 'warn', text: '   Autoconfiguration IPv4 . : 169.254.44.19 (APIPA)' },
            { kind: 'warn', text: '   Default Gateway  . . . . : (ว่างเปล่า)' },
            { kind: 'cmd', text: 'C:\\> ipconfig /release && ipconfig /renew' }
          ]
        },
        takeaway: 'เลข 169.254.x.x (APIPA) คือสัญญาณเตือนชัดเจนว่าเครื่องขอ IP จาก DHCP ไม่สำเร็จ ต้องตรวจสาย/พอร์ต Switch/VLAN และบริการ DHCP'
      },
      {
        num: 2,
        tag: '3.2.7 • แนวคิดการตรวจซ่อม',
        title: 'ตรวจซ่อมเป็นระบบ: Bottom-Up (L1→L7) และ Divide & Conquer',
        diagram: 'subnet-troubleshoot-flow',
        lead: 'เลือกกลยุทธ์ไล่ตรวจจากพื้นฐานกายภาพขึ้นบน หรือตัดครึ่งจากชั้น L3 เพื่อลดเวลาหาจุดเสียให้เหลือไม่กี่นาที',
        compare: {
          left: {
            title: 'Bottom-Up (L1 → L7)',
            badge: 'ไล่จากกายภาพขึ้นบน',
            items: [
              'เริ่มตรวจ L1 สาย UTP, หัว RJ-45 และไฟ Link LED',
              'ขยับตรวจ L2 Switch/MAC/VLAN/ARP แล้วต่อ L3 IP/Mask/GW',
              'ปิดท้าย L4–L7 ตรวจพอร์ต Firewall, DNS และแอปปลายทาง'
            ]
          },
          right: {
            title: 'Divide & Conquer (เริ่มที่ L3)',
            badge: 'ตัดครึ่งปัญหาเร็ว',
            items: [
              'สั่ง ping Gateway และ ping 8.8.8.8 ทันทีเพื่อแยกฝั่ง LAN กับ WAN',
              'หาก ping Gateway ผ่าน แปลว่า L1–L3 ในวง LAN สมบูรณ์',
              'ข้ามไปตรวจฝั่ง WAN ด้วย tracert หรือเช็ก DNS ด้วย nslookup ได้เลย'
            ]
          }
        },
        table: {
          headers: ['ระดับชั้น OSI', 'สิ่งที่ต้องตรวจสอบ', 'อุปกรณ์ / โพรโทคอลที่เกี่ยวข้อง'],
          rows: [
            ['L1 Physical', 'สาย UTP ขาด/หลวม ไฟ Link LED ติดหรือไม่', 'สาย UTP/Fiber, หัว RJ-45, การ์ดแลน NIC'],
            ['L2 Data Link', 'ตาราง MAC, พอร์ต Switch, VLAN, ตาราง ARP', 'Switch, MAC Address, VLAN, ARP'],
            ['L3 Network', 'IP, Subnet Mask, Default Gateway, เส้นทางข้ามวง', 'Router, IPv4, Subnet Mask, ICMP'],
            ['L4 Transport', 'พอร์ตบริการ (80, 443, 22) ถูก Firewall บล็อกหรือไม่', 'TCP/UDP Port, Host/Network Firewall'],
            ['L7 Application', 'การแปลงชื่อโดเมน DNS, แจก IP (DHCP), แอปปลายทาง', 'DNS Server, DHCP Server, HTTP/HTTPS']
          ]
        },
        takeaway: 'ชั้นบนพึ่งพาชั้นล่างเสมอ — ใช้ Bottom-Up เมื่อเห็นสาย/ไฟผิดปกติ และใช้ Divide & Conquer (ping) เพื่อแยก LAN กับ WAN อย่างรวดเร็ว'
      },
      {
        num: 3,
        tag: '3.2.7 • สูตรคำนวณ Subnetting',
        title: 'ทำไมต้องแบ่ง Subnet? และ 3 สูตรคำนวณ /25–/28 ที่ใช้จริง',
        lead: 'แบ่งเครือข่ายหลัก /24 หนึ่งวงออกเป็นหลายแผนกย่อย เพื่อลดทราฟฟิก Broadcast และแยกสิทธิ์ความปลอดภัยระหว่างแผนก',
        keyStats: [
          { value: '2^n', label: 'สูตร 1: จำนวนวงย่อย', note: 'n = บิตที่ยืมจาก /24 (เช่น /26 → 2² = 4 วง)' },
          { value: '2^h - 2', label: 'สูตร 2: โฮสต์ใช้งานจริง', note: 'h = 32 - CIDR (หัก Network & Broadcast)' },
          { value: '256 - Mask₄', label: 'สูตร 3: Block Size', note: 'ระยะก้าว (เช่น 256 - 192 = ก้าวทีละ 64)' }
        ],
        visualCards: [
          { icon: 'alert', badge: 'กับดักที่ 1', title: 'ห้ามตั้ง Network / Broadcast ให้ PC', desc: 'เลขแรก (.0, .64) และเลขท้าย (.63, .127) ของบล็อกเป็นเลขสงวน ไม่สามารถกำหนดให้โฮสต์ได้' },
          { icon: 'sliders', badge: 'กับดักที่ 2', title: 'ห้ามตั้ง Subnet Mask ไม่ตรงกัน', desc: 'หากตั้ง /24 ชนกับ /25 ฝั่งหนึ่งส่ง ARP ตรง แต่อีกฝั่งส่งออก Gateway ทำให้สื่อสารล้มเหลว' },
          { icon: 'shield', badge: 'กับดักที่ 3', title: 'กันช่วง Static ออกจาก DHCP', desc: 'กำหนด DHCP Exclusion สำหรับเครื่องพิมพ์และ Server เสมอ เพื่อป้องกันอาการ IP Conflict' }
        ],
        takeaway: 'จำ 3 สูตรนี้ให้แม่น: วงย่อย = 2^n | โฮสต์ใช้จริง = 2^h - 2 | ก้าวทีละ Block Size = 256 - Mask_4'
      },
      {
        num: 4,
        tag: '3.2.7 • กรณีศึกษา 4 แผนก (/26)',
        title: 'จัดสรร 192.168.50.0/24 เป็น 4 แผนกด้วย /26 (Block Size = 64)',
        lead: 'องค์กรมี 4 แผนก แผนกละไม่เกิน 60 เครื่อง จึงยืม 2 บิต (n=2, h=6) ได้ Subnet Mask 255.255.255.192 รองรับวงละ 62 เครื่อง',
        keyStats: [
          { value: '/26 (.192)', label: 'ยืม 2 บิต (n=2, h=6)', note: 'Subnet Mask 255.255.255.192' },
          { value: '4 วงย่อย', label: 'แยกอิสระ 4 แผนก', note: 'ลด Broadcast ข้ามแผนก' },
          { value: '64', label: 'Block Size', note: 'ก้าวที่ .0, .64, .128, .192' },
          { value: '62 เครื่อง', label: 'Usable Host / วง', note: 'รองรับแผนกละ ≤ 60 เครื่อง' }
        ],
        steps: [
          { label: 'วงที่ 1 (.0–.63)', title: 'ฝ่ายบริหาร', desc: 'Network .0 | ใช้งาน .1–.62 | GW .1 | Broadcast .63' },
          { label: 'วงที่ 2 (.64–.127)', title: 'ฝ่ายบัญชี', desc: 'Network .64 | ใช้งาน .65–.126 | GW .65 | Broadcast .127' },
          { label: 'วงที่ 3 (.128–.191)', title: 'ห้องแล็บ / ฝ่ายขาย', desc: 'Network .128 | ใช้งาน .129–.190 | GW .129 | Broadcast .191' },
          { label: 'วงที่ 4 (.192–.255)', title: 'Server / Wi-Fi', desc: 'Network .192 | ใช้งาน .193–.254 | GW .193 | Broadcast .255' }
        ],
        table: {
          headers: ['วงที่ / แผนก', 'Network ID', 'ช่วง IP ใช้งานจริง (62 เครื่อง)', 'Gateway แนะนำ', 'Broadcast ID'],
          rows: [
            ['1. ฝ่ายบริหาร', '192.168.50.0', '192.168.50.1 – 192.168.50.62', '192.168.50.1', '192.168.50.63'],
            ['2. ฝ่ายบัญชี', '192.168.50.64', '192.168.50.65 – 192.168.50.126', '192.168.50.65', '192.168.50.127'],
            ['3. ห้องแล็บ / ฝ่ายขาย', '192.168.50.128', '192.168.50.129 – 192.168.50.190', '192.168.50.129', '192.168.50.191'],
            ['4. Server / Wi-Fi', '192.168.50.192', '192.168.50.193 – 192.168.50.254', '192.168.50.193', '192.168.50.255']
          ]
        },
        takeaway: 'เครื่อง 192.168.50.70/26 อยู่ในบล็อก .64–.127 (ฝ่ายบัญชี) มี Network ID = .64, Gateway = .65 และ Broadcast = .127'
      },
      {
        num: 5,
        tag: '3.2.7 • ตารางอ้างอิง CIDR /25–/28',
        title: 'เลือกค่า CIDR /25 ถึง /28 ให้พอดีจำนวนเครื่องในแต่ละแผนก',
        lead: 'ทุกครั้งที่ขยับ CIDR เพิ่มขึ้น +1 บิต จำนวนวงย่อยจะเพิ่มขึ้น 2 เท่า แต่จำนวนเครื่องต่อวงจะลดลงครึ่งหนึ่ง',
        visualCards: [
          { icon: 'network', badge: '/25 • .128', title: '2 วง • 126 เครื่อง/วง', desc: 'ยืม 1 บิต (Block Size 128) — เหมาะสำหรับแบ่งเครือข่ายออกเป็น 2 อาคารใหญ่' },
          { icon: 'layers', badge: '/26 • .192', title: '4 วง • 62 เครื่อง/วง', desc: 'ยืม 2 บิต (Block Size 64) — เหมาะสำหรับแบ่ง 4 แผนกมาตรฐานในองค์กร' },
          { icon: 'monitor', badge: '/27 • .224', title: '8 วง • 30 เครื่อง/วง', desc: 'ยืม 3 บิต (Block Size 32) — พอดีสำหรับห้องปฏิบัติการหรือห้องเรียน 25 เครื่อง' },
          { icon: 'server', badge: '/28 • .240', title: '16 วง • 14 เครื่อง/วง', desc: 'ยืม 4 บิต (Block Size 16) — เหมาะกับวงขนาดเล็ก เช่น กลุ่ม Server หรือกล้อง CCTV' }
        ],
        table: {
          headers: ['CIDR', 'Subnet Mask (ชุดที่ 4)', 'บิตยืม / วงย่อย', 'Block Size', 'Usable Host', 'งานที่เหมาะสม'],
          rows: [
            ['/25', '255.255.255.128', 'n=1 (2 วง)', '128', '126 เครื่อง', 'แบ่ง 2 อาคารใหญ่'],
            ['/26', '255.255.255.192', 'n=2 (4 วง)', '64', '62 เครื่อง', 'แบ่ง 4 แผนกในองค์กร'],
            ['/27', '255.255.255.224', 'n=3 (8 วง)', '32', '30 เครื่อง', 'ห้องเรียน 25 เครื่อง'],
            ['/28', '255.255.255.240', 'n=4 (16 วง)', '16', '14 เครื่อง', 'กลุ่ม Server / กล้อง CCTV']
          ]
        },
        takeaway: 'หลักเลือก CIDR: หากต้องการ 25 เครื่อง/วง ต้องเลือก /27 (รับได้ 30 เครื่อง) เพราะ /28 รับได้แค่ 14 เครื่องไม่พอใช้'
      },
      {
        num: 6,
        tag: '3.2.8 • อ่านผลคำสั่ง CLI วินิจฉัยจริง',
        title: '4 กรณี Log คำสั่ง CLI ยอดฮิต: อ่านผลแล้วชี้จุดเสียทันที!',
        layout: 'split',
        lead: 'คำสั่ง ipconfig, ping, tracert, arp และ nslookup ให้หลักฐานเชิงประจักษ์ที่ชี้ชั้น OSI และแนวทางแก้ไขได้แม่นยำ',
        visualCards: [
          { icon: 'alert', badge: 'เคส 1 • DHCP', title: 'ได้ IP 169.254.44.19 (APIPA)', desc: 'ขอ IP จาก DHCP ไม่ได้ → ตรวจสาย/Switch/DHCP แล้วรัน ipconfig /release และ /renew' },
          { icon: 'globe', badge: 'เคส 2 • WAN', title: 'ping GW ผ่านแต่ tracert ค้าง Hop 2+', desc: 'LAN ปกติแต่ขาดฝั่ง WAN/ISP → ตรวจสาย WAN บนเราเตอร์และติดต่อผู้ให้บริการ ISP' },
          { icon: 'network', badge: 'เคส 3 • L2/ARP', title: 'arp -a พบ incomplete หรือ MAC ซ้ำ', desc: 'ปัญหา L2/ARP → ตรวจ Switch ล้างแคชด้วย arp -d และหาเครื่องปล่อย MAC ชน' },
          { icon: 'search', badge: 'เคส 4 • DNS L7', title: 'ping 8.8.8.8 ผ่านแต่ nslookup ล่ม', desc: 'ออกเน็ตได้แต่ DNS ล่ม → เปลี่ยน DNS เป็น 8.8.8.8 / 1.1.1.1 แล้วรัน ipconfig /flushdns' }
        ],
        cliExample: {
          title: 'CLI Diagnostic Log — เคส WAN & DNS',
          lines: [
            { kind: 'cmd', text: 'C:\\> tracert -d 8.8.8.8' },
            { kind: 'ok', text: '  1    1 ms    1 ms    1 ms  192.168.50.1' },
            { kind: 'warn', text: '  2     *       *       *    Request timed out.' },
            { kind: 'normal', text: '# -> LAN ถึง GW ปกติ จุดขาดอยู่ฝั่ง WAN/ISP' },
            { kind: 'cmd', text: 'C:\\> ping 8.8.8.8 -n 2' },
            { kind: 'ok', text: 'Reply from 8.8.8.8: bytes=32 time=14ms TTL=117' },
            { kind: 'cmd', text: 'C:\\> nslookup www.lannapoly.ac.th' },
            { kind: 'warn', text: 'DNS request timed out. -> แก้ DNS + /flushdns' }
          ]
        },
        takeaway: 'สลับไปที่แท็บ "กิจกรรมโต้ตอบ" เพื่อฝึกคำนวณซับเน็ต ตรวจสอบ Same-Subnet และปิดใบงานแจ้งซ่อม Helpdesk ทั้ง 4 เคสได้เลย'
      }
    ],
    study: {
      summary: 'บทเรียนสัปดาห์ที่ 10 บูรณาการความรู้หน่วยที่ 1–3 เข้าด้วยกัน ครอบคลุมการคำนวณแบ่งเครือข่ายย่อย (/25–/28) ด้วย 3 สูตรหลัก กับดักซับเน็ตที่พบบ่อย การไล่วิเคราะห์อาการเสียตามแบบจำลอง OSI (L1–L7) และการอ่านผล Log คำสั่ง CLI (ipconfig, ping, tracert, arp, nslookup)',
      sections: [
        {
          heading: '1. การคำนวณ Subnetting ขั้นประยุกต์ (/25–/28) และกรณีศึกษา 4 แผนก',
          body: 'ในการจัดสรรเครือข่ายองค์กรที่ได้รับกลุ่ม Private IP ตั้งต้นขนาด /24 มา 1 วง เพื่อลดขอบเขต Broadcast Domain และแยกความปลอดภัยระหว่างแผนก ช่างเครือข่ายใช้สมการมาตรฐาน 3 ขั้นตอน ได้แก่ (1) จำนวนวงย่อย = 2^n เมื่อ n คือจำนวนบิตที่ยืมจาก /24 (2) จำนวนเครื่องใช้งานจริงต่อวง = (2^h) - 2 เมื่อ h = 32 - CIDR โดยหักเลขแรกเป็น Network ID และเลขสุดท้ายเป็น Broadcast ID และ (3) ระยะก้าวของบล็อก (Block Size) = 256 - ค่าออกเตตที่ 4 ของ Subnet Mask ตัวอย่างเช่น แบ่ง 192.168.50.0/24 ออกเป็น 4 แผนกด้วย /26 (Mask 255.255.255.192) จะยืม n = 2 บิต เหลือ h = 6 บิต ได้ Block Size = 64 และใช้งานจริงวงละ 62 เครื่อง',
          table: {
            headers: ['วงที่ / แผนก', 'CIDR / Mask', 'Network ID', 'ช่วง IP ใช้งานจริง', 'Gateway แนะนำ', 'Broadcast ID'],
            rows: [
              ['1. ฝ่ายบริหาร', '/26 (.192)', '192.168.50.0', '192.168.50.1 – .62', '192.168.50.1', '192.168.50.63'],
              ['2. ฝ่ายบัญชี', '/26 (.192)', '192.168.50.64', '192.168.50.65 – .126', '192.168.50.65', '192.168.50.127'],
              ['3. ห้องแล็บ / ฝ่ายขาย', '/26 (.192)', '192.168.50.128', '192.168.50.129 – .190', '192.168.50.129', '192.168.50.191'],
              ['4. Server / Wi-Fi', '/26 (.192)', '192.168.50.192', '192.168.50.193 – .254', '192.168.50.193', '192.168.50.255']
            ]
          },
          callout: '3 กับดักซับเน็ตที่ห้ามพลาด: (1) ห้ามนำเลข Network ID (เช่น .64, .128) หรือ Broadcast ID (เช่น .63, .127) มาตั้งให้เครื่อง PC (2) หากตั้ง Mask ไม่ตรงกัน (/24 vs /25) ฝั่งหนึ่งจะส่ง ARP ตรงแต่อีกฝั่งส่งออก Gateway ทำให้สื่อสารล้มเหลว (3) การตั้ง Static IP ซ้ำช่วง DHCP จะเกิด IP Conflict ต้องกันช่วง DHCP Exclusion เสมอ'
        },
        {
          heading: '2. การเชื่อมโยงอาการเสียกับระดับชั้น OSI (L1–L7)',
          diagram: 'subnet-troubleshoot-flow',
          body: 'แนวทางตรวจซ่อมแบบ Bottom-Up เริ่มตรวจสอบจาก Layer 1 ขึ้นสู่ Layer 7 เพื่อไม่ให้ข้ามจุดเสียพื้นฐาน ขณะที่แนวทาง Divide & Conquer เริ่มทดสอบที่ Layer 3 ด้วยคำสั่ง ping เพื่อตัดขอบเขตปัญหาอย่างรวดเร็ว',
          table: {
            headers: ['อาการเสียที่พบ', 'ระดับชั้น OSI', 'อุปกรณ์ / โพรโทคอลต้นเหตุ', 'แนวทางตรวจแก้เบื้องต้น'],
            rows: [
              ['สาย UTP ขาดใน ไฟ Link LED ดับ ขึ้นกากบาทแดง', 'Layer 1 (Physical)', 'สาย UTP / หัว RJ-45 / NIC', 'ตรวจสายด้วย Cable Tester หรือเข้าหัวใหม่'],
              ['ใน LAN เดียวกันปิงไม่ได้ ตาราง ARP ไม่พบ MAC หรือผิด VLAN', 'Layer 2 (Data Link)', 'Switch / MAC / ARP / VLAN', 'เช็กพอร์ต VLAN บน Switch และตรวจ arp -a'],
              ['ตั้ง IP/Mask ผิดวง หรือไม่มี Default Gateway ออกเน็ตไม่ได้', 'Layer 3 (Network)', 'Router / IPv4 / Subnet Mask', 'ตรวจ ipconfig และปรับ Mask/Gateway ให้ตรงวง'],
              ['ping IP ปลายทางผ่าน แต่เข้าเว็บพอร์ต 80/443 หรือ SSH 22 ไม่ได้', 'Layer 4 (Transport)', 'Firewall / TCP-UDP Port', 'ตรวจ Inbound/Outbound Rule บน Firewall'],
              ['ping 8.8.8.8 ผ่าน แต่เปิดเว็บด้วยชื่อโดเมน www.google.com ไม่ได้', 'Layer 7 (Application)', 'DNS Server / DNS Resolver', 'ตรวจด้วย nslookup และตั้ง DNS 8.8.8.8 + /flushdns']
            ]
          }
        },
        {
          heading: '3. การอ่านผล Log คำสั่ง CLI เพื่อวินิจฉัยปัญหาเครือข่าย',
          body: 'การแก้ปัญหาเครือข่ายที่แม่นยำต้องยืนยันด้วยผลลัพธ์จาก Command Prompt หรือ PowerShell เช่น การพบ Autoconfiguration IPv4: 169.254.x.x บ่งชี้ว่าไม่ได้รับ IP จาก DHCP Server ต้องตรวจสาย/Switch แล้วรัน ipconfig /release และ ipconfig /renew; การที่ ping Gateway ผ่านแต่ tracert ค้างตั้งแต่ Hop 2 ชี้ว่าปัญหาอยู่ฝั่ง WAN/ISP; และหาก ping 8.8.8.8 ผ่านแต่ nslookup timed out แสดงว่าอินเทอร์เน็ตปกติแต่ DNS Server ไม่ตอบสนอง'
        }
      ]
    },
    worksheet: {
      title: 'ใบงานที่ 10: การคำนวณ Subnetting ขั้นประยุกต์และการวิเคราะห์ปัญหาเครือข่าย (L1–L7)',
      totalScore: 10,
      items: [
        {
          id: 'w10-q1',
          type: 'classify',
          points: 2,
          prompt: 'ภารกิจคัดแยกใบแจ้งซ่อม Helpdesk: จำแนกอาการเสียต่อไปนี้ว่าเกิดความผิดปกติที่ระดับชั้น OSI ใด',
          categories: ['Layer 1 (Physical)', 'Layer 2 (Data Link)', 'Layer 3 (Network)', 'Layer 7 (Application)'],
          cases: [
            { text: 'สาย UTP ขาดใน ไฟ Link LED ที่การ์ดแลนดับสนิท และขึ้นไอคอนกากบาทแดง', category: 'Layer 1 (Physical)' },
            { text: 'อยู่ LAN เดียวกันแต่ปิงหากันไม่ได้ ตรวจพบเสียบผิดพอร์ต VLAN บน Switch และ arp -a ไม่พบ MAC', category: 'Layer 2 (Data Link)' },
            { text: 'ตั้ง Subnet Mask ผิดวง (/24 ชน /26) และไม่ได้ใส่ Default Gateway ทำให้ส่งข้อมูลข้ามวงไม่ได้', category: 'Layer 3 (Network)' },
            { text: 'ping 8.8.8.8 ผ่าน 100% แต่เปิดเว็บ www.lannapoly.ac.th ไม่ได้ และ nslookup ขึ้น timed out', category: 'Layer 7 (Application)' }
          ],
          explanation: 'ตามตารางวินิจฉัย OSI สัปดาห์ที่ 10: สาย/ไฟ LED = L1 Physical, Switch/VLAN/MAC/ARP = L2 Data Link, IP/Mask/Gateway = L3 Network และ DNS/ชื่อโดเมน = L7 Application'
        },
        {
          id: 'w10-q2',
          type: 'ordering',
          points: 2,
          prompt: 'ภารกิจจัดลำดับขั้นตอนช่างเครือข่าย: เรียงลำดับการตรวจสอบปัญหาแบบ Bottom-Up (จากชั้นกายภาพขึ้นสู่ชั้นแอปพลิเคชัน) ให้ถูกต้อง',
          correctOrder: [
            'ตรวจสาย UTP, หัว RJ-45 และไฟ Link LED บนการ์ดแลน',
            'ตรวจพอร์ต Switch, การตั้งค่า VLAN และตาราง arp -a ในวง LAN',
            'ตรวจ IP, Subnet Mask, Default Gateway และสั่ง ping Gateway',
            'ตรวจกฎ Firewall ว่าบล็อกพอร์ตบริการ TCP/UDP เช่น 80/443 หรือไม่',
            'ตรวจการแปลงชื่อโดเมนด้วย nslookup และทดสอบเปิดเว็บปลายทาง'
          ],
          explanation: 'แนวทาง Bottom-Up ไล่จาก L1 (สาย/ไฟ) → L2 (Switch/VLAN/ARP) → L3 (IP/Mask/Gateway) → L4 (Port/Firewall) → L7 (DNS/แอป) เพราะชั้นบนต้องพึ่งพาการทำงานของชั้นล่างเสมอ'
        },
        {
          id: 'w10-q3',
          type: 'input',
          points: 2,
          prompt: 'ภารกิจคำนวณซับเน็ต /26: องค์กรแบ่งเครือข่าย 192.168.50.0/24 ออกเป็น 4 แผนกด้วย /26 (Mask 255.255.255.192, Block Size = 64) เครื่องฝ่ายบัญชีได้ IP 192.168.50.70/26 จงระบุหมายเลข Broadcast ID ของวงนี้ (เช่น 192.168.50.63)',
          placeholder: 'เช่น 192.168.50.xxx',
          answer: '192.168.50.127',
          acceptedAnswers: ['192.168.50.127', '.127', '192.168.50.127/26'],
          explanation: 'ตามเฉลยใบงานที่ 10 กิจกรรมที่ 1: /26 มี Block Size = 256 - 192 = 64 แบ่งเป็น .0–.63, .64–.127, .128–.191, .192–.255 เครื่อง .70 อยู่ในวงที่ 2 (Network ID = .64, ใช้งาน .65–.126) ดังนั้น Broadcast ID คือ 192.168.50.127'
        },
        {
          id: 'w10-q4',
          type: 'matching',
          points: 2,
          prompt: 'ภารกิจเลือก CIDR ให้พอดีจำนวนเครื่อง: จับคู่ค่า CIDR (/25 ถึง /28) ให้ตรงกับจำนวนวงย่อยและจำนวนเครื่องใช้งานจริงต่อวง',
          pairs: [
            { left: '/25 (255.255.255.128)', right: '2 วงย่อย · ใช้งาน 126 เครื่อง/วง (Block Size 128)' },
            { left: '/26 (255.255.255.192)', right: '4 วงย่อย · ใช้งาน 62 เครื่อง/วง (Block Size 64)' },
            { left: '/27 (255.255.255.224)', right: '8 วงย่อย · ใช้งาน 30 เครื่อง/วง (เหมาะกับห้องแล็บ 25 เครื่อง)' },
            { left: '/28 (255.255.255.240)', right: '16 วงย่อย · ใช้งาน 14 เครื่อง/วง (เหมาะกับกลุ่ม Server/CCTV)' }
          ],
          explanation: 'ใช้ 3 สูตรหลัก วงย่อย = 2^n, โฮสต์ใช้จริง = 2^h - 2 และ Block Size = 256 - Mask₄: /25 ได้ 126 เครื่อง, /26 ได้ 62 เครื่อง, /27 ได้ 30 เครื่อง และ /28 ได้ 14 เครื่อง'
        },
        {
          id: 'w10-q5',
          type: 'analysis',
          points: 2,
          prompt: 'ภารกิจปิดใบงานแจ้งซ่อมเครื่อง #26: เครื่อง #26 ออกเน็ตไม่ได้ ผล ipconfig /all แสดง Autoconfiguration IPv4 = 169.254.44.19 และ Default Gateway ว่างเปล่า แต่เครื่อง #16 ข้างๆ บน Switch เดียวกันออกเน็ตได้ปกติ จงวิเคราะห์สาเหตุและระบุขั้นตอน/คำสั่ง CLI ที่ใช้แก้ไข',
          placeholder: 'ระบุความหมายของ 169.254.x.x (APIPA), จุดที่ควรตรวจ และคำสั่ง ipconfig ที่ใช้แก้ไข...',
          minLength: 20,
          requiredConcepts: 2,
          rubricConcepts: [
            {
              label: 'ระบุว่า 169.254.x.x คือ APIPA เพราะติดต่อขอรับ IP จาก DHCP Server ไม่สำเร็จ',
              keywords: ['apipa', 'dhcp', 'ขอ ip ไม่ได้', 'ไม่ได้รับ ip', 'จ่าย ip', 'แจก ip', '169.254']
            },
            {
              label: 'จำกัดขอบเขตปัญหาเฉพาะจุดของเครื่อง #26 (สาย/พอร์ต Switch/VLAN) เพราะเครื่อง #16 ใช้งานได้ปกติ',
              keywords: ['สาย', 'switch', 'พอร์ต', 'vlan', 'เฉพาะเครื่อง', 'เครื่อง #26', 'หัว rj', 'การ์ดแลน', 'nic']
            },
            {
              label: 'ใช้คำสั่ง CLI ipconfig /release และ ipconfig /renew เพื่อขอรับ IP ใหม่จาก DHCP',
              keywords: ['release', 'renew', 'ipconfig', 'ขอรับ ip ใหม่', 'คืน ip', 'รีนิว']
            }
          ],
          sampleAnswer: 'เลข 169.254.44.19 คือ IP แบบ APIPA ที่ Windows สร้างขึ้นเมื่อติดต่อขอรับ IP จาก DHCP Server ไม่สำเร็จ เนื่องจากเครื่อง #16 บน Switch เดียวกันออกเน็ตได้ปกติ แสดงว่า WAN/Router กลางไม่ล่ม จึงต้องตรวจสายแลน พอร์ต Switch และ VLAN เฉพาะของเครื่อง #26 แล้วรันคำสั่ง ipconfig /release ตามด้วย ipconfig /renew เพื่อขอรับ IP ใหม่',
          explanation: 'ตามกรณีศึกษาใบงานที่ 10: APIPA (169.254.x.x) ยืนยันว่าเครื่องรับ IP จาก DHCP ไม่ได้ เมื่อเครื่องข้างๆ ปกติให้ตรวจ L1/L2 เฉพาะพอร์ตเครื่อง #26 (สาย, พอร์ต Switch, VLAN) แล้วขอ IP ใหม่ด้วย ipconfig /release และ ipconfig /renew'
        }
      ]
    }
  };

  /* ========================================================================
     UNIT w11 — สัปดาห์ที่ 11: ระบบปฏิบัติการเครือข่าย (NOS) และ Virtual Machine
     ======================================================================== */
  global.NetLab.DEMO_UNITS.w11 = {
    id: 'w11',
    weekLabel: 'สัปดาห์ที่ 11',
    title: 'ระบบปฏิบัติการเครือข่าย (NOS) และ Virtual Machine',
    objectives: [
      'อธิบายความหมาย หน้าที่ 4 เสาหลักของระบบปฏิบัติการเครือข่าย (NOS) และความแตกต่างจาก Desktop OS ได้',
      'เปรียบเทียบคุณสมบัติเชิงวิศวกรรมระหว่าง Windows Server และ Linux Server เพื่อเลือกใช้ให้เหมาะกับโจทย์องค์กรได้',
      'อธิบายสถาปัตยกรรม Virtualization, Hypervisor Type 1 vs Type 2 และเลือกโหมดเครือข่าย VM (Bridged, NAT, Host-Only, Internal) ให้ตรงกับงานได้'
    ],
    slides: [
      {
        num: 1,
        tag: '4.1 • สถานการณ์หน้างาน',
        title: 'ทำไม Windows 11 ใช้ทำ Server หลักไม่ได้? และจำลองหลาย Server อย่างไร?',
        lead: 'เจาะลึกเหตุผลที่องค์กรต้องใช้ระบบปฏิบัติการเครือข่าย (NOS) และเทคโนโลยีจำลองเครื่องเสมือน (Virtual Machine)',
        compare: {
          left: {
            title: 'Desktop OS (Windows 11 / macOS)',
            badge: 'ผู้ใช้ 1 คน',
            items: [
              'ออกแบบให้ใช้งานหน้าจอส่วนตัว 1 คนต่อเครื่อง',
              'ไม่รองรับการเชื่อมต่อ Client นับร้อยพร้อมกัน 24/7',
              'ไม่สามารถคุมบัญชีผู้ใช้และนโยบายทั้งองค์กรจากศูนย์กลางได้'
            ]
          },
          right: {
            title: 'NOS + Virtual Machine',
            badge: 'บริการ 24/7 ระดับองค์กร',
            items: [
              'ใช้ Windows Server / Linux Server คู่ฮาร์ดแวร์ ECC RAM & RAID',
              'รันหลาย Server แยกอิสระ (Isolation) บนเครื่องจริงเดียวผ่าน Hypervisor',
              'ทำ Snapshot ย้อนสถานะได้ทันทีเมื่อทดสอบผิดพลาด'
            ]
          }
        },
        takeaway: 'Desktop OS เน้นผู้ใช้ 1 คนหน้าจอ ส่วน NOS เน้นให้บริการ Client นับร้อย 24/7 และนิยมรันบน VM เพื่อความคุ้มค่าและความปลอดภัย'
      },
      {
        num: 2,
        tag: '4.1.1 • บทบาท NOS 4 เสาหลัก',
        title: '4 เสาหลักของระบบปฏิบัติการเครือข่าย (NOS) และฮาร์ดแวร์เซิร์ฟเวอร์',
        lead: 'NOS ถูกปรับจูนเคอร์เนลให้เสถียร 24/7 บริหารแบบไร้หน้าจอ (Headless) และรองรับฮาร์ดแวร์ที่ซ่อมได้โดยไม่ดับเครื่อง',
        visualCards: [
          { icon: 'layers', badge: 'เสาที่ 1', title: 'File & Print Services', desc: 'แชร์ไฟล์ส่วนกลาง (SMB) และจัดคิวเครื่องพิมพ์ (Print Spooler) อย่างเป็นระเบียบ' },
          { icon: 'shield', badge: 'เสาที่ 2', title: 'Auth & Security', desc: 'ยืนยันตัวตนกลาง คุมสิทธิ์เข้าถึง และบังคับใช้นโยบายความปลอดภัยองค์กร' },
          { icon: 'network', badge: 'เสาที่ 3', title: 'Network Services', desc: 'ให้บริการโครงสร้างพื้นฐาน เช่น DHCP แจก IP, DNS แปลงชื่อ, Web และ Database' },
          { icon: 'terminal', badge: 'เสาที่ 4', title: 'Monitoring & Log', desc: 'เฝ้าดู CPU/RAM สำรองข้อมูล (Backup) และเก็บ Audit Log ตรวจสอบย้อนหลัง' }
        ],
        keyStats: [
          { value: 'ECC RAM', label: 'แก้บิตเพี้ยนอัตโนมัติ', note: 'ลดโอกาสเครื่องแฮงก์' },
          { value: 'Hot-Swap RAID', label: 'เปลี่ยนดิสก์ไม่ดับเครื่อง', note: 'ป้องกันข้อมูลสูญหาย' },
          { value: 'Dual PSU', label: 'แหล่งจ่ายไฟคู่สำรอง', note: 'ทำงานต่อเนื่อง 24/7' }
        ],
        takeaway: 'ความเสถียร 24/7 ของเซิร์ฟเวอร์เกิดจากการผสานกันระหว่างซอฟต์แวร์ NOS และฮาร์ดแวร์ระดับ Enterprise (ECC RAM + Hot-Swap RAID + Dual PSU)'
      },
      {
        num: 3,
        tag: '4.1.2 • Windows Server vs Linux Server',
        title: 'เปรียบเทียบ Windows Server กับ Linux Server ใน 6 มิติสำคัญ',
        lead: 'เลือก NOS ให้ตรงกับโครงสร้างพื้นฐาน งบประมาณลิขสิทธิ์ และประเภทแอปพลิเคชันขององค์กร',
        compare: {
          left: {
            title: 'Windows Server (2022/2025)',
            badge: 'GUI + Active Directory',
            items: [
              'บริหารผ่าน Server Manager (GUI) ควบคู่ PowerShell',
              'เด่นด้าน AD DS, GPO, NTFS และคุมเครื่อง PC Windows ทั้งองค์กร',
              'มีค่า Commercial License + CAL และใช้ RAM สูงกว่า (~2–4 GB)'
            ]
          },
          right: {
            title: 'Linux Server (Ubuntu / RHEL)',
            badge: 'CLI + Open Source',
            items: [
              'บริหารผ่าน CLI / SSH (Headless) เบาและรีโมตเร็วมาก',
              'Open Source ไม่มีค่า License กิน RAM ต่ำ (~300–512 MB)',
              'เด่นงาน Web/API, Docker, Database และ Cloud'
            ]
          }
        },
        table: {
          headers: ['มิติเปรียบเทียบ', 'Windows Server (2022/2025)', 'Linux Server (Ubuntu / RHEL)'],
          rows: [
            ['การควบคุม', 'GUI (Server Manager) + PowerShell', 'CLI ผ่าน SSH (Headless น้ำหนักเบา)'],
            ['ลิขสิทธิ์และต้นทุน', 'Commercial License + CALs', 'Open Source (ฟรี / ซื้อ Support องค์กร)'],
            ['บริการเด่น', 'AD DS, GPO, NTFS, SMB, IIS, .NET', 'Nginx/Apache, Docker, DB, Cloud, Firewall'],
            ['การใช้ทรัพยากร', 'สูงกว่า (~2–4 GB Idle ในโหมด GUI)', 'ต่ำมาก (~300–512 MB) Uptime สูงมาก'],
            ['งานที่เหมาะสม', 'สำนักงาน/โรงเรียนที่มี PC Windows เยอะ', 'เว็บแอป, API, ฐานข้อมูล, คอนเทนเนอร์, Cloud']
          ]
        },
        takeaway: 'โรงเรียน/สำนักงานมีเครื่อง Windows เยอะ → Windows Server (AD DS/GPO) | เว็บ/Docker/Cloud เน้นประหยัดต้นทุน → Linux Server'
      },
      {
        num: 4,
        tag: '4.1.3 • ทำไมต้อง Virtualization?',
        title: 'จาก 1 เครื่องจริงต่อ 1 OS (ใช้ CPU < 15%) สู่ Virtual Machine',
        lead: 'Virtualization เปลี่ยนเซิร์ฟเวอร์จริง 1 เครื่องให้รันระบบปฏิบัติการเสมือนได้หลายระบบพร้อมกันอย่างแยกอิสระ',
        keyStats: [
          { value: '< 15%', label: 'การใช้ CPU แบบเดิม', note: '1 เครื่องจริงต่อ 1 OS เปลืองไฟ' },
          { value: 'VT-x / AMD-V', label: 'ฟีเจอร์ BIOS ที่ต้องเปิด', note: 'จำเป็นสำหรับ VM 64-bit' },
          { value: 'Snapshot', label: 'จุดย้อนสถานะ', note: 'พังแล้วย้อนกลับได้ในไม่กี่วินาที' }
        ],
        visualCards: [
          { icon: 'cpu', badge: 'ประหยัดงบ', title: 'รวมหลายเซิร์ฟเวอร์ไว้เครื่องเดียว', desc: 'Hypervisor แบ่ง vCPU, vRAM และ Virtual Disk (VDI/VMDK) ให้ Web, File, DB รันพร้อมกัน' },
          { icon: 'shield', badge: 'Isolation', title: 'แยกสภาพแวดล้อมอิสระ', desc: 'หาก VM ตัวหนึ่งแฮงก์หรือติดมัลแวร์ จะไม่ลุกลามกระทบ VM ตัวอื่นบนเครื่องเดียวกัน' },
          { icon: 'refresh', badge: 'Snapshot', title: 'บันทึกและย้อนสถานะได้', desc: 'เหมาะกับห้องเรียนและงานทดสอบอัปเดต กด Restore กลับจุดเดิมก่อนแก้ได้ทันที' }
        ],
        takeaway: 'สำคัญมากก่อนรัน VM: CPU เครื่องจริงต้องเปิด Intel VT-x หรือ AMD-V (SVM) ในหน้า BIOS/UEFI มิฉะนั้นจะเปิด VM 64-bit ไม่ได้'
      },
      {
        num: 5,
        tag: '4.1.3 • Hypervisor Type 1 vs Type 2',
        title: 'เปรียบเทียบ Hypervisor Type 1 (Bare-Metal) กับ Type 2 (Hosted)',
        lead: 'เลือกประเภท Hypervisor ให้เหมาะระหว่างงานเซิร์ฟเวอร์ Data Center กับเครื่องพีซีฝึกปฏิบัติการในห้องเรียน',
        compare: {
          left: {
            title: 'Type 1 — Bare-Metal',
            badge: 'Production / Data Center',
            items: [
              'ติดตั้งลงบนฮาร์ดแวร์เปล่าโดยตรง ไม่มี Host OS คั่นกลาง',
              'รีดประสิทธิภาพสูงสุด ความหน่วงต่ำ เสถียร 24/7',
              'ตัวอย่าง: VMware ESXi, Proxmox VE, Microsoft Hyper-V'
            ]
          },
          right: {
            title: 'Type 2 — Hosted',
            badge: 'ห้องเรียน / โน้ตบุ๊ก',
            items: [
              'ติดตั้งเป็นโปรแกรมบน Host OS (Windows 10/11, macOS)',
              'ใช้งานง่าย สลับทำงานร่วมกับแอปปกติบนเครื่องได้ทันที',
              'ตัวอย่าง: Oracle VirtualBox, VMware Workstation'
            ]
          }
        },
        table: {
          headers: ['หัวข้อ', 'Hypervisor Type 1 (Bare-Metal)', 'Hypervisor Type 2 (Hosted)'],
          rows: [
            ['ตำแหน่งการติดตั้ง', 'ติดตั้งตรงบน Hardware ไม่มี Host OS คั่น', 'ติดตั้งเป็นแอปบน Host OS (Windows/macOS/Linux)'],
            ['ประสิทธิภาพ / ความหน่วง', 'สูงสุด หน่วงต่ำมาก เข้าถึงฮาร์ดแวร์โดยตรง', 'ต่ำกว่าเล็กน้อยเพราะแบ่งทรัพยากรผ่าน Host OS'],
            ['ตัวอย่างซอฟต์แวร์', 'VMware ESXi, Proxmox VE, Hyper-V', 'Oracle VirtualBox, VMware Workstation'],
            ['งานที่เหมาะสม', 'Data Center, Cloud, เซิร์ฟเวอร์องค์กร 24/7', 'ห้องเรียนปฏิบัติการ, ทดสอบระบบบนโน้ตบุ๊ก']
          ]
        },
        takeaway: 'Production องค์กรใช้ Type 1 (Proxmox/ESXi) — ห้องเรียน ปวช.1 บนพีซี Windows ใช้ Type 2 (VirtualBox/VMware Workstation)'
      },
      {
        num: 6,
        tag: '4.1.3 • โหมดเครือข่ายของ VM (4 โหมด)',
        title: 'เลือกโหมดการ์ดแลนเสมือน: Bridged • NAT • Host-Only • Internal',
        lead: 'การเลือก Virtual Network Mode ผิดอาจทำให้เพื่อนเข้าทดสอบ Server ไม่ได้ หรือเผลอปล่อย DHCP จำลองไปรบกวนเราเตอร์จริงในวิทยาลัย',
        diagram: 'vm-network-modes',
        table: {
          headers: ['โหมดเครือข่าย VM', 'Host ↔ VM', 'VM ↔ VM', 'VM ↔ LAN จริง', 'VM ↔ Internet', 'งานที่เหมาะสม'],
          rows: [
            ['Bridged', 'ได้', 'ได้', 'ได้ (สองทาง)', 'ได้', 'เปิด Server ให้เครื่องลูกข่ายจริงในห้องแล็บเข้าถึง'],
            ['NAT', 'ผ่าน Port Forward', 'ไม่ได้ (ค่าเริ่มต้น)', 'ออกทางเดียว', 'ได้ (ออกผ่าน Host)', 'ใช้งานทั่วไป / อัปเดตระบบอย่างปลอดภัย'],
            ['Host-Only', 'ได้', 'ได้', 'ไม่ได้', 'ไม่ได้', 'แล็บความปลอดภัย / ทดสอบมัลแวร์วงปิด'],
            ['Internal', 'ไม่ได้', 'ได้ (เฉพาะวง VM)', 'ไม่ได้', 'ไม่ได้', 'ฝึกตั้ง DHCP Server จำลองไม่ให้กวนเราเตอร์จริง']
          ]
        },
        takeaway: 'จำหลักปลอดภัยในห้องแล็บ: ฝึกตั้ง DHCP ต้องใช้ Internal หรือ Host-Only เท่านั้น ห้ามใช้ Bridged เด็ดขาดเพราะจะปล่อย IP ชนเครือข่ายวิทยาลัย!'
      },
      {
        num: 7,
        tag: 'ปฏิบัติการติดตั้ง NOS บน VM',
        title: 'เช็กลิสต์ตั้งค่า VM และ 5 ขั้นตอนติดตั้ง NOS จากไฟล์ ISO',
        lead: 'สรุปค่าทรัพยากรมาตรฐานและขั้นตอน Clean Install สำหรับการปฏิบัติการใบงานที่ 11',
        keyStats: [
          { value: '2 Cores', label: 'vCPU มาตรฐาน', note: 'เปิด VT-x / AMD-V' },
          { value: '2–4 GB', label: 'vRAM แนะนำ', note: 'GUI 4 GB / CLI 2 GB' },
          { value: '40–60 GB', label: 'Virtual Disk', note: 'Dynamically Allocated' }
        ],
        steps: [
          { label: 'ขั้น 1', title: 'ภาษา & คีย์บอร์ด', desc: 'เลือก English / Keyboard US เพื่อความเสถียรของ Log และ CLI' },
          { label: 'ขั้น 2', title: 'เลือก Edition', desc: 'Windows Server Desktop Experience (GUI) หรือ Ubuntu Server' },
          { label: 'ขั้น 3', title: 'Custom Install', desc: 'เลือกติดตั้งแบบ Clean Install และแบ่งพาร์ติชัน Drive 0 Unallocated' },
          { label: 'ขั้น 4', title: 'ตั้งรหัสผ่าน Admin', desc: 'กำหนดรหัสผ่าน Administrator/Root ที่ซับซ้อนและจดบันทึก' },
          { label: 'ขั้น 5', title: 'ตรวจ BIOS (หากติด)', desc: 'ถ้าขึ้น VT-x/AMD-V Error ให้เข้า BIOS (Del/F2) เปิด Virtualization แล้ว F10' }
        ],
        takeaway: 'ทดลองเลือก NOS และจำลองการเชื่อมต่อ VM ทั้ง 4 โหมดได้ที่แท็บ "กิจกรรมโต้ตอบ" เพื่อดูการไหลของแพ็กเก็ตและ IP แบบเรียลไทม์'
      }
    ],
    study: {
      summary: 'บทเรียนสัปดาห์ที่ 11 ศึกษาความหมายและหน้าที่ 4 ประการของระบบปฏิบัติการเครือข่าย (NOS) การเปรียบเทียบ Windows Server กับ Linux Server ใน 6 มิติหลัก เทคโนโลยี Virtualization และ Hypervisor (Type 1 vs Type 2) รวมถึงการตั้งค่า Virtual Hardware และโหมดเครือข่าย VM ทั้ง 4 รูปแบบ',
      sections: [
        {
          heading: '1. ความหมาย บทบาท 4 ประการของ NOS และฮาร์ดแวร์ระดับ Server',
          body: 'ระบบปฏิบัติการเครือข่าย (Network Operating System: NOS) คือซอฟต์แวร์ระบบที่ออกแบบมาเพื่อติดตั้งบนเครื่องแม่ข่าย (Server) ให้บริการเครื่องลูกข่ายจำนวนมากพร้อมกันตลอด 24 ชั่วโมง แตกต่างจาก Desktop OS (Windows 11/macOS) ที่เน้นผู้ใช้คนเดียวหน้าจอ โดย NOS ปรับจูนเคอร์เนลรองรับการจัดการไร้หน้าจอ (Headless) และทำงานร่วมกับฮาร์ดแวร์เฉพาะทาง เช่น ECC RAM (ตรวจแก้บิตผิดพลาดอัตโนมัติ) และ Hot-Swap SAS RAID (ถอดเปลี่ยนดิสก์เสียขณะเครื่องเปิดได้) พร้อมทำหน้าที่หลัก 4 ด้าน ได้แก่ (1) การยืนยันตัวตนและคุมสิทธิ์ (Authentication & Access Control) (2) คลังไฟล์กลางและการแชร์ข้อมูล (3) การป้องกันความปลอดภัยและนโยบาย (Policy & Audit Log) และ (4) การจัดคิวเครื่องพิมพ์ (Print Spooler)'
        },
        {
          heading: '2. การเปรียบเทียบ Windows Server และ Linux Server',
          body: 'การเลือก NOS ระดับองค์กรต้องพิจารณาโครงสร้างพื้นฐาน ลิขสิทธิ์ ทรัพยากร และลักษณะงาน โดย Windows Server เด่นด้าน GUI, PowerShell และ Active Directory (AD DS + GPO) ส่วน Linux Server เด่นด้าน CLI (SSH), Open Source, ประหยัด RAM/CPU และเสถียรภาพสูงในงานเว็บ ฐานข้อมูล คอนเทนเนอร์ และคลาวด์',
          table: {
            headers: ['มิติการเปรียบเทียบ', 'Windows Server (2022 / 2025)', 'Linux Server (Ubuntu Server / RHEL)'],
            rows: [
              ['1. ส่วนติดต่อผู้ใช้', 'GUI (Server Manager) ควบคู่ PowerShell', 'CLI (Bash / SSH) น้ำหนักเบา รีโมตเร็ว'],
              ['2. ลิขสิทธิ์และต้นทุน', 'Commercial License + Client Access License (CAL)', 'Open Source ฟรี (เลือกซื้อ Enterprise Support ได้)'],
              ['3. ระบบจัดการตัวตน', 'Active Directory (AD DS) และ Group Policy (GPO)', 'OpenLDAP, FreeIPA หรือเชื่อม AD ผ่าน Samba/SSSD'],
              ['4. ทรัพยากรและความเสถียร', 'ใช้ RAM/Disk สูงกว่าในโหมด GUI', 'ใช้ RAM ต่ำมาก (~300–512 MB) High Uptime'],
              ['5. ความปลอดภัย/อัปเดต', 'อัปเดต Patch Tuesday และใช้ Defender/EDR', 'แยกสิทธิ์ root ชัดเจน อัปเดตเร็วผ่าน apt/dnf'],
              ['6. งานที่เหมาะสม', 'ระบบโดเมนองค์กร, File/Print Server, .NET/IIS', 'Web/API (Nginx/Apache), DNS/DHCP, Docker, Cloud']
            ]
          }
        },
        {
          heading: '3. Virtualization, Hypervisor และโหมดการ์ดแลนเสมือน (VM Network Modes)',
          diagram: 'vm-network-modes',
          body: 'Virtualization ใช้ซอฟต์แวร์ Hypervisor แบ่งปันทรัพยากรเครื่องจริงให้รันหลาย VM แยกอิสระ (Isolation) และทำ Snapshot ได้ แบ่งเป็น Type 1 (Bare-Metal: VMware ESXi, Proxmox VE, Hyper-V ติดตั้งตรงบนฮาร์ดแวร์) และ Type 2 (Hosted: Oracle VirtualBox, VMware Workstation ติดตั้งบน Host OS) โดยต้องเปิดฟีเจอร์ Intel VT-x หรือ AMD-V ใน BIOS/UEFI ก่อนใช้งาน และเลือกโหมดการ์ดแลนเสมือนให้ตรงวัตถุประสงค์',
          table: {
            headers: ['โหมดเครือข่าย VM', 'พฤติกรรมและการรับ IP', 'การเชื่อมต่อ', 'ความเหมาะสมในการใช้งาน'],
            rows: [
              ['Bridged Adapter', 'เสมือนเครื่องจริงต่อเข้าสวิตช์เดียวกับโฮสต์ รับ IP จากเราเตอร์จริง', 'สื่อสารสองทางกับ Host, LAN และ Internet', 'เซิร์ฟเวอร์ที่ต้องการให้บริการเครื่องลูกข่ายจริงในแล็บ'],
              ['NAT', 'รับ IP วงจำลอง (10.0.2.x) แชร์เน็ตออกผ่านโฮสต์', 'ออกเน็ตได้ แต่ภายนอกติดต่อเข้า VM ตรงๆ ไม่ได้', 'ทดสอบทั่วไป / อัปเดตแพ็กเกจอย่างปลอดภัย'],
              ['Host-Only', 'สร้างวงปิด (192.168.56.x) เฉพาะโฮสต์กับ VM', 'คุยกับ Host และ VM ด้วยกันได้ ตัดขาดจากเน็ต 100%', 'ทดสอบไวรัส มัลแวร์ หรือระบบความปลอดภัยวงปิด'],
              ['Internal Network', 'วงปิดเฉพาะระหว่าง VM ภายใน Hypervisor เท่านั้น', 'คุยได้เฉพาะ VM↔VM ตัดขาดจาก Host/LAN/Internet', 'ฝึกจำลอง DHCP Server / Router ไม่ให้กวนเครือข่ายจริง']
            ]
          },
          callout: 'กรณีศึกษาแก้ปัญหาจากใบงานที่ 11: หาก VirtualBox แจ้งเตือน "VT-x/AMD-V hardware acceleration is not available on your system" สาเหตุเกิดจาก BIOS/UEFI ยังไม่ได้เปิด Virtualization Technology วิธีแก้คือรีสตาร์ตเครื่อง กด Del หรือ F2 เข้า BIOS → เมนู Advanced CPU Configuration → เปลี่ยน Intel VT-x / AMD SVM เป็น Enabled → กด F10 Save & Exit'
        }
      ]
    },
    worksheet: {
      title: 'ใบงานที่ 11: ระบบปฏิบัติการเครือข่าย (NOS) และการติดตั้งบน Virtual Machine',
      totalScore: 10,
      items: [
        {
          id: 'w11-q1',
          type: 'classify',
          points: 2,
          prompt: 'ภารกิจตั้งค่าการ์ดแลนเสมือน (VM Network Modes): จำแนกสถานการณ์ห้องปฏิบัติการต่อไปนี้ว่าควรเลือกโหมดเครือข่าย VM แบบใด',
          categories: ['Bridged Adapter', 'NAT', 'Host-Only', 'Internal Network'],
          cases: [
            { text: 'ติดตั้ง Web Server ใน VM แล้วให้เครื่องคอมพิวเตอร์จริงเครื่องอื่นในห้องแล็บเปิดเว็บเข้ามาทดสอบได้โดยตรง', category: 'Bridged Adapter' },
            { text: 'ต้องการให้ VM ออกอินเทอร์เน็ตเพื่อดาวน์โหลดอัปเดตแพ็กเกจ (apt update) โดยไม่ให้ภายนอกเชื่อมเข้ามาหา VM ตรงๆ', category: 'NAT' },
            { text: 'ทดสอบพฤติกรรมมัลแวร์บน VM โดยส่งไฟล์ทดลองจากเครื่อง Host เข้า VM ได้ แต่ต้องตัดขาดจากอินเทอร์เน็ต 100%', category: 'Host-Only' },
            { text: 'จำลองวงแล็บปิดที่มี VM Server แจก DHCP กับ VM Client คุยกันเองเท่านั้น ห้ามเชื่อมต่อถึง Host หรือเครือข่ายจริงเด็ดขาด', category: 'Internal Network' }
          ],
          explanation: 'ตามตาราง VM Network Modes สัปดาห์ที่ 11: Bridged ต่อตรงเข้า LAN จริง, NAT แชร์เน็ตออกผ่านโฮสต์ขาเดียว, Host-Only คุยเฉพาะ Host↔VM ตัดขาดเน็ต และ Internal คุยเฉพาะ VM↔VM ปลอดภัยสุดสำหรับแล็บ DHCP'
        },
        {
          id: 'w11-q2',
          type: 'matching',
          points: 2,
          prompt: 'ภารกิจสถาปนิกเซิร์ฟเวอร์: จับคู่เทคโนโลยี NOS และ Hypervisor ให้ตรงกับลักษณะเด่นและตัวอย่างการใช้งานจริง',
          pairs: [
            { left: 'Hypervisor Type 1 (Bare-Metal)', right: 'ติดตั้งตรงบนฮาร์ดแวร์ไม่มี Host OS คั่น เช่น VMware ESXi, Proxmox VE' },
            { left: 'Hypervisor Type 2 (Hosted)', right: 'ติดตั้งเป็นโปรแกรมบน Windows/macOS เหมาะกับห้องเรียน เช่น VirtualBox' },
            { left: 'Windows Server (2022/2025)', right: 'เด่นด้าน Active Directory (AD DS), GPO และคุมเครื่องลูกข่าย Windows ผ่าน GUI' },
            { left: 'Linux Server (Ubuntu / RHEL)', right: 'Open Source บริหารผ่าน CLI/SSH กิน RAM ต่ำ เด่นงาน Web, Docker และ Cloud' }
          ],
          explanation: 'Type 1 (ESXi/Proxmox) เหมาะกับ Data Center, Type 2 (VirtualBox/VMware Workstation) เหมาะกับพีซีห้องเรียน, Windows Server เด่น AD DS/GPO และ Linux Server เด่น Open Source เบาและเสถียรสำหรับ Web/Cloud'
        },
        {
          id: 'w11-q3',
          type: 'ordering',
          points: 2,
          prompt: 'ภารกิจติดตั้ง NOS จากไฟล์ ISO: เรียงลำดับขั้นตอนการเตรียมและติดตั้งระบบปฏิบัติการเครือข่ายบน Virtual Machine จากเริ่มจนพร้อมใช้งาน',
          correctOrder: [
            'เปิด Intel VT-x / AMD-V ใน BIOS และสร้างเครื่อง VM กำหนด vCPU, vRAM, Virtual Disk',
            'เลือกไฟล์ ISO ติดตั้ง ตั้งค่าภาษา English และคีย์บอร์ด US',
            'เลือก Edition ที่ต้องการ (เช่น Windows Server Desktop Experience หรือ Ubuntu Server)',
            'เลือก Custom Install (Clean Install) และแบ่งพาร์ติชันบน Drive 0 Unallocated',
            'ตั้งรหัสผ่าน Administrator / Root ที่ซับซ้อนและจดบันทึกเพื่อเข้าสู่ระบบ'
          ],
          explanation: 'ตามเช็กลิสต์ปฏิบัติการใบงานที่ 11: ต้องเปิด VT-x/AMD-V และสร้าง VM → บูต ISO ตั้งภาษา/คีย์บอร์ด → เลือก Edition → Custom Clean Install แบ่งดิสก์ → ตั้งรหัสผ่าน Admin ที่ปลอดภัย'
        },
        {
          id: 'w11-q4',
          type: 'input',
          points: 2,
          prompt: 'ภารกิจแก้ Error ห้องแล็บ: เมื่อเปิด VirtualBox แล้วพบข้อผิดพลาด "VT-x/AMD-V hardware acceleration is not available" ต้องรีสตาร์ตเครื่องจริงแล้วกด Del/F2 เข้าสู่ระบบตั้งค่าใดเพื่อเปิดฟีเจอร์ Virtualization Technology? (ตอบชื่อย่อระบบเฟิร์มแวร์ภาษาอังกฤษ)',
          placeholder: 'พิมพ์ชื่อย่อเฟิร์มแวร์ 4 ตัวอักษร',
          answer: 'BIOS',
          acceptedAnswers: ['bios', 'uefi', 'bios/uefi', 'bios setup', 'uefi/bios'],
          explanation: 'ตามเฉลยใบงานที่ 11 กิจกรรมที่ 4: ต้องรีสตาร์ตเครื่องจริงแล้วกด Del หรือ F2 เพื่อเข้าหน้า BIOS/UEFI Setup ไปเปิดใช้งาน Intel Virtualization Technology (VT-x) หรือ AMD SVM ให้เป็น Enabled แล้วกด F10'
        },
        {
          id: 'w11-q5',
          type: 'analysis',
          points: 2,
          prompt: 'ภารกิจวิเคราะห์ความปลอดภัยห้องแล็บ: นักศึกษากำลังฝึกตั้งค่า DHCP Server บน VM เพื่อแจก IP จำลองให้เครื่องลูกข่าย แต่เผลอตั้งการ์ดแลนเสมือนของ VM เป็นโหมด Bridged Adapter จงวิเคราะห์ผลกระทบที่จะเกิดขึ้นกับเครือข่ายวิทยาลัย และระบุโหมดที่ปลอดภัยกว่าพร้อมเหตุผล',
          placeholder: 'วิเคราะห์ผลกระทบเมื่อ DHCP จำลองหลุดเข้า LAN จริง และระบุโหมด VM ที่ควรใช้แทน...',
          minLength: 20,
          requiredConcepts: 2,
          rubricConcepts: [
            {
              label: 'ผลกระทบ: VM จะปล่อยแจก IP ชนกับเราเตอร์/DHCP จริงของวิทยาลัย (Rogue DHCP) ทำให้เครื่องจริงออกเน็ตไม่ได้',
              keywords: ['ชน', 'แจก ip', 'rogue', 'กวน', 'ล่ม', 'เครือข่ายจริง', 'วิทยาลัย', 'เราเตอร์จริง', 'ออกเน็ตไม่ได้', 'ip ผิด']
            },
            {
              label: 'ทางแก้: เปลี่ยนไปใช้โหมด Internal Network (หรือ Host-Only) เพื่อแยกวงแล็บปิด',
              keywords: ['internal', 'host-only', 'host only', 'วงปิด', 'แยกวง']
            },
            {
              label: 'เหตุผล: โหมด Internal/Host-Only ตัดขาดจาก LAN จริง ทำให้แพ็กเก็ต DHCP ไม่หลุดออกไปรบกวนผู้อื่น',
              keywords: ['ตัดขาด', 'ไม่หลุด', 'เฉพาะ vm', 'ไม่รบกวน', 'ปลอดภัย', 'isolation']
            }
          ],
          sampleAnswer: 'หากตั้ง VM ที่รัน DHCP Server เป็นโหมด Bridged จะทำให้เกิด Rogue DHCP แจก IP ปลอมชนกับเราเตอร์จริงของวิทยาลัย ส่งผลให้เครื่องคอมพิวเตอร์จริงในห้องแล็บได้ IP ผิดและออกอินเทอร์เน็ตไม่ได้ วิธีที่ปลอดภัยคือเปลี่ยนเป็นโหมด Internal Network (หรือ Host-Only) ซึ่งเป็นวงปิดตัดขาดจากเครือข่ายจริง เพื่อให้แพ็กเก็ต DHCP วิ่งเฉพาะระหว่าง VM ในแล็บเท่านั้น',
          explanation: 'ตามข้อควรระวังสำคัญในสไลด์ที่ 6 สัปดาห์ที่ 11: การฝึกตั้ง DHCP Server ใน VM ห้ามใช้ Bridged เด็ดขาดเพราะจะปล่อย IP ชนเราเตอร์จริงในวิทยาลัย ต้องใช้ Internal Network หรือ Host-Only เสมอ'
        }
      ]
    }
  };

  /* ========================================================================
     UNIT w12 — สัปดาห์ที่ 12: การจัดการผู้ใช้ สิทธิ์ไฟล์ และการแชร์ทรัพยากร
     ======================================================================== */
  global.NetLab.DEMO_UNITS.w12 = {
    id: 'w12',
    weekLabel: 'สัปดาห์ที่ 12',
    title: 'การจัดการผู้ใช้ สิทธิ์ไฟล์ (NTFS & Linux chmod) และการแชร์ทรัพยากร',
    objectives: [
      'จำแนกประเภทบัญชีผู้ใช้ นโยบายรหัสผ่าน/Lockout/MFA และออกแบบการจัดกลุ่มสิทธิ์ตามหลัก AGDLP (RBAC) ได้',
      'คำนวณและกำหนดสิทธิ์ไฟล์ทั้งบน Windows NTFS (Cumulative Allow, Explicit Deny Wins) และ Linux chmod (เลขฐานแปด 0–7 และสัญลักษณ์ rwx) ได้ถูกต้อง',
      'คำนวณสิทธิ์รวม Effective Permissions ระหว่าง Share Permissions กับ NTFS Permissions ตามกฎ Most Restrictive และแก้ปัญหาการแชร์โฟลเดอร์/แมปไดรฟ์ได้'
    ],
    slides: [
      {
        num: 1,
        tag: '4.2 • สถานการณ์หน้างาน',
        title: 'คุมสิทธิ์อย่างไรไม่ให้นักเรียนแก้คะแนนสอบในโฟลเดอร์กลาง?',
        lead: 'โฟลเดอร์กลางเก็บทั้งใบงานและคะแนนสอบ — การปกป้องข้อมูลต้องอาศัยการยืนยันตัวตน (Auth) และหลักสิทธิ์น้อยที่สุด (Least Privilege)',
        keyStats: [
          { value: 'AuthN', label: 'Authentication', note: 'ยืนยันตัวตน "คุณคือใคร?"' },
          { value: 'AuthZ', label: 'Authorization', note: 'ตรวจสิทธิ์ "ทำอะไรได้บ้าง?"' },
          { value: 'Least Privilege', label: 'หลักสิทธิ์น้อยสุด', note: 'ให้เท่าที่จำเป็นต่องาน' }
        ],
        compare: {
          left: {
            title: 'Authentication (ยืนยันตัวตน)',
            badge: 'ขั้นที่ 1 • คุณคือใคร?',
            items: [
              'ใช้ Username/Password ส่วนตัวเพื่อเก็บ Audit Log ตรวจสอบย้อนหลังได้',
              'เสริม MFA (Multi-Factor Authentication): สิ่งที่รู้ + สิ่งที่มี (OTP) / ลายนิ้วมือ',
              'ป้องกันการแอบอ้างเข้าสู่ระบบแม้รหัสผ่านจะหลุดรั่ว'
            ]
          },
          right: {
            title: 'Authorization & Least Privilege',
            badge: 'ขั้นที่ 2 • ทำอะไรได้บ้าง?',
            items: [
              'ตรวจสอบสิทธิ์หลังล็อกอินผ่านว่าอ่าน แก้ไข หรือลบไฟล์ได้หรือไม่',
              'กลุ่ม Students ได้เพียง Read (เปิดดูใบงานได้ แต่แก้/ลบคะแนนไม่ได้)',
              'กลุ่ม Teachers ได้สิทธิ์ Modify สำหรับอัปโหลดและตรวจคะแนน'
            ]
          }
        },
        takeaway: 'Authentication = ยืนยันตัวตน | Authorization = กำหนดสิทธิ์ | Least Privilege = ให้สิทธิ์น้อยสุดเท่าที่จำเป็น'
      },
      {
        num: 2,
        tag: '4.2.1 • บัญชีผู้ใช้และนโยบายรหัสผ่าน',
        title: '3 ระดับบัญชีผู้ใช้ และนโยบายป้องกัน Brute-Force Attack',
        lead: 'แยกบัญชีผู้ดูแลออกจากผู้ใช้ทั่วไป และบังคับใช้นโยบายความปลอดภัยมาตรฐานองค์กร',
        visualCards: [
          { icon: 'shield', badge: 'สิทธิ์สูงสุด', title: 'Administrator / root', desc: 'ใช้เฉพาะงานตั้งค่าและดูแลระบบ ห้ามใช้ท่องเว็บหรือเปิดอีเมลทั่วไปเพื่อลดความเสี่ยงมัลแวร์' },
          { icon: 'users', badge: 'ใช้งานประจำวัน', title: 'Standard User', desc: 'บัญชีพนักงานและนักศึกษา ทำงานประจำวันภายใต้สิทธิ์กลุ่มแผนกที่ได้รับมอบหมาย' },
          { icon: 'lock', badge: 'ต้องปิด (Disabled)', title: 'Guest Account', desc: 'บัญชีชั่วคราวที่ไม่มีรหัสผ่าน มีความเสี่ยงสูง มาตรฐานความปลอดภัยต้องปิดใช้งานทันที' }
        ],
        keyStats: [
          { value: '8–12+ ตัว', label: 'Password Policy', note: 'ใหญ่-เล็ก-เลข-สัญลักษณ์ ไม่ซ้ำเดิม' },
          { value: '5 ครั้ง / 15 นาที', label: 'Account Lockout', note: 'เดาผิด 5 ครั้งล็อกอัตโนมัติกัน Brute-Force' },
          { value: 'MFA 2+ ปัจจัย', label: 'ยืนยันหลายชั้น', note: 'รหัสผ่าน + OTP / Biometric' }
        ],
        takeaway: 'ใช้ Standard User ทำงานประจำวัน ปิดบัญชี Guest และตั้ง Password Policy + Account Lockout + MFA เสมอ'
      },
      {
        num: 3,
        tag: '4.2.1 • หลักการ AGDLP (RBAC)',
        title: 'อย่าผูกสิทธิ์รายบุคคล 200 คน! ใช้หลัก AGDLP ย้ายกลุ่มเดียวจบ',
        lead: 'Role-Based Access Control (RBAC) ด้วยขั้นตอน AGDLP ช่วยลดความผิดพลาดและไม่ทิ้งสิทธิ์ค้างเมื่อพนักงานย้ายแผนก',
        steps: [
          { label: 'A', title: 'Accounts (บัญชีผู้ใช้)', desc: 'สร้างบัญชีรายบุคคล เช่น u_account01, u_sales01' },
          { label: 'G', title: 'Global Groups (กลุ่มแผนก)', desc: 'จัดคนเข้ากลุ่มตามหน้าที่ เช่น GRP_Accounting, GRP_Sales' },
          { label: 'DL', title: 'Domain Local Groups (กลุ่มสิทธิ์)', desc: 'สร้างกลุ่มแทนสิทธิ์ทรัพยากร เช่น DL_AccountData_Modify' },
          { label: 'P', title: 'Permissions (ผูกสิทธิ์จริง)', desc: 'กำหนดสิทธิ์ Read / Modify บนโฟลเดอร์หรือเครื่องพิมพ์เข้ากับกลุ่ม DL' }
        ],
        compare: {
          left: {
            title: 'ผูกสิทธิ์รายบุคคล (ไม่แนะนำ)',
            badge: 'เสี่ยงสิทธิ์ตกค้าง',
            items: [
              'ต้องไล่แก้ ACL ทีละโฟลเดอร์เมื่อมีผู้ใช้ 200+ คน',
              'พนักงานย้ายแผนกมักลืมถอดสิทธิ์เก่า เสี่ยงข้อมูลรั่วไหล'
            ]
          },
          right: {
            title: 'หลักการ AGDLP (RBAC)',
            badge: 'มาตรฐานองค์กร',
            items: [
              'ย้ายแผนกเพียงถอดออกจาก Global Group เก่าแล้วใส่ Group ใหม่',
              'สิทธิ์เก่าถูกตัด 100% และรับสิทธิ์แผนกใหม่ทุกโฟลเดอร์ทันที'
            ]
          }
        },
        takeaway: 'จำสายโซ่ AGDLP: Accounts → Global Groups → Domain Local Groups → Permissions (ห้ามผูกสิทธิ์ตรงรายคน!)'
      },
      {
        num: 4,
        tag: '4.2.2 • สิทธิ์ Windows NTFS และกฎเหล็ก 3 ข้อ',
        title: 'ระดับสิทธิ์ NTFS และกฎเหล็ก: Cumulative Allow vs Explicit Deny Wins',
        diagram: 'linux-chmod-ntfs',
        lead: 'ระบบไฟล์ NTFS ควบคุมสิทธิ์ได้ละเอียดทั้งการเข้าจากหน้าเครื่องและผ่านเครือข่าย โดยมีลำดับขั้นชัดเจน',
        steps: [
          { label: 'ระดับ 1', title: 'Read', desc: 'เปิดอ่านและดูรายการไฟล์ได้อย่างเดียว' },
          { label: 'ระดับ 2', title: 'Read & Execute', desc: 'อ่านและสั่งรันโปรแกรม/สคริปต์ได้' },
          { label: 'ระดับ 3', title: 'Write', desc: 'สร้างไฟล์ใหม่หรือเขียนเพิ่มข้อมูลได้' },
          { label: 'ระดับ 4', title: 'Modify', desc: 'อ่าน + เขียน + แก้ไขชื่อ + ลบไฟล์ได้' },
          { label: 'ระดับ 5', title: 'Full Control', desc: 'ทำได้ทุกอย่างรวมแก้สิทธิ์ (ACL) และยึดเจ้าของ' }
        ],
        visualCards: [
          { icon: 'layers', badge: 'กฎข้อ 1', title: 'Permission Inheritance', desc: 'โฟลเดอร์ย่อยและไฟล์ใหม่รับสิทธิ์สืบทอดจากโฟลเดอร์แม่อัตโนมัติ (Explicit ชนะ Inherited)' },
          { icon: 'check-circle', badge: 'กฎข้อ 2', title: 'Cumulative Allow', desc: 'หากอยู่หลายกลุ่ม สิทธิ์ Allow จะรวมกัน (เช่น Staff_All: Read + Project_Team: Modify → สุทธิ Modify)' },
          { icon: 'alert', badge: 'กฎข้อ 3', title: 'Explicit Deny Always Wins', desc: 'คำสั่ง Deny เพียงจุดเดียว ชนะสิทธิ์ Allow จากทุกกลุ่มรวมกันทันที!' }
        ],
        takeaway: 'กฎเหล็ก NTFS: Allow รวมกันให้มากที่สุด แต่หากมี Explicit Deny แม้เพียงกลุ่มเดียว สิทธิ์นั้นจะถูกปฏิเสธทันที!'
      },
      {
        num: 5,
        tag: '4.2.2 • สิทธิ์ไฟล์บน Linux (chmod)',
        title: 'รหัสสิทธิ์ฐานแปด Linux chmod: r = 4, w = 2, x = 1',
        layout: 'split',
        lead: 'Linux แบ่งสิทธิ์ไฟล์ออกเป็น 3 กลุ่ม (Owner, Group, Others) แทนด้วยตัวเลข 3 หลักฐานแปดหรือสัญลักษณ์ 9 ช่อง',
        keyStats: [
          { value: 'r = 4', label: 'Read (อ่าน)', note: 'เปิดดูเนื้อหาไฟล์' },
          { value: 'w = 2', label: 'Write (เขียน)', note: 'แก้ไข / บันทึกไฟล์' },
          { value: 'x = 1', label: 'Execute (รัน)', note: 'รันสคริปต์ / เข้าโฟลเดอร์' },
          { value: 'u • g • o', label: '3 กลุ่มผู้ถือสิทธิ์', note: 'Owner | Group | Others' }
        ],
        visualCards: [
          { icon: 'terminal', badge: '755', title: '-rwxr-xr-x (สคริปต์/โปรแกรม)', desc: 'Owner ทำได้ครบ (7), Group และ Others อ่าน+สั่งรันได้ (5) แต่แก้ไขไม่ได้' },
          { icon: 'book', badge: '644', title: '-rw-r--r-- (หน้าเว็บ/เอกสาร)', desc: 'Owner อ่าน+เขียนได้ (6), Group และ Others อ่านได้อย่างเดียว (4)' },
          { icon: 'lock', badge: '640', title: '-rw-r----- (ไฟล์ความลับ)', desc: 'Owner อ่าน+เขียน (6), Group อ่านได้ (4), Others ไม่มีสิทธิ์เลย (0)' }
        ],
        cliExample: {
          title: 'Linux Terminal — คำสั่ง chmod และผล ls -l',
          lines: [
            { kind: 'cmd', text: '$ chmod 755 script.sh' },
            { kind: 'cmd', text: '$ chmod 644 index.html' },
            { kind: 'cmd', text: '$ chmod 640 secret.txt' },
            { kind: 'cmd', text: '$ ls -l' },
            { kind: 'ok', text: '-rwxr-xr-x 1 admin staff  1240 script.sh' },
            { kind: 'ok', text: '-rw-r--r-- 1 admin staff  2048 index.html' },
            { kind: 'warn', text: '-rw-r----- 1 admin staff   512 secret.txt' }
          ]
        },
        table: {
          headers: ['เลขฐานแปด', 'สัญลักษณ์ 3 บิต', 'ผลบวก (r=4, w=2, x=1)', 'ความหมายของสิทธิ์'],
          rows: [
            ['0', '---', '0 + 0 + 0', 'ไม่มีสิทธิ์ใดๆ เลย'],
            ['4', 'r--', '4 + 0 + 0', 'อ่านได้อย่างเดียว (Read Only)'],
            ['5', 'r-x', '4 + 0 + 1', 'อ่านและสั่งรันโปรแกรม/เข้าโฟลเดอร์ได้'],
            ['6', 'rw-', '4 + 2 + 0', 'อ่านและแก้ไขบันทึกไฟล์ได้ (รันไม่ได้)'],
            ['7', 'rwx', '4 + 2 + 1', 'สิทธิ์เต็ม (อ่าน + เขียน + สั่งรัน)']
          ]
        },
        takeaway: 'จำเลข 4-2-1 ไว้บวกเร็ว: 7 = rwx, 6 = rw-, 5 = r-x, 4 = r--, 0 = --- (ห้ามตั้ง 777 บนเซิร์ฟเวอร์จริงเพราะอันตรายมาก!)'
      },
      {
        num: 6,
        tag: '4.2.3 • Share vs NTFS & Effective Permissions',
        title: 'แชร์โฟลเดอร์ SMB (TCP 445): กฎ Most Restrictive ระหว่าง Share กับ NTFS',
        lead: 'เมื่อเข้าถึงโฟลเดอร์แชร์ผ่านเครือข่าย (\\\\Server01\\Share) ระบบจะคำนวณสิทธิ์รวมจากทั้ง Share และ NTFS แล้วยึดฝั่งที่เข้มงวดกว่าเสมอ',
        compare: {
          left: {
            title: 'Share Permissions (SMB TCP 445)',
            badge: 'เฉพาะผ่านเครือข่าย',
            items: [
              'มี 3 ระดับ: Read, Change, Full Control (ใช้เฉพาะเมื่อเข้าผ่าน UNC/LAN)',
              'แนวปฏิบัติมาตรฐาน: ตั้ง Everyone / Authenticated Users เป็น Change หรือ Full Control',
              'แล้วค่อยไปคุมสิทธิ์ละเอียดรายกลุ่มที่ชั้น NTFS แทน'
            ]
          },
          right: {
            title: 'NTFS Permissions (แท็บ Security)',
            badge: 'ทั้ง Local + เครือข่าย',
            items: [
              'มี 5 ระดับละเอียด: Read, Read & Execute, Write, Modify, Full Control',
              'มีผลทั้งการเปิดไฟล์ตรงหน้าเครื่องและการเข้าผ่านโฟลเดอร์แชร์',
              'กฎ Most Restrictive: เทียบผลรวม Share กับ NTFS แล้วยึดฝั่งที่เข้มงวดกว่า'
            ]
          }
        },
        cliExample: {
          title: 'Command Prompt — แมปไดรฟ์เครือข่าย SMB (TCP 445)',
          lines: [
            { kind: 'cmd', text: 'C:\\> net use Z: \\\\192.168.10.100\\Shared_Data /p:yes' },
            { kind: 'ok', text: 'The command completed successfully.' },
            { kind: 'normal', text: '# Effective Permission = ฝั่งที่เข้มงวดกว่า (Most Restrictive) ระหว่าง Share vs NTFS' }
          ]
        },
        table: {
          headers: ['โฟลเดอร์เป้าหมาย', 'Share Permissions', 'NTFS Permissions', 'Effective Permission สุทธิ'],
          rows: [
            ['Data_Public', 'Everyone: Read', 'Users: Modify', 'Read Only (Share เข้มงวดกว่า)'],
            ['Data_Account', 'GRP_Accounting: Full Control', 'GRP_Accounting: Read Only', 'Read Only (NTFS เข้มงวดกว่า)'],
            ['Data_Sales', 'GRP_Sales: Change', 'GRP_Sales: Modify', 'Modify (สอดคล้องกันทั้ง 2 ชั้น)'],
            ['Data_Confidential', 'Everyone: Full Control', 'GRP_Managers: Read, GRP_Sales: Deny', 'GRP_Sales ถูกปฏิเสธเด็ดขาด (Deny Wins)']
          ]
        },
        takeaway: 'สลับไปที่แท็บ "กิจกรรมโต้ตอบ" เพื่อฝึกกดสวิตช์ Linux chmod 9 ช่อง และคำนวณ Windows Share vs NTFS Effective Permission แบบสดๆ'
      }
    ],
    study: {
      summary: 'บทเรียนสัปดาห์ที่ 12 ครอบคลุมการจัดการบัญชีผู้ใช้ กลุ่มผู้ใช้ และนโยบายความปลอดภัย (Password Policy, Lockout, MFA) หลักการจัดสิทธิ์ AGDLP ระบบสิทธิ์ไฟล์ Windows NTFS และ Linux chmod รวมถึงการคำนวณสิทธิ์สุทธิ (Effective Permissions) ของการแชร์ไฟล์ผ่านเครือข่าย SMB และการแมปไดรฟ์',
      sections: [
        {
          heading: '1. บัญชีผู้ใช้ นโยบายความปลอดภัย และหลักการ AGDLP',
          body: 'บัญชีผู้ใช้บนเซิร์ฟเวอร์แบ่งเป็น 3 ระดับคือ Administrator/root (สิทธิ์สูงสุด ใช้เฉพาะงานดูแลระบบ), Standard User (ผู้ใช้ทั่วไป) และ Guest (ควรปิดใช้งาน) ผู้ดูแลระบบต้องบังคับใช้ Password Policy (ยาว 8–12 ตัวอักษรขึ้นไป ผสมอักขระครบ 4 ชนิด), Account Lockout Policy (เดาผิด 5 ครั้งล็อก 15 นาที ป้องกัน Brute-Force) และ MFA (ยืนยันตัวตนอย่างน้อย 2 ปัจจัย) พร้อมจัดการสิทธิ์องค์กรผ่านกลุ่มด้วยหลัก AGDLP (Accounts → Global Groups → Domain Local Groups → Permissions) เพื่อไม่ให้ต้องผูกสิทธิ์รายบุคคลซึ่งดูแลยากและเสี่ยงสิทธิ์ตกค้างเมื่อย้ายแผนก'
        },
        {
          heading: '2. สิทธิ์ไฟล์บน Windows NTFS และ Linux chmod',
          diagram: 'linux-chmod-ntfs',
          body: 'บนระบบไฟล์ Windows NTFS มีระดับสิทธิ์ตั้งแต่ Read, Write, Read & Execute, Modify จนถึง Full Control โดยยึดหลัก Least Privilege และกฎเหล็ก 3 ประการคือ (1) Permission Inheritance (สืบทอดจากโฟลเดอร์แม่) (2) Cumulative Allow (รวมสิทธิ์ Allow จากทุกกลุ่มที่เป็นสมาชิก) และ (3) Explicit Deny Always Wins (คำสั่งปฏิเสธชนะสิทธิ์อนุญาตทั้งหมดทันที) ส่วนบน Linux Server ใช้โครงสร้าง 3 กลุ่มคือ Owner (u), Group (g) และ Others (o) ด้วยค่าน้ำหนักฐานแปด Read (r=4), Write (w=2) และ Execute (x=1) ผ่านคำสั่ง chmod เช่น chmod 755 script.sh (-rwxr-xr-x) หรือ chmod 640 secret.txt (-rw-r-----)',
          table: {
            headers: ['ระดับการเข้าถึง', 'Windows NTFS', 'Linux chmod (ฐานแปด / สัญลักษณ์)', 'ขอบเขตการกระทำ'],
            rows: [
              ['ไม่มีสิทธิ์', 'Deny / ไม่มีใน ACL', '0 (---)', 'ไม่สามารถอ่าน เขียน หรือรันไฟล์ได้'],
              ['อ่านอย่างเดียว', 'Read / Read & Execute', '4 (r--) / 5 (r-x)', 'เปิดอ่าน คัดลอก หรือรันสคริปต์ได้ (แก้ไข/ลบไม่ได้)'],
              ['เขียน/บันทึก', 'Write', '2 (-w-) / 6 (rw-)', 'สร้างไฟล์หรือบันทึกการเปลี่ยนแปลงได้'],
              ['แก้ไขและลบ', 'Modify', '7 (rwx)', 'อ่าน เขียน แก้ไขชื่อ และลบไฟล์ได้'],
              ['ควบคุมสมบูรณ์', 'Full Control', 'Owner/root + chmod/chown', 'ทำได้ทุกอย่างรวมถึงเปลี่ยนสิทธิ์และเปลี่ยนเจ้าของ']
            ]
          }
        },
        {
          heading: '3. Share Permissions vs NTFS Permissions และกฎ Most Restrictive',
          body: 'การแชร์โฟลเดอร์บนเครือข่าย Windows ผ่านโพรโทคอล SMB (TCP Port 445) มีชั้นควบคุมสิทธิ์ 2 ชั้น ได้แก่ Share Permissions (Read, Change, Full Control — มีผลเฉพาะเมื่อเข้าผ่านเครือข่าย) และ NTFS Permissions (มีผลทั้งเข้าตรงหน้าเครื่องและผ่านเครือข่าย) เมื่อผู้ใช้เข้าถึงผ่าน UNC Path เช่น \\\\192.168.10.100\\Shared_Data หรือแมปไดรฟ์ด้วยคำสั่ง net use Z: \\\\192.168.10.100\\Shared_Data /p:yes ระบบจะเปรียบเทียบผลรวมจาก Share กับผลรวมจาก NTFS แล้วบังคับใช้ฝั่งที่เข้มงวดที่สุด (Most Restrictive) เป็น Effective Permission สุดท้าย',
          callout: 'กรณีศึกษาแก้ปัญหาจากใบงานที่ 12: พนักงาน HR เปิด \\\\Server01\\HR_Doc ไม่ได้ทั้งที่ตั้ง Share ให้ Everyone: Full Control แล้ว สาเหตุเกิดจากฝั่ง NTFS ยังไม่ได้เพิ่มกลุ่ม GRP_HR (มีแต่ Administrators) ทำให้ผลรวมสิทธิ์สุทธิเป็น Access Denied วิธีแก้คือไปที่แท็บ Security ของโฟลเดอร์ HR_Doc แล้วเพิ่มกลุ่ม GRP_HR ให้สิทธิ์ Modify'
        }
      ]
    },
    worksheet: {
      title: 'ใบงานที่ 12: การจัดการบัญชีผู้ใช้ สิทธิ์ไฟล์ (chmod / NTFS) และการแชร์ทรัพยากร',
      totalScore: 10,
      items: [
        {
          id: 'w12-q1',
          type: 'matching',
          points: 2,
          prompt: 'ภารกิจตั้งสิทธิ์ Linux chmod: จับคู่รหัสสิทธิ์ฐานแปด 3 หลัก (r=4, w=2, x=1) ให้ตรงกับสัญลักษณ์และประเภทไฟล์ที่เหมาะสม',
          pairs: [
            { left: 'chmod 755 (-rwxr-xr-x)', right: 'สคริปต์/โปรแกรม: เจ้าของทำได้ครบ กลุ่มและผู้อื่นอ่านและสั่งรันได้' },
            { left: 'chmod 644 (-rw-r--r--)', right: 'หน้าเว็บ/เอกสารทั่วไป: เจ้าของอ่าน-เขียนได้ กลุ่มและผู้อื่นอ่านได้อย่างเดียว' },
            { left: 'chmod 640 (-rw-r-----)', right: 'ไฟล์ความลับแผนก: เจ้าของอ่าน-เขียน กลุ่มอ่านได้ คนนอกไม่มีสิทธิ์เลย' },
            { left: 'chmod 700 (-rwx------)', right: 'สคริปต์ส่วนตัว Admin: เจ้าของทำได้ครบเพียงคนเดียว กลุ่มและคนนอกเข้าไม่ได้' }
          ],
          explanation: 'คิดจากค่าน้ำหนัก r=4, w=2, x=1: 755 = rwx/r-x/r-x (สคริปต์), 644 = rw-/r--/r-- (เอกสาร/เว็บ), 640 = rw-/r--/--- (ความลับแผนก) และ 700 = rwx/---/--- (ส่วนตัว Admin เท่านั้น)'
        },
        {
          id: 'w12-q2',
          type: 'ordering',
          points: 2,
          prompt: 'ภารกิจออกแบบสิทธิ์องค์กร 200 คน: เรียงลำดับสายโซ่การกำหนดสิทธิ์ตามหลักการ AGDLP (RBAC) จากบัญชีผู้ใช้ไปจนถึงการผูกสิทธิ์บนโฟลเดอร์',
          correctOrder: [
            'A — Accounts: สร้างบัญชีผู้ใช้รายบุคคล (เช่น u_account01, u_sales01)',
            'G — Global Groups: จัดบัญชีผู้ใช้เข้ากลุ่มตามแผนกหรือหน้าที่ (เช่น GRP_Accounting)',
            'DL — Domain Local Groups: นำ Global Group เข้ากลุ่มแทนสิทธิ์ทรัพยากร (เช่น DL_AccountData_Modify)',
            'P — Permissions: ผูกสิทธิ์ Read หรือ Modify บนโฟลเดอร์จริงเข้ากับกลุ่ม Domain Local'
          ],
          explanation: 'ตามหลักการ AGDLP (Accounts → Global Groups → Domain Local Groups → Permissions): เมื่อพนักงานย้ายแผนกเพียงย้าย Global Group สิทธิ์ทุกโฟลเดอร์จะอัปเดตตามทันทีโดยไม่ทิ้งสิทธิ์ตกค้าง'
        },
        {
          id: 'w12-q3',
          type: 'input',
          points: 2,
          prompt: 'ภารกิจคำนวณรหัสฐานแปด Linux: ต้องการกำหนดสิทธิ์ให้ไฟล์ secret.txt โดยให้ Owner อ่านและเขียนได้ (rw-), Group อ่านได้อย่างเดียว (r--) และ Others ไม่มีสิทธิ์เลย (---) ต้องใช้เลขฐานแปด 3 หลักใดกับคำสั่ง chmod?',
          placeholder: 'เช่น 755',
          answer: '640',
          acceptedAnswers: ['640', 'chmod 640', '0640'],
          explanation: 'ตามใบเนื้อหาสัปดาห์ที่ 12: ค่าน้ำหนัก r=4, w=2, x=1 ดังนั้น Owner (rw-) = 4+2 = 6, Group (r--) = 4, Others (---) = 0 รวมเป็นรหัส 640 (chmod 640 secret.txt)'
        },
        {
          id: 'w12-q4',
          type: 'classify',
          points: 2,
          prompt: 'ภารกิจคำนวณ Effective Permission: จำแนกว่าผู้ใช้ในแต่ละกรณีจะได้รับสิทธิ์สุทธิระดับใด (ยึดกฎ Cumulative Allow, Explicit Deny Wins และ Most Restrictive)',
          categories: ['อ่านได้อย่างเดียว (Read Only)', 'แก้ไขและลบได้ (Modify)', 'ถูกปฏิเสธ (Access Denied)'],
          cases: [
            { text: 'โฟลเดอร์ Data_Public: ตั้ง Share ให้ Everyone = Read และ NTFS ให้ Users = Modify (เข้าผ่านเครือข่าย)', category: 'อ่านได้อย่างเดียว (Read Only)' },
            { text: 'โฟลเดอร์ Data_Sales: ตั้ง Share ให้ GRP_Sales = Change และ NTFS ให้ GRP_Sales = Modify (เข้าผ่านเครือข่าย)', category: 'แก้ไขและลบได้ (Modify)' },
            { text: 'โฟลเดอร์ Data_Confidential: ตั้ง Share = Full Control แต่ NTFS มีกลุ่ม GRP_Sales ถูกตั้ง Explicit Deny', category: 'ถูกปฏิเสธ (Access Denied)' },
            { text: 'นายสมชายอยู่กลุ่ม Staff_All (Allow Read), Project_Team (Allow Modify) และ Intern_Temp (Explicit Deny Write) บนโฟลเดอร์เดียวกัน', category: 'อ่านได้อย่างเดียว (Read Only)' }
          ],
          explanation: 'Data_Public ได้ Read Only (Share เข้มงวดกว่าตามกฎ Most Restrictive), Data_Sales ได้ Modify (สอดคล้องทั้ง 2 ชั้น), Data_Confidential ถูก Access Denied (Explicit Deny Wins) และเคสนายสมชายถูก Deny Write ชนะ Allow Modify จึงเหลือเพียง Read Only'
        },
        {
          id: 'w12-q5',
          type: 'analysis',
          points: 2,
          prompt: 'ภารกิจแก้ปัญหา Helpdesk แชร์โฟลเดอร์: พนักงานแผนก HR แจ้งว่าเปิดโฟลเดอร์ \\\\Server01\\HR_Doc ผ่านเครือข่ายไม่ได้ (ขึ้น Access Denied) ทั้งที่ผู้ดูแลตั้ง Share Permissions ให้ Everyone = Full Control แล้ว แต่ตรวจแท็บ Security (NTFS) พบว่ามีสิทธิ์เฉพาะ Administrators เท่านั้น จงวิเคราะห์สาเหตุตามกฎ Share vs NTFS และเสนอวิธีแก้ไขที่ถูกต้องตามหลัก Least Privilege',
          placeholder: 'อธิบายกฎ Most Restrictive ระหว่าง Share กับ NTFS และวิธีเพิ่มสิทธิ์ให้กลุ่ม GRP_HR อย่างปลอดภัย...',
          minLength: 20,
          requiredConcepts: 2,
          rubricConcepts: [
            {
              label: 'ระบุกฎ Most Restrictive: ระบบเทียบ Share กับ NTFS แล้วยึดฝั่งที่เข้มงวดกว่า (NTFS ไม่มีชื่อกลุ่ม HR จึงถูกปฏิเสธ)',
              keywords: ['most restrictive', 'เข้มงวดกว่า', 'เข้มงวดที่สุด', 'ntfs', 'แท็บ security', 'ไม่มีสิทธิ์', 'access denied']
            },
            {
              label: 'วิธีแก้ที่ถูกต้อง: เพิ่มกลุ่ม GRP_HR ในแท็บ Security (NTFS) ให้สิทธิ์ระดับ Modify',
              keywords: ['grp_hr', 'กลุ่ม hr', 'กลุ่ม', 'modify', 'เพิ่มสิทธิ์', 'security', 'ntfs']
            },
            {
              label: 'ยึดหลัก Least Privilege: ให้สิทธิ์เท่าที่จำเป็นต่องาน ไม่ให้ Full Control หรือเปิดให้ทุกคน',
              keywords: ['least privilege', 'น้อยที่สุด', 'เท่าที่จำเป็น', 'ไม่ให้ทุกคน', 'full control', 'ปลอดภัย']
            }
          ],
          sampleAnswer: 'เมื่อเข้าถึงผ่านเครือข่าย ระบบจะคำนวณ Effective Permission ระหว่าง Share กับ NTFS โดยยึดฝั่งที่เข้มงวดกว่า (Most Restrictive) แม้ Share จะเปิด Everyone: Full Control แต่ฝั่ง NTFS (แท็บ Security) มีเฉพาะ Administrators ไม่มีกลุ่มพนักงาน HR สิทธิ์สุทธิจึงเป็น Access Denied วิธีแก้ตามหลัก Least Privilege คือเพิ่มกลุ่ม GRP_HR ในแท็บ Security (NTFS) และกำหนดสิทธิ์ระดับ Modify',
          explanation: 'ตามกรณีศึกษาใบงานที่ 12: แม้ Share = Full Control แต่หาก NTFS ยังไม่ได้เพิ่มกลุ่ม GRP_HR ผลสุทธิตามกฎ Most Restrictive จะเป็น Access Denied ต้องเพิ่มกลุ่ม GRP_HR ในแท็บ Security (NTFS) ด้วยสิทธิ์ Modify ตามหลัก Least Privilege'
        }
      ]
    }
  };
})(window);
