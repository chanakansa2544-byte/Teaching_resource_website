/* ==========================================================================
   Week 1 Interactive Lab: 5-Component Data Communication Builder
   + Simplex / Half-Duplex / Full-Duplex Animated Signal Flow Simulator & Quiz
   Course: 21900-1005 เครือข่ายคอมพิวเตอร์ (ปวช.1)
   Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};
  NetLab.labs = NetLab.labs || {};

  function escapeHtml(str) {
    if (NetLab && typeof NetLab.escapeHtml === 'function') {
      return NetLab.escapeHtml(str);
    }
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function injectStyles() {
    if (document.getElementById('w01-lab-style')) return;
    var style = document.createElement('style');
    style.id = 'w01-lab-style';
    style.textContent = [
      '.w01-lab { display: flex; flex-direction: column; gap: 16px; color: var(--ink); font-family: var(--font-sans); min-width: 0; }',
      '.w01-tabs { display: flex; flex-wrap: wrap; gap: 8px; }',
      '.w01-tab { min-height: 44px; padding: 10px 18px; border-radius: var(--radius-pill); border: 1px solid var(--border); background: var(--surface); color: var(--ink-muted); font-family: var(--font-sans); font-weight: 600; font-size: 0.94rem; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; transition: background 180ms, color 180ms, border-color 180ms; }',
      '.w01-tab:hover { border-color: var(--primary); color: var(--ink); }',
      '.w01-tab.active { background: var(--primary); color: var(--on-primary); border-color: var(--primary); }',
      '.w01-panel { display: none; }',
      '.w01-panel.active { display: flex; flex-direction: column; gap: 16px; }',
      '.w01-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-xl); padding: 18px; box-shadow: var(--shadow-sm); min-width: 0; }',
      '.w01-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; }',
      '.w01-title { margin: 0; font-size: 1.08rem; font-weight: 700; color: var(--ink); }',
      '.w01-sub { margin: 0 0 12px; font-size: 0.92rem; color: var(--ink-muted); line-height: 1.6; }',
      '.w01-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: var(--radius-pill); font-size: 0.8rem; font-weight: 700; background: var(--primary-soft); color: var(--primary-ink); border: 1px solid var(--border); }',
      '.w01-badge.accent { background: var(--accent-soft); color: var(--accent-ink); }',
      '.w01-badge.amber { background: var(--amber-soft); color: var(--amber-ink); }',
      '.w01-badge.success { background: var(--success-soft); color: var(--success-ink); }',
      '.w01-badge.danger { background: var(--danger-soft); color: var(--danger-ink); }',
      '.w01-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }',
      '.w01-btn { min-height: 44px; padding: 9px 16px; border-radius: var(--radius-lg); border: 1px solid var(--border); background: var(--surface-muted); color: var(--ink); font-family: var(--font-sans); font-size: 0.9rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; transition: transform 180ms var(--ease-out-expo), border-color 180ms; }',
      '.w01-btn:hover { border-color: var(--primary); transform: translateY(-1px); }',
      '.w01-btn.primary { background: var(--primary); color: var(--on-primary); border-color: var(--primary); }',
      '.w01-btn.accent { background: var(--accent); color: #fff; border-color: var(--accent); }',
      '.w01-btn.amber { background: var(--amber); color: #fff; border-color: var(--amber); }',
      '.w01-btn.active { background: var(--accent); color: #fff; border-color: var(--accent); }',
      '.w01-pipeline { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin: 14px 0; }',
      '.w01-node { padding: 12px 10px; border-radius: var(--radius-lg); border: 1px solid var(--border); background: var(--surface-muted); display: flex; flex-direction: column; gap: 6px; min-width: 0; }',
      '.w01-node.ok { border-color: var(--success); background: var(--success-soft); }',
      '.w01-node.err { border-color: var(--danger); background: var(--danger-soft); }',
      '.w01-node-tag { font-family: var(--font-mono); font-size: 0.75rem; font-weight: 700; color: var(--primary-ink); }',
      '.w01-node-name { font-size: 0.92rem; font-weight: 700; color: var(--ink); }',
      '.w01-select { min-height: 40px; width: 100%; min-width: 0; padding: 6px 8px; border-radius: var(--radius-md); border: 1px solid var(--border-strong); background: var(--surface); color: var(--ink); font-family: var(--font-sans); font-size: 0.85rem; font-weight: 600; }',
      '.w01-select:focus { outline: 2px solid var(--focus-ring); outline-offset: 1px; }',
      '.w01-match-pool { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; padding: 12px; border-radius: var(--radius-lg); border: 1px dashed var(--border-strong); background: var(--surface-muted); }',
      '.w01-match-chip { min-height: 42px; padding: 8px 14px; border-radius: var(--radius-pill); border: 1px solid var(--border-strong); background: var(--surface); color: var(--ink); font-family: var(--font-sans); font-size: 0.86rem; font-weight: 600; cursor: pointer; text-align: left; transition: border-color 150ms, background 150ms, opacity 150ms, transform 150ms; }',
      '.w01-match-chip:hover:not(:disabled) { border-color: var(--primary); transform: translateY(-1px); }',
      '.w01-match-chip[aria-pressed="true"] { background: var(--primary); color: var(--on-primary); border-color: var(--primary); box-shadow: 0 0 0 2px var(--focus-ring); }',
      '.w01-match-chip:disabled { opacity: 0.42; cursor: default; text-decoration: line-through; }',
      '.w01-match-drop { min-height: 46px; width: 100%; padding: 8px 10px; border-radius: var(--radius-md); border: 1px dashed var(--border-strong); background: var(--surface); color: var(--ink-subtle); font-family: var(--font-sans); font-size: 0.84rem; font-weight: 600; cursor: pointer; text-align: left; overflow-wrap: anywhere; transition: border-color 150ms, background 150ms; }',
      '.w01-match-drop.is-filled { border-style: solid; border-color: var(--primary); color: var(--ink); }',
      '.w01-match-drop.is-target { border-color: var(--primary); background: var(--primary-soft); color: var(--primary-ink); }',
      '.w01-match-drop:focus-visible, .w01-match-chip:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }',
      '.w01-slot-fb { margin: 4px 0 0; font-size: 0.78rem; line-height: 1.45; color: var(--ink-muted); overflow-wrap: anywhere; }',
      '.w01-feedback { margin-top: 12px; padding: 12px 14px; border-radius: var(--radius-lg); border: 1px solid var(--border); background: var(--surface-muted); color: var(--ink); font-size: 0.9rem; line-height: 1.6; }',
      '.w01-feedback.ok { background: var(--success-soft); border-color: var(--success); color: var(--success-ink); }',
      '.w01-feedback.err { background: var(--danger-soft); border-color: var(--danger); color: var(--danger-ink); }',
      '.w01-feedback.warn { background: var(--amber-soft); border-color: var(--amber); color: var(--amber-ink); }',
      '.w01-stage { display: grid; grid-template-columns: 150px 1fr 150px; gap: 14px; align-items: center; padding: 18px; border-radius: var(--radius-xl); border: 1px solid var(--border); background: var(--surface-muted); margin: 14px 0; min-width: 0; }',
      '.w01-endpoint { padding: 14px 10px; border-radius: var(--radius-lg); border: 1px solid var(--border-strong); background: var(--surface); text-align: center; min-width: 0; }',
      '.w01-endpoint-title { font-weight: 700; font-size: 0.95rem; color: var(--ink); }',
      '.w01-endpoint-role { font-size: 0.78rem; color: var(--primary-ink); margin-top: 4px; font-weight: 600; }',
      '.w01-lanes { display: flex; flex-direction: column; gap: 10px; min-width: 0; }',
      '.w01-lane { position: relative; height: 42px; border-radius: var(--radius-pill); border: 1px dashed var(--border-strong); background: var(--surface); overflow: hidden; display: flex; align-items: center; justify-content: center; }',
      '.w01-lane-label { font-family: var(--font-mono); font-size: 0.74rem; color: var(--ink-subtle); font-weight: 600; z-index: 1; }',
      '.w01-pkt { position: absolute; top: 6px; height: 28px; min-width: 68px; padding: 0 10px; border-radius: var(--radius-pill); font-family: var(--font-mono); font-size: 0.75rem; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; z-index: 2; transition: left 120ms linear; }',
      '.w01-pkt.ab { background: var(--primary); color: var(--on-primary); }',
      '.w01-pkt.ba { background: var(--accent); color: #fff; }',
      '.w01-pkt.col { background: var(--danger); color: #fff; }',
      '.w01-log { background: var(--terminal-bg); color: var(--terminal-ink); border: 1px solid var(--terminal-border); border-radius: var(--radius-lg); padding: 12px; font-family: var(--font-mono); font-size: 0.82rem; line-height: 1.55; max-height: 150px; overflow-y: auto; }',
      '.w01-quiz-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }',
      '.w01-quiz-item { padding: 14px; border-radius: var(--radius-lg); border: 1px solid var(--border); background: var(--surface-muted); display: flex; flex-direction: column; gap: 8px; min-width: 0; }',
      '.w01-quiz-item.ok { border-color: var(--success); background: var(--success-soft); }',
      '.w01-quiz-item.err { border-color: var(--danger); background: var(--danger-soft); }',
      '.w01-quiz-q { font-size: 0.9rem; font-weight: 700; color: var(--ink); line-height: 1.5; }',
      '.w01-quiz-note { font-size: 0.82rem; color: var(--ink-muted); line-height: 1.5; }',
      '@media (max-width: 900px) { .w01-pipeline { grid-template-columns: repeat(2, 1fr); } }',
      '@media (max-width: 768px) { .w01-pipeline { grid-template-columns: 1fr; } .w01-stage { grid-template-columns: 1fr; padding: 12px; } .w01-quiz-grid { grid-template-columns: 1fr; } .w01-card { padding: 14px; } }'
    ].join('\n');
    document.head.appendChild(style);
  }

  var SCENARIOS = [
    {
      id: 's1',
      label: 'เคส 1: ส่งใบงานผ่าน Wi-Fi',
      desc: 'นักศึกษาใช้โน้ตบุ๊กอัปโหลดไฟล์รายงาน (.pdf) ผ่านคลื่น Wi-Fi ของวิทยาลัยเข้าสู่ระบบส่งงาน LMS ด้วยโพรโทคอล HTTPS',
      answers: {
        sender: 'โน้ตบุ๊กของนักศึกษา',
        receiver: 'เซิร์ฟเวอร์ระบบส่งงาน (LMS)',
        message: 'ไฟล์เอกสารรายงาน (.pdf)',
        medium: 'คลื่นวิทยุ Wi-Fi และสาย UTP',
        protocol: 'IEEE 802.11, TCP/IP, HTTPS'
      },
      options: [
        'โน้ตบุ๊กของนักศึกษา',
        'เซิร์ฟเวอร์ระบบส่งงาน (LMS)',
        'ไฟล์เอกสารรายงาน (.pdf)',
        'คลื่นวิทยุ Wi-Fi และสาย UTP',
        'IEEE 802.11, TCP/IP, HTTPS'
      ]
    },
    {
      id: 's2',
      label: 'เคส 2: สั่งพิมพ์งานในห้องแล็บ',
      desc: 'นักศึกษาสั่งพิมพ์เอกสารจากเครื่อง PC ห้องแล็บผ่านสาย LAN (UTP) ไปยังเครื่องพิมพ์เครือข่ายด้วยโพรโทคอล IPP/SMB',
      answers: {
        sender: 'เครื่องคอมพิวเตอร์ PC ของนักศึกษา',
        receiver: 'เครื่องพิมพ์เครือข่าย (Network Printer)',
        message: 'คำสั่งพิมพ์และเนื้อหาเอกสาร',
        medium: 'สายสัญญาณ UTP ผ่านสวิตช์',
        protocol: 'TCP/IP, IPP / SMB Print Protocol'
      },
      options: [
        'เครื่องคอมพิวเตอร์ PC ของนักศึกษา',
        'เครื่องพิมพ์เครือข่าย (Network Printer)',
        'คำสั่งพิมพ์และเนื้อหาเอกสาร',
        'สายสัญญาณ UTP ผ่านสวิตช์',
        'TCP/IP, IPP / SMB Print Protocol'
      ]
    },
    {
      id: 's3',
      label: 'เคส 3: นายสมชายส่งรูปทาง LINE',
      desc: 'นายสมชายใช้คอมพิวเตอร์ตั้งโต๊ะส่งไฟล์ภาพถ่ายกิจกรรมผ่าน Wi-Fi และอินเทอร์เน็ตไปให้เพื่อนทางแอปพลิเคชัน LINE',
      answers: {
        sender: 'คอมพิวเตอร์ตั้งโต๊ะของนายสมชาย',
        receiver: 'อุปกรณ์สมาร์ตโฟน/PC ของเพื่อน',
        message: 'ไฟล์ภาพถ่ายกิจกรรม (.jpg)',
        medium: 'คลื่น Wi-Fi และโครงข่ายอินเทอร์เน็ต',
        protocol: 'TCP/IP, TLS/HTTPS (LINE Protocol)'
      },
      options: [
        'คอมพิวเตอร์ตั้งโต๊ะของนายสมชาย',
        'อุปกรณ์สมาร์ตโฟน/PC ของเพื่อน',
        'ไฟล์ภาพถ่ายกิจกรรม (.jpg)',
        'คลื่น Wi-Fi และโครงข่ายอินเทอร์เน็ต',
        'TCP/IP, TLS/HTTPS (LINE Protocol)'
      ]
    },
    {
      id: 's4',
      label: 'เคส 4: ทดสอบ Ping ไป Gateway',
      desc: 'นักศึกษารันคำสั่ง ping 192.168.1.1 บนเครื่อง PC-ITLab05 ผ่านสาย UTP Cat6 เพื่อส่งแพ็กเก็ต 32 Bytes ไปยังเราเตอร์ห้องแล็บด้วยโพรโทคอล ICMP',
      answers: {
        sender: 'เครื่อง PC-ITLab05 (Command Prompt)',
        receiver: 'เราเตอร์ห้องแล็บ (192.168.1.1)',
        message: 'แพ็กเก็ต Echo Request ขนาด 32 Bytes',
        medium: 'สายสัญญาณ UTP Cat6',
        protocol: 'ICMP / IPv4'
      },
      options: [
        'เครื่อง PC-ITLab05 (Command Prompt)',
        'เราเตอร์ห้องแล็บ (192.168.1.1)',
        'แพ็กเก็ต Echo Request ขนาด 32 Bytes',
        'สายสัญญาณ UTP Cat6',
        'ICMP / IPv4'
      ]
    }
  ];

  var COMP_META = [
    { key: 'sender', tag: '01 • SENDER', name: 'ผู้ส่ง (Sender)', why: 'ต้นทางที่สร้างและส่งข้อมูลเข้าสู่ระบบ' },
    { key: 'message', tag: '02 • MESSAGE', name: 'ข่าวสาร (Message)', why: 'ข้อมูล/ไฟล์/แพ็กเก็ตที่ถูกส่งระหว่างอุปกรณ์' },
    { key: 'medium', tag: '03 • MEDIUM', name: 'สื่อกลาง (Medium)', why: 'สายสัญญาณหรือคลื่นความถี่ที่พาข้อมูลเดินทาง' },
    { key: 'receiver', tag: '04 • RECEIVER', name: 'ผู้รับ (Receiver)', why: 'ปลายทางที่รอรับข้อมูลและนำไปประมวลผล' },
    { key: 'protocol', tag: '05 • PROTOCOL', name: 'โพรโทคอล (Protocol)', why: 'ข้อตกลง/มาตรฐานที่ใช้ควบคุมการรับ-ส่งข้อมูล' }
  ];

  var MODES = {
    simplex: {
      name: 'Simplex (ทางเดียว)',
      roleA: 'ผู้ส่งเท่านั้น (TX Only)',
      roleB: 'ผู้รับเท่านั้น (RX Only)',
      desc: 'สัญญาณเดินทางจาก A → B เพียงทิศทางเดียวตลอดเวลา B ไม่สามารถส่งข้อมูลย้อนกลับมาในช่องสัญญาณเดิมได้ (เช่น โปรเจกเตอร์, วิทยุ, เสียงตามสาย)'
    },
    half: {
      name: 'Half-Duplex (กึ่งสองทาง ผลัดกันส่ง)',
      roleA: 'ส่ง/รับ สลับจังหวะ (TX / RX)',
      roleB: 'ส่ง/รับ สลับจังหวะ (TX / RX)',
      desc: 'ใช้ช่องสัญญาณร่วมกัน 1 ช่อง ทั้ง A และ B ส่งได้แต่ต้องผลัดกันส่งทีละฝั่ง หากส่งสวนทางพร้อมกันจะเกิดการชนกันของสัญญาณ (Collision)'
    },
    full: {
      name: 'Full-Duplex (สองทางพร้อมกัน)',
      roleA: 'ส่งและรับพร้อมกัน (TX + RX)',
      roleB: 'ส่งและรับพร้อมกัน (TX + RX)',
      desc: 'มีช่องสัญญาณส่ง (Tx) และรับ (Rx) แยกอิสระจากกัน ทำให้ A และ B รับ-ส่งข้อมูลสวนทางกันได้ทันทีโดยไม่เกิดการชนกัน (เช่น Gigabit Switch, วิดีโอคอล)'
    }
  };

  var MODE_QUIZ = [
    { id: 'q1', text: '1. จอโปรเจกเตอร์รับสัญญาณภาพจากเครื่องอาจารย์ในห้องแล็บ', ans: 'Simplex', why: 'ภาพไหลจาก PC ไปจอภาพทางเดียว จอโปรเจกเตอร์ไม่ส่งภาพย้อนกลับ' },
    { id: 'q2', text: '2. วิทยุสื่อสาร Walkie-Talkie ของ รปภ. วิทยาลัย', ans: 'Half-Duplex', why: 'สื่อสารได้ทั้ง 2 ฝั่งแต่ต้องกดปุ่มผลัดกันพูดทีละฝั่ง (Over)' },
    { id: 'q3', text: '3. การรับ-ส่งไฟล์ผ่านสาย LAN ที่ต่อกับ Gigabit Switch', ans: 'Full-Duplex', why: 'สาย UTP แยกคู่สายส่ง Tx และรับ Rx จึงส่ง-รับพร้อมกันได้ทันที' },
    { id: 'q4', text: '4. คีย์บอร์ดและเมาส์ส่งคำสั่งการกดปุ่มเข้าเครื่องคอมพิวเตอร์', ans: 'Simplex', why: 'ส่งสัญญาณอินพุตจากคีย์บอร์ด/เมาส์เข้าสู่ซีพียูทางเดียวเท่านั้น' },
    { id: 'q5', text: '5. การสนทนาวิดีโอคอลผ่าน Google Meet / LINE', ans: 'Full-Duplex', why: 'ทั้งสองฝั่งพูดคุยและเห็นภาพโต้ตอบสวนทางกันได้ในเวลาเดียวกัน' },
    { id: 'q6', text: '6. การถ่ายทอดสดเสียงประชาสัมพันธ์ตามสายของวิทยาลัย', ans: 'Simplex', why: 'เสียงส่งจากห้องกระจายเสียงไปลำโพงทางเดียว ผู้ฟังโต้ตอบกลับไม่ได้' }
  ];

  function mount(host, ctx) {
    injectStyles();

    var state = {
      tab: 'components',
      scenIdx: 0,
      picks: {},
      selectedChip: '',
      checkedComp: false,
      mode: 'simplex',
      packets: [],
      nextPktId: 1,
      logs: ['[READY] เลือกรูปแบบทิศทางการสื่อสารแล้วกดปุ่มส่งแพ็กเก็ตเพื่อสังเกตการไหลของสัญญาณ'],
      quizPicks: {},
      quizChecked: false
    };

    var tickTimer = null;

    var root = document.createElement('div');
    root.className = 'w01-lab';
    host.innerHTML = '';
    host.appendChild(root);

    function currentScenario() {
      return SCENARIOS[state.scenIdx];
    }

    function addLog(msg) {
      state.logs.unshift(msg);
      if (state.logs.length > 8) state.logs.pop();
    }

    function stopTickerIfIdle() {
      if (state.packets.length === 0 && tickTimer) {
        global.clearInterval(tickTimer);
        tickTimer = null;
      }
    }

    function ensureTicker() {
      if (tickTimer) return;
      tickTimer = global.setInterval(function () {
        var changed = false;
        var next = [];
        for (var i = 0; i < state.packets.length; i++) {
          var p = state.packets[i];
          changed = true;
          if (p.collided) {
            p.ttl -= 1;
            if (p.ttl > 0) next.push(p);
            continue;
          }
          p.pos += p.dir === 'ab' ? 10 : -10;
          if (p.dir === 'ab' && p.pos >= 86) {
            addLog('[OK] แพ็กเก็ต #' + p.id + ' ถึงปลายทาง Node B สมบูรณ์');
          } else if (p.dir === 'ba' && p.pos <= 2) {
            addLog('[OK] แพ็กเก็ต #' + p.id + ' ถึงปลายทาง Node A สมบูรณ์');
          } else {
            next.push(p);
          }
        }

        if (state.mode === 'half') {
          var ab = null;
          var ba = null;
          for (var j = 0; j < next.length; j++) {
            if (!next[j].collided && next[j].dir === 'ab') ab = next[j];
            if (!next[j].collided && next[j].dir === 'ba') ba = next[j];
          }
          if (ab && ba && Math.abs(ab.pos - ba.pos) <= 18) {
            ab.collided = true;
            ab.ttl = 4;
            ba.collided = true;
            ba.ttl = 4;
            addLog('[COLLISION!] โหมด Half-Duplex ส่งสวนทางกันบนช่องเดียว สัญญาณชนกัน! ต้องหยุดรอแล้วส่งใหม่ทีละฝั่ง');
          }
        }

        state.packets = next;
        if (changed) updateStageDom();
        stopTickerIfIdle();
      }, 130);
    }

    function sendPacket(dir) {
      if (state.mode === 'simplex' && dir === 'ba') {
        addLog('[BLOCKED] โหมด Simplex อนุญาตให้ส่งจาก A → B ทางเดียวเท่านั้น! Node B ไม่สามารถส่งย้อนกลับได้');
        updateStageDom();
        return;
      }
      if (state.mode === 'half') {
        var opp = dir === 'ab' ? 'ba' : 'ab';
        var hasOpp = state.packets.some(function (p) { return !p.collided && p.dir === opp; });
        if (hasOpp) {
          addLog('[WARN] Half-Duplex: ช่องสัญญาณกำลังไม่ว่าง! การส่งสวนทางจะทำให้ข้อมูลชนกัน (Collision)');
        }
      }
      var id = state.nextPktId++;
      state.packets.push({
        id: id,
        dir: dir,
        pos: dir === 'ab' ? 4 : 84,
        collided: false,
        ttl: 0
      });
      addLog('[TX] ส่งแพ็กเก็ต #' + id + ' ทิศทาง ' + (dir === 'ab' ? 'Node A → Node B' : 'Node B → Node A') + ' (' + MODES[state.mode].name + ')');
      ensureTicker();
      updateStageDom();
    }

    function sendBoth() {
      if (state.mode === 'simplex') {
        sendPacket('ab');
        sendPacket('ba');
        return;
      }
      var id1 = state.nextPktId++;
      var id2 = state.nextPktId++;
      state.packets.push({ id: id1, dir: 'ab', pos: 4, collided: false, ttl: 0 });
      state.packets.push({ id: id2, dir: 'ba', pos: 84, collided: false, ttl: 0 });
      if (state.mode === 'half') {
        addLog('[TEST] ทดลองส่งพร้อมกัน A ↔ B ในโหมด Half-Duplex (1 ช่องร่วม)... จับตาดูการชนกัน!');
      } else {
        addLog('[TEST] ส่งพร้อมกัน A ↔ B ในโหมด Full-Duplex แยกช่อง Tx/Rx อิสระ — ผ่านฉลุย 0 Collision!');
      }
      ensureTicker();
      updateStageDom();
    }

    function updateStageDom() {
      var lanesEl = root.querySelector('[data-w01-lanes]');
      var logEl = root.querySelector('[data-w01-log]');
      if (!lanesEl || !logEl) return;

      if (state.mode === 'full') {
        var lane1Pkts = state.packets.filter(function (p) { return p.dir === 'ab'; });
        var lane2Pkts = state.packets.filter(function (p) { return p.dir === 'ba'; });
        lanesEl.innerHTML =
          '<div class="w01-lane"><span class="w01-lane-label">ช่องส่ง Tx (A → B)</span>' +
          lane1Pkts.map(function (p) {
            return '<span class="w01-pkt ab" style="left:' + p.pos + '%">PKT #' + p.id + ' →</span>';
          }).join('') +
          '</div>' +
          '<div class="w01-lane"><span class="w01-lane-label">ช่องรับ Rx (B → A)</span>' +
          lane2Pkts.map(function (p) {
            return '<span class="w01-pkt ba" style="left:' + p.pos + '%">← PKT #' + p.id + '</span>';
          }).join('') +
          '</div>';
      } else {
        var laneLabel = state.mode === 'simplex' ? 'ช่องทางเดียว (A → B เท่านั้น)' : 'ช่องสัญญาณร่วม (ผลัดกันส่ง A ↔ B)';
        lanesEl.innerHTML =
          '<div class="w01-lane"><span class="w01-lane-label">' + escapeHtml(laneLabel) + '</span>' +
          state.packets.map(function (p) {
            var cls = p.collided ? 'col' : (p.dir === 'ab' ? 'ab' : 'ba');
            var txt = p.collided ? 'ชนกัน!' : (p.dir === 'ab' ? 'PKT #' + p.id + ' →' : '← PKT #' + p.id);
            return '<span class="w01-pkt ' + cls + '" style="left:' + p.pos + '%">' + escapeHtml(txt) + '</span>';
          }).join('') +
          '</div>';
      }

      logEl.innerHTML = state.logs.map(function (l) {
        return '<div>' + escapeHtml(l) + '</div>';
      }).join('');
    }

    function render() {
      var scen = currentScenario();
      var compCorrect = 0;
      var usedAnswers = Object.create(null);
      COMP_META.forEach(function (c) {
        if (state.picks[c.key]) {
          usedAnswers[state.picks[c.key]] = true;
          if (state.checkedComp && state.picks[c.key] === scen.answers[c.key]) compCorrect++;
        }
      });
      if (state.selectedChip && usedAnswers[state.selectedChip]) {
        state.selectedChip = '';
      }

      var quizCorrect = 0;
      if (state.quizChecked) {
        MODE_QUIZ.forEach(function (q) {
          if (state.quizPicks[q.id] === q.ans) quizCorrect++;
        });
      }

      var m = MODES[state.mode];

      root.innerHTML =
        '<div class="w01-tabs" role="tablist">' +
          '<button type="button" class="w01-tab' + (state.tab === 'components' ? ' active' : '') + '" data-w01-tab="components">1. จับคู่องค์ประกอบ 5 ประการ</button>' +
          '<button type="button" class="w01-tab' + (state.tab === 'duplex' ? ' active' : '') + '" data-w01-tab="duplex">2. จำลองทิศทาง Simplex / Half / Full-Duplex</button>' +
        '</div>' +

        /* PANEL 1: 5-Component Builder */
        '<div class="w01-panel' + (state.tab === 'components' ? ' active' : '') + '">' +
          '<div class="w01-card">' +
            '<div class="w01-head">' +
              '<h3 class="w01-title">เครื่องมือวิเคราะห์องค์ประกอบ 5 ประการของการสื่อสารข้อมูล</h3>' +
              '<span class="w01-badge">' + (state.checkedComp ? ('คะแนนเคสนี้: ' + compCorrect + '/5') : 'เลือกให้ครบทั้ง 5 ช่อง') + '</span>' +
            '</div>' +
            '<p class="w01-sub">แตะเลือกคำตอบจากคลังด้านล่าง แล้วแตะช่องบทบาทที่ต้องการวาง (แตะช่องที่มีคำตอบอยู่เพื่อนำกลับคลัง)</p>' +
            '<div class="w01-row" style="margin-bottom:12px;">' +
              SCENARIOS.map(function (s, idx) {
                return '<button type="button" class="w01-btn' + (idx === state.scenIdx ? ' active' : '') + '" data-w01-scen="' + idx + '">' + escapeHtml(s.label) + '</button>';
              }).join('') +
            '</div>' +
            '<div class="w01-feedback">' +
              '<strong>สถานการณ์:</strong> ' + escapeHtml(scen.desc) +
            '</div>' +
            '<div class="w01-match-pool" role="group" aria-label="คลังคำตอบองค์ประกอบ 5 ประการ">' +
              scen.options.map(function (opt) {
                var isUsed = Boolean(usedAnswers[opt]);
                var isSelected = state.selectedChip === opt;
                return '<button type="button" class="w01-match-chip" data-w01-chip="' + escapeHtml(opt) + '" aria-pressed="' + (isSelected ? 'true' : 'false') + '"' + (isUsed ? ' disabled' : '') + '>' + escapeHtml(opt) + '</button>';
              }).join('') +
            '</div>' +
            '<div class="w01-pipeline">' +
              COMP_META.map(function (c) {
                var val = state.picks[c.key] || '';
                var isOk = state.checkedComp && val === scen.answers[c.key];
                var cls = state.checkedComp ? (isOk ? ' ok' : ' err') : '';
                var dropCls = 'w01-match-drop' + (val ? ' is-filled' : '') + (!val && state.selectedChip ? ' is-target' : '');
                return '<div class="w01-node' + cls + '">' +
                  '<span class="w01-node-tag">' + escapeHtml(c.tag) + '</span>' +
                  '<span class="w01-node-name">' + escapeHtml(c.name) + '</span>' +
                  '<button type="button" class="' + dropCls + '" data-w01-slot="' + escapeHtml(c.key) + '" aria-label="ช่อง' + escapeHtml(c.name) + '">' +
                    escapeHtml(val || (state.selectedChip ? 'แตะเพื่อวางที่นี่' : 'แตะชิปเพื่อวาง')) +
                  '</button>' +
                  (state.checkedComp ? (
                    '<p class="w01-slot-fb">' +
                      (isOk
                        ? '✓ ถูกต้อง — ' + escapeHtml(c.why)
                        : '✗ เฉลย: ' + escapeHtml(scen.answers[c.key]) + ' (' + escapeHtml(c.why) + ')') +
                    '</p>'
                  ) : '') +
                '</div>';
              }).join('') +
            '</div>' +
            '<div class="w01-row">' +
              '<button type="button" class="w01-btn primary" data-w01-action="check-comp">ตรวจคำตอบทั้ง 5 องค์ประกอบ</button>' +
              '<button type="button" class="w01-btn" data-w01-action="solve-comp">ดูเฉลยเคสนี้</button>' +
              '<button type="button" class="w01-btn" data-w01-action="reset-comp">ล้างคำตอบ</button>' +
            '</div>' +
            (state.checkedComp ? (
              '<div class="w01-feedback ' + (compCorrect === 5 ? 'ok' : 'err') + '">' +
                (compCorrect === 5
                  ? 'เยี่ยมมาก! คุณระบุองค์ประกอบครบทั้ง 5 ประการถูกต้อง 100% ลองเปลี่ยนไปทดสอบเคสถัดไปได้เลย'
                  : 'ถูกต้อง ' + compCorrect + '/5 ช่อง — ช่องกรอบสีแดงยังสลับบทบาทอยู่ ลองทบทวนว่าใครเป็นผู้ส่ง ข้อมูลคืออะไร เดินทางผ่านช่องทางใด และใช้กติกาอะไร') +
              '</div>'
            ) : '') +
          '</div>' +
        '</div>' +

        /* PANEL 2: Duplex Simulator + Quiz */
        '<div class="w01-panel' + (state.tab === 'duplex' ? ' active' : '') + '">' +
          '<div class="w01-card">' +
            '<div class="w01-head">' +
              '<h3 class="w01-title">เครื่องจำลองการไหลของสัญญาณ (Transmission Mode Simulator)</h3>' +
              '<span class="w01-badge accent">' + escapeHtml(m.name) + '</span>' +
            '</div>' +
            '<div class="w01-row" style="margin-bottom:10px;">' +
              '<button type="button" class="w01-btn' + (state.mode === 'simplex' ? ' active' : '') + '" data-w01-mode="simplex">Simplex (ทางเดียว)</button>' +
              '<button type="button" class="w01-btn' + (state.mode === 'half' ? ' active' : '') + '" data-w01-mode="half">Half-Duplex (ผลัดกันส่ง)</button>' +
              '<button type="button" class="w01-btn' + (state.mode === 'full' ? ' active' : '') + '" data-w01-mode="full">Full-Duplex (พร้อมกัน)</button>' +
            '</div>' +
            '<p class="w01-sub">' + escapeHtml(m.desc) + '</p>' +
            '<div class="w01-stage">' +
              '<div class="w01-endpoint">' +
                '<div class="w01-endpoint-title">อุปกรณ์ A (Node A)</div>' +
                '<div class="w01-endpoint-role">' + escapeHtml(m.roleA) + '</div>' +
              '</div>' +
              '<div class="w01-lanes" data-w01-lanes></div>' +
              '<div class="w01-endpoint">' +
                '<div class="w01-endpoint-title">อุปกรณ์ B (Node B)</div>' +
                '<div class="w01-endpoint-role">' + escapeHtml(m.roleB) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="w01-row" style="margin-bottom:12px;">' +
              '<button type="button" class="w01-btn primary" data-w01-send="ab">ส่งข้อมูล A → B</button>' +
              '<button type="button" class="w01-btn accent" data-w01-send="ba">ส่งข้อมูล B → A</button>' +
              '<button type="button" class="w01-btn amber" data-w01-send="both">ส่งพร้อมกัน A ↔ B!</button>' +
              '<button type="button" class="w01-btn" data-w01-action="clear-log">ล้างบันทึก</button>' +
            '</div>' +
            '<div class="w01-log" data-w01-log></div>' +
          '</div>' +

          '<div class="w01-card">' +
            '<div class="w01-head">' +
              '<h3 class="w01-title">แบบฝึกจำแนกทิศทางการสื่อสาร (6 สถานการณ์จากใบงานที่ 1)</h3>' +
              '<span class="w01-badge ' + (state.quizChecked && quizCorrect === 6 ? 'success' : 'amber') + '">' +
                (state.quizChecked ? ('คะแนน: ' + quizCorrect + '/6') : 'ฝึกวิเคราะห์ก่อนส่งใบงาน') +
              '</span>' +
            '</div>' +
            '<div class="w01-quiz-grid">' +
              MODE_QUIZ.map(function (q) {
                var val = state.quizPicks[q.id] || '';
                var cls = state.quizChecked ? (val === q.ans ? ' ok' : ' err') : '';
                return '<div class="w01-quiz-item' + cls + '">' +
                  '<div class="w01-quiz-q">' + escapeHtml(q.text) + '</div>' +
                  '<select class="w01-select" data-w01-quiz="' + escapeHtml(q.id) + '" aria-label="' + escapeHtml(q.text) + '">' +
                    '<option value="">-- เลือกทิศทางการสื่อสาร --</option>' +
                    ['Simplex', 'Half-Duplex', 'Full-Duplex'].map(function (opt) {
                      return '<option value="' + opt + '"' + (val === opt ? ' selected' : '') + '>' + opt + '</option>';
                    }).join('') +
                  '</select>' +
                  (state.quizChecked ? '<div class="w01-quiz-note"><strong>เฉลย: ' + escapeHtml(q.ans) + '</strong> — ' + escapeHtml(q.why) + '</div>' : '') +
                '</div>';
              }).join('') +
            '</div>' +
            '<div class="w01-row" style="margin-top:12px;">' +
              '<button type="button" class="w01-btn primary" data-w01-action="check-quiz">ตรวจผลแบบฝึก 6 ข้อ</button>' +
              '<button type="button" class="w01-btn" data-w01-action="reset-quiz">เริ่มทำใหม่</button>' +
            '</div>' +
          '</div>' +
        '</div>';

      updateStageDom();
    }

    function onClick(e) {
      var tabBtn = e.target.closest('[data-w01-tab]');
      if (tabBtn) {
        state.tab = tabBtn.getAttribute('data-w01-tab');
        render();
        return;
      }

      var scenBtn = e.target.closest('[data-w01-scen]');
      if (scenBtn) {
        state.scenIdx = parseInt(scenBtn.getAttribute('data-w01-scen'), 10);
        state.picks = {};
        state.selectedChip = '';
        state.checkedComp = false;
        render();
        return;
      }

      var chipBtn = e.target.closest('[data-w01-chip]');
      if (chipBtn && !chipBtn.disabled) {
        var chipVal = chipBtn.getAttribute('data-w01-chip') || '';
        state.selectedChip = state.selectedChip === chipVal ? '' : chipVal;
        render();
        return;
      }

      var slotBtn = e.target.closest('[data-w01-slot]');
      if (slotBtn) {
        var slotKey = slotBtn.getAttribute('data-w01-slot');
        if (state.selectedChip) {
          state.picks[slotKey] = state.selectedChip;
          state.selectedChip = '';
          state.checkedComp = false;
        } else if (state.picks[slotKey]) {
          delete state.picks[slotKey];
          state.checkedComp = false;
        }
        render();
        return;
      }

      var modeBtn = e.target.closest('[data-w01-mode]');
      if (modeBtn) {
        state.mode = modeBtn.getAttribute('data-w01-mode');
        state.packets = [];
        stopTickerIfIdle();
        addLog('[MODE] เปลี่ยนเป็นโหมด ' + MODES[state.mode].name);
        render();
        return;
      }

      var sendBtn = e.target.closest('[data-w01-send]');
      if (sendBtn) {
        var dir = sendBtn.getAttribute('data-w01-send');
        if (dir === 'both') sendBoth();
        else sendPacket(dir);
        return;
      }

      var actBtn = e.target.closest('[data-w01-action]');
      if (actBtn) {
        var act = actBtn.getAttribute('data-w01-action');
        if (act === 'check-comp') {
          state.checkedComp = true;
          render();
        } else if (act === 'solve-comp') {
          var ans = currentScenario().answers;
          state.picks = {
            sender: ans.sender,
            receiver: ans.receiver,
            message: ans.message,
            medium: ans.medium,
            protocol: ans.protocol
          };
          state.selectedChip = '';
          state.checkedComp = true;
          render();
        } else if (act === 'reset-comp') {
          state.picks = {};
          state.selectedChip = '';
          state.checkedComp = false;
          render();
        } else if (act === 'clear-log') {
          state.packets = [];
          stopTickerIfIdle();
          state.logs = ['[READY] ล้างบันทึกเรียบร้อย พร้อมทดลองส่งแพ็กเก็ตใหม่'];
          updateStageDom();
        } else if (act === 'check-quiz') {
          state.quizChecked = true;
          render();
        } else if (act === 'reset-quiz') {
          state.quizPicks = {};
          state.quizChecked = false;
          render();
        }
      }
    }

    function onChange(e) {
      var compSel = e.target.closest('[data-w01-comp]');
      if (compSel) {
        state.picks[compSel.getAttribute('data-w01-comp')] = compSel.value;
        state.checkedComp = false;
        return;
      }
      var quizSel = e.target.closest('[data-w01-quiz]');
      if (quizSel) {
        state.quizPicks[quizSel.getAttribute('data-w01-quiz')] = quizSel.value;
        state.quizChecked = false;
      }
    }

    root.addEventListener('click', onClick);
    root.addEventListener('change', onChange);
    render();

    function unmount() {
      if (tickTimer) {
        global.clearInterval(tickTimer);
        tickTimer = null;
      }
      root.removeEventListener('click', onClick);
      root.removeEventListener('change', onChange);
    }

    if (ctx && ctx.signal) {
      ctx.signal.addEventListener('abort', unmount, { once: true });
    }
    return unmount;
  }

  NetLab.labs.w01 = { mount: mount };
})(window);
