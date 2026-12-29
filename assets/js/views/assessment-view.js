/* ==========================================================================
   NetLab 21900-1005 — Pre-test & Post-test Assessment View (#/assessment)
   Set A (30 items) with server-side RPC item fetch (no answer keys sent)
   and server-side grading via SECURITY DEFINER RPCs.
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
      title: 'แบบทดสอบก่อนเรียน (Pre-test)',
      shortTitle: 'ก่อนเรียน (Pre-test)',
      desc: 'วัดความรู้พื้นฐานก่อนเริ่มเรียนรายวิชา 21900-1005 เครือข่ายคอมพิวเตอร์ ครบทั้ง 6 หน่วย 17 สัปดาห์ (30 ข้อ • 30 นาที)',
      icon: 'compass'
    },
    posttest: {
      kind: 'posttest',
      title: 'แบบทดสอบหลังเรียน (Post-test)',
      shortTitle: 'หลังเรียน (Post-test)',
      desc: 'วัดผลสัมฤทธิ์ทางการเรียนหลังจบเนื้อหารายวิชา 21900-1005 เพื่อเปรียบเทียบพัฒนาการ (30 ข้อ • 30 นาที)',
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

  function getDraftKey(userId, kind) {
    return DRAFT_PREFIX + String(userId || 'anon') + ':' + String(kind || '');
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

  function renderResultHtml(kind, result) {
    var meta = KIND_META[kind] || KIND_META.pretest;
    var score = Number(result.score || 0);
    var maxScore = Number(result.max_score || 30);
    var pct = result.pct != null ? Number(result.pct) : (maxScore > 0 ? Math.round((score / maxScore) * 100) : 0);
    var isPreview = Boolean(result.is_preview);

    return (
      '<section class="card assessment-result-card" data-testid="assessment-result">' +
      '  <div class="assessment-result-head">' +
      '    <span class="badge ' + (isPreview ? 'badge-accent' : 'badge-success') + '">' +
      icon(isPreview ? 'users' : 'check-circle', 'nl-icon-sm') +
      '      <span>' + (isPreview ? 'ผลทดสอบในโหมดครู (ไม่ได้บันทึกลงคะแนนนักเรียน)' : 'บันทึกคะแนนเข้าระบบเรียบร้อยแล้ว') + '</span>' +
      '    </span>' +
      '    <h1 class="page-title" style="margin-top: 10px;">' + esc(meta.title) + '</h1>' +
      '  </div>' +
      '  <div class="assessment-score-hero">' +
      '    <div class="assessment-score-num mono" data-testid="assessment-result-score">' + score + ' / ' + maxScore + '</div>' +
      '    <div class="assessment-score-pct mono">' + pct + '%</div>' +
      '    <div class="assessment-score-meta">ส่งคำตอบเมื่อ: ' + esc(formatThaiDateTime(result.submitted_at)) + '</div>' +
      '  </div>' +
      '  <div class="local-notice-banner">' +
      icon('info', 'nl-icon-sm') +
      '    <span>เพื่อรักษาความยุติธรรมของการวัดพัฒนาการก่อนเรียน–หลังเรียน ระบบจะสงวนเฉลยคำตอบรายข้อไว้ที่ครูผู้สอนเท่านั้น</span>' +
      '  </div>' +
      '  <div class="assessment-result-actions">' +
      '    <a href="#/assessment" class="btn btn-primary" data-testid="assessment-back-hub-btn">กลับหน้าแบบทดสอบ</a>' +
      '    <a href="#/progress" class="btn btn-secondary">ดูความก้าวหน้า</a>' +
      '    <a href="#/home" class="btn btn-ghost">กลับหน้าหลัก</a>' +
      '  </div>' +
      '</section>'
    );
  }

  function renderHubView(container, ctx) {
    var signal = ctx && ctx.signal;
    var isTeacher = Boolean(NetLab.auth && typeof NetLab.auth.isTeacher === 'function' && NetLab.auth.isTeacher());
    document.title = 'แบบทดสอบก่อน/หลังเรียน | ' + (NetLab.COURSE_META ? NetLab.COURSE_META.code : '21900-1005');

    container.innerHTML =
      '<div class="container assessment-page" data-testid="assessment-hub">' +
      '  <section class="page-header-card">' +
      '    <span class="badge badge-primary">' + icon('book', 'nl-icon-sm') + '<span>แบบทดสอบวัดพัฒนาการรายวิชา 21900-1005</span></span>' +
      '    <h1 class="page-title" style="margin-top: 10px;">แบบทดสอบก่อนเรียน และหลังเรียน (30 ข้อ)</h1>' +
      '    <p class="section-subtitle">ทำแบบทดสอบได้ชุดละ 1 ครั้ง ใช้เวลาชุดละ 30 นาที คะแนนจะถูกตรวจและบันทึกฝั่งเซิร์ฟเวอร์อัตโนมัติ</p>' +
      (isTeacher
        ? '<div class="teacher-notice-box" style="margin-top: 12px;" data-testid="assessment-teacher-preview-banner">' +
          '<strong>โหมดครูผู้สอน:</strong> คุณสามารถกดเข้าดูและทดลองทำแบบทดสอบได้แม้จะยังไม่เปิดให้นักเรียน โดยคะแนนทดลองจะไม่ถูกบันทึก — เปิด/ปิดสิทธิ์สอบได้ที่ <a href="#/teacher">แดชบอร์ดครู</a>' +
          '</div>'
        : '') +
      '  </section>' +
      '  <div id="assessment-hub-body" class="card"><p style="color: var(--ink-muted);">กำลังโหลดสถานะแบบทดสอบ...</p></div>' +
      '</div>';

    var bodyEl = container.querySelector('#assessment-hub-body');

    (async function () {
      var db = NetLab.db;
      if (!db || typeof db.rpc !== 'function') {
        if (bodyEl && !(signal && signal.aborted)) {
          bodyEl.innerHTML = '<div class="login-error" role="alert">ระบบฐานข้อมูลยังไม่พร้อมใช้งาน</div>';
        }
        return;
      }
      try {
        var res = await db.rpc('get_my_prepost_status');
        if (signal && signal.aborted) return;
        if (res && res.error) throw new Error(res.error.message || 'ไม่สามารถโหลดสถานะแบบทดสอบได้');

        var data = (res && res.data) || {};
        var settingsList = Array.isArray(data.settings) ? data.settings : [];
        var settingsByKind = Object.create(null);
        for (var i = 0; i < settingsList.length; i++) {
          if (settingsList[i] && settingsList[i].kind) {
            settingsByKind[settingsList[i].kind] = settingsList[i];
          }
        }
        var subs = (data && data.submissions) || {};

        var cardsHtml = ['pretest', 'posttest'].map(function (k) {
          var meta = KIND_META[k];
          var setting = settingsByKind[k] || { kind: k, is_open: false, time_limit_minutes: 30 };
          var sub = subs[k] || null;
          var isOpen = Boolean(setting.is_open);
          var statusBadge = sub
            ? '<span class="badge badge-success" data-testid="assessment-status-' + esc(k) + '">ทำแบบทดสอบแล้ว</span>'
            : (isOpen
              ? '<span class="badge badge-primary" data-testid="assessment-status-' + esc(k) + '">เปิดให้เข้าสอบ</span>'
              : '<span class="badge badge-planned" data-testid="assessment-status-' + esc(k) + '">ยังไม่เปิดสอบ</span>');

          var ctaHtml = '';
          if (sub) {
            ctaHtml =
              '<div class="assessment-hub-score mono" data-testid="assessment-hub-score-' + esc(k) + '">คะแนนที่ได้: <strong>' + sub.score + ' / ' + sub.max_score + '</strong> (' + (sub.pct || 0) + '%)</div>' +
              '<a href="#/assessment/' + esc(k) + '" class="btn btn-secondary" data-testid="assessment-view-btn-' + esc(k) + '">ดูผลคะแนน</a>';
          } else if (isOpen || isTeacher) {
            var btnLabel = isTeacher
              ? 'ทดลองเปิดดูข้อสอบ (โหมดครู)'
              : (k === 'pretest' ? 'เริ่มทำแบบทดสอบก่อนเรียน' : 'เริ่มทำแบบทดสอบหลังเรียน');
            ctaHtml =
              '<a href="#/assessment/' + esc(k) + '" class="btn btn-primary" data-testid="assessment-start-btn-' + esc(k) + '">' +
              icon('arrow-right', 'nl-icon-sm') + '<span>' + esc(btnLabel) + '</span></a>';
          } else {
            ctaHtml =
              '<button type="button" class="btn btn-secondary" disabled data-testid="assessment-locked-btn-' + esc(k) + '">รอครูผู้สอนเปิดระบบสอบ</button>';
          }

          return (
            '<article class="card assessment-hub-card" data-testid="assessment-card-' + esc(k) + '">' +
            '  <div class="assessment-hub-card-head">' +
            '    <span class="badge badge-accent">' + icon(meta.icon, 'nl-icon-sm') + '<span>' + esc(meta.shortTitle) + '</span></span>' +
            statusBadge +
            '  </div>' +
            '  <h2 class="section-title">' + esc(meta.title) + '</h2>' +
            '  <p class="section-subtitle">' + esc(meta.desc) + '</p>' +
            '  <div class="assessment-hub-meta">เวลาจำกัด: <strong>' + esc(setting.time_limit_minutes || 30) + ' นาที</strong> • จำนวนข้อ: <strong>30 ข้อ</strong></div>' +
            '  <div class="assessment-hub-card-foot">' + ctaHtml + '</div>' +
            '</article>'
          );
        }).join('');

        if (bodyEl) {
          bodyEl.outerHTML = '<div class="assessment-hub-grid" data-testid="assessment-hub-grid">' + cardsHtml + '</div>';
        }
      } catch (err) {
        if (signal && signal.aborted) return;
        if (bodyEl) {
          bodyEl.innerHTML = '<div class="login-error" role="alert" data-testid="assessment-error">' + esc((err && err.message) || 'โหลดข้อมูลไม่สำเร็จ') + '</div>';
        }
      }
    })();

    return function () {};
  }

  function renderRunnerView(container, kind, ctx) {
    var signal = ctx && ctx.signal;
    var listenerOpts = signal ? { signal: signal } : false;
    var meta = KIND_META[kind];
    var auth = NetLab.auth || {};
    var userId = auth.user ? auth.user.id : 'anon';
    var draftKey = getDraftKey(userId, kind);

    document.title = meta.title + ' | ' + (NetLab.COURSE_META ? NetLab.COURSE_META.code : '21900-1005');

    var state = {
      phase: 'loading', // 'loading' | 'closed' | 'already_submitted' | 'active' | 'submitting' | 'result' | 'error'
      isPreview: false,
      timeLimitMin: 30,
      itemsById: Object.create(null),
      order: [],
      choiceOrders: Object.create(null),
      answers: Object.create(null),
      startedAt: Date.now(),
      confirmUnanswered: false,
      result: null,
      errorMsg: ''
    };

    var timerHandle = null;

    function stopTimer() {
      if (timerHandle) {
        global.clearInterval(timerHandle);
        timerHandle = null;
      }
    }

    function getRemainingSec() {
      var totalSec = Math.max(60, (state.timeLimitMin || 30) * 60);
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
        var id = state.order[i];
        if (state.answers[id]) cnt += 1;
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
          timerEl.classList.toggle('is-low', rem <= 180);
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
        var res = await db.rpc('submit_prepost_assessment', {
          p_kind: kind,
          p_answers: state.answers,
          p_duration_sec: elapsedSec
        });
        if (signal && signal.aborted) return;
        if (res && res.error) {
          throw new Error(res.error.message || 'ไม่สามารถส่งคำตอบได้');
        }
        removeDraft(draftKey);
        state.result = (res && res.data) || { score: 0, max_score: total, pct: 0, submitted_at: new Date().toISOString() };
        state.phase = 'result';
        render();
      } catch (err) {
        if (signal && signal.aborted) return;
        state.phase = 'active';
        state.errorMsg = (err && err.message === 'assessment_closed')
          ? 'แบบทดสอบถูกปิดรับคำตอบแล้ว'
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
          '<div class="container assessment-page">' +
          '  <div class="card"><p style="color: var(--ink-muted);">กำลังเตรียมชุดข้อสอบ ' + esc(meta.shortTitle) + '...</p></div>' +
          '</div>';
        return;
      }

      if (state.phase === 'closed') {
        container.innerHTML =
          '<div class="container assessment-page">' +
          '  <section class="card assessment-closed-card" data-testid="assessment-closed">' +
          '    <span class="badge badge-planned">' + icon('lock', 'nl-icon-sm') + '<span>ยังไม่เปิดให้ทำแบบทดสอบ</span></span>' +
          '    <h1 class="page-title" style="margin-top: 10px;">' + esc(meta.title) + '</h1>' +
          '    <p style="color: var(--ink-muted); margin-top: 6px;">ขณะนี้ครูผู้สอนยังไม่ได้เปิดให้เข้าทำแบบทดสอบชุดนี้ กรุณารอฟังคำชี้แจงจากครูผู้สอนในห้องเรียน</p>' +
          '    <div style="display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px;">' +
          '      <a href="#/assessment" class="btn btn-primary">กลับหน้าแบบทดสอบ</a>' +
          '      <a href="#/home" class="btn btn-ghost">กลับหน้าหลัก</a>' +
          '    </div>' +
          '  </section>' +
          '</div>';
        return;
      }

      if (state.phase === 'already_submitted' || state.phase === 'result') {
        container.innerHTML =
          '<div class="container assessment-page">' +
          renderResultHtml(kind, state.result || {}) +
          '</div>';
        return;
      }

      if (state.phase === 'error' && state.order.length === 0) {
        container.innerHTML =
          '<div class="container assessment-page">' +
          '  <section class="card">' +
          '    <div class="login-error" role="alert" data-testid="assessment-error">' + esc(state.errorMsg) + '</div>' +
          '    <div style="margin-top: 12px;"><a href="#/assessment" class="btn btn-secondary">กลับหน้าแบบทดสอบ</a></div>' +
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
          '    <span class="assessment-q-unit">หน่วยที่ ' + esc(item.unit) + ' • สัปดาห์ที่ ' + esc(item.week) + '</span>' +
          '  </div>' +
          '  <h2 class="assessment-q-stem">' + esc(item.stem) + '</h2>' +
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
        '<div class="container assessment-page" data-testid="assessment-runner" data-kind="' + esc(kind) + '">' +
        '  <div class="card assessment-runner-bar" data-testid="assessment-runner-bar">' +
        '    <div class="assessment-runner-title-wrap">' +
        '      <h1 class="assessment-runner-title">' + esc(meta.title) + '</h1>' +
        (state.isPreview
          ? '<span class="badge badge-accent">โหมดทดสอบสำหรับครู (ไม่บันทึกคะแนน)</span>'
          : '') +
        '    </div>' +
        '    <div class="assessment-runner-stats">' +
        '      <span class="badge badge-primary mono" data-testid="assessment-answered-count">ตอบแล้ว ' + answered + ' / ' + total + ' ข้อ</span>' +
        '      <span class="badge badge-amber mono assessment-timer' + (rem <= 180 ? ' is-low' : '') + '" data-testid="assessment-timer" aria-label="เวลาที่เหลือ">' + formatMmSs(rem) + '</span>' +
        '    </div>' +
        '    <div class="assessment-nav-pills" aria-label="นำทางรายข้อ">' + navPillsHtml + '</div>' +
        '  </div>' +
        (state.errorMsg ? '<div class="login-error" role="alert" data-testid="assessment-error">' + esc(state.errorMsg) + '</div>' : '') +
        '  <div class="assessment-questions-list">' + questionsHtml + '</div>' +
        '  <section class="card assessment-submit-card">' +
        confirmHtml +
        '    <div class="assessment-submit-row">' +
        '      <a href="#/assessment" class="btn btn-ghost">ออกกลับหน้าแบบทดสอบ</a>' +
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

      // Update selected visual class cleanly without full DOM re-render (preserves scroll position)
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

    (async function loadItems() {
      render();
      var db = NetLab.db;
      if (!db || typeof db.rpc !== 'function') {
        state.phase = 'error';
        state.errorMsg = 'ระบบฐานข้อมูลยังไม่พร้อมใช้งาน';
        render();
        return;
      }
      try {
        var res = await db.rpc('get_prepost_items', { p_kind: kind });
        if (signal && signal.aborted) return;
        if (res && res.error) throw new Error(res.error.message || 'ไม่สามารถโหลดข้อสอบได้');

        var payload = (res && res.data) || {};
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
          state.errorMsg = 'ยังไม่มีข้อมูลข้อสอบในระบบ';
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
        state.timeLimitMin = Number(payload.time_limit_minutes || 30);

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
  }

  NetLab.renderAssessmentView = function (container, kindParam, ctx) {
    if (!container) return function () {};
    var kind = parseKind(kindParam);
    if (!kind) {
      return renderHubView(container, ctx || {});
    }
    return renderRunnerView(container, kind, ctx || {});
  };
})(window);
