/* ==========================================================================
   NetLab 21900-1005 — Teacher Dashboard View (#/teacher) (v3.0.0 Phase 5)
   Full teacher console:
     - Per-class registration summary (สมัครแล้ว X / ทั้งหมด Y) & unclaimed filter
     - Student roster table with claimed_at, completed weeks, and latest score
     - Add / Edit / Delete roster rows with confirmation warnings
     - Release student account RPC (teacher_release_student) with delete warning
     - Class code management (list, open/close toggle, crypto random generator)
     - CSV export with PDPA warning modal + formula-injection neutralization
   NOTE: Real security is enforced by PostgreSQL RLS & SECURITY DEFINER RPCs.
   Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};
  var ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Excludes ambiguous O/0, I/1
  var STUDENT_CODE_RE = /^[A-Za-z0-9]{3,20}$/;
  var TOTAL_WEEKS = 17;

  function esc(str) {
    if (NetLab.escapeHtml) return NetLab.escapeHtml(str);
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function icon(name, cls) {
    return NetLab.icons && NetLab.icons.svg ? NetLab.icons.svg(name, cls) : '';
  }

  function genClassCode(roomKey, len) {
    var length = len || 5;
    var cleanRoom = String(roomKey || 'ROOM').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (!cleanRoom) cleanRoom = 'ROOM';
    var bytes = new Uint8Array(length);
    if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
      global.crypto.getRandomValues(bytes);
    } else {
      throw new Error('เบราว์เซอร์ไม่รองรับการสร้างรหัสสุ่มที่ปลอดภัย');
    }
    var rand = '';
    for (var i = 0; i < bytes.length; i++) {
      rand += ALPHABET[bytes[i] % ALPHABET.length];
    }
    return cleanRoom + '-' + rand;
  }

  function genTempPassword(len) {
    var length = len || 10;
    var pwAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#';
    var bytes = new Uint8Array(length);
    if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
      global.crypto.getRandomValues(bytes);
    } else {
      throw new Error('เบราว์เซอร์ไม่รองรับการสร้างรหัสสุ่มที่ปลอดภัย');
    }
    var out = '';
    for (var i = 0; i < bytes.length; i++) {
      out += pwAlphabet[bytes[i] % pwAlphabet.length];
    }
    return out;
  }

  function csvCell(val) {
    var str = String(val == null ? '' : val);
    // Neutralize CSV formula injection including leading newline or whitespace
    if (/^[\t\r\n]|^\s*[=+\-@]/.test(str)) {
      str = "'" + str;
    }
    return '"' + str.replace(/"/g, '""') + '"';
  }

  function getLocalDateTag() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
  }

  function formatThaiDateTime(iso) {
    if (!iso) return '-';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '-';
    try {
      return d.toLocaleString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return d.toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  function countCompletedWeeks(progressData) {
    if (!progressData || typeof progressData !== 'object' || !progressData.lessons) return 0;
    var practices = NetLab.LAB_PRACTICES || {};
    var completed = 0;
    for (var w = 1; w <= TOTAL_WEEKS; w++) {
      var id = 'w' + (w < 10 ? '0' + w : String(w));
      var l = progressData.lessons[id];
      if (!l || typeof l !== 'object') continue;
      if (l.worksheetPassed === true) {
        completed += 1;
        continue;
      }
      var practice = practices[id];
      var steps = practice && Array.isArray(practice.steps) ? practice.steps : [];
      if (steps.length > 0 && l.checklist && typeof l.checklist === 'object') {
        var allDone = true;
        for (var i = 0; i < steps.length; i++) {
          var sid = steps[i] && steps[i].id;
          if (!sid || l.checklist[sid] !== true) {
            allDone = false;
            break;
          }
        }
        if (allDone) completed += 1;
      }
    }
    return completed;
  }

  function formatScoreText(scoreRow) {
    if (!scoreRow) return '-';
    var label = scoreRow.kind === 'pretest'
      ? (scoreRow.week + ' Pre')
      : (scoreRow.kind === 'posttest'
        ? (scoreRow.week + ' Post')
        : (scoreRow.kind === 'exam' ? 'Final' : scoreRow.week));
    return label + ': ' + scoreRow.score + '/' + scoreRow.max_score;
  }

  function triggerCsvDownload(filename, csvContent) {
    var blob = new global.Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    var url = global.URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    global.setTimeout(function () {
      global.URL.revokeObjectURL(url);
    }, 5000);
  }

  async function safeOptionalRpc(db, fnName, params) {
    if (!db || typeof db.rpc !== 'function') {
      return { data: null, error: null };
    }
    try {
      var res = params !== undefined
        ? await db.rpc(fnName, params)
        : await db.rpc(fnName);
      return res || { data: null, error: null };
    } catch (e) {
      return { data: null, error: null };
    }
  }

  NetLab.renderTeacherView = function (container, ctx) {
    if (!container) return;
    var signal = ctx && ctx.signal;
    var listenerOpts = signal ? { signal: signal } : false;
    var auth = NetLab.auth || {};
    var profile = auth.profile || {};
    var teacherName = profile.full_name || 'ครูผู้สอน';
    var teacherCode = profile.student_code || '-';

    document.title = 'แดชบอร์ดครู | ' + (NetLab.COURSE_META ? NetLab.COURSE_META.code : '21900-1005');

    if (!auth.user || auth.role !== 'teacher') {
      container.innerHTML =
        '<div class="container"><section class="card teacher-shell" data-testid="teacher-denied">' +
        '  <h1>ไม่มีสิทธิ์เข้าถึงหน้านี้</h1>' +
        '  <p>หน้านี้สำหรับบัญชีครูผู้สอนเท่านั้น</p>' +
        '  <a href="#/home" class="btn btn-primary">กลับหน้าหลัก</a>' +
        '</section></div>';
      return;
    }

    var state = {
      loading: true,
      error: '',
      notice: '',
      modalError: '',
      busy: false,
      loadSeq: 0,
      roster: [],
      classCodes: [],
      progressByUser: Object.create(null),
      latestScoreByUser: Object.create(null),
      prepostByUser: Object.create(null),
      selectedAssessWeek: 'w01',
      weeklySettings: Object.create(null),
      filterClass: 'all',
      filterStatus: 'all', // 'all' | 'claimed' | 'unclaimed'
      sortBy: 'code_asc',
      searchQuery: '',
      draftAdd: { code: '', name: '', className: '' },
      draftGenClass: '',
      modal: null // { type: 'edit' | 'delete' | 'release' | 'export', row?: object, draftName?: string, draftClass?: string }
    };

    function getDistinctClasses() {
      var map = Object.create(null);
      for (var i = 0; i < state.roster.length; i++) {
        var r = state.roster[i];
        if (r.role === 'student' && r.class_name) {
          map[r.class_name] = true;
        }
      }
      for (var j = 0; j < state.classCodes.length; j++) {
        var cc = state.classCodes[j];
        if (cc.class_name && cc.class_name.indexOf('STAFF') !== 0) {
          map[cc.class_name] = true;
        }
      }
      return Object.keys(map).sort();
    }

    function getWeeksDoneForRow(r) {
      if (!r || !r.claimed_by) return -1;
      var progRow = state.progressByUser[r.claimed_by];
      return progRow ? countCompletedWeeks(progRow.data) : 0;
    }

    function getFilteredStudents() {
      var q = state.searchQuery.trim().toLowerCase();
      var list = state.roster.filter(function (r) {
        if (r.role !== 'student') return false;
        if (state.filterClass !== 'all' && r.class_name !== state.filterClass) return false;
        var isClaimed = Boolean(r.claimed_by);
        if (state.filterStatus === 'claimed' && !isClaimed) return false;
        if (state.filterStatus === 'unclaimed' && isClaimed) return false;
        if (q) {
          var codeMatch = String(r.student_code || '').toLowerCase().indexOf(q) !== -1;
          var nameMatch = String(r.full_name || '').toLowerCase().indexOf(q) !== -1;
          if (!codeMatch && !nameMatch) return false;
        }
        return true;
      });
      var sortBy = state.sortBy || 'code_asc';
      list.sort(function (a, b) {
        if (sortBy === 'weeks_desc') {
          var diffDesc = getWeeksDoneForRow(b) - getWeeksDoneForRow(a);
          if (diffDesc !== 0) return diffDesc;
        } else if (sortBy === 'weeks_asc') {
          var diffAsc = getWeeksDoneForRow(a) - getWeeksDoneForRow(b);
          if (diffAsc !== 0) return diffAsc;
        } else if (sortBy === 'unclaimed_first') {
          var ac = a.claimed_by ? 1 : 0;
          var bc = b.claimed_by ? 1 : 0;
          if (ac !== bc) return ac - bc;
        } else if (sortBy === 'name_asc') {
          var nmCmp = String(a.full_name || '').localeCompare(String(b.full_name || ''), 'th');
          if (nmCmp !== 0) return nmCmp;
        }
        var clsCmp = String(a.class_name || '').localeCompare(String(b.class_name || ''));
        if (clsCmp !== 0) return clsCmp;
        return String(a.student_code || '').localeCompare(String(b.student_code || ''));
      });
      return list;
    }

    function computeClassStats() {
      var stats = Object.create(null);
      for (var i = 0; i < state.roster.length; i++) {
        var r = state.roster[i];
        if (r.role !== 'student') continue;
        var cls = r.class_name || 'ไม่ระบุห้อง';
        if (!stats[cls]) stats[cls] = { className: cls, total: 0, claimed: 0 };
        stats[cls].total += 1;
        if (r.claimed_by) stats[cls].claimed += 1;
      }
      return Object.keys(stats).sort().map(function (k) { return stats[k]; });
    }

    async function loadDashboardData(clearNotice) {
      if (signal && signal.aborted) return;
      var db = NetLab.db;
      if (!db || typeof db.from !== 'function') {
        state.loading = false;
        state.error = 'ระบบฐานข้อมูลยังไม่พร้อมใช้งาน';
        render();
        return;
      }
      var mySeq = ++state.loadSeq;
      state.loading = true;
      state.error = '';
      if (clearNotice) state.notice = '';
      render();

      try {
        var rpcCalls = [
          db.from('roster').select('student_code, full_name, class_name, role, claimed_by, claimed_at').order('class_name', { ascending: true }).order('student_code', { ascending: true }),
          db.from('class_codes').select('code, class_name, active, created_at').order('class_name', { ascending: true }).order('code', { ascending: true }),
          db.from('progress').select('user_id, data, updated_at'),
          typeof db.rpc === 'function'
            ? db.rpc('teacher_latest_scores')
            : db.from('scores').select('user_id, week, kind, score, max_score, created_at').order('created_at', { ascending: false })
        ];
        if (typeof db.rpc === 'function') {
          rpcCalls.push(safeOptionalRpc(db, 'get_weekly_prepost_status', { p_week: null }));
          rpcCalls.push(safeOptionalRpc(db, 'teacher_weekly_prepost_summary'));
        }
        var results = await Promise.all(rpcCalls);
        if ((signal && signal.aborted) || mySeq !== state.loadSeq) return;

        if (results[0] && results[0].error) throw new Error('ไม่สามารถโหลดรายชื่อนักเรียนได้');
        if (results[1] && results[1].error) throw new Error('ไม่สามารถโหลดรหัสห้องได้');

        state.roster = (results[0] && Array.isArray(results[0].data)) ? results[0].data : [];
        state.classCodes = (results[1] && Array.isArray(results[1].data)) ? results[1].data : [];

        var partialWarnings = [];
        var progMap = Object.create(null);
        if (results[2] && results[2].error) {
          partialWarnings.push('ความก้าวหน้า');
        } else {
          var progRows = (results[2] && Array.isArray(results[2].data)) ? results[2].data : [];
          for (var i = 0; i < progRows.length; i++) {
            if (progRows[i].user_id) progMap[progRows[i].user_id] = progRows[i];
          }
        }
        state.progressByUser = progMap;

        var scoreMap = Object.create(null);
        if (results[3] && results[3].error) {
          partialWarnings.push('คะแนน');
        } else {
          var scoreRows = (results[3] && Array.isArray(results[3].data)) ? results[3].data : [];
          for (var j = 0; j < scoreRows.length; j++) {
            var sr = scoreRows[j];
            if (sr.user_id && !scoreMap[sr.user_id]) {
              scoreMap[sr.user_id] = sr;
            }
          }
        }
        state.latestScoreByUser = scoreMap;

        var wSettings = Object.create(null);
        if (results[4] && !results[4].error && results[4].data && Array.isArray(results[4].data.settings)) {
          for (var si = 0; si < results[4].data.settings.length; si++) {
            var stObj = results[4].data.settings[si];
            if (stObj && stObj.week && (stObj.kind === 'pretest' || stObj.kind === 'posttest')) {
              wSettings[stObj.week + ':' + stObj.kind] = stObj;
            }
          }
        }
        state.weeklySettings = wSettings;

        var ppMap = Object.create(null);
        if (results[5] && !results[5].error && Array.isArray(results[5].data)) {
          for (var pi = 0; pi < results[5].data.length; pi++) {
            var pr = results[5].data[pi];
            if (pr && pr.user_id) ppMap[pr.user_id] = pr;
          }
        }
        state.prepostByUser = ppMap;

        if (partialWarnings.length > 0) {
          state.error = 'โหลดข้อมูลบางส่วนไม่สำเร็จ (' + partialWarnings.join(', ') + ') กรุณากดรีเฟรช';
        }
        state.loading = false;
        render();
      } catch (err) {
        if ((signal && signal.aborted) || mySeq !== state.loadSeq) return;
        state.loading = false;
        state.error = (err && err.message) ? err.message : 'เกิดข้อผิดพลาดในการโหลดข้อมูล';
        render();
      }
    }

    function flashNotice(msg) {
      state.notice = msg || '';
      state.error = '';
    }

    function renderModalHtml() {
      var m = state.modal;
      if (!m) return '';

      if (m.type === 'edit' && m.row) {
        var valName = m.draftName != null ? m.draftName : m.row.full_name;
        var valClass = m.draftClass != null ? m.draftClass : m.row.class_name;
        return (
          '<div class="modal-backdrop teacher-modal-backdrop" id="teacher-modal" data-testid="teacher-edit-modal" role="dialog" aria-modal="true" aria-labelledby="teacher-modal-title">' +
          '  <div class="modal-dialog">' +
          '    <div class="modal-header">' +
          '      <h2 id="teacher-modal-title">แก้ไขข้อมูลรายชื่อ (' + esc(m.row.student_code) + ')</h2>' +
          '      <button type="button" class="btn btn-ghost btn-sm" data-modal-close aria-label="ปิดหน้าต่าง">✕</button>' +
          '    </div>' +
          (state.modalError ? '<div class="login-error" role="alert" data-testid="teacher-modal-error">' + esc(state.modalError) + '</div>' : '') +
          (m.row.claimed_by
            ? '<p class="teacher-warning-box">หมายเหตุ: รหัสนี้ถูกใช้สมัครบัญชีแล้ว การเปลี่ยนห้องอาจไม่ตรงกับรหัสห้องที่ใช้ตอนสมัคร แต่บัญชีเดิมยังเข้าใช้งานได้ตามปกติ</p>'
            : '') +
          '    <form id="teacher-edit-form" class="teacher-modal-form">' +
          '      <div class="form-group">' +
          '        <label class="form-label" for="edit-full-name">ชื่อ-สกุล</label>' +
          '        <input class="form-input" id="edit-full-name" name="full_name" type="text" maxlength="120" required value="' + esc(valName) + '" />' +
          '      </div>' +
          '      <div class="form-group">' +
          '        <label class="form-label" for="edit-class-name">ห้องเรียน</label>' +
          '        <input class="form-input" id="edit-class-name" name="class_name" type="text" maxlength="32" required value="' + esc(valClass) + '" />' +
          '      </div>' +
          '      <div class="teacher-modal-actions">' +
          '        <button type="button" class="btn btn-secondary" data-modal-close>ยกเลิก</button>' +
          '        <button type="submit" class="btn btn-primary" data-testid="teacher-edit-save-btn"' + (state.busy ? ' disabled' : '') + '>บันทึกการแก้ไข</button>' +
          '      </div>' +
          '    </form>' +
          '  </div>' +
          '</div>'
        );
      }

      if (m.type === 'reset-pw' && m.row) {
        var valPw = m.draftPassword != null ? m.draftPassword : '';
        return (
          '<div class="modal-backdrop teacher-modal-backdrop" id="teacher-modal" data-testid="teacher-reset-pw-modal" role="dialog" aria-modal="true" aria-labelledby="teacher-modal-title">' +
          '  <div class="modal-dialog">' +
          '    <div class="modal-header">' +
          '      <h2 id="teacher-modal-title">รีเซ็ตรหัสผ่านนักเรียน (' + esc(m.row.student_code) + ')</h2>' +
          '      <button type="button" class="btn btn-ghost btn-sm" data-modal-close aria-label="ปิดหน้าต่าง">✕</button>' +
          '    </div>' +
          (state.modalError ? '<div class="login-error" role="alert" data-testid="teacher-modal-error">' + esc(state.modalError) + '</div>' : '') +
          '    <p>ตั้งรหัสผ่านชั่วคราวใหม่ให้ <strong>' + esc(m.row.full_name) + '</strong> (รหัส <code>' + esc(m.row.student_code) + '</code>)</p>' +
          '    <p class="teacher-warning-box">การรีเซ็ตรหัสผ่านจะเปลี่ยนเฉพาะรหัสผ่านเข้าสู่ระบบเท่านั้น <strong>ความก้าวหน้าและคะแนนเดิมของนักเรียนจะยังคงอยู่ครบถ้วน</strong></p>' +
          '    <form id="teacher-reset-pw-form" class="teacher-modal-form" novalidate>' +
          '      <div class="form-group">' +
          '        <label class="form-label" for="reset-new-password">รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)</label>' +
          '        <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '          <input class="form-input" style="flex:1;min-width:180px;" id="reset-new-password" name="new_password" type="text" minlength="8" maxlength="128" autocomplete="off" placeholder="กรอกหรือสุ่มรหัสชั่วคราว" required value="' + esc(valPw) + '" />' +
          '          <button type="button" class="btn btn-secondary btn-sm" id="teacher-gen-pw-btn" data-testid="teacher-gen-pw-btn">สุ่มรหัสชั่วคราว</button>' +
          '        </div>' +
          '      </div>' +
          '      <div class="teacher-modal-actions">' +
          '        <button type="button" class="btn btn-secondary" data-modal-close>ยกเลิก</button>' +
          '        <button type="submit" class="btn btn-primary" data-testid="teacher-reset-pw-confirm-btn"' + (state.busy ? ' disabled' : '') + '>บันทึกรหัสผ่านใหม่</button>' +
          '      </div>' +
          '    </form>' +
          '  </div>' +
          '</div>'
        );
      }

      if (m.type === 'release' && m.row) {
        return (
          '<div class="modal-backdrop teacher-modal-backdrop" id="teacher-modal" data-testid="teacher-release-modal" role="alertdialog" aria-modal="true" aria-labelledby="teacher-modal-title">' +
          '  <div class="modal-dialog">' +
          '    <div class="modal-header">' +
          '      <h2 id="teacher-modal-title">ยืนยันการปลดบัญชีนักเรียน</h2>' +
          '      <button type="button" class="btn btn-ghost btn-sm" data-modal-close aria-label="ปิดหน้าต่าง">✕</button>' +
          '    </div>' +
          '    <p>ต้องการปลดบัญชีของ <strong>' + esc(m.row.full_name) + '</strong> (รหัส <code>' + esc(m.row.student_code) + '</code>) หรือไม่?</p>' +
          '    <p class="teacher-warning-box"><strong>คำเตือน:</strong> การปลดบัญชีจะ<strong>ลบถาวร</strong>เฉพาะบัญชี Auth, โปรไฟล์, ความก้าวหน้า และคะแนนของบัญชีนี้ เพื่อเปิดให้เจ้าของรหัสตัวจริงสมัครสมาชิกใหม่ได้</p>' +
          '    <div class="teacher-modal-actions">' +
          '      <button type="button" class="btn btn-secondary" data-modal-close>ยกเลิก</button>' +
          '      <button type="button" class="btn btn-danger" id="teacher-release-confirm" data-testid="teacher-release-confirm-btn"' + (state.busy ? ' disabled' : '') + '>ยืนยันปลดบัญชี (ลบข้อมูลถาวร)</button>' +
          '    </div>' +
          '  </div>' +
          '</div>'
        );
      }

      if (m.type === 'delete' && m.row) {
        return (
          '<div class="modal-backdrop teacher-modal-backdrop" id="teacher-modal" data-testid="teacher-delete-modal" role="alertdialog" aria-modal="true" aria-labelledby="teacher-modal-title">' +
          '  <div class="modal-dialog">' +
          '    <div class="modal-header">' +
          '      <h2 id="teacher-modal-title">ยืนยันการลบรายชื่อ</h2>' +
          '      <button type="button" class="btn btn-ghost btn-sm" data-modal-close aria-label="ปิดหน้าต่าง">✕</button>' +
          '    </div>' +
          '    <p>ต้องการลบ <strong>' + esc(m.row.full_name) + '</strong> (รหัส <code>' + esc(m.row.student_code) + '</code>) ออกจากตารางรายชื่อหรือไม่?</p>' +
          (m.row.claimed_by
            ? '<p class="teacher-warning-box"><strong>คำเตือน:</strong> นักเรียนคนนี้สมัครบัญชีแล้ว หากต้องการลบข้อมูลบัญชีทั้งหมด กรุณาใช้ปุ่ม &ldquo;ปลดบัญชี&rdquo; แทนการลบแถวรายชื่ออย่างเดียว</p>'
            : '') +
          '    <div class="teacher-modal-actions">' +
          '      <button type="button" class="btn btn-secondary" data-modal-close>ยกเลิก</button>' +
          '      <button type="button" class="btn btn-danger" id="teacher-delete-confirm" data-testid="teacher-delete-confirm-btn"' + (state.busy || m.row.claimed_by ? ' disabled' : '') + '>ยืนยันลบรายชื่อ</button>' +
          '    </div>' +
          '  </div>' +
          '</div>'
        );
      }

      if (m.type === 'delete-code' && m.row) {
        var ccRow = m.row;
        var impact = getClassStudentImpact(ccRow.class_name);
        var hasTeacherRoster = hasTeacherRosterForClass(ccRow.class_name);
        var isActiveCode = Boolean(ccRow.active);
        var blockedActiveStaff = isActiveCode && hasTeacherRoster;
        return (
          '<div class="modal-backdrop teacher-modal-backdrop" id="teacher-modal" data-testid="teacher-delete-code-modal" role="alertdialog" aria-modal="true" aria-labelledby="teacher-modal-title">' +
          '  <div class="modal-dialog">' +
          '    <div class="modal-header">' +
          '      <h2 id="teacher-modal-title">ยืนยันการลบรหัสห้องเรียน</h2>' +
          '      <button type="button" class="btn btn-ghost btn-sm" data-modal-close aria-label="ปิดหน้าต่าง">✕</button>' +
          '    </div>' +
          (state.modalError ? '<div class="login-error" role="alert" data-testid="teacher-modal-error">' + esc(state.modalError) + '</div>' : '') +
          '    <p>ต้องการลบรหัส <code class="mono">' + esc(ccRow.code) + '</code> (ห้อง <strong>' + esc(ccRow.class_name) + '</strong>) ออกจากระบบหรือไม่?</p>' +
          '    <div class="teacher-code-impact-box">' +
          '      <div>สถานะปัจจุบัน: <strong>' + (isActiveCode ? 'เปิดรับสมัคร' : 'ปิดแล้ว') + '</strong></div>' +
          '      <div>จำนวนนักเรียนในห้องนี้: <strong>' + impact.total + ' คน</strong> (สมัครบัญชีแล้ว <strong>' + impact.claimed + ' คน</strong>)</div>' +
          '    </div>' +
          (blockedActiveStaff
            ? '<p class="teacher-warning-box"><strong>ป้องกันการลบ:</strong> รหัสนี้เชื่อมกับห้องของบัญชีครู/บุคลากรและยังเปิดใช้งานอยู่ กรุณากด &ldquo;ปิดรหัส&rdquo; ก่อนจึงจะลบได้</p>'
            : (hasTeacherRoster
              ? '<p class="teacher-warning-box"><strong>หมายเหตุ:</strong> รหัสนี้เป็นรหัสสำหรับบัญชีครู/บุคลากรที่ปิดรับสมัครแล้ว การลบจะทำให้ไม่สามารถใช้รหัสนี้สมัครบัญชีครูใหม่ได้</p>'
              : '')) +
          (isActiveCode && !blockedActiveStaff
            ? '<p class="teacher-warning-box"><strong>คำแนะนำ:</strong> รหัสนี้กำลัง <strong>เปิดรับสมัคร</strong> อยู่ หากต้องการหยุดรับสมัครชั่วคราวแนะนำให้กด &ldquo;ปิดรหัส&rdquo; แทนการลบ</p>'
            : '') +
          '    <p class="teacher-notice-box">บัญชีนักเรียนที่สมัครแล้ว ความก้าวหน้าการเรียน และคะแนนทั้งหมดในห้องนี้จะ<strong>ยังคงอยู่ครบถ้วนไม่ถูกลบ</strong> — มีผลเฉพาะการป้องกันการสมัครใหม่ด้วยรหัสนี้เท่านั้น</p>' +
          '    <div class="teacher-modal-actions">' +
          '      <button type="button" class="btn btn-secondary" data-modal-close>ยกเลิก</button>' +
          '      <button type="button" class="btn btn-danger" id="teacher-delete-code-confirm" data-testid="teacher-delete-code-confirm-btn"' + (state.busy || blockedActiveStaff ? ' disabled' : '') + '>ยืนยันลบรหัสห้องเรียน</button>' +
          '    </div>' +
          '  </div>' +
          '</div>'
        );
      }

      if (m.type === 'cleanup-codes') {
        var eligibleCodes = getEligibleInactiveClassCodes();
        return (
          '<div class="modal-backdrop teacher-modal-backdrop" id="teacher-modal" data-testid="teacher-cleanup-codes-modal" role="alertdialog" aria-modal="true" aria-labelledby="teacher-modal-title">' +
          '  <div class="modal-dialog">' +
          '    <div class="modal-header">' +
          '      <h2 id="teacher-modal-title">ยืนยันลบรหัสห้องที่ปิดแล้ว</h2>' +
          '      <button type="button" class="btn btn-ghost btn-sm" data-modal-close aria-label="ปิดหน้าต่าง">✕</button>' +
          '    </div>' +
          (state.modalError ? '<div class="login-error" role="alert" data-testid="teacher-modal-error">' + esc(state.modalError) + '</div>' : '') +
          '    <p>ระบบจะลบเฉพาะรหัสห้องเรียนของนักเรียนที่<strong>ปิดแล้ว</strong> จำนวน <strong>' + eligibleCodes.length + ' รหัส</strong> (ไม่ลบรหัสที่ยังเปิดรับสมัคร และไม่ลบรหัสครู/บุคลากร)</p>' +
          (eligibleCodes.length > 0
            ? '<div class="teacher-code-list">' +
              eligibleCodes.map(function (cc) {
                return '<span class="badge mono">' + esc(cc.code) + ' (' + esc(cc.class_name) + ')</span>';
              }).join('') +
              '</div>'
            : '<p style="color: var(--ink-muted);">ไม่มีรหัสห้องที่ปิดแล้วที่เข้าเกณฑ์สำหรับล้างข้อมูล</p>') +
          '    <p class="teacher-notice-box">บัญชีนักเรียนที่สมัครแล้ว ความก้าวหน้า และคะแนนทั้งหมดจะ<strong>ไม่ได้รับผลกระทบ</strong></p>' +
          '    <div class="teacher-modal-actions">' +
          '      <button type="button" class="btn btn-secondary" data-modal-close>ยกเลิก</button>' +
          '      <button type="button" class="btn btn-danger" id="teacher-cleanup-codes-confirm" data-testid="teacher-cleanup-codes-confirm-btn"' + (state.busy || eligibleCodes.length === 0 ? ' disabled' : '') + '>ยืนยันลบรหัสที่ปิดแล้ว (' + eligibleCodes.length + ')</button>' +
          '    </div>' +
          '  </div>' +
          '</div>'
        );
      }

      if (m.type === 'export') {
        var count = getFilteredStudents().length;
        return (
          '<div class="modal-backdrop teacher-modal-backdrop" id="teacher-modal" data-testid="teacher-export-modal" role="dialog" aria-modal="true" aria-labelledby="teacher-modal-title">' +
          '  <div class="modal-dialog">' +
          '    <div class="modal-header">' +
          '      <h2 id="teacher-modal-title">คำเตือนข้อมูลส่วนบุคคล (PDPA)</h2>' +
          '      <button type="button" class="btn btn-ghost btn-sm" data-modal-close aria-label="ปิดหน้าต่าง">✕</button>' +
          '    </div>' +
          '    <p>กำลังจะส่งออกข้อมูลนักเรียนจำนวน <strong>' + count + ' รายการ</strong> เป็นไฟล์ CSV (UTF-8)</p>' +
          '    <p class="teacher-warning-box">ไฟล์นี้มี<strong>รหัสนักเรียนและชื่อ-สกุลจริง</strong> ซึ่งเป็นข้อมูลส่วนบุคคล กรุณาจัดเก็บอย่างปลอดภัย จำกัดผู้เข้าถึง ไม่นำขึ้น GitHub และลบไฟล์ออกเมื่อหมดความจำเป็น</p>' +
          '    <div class="teacher-modal-actions">' +
          '      <button type="button" class="btn btn-secondary" data-modal-close>ยกเลิก</button>' +
          '      <button type="button" class="btn btn-primary" id="teacher-export-confirm" data-testid="teacher-export-confirm-btn">รับทราบและดาวน์โหลด CSV</button>' +
          '    </div>' +
          '  </div>' +
          '</div>'
        );
      }

      return '';
    }

    function formatPrePostText(ppRow, kind) {
      if (!ppRow) return '-';
      var wk = state.selectedAssessWeek || 'w01';
      var wkObj = ppRow.by_week && ppRow.by_week[wk];
      var sub = wkObj ? wkObj[kind] : null;
      var doneCount = kind === 'pretest' ? Number(ppRow.pretest_done || 0) : Number(ppRow.posttest_done || 0);
      if (sub && sub.score != null) {
        return sub.score + '/' + sub.max_score + (doneCount > 1 ? ' (' + doneCount + '/17)' : '');
      }
      return doneCount > 0 ? ('รวม ' + doneCount + '/17') : '-';
    }

    function buildRosterRowsHtml(filtered) {
      return filtered.length === 0
        ? '<tr><td colspan="10" class="teacher-empty-cell">ไม่พบรายชื่อนักเรียนที่ตรงกับเงื่อนไข</td></tr>'
        : filtered.map(function (r) {
            var isClaimed = Boolean(r.claimed_by);
            var progRow = isClaimed ? state.progressByUser[r.claimed_by] : null;
            var weeksDone = progRow ? countCompletedWeeks(progRow.data) : 0;
            var scoreRow = isClaimed ? state.latestScoreByUser[r.claimed_by] : null;
            var ppRow = isClaimed ? state.prepostByUser[r.claimed_by] : null;
            return (
              '<tr data-student-row="' + esc(r.student_code) + '">' +
              '  <td><code>' + esc(r.student_code) + '</code></td>' +
              '  <td>' + esc(r.full_name) + '</td>' +
              '  <td>' + esc(r.class_name) + '</td>' +
              '  <td>' +
              (isClaimed
                ? '<span class="badge badge-success">สมัครแล้ว</span>'
                : '<span class="badge badge-planned">ยังไม่สมัคร</span>') +
              '  </td>' +
              '  <td>' + esc(isClaimed ? formatThaiDateTime(r.claimed_at) : '-') + '</td>' +
              '  <td>' + (isClaimed ? weeksDone + ' / ' + TOTAL_WEEKS : '-') + '</td>' +
              '  <td>' + esc(isClaimed ? formatScoreText(scoreRow) : '-') + '</td>' +
              '  <td class="mono">' + esc(isClaimed ? formatPrePostText(ppRow, 'pretest') : '-') + '</td>' +
              '  <td class="mono">' + esc(isClaimed ? formatPrePostText(ppRow, 'posttest') : '-') + '</td>' +
              '  <td>' +
              '    <div class="teacher-row-actions">' +
              '      <a href="#/progress/' + esc(encodeURIComponent(r.student_code)) + '" class="btn btn-ghost btn-sm" data-action="view-progress" data-code="' + esc(r.student_code) + '">ดู 17 สัปดาห์</a>' +
              '      <button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-code="' + esc(r.student_code) + '">แก้ไข</button>' +
              (isClaimed
                ? '<button type="button" class="btn btn-secondary btn-sm" data-action="reset-pw" data-code="' + esc(r.student_code) + '">รีเซ็ตรหัส</button>' +
                  '<button type="button" class="btn btn-secondary btn-sm" data-action="release" data-code="' + esc(r.student_code) + '">ปลดบัญชี</button>' +
                  '<button type="button" class="btn btn-ghost btn-sm teacher-danger-text" data-action="delete" data-code="' + esc(r.student_code) + '" disabled title="ต้องกดปลดบัญชีก่อนลบรายชื่อ">ลบ</button>'
                : '<button type="button" class="btn btn-ghost btn-sm teacher-danger-text" data-action="delete" data-code="' + esc(r.student_code) + '">ลบ</button>') +
              '    </div>' +
              '  </td>' +
              '</tr>'
            );
          }).join('');
    }

    function updateRosterTableOnly() {
      var tbody = container.querySelector('#teacher-roster-tbody');
      if (tbody) {
        tbody.innerHTML = buildRosterRowsHtml(getFilteredStudents());
      }
    }

    function render() {
      if (signal && signal.aborted) return;

      var classes = getDistinctClasses();
      if (state.filterClass !== 'all' && classes.indexOf(state.filterClass) === -1) {
        state.filterClass = 'all';
      }
      var classStats = computeClassStats();
      var filtered = getFilteredStudents();
      var totalStudents = 0;
      var totalClaimed = 0;
      var unclaimedList = [];
      for (var i = 0; i < state.roster.length; i++) {
        var row = state.roster[i];
        if (row.role === 'student') {
          totalStudents += 1;
          if (row.claimed_by) totalClaimed += 1;
          else unclaimedList.push(row);
        }
      }

      var statsCardsHtml = classStats.map(function (st) {
        var pct = st.total > 0 ? Math.round((st.claimed / st.total) * 100) : 0;
        var active = state.filterClass === st.className ? ' is-active' : '';
        return (
          '<button type="button" class="card teacher-stat-card' + active + '" data-quick-class="' + esc(st.className) + '" data-testid="class-stat-' + esc(st.className) + '">' +
          '  <span class="teacher-stat-room">' + esc(st.className) + '</span>' +
          '  <strong class="teacher-stat-value">สมัครแล้ว ' + st.claimed + ' / ทั้งหมด ' + st.total + '</strong>' +
          '  <span class="teacher-stat-sub">ยังไม่สมัคร ' + (st.total - st.claimed) + ' คน (' + pct + '%)</span>' +
          '</button>'
        );
      }).join('');

      var classOptionsHtml = '<option value="all">ทุกห้อง (' + totalStudents + ')</option>' +
        classes.map(function (c) {
          return '<option value="' + esc(c) + '"' + (state.filterClass === c ? ' selected' : '') + '>' + esc(c) + '</option>';
        }).join('');

      var rosterClassMap = Object.create(null);
      var teacherClassMap = Object.create(null);
      var studentClassMap = Object.create(null);
      for (var rcIdx = 0; rcIdx < state.roster.length; rcIdx++) {
        var rItem = state.roster[rcIdx];
        if (rItem && rItem.class_name) {
          rosterClassMap[rItem.class_name] = true;
          if (rItem.role === 'teacher') {
            teacherClassMap[rItem.class_name] = true;
          }
          if (rItem.role === 'student') {
            studentClassMap[rItem.class_name] = true;
          }
        }
      }
      var studentClasses = Object.keys(studentClassMap).sort();
      var datalistOptionsHtml = studentClasses.map(function (c) {
        return '<option value="' + esc(c) + '"></option>';
      }).join('');

      var tableRowsHtml = buildRosterRowsHtml(filtered);
      var eligibleInactiveCodes = getEligibleInactiveClassCodes();

      var classCodeRowsHtml = state.classCodes.length === 0
        ? '<tr><td colspan="4" class="teacher-empty-cell">ยังไม่มีรหัสห้องในระบบ</td></tr>'
        : state.classCodes.map(function (cc) {
            var isActive = Boolean(cc.active);
            var hasRosterMatch = Boolean(cc.class_name && rosterClassMap[cc.class_name]);
            var hasTeacherRoster = Boolean(cc.class_name && teacherClassMap[cc.class_name]);
            var deleteDisabled = isActive && hasTeacherRoster;
            return (
              '<tr data-class-code-row="' + esc(cc.code) + '">' +
              '  <td><code>' + esc(cc.code) + '</code></td>' +
              '  <td>' +
              esc(cc.class_name) +
              (hasTeacherRoster
                ? ' <span class="badge badge-primary teacher-staff-code-badge" data-testid="teacher-staff-code-badge">รหัสครู/บุคลากร</span>'
                : '') +
              (!hasRosterMatch
                ? ' <span class="badge badge-warning teacher-mismatch-badge" data-testid="class-code-mismatch">ไม่พบห้องนี้ในรายชื่อ</span>'
                : '') +
              '  </td>' +
              '  <td>' +
              (isActive
                ? '<span class="badge badge-success">เปิดรับสมัคร</span>'
                : '<span class="badge badge-planned">ปิดแล้ว</span>') +
              '  </td>' +
              '  <td class="teacher-row-actions">' +
              '    <button type="button" class="btn btn-ghost btn-sm" data-action="copy-code" data-code="' + esc(cc.code) + '">' + icon('copy', 'nl-icon-sm') + '<span>คัดลอก</span></button>' +
              '    <button type="button" class="btn btn-secondary btn-sm" data-action="toggle-code" data-code="' + esc(cc.code) + '" data-active="' + (isActive ? '1' : '0') + '">' +
              (isActive ? 'ปิดรหัส' : 'เปิดรหัส') +
              '    </button>' +
              '    <button type="button" class="btn btn-ghost btn-sm teacher-danger-text" data-action="delete-code" data-code="' + esc(cc.code) + '" data-testid="delete-code-' + esc(cc.code) + '"' +
              (deleteDisabled ? ' disabled title="ต้องกดปิดรหัสก่อนจึงจะลบรหัสสำหรับบัญชีครูได้"' : '') + '>ลบ</button>' +
              '  </td>' +
              '</tr>'
            );
          }).join('');

      container.innerHTML =
        '<div class="container teacher-page" data-testid="teacher-view">' +
        '  <section class="card teacher-shell">' +
        '    <div class="teacher-shell-head">' +
        '      <div>' +
        '        <span class="badge badge-primary">มุมมองครูผู้สอน</span>' +
        '        <h1 class="section-title" style="margin-top: 8px;">แดชบอร์ดครูผู้สอน</h1>' +
        '        <p style="color: var(--ink-muted); margin-top: 4px;">' +
        '          ลงชื่อเข้าใช้โดย <strong>' + esc(teacherName) + '</strong> (รหัส ' + esc(teacherCode) + ') — สมัครแล้วรวม <strong>' + totalClaimed + ' / ' + totalStudents + '</strong> คน' +
        '        </p>' +
        '      </div>' +
        '      <div class="teacher-head-actions">' +
        '        <button type="button" class="btn btn-secondary" id="teacher-refresh-btn">' + icon('refresh', 'nl-icon-sm') + '<span>รีเฟรช</span></button>' +
        '        <button type="button" class="btn btn-primary" id="teacher-export-csv-btn" data-testid="teacher-export-csv-btn">' + icon('download', 'nl-icon-sm') + '<span>ส่งออก CSV</span></button>' +
        '        <a href="#/home" class="btn btn-ghost">' + icon('arrow-left', 'nl-icon-sm') + '<span>กลับหน้าหลัก</span></a>' +
        '      </div>' +
        '    </div>' +
        (state.error ? '<div class="login-error" role="alert" data-testid="teacher-error">' + esc(state.error) + '</div>' : '') +
        (state.notice ? '<div class="teacher-notice-box" role="status" data-testid="teacher-notice">' + esc(state.notice) + '</div>' : '') +
        (state.loading
          ? '<p style="color: var(--ink-muted);">กำลังโหลดข้อมูลนักเรียนและรหัสห้อง...</p></section>'
          : (
            '    <div class="teacher-stats-grid" data-testid="teacher-stats-grid">' +
            '      <button type="button" class="card teacher-stat-card' + (state.filterClass === 'all' && state.filterStatus === 'all' ? ' is-active' : '') + '" data-quick-class="all">' +
            '        <span class="teacher-stat-room">รวมทุกห้อง</span>' +
            '        <strong class="teacher-stat-value">สมัครแล้ว ' + totalClaimed + ' / ทั้งหมด ' + totalStudents + '</strong>' +
            '        <span class="teacher-stat-sub">ยังไม่สมัคร ' + unclaimedList.length + ' คน</span>' +
            '      </button>' +
            statsCardsHtml +
            '    </div>' +
            (unclaimedList.length > 0
              ? '<div class="teacher-unclaimed-bar">' +
                '  <span>รายชื่อที่ยังไม่สมัคร: <strong>' + unclaimedList.length + ' คน</strong></span>' +
                '  <button type="button" class="btn btn-secondary btn-sm" id="teacher-show-unclaimed-btn" data-testid="teacher-show-unclaimed-btn">แสดงเฉพาะคนที่ยังไม่สมัคร</button>' +
                '</div>'
              : '') +
            '    <div class="teacher-toolbar">' +
            '      <select class="form-input" id="teacher-filter-class" data-testid="teacher-filter-class" aria-label="กรองตามห้อง">' + classOptionsHtml + '</select>' +
            '      <select class="form-input" id="teacher-filter-status" data-testid="teacher-filter-status" aria-label="กรองตามสถานะ">' +
            '        <option value="all"' + (state.filterStatus === 'all' ? ' selected' : '') + '>ทุกสถานะ</option>' +
            '        <option value="claimed"' + (state.filterStatus === 'claimed' ? ' selected' : '') + '>สมัครแล้ว</option>' +
            '        <option value="unclaimed"' + (state.filterStatus === 'unclaimed' ? ' selected' : '') + '>ยังไม่สมัคร</option>' +
            '      </select>' +
            '      <select class="form-input" id="teacher-sort-by" data-testid="teacher-sort-by" aria-label="เรียงลำดับรายชื่อ">' +
            '        <option value="code_asc"' + (state.sortBy === 'code_asc' ? ' selected' : '') + '>เรียงตามห้องและรหัส</option>' +
            '        <option value="weeks_desc"' + (state.sortBy === 'weeks_desc' ? ' selected' : '') + '>ความคืบหน้า: มาก → น้อย</option>' +
            '        <option value="weeks_asc"' + (state.sortBy === 'weeks_asc' ? ' selected' : '') + '>ความคืบหน้า: น้อย → มาก</option>' +
            '        <option value="unclaimed_first"' + (state.sortBy === 'unclaimed_first' ? ' selected' : '') + '>ยังไม่สมัครขึ้นก่อน</option>' +
            '        <option value="name_asc"' + (state.sortBy === 'name_asc' ? ' selected' : '') + '>เรียงตามชื่อ-สกุล</option>' +
            '      </select>' +
            '      <input type="search" class="form-input" id="teacher-search-input" data-testid="teacher-search-input" placeholder="ค้นหารหัสหรือชื่อ-สกุล..." aria-label="ค้นหารหัสหรือชื่อนักเรียน" value="' + esc(state.searchQuery) + '" />' +
            '    </div>' +
            '    <div class="teacher-table-wrap">' +
            '      <table class="teacher-table" data-testid="teacher-roster-table">' +
            '        <thead>' +
            '          <tr>' +
            '            <th>รหัสนักเรียน</th>' +
            '            <th>ชื่อ-สกุล</th>' +
            '            <th>ห้อง</th>' +
            '            <th>สถานะ</th>' +
            '            <th>เวลาที่สมัคร</th>' +
            '            <th>สัปดาห์ที่เรียนแล้ว</th>' +
            '            <th>คะแนนล่าสุด</th>' +
            '            <th>Pre-test (' + esc((state.selectedAssessWeek || 'w01').toUpperCase()) + ')</th>' +
            '            <th>Post-test (' + esc((state.selectedAssessWeek || 'w01').toUpperCase()) + ')</th>' +
            '            <th>การจัดการ</th>' +
            '          </tr>' +
            '        </thead>' +
            '        <tbody id="teacher-roster-tbody">' + tableRowsHtml + '</tbody>' +
            '      </table>' +
            '    </div>' +
            '  </section>' +
            '  <section class="card teacher-shell" data-testid="teacher-assessment-controls">' +
            '    <div class="teacher-shell-head">' +
            '      <div>' +
            '        <h2 class="teacher-section-title">ควบคุมแบบทดสอบก่อน–หลังเรียนรายสัปดาห์ (ส.1–ส.17 • สัปดาห์ละ 10 ข้อ)</h2>' +
            '        <p style="color: var(--ink-muted); font-size: var(--text-xs); margin-top: 4px;">เลือกสัปดาห์เพื่อเปิด/ปิดระบบสอบก่อนเรียน–หลังเรียน (จำกัดคนละ 1 ครั้ง/สัปดาห์/ชุด และแสดงคะแนนสัปดาห์ที่เลือกในตารางด้านบน)</p>' +
            '      </div>' +
            '      <div class="teacher-assessment-week-bar">' +
            '        <select class="form-input" id="teacher-assess-week-select" data-testid="teacher-assess-week-select" aria-label="เลือกสัปดาห์ที่ต้องการควบคุม">' +
            (function () {
              var weeksArr = Array.isArray(NetLab.WEEKS) ? NetLab.WEEKS : [];
              var selWk = state.selectedAssessWeek || 'w01';
              var opts = [];
              for (var wi = 1; wi <= TOTAL_WEEKS; wi++) {
                var wkId = 'w' + (wi < 10 ? '0' + wi : String(wi));
                var wkMeta = weeksArr[wi - 1];
                var wkLabel = 'สัปดาห์ที่ ' + wi + (wkMeta ? ' — ' + wkMeta.title : '');
                opts.push('<option value="' + esc(wkId) + '"' + (selWk === wkId ? ' selected' : '') + '>' + esc(wkLabel) + '</option>');
              }
              return opts.join('');
            })() +
            '        </select>' +
            '        <a href="#/unit/' + esc(state.selectedAssessWeek || 'w01') + '/pretest" class="btn btn-secondary btn-sm" data-testid="teacher-assessment-preview-link">เปิดดูข้อสอบ ' + esc((state.selectedAssessWeek || 'w01').toUpperCase()) + '</a>' +
            '      </div>' +
            '    </div>' +
            '    <div class="teacher-assessment-grid">' +
            ['pretest', 'posttest'].map(function (k) {
              var selWk = state.selectedAssessWeek || 'w01';
              var st = (state.weeklySettings && state.weeklySettings[selWk + ':' + k]) || { is_open: true, time_limit_minutes: 15 };
              var openNow = Boolean(st.is_open);
              var label = (k === 'pretest' ? 'แบบทดสอบก่อนเรียน (Pre-test)' : 'แบบทดสอบหลังเรียน (Post-test)') + ' — ' + selWk.toUpperCase();
              return (
                '<div class="card-muted teacher-assessment-card" data-testid="teacher-assessment-card-' + k + '">' +
                '  <div class="teacher-assessment-info">' +
                '    <strong>' + esc(label) + '</strong>' +
                '    <span class="badge ' + (openNow ? 'badge-success' : 'badge-planned') + '">' + (openNow ? 'กำลังเปิดรับคำตอบ' : 'ปิดรับคำตอบ') + '</span>' +
                '  </div>' +
                '  <button type="button" class="btn ' + (openNow ? 'btn-secondary' : 'btn-primary') + ' btn-sm" ' +
                'data-action="toggle-assessment" data-week="' + esc(selWk) + '" data-kind="' + k + '" data-open="' + (openNow ? '1' : '0') + '" ' +
                'data-testid="toggle-' + k + '-btn"' + (state.busy ? ' disabled' : '') + '>' +
                (openNow ? 'ปิดระบบสอบ' : 'เปิดให้เข้าสอบ') +
                '  </button>' +
                '</div>'
              );
            }).join('') +
            '    </div>' +
            '    <div class="teacher-assessment-bulk-row">' +
            '      <span style="font-size: var(--text-xs); color: var(--ink-muted);">ตั้งค่าด่วนครบทั้ง 17 สัปดาห์:</span>' +
            '      <button type="button" class="btn btn-ghost btn-sm" data-action="bulk-assessment" data-kind="all" data-open="1"' + (state.busy ? ' disabled' : '') + '>เปิดสอบทั้งหมด (ส.1–ส.17)</button>' +
            '      <button type="button" class="btn btn-ghost btn-sm" data-action="bulk-assessment" data-kind="posttest" data-open="0"' + (state.busy ? ' disabled' : '') + '>ปิด Post-test ทุกสัปดาห์</button>' +
            '      <button type="button" class="btn btn-ghost btn-sm" data-action="bulk-assessment" data-kind="posttest" data-open="1"' + (state.busy ? ' disabled' : '') + '>เปิด Post-test ทุกสัปดาห์</button>' +
            '    </div>' +
            '  </section>' +
            '  <section class="card teacher-shell">' +
            '    <h2 class="teacher-section-title">เพิ่มรายชื่อนักเรียน (ย้ายเข้า–ย้ายออก / นักเรียนตกหล่น)</h2>' +
            '    <datalist id="teacher-roster-classes">' + datalistOptionsHtml + '</datalist>' +
            '    <form id="teacher-add-roster-form" data-testid="teacher-add-roster-form" class="teacher-inline-form">' +
            '      <div class="teacher-field">' +
            '        <label class="form-label" for="add-student-code">รหัสนักเรียน</label>' +
            '        <input class="form-input" id="add-student-code" maxlength="20" placeholder="เช่น 68012345678 (3-20 ตัว)" value="' + esc(state.draftAdd.code) + '" required />' +
            '      </div>' +
            '      <div class="teacher-field teacher-field-wide">' +
            '        <label class="form-label" for="add-full-name">ชื่อ-สกุล</label>' +
            '        <input class="form-input" id="add-full-name" maxlength="120" placeholder="ชื่อ-สกุล (มีคำนำหน้า)" value="' + esc(state.draftAdd.name) + '" required />' +
            '      </div>' +
            '      <div class="teacher-field">' +
            '        <label class="form-label" for="add-class-name">ห้องเรียน</label>' +
            '        <input class="form-input" id="add-class-name" list="teacher-roster-classes" maxlength="32" placeholder="เช่น IT.1101" value="' + esc(state.draftAdd.className) + '" required />' +
            '      </div>' +
            '      <button type="submit" class="btn btn-primary" data-testid="teacher-add-roster-btn"' + (state.busy ? ' disabled' : '') + '>เพิ่มรายชื่อ</button>' +
            '    </form>' +
            '  </section>' +
            '  <section class="card teacher-shell">' +
            '    <div class="teacher-section-head">' +
            '      <div>' +
            '        <h2 class="teacher-section-title">รหัสห้องเรียนสำหรับสมัครสมาชิก</h2>' +
            '        <p style="color: var(--ink-muted); font-size: var(--text-xs); margin-top: 4px;">ลบรหัสทดสอบหรือรหัสที่ปิดแล้วได้อย่างปลอดภัย โดยไม่กระทบข้อมูลนักเรียนที่สมัครบัญชีแล้ว</p>' +
            '      </div>' +
            '      <button type="button" class="btn btn-secondary btn-sm" id="teacher-cleanup-inactive-codes-btn" data-testid="teacher-cleanup-inactive-codes-btn"' + (state.busy || eligibleInactiveCodes.length === 0 ? ' disabled' : '') + '>' +
            icon('trash', 'nl-icon-sm') + '<span>ลบรหัสที่ปิดแล้ว (' + eligibleInactiveCodes.length + ')</span>' +
            '      </button>' +
            '    </div>' +
            '    <form id="teacher-gen-code-form" data-testid="teacher-gen-code-form" class="teacher-inline-form">' +
            '      <div class="teacher-field teacher-field-wide">' +
            '        <label class="form-label" for="gen-class-name">ชื่อห้องเรียน</label>' +
            '        <input class="form-input" id="gen-class-name" list="teacher-roster-classes" maxlength="32" placeholder="เลือกหรือพิมพ์ชื่อห้อง เช่น IT.1101" value="' + esc(state.draftGenClass) + '" required />' +
            '      </div>' +
            '      <button type="submit" class="btn btn-primary" data-testid="teacher-gen-code-btn"' + (state.busy ? ' disabled' : '') + '>สร้างรหัสสุ่มใหม่</button>' +
            '    </form>' +
            '    <div class="teacher-table-wrap">' +
            '      <table class="teacher-table" data-testid="teacher-class-codes-table">' +
            '        <thead>' +
            '          <tr>' +
            '            <th>รหัสห้อง</th>' +
            '            <th>ห้องเรียน</th>' +
            '            <th>สถานะ</th>' +
            '            <th>การจัดการ</th>' +
            '          </tr>' +
            '        </thead>' +
            '        <tbody>' + classCodeRowsHtml + '</tbody>' +
            '      </table>' +
            '    </div>' +
            '  </section>'
          )
        ) +
        '</div>' +
        renderModalHtml();
    }

    function findRosterRow(code) {
      for (var i = 0; i < state.roster.length; i++) {
        if (state.roster[i].student_code === code) return state.roster[i];
      }
      return null;
    }

    function findClassCodeRow(code) {
      for (var i = 0; i < state.classCodes.length; i++) {
        if (state.classCodes[i].code === code) return state.classCodes[i];
      }
      return null;
    }

    function hasTeacherRosterForClass(className) {
      if (!className) return false;
      for (var i = 0; i < state.roster.length; i++) {
        var r = state.roster[i];
        if (r && r.class_name === className && r.role === 'teacher') return true;
      }
      return false;
    }

    function getClassStudentImpact(className) {
      var total = 0;
      var claimed = 0;
      if (!className) return { total: 0, claimed: 0 };
      for (var i = 0; i < state.roster.length; i++) {
        var r = state.roster[i];
        if (r && r.role === 'student' && r.class_name === className) {
          total += 1;
          if (r.claimed_by) claimed += 1;
        }
      }
      return { total: total, claimed: claimed };
    }

    function getEligibleInactiveClassCodes() {
      var out = [];
      for (var i = 0; i < state.classCodes.length; i++) {
        var cc = state.classCodes[i];
        if (cc && !cc.active && !hasTeacherRosterForClass(cc.class_name)) {
          out.push(cc);
        }
      }
      return out;
    }

    function mapClassCodeDeleteError(err) {
      var raw = String((err && err.message) || err || '').trim();
      if (raw.indexOf('cannot_delete_active_teacher_class_code') !== -1) {
        return 'ไม่สามารถลบรหัสสำหรับบัญชีครูที่ยังเปิดอยู่ได้ กรุณากด "ปิดรหัส" ก่อนลบ';
      }
      if (raw.indexOf('class_code_not_found') !== -1) {
        return 'ไม่พบรหัสห้องเรียนนี้ในระบบแล้ว';
      }
      if (raw.indexOf('forbidden') !== -1) {
        return 'ไม่มีสิทธิ์ดำเนินการ (สำหรับครูผู้สอนเท่านั้น)';
      }
      return raw || 'ลบรหัสห้องเรียนไม่สำเร็จ';
    }

    function formatWeeklySummaryCsv(ppRow) {
      if (!ppRow || !ppRow.by_week) return '';
      var keys = Object.keys(ppRow.by_week).sort();
      return keys.map(function (wk) {
        var entry = ppRow.by_week[wk] || {};
        var preS = entry.pretest ? entry.pretest.score + '/' + entry.pretest.max_score : '-';
        var postS = entry.posttest ? entry.posttest.score + '/' + entry.posttest.max_score : '-';
        return wk + ':' + preS + '->' + postS;
      }).join('; ');
    }

    function handleExportCsv() {
      var rows = getFilteredStudents();
      var header = ['student_code', 'full_name', 'class_name', 'status', 'claimed_at', 'completed_weeks', 'latest_score', 'pretest_weeks_done', 'posttest_weeks_done', 'weekly_pre_post_detail'];
      var lines = [header.map(csvCell).join(',')];
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var isClaimed = Boolean(r.claimed_by);
        var progRow = isClaimed ? state.progressByUser[r.claimed_by] : null;
        var weeksDone = progRow ? countCompletedWeeks(progRow.data) : 0;
        var scoreRow = isClaimed ? state.latestScoreByUser[r.claimed_by] : null;
        var ppRow = isClaimed ? state.prepostByUser[r.claimed_by] : null;
        lines.push([
          r.student_code,
          r.full_name,
          r.class_name,
          isClaimed ? 'สมัครแล้ว' : 'ยังไม่สมัคร',
          isClaimed ? (r.claimed_at || '') : '',
          isClaimed ? weeksDone : 0,
          (isClaimed && scoreRow) ? formatScoreText(scoreRow) : '',
          (isClaimed && ppRow) ? (ppRow.pretest_done || 0) : 0,
          (isClaimed && ppRow) ? (ppRow.posttest_done || 0) : 0,
          (isClaimed && ppRow) ? formatWeeklySummaryCsv(ppRow) : ''
        ].map(csvCell).join(','));
      }
      var dateTag = getLocalDateTag();
      triggerCsvDownload('netlab-roster-report-' + dateTag + '.csv', lines.join('\r\n'));
      state.modal = null;
      flashNotice('ส่งออกไฟล์ CSV เรียบร้อยแล้ว กรุณาจัดเก็บอย่างปลอดภัยและลบเมื่อเลิกใช้งาน');
      render();
    }

    container.addEventListener('click', async function (evt) {
      var target = evt.target;
      if (!target || !target.closest) return;

      if (target.closest('[data-modal-close]') || target.id === 'teacher-modal') {
        if (state.busy) return;
        state.modal = null;
        state.modalError = '';
        render();
        return;
      }

      if (target.closest('#teacher-refresh-btn')) {
        loadDashboardData(true);
        return;
      }

      if (target.closest('#teacher-export-csv-btn')) {
        state.modal = { type: 'export' };
        render();
        return;
      }

      if (target.closest('#teacher-export-confirm')) {
        handleExportCsv();
        return;
      }

      if (target.closest('#teacher-cleanup-inactive-codes-btn')) {
        state.modalError = '';
        state.modal = { type: 'cleanup-codes' };
        render();
        return;
      }

      if (target.closest('#teacher-show-unclaimed-btn')) {
        state.filterStatus = 'unclaimed';
        render();
        return;
      }

      var quickBtn = target.closest('[data-quick-class]');
      if (quickBtn) {
        state.filterClass = quickBtn.getAttribute('data-quick-class') || 'all';
        if (state.filterClass === 'all') state.filterStatus = 'all';
        render();
        return;
      }

      var actionBtn = target.closest('[data-action]');
      if (actionBtn) {
        var action = actionBtn.getAttribute('data-action');
        var code = actionBtn.getAttribute('data-code');
        if (action === 'edit') {
          var editRow = findRosterRow(code);
          if (editRow) {
            state.modalError = '';
            state.modal = { type: 'edit', row: editRow, draftName: editRow.full_name, draftClass: editRow.class_name };
            render();
          }
          return;
        }
        if (action === 'reset-pw') {
          var pwRow = findRosterRow(code);
          if (pwRow && pwRow.claimed_by) {
            state.modalError = '';
            state.modal = { type: 'reset-pw', row: pwRow, draftPassword: '' };
            render();
          }
          return;
        }
        if (action === 'release') {
          var relRow = findRosterRow(code);
          if (relRow) {
            state.modalError = '';
            state.modal = { type: 'release', row: relRow };
            render();
          }
          return;
        }
        if (action === 'delete') {
          var delRow = findRosterRow(code);
          if (delRow) {
            if (delRow.claimed_by) {
              state.error = 'กรุณากด "ปลดบัญชี" ก่อนลบรายชื่อที่สมัครบัญชีแล้ว';
              render();
              return;
            }
            state.modalError = '';
            state.modal = { type: 'delete', row: delRow };
            render();
          }
          return;
        }
        if (action === 'copy-code') {
          var copied = false;
          if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
            try {
              await global.navigator.clipboard.writeText(String(code || ''));
              copied = true;
            } catch (e) {
              copied = false;
            }
          }
          if (!copied) {
            var ta = document.createElement('textarea');
            ta.value = String(code || '');
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.left = '-9999px';
            document.body.appendChild(ta);
            ta.select();
            try {
              copied = document.execCommand('copy');
            } catch (e) {
              copied = false;
            }
            document.body.removeChild(ta);
          }
          if (signal && signal.aborted) return;
          flashNotice(copied ? 'คัดลอกรหัสห้อง ' + code + ' เรียบร้อยแล้ว' : 'รหัสห้องคือ ' + code + ' (กรุณาคัดลอกด้วยตนเอง)');
          render();
          return;
        }
        if (action === 'toggle-code') {
          if (state.busy) return;
          var currentlyActive = actionBtn.getAttribute('data-active') === '1';
          state.busy = true;
          try {
            var updRes = await NetLab.db.from('class_codes').update({ active: !currentlyActive }).eq('code', code);
            if (signal && signal.aborted) return;
            if (updRes && updRes.error) throw new Error('อัปเดตสถานะรหัสห้องไม่สำเร็จ');
            flashNotice((currentlyActive ? 'ปิดรหัสห้อง ' : 'เปิดรหัสห้อง ') + code + ' เรียบร้อยแล้ว');
            state.busy = false;
            await loadDashboardData(false);
          } catch (err) {
            if (signal && signal.aborted) return;
            state.busy = false;
            state.error = err.message || 'อัปเดตสถานะรหัสห้องไม่สำเร็จ';
            render();
          } finally {
            state.busy = false;
          }
          return;
        }
        if (action === 'delete-code') {
          var ccRowToDelete = findClassCodeRow(code);
          if (ccRowToDelete) {
            state.modalError = '';
            state.modal = { type: 'delete-code', row: ccRowToDelete };
            render();
          }
          return;
        }
        if (action === 'toggle-assessment') {
          if (state.busy) return;
          var targetWeek = actionBtn.getAttribute('data-week') || state.selectedAssessWeek || 'w01';
          var targetKind = actionBtn.getAttribute('data-kind');
          var currentlyOpen = actionBtn.getAttribute('data-open') === '1';
          if (targetKind !== 'pretest' && targetKind !== 'posttest') return;
          state.busy = true;
          try {
            var toggleRes = await NetLab.db.rpc('teacher_set_weekly_assessment_open', {
              p_week: targetWeek,
              p_kind: targetKind,
              p_is_open: !currentlyOpen
            });
            if (signal && signal.aborted) return;
            if (toggleRes && toggleRes.error) throw new Error('เปลี่ยนสถานะแบบทดสอบไม่สำเร็จ');
            var thKind = targetKind === 'pretest' ? 'แบบทดสอบก่อนเรียน' : 'แบบทดสอบหลังเรียน';
            flashNotice((currentlyOpen ? 'ปิด ' : 'เปิด ') + thKind + ' ' + targetWeek.toUpperCase() + ' เรียบร้อยแล้ว');
            state.busy = false;
            await loadDashboardData(false);
          } catch (err) {
            if (signal && signal.aborted) return;
            state.busy = false;
            state.error = err.message || 'เปลี่ยนสถานะแบบทดสอบไม่สำเร็จ';
            render();
          } finally {
            state.busy = false;
          }
          return;
        }
        if (action === 'bulk-assessment') {
          if (state.busy) return;
          var bKind = actionBtn.getAttribute('data-kind') || 'all';
          var bOpen = actionBtn.getAttribute('data-open') === '1';
          state.busy = true;
          try {
            var bulkRes = await NetLab.db.rpc('teacher_set_weekly_assessment_open', {
              p_week: 'all',
              p_kind: bKind,
              p_is_open: bOpen
            });
            if (signal && signal.aborted) return;
            if (bulkRes && bulkRes.error) throw new Error('อัปเดตสถานะแบบทดสอบทั้งหมดไม่สำเร็จ');
            var bulkLabel = bKind === 'posttest' ? 'Post-test ทุกสัปดาห์' : 'Pre-test และ Post-test ทุกสัปดาห์';
            flashNotice((bOpen ? 'เปิด ' : 'ปิด ') + bulkLabel + ' เรียบร้อยแล้ว');
            state.busy = false;
            await loadDashboardData(false);
          } catch (err) {
            if (signal && signal.aborted) return;
            state.busy = false;
            state.error = err.message || 'อัปเดตสถานะแบบทดสอบทั้งหมดไม่สำเร็จ';
            render();
          } finally {
            state.busy = false;
          }
          return;
        }
      }

      if (target.closest('#teacher-gen-pw-btn') && state.modal && state.modal.type === 'reset-pw') {
        try {
          state.modal.draftPassword = genTempPassword(10);
          state.modalError = '';
          render();
        } catch (err) {
          state.modalError = err.message || 'ไม่สามารถสุ่มรหัสชั่วคราวได้';
          render();
        }
        return;
      }

      if (target.closest('#teacher-release-confirm') && state.modal && state.modal.type === 'release' && state.modal.row) {
        if (state.busy) return;
        var targetCode = state.modal.row.student_code;
        state.busy = true;
        try {
          var rpcRes = await NetLab.db.rpc('teacher_release_student', { p_student_code: targetCode });
          if (signal && signal.aborted) return;
          if (rpcRes && rpcRes.error) throw new Error('ปลดบัญชีไม่สำเร็จ');
          state.modal = null;
          state.modalError = '';
          flashNotice('ปลดบัญชีรหัส ' + targetCode + ' เรียบร้อยแล้ว เจ้าของรหัสตัวจริงสามารถสมัครใหม่ได้');
          state.busy = false;
          await loadDashboardData(false);
        } catch (err) {
          if (signal && signal.aborted) return;
          state.busy = false;
          state.modal = null;
          state.error = err.message || 'ปลดบัญชีไม่สำเร็จ';
          render();
        } finally {
          state.busy = false;
        }
        return;
      }

      if (target.closest('#teacher-delete-confirm') && state.modal && state.modal.type === 'delete' && state.modal.row) {
        if (state.busy) return;
        if (state.modal.row.claimed_by) {
          state.modal = null;
          state.error = 'กรุณากด "ปลดบัญชี" ก่อนลบรายชื่อที่สมัครบัญชีแล้ว';
          render();
          return;
        }
        var delCode = state.modal.row.student_code;
        state.busy = true;
        try {
          var delRes = await NetLab.db.from('roster').delete().eq('student_code', delCode);
          if (signal && signal.aborted) return;
          if (delRes && delRes.error) throw new Error('ลบรายชื่อไม่สำเร็จ');
          state.modal = null;
          state.modalError = '';
          flashNotice('ลบรายชื่อรหัส ' + delCode + ' เรียบร้อยแล้ว');
          state.busy = false;
          await loadDashboardData(false);
        } catch (err) {
          if (signal && signal.aborted) return;
          state.busy = false;
          state.modal = null;
          state.error = err.message || 'ลบรายชื่อไม่สำเร็จ';
          render();
        } finally {
          state.busy = false;
        }
        return;
      }

      if (target.closest('#teacher-delete-code-confirm') && state.modal && state.modal.type === 'delete-code' && state.modal.row) {
        if (state.busy) return;
        var targetClassCode = state.modal.row.code;
        state.busy = true;
        state.modalError = '';
        render();
        try {
          if (!NetLab.db || typeof NetLab.db.rpc !== 'function') {
            throw new Error('ระบบฐานข้อมูลยังไม่พร้อมใช้งาน');
          }
          var delCodeRes = await NetLab.db.rpc('teacher_delete_class_code', { p_code: targetClassCode });
          if (signal && signal.aborted) return;
          if (delCodeRes && delCodeRes.error) {
            throw new Error(mapClassCodeDeleteError(delCodeRes.error));
          }
          var delPayload = (delCodeRes && delCodeRes.data) || {};
          var deletedCodeName = delPayload.deleted_code || targetClassCode;
          var impactedClaimed = Number(delPayload.claimed_student_count || 0);
          state.modal = null;
          state.modalError = '';
          flashNotice(
            'ลบรหัสห้อง ' + deletedCodeName + ' เรียบร้อยแล้ว' +
            (impactedClaimed > 0 ? ' (บัญชีนักเรียนเดิม ' + impactedClaimed + ' คนยังใช้งานได้ตามปกติ)' : '')
          );
          state.busy = false;
          await loadDashboardData(false);
        } catch (err) {
          if (signal && signal.aborted) return;
          state.busy = false;
          state.modalError = mapClassCodeDeleteError(err);
          render();
        } finally {
          state.busy = false;
        }
        return;
      }

      if (target.closest('#teacher-cleanup-codes-confirm') && state.modal && state.modal.type === 'cleanup-codes') {
        if (state.busy) return;
        state.busy = true;
        state.modalError = '';
        render();
        try {
          if (!NetLab.db || typeof NetLab.db.rpc !== 'function') {
            throw new Error('ระบบฐานข้อมูลยังไม่พร้อมใช้งาน');
          }
          var cleanupRes = await NetLab.db.rpc('teacher_cleanup_inactive_class_codes');
          if (signal && signal.aborted) return;
          if (cleanupRes && cleanupRes.error) {
            throw new Error(mapClassCodeDeleteError(cleanupRes.error));
          }
          var cleanupPayload = (cleanupRes && cleanupRes.data) || {};
          var deletedCount = Number(cleanupPayload.deleted_count || 0);
          state.modal = null;
          state.modalError = '';
          flashNotice('ลบรหัสห้องที่ปิดแล้วจำนวน ' + deletedCount + ' รหัสเรียบร้อยแล้ว');
          state.busy = false;
          await loadDashboardData(false);
        } catch (err) {
          if (signal && signal.aborted) return;
          state.busy = false;
          state.modalError = mapClassCodeDeleteError(err);
          render();
        } finally {
          state.busy = false;
        }
      }
    }, listenerOpts);

    container.addEventListener('change', function (evt) {
      var target = evt.target;
      if (!target) return;
      if (target.id === 'teacher-filter-class') {
        state.filterClass = target.value || 'all';
        render();
      } else if (target.id === 'teacher-filter-status') {
        state.filterStatus = target.value || 'all';
        render();
      } else if (target.id === 'teacher-sort-by') {
        state.sortBy = target.value || 'code_asc';
        render();
      } else if (target.id === 'teacher-assess-week-select') {
        state.selectedAssessWeek = target.value || 'w01';
        render();
      }
    }, listenerOpts);

    container.addEventListener('input', function (evt) {
      var target = evt.target;
      if (!target) return;
      if (target.id === 'teacher-search-input') {
        state.searchQuery = target.value || '';
        if (evt.isComposing) return;
        updateRosterTableOnly();
      } else if (target.id === 'add-student-code') {
        state.draftAdd.code = target.value || '';
      } else if (target.id === 'add-full-name') {
        state.draftAdd.name = target.value || '';
      } else if (target.id === 'add-class-name') {
        state.draftAdd.className = target.value || '';
      } else if (target.id === 'gen-class-name') {
        state.draftGenClass = target.value || '';
      } else if (target.id === 'edit-full-name' && state.modal && state.modal.type === 'edit') {
        state.modal.draftName = target.value || '';
      } else if (target.id === 'edit-class-name' && state.modal && state.modal.type === 'edit') {
        state.modal.draftClass = target.value || '';
      } else if (target.id === 'reset-new-password' && state.modal && state.modal.type === 'reset-pw') {
        state.modal.draftPassword = target.value || '';
      }
    }, listenerOpts);

    container.addEventListener('compositionend', function (evt) {
      if (evt.target && evt.target.id === 'teacher-search-input') {
        state.searchQuery = evt.target.value || '';
        updateRosterTableOnly();
      }
    }, listenerOpts);

    container.addEventListener('submit', async function (evt) {
      var form = evt.target;
      if (!form) return;

      if (form.id === 'teacher-add-roster-form') {
        evt.preventDefault();
        if (state.busy) return;
        var sCode = String(container.querySelector('#add-student-code').value || '').trim().toUpperCase();
        var sName = String(container.querySelector('#add-full-name').value || '').trim();
        var sClass = String(container.querySelector('#add-class-name').value || '').trim();
        state.draftAdd = { code: sCode, name: sName, className: sClass };
        if (!STUDENT_CODE_RE.test(sCode)) {
          state.error = 'รหัสนักเรียนต้องเป็นตัวอักษรภาษาอังกฤษหรือตัวเลข 3–20 ตัว';
          render();
          return;
        }
        if (!sName || !sClass) {
          state.error = 'กรุณากรอกชื่อ-สกุลและห้องเรียนให้ครบถ้วน';
          render();
          return;
        }
        state.busy = true;
        try {
          var insRes = await NetLab.db.from('roster').insert({
            student_code: sCode,
            full_name: sName,
            class_name: sClass,
            role: 'student'
          });
          if (signal && signal.aborted) return;
          if (insRes && insRes.error) throw new Error('เพิ่มรายชื่อไม่สำเร็จ (รหัสอาจซ้ำในระบบ)');
          state.draftAdd = { code: '', name: '', className: '' };
          flashNotice('เพิ่มรายชื่อ ' + sCode + ' เรียบร้อยแล้ว');
          state.busy = false;
          await loadDashboardData(false);
        } catch (err) {
          if (signal && signal.aborted) return;
          state.busy = false;
          state.error = err.message || 'เพิ่มรายชื่อไม่สำเร็จ';
          render();
        } finally {
          state.busy = false;
        }
        return;
      }

      if (form.id === 'teacher-edit-form' && state.modal && state.modal.type === 'edit' && state.modal.row) {
        evt.preventDefault();
        if (state.busy) return;
        var editCode = state.modal.row.student_code;
        var newName = String(container.querySelector('#edit-full-name').value || '').trim();
        var newClass = String(container.querySelector('#edit-class-name').value || '').trim();
        state.modal.draftName = newName;
        state.modal.draftClass = newClass;
        if (!newName || !newClass) {
          state.modalError = 'กรุณากรอกชื่อ-สกุลและห้องเรียนให้ครบถ้วน';
          render();
          return;
        }
        state.busy = true;
        try {
          var updRes = await NetLab.db.from('roster').update({ full_name: newName, class_name: newClass }).eq('student_code', editCode);
          if (signal && signal.aborted) return;
          if (updRes && updRes.error) throw new Error('แก้ไขรายชื่อไม่สำเร็จ');
          state.modal = null;
          state.modalError = '';
          flashNotice('แก้ไขข้อมูล ' + editCode + ' เรียบร้อยแล้ว');
          state.busy = false;
          await loadDashboardData(false);
        } catch (err) {
          if (signal && signal.aborted) return;
          state.busy = false;
          state.modalError = err.message || 'แก้ไขรายชื่อไม่สำเร็จ';
          render();
        } finally {
          state.busy = false;
        }
        return;
      }

      if (form.id === 'teacher-reset-pw-form' && state.modal && state.modal.type === 'reset-pw' && state.modal.row) {
        evt.preventDefault();
        if (state.busy) return;
        var resetCode = state.modal.row.student_code;
        var pwInputEl = container.querySelector('#reset-new-password');
        var nextPw = String((pwInputEl && pwInputEl.value) || '');
        state.modal.draftPassword = nextPw;
        if (nextPw.length < 8 || nextPw.length > 128) {
          state.modalError = 'รหัสผ่านใหม่ต้องมีความยาว 8–128 ตัวอักษร';
          render();
          return;
        }
        state.busy = true;
        render();
        try {
          if (!NetLab.db || !NetLab.db.functions || typeof NetLab.db.functions.invoke !== 'function') {
            throw new Error('ระบบ Edge Function ยังไม่พร้อมใช้งาน');
          }
          var fnRes = await NetLab.db.functions.invoke('teacher-reset-password', {
            body: { student_code: resetCode, new_password: nextPw }
          });
          if (signal && signal.aborted) return;
          if (fnRes && fnRes.error) {
            throw new Error('ไม่สามารถรีเซ็ตรหัสผ่านได้ กรุณาตรวจสอบสิทธิ์หรือสถานะบัญชี');
          }
          if (fnRes && fnRes.data && fnRes.data.error) {
            throw new Error('รีเซ็ตรหัสผ่านไม่สำเร็จ (' + fnRes.data.error + ')');
          }
          state.modal = null;
          state.modalError = '';
          flashNotice('รีเซ็ตรหัสผ่านให้นักเรียนรหัส ' + resetCode + ' เรียบร้อยแล้ว (รหัสชั่วคราว: ' + nextPw + ') — ข้อมูลความก้าวหน้าและคะแนนเดิมยังอยู่ครบ');
          state.busy = false;
          render();
        } catch (err) {
          if (signal && signal.aborted) return;
          state.busy = false;
          state.modalError = err.message || 'รีเซ็ตรหัสผ่านไม่สำเร็จ';
          render();
        } finally {
          state.busy = false;
        }
        return;
      }

      if (form.id === 'teacher-gen-code-form') {
        evt.preventDefault();
        if (state.busy) return;
        var className = String(container.querySelector('#gen-class-name').value || '').trim();
        state.draftGenClass = className;
        if (!className) {
          state.error = 'กรุณาระบุชื่อห้องสำหรับสร้างรหัส';
          render();
          return;
        }
        state.busy = true;
        try {
          var newCode = genClassCode(className, 5);
          var codeRes = await NetLab.db.from('class_codes').insert({
            code: newCode,
            class_name: className,
            active: true
          });
          if (signal && signal.aborted) return;
          if (codeRes && codeRes.error) throw new Error('สร้างรหัสห้องไม่สำเร็จ กรุณาลองใหม่');
          var hasRosterRoom = state.roster.some(function (r) { return r && r.class_name === className; });
          var warnSuffix = hasRosterRoom
            ? ''
            : ' (คำเตือน: ยังไม่พบห้อง "' + className + '" ในตารางรายชื่อ กรุณาตรวจสอบตัวสะกดให้ตรงกัน)';
          state.draftGenClass = '';
          flashNotice('สร้างรหัสห้องใหม่ ' + newCode + ' สำหรับห้อง ' + className + ' เรียบร้อยแล้ว' + warnSuffix);
          state.busy = false;
          await loadDashboardData(false);
        } catch (err) {
          if (signal && signal.aborted) return;
          state.busy = false;
          state.error = err.message || 'สร้างรหัสห้องไม่สำเร็จ';
          render();
        } finally {
          state.busy = false;
        }
      }
    }, listenerOpts);

    document.addEventListener('keydown', function (evt) {
      if (evt.key === 'Escape' && state.modal && !state.busy) {
        state.modal = null;
        state.modalError = '';
        render();
      }
    }, listenerOpts);

    loadDashboardData(false);
  };
})(window);
