/* ==========================================================================
   NetLab 21900-1005 — Educational SVG Diagrams Library (20 Core Diagrams)
   Theme-aware (Light & Dark Mode via CSS Custom Properties), Responsive & XSS-safe
   Author & Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   สาขาวิชาเทคโนโลยีสารสนเทศ วิทยาลัยเทคโนโลยีโปลิเทคนิคลานนา เชียงใหม่
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};

  function esc(str) {
    if (typeof NetLab.escapeHtml === 'function') {
      return NetLab.escapeHtml(str);
    }
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function svgOpen(viewBox, ariaLabel) {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + esc(viewBox) + '" ' +
      'width="100%" style="max-width: 100%; height: auto; display: block;" ' +
      'role="img" aria-label="' + esc(ariaLabel) + '">'
    );
  }

  /* Reusable arrowhead markers scoped per SVG id prefix */
  function markerDefs(prefix) {
    var p = esc(prefix);
    return (
      '<defs>' +
      '  <marker id="' + p + '-arr-primary" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
      '    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--primary)"/>' +
      '  </marker>' +
      '  <marker id="' + p + '-arr-accent" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
      '    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--accent)"/>' +
      '  </marker>' +
      '  <marker id="' + p + '-arr-amber" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
      '    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--amber)"/>' +
      '  </marker>' +
      '  <marker id="' + p + '-arr-success" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
      '    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--success)"/>' +
      '  </marker>' +
      '  <marker id="' + p + '-arr-danger" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
      '    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--danger)"/>' +
      '  </marker>' +
      '</defs>'
    );
  }

  /* 1. comm-duplex: ทิศทางการสื่อสาร 3 รูปแบบ (w01) */
  function renderCommDuplex() {
    var rows = [
      {
        y: 22,
        badge: '1. SIMPLEX (ทางเดียว)',
        badgeFill: 'var(--accent-soft)',
        badgeInk: 'var(--accent-ink)',
        stroke: 'var(--accent)',
        leftTitle: 'ผู้ส่ง (Sender)',
        leftSub: 'เช่น เครื่องอาจารย์ / สถานีวิทยุ',
        rightTitle: 'ผู้รับ (Receiver)',
        rightSub: 'เช่น จอโปรเจกเตอร์ / โทรทัศน์',
        lane: 'single',
        note: 'ส่งได้ทางเดียวตลอดเวลา ตอบกลับไม่ได้'
      },
      {
        y: 132,
        badge: '2. HALF-DUPLEX (กึ่งสองทาง)',
        badgeFill: 'var(--amber-soft)',
        badgeInk: 'var(--amber-ink)',
        stroke: 'var(--amber)',
        leftTitle: 'อุปกรณ์ A (Tx / Rx)',
        leftSub: 'เช่น วิทยุสื่อสาร / Hub LAN',
        rightTitle: 'อุปกรณ์ B (Tx / Rx)',
        rightSub: 'สลับกันส่งคนละเวลา (T1 → / T2 ←)',
        lane: 'half',
        note: 'ผลัดกันส่งทีละฝั่ง หากส่งพร้อมกันจะชนกัน'
      },
      {
        y: 242,
        badge: '3. FULL-DUPLEX (สองทางพร้อมกัน)',
        badgeFill: 'var(--primary-soft)',
        badgeInk: 'var(--primary-ink)',
        stroke: 'var(--primary)',
        leftTitle: 'อุปกรณ์ A (Tx + Rx)',
        leftSub: 'เช่น PC + Gigabit Switch',
        rightTitle: 'อุปกรณ์ B (Tx + Rx)',
        rightSub: '1000BASE-T ใช้สาย 4 คู่รับส่ง',
        lane: 'full',
        note: 'ส่งและรับสวนทางพร้อมกันได้ทันที ไม่ชนกัน'
      }
    ];

    var body = markerDefs('duplex');
    body += '<rect x="8" y="8" width="704" height="344" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      body += '<rect x="22" y="' + r.y + '" width="676" height="96" rx="10" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1"/>';
      body += '<rect x="34" y="' + (r.y + 10) + '" width="230" height="22" rx="6" fill="' + r.badgeFill + '"/>';
      body += '<text x="44" y="' + (r.y + 25) + '" font-size="11.5" font-weight="700" fill="' + r.badgeInk + '">' + esc(r.badge) + '</text>';
      body += '<text x="684" y="' + (r.y + 25) + '" text-anchor="end" font-size="11.5" font-weight="600" fill="var(--ink-muted)">' + esc(r.note) + '</text>';

      /* Left Node */
      body += '<rect x="34" y="' + (r.y + 40) + '" width="178" height="44" rx="8" fill="var(--surface)" stroke="' + r.stroke + '" stroke-width="1.5"/>';
      body += '<text x="123" y="' + (r.y + 59) + '" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink)">' + esc(r.leftTitle) + '</text>';
      body += '<text x="123" y="' + (r.y + 76) + '" text-anchor="middle" font-size="10.5" fill="var(--ink-muted)">' + esc(r.leftSub) + '</text>';

      /* Right Node */
      body += '<rect x="508" y="' + (r.y + 40) + '" width="178" height="44" rx="8" fill="var(--surface)" stroke="' + r.stroke + '" stroke-width="1.5"/>';
      body += '<text x="597" y="' + (r.y + 59) + '" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink)">' + esc(r.rightTitle) + '</text>';
      body += '<text x="597" y="' + (r.y + 76) + '" text-anchor="middle" font-size="10.5" fill="var(--ink-muted)">' + esc(r.rightSub) + '</text>';

      if (r.lane === 'single') {
        body += '<line x1="220" y1="' + (r.y + 62) + '" x2="496" y2="' + (r.y + 62) + '" stroke="var(--accent)" stroke-width="3" marker-end="url(#duplex-arr-accent)"/>';
        body += '<rect x="292" y="' + (r.y + 44) + '" width="136" height="18" rx="4" fill="var(--surface)"/>';
        body += '<text x="360" y="' + (r.y + 56) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--accent-ink)">ทางเดียว (Tx Only)</text>';
      } else if (r.lane === 'half') {
        body += '<line x1="220" y1="' + (r.y + 54) + '" x2="496" y2="' + (r.y + 54) + '" stroke="var(--amber)" stroke-width="2.5" marker-end="url(#duplex-arr-amber)"/>';
        body += '<line x1="500" y1="' + (r.y + 72) + '" x2="224" y2="' + (r.y + 72) + '" stroke="var(--amber)" stroke-width="2.5" stroke-dasharray="6 4" marker-end="url(#duplex-arr-amber)"/>';
        body += '<text x="360" y="' + (r.y + 49) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--amber-ink)">เวลา T1: A ส่ง → B</text>';
        body += '<text x="360" y="' + (r.y + 87) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--amber-ink)">เวลา T2: B สลับส่ง → A</text>';
      } else {
        body += '<line x1="220" y1="' + (r.y + 53) + '" x2="496" y2="' + (r.y + 53) + '" stroke="var(--primary)" stroke-width="2.75" marker-end="url(#duplex-arr-primary)"/>';
        body += '<line x1="500" y1="' + (r.y + 72) + '" x2="224" y2="' + (r.y + 72) + '" stroke="var(--success)" stroke-width="2.75" marker-end="url(#duplex-arr-success)"/>';
        body += '<text x="360" y="' + (r.y + 48) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--primary-ink)">ช่องส่ง Tx (พร้อมกัน)</text>';
        body += '<text x="360" y="' + (r.y + 87) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--success-ink)">ช่องรับ Rx (พร้อมกัน)</text>';
      }
    }

    return svgOpen('0 0 720 360', 'แผนภาพทิศทางการสื่อสาร 3 รูปแบบ Simplex Half-Duplex และ Full-Duplex') + body + '</svg>';
  }

  /* 2. network-scope: ขอบเขตเครือข่าย PAN -> LAN -> MAN -> WAN (w02) */
  function renderNetworkScope() {
    var body = '';
    body += '<rect x="8" y="8" width="704" height="334" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Concentric Scope Rings on Left */
    var cx = 215;
    var cy = 175;
    /* WAN */
    body += '<circle cx="' + cx + '" cy="' + cy + '" r="146" fill="var(--amber-soft)" stroke="var(--amber)" stroke-width="2"/>';
    body += '<text x="' + cx + '" y="49" text-anchor="middle" font-size="13" font-weight="700" fill="var(--amber-ink)">WAN (ระดับโลก / ไม่จำกัด)</text>';
    /* MAN */
    body += '<circle cx="' + cx + '" cy="' + (cy + 14) + '" r="112" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>';
    body += '<text x="' + cx + '" y="96" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--accent-ink)">MAN (ระดับเมือง 10–50 กม.)</text>';
    /* LAN */
    body += '<circle cx="' + cx + '" cy="' + (cy + 28) + '" r="78" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="2"/>';
    body += '<text x="' + cx + '" y="144" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--primary-ink)">LAN (อาคาร 10 ม.–1 กม.)</text>';
    /* PAN */
    body += '<circle cx="' + cx + '" cy="' + (cy + 44) + '" r="42" fill="var(--surface)" stroke="var(--success)" stroke-width="2.2"/>';
    body += '<text x="' + cx + '" y="' + (cy + 41) + '" text-anchor="middle" font-size="13" font-weight="700" fill="var(--success-ink)">PAN</text>';
    body += '<text x="' + cx + '" y="' + (cy + 56) + '" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--ink-muted)">1–10 ม.</text>';

    /* Legend Cards on Right */
    var items = [
      {
        y: 26,
        code: 'PAN',
        title: 'Personal Area Network (1 – 10 ม.)',
        desc: 'Bluetooth, USB, NFC • หูฟังไร้สาย / Smartwatch',
        fill: 'var(--success-soft)',
        stroke: 'var(--success)',
        ink: 'var(--success-ink)'
      },
      {
        y: 102,
        code: 'LAN',
        title: 'Local Area Network (10 ม. – 1 กม.)',
        desc: 'สาย UTP (802.3), Wi-Fi (802.11) • ห้องแล็บ / อาคาร',
        fill: 'var(--primary-soft)',
        stroke: 'var(--primary)',
        ink: 'var(--primary-ink)'
      },
      {
        y: 178,
        code: 'MAN',
        title: 'Metropolitan Area Network (10 – 50 กม.)',
        desc: 'Fiber Optic, ไมโครเวฟ • CCTV เมือง / ข้ามวิทยาเขต',
        fill: 'var(--accent-soft)',
        stroke: 'var(--accent)',
        ink: 'var(--accent-ink)'
      },
      {
        y: 254,
        code: 'WAN',
        title: 'Wide Area Network (ประเทศ / ทั่วโลก)',
        desc: 'โครงข่าย ISP, เคเบิลใต้น้ำ, ดาวเทียม • อินเทอร์เน็ต',
        fill: 'var(--amber-soft)',
        stroke: 'var(--amber)',
        ink: 'var(--amber-ink)'
      }
    ];

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      body += '<rect x="386" y="' + it.y + '" width="308" height="64" rx="10" fill="var(--surface-muted)" stroke="' + it.stroke + '" stroke-width="1.3"/>';
      body += '<rect x="398" y="' + (it.y + 11) + '" width="50" height="24" rx="6" fill="' + it.fill + '"/>';
      body += '<text x="423" y="' + (it.y + 27) + '" text-anchor="middle" font-size="12" font-weight="700" fill="' + it.ink + '">' + esc(it.code) + '</text>';
      body += '<text x="458" y="' + (it.y + 27) + '" font-size="12.5" font-weight="700" fill="var(--ink)">' + esc(it.title) + '</text>';
      body += '<text x="398" y="' + (it.y + 50) + '" font-size="11.5" fill="var(--ink-muted)">' + esc(it.desc) + '</text>';
    }

    return svgOpen('0 0 720 350', 'แผนภาพวงซ้อนแสดงขอบเขตเครือข่าย PAN LAN MAN และ WAN') + body + '</svg>';
  }

  /* 3. topology-types: 4 โทโพโลยีหลัก Bus, Star, Ring, Mesh (w04) */
  function renderTopologyTypes() {
    var body = '';
    body += '<rect x="8" y="8" width="704" height="364" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Panel 1: Bus (top-left) */
    body += '<rect x="22" y="22" width="330" height="160" rx="10" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="36" y="44" font-size="13" font-weight="700" fill="var(--ink)">1. Bus Topology (แบบบัส)</text>';
    body += '<text x="36" y="166" font-size="11" fill="var(--ink-muted)">ใช้สายแกนหลักร่วมกัน • ขาด 1 จุดล่มทั้งวง</text>';
    body += '<line x1="62" y1="98" x2="312" y2="98" stroke="var(--amber)" stroke-width="4"/>';
    body += '<rect x="52" y="90" width="10" height="16" rx="2" fill="var(--danger)"/>';
    body += '<rect x="312" y="90" width="10" height="16" rx="2" fill="var(--danger)"/>';
    var busXs = [95, 160, 215, 280];
    for (var b = 0; b < busXs.length; b++) {
      var bx = busXs[b];
      var up = b % 2 === 0;
      body += '<line x1="' + bx + '" y1="98" x2="' + bx + '" y2="' + (up ? 74 : 122) + '" stroke="var(--border-strong)" stroke-width="2"/>';
      body += '<rect x="' + (bx - 18) + '" y="' + (up ? 54 : 122) + '" width="36" height="20" rx="5" fill="var(--surface)" stroke="var(--amber)" stroke-width="1.5"/>';
      body += '<text x="' + bx + '" y="' + (up ? 68 : 136) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">PC' + (b + 1) + '</text>';
    }

    /* Panel 2: Star (top-right) */
    body += '<rect x="368" y="22" width="330" height="160" rx="10" fill="var(--surface-muted)" stroke="var(--primary)" stroke-width="1.4"/>';
    body += '<text x="382" y="44" font-size="13" font-weight="700" fill="var(--primary-ink)">2. Star Topology (แบบดาว ★ นิยมสุด)</text>';
    body += '<text x="382" y="166" font-size="11" fill="var(--ink-muted)">รวมที่ Switch กลาง • สายขาดเครื่องเดียวไม่กระทบอื่น</text>';
    var starCoords = [
      { x: 432, y: 74, label: 'PC1' },
      { x: 634, y: 74, label: 'PC2' },
      { x: 432, y: 128, label: 'PC3' },
      { x: 634, y: 128, label: 'PC4' }
    ];
    for (var s = 0; s < starCoords.length; s++) {
      body += '<line x1="533" y1="101" x2="' + starCoords[s].x + '" y2="' + starCoords[s].y + '" stroke="var(--primary)" stroke-width="2"/>';
      body += '<rect x="' + (starCoords[s].x - 20) + '" y="' + (starCoords[s].y - 12) + '" width="40" height="24" rx="5" fill="var(--surface)" stroke="var(--primary)" stroke-width="1.5"/>';
      body += '<text x="' + starCoords[s].x + '" y="' + (starCoords[s].y + 4) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">' + starCoords[s].label + '</text>';
    }
    body += '<rect x="500" y="85" width="66" height="32" rx="7" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="2"/>';
    body += '<text x="533" y="105" text-anchor="middle" font-size="11" font-weight="700" fill="var(--primary-ink)">Switch</text>';

    /* Panel 3: Ring (bottom-left) */
    body += '<rect x="22" y="196" width="330" height="162" rx="10" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="36" y="218" font-size="13" font-weight="700" fill="var(--ink)">3. Ring Topology (แบบวงแหวน)</text>';
    body += '<text x="36" y="342" font-size="11" fill="var(--ink-muted)">ส่งต่อเป็นวงปิดด้วย Token • ขาด 1 จุดวงล่ม</text>';
    body += '<circle cx="187" cy="276" r="42" fill="none" stroke="var(--accent)" stroke-width="2.5"/>';
    var ringNodes = [
      { x: 187, y: 234, label: 'N1' },
      { x: 236, y: 276, label: 'N2' },
      { x: 187, y: 318, label: 'N3' },
      { x: 138, y: 276, label: 'N4' }
    ];
    for (var rn = 0; rn < ringNodes.length; rn++) {
      var n = ringNodes[rn];
      body += '<circle cx="' + n.x + '" cy="' + n.y + '" r="14" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.8"/>';
      body += '<text x="' + n.x + '" y="' + (n.y + 4) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">' + n.label + '</text>';
    }

    /* Panel 4: Mesh (bottom-right) */
    body += '<rect x="368" y="196" width="330" height="162" rx="10" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="382" y="218" font-size="13" font-weight="700" fill="var(--ink)">4. Mesh Topology (แบบตาข่าย)</text>';
    body += '<text x="382" y="342" font-size="11" fill="var(--ink-muted)">โยงถึงกันทุกจุด • เส้นทางสำรองสูงสุด ต้นทุนสูง</text>';
    var meshPts = [
      { x: 472, y: 244, label: 'R1' },
      { x: 594, y: 244, label: 'R2' },
      { x: 472, y: 310, label: 'R3' },
      { x: 594, y: 310, label: 'R4' }
    ];
    for (var i1 = 0; i1 < meshPts.length; i1++) {
      for (var i2 = i1 + 1; i2 < meshPts.length; i2++) {
        body += '<line x1="' + meshPts[i1].x + '" y1="' + meshPts[i1].y + '" x2="' + meshPts[i2].x + '" y2="' + meshPts[i2].y + '" stroke="var(--success)" stroke-width="1.8"/>';
      }
    }
    for (var m = 0; m < meshPts.length; m++) {
      var mp = meshPts[m];
      body += '<circle cx="' + mp.x + '" cy="' + mp.y + '" r="15" fill="var(--surface)" stroke="var(--success)" stroke-width="1.8"/>';
      body += '<text x="' + mp.x + '" y="' + (mp.y + 4) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">' + mp.label + '</text>';
    }

    return svgOpen('0 0 720 380', 'แผนภาพโครงสร้างโทโพโลยีเครือข่าย 4 รูปแบบ Bus Star Ring และ Mesh') + body + '</svg>';
  }

  /* 4. osi-7-layers: แบบจำลอง OSI 7 Layers + PDU + อุปกรณ์ (w04) */
  function renderOsi7Layers() {
    var layers = [
      { num: 'L7', name: 'Application', role: 'ติดต่อโปรแกรมผู้ใช้ (HTTP, DNS, DHCP)', pdu: 'Data', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
      { num: 'L6', name: 'Presentation', role: 'แปลงรหัส เข้ารหัส TLS/SSL และบีบอัด', pdu: 'Data', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
      { num: 'L5', name: 'Session', role: 'เปิด ควบคุม และปิดช่วงการสื่อสาร', pdu: 'Data', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
      { num: 'L4', name: 'Transport', role: 'แบ่งข้อมูล ระบุพอร์ต (TCP / UDP)', pdu: 'Segment', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' },
      { num: 'L3', name: 'Network', role: 'กำหนด IP Address & หาเส้นทาง (Router)', pdu: 'Packet', fill: 'var(--primary-soft)', stroke: 'var(--primary)', ink: 'var(--primary-ink)' },
      { num: 'L2', name: 'Data Link', role: 'เฟรมข้อมูล & MAC Address (Switch / NIC)', pdu: 'Frame', fill: 'var(--success-soft)', stroke: 'var(--success)', ink: 'var(--success-ink)' },
      { num: 'L1', name: 'Physical', role: 'ส่งบิต 0/1 ผ่านสาย UTP, Fiber, Wi-Fi', pdu: 'Bits', fill: 'var(--surface-muted)', stroke: 'var(--border-strong)', ink: 'var(--ink)' }
    ];

    var body = markerDefs('osi');
    body += '<rect x="8" y="8" width="704" height="364" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Column Headers */
    body += '<text x="120" y="30" font-size="11.5" font-weight="700" fill="var(--ink-muted)">ชั้นสื่อสาร (OSI L7 → L1)</text>';
    body += '<text x="530" y="30" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink-muted)">หน่วยข้อมูล (PDU)</text>';

    /* Left Sender Arrow (Top -> Down) */
    body += '<line x1="42" y1="54" x2="42" y2="338" stroke="var(--primary)" stroke-width="2.5" marker-end="url(#osi-arr-primary)"/>';
    body += '<text x="34" y="196" text-anchor="middle" transform="rotate(-90 34 196)" font-size="11" font-weight="700" fill="var(--primary-ink)">ฝั่งส่ง Encapsulation (L7 → L1)</text>';

    /* Right Receiver Arrow (Bottom -> Up) */
    body += '<line x1="676" y1="338" x2="676" y2="54" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#osi-arr-accent)"/>';
    body += '<text x="692" y="196" text-anchor="middle" transform="rotate(-90 692 196)" font-size="11" font-weight="700" fill="var(--accent-ink)">ฝั่งรับ De-encapsulation (L1 → L7)</text>';

    for (var i = 0; i < layers.length; i++) {
      var l = layers[i];
      var y = 42 + i * 44;
      body += '<rect x="66" y="' + y + '" width="400" height="36" rx="8" fill="' + l.fill + '" stroke="' + l.stroke + '" stroke-width="1.4"/>';
      body += '<text x="82" y="' + (y + 22) + '" font-size="12.5" font-weight="700" fill="' + l.ink + '">' + esc(l.num + '  ' + l.name) + '</text>';
      body += '<text x="206" y="' + (y + 22) + '" font-size="11.5" fill="var(--ink)">' + esc(l.role) + '</text>';

      /* PDU Pill */
      body += '<rect x="478" y="' + y + '" width="106" height="36" rx="8" fill="var(--surface-muted)" stroke="' + l.stroke + '" stroke-width="1.2"/>';
      body += '<text x="531" y="' + (y + 22) + '" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)">' + esc(l.pdu) + '</text>';

      /* Group Braces / Labels */
      if (i === 1) {
        body += '<text x="626" y="' + (y + 22) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--accent-ink)">Software Layers</text>';
      } else if (i === 5) {
        body += '<text x="626" y="' + (y + 22) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--success-ink)">Hardware Layers</text>';
      }
    }

    return svgOpen('0 0 720 380', 'แผนภาพแบบจำลอง OSI 7 Layers หน่วยข้อมูล PDU และทิศทางการห่อหุ้มข้อมูล') + body + '</svg>';
  }

  /* 5. t568ab-pinout: มาตรฐานสาย UTP RJ-45 T568A & T568B (w05) */
  function renderT568abPinout() {
    var t568a = [
      { pin: 1, name: 'ขาว-เขียว (W/G)', color: '#22C55E', striped: true, role: 'TX+' },
      { pin: 2, name: 'เขียว (G)', color: '#22C55E', striped: false, role: 'TX-' },
      { pin: 3, name: 'ขาว-ส้ม (W/O)', color: '#F97316', striped: true, role: 'RX+' },
      { pin: 4, name: 'น้ำเงิน (B)', color: '#3B82F6', striped: false, role: 'BI_D3+' },
      { pin: 5, name: 'ขาว-น้ำเงิน (W/B)', color: '#3B82F6', striped: true, role: 'BI_D3-' },
      { pin: 6, name: 'ส้ม (O)', color: '#F97316', striped: false, role: 'RX-' },
      { pin: 7, name: 'ขาว-น้ำตาล (W/Br)', color: '#92400E', striped: true, role: 'BI_D4+' },
      { pin: 8, name: 'น้ำตาล (Br)', color: '#92400E', striped: false, role: 'BI_D4-' }
    ];
    var t568b = [
      { pin: 1, name: 'ขาว-ส้ม (W/O)', color: '#F97316', striped: true, role: 'TX+' },
      { pin: 2, name: 'ส้ม (O)', color: '#F97316', striped: false, role: 'TX-' },
      { pin: 3, name: 'ขาว-เขียว (W/G)', color: '#22C55E', striped: true, role: 'RX+' },
      { pin: 4, name: 'น้ำเงิน (B)', color: '#3B82F6', striped: false, role: 'BI_D3+' },
      { pin: 5, name: 'ขาว-น้ำเงิน (W/B)', color: '#3B82F6', striped: true, role: 'BI_D3-' },
      { pin: 6, name: 'เขียว (G)', color: '#22C55E', striped: false, role: 'RX-' },
      { pin: 7, name: 'ขาว-น้ำตาล (W/Br)', color: '#92400E', striped: true, role: 'BI_D4+' },
      { pin: 8, name: 'น้ำตาล (Br)', color: '#92400E', striped: false, role: 'BI_D4-' }
    ];

    function drawStandardCard(x, title, subtitle, pins, accentStroke, badgeFill, badgeInk) {
      var out = '<rect x="' + x + '" y="18" width="328" height="302" rx="12" fill="var(--surface-muted)" stroke="' + accentStroke + '" stroke-width="1.5"/>';
      out += '<rect x="' + (x + 14) + '" y="28" width="300" height="28" rx="6" fill="' + badgeFill + '"/>';
      out += '<text x="' + (x + 164) + '" y="46" text-anchor="middle" font-size="12.5" font-weight="700" fill="' + badgeInk + '">' + esc(title) + '</text>';
      out += '<text x="' + (x + 164) + '" y="70" text-anchor="middle" font-size="10.5" fill="var(--ink-muted)">' + esc(subtitle) + '</text>';

      for (var i = 0; i < pins.length; i++) {
        var p = pins[i];
        var y = 80 + i * 28;
        out += '<rect x="' + (x + 14) + '" y="' + y + '" width="300" height="24" rx="5" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="0.9"/>';
        out += '<text x="' + (x + 26) + '" y="' + (y + 16) + '" font-size="11" font-weight="700" fill="var(--ink)">P' + p.pin + '</text>';

        /* Wire swatch */
        var swX = x + 52;
        var swY = y + 5;
        if (p.striped) {
          out += '<rect x="' + swX + '" y="' + swY + '" width="44" height="14" rx="3" fill="#FFFFFF" stroke="var(--ink-muted)" stroke-width="1"/>';
          out += '<rect x="' + swX + '" y="' + (swY + 4) + '" width="44" height="6" fill="' + p.color + '"/>';
        } else {
          out += '<rect x="' + swX + '" y="' + swY + '" width="44" height="14" rx="3" fill="' + p.color + '" stroke="var(--ink-muted)" stroke-width="1"/>';
        }

        out += '<text x="' + (x + 106) + '" y="' + (y + 16) + '" font-size="11.5" font-weight="600" fill="var(--ink)">' + esc(p.name) + '</text>';
        out += '<text x="' + (x + 304) + '" y="' + (y + 16) + '" text-anchor="end" font-size="10.5" font-weight="700" fill="var(--ink-muted)">' + esc(p.role) + '</text>';
      }
      return out;
    }

    var body = '';
    body += '<rect x="8" y="8" width="704" height="364" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';
    body += drawStandardCard(22, 'มาตรฐาน TIA/EIA-568A', 'คู่เขียวอยู่พิน 1–2 • คู่ส้มอยู่พิน 3–6', t568a, 'var(--accent)', 'var(--accent-soft)', 'var(--accent-ink)');
    body += drawStandardCard(370, 'มาตรฐาน TIA/EIA-568B (นิยมหลัก)', 'คู่ส้มอยู่พิน 1–2 • คู่เขียวอยู่พิน 3–6', t568b, 'var(--primary)', 'var(--primary-soft)', 'var(--primary-ink)');

    /* Bottom Legend Strip */
    body += '<rect x="22" y="330" width="676" height="32" rx="8" fill="var(--amber-soft)" stroke="var(--amber)" stroke-width="1.1"/>';
    body += '<text x="360" y="350" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--amber-ink)">สายตรง (Straight): B–B หรือ A–A (PC ↔ Switch)  |  สายไขว้ (Crossover): A–B สลับคู่ 1,2 ↔ 3,6 (PC ↔ PC)</text>';

    return svgOpen('0 0 720 380', 'แผนภาพมาตรฐานรหัสสีสาย UTP RJ-45 ทั้ง 8 พินของ T568A และ T568B') + body + '</svg>';
  }

  /* 6. tcpip-encapsulation: การห่อหุ้มข้อมูล TCP/IP 4 ชั้น (w07) */
  function renderTcpipEncapsulation() {
    var body = markerDefs('encap');
    body += '<rect x="8" y="8" width="704" height="354" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    var steps = [
      {
        y: 24,
        layer: '4. Application',
        pdu: 'Data',
        boxes: [{ w: 170, label: 'Data (HTTPS GET)', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' }],
        note: 'ข้อมูลจากแอปพลิเคชัน'
      },
      {
        y: 92,
        layer: '3. Transport',
        pdu: 'Segment',
        boxes: [
          { w: 108, label: 'TCP Header (:443)', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' },
          { w: 162, label: 'Data', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' }
        ],
        note: 'แนบ Port ต้นทาง/ปลายทาง'
      },
      {
        y: 160,
        layer: '2. Internet',
        pdu: 'Packet',
        boxes: [
          { w: 104, label: 'IP Header (Src/Dst)', fill: 'var(--primary-soft)', stroke: 'var(--primary)', ink: 'var(--primary-ink)' },
          { w: 86, label: 'TCP Hdr', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' },
          { w: 132, label: 'Data', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' }
        ],
        note: 'แนบ IP หาเส้นทาง'
      },
      {
        y: 228,
        layer: '1. Network Access (L2)',
        pdu: 'Frame',
        boxes: [
          { w: 92, label: 'MAC Header', fill: 'var(--success-soft)', stroke: 'var(--success)', ink: 'var(--success-ink)' },
          { w: 72, label: 'IP Hdr', fill: 'var(--primary-soft)', stroke: 'var(--primary)', ink: 'var(--primary-ink)' },
          { w: 66, label: 'TCP', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' },
          { w: 102, label: 'Data', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
          { w: 58, label: 'FCS', fill: 'var(--danger-soft)', stroke: 'var(--danger)', ink: 'var(--danger-ink)' }
        ],
        note: 'แนบ MAC + ตรวจผิด FCS'
      }
    ];

    for (var i = 0; i < steps.length; i++) {
      var st = steps[i];
      body += '<rect x="22" y="' + st.y + '" width="154" height="50" rx="8" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1.1"/>';
      body += '<text x="99" y="' + (st.y + 22) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink)">' + esc(st.layer) + '</text>';
      body += '<text x="99" y="' + (st.y + 39) + '" text-anchor="middle" font-size="11" font-weight="700" fill="var(--primary-ink)">PDU: ' + esc(st.pdu) + '</text>';

      var curX = 192;
      for (var j = 0; j < st.boxes.length; j++) {
        var bx = st.boxes[j];
        body += '<rect x="' + curX + '" y="' + (st.y + 6) + '" width="' + bx.w + '" height="38" rx="6" fill="' + bx.fill + '" stroke="' + bx.stroke + '" stroke-width="1.3"/>';
        body += '<text x="' + (curX + bx.w / 2) + '" y="' + (st.y + 29) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + bx.ink + '">' + esc(bx.label) + '</text>';
        curX += bx.w + 4;
      }

      body += '<text x="694" y="' + (st.y + 29) + '" text-anchor="end" font-size="10.5" fill="var(--ink-muted)">' + esc(st.note) + '</text>';

      if (i < steps.length - 1) {
        body += '<line x1="99" y1="' + (st.y + 52) + '" x2="99" y2="' + (st.y + 66) + '" stroke="var(--primary)" stroke-width="2" marker-end="url(#encap-arr-primary)"/>';
      }
    }

    /* Layer 1 Bits Stream at bottom */
    body += '<line x1="99" y1="280" x2="99" y2="294" stroke="var(--primary)" stroke-width="2" marker-end="url(#encap-arr-primary)"/>';
    body += '<rect x="22" y="298" width="676" height="46" rx="9" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1.3"/>';
    body += '<text x="36" y="325" font-size="12" font-weight="700" fill="var(--ink)">1. Physical (Bits):</text>';
    body += '<text x="200" y="325" font-size="13" font-weight="700" font-family="var(--font-mono)" fill="var(--primary-ink)">01001101 10110010 00111010 11001011 ...</text>';
    body += '<text x="684" y="325" text-anchor="end" font-size="11" fill="var(--ink-muted)">ส่งออกสาย UTP / Fiber / Wi-Fi</text>';

    return svgOpen('0 0 720 364', 'แผนภาพกระบวนการห่อหุ้มข้อมูล TCP/IP 4 ชั้น Data Segment Packet Frame Bits') + body + '</svg>';
  }

  /* 7. subnet-cidr: แบ่ง 192.168.10.0/24 เป็น 4 วง /26 (w08) */
  function renderSubnetCidr() {
    var body = '';
    body += '<rect x="8" y="8" width="704" height="334" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Top /24 Parent Bar */
    body += '<rect x="24" y="22" width="672" height="46" rx="9" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1.4"/>';
    body += '<text x="360" y="42" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">เครือข่ายต้นทาง: 192.168.10.0/24 (ทั้งหมด 256 IP • Block = 256)</text>';
    body += '<text x="360" y="59" text-anchor="middle" font-size="11" fill="var(--ink-muted)">ยืม 2 บิต (n = 2 → 2² = 4 วง) • เหลือโฮสต์ h = 6 บิต → Block Size = 64 • ใช้งานได้วงละ 2⁶ − 2 = 62 เครื่อง (/26 = 255.255.255.192)</text>';

    /* Ruler Ticks */
    body += '<line x1="24" y1="84" x2="696" y2="84" stroke="var(--border-strong)" stroke-width="2"/>';
    var ticks = [
      { x: 24, label: '.0' },
      { x: 192, label: '.64' },
      { x: 360, label: '.128' },
      { x: 528, label: '.192' },
      { x: 696, label: '.255' }
    ];
    for (var t = 0; t < ticks.length; t++) {
      body += '<line x1="' + ticks[t].x + '" y1="76" x2="' + ticks[t].x + '" y2="94" stroke="var(--ink)" stroke-width="2"/>';
      body += '<text x="' + ticks[t].x + '" y="109" text-anchor="' + (t === 0 ? 'start' : (t === ticks.length - 1 ? 'end' : 'middle')) + '" font-size="11.5" font-weight="700" font-family="var(--font-mono)" fill="var(--ink)">' + ticks[t].label + '</text>';
    }

    var subnets = [
      { x: 24, title: 'วงที่ 1: ห้องแล็บ 1', net: '.0', usable: '.1 – .62', bc: '.63', fill: 'var(--primary-soft)', stroke: 'var(--primary)', ink: 'var(--primary-ink)' },
      { x: 194, title: 'วงที่ 2: ห้องแล็บ 2', net: '.64', usable: '.65 – .126', bc: '.127', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
      { x: 364, title: 'วงที่ 3: ห้องพักครู', net: '.128', usable: '.129 – .190', bc: '.191', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' },
      { x: 534, title: 'วงที่ 4: สำนักงาน', net: '.192', usable: '.193 – .254', bc: '.255', fill: 'var(--success-soft)', stroke: 'var(--success)', ink: 'var(--success-ink)' }
    ];

    for (var i = 0; i < subnets.length; i++) {
      var sn = subnets[i];
      body += '<rect x="' + sn.x + '" y="122" width="162" height="162" rx="10" fill="var(--surface-muted)" stroke="' + sn.stroke + '" stroke-width="1.5"/>';
      body += '<rect x="' + (sn.x + 8) + '" y="130" width="146" height="26" rx="6" fill="' + sn.fill + '"/>';
      body += '<text x="' + (sn.x + 81) + '" y="147" text-anchor="middle" font-size="11.5" font-weight="700" fill="' + sn.ink + '">' + esc(sn.title) + '</text>';

      body += '<text x="' + (sn.x + 12) + '" y="176" font-size="10.5" font-weight="700" fill="var(--danger-ink)">Network ID (สงวน)</text>';
      body += '<text x="' + (sn.x + 12) + '" y="192" font-size="12" font-weight="700" font-family="var(--font-mono)" fill="var(--ink)">192.168.10' + esc(sn.net) + '</text>';

      body += '<text x="' + (sn.x + 12) + '" y="216" font-size="10.5" font-weight="700" fill="var(--success-ink)">Usable (62 เครื่อง)</text>';
      body += '<text x="' + (sn.x + 12) + '" y="232" font-size="12" font-weight="700" font-family="var(--font-mono)" fill="var(--ink)">' + esc(sn.usable) + '</text>';

      body += '<text x="' + (sn.x + 12) + '" y="256" font-size="10.5" font-weight="700" fill="var(--danger-ink)">Broadcast (สงวน)</text>';
      body += '<text x="' + (sn.x + 12) + '" y="272" font-size="12" font-weight="700" font-family="var(--font-mono)" fill="var(--ink)">192.168.10' + esc(sn.bc) + '</text>';
    }

    body += '<rect x="24" y="296" width="672" height="32" rx="8" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="360" y="316" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--ink)">กฎเหล็ก: ห้ามตั้งค่า Network ID และ Broadcast IP ให้เครื่องลูกข่าย (ต้องใช้ช่วง Usable 62 IP ตรงกลางเท่านั้น)</text>';

    return svgOpen('0 0 720 344', 'แผนภาพแบ่งเครือข่ายย่อย 192.168.10.0/24 เป็น 4 วงย่อย /26') + body + '</svg>';
  }

  /* 8. dhcp-dora: กระบวนการ DHCP DORA 4 ขั้นตอน (w13) */
  function renderDhcpDora() {
    var body = markerDefs('dora');
    body += '<rect x="8" y="8" width="704" height="354" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Client & Server Headers + Lifelines */
    body += '<rect x="34" y="22" width="160" height="44" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.6"/>';
    body += '<text x="114" y="42" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--accent-ink)">DHCP Client</text>';
    body += '<text x="114" y="58" text-anchor="middle" font-size="10.5" fill="var(--ink)">UDP Port 68 (ยังไม่มี IP)</text>';
    body += '<line x1="114" y1="66" x2="114" y2="310" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 4"/>';

    body += '<rect x="526" y="22" width="160" height="44" rx="9" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="1.6"/>';
    body += '<text x="606" y="42" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--primary-ink)">DHCP Server</text>';
    body += '<text x="606" y="58" text-anchor="middle" font-size="10.5" fill="var(--ink)">UDP Port 67 (192.168.10.10)</text>';
    body += '<line x1="606" y1="66" x2="606" y2="310" stroke="var(--primary)" stroke-width="2" stroke-dasharray="5 4"/>';

    var msgs = [
      { y: 102, dir: 'right', code: '1. D — DHCPDISCOVER', detail: 'Broadcast (255.255.255.255) ถามหา DHCP Server ในวง LAN', color: 'var(--accent)', fill: 'var(--accent-soft)', ink: 'var(--accent-ink)' },
      { y: 158, dir: 'left', code: '2. O — DHCPOFFER', detail: 'Server เสนอ IP ว่างจาก Active Pool (เช่น 192.168.10.50/24)', color: 'var(--primary)', fill: 'var(--primary-soft)', ink: 'var(--primary-ink)' },
      { y: 214, dir: 'right', code: '3. R — DHCPREQUEST', detail: 'Broadcast ยืนยันขอรับ IP จาก Server ที่เลือกใช้งาน', color: 'var(--amber)', fill: 'var(--amber-soft)', ink: 'var(--amber-ink)' },
      { y: 270, dir: 'left', code: '4. A — DHCPACK', detail: 'อนุมัติ Lease + Option 003 Gateway & Option 006 DNS', color: 'var(--success)', fill: 'var(--success-soft)', ink: 'var(--success-ink)' }
    ];

    for (var i = 0; i < msgs.length; i++) {
      var m = msgs[i];
      var markerId = m.color === 'var(--accent)' ? 'dora-arr-accent' : (m.color === 'var(--primary)' ? 'dora-arr-primary' : (m.color === 'var(--amber)' ? 'dora-arr-amber' : 'dora-arr-success'));
      if (m.dir === 'right') {
        body += '<line x1="120" y1="' + m.y + '" x2="594" y2="' + m.y + '" stroke="' + m.color + '" stroke-width="2.6" marker-end="url(#' + markerId + ')"/>';
      } else {
        body += '<line x1="600" y1="' + m.y + '" x2="126" y2="' + m.y + '" stroke="' + m.color + '" stroke-width="2.6" marker-end="url(#' + markerId + ')"/>';
      }
      body += '<rect x="175" y="' + (m.y - 31) + '" width="370" height="25" rx="6" fill="' + m.fill + '" stroke="' + m.color + '" stroke-width="1"/>';
      body += '<text x="360" y="' + (m.y - 14) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="' + m.ink + '">' + esc(m.code) + '</text>';
      body += '<text x="360" y="' + (m.y + 16) + '" text-anchor="middle" font-size="11" fill="var(--ink-muted)">' + esc(m.detail) + '</text>';
    }

    /* Footer Lease Renewal Notice */
    body += '<rect x="24" y="318" width="672" height="32" rx="8" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="360" y="338" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink)">ต่ออายุอัตโนมัติ: Timer T1 (50% ของ Lease) ขอต่อแบบ Unicast • T2 (87.5%) ขอต่อแบบ Broadcast</text>';

    return svgOpen('0 0 720 364', 'แผนภาพลำดับขั้นตอน DHCP DORA ทั้ง 4 ขั้น Discover Offer Request Acknowledge') + body + '</svg>';
  }

  /* 9. firewall-dmz: สถาปัตยกรรม 3 โซน WAN / Firewall / DMZ / LAN (w15) */
  function renderFirewallDmz() {
    var body = markerDefs('fw');
    body += '<rect x="8" y="8" width="704" height="344" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Zone 1: Untrusted WAN */
    body += '<rect x="22" y="30" width="168" height="260" rx="12" fill="var(--danger-soft)" stroke="var(--danger)" stroke-width="1.6"/>';
    body += '<text x="106" y="58" text-anchor="middle" font-size="13" font-weight="700" fill="var(--danger-ink)">1. Untrusted WAN</text>';
    body += '<text x="106" y="76" text-anchor="middle" font-size="11" fill="var(--ink)">อินเทอร์เน็ตภายนอก</text>';
    body += '<rect x="38" y="102" width="136" height="58" rx="8" fill="var(--surface)" stroke="var(--danger)" stroke-width="1.2"/>';
    body += '<text x="106" y="126" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink)">ผู้ใช้ทั่วไป / ผู้โจมตี</text>';
    body += '<text x="106" y="145" text-anchor="middle" font-size="10.5" fill="var(--ink-muted)">ไม่น่าเชื่อถือ 100%</text>';
    body += '<rect x="38" y="182" width="136" height="84" rx="8" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="106" y="206" text-anchor="middle" font-size="11" font-weight="700" fill="var(--danger-ink)">Port เสี่ยงที่ต้องบล็อก</text>';
    body += '<text x="106" y="226" text-anchor="middle" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink)">TCP 23 (Telnet)</text>';
    body += '<text x="106" y="243" text-anchor="middle" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink)">TCP 445 (SMB)</text>';
    body += '<text x="106" y="260" text-anchor="middle" font-size="10.5" font-family="var(--font-mono)" fill="var(--ink)">TCP 3389 (RDP)</text>';

    /* Center Firewall */
    body += '<rect x="242" y="30" width="154" height="260" rx="12" fill="var(--amber-soft)" stroke="var(--amber)" stroke-width="2"/>';
    body += '<text x="319" y="58" text-anchor="middle" font-size="13.5" font-weight="700" fill="var(--amber-ink)">Firewall</text>';
    body += '<text x="319" y="76" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">Stateful Inspection</text>';
    body += '<rect x="256" y="96" width="126" height="176" rx="8" fill="var(--surface)" stroke="var(--amber)" stroke-width="1.2"/>';
    body += '<text x="319" y="118" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)">ตรวจ 5-Tuple &amp; ACL</text>';
    body += '<text x="319" y="138" text-anchor="middle" font-size="10.5" fill="var(--ink-muted)">• Source / Dest IP</text>';
    body += '<text x="319" y="155" text-anchor="middle" font-size="10.5" fill="var(--ink-muted)">• Source / Dest Port</text>';
    body += '<text x="319" y="172" text-anchor="middle" font-size="10.5" fill="var(--ink-muted)">• Protocol (TCP/UDP)</text>';
    body += '<line x1="268" y1="188" x2="370" y2="188" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="319" y="208" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--primary-ink)">Top-Down First-Match</text>';
    body += '<text x="319" y="226" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--success-ink)">#10 ALLOW → DMZ :443</text>';
    body += '<text x="319" y="244" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--danger-ink)">#40 DENY DMZ → LAN</text>';
    body += '<text x="319" y="262" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--danger-ink)">#99 Implicit DENY</text>';

    /* Zone 2: DMZ (top-right) */
    body += '<rect x="454" y="30" width="244" height="120" rx="12" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="1.6"/>';
    body += '<text x="576" y="56" text-anchor="middle" font-size="13" font-weight="700" fill="var(--primary-ink)">2. DMZ (เขตกันชนสาธารณะ)</text>';
    body += '<rect x="470" y="72" width="212" height="62" rx="8" fill="var(--surface)" stroke="var(--primary)" stroke-width="1.2"/>';
    body += '<text x="576" y="96" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink)">Web / Mail Server</text>';
    body += '<text x="576" y="116" text-anchor="middle" font-size="10.5" fill="var(--success-ink)">เปิดเฉพาะ TCP 443 (HTTPS) / 80</text>';

    /* Zone 3: Trusted LAN (bottom-right) */
    body += '<rect x="454" y="170" width="244" height="120" rx="12" fill="var(--success-soft)" stroke="var(--success)" stroke-width="1.6"/>';
    body += '<text x="576" y="196" text-anchor="middle" font-size="13" font-weight="700" fill="var(--success-ink)">3. Trusted LAN (เครือข่ายภายใน)</text>';
    body += '<rect x="470" y="212" width="212" height="62" rx="8" fill="var(--surface)" stroke="var(--success)" stroke-width="1.2"/>';
    body += '<text x="576" y="236" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink)">เครื่องพนักงาน &amp; ฐานข้อมูลบัญชี</text>';
    body += '<text x="576" y="256" text-anchor="middle" font-size="10.5" fill="var(--danger-ink)">ห้าม WAN/DMZ เชื่อมเข้าตรง</text>';

    /* Arrows */
    body += '<line x1="190" y1="130" x2="236" y2="130" stroke="var(--danger)" stroke-width="2.5" marker-end="url(#fw-arr-danger)"/>';
    body += '<line x1="396" y1="92" x2="448" y2="92" stroke="var(--success)" stroke-width="2.6" marker-end="url(#fw-arr-success)"/>';
    body += '<text x="425" y="83" text-anchor="middle" font-size="10" font-weight="700" fill="var(--success-ink)">ALLOW :443</text>';
    body += '<line x1="396" y1="230" x2="448" y2="230" stroke="var(--danger)" stroke-width="2.4" stroke-dasharray="4 3" marker-end="url(#fw-arr-danger)"/>';
    body += '<text x="425" y="220" text-anchor="middle" font-size="10" font-weight="700" fill="var(--danger-ink)">DENY</text>';
    /* DMZ to LAN block bar */
    body += '<line x1="576" y1="150" x2="576" y2="168" stroke="var(--danger)" stroke-width="2.5" stroke-dasharray="3 3"/>';
    body += '<rect x="526" y="149" width="100" height="20" rx="5" fill="var(--danger-soft)" stroke="var(--danger)" stroke-width="1"/>';
    body += '<text x="576" y="163" text-anchor="middle" font-size="10" font-weight="700" fill="var(--danger-ink)">DMZ → LAN ✗</text>';

    /* Footer */
    body += '<rect x="22" y="304" width="676" height="32" rx="8" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="360" y="324" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink)">หลักการกันชน DMZ: ผู้ใช้ภายนอกเข้าเว็บที่ DMZ (:443) ได้ แต่เจาะข้ามจาก DMZ เข้าสู่ LAN ภายในไม่ได้</text>';

    return svgOpen('0 0 720 350', 'แผนภาพสถาปัตยกรรมความปลอดภัย 3 โซน WAN Firewall DMZ และ Trusted LAN') + body + '</svg>';
  }

  /* 10. p2p-vs-client-server: สถาปัตยกรรม Peer-to-Peer กับ Client-Server (w03) */
  function renderP2pVsClientServer() {
    var body = markerDefs('arch');
    body += '<rect x="8" y="8" width="704" height="344" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Left Panel: Peer-to-Peer */
    body += '<rect x="20" y="22" width="328" height="270" rx="12" fill="var(--surface-muted)" stroke="var(--amber)" stroke-width="1.4"/>';
    body += '<rect x="34" y="34" width="196" height="24" rx="6" fill="var(--amber-soft)"/>';
    body += '<text x="44" y="50" font-size="11.5" font-weight="700" fill="var(--amber-ink)">1. PEER-TO-PEER (P2P • ≤ 10 เครื่อง)</text>';
    body += '<text x="184" y="74" text-anchor="middle" font-size="11" fill="var(--ink-muted)">ทุกเครื่องเท่าเทียมกัน (Workgroup) ไม่มี Server กลาง</text>';

    /* P2P 4 nodes + mesh links */
    var pNodes = [
      { x: 96, y: 120, lbl: 'PC-1', sub: 'Peer' },
      { x: 272, y: 120, lbl: 'PC-2', sub: 'Peer' },
      { x: 96, y: 224, lbl: 'PC-3', sub: 'Peer' },
      { x: 272, y: 224, lbl: 'Printer', sub: 'Shared' }
    ];
    body += '<line x1="138" y1="120" x2="230" y2="120" stroke="var(--amber)" stroke-width="1.8"/>';
    body += '<line x1="96" y1="146" x2="96" y2="198" stroke="var(--amber)" stroke-width="1.8"/>';
    body += '<line x1="272" y1="146" x2="272" y2="198" stroke="var(--amber)" stroke-width="1.8"/>';
    body += '<line x1="138" y1="224" x2="230" y2="224" stroke="var(--amber)" stroke-width="1.8"/>';
    body += '<line x1="128" y1="142" x2="240" y2="202" stroke="var(--amber)" stroke-width="1.3" stroke-dasharray="4 3"/>';
    body += '<line x1="240" y1="142" x2="128" y2="202" stroke="var(--amber)" stroke-width="1.3" stroke-dasharray="4 3"/>';
    for (var i = 0; i < pNodes.length; i++) {
      var pn = pNodes[i];
      body += '<rect x="' + (pn.x - 42) + '" y="' + (pn.y - 24) + '" width="84" height="48" rx="8" fill="var(--surface)" stroke="var(--amber)" stroke-width="1.6"/>';
      body += '<text x="' + pn.x + '" y="' + (pn.y - 3) + '" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)">' + esc(pn.lbl) + '</text>';
      body += '<text x="' + pn.x + '" y="' + (pn.y + 14) + '" text-anchor="middle" font-size="10" fill="var(--ink-muted)">' + esc(pn.sub) + '</text>';
    }
    body += '<text x="184" y="276" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--amber-ink)">ประหยัด ติดตั้งง่าย แต่ขยายและคุมสิทธิ์ยาก</text>';

    /* Right Panel: Client-Server */
    body += '<rect x="372" y="22" width="328" height="270" rx="12" fill="var(--surface-muted)" stroke="var(--primary)" stroke-width="1.4"/>';
    body += '<rect x="386" y="34" width="218" height="24" rx="6" fill="var(--primary-soft)"/>';
    body += '<text x="396" y="50" font-size="11.5" font-weight="700" fill="var(--primary-ink)">2. CLIENT-SERVER (องค์กร &gt; 10 เครื่อง)</text>';
    body += '<text x="536" y="74" text-anchor="middle" font-size="11" fill="var(--ink-muted)">รวมศูนย์การจัดการ สิทธิ์ผู้ใช้ และ Backup ที่ Server</text>';

    /* Central Server */
    body += '<rect x="460" y="92" width="152" height="58" rx="10" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="2"/>';
    body += '<text x="536" y="116" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--primary-ink)">Central Server</text>';
    body += '<text x="536" y="135" text-anchor="middle" font-size="10" fill="var(--ink)">Auth • File • DB • Web</text>';

    /* Switch */
    body += '<rect x="486" y="168" width="100" height="24" rx="6" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.5"/>';
    body += '<text x="536" y="184" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--accent-ink)">LAN Switch</text>';
    body += '<line x1="536" y1="150" x2="536" y2="168" stroke="var(--primary)" stroke-width="2"/>';

    /* 3 Clients */
    var cNodes = [
      { x: 432, lbl: 'Client 1' },
      { x: 536, lbl: 'Client 2' },
      { x: 640, lbl: 'Client N' }
    ];
    for (var j = 0; j < cNodes.length; j++) {
      var cn = cNodes[j];
      body += '<line x1="536" y1="192" x2="' + cn.x + '" y2="218" stroke="var(--accent)" stroke-width="1.8"/>';
      body += '<rect x="' + (cn.x - 42) + '" y="218" width="84" height="36" rx="8" fill="var(--surface)" stroke="var(--primary)" stroke-width="1.4"/>';
      body += '<text x="' + cn.x + '" y="240" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)">' + esc(cn.lbl) + '</text>';
    }
    body += '<text x="536" y="276" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--primary-ink)">ปลอดภัยสูง ขยายได้ไกล (ระวัง Single Point of Failure)</text>';

    /* Footer */
    body += '<rect x="20" y="304" width="680" height="34" rx="8" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="360" y="325" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink)">เกณฑ์เลือกเร็ว: ร้านเล็ก ≤ 10 เครื่อง งบจำกัด → P2P  |  องค์กร &gt; 10 เครื่อง หรือข้อมูลลับสูง → Client-Server</text>';

    return svgOpen('0 0 720 360', 'แผนภาพเปรียบเทียบสถาปัตยกรรมเครือข่าย Peer-to-Peer และ Client-Server') + body + '</svg>';
  }

  /* 11. network-devices-wifi: เส้นทางอุปกรณ์เครือข่าย Modem-Router-Switch-AP & ช่อง Wi-Fi 2.4/5 GHz (w06) */
  function renderNetworkDevicesWifi() {
    var body = markerDefs('dev');
    body += '<rect x="8" y="8" width="704" height="354" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Top Title */
    body += '<rect x="22" y="20" width="676" height="28" rx="8" fill="var(--primary-soft)"/>';
    body += '<text x="360" y="39" text-anchor="middle" font-size="12" font-weight="700" fill="var(--primary-ink)">เส้นทางเชื่อมต่ออุปกรณ์เครือข่ายจริง: ISP → Modem → Router (L3) → Switch (L2) → Access Point (Wi-Fi)</text>';

    /* 5 Device Chain Boxes */
    var chain = [
      { x: 24, w: 108, title: 'ISP / Fiber', sub: 'WAN Internet', layer: 'WAN', stroke: 'var(--ink-muted)', fill: 'var(--surface-muted)' },
      { x: 158, w: 112, title: 'Modem', sub: 'แปลงสัญญาณ', layer: 'L1', stroke: 'var(--amber)', fill: 'var(--amber-soft)' },
      { x: 296, w: 122, title: 'Router', sub: 'หาเส้นทางด้วย IP', layer: 'L3 IP', stroke: 'var(--primary)', fill: 'var(--primary-soft)' },
      { x: 444, w: 122, title: 'Switch', sub: 'ส่งเจาะจงด้วย MAC', layer: 'L2 MAC', stroke: 'var(--accent)', fill: 'var(--accent-soft)' },
      { x: 592, w: 104, title: 'Access Point', sub: 'กระจาย Wi-Fi', layer: 'L2 802.11', stroke: 'var(--success)', fill: 'var(--success-soft)' }
    ];
    for (var i = 0; i < chain.length; i++) {
      var d = chain[i];
      body += '<rect x="' + d.x + '" y="66" width="' + d.w + '" height="88" rx="10" fill="var(--surface)" stroke="' + d.stroke + '" stroke-width="1.8"/>';
      body += '<rect x="' + (d.x + 8) + '" y="74" width="' + (d.w - 16) + '" height="20" rx="5" fill="' + d.fill + '"/>';
      body += '<text x="' + (d.x + d.w / 2) + '" y="88" text-anchor="middle" font-size="10" font-weight="700" fill="var(--ink)">' + esc(d.layer) + '</text>';
      body += '<text x="' + (d.x + d.w / 2) + '" y="116" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink)">' + esc(d.title) + '</text>';
      body += '<text x="' + (d.x + d.w / 2) + '" y="136" text-anchor="middle" font-size="10" fill="var(--ink-muted)">' + esc(d.sub) + '</text>';
      if (i < chain.length - 1) {
        var x1 = d.x + d.w + 2;
        var x2 = chain[i + 1].x - 4;
        body += '<line x1="' + x1 + '" y1="110" x2="' + x2 + '" y2="110" stroke="var(--primary)" stroke-width="2" marker-end="url(#dev-arr-primary)"/>';
      }
    }

    /* Bottom Left: Hub vs Switch */
    body += '<rect x="24" y="176" width="318" height="132" rx="10" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1.2"/>';
    body += '<text x="38" y="198" font-size="12" font-weight="700" fill="var(--ink)">ทำไม Switch แทนที่ Hub?</text>';
    body += '<rect x="38" y="210" width="290" height="38" rx="8" fill="var(--danger-soft)" stroke="var(--danger)" stroke-width="1"/>';
    body += '<text x="50" y="227" font-size="11" font-weight="700" fill="var(--danger-ink)">Hub (L1): ส่งออกทุกพอร์ต (Broadcast)</text>';
    body += '<text x="50" y="242" font-size="10" fill="var(--ink)">เกิด Collision สูง แย่งแบนด์วิดท์กัน (เลิกใช้แล้ว)</text>';
    body += '<rect x="38" y="258" width="290" height="38" rx="8" fill="var(--success-soft)" stroke="var(--success)" stroke-width="1"/>';
    body += '<text x="50" y="275" font-size="11" font-weight="700" fill="var(--success-ink)">Switch (L2): อ่าน MAC Table → ส่งเจาะจงพอร์ต</text>';
    body += '<text x="50" y="290" font-size="10" fill="var(--ink)">Full-Duplex ไม่ชนกัน • Managed Switch แบ่ง VLAN ได้</text>';

    /* Bottom Right: Wi-Fi 2.4 GHz Non-overlapping Channels 1, 6, 11 */
    body += '<rect x="362" y="176" width="334" height="132" rx="10" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1.2"/>';
    body += '<text x="376" y="198" font-size="12" font-weight="700" fill="var(--ink)">ช่องสัญญาณ Wi-Fi 2.4 GHz ไม่ทับซ้อน (1 • 6 • 11)</text>';
    body += '<line x1="382" y1="278" x2="678" y2="278" stroke="var(--border-strong)" stroke-width="1.5"/>';
    /* 3 clean non-overlapping arches */
    body += '<path d="M 392 278 Q 438 206 484 278" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="2"/>';
    body += '<text x="438" y="266" text-anchor="middle" font-size="11" font-weight="700" fill="var(--primary-ink)">Ch 1</text>';
    body += '<path d="M 484 278 Q 530 206 576 278" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2"/>';
    body += '<text x="530" y="266" text-anchor="middle" font-size="11" font-weight="700" fill="var(--accent-ink)">Ch 6</text>';
    body += '<path d="M 576 278 Q 622 206 668 278" fill="var(--success-soft)" stroke="var(--success)" stroke-width="2"/>';
    body += '<text x="622" y="266" text-anchor="middle" font-size="11" font-weight="700" fill="var(--success-ink)">Ch 11</text>';
    body += '<text x="530" y="296" text-anchor="middle" font-size="10" font-weight="600" fill="var(--ink-muted)">2.4 GHz ไกลทะลุผนัง | 5 GHz เร็วกว่าคลื่นกวนน้อย | ใช้ WPA2/WPA3</text>';

    /* Footer */
    body += '<rect x="24" y="320" width="672" height="30" rx="8" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="360" y="339" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)">จำแม่น: Switch ทำงานชั้น L2 (MAC) • Router ทำงานชั้น L3 (IP ข้ามวง) • Access Point แปลงสาย LAN เป็น Wi-Fi</text>';

    return svgOpen('0 0 720 370', 'แผนภาพเส้นทางอุปกรณ์เครือข่าย Modem Router Switch Access Point และช่องสัญญาณ Wi-Fi 1 6 11') + body + '</svg>';
  }

  /* 12. vm-network-modes: โหมดการ์ดแลนเสมือนของ Virtual Machine (Bridged / NAT / Host-Only / Internal) (w11) */
  function renderVmNetworkModes() {
    var body = markerDefs('vm');
    body += '<rect x="8" y="8" width="704" height="354" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    body += '<rect x="22" y="20" width="676" height="28" rx="8" fill="var(--primary-soft)"/>';
    body += '<text x="360" y="39" text-anchor="middle" font-size="12" font-weight="700" fill="var(--primary-ink)">เปรียบเทียบ 4 โหมดเครือข่ายของ Virtual Machine (VirtualBox / VMware)</text>';

    var modes = [
      {
        x: 22,
        title: '1. Bridged',
        badge: 'รับ IP จากเราเตอร์จริง',
        stroke: 'var(--primary)',
        fill: 'var(--primary-soft)',
        ink: 'var(--primary-ink)',
        lines: ['• VM = เครื่องจริงอีกตัวใน LAN', '• Host ↔ VM ↔ LAN ↔ Net', '• เหมาะ: เปิด Server ให้เพื่อนเข้า', '⚠ ห้ามเปิด DHCP จำลอง!']
      },
      {
        x: 194,
        title: '2. NAT (เริ่มต้น)',
        badge: 'ออกเน็ตผ่าน Host',
        stroke: 'var(--accent)',
        fill: 'var(--accent-soft)',
        ink: 'var(--accent-ink)',
        lines: ['• ได้ IP วงจำลอง 10.0.2.x', '• ออก Internet ได้ทางเดียว', '• ภายนอกเข้าหา VM ตรงไม่ได้', '✓ เหมาะ: อัปเดตแพ็กเกจทั่วไป']
      },
      {
        x: 366,
        title: '3. Host-Only',
        badge: 'วงปิด Host ↔ VM',
        stroke: 'var(--amber)',
        fill: 'var(--amber-soft)',
        ink: 'var(--amber-ink)',
        lines: ['• วงปิด 192.168.56.x', '• คุยได้เฉพาะ Host กับ VM', '• ตัดขาดจาก Internet 100%', '✓ เหมาะ: แล็บ Security/Malware']
      },
      {
        x: 538,
        title: '4. Internal',
        badge: 'เฉพาะ VM ↔ VM',
        stroke: 'var(--success)',
        fill: 'var(--success-soft)',
        ink: 'var(--success-ink)',
        lines: ['• สวิตช์เสมือนเฉพาะกลุ่ม VM', '• ตัดขาด Host, LAN และ Net', '• ปลอดภัยต่อเครือข่ายจริงสุด', '✓ เหมาะ: ฝึกตั้ง DHCP/Router']
      }
    ];

    for (var i = 0; i < modes.length; i++) {
      var m = modes[i];
      body += '<rect x="' + m.x + '" y="62" width="160" height="238" rx="10" fill="var(--surface-muted)" stroke="' + m.stroke + '" stroke-width="1.6"/>';
      body += '<rect x="' + (m.x + 10) + '" y="74" width="140" height="24" rx="6" fill="' + m.fill + '"/>';
      body += '<text x="' + (m.x + 80) + '" y="90" text-anchor="middle" font-size="11.5" font-weight="700" fill="' + m.ink + '">' + esc(m.title) + '</text>';
      body += '<text x="' + (m.x + 80) + '" y="114" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">' + esc(m.badge) + '</text>';
      /* Mini visual schematic box */
      body += '<rect x="' + (m.x + 16) + '" y="124" width="128" height="44" rx="8" fill="var(--surface)" stroke="' + m.stroke + '" stroke-width="1.2"/>';
      var schem = i === 0 ? 'VM ⇄ LAN Switch ⇄ Net' : i === 1 ? 'VM → NAT(Host) → Net' : i === 2 ? 'Host ⇄ VM (No Net)' : 'VM1 ⇄ VM2 (Isolated)';
      body += '<text x="' + (m.x + 80) + '" y="150" text-anchor="middle" font-size="10" font-weight="700" fill="' + m.ink + '">' + esc(schem) + '</text>';
      for (var k = 0; k < m.lines.length; k++) {
        body += '<text x="' + (m.x + 12) + '" y="' + (192 + k * 25) + '" font-size="10" fill="var(--ink)">' + esc(m.lines[k]) + '</text>';
      }
    }

    body += '<rect x="22" y="314" width="676" height="34" rx="8" fill="var(--danger-soft)" stroke="var(--danger)" stroke-width="1.2"/>';
    body += '<text x="360" y="335" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--danger-ink)">กฎปลอดภัยห้องแล็บ: ฝึกตั้ง DHCP Server จำลอง ต้องเลือก Internal หรือ Host-Only เท่านั้น เพื่อไม่ให้ปล่อย IP ชนวิทยาลัย</text>';

    return svgOpen('0 0 720 370', 'แผนภาพเปรียบเทียบ 4 โหมดเครือข่ายของ Virtual Machine ได้แก่ Bridged NAT Host-Only และ Internal') + body + '</svg>';
  }

  /* 13. binary-8bit-weights: น้ำหนักประจำหลักเลขฐานสอง 8 บิต & ตัวอย่าง 192 = 11000000 (w08) */
  function renderBinary8bitWeights() {
    var body = '';
    body += '<rect x="8" y="8" width="704" height="344" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    body += '<rect x="20" y="20" width="680" height="28" rx="8" fill="var(--primary-soft)"/>';
    body += '<text x="360" y="39" text-anchor="middle" font-size="12" font-weight="700" fill="var(--primary-ink)">น้ำหนักประจำหลักเลขฐานสอง 8 บิต (1 Octet = 0–255) • ตัวอย่าง: 192 = 11000000₂</text>';

    var bits = [
      { exp: '2⁷', weight: '128', bit: '1', on: true },
      { exp: '2⁶', weight: '64', bit: '1', on: true },
      { exp: '2⁵', weight: '32', bit: '0', on: false },
      { exp: '2⁴', weight: '16', bit: '0', on: false },
      { exp: '2³', weight: '8', bit: '0', on: false },
      { exp: '2²', weight: '4', bit: '0', on: false },
      { exp: '2¹', weight: '2', bit: '0', on: false },
      { exp: '2⁰', weight: '1', bit: '0', on: false }
    ];

    for (var i = 0; i < bits.length; i++) {
      var b = bits[i];
      var x = 20 + i * 86;
      var cx = x + 39;
      var cardFill = b.on ? 'var(--primary-soft)' : 'var(--surface-muted)';
      var cardStroke = b.on ? 'var(--primary)' : 'var(--border-strong)';
      var weightInk = b.on ? 'var(--primary-ink)' : 'var(--ink)';
      body += '<rect x="' + x + '" y="60" width="78" height="136" rx="10" fill="' + cardFill + '" stroke="' + cardStroke + '" stroke-width="' + (b.on ? '1.8' : '1.1') + '"/>';
      body += '<rect x="' + (x + 15) + '" y="68" width="48" height="20" rx="5" fill="var(--surface)" stroke="' + cardStroke + '" stroke-width="0.9"/>';
      body += '<text x="' + cx + '" y="82" text-anchor="middle" font-size="10.5" font-weight="700" font-family="var(--font-mono)" fill="var(--ink-muted)">' + esc(b.exp) + '</text>';
      body += '<text x="' + cx + '" y="114" text-anchor="middle" font-size="18" font-weight="700" font-family="var(--font-mono)" fill="' + weightInk + '">' + esc(b.weight) + '</text>';
      body += '<line x1="' + (x + 12) + '" y1="125" x2="' + (x + 66) + '" y2="125" stroke="' + cardStroke + '" stroke-width="1"/>';
      body += '<rect x="' + (x + 17) + '" y="133" width="44" height="30" rx="7" fill="' + (b.on ? 'var(--primary)' : 'var(--surface)') + '" stroke="' + cardStroke + '" stroke-width="1.2"/>';
      body += '<text x="' + cx + '" y="153" text-anchor="middle" font-size="15" font-weight="700" font-family="var(--font-mono)" fill="' + (b.on ? 'var(--on-primary)' : 'var(--ink-muted)') + '">' + esc(b.bit) + '</text>';
      body += '<text x="' + cx + '" y="184" text-anchor="middle" font-size="10" font-weight="700" fill="' + (b.on ? 'var(--primary-ink)' : 'var(--ink-muted)') + '">' + (b.on ? 'ON (+' + b.weight + ')' : 'OFF (0)') + '</text>';
    }

    /* Calculation Strip */
    body += '<rect x="20" y="210" width="680" height="66" rx="10" fill="var(--surface-muted)" stroke="var(--primary)" stroke-width="1.4"/>';
    body += '<text x="36" y="235" font-size="12" font-weight="700" fill="var(--ink)">วิธีคำนวณ 192₁₀ → เลขฐานสอง (เปิดบิตที่มีค่า 1 แล้วนำน้ำหนักมาบวกกัน):</text>';
    body += '<text x="36" y="259" font-size="13" font-weight="700" font-family="var(--font-mono)" fill="var(--primary-ink)">128 (ON) + 64 (ON) + 0 + 0 + 0 + 0 + 0 + 0  =  192</text>';
    body += '<rect x="524" y="222" width="162" height="42" rx="8" fill="var(--success-soft)" stroke="var(--success)" stroke-width="1.5"/>';
    body += '<text x="605" y="248" text-anchor="middle" font-size="15" font-weight="700" font-family="var(--font-mono)" fill="var(--success-ink)">11000000₂</text>';

    /* Common Octet Cheat Cards */
    var presets = [
      { dec: '128', bin: '10000000₂', cidr: '/25', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
      { dec: '192', bin: '11000000₂', cidr: '/26', fill: 'var(--primary-soft)', stroke: 'var(--primary)', ink: 'var(--primary-ink)' },
      { dec: '224', bin: '11100000₂', cidr: '/27', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' },
      { dec: '240', bin: '11110000₂', cidr: '/28', fill: 'var(--success-soft)', stroke: 'var(--success)', ink: 'var(--success-ink)' }
    ];
    for (var p = 0; p < presets.length; p++) {
      var pr = presets[p];
      var px = 20 + p * 172;
      body += '<rect x="' + px + '" y="290" width="164" height="48" rx="8" fill="' + pr.fill + '" stroke="' + pr.stroke + '" stroke-width="1.2"/>';
      body += '<text x="' + (px + 82) + '" y="310" text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--font-mono)" fill="' + pr.ink + '">' + esc(pr.dec + '  (' + pr.cidr + ')') + '</text>';
      body += '<text x="' + (px + 82) + '" y="328" text-anchor="middle" font-size="11" font-weight="600" font-family="var(--font-mono)" fill="var(--ink)">' + esc(pr.bin) + '</text>';
    }

    return svgOpen('0 0 720 360', 'แผนภาพน้ำหนักประจำหลักเลขฐานสอง 8 บิต 128 ถึง 1 และตัวอย่างการแปลง 192 เท่ากับ 11000000') + body + '</svg>';
  }

  /* 14. ipv6-compression: กฎย่อ IPv6 2 ขั้น & ลำดับทดสอบ Ping 4 ขั้น (w09) */
  function renderIpv6Compression() {
    var body = markerDefs('ipv6');
    body += '<rect x="8" y="8" width="704" height="354" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Top: IPv6 Compression 2 Rules */
    body += '<rect x="20" y="18" width="680" height="196" rx="11" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1.2"/>';
    body += '<rect x="32" y="28" width="656" height="24" rx="6" fill="var(--primary-soft)"/>';
    body += '<text x="360" y="44" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--primary-ink)">1. กฎการย่อเลข IPv6 (128-bit • 8 กลุ่มฐานสิบหก) — ย่อได้ 2 ขั้นตอน</text>';

    /* Row 1: Full */
    body += '<rect x="32" y="60" width="122" height="32" rx="6" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="93" y="80" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink)">รูปเต็ม (Full)</text>';
    body += '<rect x="162" y="60" width="526" height="32" rx="6" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="425" y="80" text-anchor="middle" font-size="12" font-weight="700" font-family="var(--font-mono)" fill="var(--ink)">2001:0db8:0000:0000:0000:0000:0000:0001</text>';

    body += '<line x1="425" y1="92" x2="425" y2="107" stroke="var(--amber)" stroke-width="2" marker-end="url(#ipv6-arr-amber)"/>';

    /* Row 2: Rule 1 */
    body += '<rect x="32" y="110" width="122" height="32" rx="6" fill="var(--amber-soft)" stroke="var(--amber)" stroke-width="1.2"/>';
    body += '<text x="93" y="130" text-anchor="middle" font-size="11" font-weight="700" fill="var(--amber-ink)">กฎ 1: ตัด 0 หน้า</text>';
    body += '<rect x="162" y="110" width="526" height="32" rx="6" fill="var(--surface)" stroke="var(--amber)" stroke-width="1.2"/>';
    body += '<text x="425" y="130" text-anchor="middle" font-size="12" font-weight="700" font-family="var(--font-mono)" fill="var(--amber-ink)">2001:db8:0:0:0:0:0:1  (ลบเลข 0 นำหน้าทุกกลุ่ม)</text>';

    body += '<line x1="274" y1="142" x2="274" y2="157" stroke="var(--success)" stroke-width="2" marker-end="url(#ipv6-arr-success)"/>';

    /* Row 3: Rule 2 */
    body += '<rect x="32" y="160" width="122" height="42" rx="6" fill="var(--success-soft)" stroke="var(--success)" stroke-width="1.4"/>';
    body += '<text x="93" y="185" text-anchor="middle" font-size="11" font-weight="700" fill="var(--success-ink)">กฎ 2: ยุบด้วย ::</text>';
    body += '<rect x="162" y="160" width="224" height="42" rx="6" fill="var(--success-soft)" stroke="var(--success)" stroke-width="1.8"/>';
    body += '<text x="274" y="186" text-anchor="middle" font-size="15.5" font-weight="700" font-family="var(--font-mono)" fill="var(--success-ink)">2001:db8::1</text>';
    body += '<rect x="396" y="160" width="292" height="42" rx="6" fill="var(--danger-soft)" stroke="var(--danger)" stroke-width="1.2"/>';
    body += '<text x="542" y="177" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--danger-ink)">กฎเหล็ก: ใช้ :: ได้เพียง 1 ครั้งต่อเลข IP</text>';
    body += '<text x="542" y="194" text-anchor="middle" font-size="10" fill="var(--ink)">เลือกยุบช่วง :0000: ที่ต่อเนื่องยาวที่สุดเท่านั้น</text>';

    /* Bottom: 4-Step Near-to-Far Ping Test */
    body += '<rect x="20" y="224" width="680" height="126" rx="11" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1.2"/>';
    body += '<text x="36" y="246" font-size="12" font-weight="700" fill="var(--ink)">2. ลำดับทดสอบเครือข่าย CLI จากใกล้ไปไกล (Near-to-Far Ping 4 ขั้นตอน)</text>';

    var steps = [
      { x: 34, num: '1. Loopback', cmd: '127.0.0.1', sub: 'ตรวจ TCP/IP ในเครื่อง', fill: 'var(--primary-soft)', stroke: 'var(--primary)', ink: 'var(--primary-ink)' },
      { x: 202, num: '2. Local IP', cmd: '192.168.10.x', sub: 'ตรวจการ์ดแลน (NIC)', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
      { x: 370, num: '3. Gateway', cmd: '192.168.10.1', sub: 'ตรวจสาย LAN/เราเตอร์', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' },
      { x: 538, num: '4. Internet', cmd: '8.8.8.8', sub: 'ตรวจออก WAN / DNS', fill: 'var(--success-soft)', stroke: 'var(--success)', ink: 'var(--success-ink)' }
    ];

    for (var i = 0; i < steps.length; i++) {
      var st = steps[i];
      body += '<rect x="' + st.x + '" y="258" width="148" height="80" rx="9" fill="var(--surface)" stroke="' + st.stroke + '" stroke-width="1.5"/>';
      body += '<rect x="' + (st.x + 8) + '" y="266" width="132" height="20" rx="5" fill="' + st.fill + '"/>';
      body += '<text x="' + (st.x + 74) + '" y="280" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + st.ink + '">' + esc(st.num) + '</text>';
      body += '<text x="' + (st.x + 74) + '" y="306" text-anchor="middle" font-size="12" font-weight="700" font-family="var(--font-mono)" fill="var(--ink)">' + esc(st.cmd) + '</text>';
      body += '<text x="' + (st.x + 74) + '" y="326" text-anchor="middle" font-size="10" fill="var(--ink-muted)">' + esc(st.sub) + '</text>';
      if (i < steps.length - 1) {
        body += '<line x1="' + (st.x + 150) + '" y1="298" x2="' + (steps[i + 1].x - 4) + '" y2="298" stroke="var(--primary)" stroke-width="2" marker-end="url(#ipv6-arr-primary)"/>';
      }
    }

    return svgOpen('0 0 720 370', 'แผนภาพกฎการย่อเลข IPv6 สองขั้นตอนและลำดับทดสอบคำสั่ง Ping จากใกล้ไปไกล 4 ขั้นตอน') + body + '</svg>';
  }

  /* 15. subnet-troubleshoot-flow: ตารางเร็ว CIDR (/24-/28) & บันไดแก้ปัญหา L1->L7 (w10) */
  function renderSubnetTroubleshootFlow() {
    var body = markerDefs('ts');
    body += '<rect x="8" y="8" width="704" height="354" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Left Panel: CIDR Quick Reference */
    body += '<rect x="20" y="20" width="332" height="290" rx="11" fill="var(--surface-muted)" stroke="var(--primary)" stroke-width="1.5"/>';
    body += '<rect x="32" y="30" width="308" height="26" rx="6" fill="var(--primary-soft)"/>';
    body += '<text x="186" y="47" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--primary-ink)">1. ตารางเร็ว CIDR (/24 – /28)</text>';

    body += '<rect x="32" y="64" width="308" height="24" rx="5" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="64" y="80" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink-muted)">CIDR</text>';
    body += '<text x="134" y="80" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink-muted)">Mask (.x)</text>';
    body += '<text x="206" y="80" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink-muted)">Block</text>';
    body += '<text x="288" y="80" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink-muted)">Usable</text>';

    var cidrs = [
      { p: '/24', m: '.0', b: '256', u: '254 เครื่อง' },
      { p: '/25', m: '.128', b: '128', u: '126 เครื่อง' },
      { p: '/26', m: '.192', b: '64', u: '62 เครื่อง' },
      { p: '/27', m: '.224', b: '32', u: '30 เครื่อง' },
      { p: '/28', m: '.240', b: '16', u: '14 เครื่อง' }
    ];
    for (var i = 0; i < cidrs.length; i++) {
      var c = cidrs[i];
      var ry = 94 + i * 33;
      body += '<rect x="32" y="' + ry + '" width="308" height="27" rx="5" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="0.9"/>';
      body += '<text x="64" y="' + (ry + 18) + '" text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--font-mono)" fill="var(--primary-ink)">' + esc(c.p) + '</text>';
      body += '<text x="134" y="' + (ry + 18) + '" text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--font-mono)" fill="var(--ink)">' + esc(c.m) + '</text>';
      body += '<text x="206" y="' + (ry + 18) + '" text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--font-mono)" fill="var(--accent-ink)">' + esc(c.b) + '</text>';
      body += '<text x="288" y="' + (ry + 18) + '" text-anchor="middle" font-size="11" font-weight="700" fill="var(--success-ink)">' + esc(c.u) + '</text>';
    }

    body += '<rect x="32" y="266" width="308" height="32" rx="7" fill="var(--amber-soft)" stroke="var(--amber)" stroke-width="1.1"/>';
    body += '<text x="186" y="286" text-anchor="middle" font-size="11" font-weight="700" fill="var(--amber-ink)">Block = 256 − Mask  |  Usable = 2ʰ − 2</text>';

    /* Right Panel: L1 -> L7 Helpdesk Ladder */
    body += '<rect x="366" y="20" width="334" height="290" rx="11" fill="var(--surface-muted)" stroke="var(--accent)" stroke-width="1.5"/>';
    body += '<rect x="378" y="30" width="310" height="26" rx="6" fill="var(--accent-soft)"/>';
    body += '<text x="533" y="47" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--accent-ink)">2. บันไดตรวจแก้ปัญหา Helpdesk (L1 → L7)</text>';

    var ladder = [
      { tag: 'ขั้น 1 • L1 Physical', desc: 'เช็กสาย UTP / ปลั๊กหลวม / ไฟ Link LED', fill: 'var(--danger-soft)', stroke: 'var(--danger)', ink: 'var(--danger-ink)' },
      { tag: 'ขั้น 2 • L2 Data Link', desc: 'เช็ก Switch Port / MAC / VLAN / arp -a', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' },
      { tag: 'ขั้น 3 • L3 Network', desc: 'เช็ก IP, Mask, Gateway (ipconfig / ping GW)', fill: 'var(--primary-soft)', stroke: 'var(--primary)', ink: 'var(--primary-ink)' },
      { tag: 'ขั้น 4 • L7 DNS / App', desc: 'เช็ก DNS (nslookup) / Firewall / เว็บปลายทาง', fill: 'var(--success-soft)', stroke: 'var(--success)', ink: 'var(--success-ink)' }
    ];
    for (var j = 0; j < ladder.length; j++) {
      var ld = ladder[j];
      var ly = 64 + j * 61;
      body += '<rect x="378" y="' + ly + '" width="310" height="48" rx="8" fill="var(--surface)" stroke="' + ld.stroke + '" stroke-width="1.4"/>';
      body += '<rect x="386" y="' + (ly + 5) + '" width="144" height="19" rx="5" fill="' + ld.fill + '"/>';
      body += '<text x="458" y="' + (ly + 18) + '" text-anchor="middle" font-size="10" font-weight="700" fill="' + ld.ink + '">' + esc(ld.tag) + '</text>';
      body += '<text x="388" y="' + (ly + 39) + '" font-size="10.5" font-weight="600" fill="var(--ink)">' + esc(ld.desc) + '</text>';
      if (j < ladder.length - 1) {
        body += '<line x1="533" y1="' + (ly + 48) + '" x2="533" y2="' + (ly + 59) + '" stroke="var(--accent)" stroke-width="2" marker-end="url(#ts-arr-accent)"/>';
      }
    }

    body += '<rect x="20" y="320" width="680" height="30" rx="8" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="360" y="339" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink)">หลักปฏิบัติ Helpdesk: ตรวจไล่จากชั้น L1 (สาย/ไฟ) ขึ้น L7 เสมอ เพื่อแยกสาเหตุได้แม่นยำไม่เดาสุ่ม</text>';

    return svgOpen('0 0 720 370', 'แผนภาพตารางอ้างอิง CIDR ตั้งแต่ /24 ถึง /28 และบันไดตรวจแก้ปัญหาเครือข่าย L1 ถึง L7') + body + '</svg>';
  }

  /* 16. linux-chmod-ntfs: Linux chmod 755 & Windows NTFS vs Share (w12) */
  function renderLinuxChmodNtfs() {
    var body = markerDefs('perm');
    body += '<rect x="8" y="8" width="704" height="354" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Top: Linux chmod 755 */
    body += '<rect x="20" y="18" width="680" height="190" rx="11" fill="var(--surface-muted)" stroke="var(--primary)" stroke-width="1.4"/>';
    body += '<text x="34" y="40" font-size="12" font-weight="700" fill="var(--primary-ink)">1. Linux Permission: เลขฐานแปด (chmod 755 → rwxr-xr-x)</text>';

    /* Weight legend pills */
    var weights = [
      { x: 430, txt: 'r = 4 (Read)', fill: 'var(--primary-soft)', ink: 'var(--primary-ink)' },
      { x: 518, txt: 'w = 2 (Write)', fill: 'var(--accent-soft)', ink: 'var(--accent-ink)' },
      { x: 608, txt: 'x = 1 (Exec)', fill: 'var(--amber-soft)', ink: 'var(--amber-ink)' }
    ];
    for (var w = 0; w < weights.length; w++) {
      body += '<rect x="' + weights[w].x + '" y="24" width="82" height="22" rx="5" fill="' + weights[w].fill + '"/>';
      body += '<text x="' + (weights[w].x + 41) + '" y="39" text-anchor="middle" font-size="10" font-weight="700" fill="' + weights[w].ink + '">' + esc(weights[w].txt) + '</text>';
    }

    var groups = [
      { x: 34, title: 'Owner (เจ้าของไฟล์)', num: '7', sym: 'r w x', calc: '4 + 2 + 1 = 7', desc: 'อ่าน • เขียน • รัน', fill: 'var(--primary-soft)', stroke: 'var(--primary)', ink: 'var(--primary-ink)' },
      { x: 257, title: 'Group (กลุ่มผู้ใช้)', num: '5', sym: 'r - x', calc: '4 + 0 + 1 = 5', desc: 'อ่าน • รัน (ห้ามแก้)', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
      { x: 480, title: 'Others (ผู้ใช้อื่น)', num: '5', sym: 'r - x', calc: '4 + 0 + 1 = 5', desc: 'อ่าน • รัน (ห้ามแก้)', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' }
    ];
    for (var g = 0; g < groups.length; g++) {
      var gr = groups[g];
      body += '<rect x="' + gr.x + '" y="56" width="206" height="104" rx="9" fill="var(--surface)" stroke="' + gr.stroke + '" stroke-width="1.5"/>';
      body += '<rect x="' + (gr.x + 10) + '" y="64" width="186" height="22" rx="5" fill="' + gr.fill + '"/>';
      body += '<text x="' + (gr.x + 103) + '" y="79" text-anchor="middle" font-size="11" font-weight="700" fill="' + gr.ink + '">' + esc(gr.title) + '</text>';
      body += '<text x="' + (gr.x + 44) + '" y="116" text-anchor="middle" font-size="24" font-weight="700" font-family="var(--font-mono)" fill="' + gr.ink + '">' + esc(gr.num) + '</text>';
      body += '<text x="' + (gr.x + 132) + '" y="112" text-anchor="middle" font-size="14" font-weight="700" font-family="var(--font-mono)" fill="var(--ink)">' + esc(gr.sym) + '</text>';
      body += '<text x="' + (gr.x + 132) + '" y="128" text-anchor="middle" font-size="10.5" font-weight="600" font-family="var(--font-mono)" fill="var(--ink-muted)">' + esc(gr.calc) + '</text>';
      body += '<text x="' + (gr.x + 103) + '" y="150" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--ink-muted)">' + esc(gr.desc) + '</text>';
    }

    body += '<rect x="34" y="168" width="652" height="28" rx="6" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="360" y="186" text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--font-mono)" fill="var(--ink)">$ chmod 755 backup.sh   →   -rwxr-xr-x   (ตำแหน่งแรก "-" = ไฟล์, "d" = โฟลเดอร์)</text>';

    /* Bottom: Windows NTFS vs Share */
    body += '<rect x="20" y="218" width="680" height="132" rx="11" fill="var(--surface-muted)" stroke="var(--accent)" stroke-width="1.4"/>';
    body += '<text x="34" y="240" font-size="12" font-weight="700" fill="var(--accent-ink)">2. Windows Server: กฎรวมสิทธิ์ Share + NTFS (Most Restrictive Wins — ฝั่งจำกัดกว่าชนะ)</text>';

    /* Share Box */
    body += '<rect x="34" y="252" width="184" height="84" rx="9" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.5"/>';
    body += '<text x="126" y="274" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--accent-ink)">Share Permission</text>';
    body += '<text x="126" y="292" text-anchor="middle" font-size="10" fill="var(--ink-muted)">สิทธิ์เข้าถึงผ่านเครือข่าย</text>';
    body += '<rect x="52" y="302" width="148" height="24" rx="5" fill="var(--accent-soft)"/>';
    body += '<text x="126" y="318" text-anchor="middle" font-size="11" font-weight="700" fill="var(--accent-ink)">Change (แก้ไขได้)</text>';

    body += '<text x="234" y="300" text-anchor="middle" font-size="20" font-weight="700" fill="var(--ink-muted)">+</text>';

    /* NTFS Box */
    body += '<rect x="250" y="252" width="184" height="84" rx="9" fill="var(--surface)" stroke="var(--primary)" stroke-width="1.5"/>';
    body += '<text x="342" y="274" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--primary-ink)">NTFS Permission</text>';
    body += '<text x="342" y="292" text-anchor="middle" font-size="10" fill="var(--ink-muted)">สิทธิ์ละเอียดระดับไฟล์/ดิสก์</text>';
    body += '<rect x="268" y="302" width="148" height="24" rx="5" fill="var(--primary-soft)"/>';
    body += '<text x="342" y="318" text-anchor="middle" font-size="11" font-weight="700" fill="var(--primary-ink)">Read (อ่านอย่างเดียว)</text>';

    body += '<line x1="440" y1="294" x2="472" y2="294" stroke="var(--danger)" stroke-width="2.5" marker-end="url(#perm-arr-danger)"/>';

    /* Effective Result Box */
    body += '<rect x="478" y="252" width="208" height="84" rx="9" fill="var(--danger-soft)" stroke="var(--danger)" stroke-width="1.8"/>';
    body += '<text x="582" y="274" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--danger-ink)">Effective Permission</text>';
    body += '<text x="582" y="298" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">ผลลัพธ์จริง: Read เท่านั้น!</text>';
    body += '<text x="582" y="320" text-anchor="middle" font-size="10" font-weight="700" fill="var(--danger-ink)">ฝั่งที่จำกัดสิทธิ์กว่าชนะ (Deny ชนะ Allow)</text>';

    return svgOpen('0 0 720 370', 'แผนภาพสิทธิ์ไฟล์ Linux chmod 755 และกฎรวมสิทธิ์ Windows NTFS กับ Share Permission') + body + '</svg>';
  }

  /* 17. dns-resolution-flow: Recursive DNS Lookup & DNS Records (w13) */
  function renderDnsResolutionFlow() {
    var body = markerDefs('dns');
    body += '<rect x="8" y="8" width="704" height="354" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Top: Recursive DNS Lookup Flow */
    body += '<rect x="20" y="18" width="680" height="212" rx="11" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1.2"/>';
    body += '<text x="360" y="38" text-anchor="middle" font-size="12" font-weight="700" fill="var(--primary-ink)">1. ลำดับการค้นหาชื่อโดเมนแบบ Recursive DNS Lookup (แปลงชื่อ → IP Address)</text>';

    /* Client */
    body += '<rect x="34" y="102" width="124" height="72" rx="9" fill="var(--surface)" stroke="var(--accent)" stroke-width="1.6"/>';
    body += '<text x="96" y="124" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent-ink)">Client (PC)</text>';
    body += '<text x="96" y="143" text-anchor="middle" font-size="10" font-family="var(--font-mono)" fill="var(--ink)">www.lanna.ac.th</text>';
    body += '<text x="96" y="160" text-anchor="middle" font-size="10" fill="var(--ink-muted)">UDP Port 53</text>';

    /* Resolver */
    body += '<rect x="242" y="102" width="154" height="72" rx="9" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="1.8"/>';
    body += '<text x="319" y="124" text-anchor="middle" font-size="12" font-weight="700" fill="var(--primary-ink)">DNS Resolver</text>';
    body += '<text x="319" y="143" text-anchor="middle" font-size="10.5" fill="var(--ink)">ISP / Local Cache</text>';
    body += '<text x="319" y="160" text-anchor="middle" font-size="10" fill="var(--ink-muted)">ไล่สอบถามแทน Client</text>';

    /* Client <-> Resolver arrows */
    body += '<line x1="158" y1="124" x2="236" y2="124" stroke="var(--accent)" stroke-width="2.2" marker-end="url(#dns-arr-accent)"/>';
    body += '<text x="199" y="117" text-anchor="middle" font-size="10" font-weight="700" fill="var(--accent-ink)">① Query ชื่อ</text>';
    body += '<line x1="242" y1="154" x2="164" y2="154" stroke="var(--success)" stroke-width="2.2" marker-end="url(#dns-arr-success)"/>';
    body += '<text x="201" y="170" text-anchor="middle" font-size="10" font-weight="700" fill="var(--success-ink)">⑤ IP + Cache</text>';

    /* 3 Hierarchy Servers */
    var servers = [
      { y: 50, title: '1. Root Server (.)', sub: 'ตอบพิกัด .th TLD Server', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)', step: '② ถาม Root', arr: 'dns-arr-amber', ly1: 112, ly2: 73 },
      { y: 113, title: '2. TLD Server (.th)', sub: 'ตอบพิกัด Authoritative DNS', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)', step: '③ ถาม .th', arr: 'dns-arr-accent', ly1: 138, ly2: 138 },
      { y: 176, title: '3. Authoritative DNS', sub: 'ตอบ IP จริง 203.154.x.x', fill: 'var(--success-soft)', stroke: 'var(--success)', ink: 'var(--success-ink)', step: '④ ได้ IP จริง', arr: 'dns-arr-success', ly1: 164, ly2: 199 }
    ];
    for (var i = 0; i < servers.length; i++) {
      var sv = servers[i];
      body += '<line x1="398" y1="' + sv.ly1 + '" x2="492" y2="' + sv.ly2 + '" stroke="' + sv.stroke + '" stroke-width="2" marker-end="url(#' + sv.arr + ')"/>';
      body += '<text x="444" y="' + ((sv.ly1 + sv.ly2) / 2 - 4) + '" text-anchor="middle" font-size="10" font-weight="700" fill="' + sv.ink + '">' + esc(sv.step) + '</text>';
      body += '<rect x="498" y="' + sv.y + '" width="188" height="46" rx="8" fill="var(--surface)" stroke="' + sv.stroke + '" stroke-width="1.5"/>';
      body += '<rect x="506" y="' + (sv.y + 6) + '" width="172" height="18" rx="4" fill="' + sv.fill + '"/>';
      body += '<text x="592" y="' + (sv.y + 19) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + sv.ink + '">' + esc(sv.title) + '</text>';
      body += '<text x="592" y="' + (sv.y + 38) + '" text-anchor="middle" font-size="10" fill="var(--ink-muted)">' + esc(sv.sub) + '</text>';
    }

    /* Bottom: 5 DNS Record Badges */
    body += '<rect x="20" y="240" width="680" height="110" rx="11" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1.2"/>';
    body += '<text x="34" y="261" font-size="12" font-weight="700" fill="var(--ink)">2. ประเภท DNS Resource Records ที่ต้องรู้จักในงานเครือข่าย</text>';

    var recs = [
      { code: 'A', role: 'ชี้ IPv4 (32-bit)', ex: 'web → 203.x.x.x', fill: 'var(--primary-soft)', stroke: 'var(--primary)', ink: 'var(--primary-ink)' },
      { code: 'AAAA', role: 'ชี้ IPv6 (128-bit)', ex: 'web → 2001:db8::1', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
      { code: 'CNAME', role: 'ชื่อเล่น (Alias)', ex: 'www → โดเมนหลัก', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' },
      { code: 'MX', role: 'Mail Server', ex: 'ชี้เซิร์ฟเวอร์อีเมล', fill: 'var(--success-soft)', stroke: 'var(--success)', ink: 'var(--success-ink)' },
      { code: 'PTR', role: 'Reverse DNS', ex: 'IP → ชื่อโดเมน', fill: 'var(--danger-soft)', stroke: 'var(--danger)', ink: 'var(--danger-ink)' }
    ];
    for (var r = 0; r < recs.length; r++) {
      var rc = recs[r];
      var rx = 34 + r * 132;
      body += '<rect x="' + rx + '" y="272" width="124" height="68" rx="8" fill="var(--surface)" stroke="' + rc.stroke + '" stroke-width="1.4"/>';
      body += '<rect x="' + (rx + 10) + '" y="280" width="104" height="20" rx="5" fill="' + rc.fill + '"/>';
      body += '<text x="' + (rx + 62) + '" y="294" text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--font-mono)" fill="' + rc.ink + '">' + esc(rc.code) + '</text>';
      body += '<text x="' + (rx + 62) + '" y="315" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">' + esc(rc.role) + '</text>';
      body += '<text x="' + (rx + 62) + '" y="331" text-anchor="middle" font-size="9.5" fill="var(--ink-muted)">' + esc(rc.ex) + '</text>';
    }

    return svgOpen('0 0 720 370', 'แผนภาพกระบวนการค้นหาชื่อโดเมนแบบ Recursive DNS และประเภท DNS Record หลัก A AAAA CNAME MX PTR') + body + '</svg>';
  }

  /* 18. soho-rack-topology: โครงสร้าง SOHO, ตู้ Rack 19" 1U/2U & ไฟสถานะ Packet Tracer (w14) */
  function renderSohoRackTopology() {
    var body = markerDefs('soho');
    body += '<rect x="8" y="8" width="704" height="360" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Top: SOHO Office Topology */
    body += '<rect x="20" y="18" width="680" height="118" rx="11" fill="var(--surface-muted)" stroke="var(--primary)" stroke-width="1.4"/>';
    body += '<text x="34" y="38" font-size="12" font-weight="700" fill="var(--primary-ink)">1. โครงสร้างเครือข่ายสำนักงานขนาดเล็ก (SOHO Office Topology)</text>';

    var nodes = [
      { x: 34, w: 102, title: 'ISP / Fiber', sub: 'WAN Internet', stroke: 'var(--ink-muted)', fill: 'var(--surface)' },
      { x: 162, w: 116, title: 'Router / FW', sub: 'NAT • DHCP • ACL', stroke: 'var(--amber)', fill: 'var(--amber-soft)' },
      { x: 304, w: 118, title: 'Core Switch', sub: 'VLAN 10 / 20 / 30', stroke: 'var(--primary)', fill: 'var(--primary-soft)' }
    ];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      body += '<rect x="' + n.x + '" y="52" width="' + n.w + '" height="68" rx="9" fill="' + n.fill + '" stroke="' + n.stroke + '" stroke-width="1.6"/>';
      body += '<text x="' + (n.x + n.w / 2) + '" y="82" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink)">' + esc(n.title) + '</text>';
      body += '<text x="' + (n.x + n.w / 2) + '" y="101" text-anchor="middle" font-size="9.5" fill="var(--ink-muted)">' + esc(n.sub) + '</text>';
      if (i < nodes.length - 1) {
        body += '<line x1="' + (n.x + n.w + 2) + '" y1="86" x2="' + (nodes[i + 1].x - 4) + '" y2="86" stroke="var(--primary)" stroke-width="2" marker-end="url(#soho-arr-primary)"/>';
      }
    }

    /* 3 VLAN Branches */
    var branches = [
      { y: 45, lbl: 'VLAN 10: PC พนักงาน (สาย LAN)', stroke: 'var(--accent)', fill: 'var(--accent-soft)', ink: 'var(--accent-ink)', arr: 'soho-arr-accent' },
      { y: 74, lbl: 'VLAN 20: Access Point (Wi-Fi)', stroke: 'var(--success)', fill: 'var(--success-soft)', ink: 'var(--success-ink)', arr: 'soho-arr-success' },
      { y: 103, lbl: 'VLAN 30: Printer / NAS กลาง', stroke: 'var(--amber)', fill: 'var(--amber-soft)', ink: 'var(--amber-ink)', arr: 'soho-arr-amber' }
    ];
    for (var b = 0; b < branches.length; b++) {
      var br = branches[b];
      body += '<line x1="422" y1="86" x2="472" y2="' + (br.y + 12) + '" stroke="' + br.stroke + '" stroke-width="1.8" marker-end="url(#' + br.arr + ')"/>';
      body += '<rect x="478" y="' + br.y + '" width="208" height="24" rx="6" fill="' + br.fill + '" stroke="' + br.stroke + '" stroke-width="1.1"/>';
      body += '<text x="582" y="' + (br.y + 16) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + br.ink + '">' + esc(br.lbl) + '</text>';
    }

    /* Bottom Left: 19" Rack 1U/2U */
    body += '<rect x="20" y="146" width="346" height="210" rx="11" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1.2"/>';
    body += '<text x="34" y="168" font-size="12" font-weight="700" fill="var(--ink)">2. การจัดตู้ Rack 19 นิ้ว (1U = 1.75 นิ้ว)</text>';
    body += '<rect x="34" y="178" width="318" height="166" rx="8" fill="var(--surface)" stroke="var(--ink-muted)" stroke-width="1.6"/>';

    var rackUnits = [
      { y: 186, h: 24, u: '1U', name: 'Patch Panel (24-Port RJ-45)', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
      { y: 214, h: 22, u: '1U', name: 'Cable Management (รางเก็บสาย)', fill: 'var(--surface-muted)', stroke: 'var(--border-strong)', ink: 'var(--ink-muted)' },
      { y: 240, h: 26, u: '1U', name: 'Core Switch (24-Port PoE)', fill: 'var(--primary-soft)', stroke: 'var(--primary)', ink: 'var(--primary-ink)' },
      { y: 270, h: 26, u: '1U', name: 'Router / Firewall', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' },
      { y: 300, h: 36, u: '2U', name: 'UPS สำรองไฟ (วางล่างสุด รับน้ำหนัก)', fill: 'var(--success-soft)', stroke: 'var(--success)', ink: 'var(--success-ink)' }
    ];
    for (var u = 0; u < rackUnits.length; u++) {
      var ru = rackUnits[u];
      body += '<rect x="46" y="' + ru.y + '" width="294" height="' + ru.h + '" rx="5" fill="' + ru.fill + '" stroke="' + ru.stroke + '" stroke-width="1.2"/>';
      body += '<text x="64" y="' + (ru.y + ru.h / 2 + 4) + '" text-anchor="middle" font-size="10.5" font-weight="700" font-family="var(--font-mono)" fill="' + ru.ink + '">' + esc(ru.u) + '</text>';
      body += '<line x1="82" y1="' + (ru.y + 4) + '" x2="82" y2="' + (ru.y + ru.h - 4) + '" stroke="' + ru.stroke + '" stroke-width="1"/>';
      body += '<text x="92" y="' + (ru.y + ru.h / 2 + 4) + '" font-size="10.5" font-weight="700" fill="var(--ink)">' + esc(ru.name) + '</text>';
    }

    /* Bottom Right: Packet Tracer Link-LED States */
    body += '<rect x="378" y="146" width="322" height="210" rx="11" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1.2"/>';
    body += '<text x="392" y="168" font-size="12" font-weight="700" fill="var(--ink)">3. สถานะไฟ Link LED (Packet Tracer)</text>';

    var leds = [
      { y: 180, dot: '#16A34A', title: 'สีเขียว (Up / Forwarding)', desc: 'สายถูกต้อง พอร์ตเปิด พร้อมรับ-ส่งข้อมูล', stroke: 'var(--success)', ink: 'var(--success-ink)' },
      { y: 232, dot: '#D97706', title: 'สีส้ม (STP / Booting)', desc: 'Switch กำลังตรวจลูป STP (รอ ~30 วิ)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' },
      { y: 284, dot: '#DC2626', title: 'สีแดง (Down / Shutdown)', desc: 'สายผิดชนิด ปลั๊กหลุด หรือพอร์ตถูกปิดอยู่', stroke: 'var(--danger)', ink: 'var(--danger-ink)' }
    ];
    for (var l = 0; l < leds.length; l++) {
      var ld = leds[l];
      body += '<rect x="392" y="' + ld.y + '" width="294" height="44" rx="8" fill="var(--surface)" stroke="' + ld.stroke + '" stroke-width="1.3"/>';
      body += '<circle cx="412" cy="' + (ld.y + 22) + '" r="8" fill="' + ld.dot + '" stroke="var(--border-strong)" stroke-width="1"/>';
      body += '<text x="430" y="' + (ld.y + 18) + '" font-size="11" font-weight="700" fill="' + ld.ink + '">' + esc(ld.title) + '</text>';
      body += '<text x="430" y="' + (ld.y + 34) + '" font-size="10" fill="var(--ink-muted)">' + esc(ld.desc) + '</text>';
    }

    body += '<rect x="392" y="334" width="294" height="16" rx="4" fill="var(--primary-soft)"/>';
    body += '<text x="539" y="346" text-anchor="middle" font-size="10" font-weight="700" font-family="var(--font-mono)" fill="var(--primary-ink)">เปิดพอร์ตเราเตอร์: int g0/0 → no shutdown</text>';

    return svgOpen('0 0 720 376', 'แผนภาพโครงสร้างเครือข่าย SOHO การจัดตู้ Rack 19 นิ้ว และไฟสถานะ Link LED ใน Packet Tracer') + body + '</svg>';
  }

  /* 19. cloud-321-backup: รูปแบบ Cloud (IaaS/PaaS/SaaS) & กลยุทธ์สำรอง 3-2-1 (w16) */
  function renderCloud321Backup() {
    var body = '';
    body += '<rect x="8" y="8" width="704" height="356" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Left Panel: Cloud Service Models */
    body += '<rect x="20" y="20" width="338" height="292" rx="11" fill="var(--surface-muted)" stroke="var(--primary)" stroke-width="1.5"/>';
    body += '<rect x="32" y="30" width="314" height="26" rx="6" fill="var(--primary-soft)"/>';
    body += '<text x="189" y="47" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--primary-ink)">1. รูปแบบบริการ Cloud (IaaS / PaaS / SaaS)</text>';

    var models = [
      { y: 66, code: 'IaaS', name: 'Infrastructure (โครงสร้างพื้นฐาน)', desc: 'เช่า VM, Storage, Network • เราคุม OS + App', ex: 'ตัวอย่าง: AWS EC2, Azure VM', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' },
      { y: 148, code: 'PaaS', name: 'Platform (แพลตฟอร์มพัฒนา)', desc: 'ผู้ให้บริการคุมถึง OS/Runtime • เราเขียนโค้ด', ex: 'ตัวอย่าง: Firebase, App Engine', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
      { y: 230, code: 'SaaS', name: 'Software (ซอฟต์แวร์พร้อมใช้)', desc: 'ผู้ให้บริการดูแลทั้งหมด • เปิดเว็บใช้ได้ทันที', ex: 'ตัวอย่าง: Google Workspace, M365', fill: 'var(--success-soft)', stroke: 'var(--success)', ink: 'var(--success-ink)' }
    ];
    for (var i = 0; i < models.length; i++) {
      var m = models[i];
      body += '<rect x="32" y="' + m.y + '" width="314" height="72" rx="9" fill="var(--surface)" stroke="' + m.stroke + '" stroke-width="1.4"/>';
      body += '<rect x="42" y="' + (m.y + 10) + '" width="54" height="24" rx="6" fill="' + m.fill + '"/>';
      body += '<text x="69" y="' + (m.y + 26) + '" text-anchor="middle" font-size="12" font-weight="700" font-family="var(--font-mono)" fill="' + m.ink + '">' + esc(m.code) + '</text>';
      body += '<text x="104" y="' + (m.y + 26) + '" font-size="11" font-weight="700" fill="var(--ink)">' + esc(m.name) + '</text>';
      body += '<text x="42" y="' + (m.y + 48) + '" font-size="10.5" fill="var(--ink)">' + esc(m.desc) + '</text>';
      body += '<text x="42" y="' + (m.y + 64) + '" font-size="10" font-weight="600" fill="var(--ink-muted)">' + esc(m.ex) + '</text>';
    }

    /* Right Panel: 3-2-1 Backup Strategy */
    body += '<rect x="370" y="20" width="330" height="292" rx="11" fill="var(--surface-muted)" stroke="var(--danger)" stroke-width="1.5"/>';
    body += '<rect x="382" y="30" width="306" height="26" rx="6" fill="var(--danger-soft)"/>';
    body += '<text x="535" y="47" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--danger-ink)">2. กลยุทธ์สำรองข้อมูล 3-2-1 (ต้าน Ransomware)</text>';

    var b321 = [
      { y: 66, num: '3', title: '3 Copies (มีข้อมูลอย่างน้อย 3 ชุด)', d1: 'ไฟล์ต้นฉบับที่ใช้งานอยู่ 1 ชุด', d2: 'บวกไฟล์สำรองอีกอย่างน้อย 2 ชุด', fill: 'var(--primary-soft)', stroke: 'var(--primary)', ink: 'var(--primary-ink)' },
      { y: 148, num: '2', title: '2 Media Types (สื่อต่างกัน 2 ชนิด)', d1: 'เก็บแยกต่างชนิดกัน ลดความเสี่ยงพังพร้อมกัน', d2: 'เช่น NAS / SSD ภายใน + External HDD', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
      { y: 230, num: '1', title: '1 Offsite / Cloud (นอกสถานที่ 1 ชุด)', d1: 'เก็บแยกอาคารหรือขึ้น Cloud แบบ Immutable', d2: 'ตัดขาดจาก LAN ป้องกันไฟไหม้ & Ransomware', fill: 'var(--success-soft)', stroke: 'var(--success)', ink: 'var(--success-ink)' }
    ];
    for (var j = 0; j < b321.length; j++) {
      var bk = b321[j];
      body += '<rect x="382" y="' + bk.y + '" width="306" height="72" rx="9" fill="var(--surface)" stroke="' + bk.stroke + '" stroke-width="1.4"/>';
      body += '<rect x="392" y="' + (bk.y + 12) + '" width="46" height="48" rx="9" fill="' + bk.fill + '" stroke="' + bk.stroke + '" stroke-width="1.4"/>';
      body += '<text x="415" y="' + (bk.y + 44) + '" text-anchor="middle" font-size="22" font-weight="700" font-family="var(--font-mono)" fill="' + bk.ink + '">' + esc(bk.num) + '</text>';
      body += '<text x="450" y="' + (bk.y + 24) + '" font-size="11" font-weight="700" fill="' + bk.ink + '">' + esc(bk.title) + '</text>';
      body += '<text x="450" y="' + (bk.y + 44) + '" font-size="10" fill="var(--ink)">' + esc(bk.d1) + '</text>';
      body += '<text x="450" y="' + (bk.y + 60) + '" font-size="10" fill="var(--ink-muted)">' + esc(bk.d2) + '</text>';
    }

    /* Footer */
    body += '<rect x="20" y="322" width="680" height="30" rx="8" fill="var(--surface-muted)" stroke="var(--border-strong)" stroke-width="1"/>';
    body += '<text x="360" y="341" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--ink)">หัวใจการกู้คืน (DR): สำรองแล้วต้องทดสอบกู้คืน (Restore Test) จริง และต้องมีชุด Offline กันไวรัสเรียกค่าไถ่</text>';

    return svgOpen('0 0 720 372', 'แผนภาพเปรียบเทียบรูปแบบบริการ Cloud IaaS PaaS SaaS และกลยุทธ์สำรองข้อมูล 3-2-1 ป้องกัน Ransomware') + body + '</svg>';
  }

  /* 20. cyberlaw-papa-trends: พ.ร.บ. คอมฯ + จริยธรรม PAPA + เทคโนโลยีอนาคต (w17) */
  function renderCyberlawPapaTrends() {
    var body = '';
    body += '<rect x="8" y="8" width="704" height="360" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1.2"/>';

    /* Top Left: พ.ร.บ. คอมพิวเตอร์ฯ */
    body += '<rect x="20" y="18" width="336" height="224" rx="11" fill="var(--surface-muted)" stroke="var(--danger)" stroke-width="1.5"/>';
    body += '<rect x="32" y="28" width="312" height="26" rx="6" fill="var(--danger-soft)"/>';
    body += '<text x="188" y="45" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--danger-ink)">1. พ.ร.บ. คอมพิวเตอร์ฯ (4 มาตราหลัก)</text>';

    var laws = [
      { code: 'ม.5', desc: 'เข้าถึงระบบคอมพิวเตอร์โดยมิชอบ', pen: 'คุก ≤ 6 ด.' },
      { code: 'ม.7', desc: 'เข้าถึงข้อมูลคอมพิวเตอร์โดยมิชอบ', pen: 'คุก ≤ 2 ปี' },
      { code: 'ม.9', desc: 'แก้ไข/ลบ/ทำให้ข้อมูลผู้อื่นเสียหาย', pen: 'คุก ≤ 5 ปี' },
      { code: 'ม.14', desc: 'นำเข้าข้อมูลเท็จ/บิดเบือน/ลามก', pen: 'คุก ≤ 5 ปี' }
    ];
    for (var i = 0; i < laws.length; i++) {
      var lw = laws[i];
      var ly = 62 + i * 43;
      body += '<rect x="32" y="' + ly + '" width="312" height="36" rx="7" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="1"/>';
      body += '<rect x="40" y="' + (ly + 6) + '" width="44" height="24" rx="5" fill="var(--danger-soft)"/>';
      body += '<text x="62" y="' + (ly + 22) + '" text-anchor="middle" font-size="11" font-weight="700" fill="var(--danger-ink)">' + esc(lw.code) + '</text>';
      body += '<text x="92" y="' + (ly + 22) + '" font-size="10.5" font-weight="600" fill="var(--ink)">' + esc(lw.desc) + '</text>';
      body += '<text x="336" y="' + (ly + 22) + '" text-anchor="end" font-size="10" font-weight="700" fill="var(--danger-ink)">' + esc(lw.pen) + '</text>';
    }

    /* Top Right: PAPA Ethics */
    body += '<rect x="368" y="18" width="332" height="224" rx="11" fill="var(--surface-muted)" stroke="var(--primary)" stroke-width="1.5"/>';
    body += '<rect x="380" y="28" width="308" height="26" rx="6" fill="var(--primary-soft)"/>';
    body += '<text x="534" y="45" text-anchor="middle" font-size="11.5" font-weight="700" fill="var(--primary-ink)">2. จริยธรรมสารสนเทศ PAPA (4 มิติ)</text>';

    var papas = [
      { x: 380, y: 64, ltr: 'P', title: 'Privacy', sub: 'ความเป็นส่วนตัว (PDPA)', fill: 'var(--primary-soft)', stroke: 'var(--primary)', ink: 'var(--primary-ink)' },
      { x: 540, y: 64, ltr: 'A', title: 'Accuracy', sub: 'ความถูกต้องของข้อมูล', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
      { x: 380, y: 152, ltr: 'P', title: 'Property', sub: 'ทรัพย์สินทางปัญญา/ลิขสิทธิ์', fill: 'var(--amber-soft)', stroke: 'var(--amber)', ink: 'var(--amber-ink)' },
      { x: 540, y: 152, ltr: 'A', title: 'Accessibility', sub: 'สิทธิ์เข้าถึงอย่างเป็นธรรม', fill: 'var(--success-soft)', stroke: 'var(--success)', ink: 'var(--success-ink)' }
    ];
    for (var p = 0; p < papas.length; p++) {
      var pp = papas[p];
      body += '<rect x="' + pp.x + '" y="' + pp.y + '" width="148" height="78" rx="9" fill="var(--surface)" stroke="' + pp.stroke + '" stroke-width="1.4"/>';
      body += '<rect x="' + (pp.x + 10) + '" y="' + (pp.y + 10) + '" width="28" height="28" rx="6" fill="' + pp.fill + '"/>';
      body += '<text x="' + (pp.x + 24) + '" y="' + (pp.y + 29) + '" text-anchor="middle" font-size="14" font-weight="700" font-family="var(--font-mono)" fill="' + pp.ink + '">' + esc(pp.ltr) + '</text>';
      body += '<text x="' + (pp.x + 46) + '" y="' + (pp.y + 29) + '" font-size="12" font-weight="700" fill="' + pp.ink + '">' + esc(pp.title) + '</text>';
      body += '<text x="' + (pp.x + 74) + '" y="' + (pp.y + 58) + '" text-anchor="middle" font-size="10.5" fill="var(--ink)">' + esc(pp.sub) + '</text>';
    }

    /* Bottom: Future Network Trends */
    body += '<rect x="20" y="252" width="680" height="104" rx="11" fill="var(--surface-muted)" stroke="var(--accent)" stroke-width="1.4"/>';
    body += '<text x="34" y="273" font-size="12" font-weight="700" fill="var(--accent-ink)">3. แนวโน้มเทคโนโลยีเครือข่ายอนาคต (Future Network Tech)</text>';

    var trends = [
      { x: 34, title: '5G Cellular', d1: 'ความหน่วงต่ำมาก (< 1 ms)', d2: 'รองรับ IoT & Smart City มหาศาล', fill: 'var(--primary-soft)', stroke: 'var(--primary)', ink: 'var(--primary-ink)' },
      { x: 255, title: 'Wi-Fi 7 (802.11be)', d1: 'ช่อง 320 MHz + Multi-Link (MLO)', d2: 'ความเร็วสูงสุดระดับ ~46 Gbps', fill: 'var(--accent-soft)', stroke: 'var(--accent)', ink: 'var(--accent-ink)' },
      { x: 476, title: 'AI Network (AIOps)', d1: 'วิเคราะห์ภัยคุกคามอัตโนมัติ', d2: 'ปรับและซ่อมเส้นทางเอง (Self-Healing)', fill: 'var(--success-soft)', stroke: 'var(--success)', ink: 'var(--success-ink)' }
    ];
    for (var t = 0; t < trends.length; t++) {
      var tr = trends[t];
      body += '<rect x="' + tr.x + '" y="282" width="210" height="64" rx="8" fill="var(--surface)" stroke="' + tr.stroke + '" stroke-width="1.4"/>';
      body += '<rect x="' + (tr.x + 10) + '" y="289" width="190" height="20" rx="5" fill="' + tr.fill + '"/>';
      body += '<text x="' + (tr.x + 105) + '" y="303" text-anchor="middle" font-size="11" font-weight="700" fill="' + tr.ink + '">' + esc(tr.title) + '</text>';
      body += '<text x="' + (tr.x + 105) + '" y="323" text-anchor="middle" font-size="10" fill="var(--ink)">' + esc(tr.d1) + '</text>';
      body += '<text x="' + (tr.x + 105) + '" y="338" text-anchor="middle" font-size="9.5" fill="var(--ink-muted)">' + esc(tr.d2) + '</text>';
    }

    return svgOpen('0 0 720 376', 'แผนภาพสรุป พ.ร.บ. คอมพิวเตอร์ มาตรา 5 7 9 14 จริยธรรม PAPA และเทคโนโลยีเครือข่ายอนาคต 5G Wi-Fi 7 AI Network') + body + '</svg>';
  }

  NetLab.DIAGRAMS = {
    'comm-duplex': {
      id: 'comm-duplex',
      title: 'แผนภาพทิศทางการสื่อสารข้อมูล 3 รูปแบบ (Simplex / Half-Duplex / Full-Duplex)',
      caption: 'เปรียบเทียบทิศทางการรับส่งข้อมูล โดย 1000BASE-T ใช้สายทั้ง 4 คู่รับส่งพร้อมกัน',
      renderSvg: renderCommDuplex
    },
    'network-scope': {
      id: 'network-scope',
      title: 'แผนภาพวงซ้อนขอบเขตเครือข่าย PAN ⊂ LAN ⊂ MAN ⊂ WAN',
      caption: 'จำแนกตามระยะทางครอบคลุม สื่อกลางหลัก และตัวอย่างการใช้งานจริง',
      renderSvg: renderNetworkScope
    },
    'topology-types': {
      id: 'topology-types',
      title: 'แผนภาพโครงสร้างโทโพโลยีเครือข่าย 4 รูปแบบ (Bus / Star / Ring / Mesh)',
      caption: 'ห้องปฏิบัติการและสำนักงานนิยมแบบ Star ผ่าน Switch กลางเพราะดูแลง่ายและทนต่อสายขาดรายเครื่อง',
      renderSvg: renderTopologyTypes
    },
    'osi-7-layers': {
      id: 'osi-7-layers',
      title: 'แผนภาพแบบจำลอง OSI 7 Layers, หน่วยข้อมูล (PDU) และทิศทาง Encapsulation',
      caption: 'ฝั่งส่งเติม Header ลงจาก L7 → L1 และฝั่งรับแกะข้อมูลขึ้นจาก L1 → L7',
      renderSvg: renderOsi7Layers
    },
    't568ab-pinout': {
      id: 't568ab-pinout',
      title: 'แผนภาพรหัสสีสาย UTP หัว RJ-45 ทั้ง 8 พิน มาตรฐาน T568A และ T568B',
      caption: 'หันเขี้ยวทองแดงขึ้น นับพิน 1 จากซ้ายไปขวา — สลับเฉพาะคู่สีส้ม (1–2) กับคู่สีเขียว (3–6)',
      renderSvg: renderT568abPinout
    },
    'tcpip-encapsulation': {
      id: 'tcpip-encapsulation',
      title: 'แผนภาพการห่อหุ้มข้อมูล TCP/IP 4 ชั้น (Data → Segment → Packet → Frame → Bits)',
      caption: 'ทุกชั้นเติม Header กำกับทั้ง Port ปลายทาง, IP ปลายทาง และ MAC + FCS ก่อนส่งเป็นบิต',
      renderSvg: renderTcpipEncapsulation
    },
    'subnet-cidr': {
      id: 'subnet-cidr',
      title: 'แผนภาพการแบ่งเครือข่ายย่อย 192.168.10.0/24 เป็น 4 วงย่อย (/26)',
      caption: 'Block Size = 64 แบ่งได้ 4 แผนก ใช้ได้จริงวงละ 62 เครื่อง (สงวนเลขหัว Network และเลขท้าย Broadcast)',
      renderSvg: renderSubnetCidr
    },
    'dhcp-dora': {
      id: 'dhcp-dora',
      title: 'แผนภาพลำดับขั้นตอน DHCP DORA (Discover → Offer → Request → ACK)',
      caption: 'ทำงานบน UDP Port 67/68 พร้อมระบบต่ออายุสัญญาเช่า T1 (50%) และ T2 (87.5%)',
      renderSvg: renderDhcpDora
    },
    'firewall-dmz': {
      id: 'firewall-dmz',
      title: 'แผนภาพสถาปัตยกรรมความปลอดภัย 3 โซน (WAN / DMZ / Trusted LAN)',
      caption: 'Firewall ใช้ Stateful Inspection + Top-Down ACL เปิดเฉพาะบริการจำเป็นใน DMZ และกัน DMZ → LAN',
      renderSvg: renderFirewallDmz
    },
    'p2p-vs-client-server': {
      id: 'p2p-vs-client-server',
      title: 'แผนภาพเปรียบเทียบสถาปัตยกรรม Peer-to-Peer (P2P) กับ Client-Server',
      caption: 'P2P เหมาะกับกลุ่มงานเล็ก ≤ 10 เครื่อง ส่วน Client-Server รวมศูนย์การคุมสิทธิ์และ Backup สำหรับองค์กร',
      renderSvg: renderP2pVsClientServer
    },
    'network-devices-wifi': {
      id: 'network-devices-wifi',
      title: 'แผนภาพเส้นทางอุปกรณ์เครือข่าย (ISP → Modem → Router → Switch → AP) & ช่องสัญญาณ Wi-Fi',
      caption: 'Switch ทำงานชั้น L2 (MAC), Router ชั้น L3 (IP), และ Wi-Fi 2.4 GHz ควรเลือกช่องไม่ทับซ้อน 1, 6 หรือ 11',
      renderSvg: renderNetworkDevicesWifi
    },
    'vm-network-modes': {
      id: 'vm-network-modes',
      title: 'แผนภาพเปรียบเทียบ 4 โหมดเครือข่ายของ Virtual Machine (Bridged / NAT / Host-Only / Internal)',
      caption: 'เลือกโหมดให้ตรงงาน: Bridged สำหรับ Server ใน LAN, NAT สำหรับออกเน็ต, และ Internal/Host-Only สำหรับแล็บ DHCP/Security',
      renderSvg: renderVmNetworkModes
    },
    'binary-8bit-weights': {
      id: 'binary-8bit-weights',
      title: 'แผนภาพน้ำหนักประจำหลักเลขฐานสอง 8 บิต (128 → 1) ตัวอย่าง 192 = 11000000',
      caption: 'เปิดบิตที่มีค่า 1 แล้วนำน้ำหนักประจำหลักมาบวกกัน: 128 + 64 = 192 (ค่าใน 1 Octet อยู่ในช่วง 0–255)',
      renderSvg: renderBinary8bitWeights
    },
    'ipv6-compression': {
      id: 'ipv6-compression',
      title: 'แผนภาพกฎการย่อเลข IPv6 (2 ขั้นตอน) และลำดับทดสอบ CLI จากใกล้ไปไกล (4 ขั้น)',
      caption: 'ตัดเลข 0 นำหน้าทุกกลุ่มแล้วใช้ :: ยุบกลุ่ม 0000 ยาวสุดได้ 1 ครั้ง • ทดสอบ Ping ไล่จาก 127.0.0.1 → Local IP → Gateway → 8.8.8.8',
      renderSvg: renderIpv6Compression
    },
    'subnet-troubleshoot-flow': {
      id: 'subnet-troubleshoot-flow',
      title: 'แผนภาพตารางอ้างอิง CIDR (/24–/28) และบันไดตรวจแก้ปัญหาเครือข่าย L1 → L7',
      caption: 'ใช้สูตร Block = 256 − Mask และ Usable = 2ʰ − 2 พร้อมแก้ปัญหาหน้างานตามลำดับชั้น L1 สาย/ไฟ → L2 Switch → L3 IP → L7 DNS/App',
      renderSvg: renderSubnetTroubleshootFlow
    },
    'linux-chmod-ntfs': {
      id: 'linux-chmod-ntfs',
      title: 'แผนภาพสิทธิ์ไฟล์ Linux chmod (r=4, w=2, x=1 → 755) และกฎ Windows NTFS vs Share',
      caption: 'Linux รวมเลขฐานแปดแยก Owner/Group/Others • Windows รวมสิทธิ์ Share กับ NTFS โดยยึดฝั่งที่จำกัดสิทธิ์กว่าเสมอ (Most Restrictive Wins)',
      renderSvg: renderLinuxChmodNtfs
    },
    'dns-resolution-flow': {
      id: 'dns-resolution-flow',
      title: 'แผนภาพการทำงานของ Recursive DNS Lookup และประเภท DNS Resource Records',
      caption: 'Resolver ไล่ถาม Root → .th TLD → Authoritative DNS แทนเครื่องลูกข่าย พร้อมสรุป Record หลัก A, AAAA, CNAME, MX และ PTR',
      renderSvg: renderDnsResolutionFlow
    },
    'soho-rack-topology': {
      id: 'soho-rack-topology',
      title: 'แผนภาพโครงสร้างเครือข่าย SOHO, การจัดตู้ Rack 19 นิ้ว (1U/2U) และไฟสถานะ Packet Tracer',
      caption: 'ลำดับเชื่อมต่อ ISP → Router/FW → Core Switch → VLAN/AP/PC การวางอุปกรณ์ 1U/2U ในตู้ Rack และความหมายไฟ Link LED เขียว/ส้ม/แดง',
      renderSvg: renderSohoRackTopology
    },
    'cloud-321-backup': {
      id: 'cloud-321-backup',
      title: 'แผนภาพเปรียบเทียบรูปแบบ Cloud (IaaS / PaaS / SaaS) และกลยุทธ์สำรองข้อมูล 3-2-1',
      caption: 'แยกขอบเขตการดูแลของ Cloud ทั้ง 3 ระดับ และใช้กฎ 3-2-1 (3 ชุด • 2 ชนิดสื่อ • 1 นอกสถานที่) ป้องกัน Ransomware',
      renderSvg: renderCloud321Backup
    },
    'cyberlaw-papa-trends': {
      id: 'cyberlaw-papa-trends',
      title: 'แผนภาพสรุป พ.ร.บ. คอมพิวเตอร์ฯ (ม.5/7/9/14), จริยธรรม PAPA และเทคโนโลยีเครือข่ายอนาคต',
      caption: 'สรุป 4 มาตราหลัก พ.ร.บ. คอมพิวเตอร์ฯ หลักจริยธรรม PAPA และแนวโน้มเครือข่ายยุคใหม่ 5G, Wi-Fi 7 และ AI Network',
      renderSvg: renderCyberlawPapaTrends
    }
  };

  NetLab.renderDiagram = function (id, extraClass) {
    var entry = NetLab.DIAGRAMS && NetLab.DIAGRAMS[id];
    if (!entry || typeof entry.renderSvg !== 'function') {
      return '';
    }
    var safeId = esc(entry.id || id);
    var cls = 'nl-diagram-figure' + (extraClass ? ' ' + esc(extraClass) : '');
    return (
      '<figure class="' + cls + '" data-testid="diagram-' + safeId + '">' +
      '  <div class="nl-diagram-toolbar">' +
      '    <span class="nl-diagram-scroll-hint">เลื่อนดูภาพซ้าย–ขวา</span>' +
      '    <button type="button" class="nl-diagram-zoom-btn" data-diagram-zoom="' + safeId + '" aria-label="ขยายดูแผนภาพ: ' + esc(entry.title) + '">' +
      '      <span class="nl-diagram-zoom-glyph" aria-hidden="true">⤢</span>' +
      '      <span>ขยายภาพ</span>' +
      '    </button>' +
      '  </div>' +
      '  <div class="nl-diagram-canvas" tabindex="0" role="region" aria-label="แผนภาพ: ' + esc(entry.title) + '" data-diagram-canvas-id="' + safeId + '" title="คลิกเพื่อขยายดูแผนภาพ">' + entry.renderSvg() + '</div>' +
      '  <figcaption class="nl-diagram-caption">' +
      '    <strong>' + esc(entry.title) + '</strong>' +
      (entry.caption ? '<span>' + esc(entry.caption) + '</span>' : '') +
      '  </figcaption>' +
      '</figure>'
    );
  };
})(window);
