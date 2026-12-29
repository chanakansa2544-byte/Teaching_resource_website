/* ==========================================================================
   NetLab 21900-1005 — Per-Week Pre-test & Post-test Assessment Panel
   10 items per week (Weeks 1–17) mounted inside #/unit/<week>/pretest|posttest
   Server-side RPC item fetch (no answer keys sent) & server-side grading.
   Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};
  var DRAFT_PREFIX = 'netlab-prepost-draft:';
  var THAI_LABELS = ['ก', 'ข', 'ค', 'ง'];

  var KIND_META = {
    pretest: {
      kind: 'pretest',
      titlePrefix: 'แบบทดสอบก่อนเรียน',
      shortTitle: 'ก่อนเรียน (Pre-test)',
      desc: 'วัดความรู้พื้นฐานก่อนเริ่มเรียนบทเรียนประจำสัปดาห์ (10 ข้อ • 15 นาที)',
      icon: 'compass'
    },
    posttest: {
      kind: 'posttest',
      titlePrefix: 'แบบทดสอบหลังเรียน',
      shortTitle: 'หลังเรียน (Post-test)',
      desc: 'วัดความเข้าใจหลังเรียนจบเนื้อหา สไลด์ ใบงาน และแล็บประจำสัปดาห์ (10 ข้อ • 15 นาที)',
      icon: 'award'
    }
  };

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

  function parseKind(raw) {
    var k = String(raw || '').trim().toLowerCase();
    return (k === 'pretest' || k === 'posttest') ? k : '';
  }

  function parseWeekNumber(unitId) {
    var m = /^w(0[1-9]|1[0-7])$/i.exec(String(unitId || '').trim());
    if (!m) return null;
    var n = parseInt(m[1], 10);
    return (n >= 1 && n <= 17) ? n : null;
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

  function padWeek(n) {
    return 'w' + (n < 10 ? '0' + n : String(n));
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

  function formatMmSs(totalSec) {
    var sec = Math.max(0, Math.floor(Number(totalSec) || 0));
    var mm = Math.floor(sec / 60);
    var ss = sec % 60;
    return (mm < 10 ? '0' + mm : String(mm)) + ':' + (ss < 10 ? '0' + ss : String(ss));
  }

  function shuffleCopy(arr) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function getDraftKey(userId, weekId, kind) {
    return DRAFT_PREFIX + String(userId || 'anon') + ':' + String(weekId || '') + ':' + String(kind || '');
  }

  function readDraft(key, itemIds) {
    try {
      if (!global.sessionStorage) return null;
      var raw = global.sessionStorage.getItem(key);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.order)) return null;
      if (parsed.order.length !== itemIds.length) return null;
      var set = new Set(itemIds);
      for (var i = 0; i < parsed.order.length; i++) {
        if (!set.has(parsed.order[i])) return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function writeDraft(key, draft) {
    try {
      if (!global.sessionStorage || !key) return;
      global.sessionStorage.setItem(key, JSON.stringify(draft));
    } catch (e) {
      /* ignore sessionStorage quota errors */
    }
  }

  function removeDraft(key) {
    try {
      if (!global.sessionStorage || !key) return;
      global.sessionStorage.removeItem(key);
    } catch (e) {
      /* ignore */
    }
  }

  function clearAllDrafts() {
    try {
      if (!global.sessionStorage) return;
      var toRemove = [];
      for (var i = 0; i < global.sessionStorage.length; i++) {
        var k = global.sessionStorage.key(i);
        if (k && k.indexOf(DRAFT_PREFIX) === 0) toRemove.push(k);
      }
      for (var j = 0; j < toRemove.length; j++) {
        global.sessionStorage.removeItem(toRemove[j]);
      }
    } catch (e) {
      /* ignore */
    }
  }

  NetLab.clearAssessmentDrafts = clearAllDrafts;

  function renderGainBannerHtml(kind, result, peerSub) {
    if (!peerSub || peerSub.score == null) return '';
    var pre = kind === 'pretest' ? result : peerSub;
    var post = kind === 'posttest' ? result : peerSub;
    var preScore = Number(pre.score || 0);
    var postScore = Number(post.score || 0);
    var preMax = Number(pre.max_score || 10);
    var postMax = Number(post.max_score || 10);
    var diff = postScore - preScore;
    var diffLabel = diff > 0 ? '+' + diff + ' คะแนน' : (diff === 0 ? 'เท่าเดิม (0)' : diff + ' คะแนน');
    var diffBadgeCls = diff > 0 ? 'badge-success' : (diff === 0 ? 'badge-primary' : 'badge-amber');

    return (
      '<div class="assessment-gain-box" data-testid="assessment-gain-box">' +
      '  <div class="assessment-gain-title">เปรียบเทียบพัฒนาการก่อนเรียน – หลังเรียน</div>' +
      '  <div class="assessment-gain-metrics">' +
      '    <div class="assessment-gain-stat">' +
      '      <span class="assessment-gain-label">ก่อนเรียน (Pre-test)</span>' +
      '      <strong class="mono">' + preScore + ' / ' + preMax + '</strong>' +
      '    </div>' +
      '    <span class="assessment-gain-arrow" aria-hidden="true">→</span>' +
      '    <div class="assessment-gain-stat">' +
      '      <span class="assessment-gain-label">หลังเรียน (Post-test)</span>' +
      '      <strong class="mono">' + postScore + ' / ' + postMax + '</strong>' +
      '    </div>' +
      '    <span class="badge ' + diffBadgeCls + ' mono assessment-gain-delta" data-testid="assessment-gain-delta">พัฒนาการ ' + esc(diffLabel) + '</span>' +
      '  </div>' +
      '</div>'
    );
  }

  function renderResultHtml(unit, kind, result, peerSub) {
    var meta = KIND_META[kind] || KIND_META.pretest;
    var score = Number(result.score || 0);
    var maxScore = Number(result.max_score || 10);
    var pct = result.pct != null ? Number(result.pct) : (maxScore > 0 ? Math.round((score / maxScore) * 100) : 0);
    var isPreview = Boolean(result.is_preview);
    var weekNum = parseWeekNumber(unit.id) || 1;
    var nextWeekId = weekNum < 17 ? padWeek(weekNum + 1) : '';

    var nextStepHtml = '';
    if (kind === 'pretest') {
      nextStepHtml =
        '<a href="#/unit/' + esc(unit.id) + '/slides" class="btn btn-primary" data-testid="assessment-next-step-btn">' +
        icon('slides', 'nl-icon-sm') + '<span>เริ่มเรียนสไลด์ ' + esc(unit.weekLabel) + '</span></a>';
    } else if (nextWeekId) {
      nextStepHtml =
        '<a href="#/unit/' + esc(nextWeekId) + '/pretest" class="btn btn-primary" data-testid="assessment-next-step-btn">' +
        icon('arrow-right', 'nl-icon-sm') + '<span>ไปสัปดาห์ที่ ' + (weekNum + 1) + ' (ก่อนเรียน)</span></a>';
    } else {
      nextStepHtml =
        '<a href="#/progress" class="btn btn-primary" data-testid="assessment-next-step-btn">' +
        icon('award', 'nl-icon-sm') + '<span>ดูสรุปความก้าวหน้าครบ 17 สัปดาห์</span></a>';
    }

    return (
      '<section class="card assessment-result-card" data-testid="assessment-result" data-week="' + esc(unit.id) + '" data-kind="' + esc(kind) + '">' +
      '  <div class="assessment-result-head">' +
      '    <span class="badge ' + (isPreview ? 'badge-accent' : 'badge-success') + '">' +
      icon(isPreview ? 'users' : 'check-circle', 'nl-icon-sm') +
      '      <span>' + (isPreview ? 'ผลทดสอบในโหมดครู (ไม่ได้บันทึกลงคะแนนนักเรียน)' : 'บันทึกคะแนนเข้าระบบเรียบร้อยแล้ว') + '</span>' +
      '    </span>' +
      '    <h2 class="page-title" style="margin-top: 10px;">' + esc(meta.titlePrefix) + ' — ' + esc(unit.weekLabel) + '</h2>' +
      '  </div>' +
      '  <div class="assessment-score-hero">' +
      '    <div class="assessment-score-num mono" data-testid="assessment-result-score">' + score + ' / ' + maxScore + '</div>' +
      '    <div class="assessment-score-pct mono">' + pct + '%</div>' +
      '    <div class="assessment-score-meta">ส่งคำตอบเมื่อ: ' + esc(formatThaiDateTime(result.submitted_at)) + '</div>' +
      '  </div>' +
      (!isPreview ? renderGainBannerHtml(kind, result, peerSub) : '') +
      '  <div class="local-notice-banner">' +
      icon('info', 'nl-icon-sm') +
      '    <span>เพื่อรักษาความยุติธรรมของการวัดพัฒนาการก่อนเรียน–หลังเรียน ระบบจะสงวนเฉลยคำตอบรายข้อไว้ที่ครูผู้สอนเท่านั้น</span>' +
      '  </div>' +
      '  <div class="assessment-result-actions">' +
      nextStepHtml +
      '    <a href="#/progress" class="btn btn-secondary">ดูความก้าวหน้าทั้ง 17 สัปดาห์</a>' +
      '    <a href="#/home" class="btn btn-ghost">กลับหน้าหลัก</a>' +
      '  </div>' +
      '</section>'
    );
  }

  NetLab.renderWeeklyAssessmentPanel = function (container, unitObj, kindParam, ctx) {
    if (!container) return function () {};
    var unit = typeof unitObj === 'string'
      ? ((NetLab.DEMO_UNITS && NetLab.DEMO_UNITS[unitObj]) || { id: unitObj, weekLabel: unitObj.toUpperCase(), title: '' })
      : (unitObj || { id: '', weekLabel: '', title: '' });
    var unitId = String((unit && unit.id) || '').trim().toLowerCase();
    var weekNum = parseWeekNumber(unitId);
    var kind = parseKind(kindParam) || 'pretest';
    var signal = ctx && ctx.signal;
    var listenerOpts = signal ? { signal: signal } : false;
    var meta = KIND_META[kind];
    var auth = NetLab.auth || {};
    var userId = auth.user ? auth.user.id : 'anon';
    var draftKey = getDraftKey(userId, unitId, kind);

    var state = {
      phase: 'loading', // 'loading' | 'teacher_inspector' | 'closed' | 'already_submitted' | 'active' | 'submitting' | 'result' | 'error'
      isTeacher: false,
      isPreview: false,
      timeLimitMin: 15,
      teacherItems: [],
      teacherSetting: null,
      itemsById: Object.create(null),
      order: [],
      choiceOrders: Object.create(null),
      answers: Object.create(null),
      startedAt: Date.now(),
      confirmUnanswered: false,
      result: null,
      peerSubmission: null,
      errorMsg: ''
    };

    var timerHandle = null;

    function stopTimer() {
      if (timerHandle) {
        global.clearInterval(timerHandle);
        timerHandle = null;
      }
    }

    function renderTeacherInspectorHtml() {
      var items = Array.isArray(state.teacherItems) ? state.teacherItems : [];
      var setting = state.teacherSetting;
      var peerKind = kind === 'pretest' ? 'posttest' : 'pretest';
      var peerLabel = kind === 'pretest' ? 'ดูเฉลยหลังเรียน (Post-test)' : 'ดูเฉลยก่อนเรียน (Pre-test)';
      var timeLimit = setting && setting.time_limit_minutes != null ? Number(setting.time_limit_minutes) : 15;
      var statusBadgeHtml = '';
      if (setting && typeof setting.is_open === 'boolean') {
        statusBadgeHtml = setting.is_open
          ? '<span class="badge badge-success">กำลังเปิดรับคำตอบ</span>'
          : '<span class="badge badge-planned">ปิดรับคำตอบ</span>';
      }

      var headerHtml =
        '  <section class="card teacher-inspector-header" data-testid="teacher-inspector-header">' +
        '    <div class="teacher-inspector-badges">' +
        '      <span class="badge badge-primary">' + icon('users', 'nl-icon-sm') + '<span>มุมมองครูผู้สอน • ตรวจข้อสอบและเฉลย</span></span>' +
        statusBadgeHtml +
        '      <span class="badge">เวลาสอบนักเรียน ' + esc(timeLimit) + ' นาที • สอบได้ 1 ครั้ง</span>' +
        '    </div>' +
        '    <h2 class="page-title" style="margin-top: 10px;">' + esc(meta.titlePrefix) + ' — ' + esc(unit.weekLabel || unitId.toUpperCase()) + ' (' + items.length + ' ข้อ)</h2>' +
        '    <p style="font-size: var(--text-sm); color: var(--ink-muted); margin-top: 4px;">แสดงคำถาม ตัวเลือกตามลำดับ ก–ง และเฉลยคำตอบทั้งหมดทันทีโดยไม่มีการจับเวลาหรือบังคับส่งคำตอบ</p>' +
        '    <div class="teacher-inspector-actions">' +
        '      <a href="#/unit/' + esc(unitId) + '/' + esc(peerKind) + '" class="btn btn-secondary btn-sm" data-testid="teacher-inspector-switch-kind">' + esc(peerLabel) + '</a>' +
        '      <a href="#/teacher" class="btn btn-secondary btn-sm">กลับแดชบอร์ดครู</a>' +
        '    </div>' +
        '  </section>';

      if (items.length === 0) {
        return (
          '<div class="assessment-page" data-testid="teacher-assessment-inspector" data-week="' + esc(unitId) + '" data-kind="' + esc(kind) + '">' +
          headerHtml +
          '  <section class="card" data-testid="teacher-inspector-empty">' +
          '    <p style="color: var(--ink-muted);">ยังไม่มีข้อมูลข้อสอบสำหรับสัปดาห์นี้ในระบบ</p>' +
          '    <div class="teacher-inspector-actions" style="margin-top: 12px;">' +
          '      <a href="#/teacher" class="btn btn-secondary btn-sm">กลับแดชบอร์ดครู</a>' +
          '    </div>' +
          '  </section>' +
          '</div>'
        );
      }

      var questionsHtml = items.map(function (item, idx) {
        var itemId = item && item.item_id != null ? String(item.item_id) : ('item-' + (idx + 1));
        var itemNo = item && item.item_no != null ? item.item_no : (idx + 1);
        var choicesObj = item && item.choices && typeof item.choices === 'object' ? item.choices : {};
        var answerKey = item && item.answer_key != null ? String(item.answer_key).trim() : '';

        var choicesHtml = THAI_LABELS.map(function (k) {
          var isCorrect = answerKey === k;
          return (
            '<div class="assessment-choice-label teacher-inspector-choice' + (isCorrect ? ' is-answer-key' : '') + '"' +
            (isCorrect ? ' data-testid="teacher-choice-correct-' + esc(itemId) + '"' : '') + '>' +
            '  <span class="assessment-choice-tag">' + esc(k) + '.</span>' +
            '  <span class="assessment-choice-text">' + esc(choicesObj[k] || '') + '</span>' +
            (isCorrect ? '  <span class="badge badge-success teacher-choice-key-pill">✓ เฉลย</span>' : '') +
            '</div>'
          );
        }).join('');

        return (
          '<article class="card assessment-q-card teacher-inspector-q-card" data-testid="teacher-inspector-question-' + esc(itemId) + '">' +
          '  <div class="assessment-q-head">' +
          '    <div class="teacher-inspector-q-meta">' +
          '      <span class="badge badge-primary">ข้อที่ ' + esc(itemNo) + ' / ' + items.length + '</span>' +
          (item && item.obj_code ? '      <span class="badge mono">' + esc(item.obj_code) + '</span>' : '') +
          '    </div>' +
          '    <span class="badge badge-success mono teacher-answer-key-badge" data-testid="teacher-answer-key-' + esc(itemId) + '">เฉลย: ' + esc(answerKey || '-') + '</span>' +
          '  </div>' +
          '  <h3 class="assessment-q-stem">' + esc(item ? item.stem : '') + '</h3>' +
          '  <div class="assessment-choices">' + choicesHtml + '</div>' +
          '</article>'
        );
      }).join('');

      return (
        '<div class="assessment-page" data-testid="teacher-assessment-inspector" data-week="' + esc(unitId) + '" data-kind="' + esc(kind) + '">' +
        headerHtml +
        '  <div class="assessment-questions-list">' + questionsHtml + '</div>' +
        '</div>'
      );
    }

    function getRemainingSec() {
      var totalSec = Math.max(60, (state.timeLimitMin || 15) * 60);
      var elapsedSec = Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000));
      return Math.max(0, totalSec - elapsedSec);
    }

    function persistDraft() {
      writeDraft(draftKey, {
        order: state.order,
        choiceOrders: state.choiceOrders,
        answers: state.answers,
        startedAt: state.startedAt
      });
    }

    function countAnswered() {
      var cnt = 0;
      for (var i = 0; i < state.order.length; i++) {
        if (state.answers[state.order[i]]) cnt += 1;
      }
      return cnt;
    }

    function updateProgressIndicators() {
      var total = state.order.length;
      var answered = countAnswered();
      var counterEl = container.querySelector('[data-testid="assessment-answered-count"]');
      if (counterEl) {
        counterEl.textContent = 'ตอบแล้ว ' + answered + ' / ' + total + ' ข้อ';
      }
      var pills = container.querySelectorAll('[data-jump-q]');
      for (var i = 0; i < pills.length; i++) {
        var itemId = pills[i].getAttribute('data-item-id');
        pills[i].classList.toggle('is-answered', Boolean(itemId && state.answers[itemId]));
      }
    }

    function startTimer() {
      stopTimer();
      function tick() {
        if (signal && signal.aborted) {
          stopTimer();
          return;
        }
        if (state.phase !== 'active') {
          stopTimer();
          return;
        }
        var rem = getRemainingSec();
        var timerEl = container.querySelector('[data-testid="assessment-timer"]');
        if (timerEl) {
          timerEl.textContent = formatMmSs(rem);
          timerEl.classList.toggle('is-low', rem <= 120);
        }
        if (rem <= 0) {
          stopTimer();
          submitAssessment(true);
        }
      }
      tick();
      timerHandle = global.setInterval(tick, 1000);
    }

    async function submitAssessment(isTimeout) {
      if (state.phase !== 'active') return;
      var total = state.order.length;
      var answered = countAnswered();
      var timeExpired = Boolean(isTimeout) || getRemainingSec() <= 0;
      if (!timeExpired && answered < total && !state.confirmUnanswered) {
        state.confirmUnanswered = true;
        render();
        return;
      }

      var db = NetLab.db;
      if (!db || typeof db.rpc !== 'function') {
        state.errorMsg = 'ระบบฐานข้อมูลยังไม่พร้อมใช้งาน';
        render();
        return;
      }

      state.phase = 'submitting';
      state.confirmUnanswered = false;
      state.errorMsg = '';
      stopTimer();
      render();

      var elapsedSec = Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000));
      try {
        var res = await db.rpc('submit_weekly_prepost', {
          p_week: unit.id,
          p_kind: kind,
          p_answers: state.answers,
          p_duration_sec: elapsedSec
        });
        if (signal && signal.aborted) return;
        if (res && res.error) {
          throw new Error(res.error.message || 'ไม่สามารถส่งคำตอบได้');
        }
        removeDraft(draftKey);
        var payload = (res && res.data) || { score: 0, max_score: total, pct: 0, submitted_at: new Date().toISOString() };
        state.result = payload;
        if (payload.peer_submission) state.peerSubmission = payload.peer_submission;
        state.phase = 'result';
        render();
      } catch (err) {
        if (signal && signal.aborted) return;
        state.phase = 'active';
        state.errorMsg = (err && err.message === 'assessment_closed')
          ? 'แบบทดสอบสัปดาห์นี้ถูกปิดรับคำตอบแล้ว'
          : ((err && err.message) || 'เกิดข้อผิดพลาดในการส่งคำตอบ กรุณาลองอีกครั้ง');
        render();
        if (getRemainingSec() > 0) {
          startTimer();
        }
      }
    }

    function render() {
      if (signal && signal.aborted) return;

      if (state.phase === 'loading') {
        container.innerHTML =
          '<div class="assessment-page">' +
          '  <div class="card"><p style="color: var(--ink-muted);">กำลังเตรียม' + esc(meta.titlePrefix) + ' ' + esc(unit.weekLabel || unitId.toUpperCase()) + '...</p></div>' +
          '</div>';
        return;
      }

      if (state.phase === 'teacher_inspector') {
        container.innerHTML = renderTeacherInspectorHtml();
        return;
      }

      if (state.phase === 'closed') {
        container.innerHTML =
          '<div class="assessment-page">' +
          '  <section class="card assessment-closed-card" data-testid="assessment-closed" data-week="' + esc(unit.id) + '" data-kind="' + esc(kind) + '">' +
          '    <span class="badge badge-planned">' + icon('lock', 'nl-icon-sm') + '<span>ยังไม่เปิดให้ทำแบบทดสอบสัปดาห์นี้</span></span>' +
          '    <h2 class="page-title" style="margin-top: 10px;">' + esc(meta.titlePrefix) + ' — ' + esc(unit.weekLabel) + '</h2>' +
          '    <p style="color: var(--ink-muted); margin-top: 6px;">ขณะนี้ครูผู้สอนปิดรับคำตอบสำหรับชุดทดสอบนี้ไว้ชั่วคราว กรุณารอคำชี้แจงจากครูผู้สอน หรือศึกษาสไลด์เนื้อหาบทเรียนรอได้ทันที</p>' +
          '    <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px;">' +
          '      <a href="#/unit/' + esc(unit.id) + '/slides" class="btn btn-primary">เปิดดูสไลด์บทเรียน</a>' +
          '      <a href="#/progress" class="btn btn-ghost">ดูความก้าวหน้า</a>' +
          '    </div>' +
          '  </section>' +
          '</div>';
        return;
      }

      if (state.phase === 'already_submitted' || state.phase === 'result') {
        container.innerHTML =
          '<div class="assessment-page">' +
          renderResultHtml(unit, kind, state.result || {}, state.peerSubmission) +
          '</div>';
        return;
      }

      if (state.phase === 'error' && state.order.length === 0) {
        var backHref = state.isTeacher
          ? '#/teacher'
          : (weekNum !== null ? '#/unit/' + esc(unitId) + '/slides' : '#/home');
        var backLabel = state.isTeacher
          ? 'กลับแดชบอร์ดครู'
          : (weekNum !== null ? 'ไปหน้าสไลด์บทเรียน' : 'กลับหน้าหลัก');
        container.innerHTML =
          '<div class="assessment-page">' +
          '  <section class="card">' +
          '    <div class="login-error" role="alert" data-testid="assessment-error">' + esc(state.errorMsg) + '</div>' +
          '    <div style="margin-top: 12px;"><a href="' + backHref + '" class="btn btn-secondary">' + backLabel + '</a></div>' +
          '  </section>' +
          '</div>';
        return;
      }

      var total = state.order.length;
      var answered = countAnswered();
      var rem = getRemainingSec();

      var navPillsHtml = state.order.map(function (id, idx) {
        var isAns = Boolean(state.answers[id]);
        return (
          '<button type="button" class="assessment-pill' + (isAns ? ' is-answered' : '') + '" ' +
          'data-jump-q="' + idx + '" data-item-id="' + esc(id) + '" aria-label="ไปยังข้อที่ ' + (idx + 1) + '">' +
          (idx + 1) +
          '</button>'
        );
      }).join('');

      var questionsHtml = state.order.map(function (id, idx) {
        var item = state.itemsById[id];
        if (!item) return '';
        var cOrder = state.choiceOrders[id] || THAI_LABELS;
        var selectedOrigKey = state.answers[id] || '';
        var choicesObj = item.choices || {};

        var choicesHtml = cOrder.map(function (origKey, cIdx) {
          var dispLabel = THAI_LABELS[cIdx] || origKey;
          var isChecked = selectedOrigKey === origKey;
          return (
            '<label class="assessment-choice-label' + (isChecked ? ' is-selected' : '') + '">' +
            '  <input type="radio" class="assessment-choice-radio" name="q-' + esc(id) + '" ' +
            'data-item-id="' + esc(id) + '" value="' + esc(origKey) + '"' + (isChecked ? ' checked' : '') +
            (state.phase === 'submitting' ? ' disabled' : '') + ' />' +
            '  <span class="assessment-choice-tag">' + esc(dispLabel) + '.</span>' +
            '  <span class="assessment-choice-text">' + esc(choicesObj[origKey] || '') + '</span>' +
            '</label>'
          );
        }).join('');

        return (
          '<article class="card assessment-q-card" id="assess-q-' + idx + '" data-testid="assessment-question-' + esc(id) + '">' +
          '  <div class="assessment-q-head">' +
          '    <span class="badge badge-primary">ข้อที่ ' + (idx + 1) + ' / ' + total + '</span>' +
          '    <span class="assessment-q-unit">' + esc(unit.weekLabel) + '</span>' +
          '  </div>' +
          '  <h3 class="assessment-q-stem">' + esc(item.stem) + '</h3>' +
          '  <div class="assessment-choices">' + choicesHtml + '</div>' +
          '</article>'
        );
      }).join('');

      var confirmHtml = state.confirmUnanswered
        ? '<div class="teacher-warning-box assessment-confirm-box" role="alert" data-testid="assessment-unanswered-confirm">' +
          '  <p><strong>ยังมีข้อที่ไม่ได้ตอบ ' + (total - answered) + ' ข้อ</strong> — ต้องการส่งคำตอบเลยหรือไม่?</p>' +
          '  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
          '    <button type="button" class="btn btn-primary" id="assessment-confirm-submit-btn" data-testid="assessment-confirm-submit-btn">ยืนยันส่งคำตอบ (' + answered + '/' + total + ')</button>' +
          '    <button type="button" class="btn btn-secondary" id="assessment-cancel-submit-btn">กลับไปทำต่อ</button>' +
          '  </div>' +
          '</div>'
        : '';

      container.innerHTML =
        '<div class="assessment-page" data-testid="assessment-runner" data-week="' + esc(unit.id) + '" data-kind="' + esc(kind) + '">' +
        '  <div class="card assessment-runner-bar" data-testid="assessment-runner-bar">' +
        '    <div class="assessment-runner-title-wrap">' +
        '      <h2 class="assessment-runner-title">' + esc(meta.titlePrefix) + ' ' + esc(unit.weekLabel) + ' (' + total + ' ข้อ)</h2>' +
        (state.isPreview
          ? '<span class="badge badge-accent">โหมดทดสอบสำหรับครู (ไม่บันทึกคะแนน)</span>'
          : '') +
        '    </div>' +
        '    <p style="font-size: var(--text-xs); color: var(--ink-muted);">' + esc(meta.desc) + '</p>' +
        '    <div class="assessment-runner-stats">' +
        '      <span class="badge badge-primary mono" data-testid="assessment-answered-count">ตอบแล้ว ' + answered + ' / ' + total + ' ข้อ</span>' +
        '      <span class="badge badge-amber mono assessment-timer' + (rem <= 120 ? ' is-low' : '') + '" data-testid="assessment-timer" aria-label="เวลาที่เหลือ">' + formatMmSs(rem) + '</span>' +
        '    </div>' +
        '    <div class="assessment-nav-pills" aria-label="นำทางรายข้อ">' + navPillsHtml + '</div>' +
        '  </div>' +
        (state.errorMsg ? '<div class="login-error" role="alert" data-testid="assessment-error">' + esc(state.errorMsg) + '</div>' : '') +
        '  <div class="assessment-questions-list">' + questionsHtml + '</div>' +
        '  <section class="card assessment-submit-card">' +
        confirmHtml +
        '    <div class="assessment-submit-row">' +
        '      <a href="#/unit/' + esc(unit.id) + '/slides" class="btn btn-ghost">ไปดูสไลด์บทเรียน</a>' +
        '      <button type="button" class="btn btn-primary" id="assessment-submit-btn" data-testid="assessment-submit-btn"' +
        (state.phase === 'submitting' ? ' disabled' : '') + '>' +
        (state.phase === 'submitting' ? 'กำลังตรวจและบันทึกคะแนน...' : 'ส่งคำตอบแบบทดสอบ') +
        '      </button>' +
        '    </div>' +
        '  </section>' +
        '</div>';
    }

    container.addEventListener('change', function (evt) {
      var target = evt.target;
      if (!target || !target.classList || !target.classList.contains('assessment-choice-radio')) return;
      var itemId = target.getAttribute('data-item-id');
      if (!itemId) return;
      state.answers[itemId] = target.value;
      state.confirmUnanswered = false;
      persistDraft();

      var card = target.closest('.assessment-q-card');
      if (card) {
        var labels = card.querySelectorAll('.assessment-choice-label');
        for (var i = 0; i < labels.length; i++) {
          var inp = labels[i].querySelector('input');
          labels[i].classList.toggle('is-selected', Boolean(inp && inp.checked));
        }
      }
      var confirmBox = container.querySelector('[data-testid="assessment-unanswered-confirm"]');
      if (confirmBox) confirmBox.remove();
      updateProgressIndicators();
    }, listenerOpts);

    container.addEventListener('click', function (evt) {
      var target = evt.target;
      if (!target || !target.closest) return;

      var jumpBtn = target.closest('[data-jump-q]');
      if (jumpBtn) {
        var qIdx = jumpBtn.getAttribute('data-jump-q');
        var qEl = container.querySelector('#assess-q-' + qIdx);
        if (qEl && typeof qEl.scrollIntoView === 'function') {
          qEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }

      if (target.closest('#assessment-submit-btn')) {
        submitAssessment(false);
        return;
      }

      if (target.closest('#assessment-confirm-submit-btn')) {
        state.confirmUnanswered = true;
        submitAssessment(true);
        return;
      }

      if (target.closest('#assessment-cancel-submit-btn')) {
        state.confirmUnanswered = false;
        render();
        return;
      }
    }, listenerOpts);

    if (!unit || !unitId || !/^w(0[1-9]|1[0-7])$/i.test(unitId) || weekNum === null || weekNum < 1 || weekNum > 17) {
      state.phase = 'error';
      state.errorMsg = 'ไม่พบข้อมูลสัปดาห์ที่ระบุในระบบ (รองรับเฉพาะสัปดาห์ที่ 1–17)';
      render();
      return function () {
        stopTimer();
      };
    }

    (async function loadItems() {
      render();
      if (NetLab.auth && !NetLab.auth.initialized && typeof NetLab.auth.init === 'function') {
        try {
          await NetLab.auth.init();
        } catch (e) {
          /* ignore auth init error and fall through to role check */
        }
        if (signal && signal.aborted) return;
      }

      auth = NetLab.auth || {};
      userId = auth.user ? auth.user.id : 'anon';
      draftKey = getDraftKey(userId, unitId, kind);

      var isTeacher = Boolean(
        auth.user &&
        (typeof auth.isTeacher === 'function' ? auth.isTeacher() : auth.role === 'teacher')
      );
      state.isTeacher = isTeacher;

      var db = NetLab.db;

      if (isTeacher) {
        if (!db || typeof db.from !== 'function') {
          state.phase = 'error';
          state.errorMsg = 'ระบบฐานข้อมูลยังไม่พร้อมใช้งาน';
          render();
          return;
        }
        try {
          var itemsPromise = db
            .from('assessment_items')
            .select('item_no, item_id, unit, week, obj_code, stem, choices, answer_key')
            .eq('set_code', 'weekly')
            .eq('week', weekNum)
            .order('item_no', { ascending: true });
          var statusPromise = safeOptionalRpc(db, 'get_weekly_prepost_status', { p_week: unitId });
          var teacherResults = await Promise.all([itemsPromise, statusPromise]);
          if (signal && signal.aborted) return;

          var itemsRes = teacherResults[0];
          var statusRes = teacherResults[1];
          if (!itemsRes || itemsRes.error) {
            throw new Error((itemsRes && itemsRes.error && itemsRes.error.message) || 'ไม่สามารถโหลดข้อมูลข้อสอบและเฉลยได้');
          }

          var teacherItems = Array.isArray(itemsRes.data) ? itemsRes.data.slice() : [];
          teacherItems.sort(function (a, b) {
            return Number((a && a.item_no) || 0) - Number((b && b.item_no) || 0);
          });

          var matchedSetting = null;
          if (statusRes && !statusRes.error && statusRes.data && Array.isArray(statusRes.data.settings)) {
            for (var si = 0; si < statusRes.data.settings.length; si++) {
              var s = statusRes.data.settings[si];
              if (s && s.week === unitId && s.kind === kind) {
                matchedSetting = s;
                break;
              }
            }
          }

          state.teacherItems = teacherItems;
          state.teacherSetting = matchedSetting;
          state.phase = 'teacher_inspector';
          render();
        } catch (err) {
          if (signal && signal.aborted) return;
          state.phase = 'error';
          state.errorMsg = (err && err.message) || 'ไม่สามารถโหลดข้อมูลข้อสอบและเฉลยได้';
          render();
        }
        return;
      }

      if (!db || typeof db.rpc !== 'function') {
        state.phase = 'error';
        state.errorMsg = 'ระบบฐานข้อมูลยังไม่พร้อมใช้งาน';
        render();
        return;
      }
      try {
        var res = await db.rpc('get_weekly_prepost_items', { p_week: unitId, p_kind: kind });
        if (signal && signal.aborted) return;
        if (res && res.error) throw new Error(res.error.message || 'ไม่สามารถโหลดข้อสอบได้');

        var payload = (res && res.data) || {};
        state.peerSubmission = payload.peer_submission || null;

        if (payload.status === 'already_submitted') {
          removeDraft(draftKey);
          state.result = payload.submission || {};
          state.phase = 'already_submitted';
          render();
          return;
        }
        if (payload.status !== 'open') {
          state.phase = 'closed';
          render();
          return;
        }

        var items = Array.isArray(payload.items) ? payload.items : [];
        if (items.length === 0) {
          state.phase = 'error';
          state.errorMsg = 'ยังไม่มีข้อมูลข้อสอบสำหรับสัปดาห์นี้ในระบบ';
          render();
          return;
        }

        var itemIds = [];
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          state.itemsById[it.item_id] = it;
          itemIds.push(it.item_id);
        }

        state.isPreview = Boolean(payload.is_preview);
        state.timeLimitMin = Number(payload.time_limit_minutes || 15);

        var existingDraft = readDraft(draftKey, itemIds);
        if (existingDraft) {
          state.order = existingDraft.order;
          state.choiceOrders = existingDraft.choiceOrders || Object.create(null);
          state.answers = existingDraft.answers || Object.create(null);
          state.startedAt = Number(existingDraft.startedAt || Date.now());
        } else {
          state.order = shuffleCopy(itemIds);
          for (var j = 0; j < itemIds.length; j++) {
            state.choiceOrders[itemIds[j]] = shuffleCopy(THAI_LABELS);
          }
          state.answers = Object.create(null);
          state.startedAt = Date.now();
          persistDraft();
        }

        state.phase = 'active';
        render();
        startTimer();
      } catch (err) {
        if (signal && signal.aborted) return;
        state.phase = 'error';
        state.errorMsg = (err && err.message) || 'ไม่สามารถโหลดแบบทดสอบได้';
        render();
      }
    })();

    return function () {
      stopTimer();
    };
  };

  NetLab.renderAssessmentView = function (container) {
    if (global.location.hash !== '#/progress') {
      global.history.replaceState(null, '', '#/progress');
    }
    if (container) {
      container.innerHTML = '<div class="container"><div class="card"><p>กำลังนำทางไปยังหน้าความก้าวหน้ารายสัปดาห์...</p></div></div>';
    }
    return function () {};
  };
})(window);
