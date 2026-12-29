/* ==========================================================================
   NetLab 21900-1005 — 4-Pillar Unit Workspace View
   Modes: 'slides' | 'study' | 'lab' | 'practice'
   Exposes: window.NetLab.renderUnitWorkspace(container, unitId, mode, ctx)
   Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};

  /* Strictly in-memory session state for quiz answers, scores & practice drafts per R3 */
  var worksheetStateByUnit = {};
  var practiceDraftByUnit = {};
  var cachedLab = null;
  var activeLightbox = null;

  NetLab.resetWorkspaceSession = function () {
    worksheetStateByUnit = {};
    practiceDraftByUnit = {};
    closeDiagramLightbox(false);
    releaseCachedLab();
  };

  function esc(str) {
    return NetLab.escapeHtml ? NetLab.escapeHtml(str) : String(str || '');
  }

  function icon(name, cls) {
    return NetLab.icons && NetLab.icons.svg ? NetLab.icons.svg(name, cls) : '';
  }

  function isTeacherSession() {
    if (NetLab.auth && typeof NetLab.auth.isTeacher === 'function') {
      return Boolean(NetLab.auth.isTeacher());
    }
    return Boolean(NetLab.auth && NetLab.auth.user && NetLab.auth.role === 'teacher');
  }

  function closeDiagramLightbox(restoreFocus) {
    if (!activeLightbox) return;
    var lb = activeLightbox;
    activeLightbox = null;
    if (global.document) {
      global.document.removeEventListener('keydown', lb.onKeydown, true);
      if (global.document.body) {
        global.document.body.classList.remove('has-diagram-lightbox');
      }
    }
    if (lb.el && lb.el.parentNode) {
      lb.el.parentNode.removeChild(lb.el);
    }
    if (restoreFocus && lb.triggerEl && typeof lb.triggerEl.focus === 'function' && lb.triggerEl.isConnected) {
      lb.triggerEl.focus();
    }
  }

  function openDiagramLightbox(diagramId, triggerEl) {
    var entry = NetLab.DIAGRAMS && NetLab.DIAGRAMS[diagramId];
    if (!entry || typeof entry.renderSvg !== 'function' || !global.document || !global.document.body) {
      return;
    }
    closeDiagramLightbox(false);

    var overlay = global.document.createElement('div');
    overlay.className = 'diagram-lightbox';
    overlay.setAttribute('data-testid', 'diagram-lightbox');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'ขยายดูแผนภาพ');
    overlay.innerHTML =
      '<div class="diagram-lightbox-card">' +
      '  <div class="diagram-lightbox-head">' +
      '    <h2 class="diagram-lightbox-title">' + esc(entry.title || 'แผนภาพประกอบบทเรียน') + '</h2>' +
      '    <button type="button" class="btn btn-secondary btn-sm diagram-lightbox-close" data-testid="diagram-lightbox-close" aria-label="ปิดหน้าต่างขยายแผนภาพ">' +
      icon('close', 'nl-icon-sm') + '<span>ปิด</span>' +
      '    </button>' +
      '  </div>' +
      '  <div class="diagram-lightbox-canvas">' + entry.renderSvg() + '</div>' +
      (entry.caption ? '  <p class="diagram-lightbox-caption">' + esc(entry.caption) + '</p>' : '') +
      '</div>';

    function onBackdropOrCloseClick(evt) {
      if (evt.target === overlay || (evt.target && evt.target.closest && evt.target.closest('[data-testid="diagram-lightbox-close"]'))) {
        evt.preventDefault();
        closeDiagramLightbox(true);
      }
    }

    function onKeydown(evt) {
      if (evt.key === 'Escape') {
        evt.preventDefault();
        evt.stopImmediatePropagation();
        closeDiagramLightbox(true);
      }
    }

    overlay.addEventListener('click', onBackdropOrCloseClick);
    global.document.addEventListener('keydown', onKeydown, true);
    global.document.body.classList.add('has-diagram-lightbox');
    global.document.body.appendChild(overlay);

    activeLightbox = {
      el: overlay,
      triggerEl: triggerEl || null,
      onKeydown: onKeydown
    };

    var closeBtn = overlay.querySelector('[data-testid="diagram-lightbox-close"]');
    if (closeBtn && typeof closeBtn.focus === 'function') {
      closeBtn.focus();
    }
  }

  function normalizeAnswer(str) {
    return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function deterministicShuffle(arr, seedStr) {
    var list = Array.isArray(arr) ? arr.slice() : [];
    if (list.length <= 1) return list;
    var s = String(seedStr || '') + ':' + list.length;
    var hash = 2166136261;
    for (var i = 0; i < s.length; i++) {
      hash ^= s.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    for (var j = list.length - 1; j > 0; j--) {
      hash ^= hash << 13;
      hash ^= hash >>> 17;
      hash ^= hash << 5;
      var k = (hash >>> 0) % (j + 1);
      var tmp = list[j];
      list[j] = list[k];
      list[k] = tmp;
    }
    return list;
  }

  function getOrderedOptions(item) {
    return deterministicShuffle(item && item.options, item && item.id);
  }

  function getMatchingRightOptions(item) {
    var pairs = Array.isArray(item && item.pairs) ? item.pairs : [];
    var rights = pairs.map(function (p) { return p && p.right != null ? String(p.right) : ''; });
    if (rights.length <= 1) return rights;
    var shuffled = deterministicShuffle(rights, String(item.id || '') + ':match');
    var allSame = true;
    for (var i = 0; i < shuffled.length; i++) {
      if (normalizeAnswer(shuffled[i]) !== normalizeAnswer(rights[i])) {
        allSame = false;
        break;
      }
    }
    if (allSame) {
      shuffled.push(shuffled.shift());
    }
    return shuffled;
  }

  function getInitialOrder(item) {
    var correct = Array.isArray(item && item.correctOrder)
      ? item.correctOrder.map(function (s) { return String(s || ''); })
      : [];
    if (correct.length <= 1) return correct;
    var shuffled = deterministicShuffle(correct, String(item.id || '') + ':order');
    var isIdentical = true;
    for (var i = 0; i < shuffled.length; i++) {
      if (normalizeAnswer(shuffled[i]) !== normalizeAnswer(correct[i])) {
        isIdentical = false;
        break;
      }
    }
    if (isIdentical) {
      var swapIdx = 1;
      for (var m = 1; m < shuffled.length; m++) {
        if (normalizeAnswer(shuffled[m]) !== normalizeAnswer(shuffled[0])) {
          swapIdx = m;
          break;
        }
      }
      var tmp = shuffled[0];
      shuffled[0] = shuffled[swapIdx];
      shuffled[swapIdx] = tmp;
    }
    return shuffled;
  }

  function getQuizTypeMeta(item) {
    var type = item && item.type ? String(item.type) : 'input';
    if (type === 'choice') return { label: 'เลือกตอบ', cls: 'quiz-type-choice' };
    if (type === 'matching') return { label: 'จับคู่', cls: 'quiz-type-matching' };
    if (type === 'ordering') return { label: 'เรียงลำดับ', cls: 'quiz-type-ordering' };
    if (type === 'classify') return { label: 'จัดหมวดหมู่', cls: 'quiz-type-classify' };
    if (type === 'analysis') return { label: 'วิเคราะห์กรณีศึกษา', cls: 'quiz-type-analysis' };
    return { label: 'เติมคำสั้น', cls: 'quiz-type-input' };
  }

  function isRepeatedSingleChar(str) {
    var compact = String(str || '').replace(/\s+/g, '');
    if (compact.length < 4) return false;
    return /^(.)\1+$/.test(compact);
  }

  function evaluateAnalysis(item, text) {
    var raw = String(text || '').trim();
    var minLen = Number(item && item.minLength) || 20;
    var lenOk = raw.length >= minLen && !isRepeatedSingleChar(raw);
    var lower = raw.toLowerCase();
    var concepts = Array.isArray(item && item.rubricConcepts) ? item.rubricConcepts : [];
    var matchedCount = 0;
    var results = concepts.map(function (c) {
      var kws = Array.isArray(c && c.keywords) ? c.keywords : [];
      var hit = false;
      for (var i = 0; i < kws.length; i++) {
        var kw = String(kws[i] || '').trim().toLowerCase();
        if (kw && lower.indexOf(kw) !== -1) {
          hit = true;
          break;
        }
      }
      if (hit) matchedCount += 1;
      return { label: (c && c.label) || '', matched: hit };
    });
    var required = typeof (item && item.requiredConcepts) === 'number'
      ? item.requiredConcepts
      : (concepts.length <= 1 ? concepts.length : Math.min(2, concepts.length));
    return {
      passed: Boolean(lenOk && matchedCount >= required),
      lenOk: lenOk,
      repeated: isRepeatedSingleChar(raw),
      length: raw.length,
      minLength: minLen,
      matchedCount: matchedCount,
      required: required,
      totalConcepts: concepts.length,
      results: results
    };
  }

  function renderTableHtml(table, tableClass) {
    if (!table || !Array.isArray(table.headers) || !Array.isArray(table.rows)) return '';
    var headCells = table.headers
      .map(function (h) {
        return '<th scope="col">' + esc(h) + '</th>';
      })
      .join('');
    var bodyRows = table.rows
      .map(function (row) {
        var cells = row
          .map(function (cell) {
            return '<td>' + esc(cell) + '</td>';
          })
          .join('');
        return '<tr>' + cells + '</tr>';
      })
      .join('');
    return (
      '<div class="table-scroll">' +
      '  <table class="' + esc(tableClass || 'data-table') + '">' +
      '    <thead><tr>' + headCells + '</tr></thead>' +
      '    <tbody>' + bodyRows + '</tbody>' +
      '  </table>' +
      '</div>'
    );
  }

  function renderUnitSwitcherHtml(activeUnitId, activeMode) {
    var highlights = NetLab.DEMO_HIGHLIGHTS || [];
    var units = NetLab.UNITS || [];
    if (!highlights.length) return '';

    var optGroupsHtml = units
      .map(function (u) {
        var groupItems = highlights.filter(function (h) { return h.unitId === u.id; });
        if (!groupItems.length) return '';
        var opts = groupItems
          .map(function (item) {
            var sel = item.id === activeUnitId ? ' selected' : '';
            return '<option value="' + esc(item.id) + '"' + sel + '>' + esc(item.weekLabel) + ': ' + esc(item.title) + '</option>';
          })
          .join('');
        return '<optgroup label="' + esc(u.code + ' — ' + u.title) + '">' + opts + '</optgroup>';
      })
      .join('');

    return (
      '<div class="lesson-picker" data-testid="unit-switcher">' +
      '  <label for="unit-switcher-select">เปลี่ยนบทเรียน</label>' +
      '  <select id="unit-switcher-select" class="unit-switcher-select" data-unit-select="' + esc(activeMode) + '">' +
      optGroupsHtml +
      '  </select>' +
      '</div>'
    );
  }

  function renderSlideKeyStats(stats) {
    if (!Array.isArray(stats) || !stats.length) return '';
    return (
      '<div class="slide-stats-grid" data-testid="slide-key-stats">' +
      stats.map(function (st) {
        return (
          '<div class="slide-stat-card">' +
          '  <div class="slide-stat-val mono">' + esc(st.value) + '</div>' +
          '  <div class="slide-stat-label">' + esc(st.label) + '</div>' +
          (st.note ? '  <div class="slide-stat-note">' + esc(st.note) + '</div>' : '') +
          '</div>'
        );
      }).join('') +
      '</div>'
    );
  }

  function renderSlideVisualCards(cards) {
    if (!Array.isArray(cards) || !cards.length) return '';
    return (
      '<div class="slide-visual-cards" data-testid="slide-visual-cards">' +
      cards.map(function (c) {
        return (
          '<article class="slide-visual-card">' +
          '  <div class="slide-visual-card-head">' +
          '    <span class="slide-visual-icon">' + icon(c.icon || 'layers', 'nl-icon-sm') + '</span>' +
          (c.badge ? '    <span class="badge badge-primary">' + esc(c.badge) + '</span>' : '') +
          '  </div>' +
          '  <h3 class="slide-visual-card-title">' + esc(c.title) + '</h3>' +
          '  <p class="slide-visual-card-desc">' + esc(c.desc) + '</p>' +
          '</article>'
        );
      }).join('') +
      '</div>'
    );
  }

  function renderSlideCompare(compare) {
    if (!compare || !compare.left || !compare.right) return '';
    function renderCol(col, cls) {
      var itemsHtml = Array.isArray(col.items) && col.items.length
        ? '<ul class="slide-compare-list">' +
          col.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') +
          '</ul>'
        : '';
      return (
        '<div class="slide-compare-col ' + cls + '">' +
        '  <div class="slide-compare-head">' +
        '    <h3 class="slide-compare-title">' + esc(col.title) + '</h3>' +
        (col.badge ? '    <span class="badge ' + (cls === 'is-left' ? 'badge-primary' : 'badge-accent') + '">' + esc(col.badge) + '</span>' : '') +
        '  </div>' +
        itemsHtml +
        '</div>'
      );
    }
    return (
      '<div class="slide-compare-grid" data-testid="slide-compare">' +
      renderCol(compare.left, 'is-left') +
      renderCol(compare.right, 'is-right') +
      '</div>'
    );
  }

  function renderSlideSteps(steps) {
    if (!Array.isArray(steps) || !steps.length) return '';
    return (
      '<ol class="slide-steps-flow" data-testid="slide-steps">' +
      steps.map(function (st, idx) {
        return (
          '<li class="slide-step-card">' +
          '  <div class="slide-step-head">' +
          '    <span class="slide-step-num mono">' + (idx + 1) + '</span>' +
          (st.label ? '    <span class="slide-step-tag">' + esc(st.label) + '</span>' : '') +
          '  </div>' +
          '  <strong class="slide-step-title">' + esc(st.title) + '</strong>' +
          (st.desc ? '  <p class="slide-step-desc">' + esc(st.desc) + '</p>' : '') +
          '</li>'
        );
      }).join('') +
      '</ol>'
    );
  }

  function renderSlideCliExample(cli) {
    if (!cli || !Array.isArray(cli.lines) || !cli.lines.length) return '';
    var linesHtml = cli.lines.map(function (line) {
      if (typeof line === 'string') {
        var isCmd = /^(\$|C:\\>|PS>|#|>)/.test(line.trim());
        return '<span class="slide-cli-line' + (isCmd ? ' is-cmd' : '') + '">' + esc(line) + '</span>';
      }
      var cls = line.kind === 'cmd' ? ' is-cmd' : line.kind === 'ok' ? ' is-ok' : line.kind === 'warn' ? ' is-warn' : '';
      return '<span class="slide-cli-line' + cls + '">' + esc(line.text) + '</span>';
    }).join('');
    return (
      '<div class="slide-cli-box" data-testid="slide-cli-example">' +
      '  <div class="slide-cli-bar">' +
      '    <span class="slide-cli-dots" aria-hidden="true"><span></span><span></span><span></span></span>' +
      '    <span class="slide-cli-title mono">' + esc(cli.title || 'Command Prompt / Terminal') + '</span>' +
      '  </div>' +
      '  <pre class="slide-cli-body"><code>' + linesHtml + '</code></pre>' +
      '</div>'
    );
  }

  function renderDiagramFigure(diagramId, extraClass) {
    if (!diagramId || typeof NetLab.renderDiagram !== 'function') return '';
    var rendered = NetLab.renderDiagram(diagramId, extraClass || '');
    if (!rendered) return '';
    if (/^\s*<figure\b/i.test(rendered)) {
      return rendered;
    }
    var diagMeta = NetLab.DIAGRAMS && NetLab.DIAGRAMS[diagramId];
    var hasCaption = /<figcaption\b/i.test(rendered);
    var captionHtml = (!hasCaption && diagMeta && diagMeta.caption)
      ? '<figcaption class="nl-diagram-caption">' + esc(diagMeta.caption) + '</figcaption>'
      : '';
    return (
      '<figure class="nl-diagram-figure" data-testid="diagram-' + esc(diagramId) + '">' +
      rendered +
      captionHtml +
      '</figure>'
    );
  }

  function renderUnitProgressBadgeInner(unitId) {
    var status = NetLab.progress && typeof NetLab.progress.getLessonStatus === 'function'
      ? NetLab.progress.getLessonStatus(unitId)
      : 'not-started';
    if (status === 'complete') {
      return {
        cls: 'badge badge-demo progress-badge is-complete',
        html: icon('check-circle', 'nl-icon-sm') + '<span>✓ เรียนแล้ว</span>'
      };
    }
    if (status === 'in-progress') {
      return {
        cls: 'badge badge-primary progress-badge is-progress',
        html: icon('clock', 'nl-icon-sm') + '<span>กำลังเรียน</span>'
      };
    }
    return {
      cls: 'badge progress-badge',
      html: '<span>ยังไม่บันทึก</span>'
    };
  }

  function syncWorkspaceProgressBadge(container, unitId) {
    if (!container || isTeacherSession()) return;
    var badgeEl = container.querySelector('[data-testid="unit-progress-badge"]');
    if (!badgeEl) return;
    var info = renderUnitProgressBadgeInner(unitId);
    badgeEl.className = info.cls;
    badgeEl.innerHTML = info.html;
  }

  function renderHeaderHtml(unit, mode) {
    var isTeacher = isTeacherSession();
    var slideCount = Array.isArray(unit.slides) ? unit.slides.length : 0;
    var objectives = Array.isArray(unit.objectives) ? unit.objectives : [];
    var objectivesHtml = objectives
      .map(function (obj) {
        return '<li>' + esc(obj) + '</li>';
      })
      .join('');
    var metaBadgeHtml = isTeacher
      ? '<span class="badge badge-accent" data-testid="teacher-mode-badge">' + icon('users', 'nl-icon-sm') + '<span>โหมดผู้สอน • Preview สื่อการสอน</span></span>'
      : (function () {
          var progressBadge = renderUnitProgressBadgeInner(unit.id);
          return '<span class="' + esc(progressBadge.cls) + '" data-testid="unit-progress-badge">' + progressBadge.html + '</span>';
        })();

    return (
      '<section class="workspace-header unit-accent-' + esc(unit.id) + '" aria-label="หัวข้อหน่วยการเรียนและแถบสลับเสาการเรียนรู้">' +
      '  <div class="workspace-top-meta">' +
      '    <nav class="workspace-breadcrumb" aria-label="เส้นทางนำทาง">' +
      '      <a href="#/home">หน้าหลัก</a>' +
      icon('chevron-right', 'nl-icon-sm') +
      '      <a href="#/roadmap">แผน 17 สัปดาห์</a>' +
      icon('chevron-right', 'nl-icon-sm') +
      '      <span>' + esc(unit.weekLabel) + '</span>' +
      '    </nav>' +
      '    <div class="workspace-meta-badges">' +
      metaBadgeHtml +
      '    </div>' +
      '  </div>' +
      '  <div class="workspace-title-row">' +
      '    <h1 class="workspace-heading">' + esc(unit.title) + '</h1>' +
      '  </div>' +
      '<details class="lesson-picker-disclosure" open>' +
      '  <summary>เปลี่ยนบทเรียน</summary>' +
      renderUnitSwitcherHtml(unit.id, mode) +
      '</details>' +
      '  <p class="activity-nav-label">กิจกรรมในบทเรียน <span>เรียงตามลำดับการเรียนรู้รายสัปดาห์</span></p>' +
      '  <nav class="pillar-tabs" aria-label="กิจกรรมในบทเรียน">' +
      '    <a href="#/unit/' + esc(unit.id) + '/pretest" class="pillar-tab' + (mode === 'pretest' ? ' is-active' : '') + '"' +
      (mode === 'pretest' ? ' aria-current="page"' : '') + ' data-testid="pillar-tab-pretest">' +
      '      <span class="pillar-step-num">1</span>' +
      icon('compass', 'nl-icon-sm') +
      '      <span>ก่อนเรียน</span>' +
      '    </a>' +
      '    <a href="#/unit/' + esc(unit.id) + '/slides" class="pillar-tab' + (mode === 'slides' ? ' is-active' : '') + '"' +
      (mode === 'slides' ? ' aria-current="page"' : '') + ' data-testid="pillar-tab-slides">' +
      '      <span class="pillar-step-num">2</span>' +
      icon('slides', 'nl-icon-sm') +
      '      <span>สไลด์ (' + slideCount + ' หน้า)</span>' +
      '    </a>' +
      '    <a href="#/unit/' + esc(unit.id) + '/study" class="pillar-tab' + (mode === 'study' ? ' is-active' : '') + '"' +
      (mode === 'study' ? ' aria-current="page"' : '') + ' data-testid="pillar-tab-study">' +
      '      <span class="pillar-step-num">3</span>' +
      icon('book', 'nl-icon-sm') +
      '      <span>เนื้อหาและใบงาน</span>' +
      '    </a>' +
      '    <a href="#/unit/' + esc(unit.id) + '/lab" class="pillar-tab' + (mode === 'lab' ? ' is-active' : '') + '"' +
      (mode === 'lab' ? ' aria-current="page"' : '') + ' data-testid="pillar-tab-lab">' +
      '      <span class="pillar-step-num">4</span>' +
      icon('flask', 'nl-icon-sm') +
      '      <span>ทดลองแล็บ</span>' +
      '    </a>' +
      '    <a href="#/unit/' + esc(unit.id) + '/practice" class="pillar-tab' + (mode === 'practice' ? ' is-active' : '') + '"' +
      (mode === 'practice' ? ' aria-current="page"' : '') + ' data-testid="pillar-tab-practice">' +
      '      <span class="pillar-step-num">5</span>' +
      icon('clipboard', 'nl-icon-sm') +
      '      <span>ฝึกปฏิบัติ</span>' +
      '    </a>' +
      '    <a href="#/unit/' + esc(unit.id) + '/posttest" class="pillar-tab' + (mode === 'posttest' ? ' is-active' : '') + '"' +
      (mode === 'posttest' ? ' aria-current="page"' : '') + ' data-testid="pillar-tab-posttest">' +
      '      <span class="pillar-step-num">6</span>' +
      icon('award', 'nl-icon-sm') +
      '      <span>หลังเรียน</span>' +
      '    </a>' +
      '  </nav>' +
      (objectivesHtml
        ? '<details class="objectives-disclosure">' +
          '  <summary>' + icon('info', 'nl-icon-sm') + '<span>จุดประสงค์การเรียนรู้ (' + objectives.length + ' ข้อ)</span></summary>' +
          '  <ul class="workspace-objectives" aria-label="จุดประสงค์การเรียนรู้">' + objectivesHtml + '</ul>' +
          '</details>'
        : '') +
      '</section>'
    );
  }

  /* ======================================================================
     Mode 1: Interactive Lab + Contextual Review Bridge
     ====================================================================== */
  function releaseCachedLab() {
    if (!cachedLab) return;
    var lab = cachedLab;
    cachedLab = null;
    lab.controller.abort();
    if (typeof lab.unmount === 'function') lab.unmount();
  }

  function mountLabMode(bodyEl, unit, ctx) {
    bodyEl.innerHTML =
      '<div class="review-bridge" data-testid="lab-review-bridge">' +
      '  <div class="review-bridge-copy">' +
      icon('info', 'nl-icon-sm') +
      '    <span>ติดขัดหรือไม่เข้าใจขั้นตอน? เปิดดูสไลด์หรือใบเนื้อหาทบทวนได้ทันที</span>' +
      '  </div>' +
      '  <div class="review-bridge-actions">' +
      '    <a href="#/unit/' + esc(unit.id) + '/slides" class="btn btn-sm review-bridge-btn" data-testid="jump-to-slides">' +
      icon('slides', 'nl-icon-sm') + '<span>เปิดสไลด์</span>' +
      '    </a>' +
      '    <a href="#/unit/' + esc(unit.id) + '/study" class="btn btn-sm review-bridge-btn" data-testid="jump-to-study">' +
      icon('book', 'nl-icon-sm') + '<span>อ่านใบเนื้อหา / ใบงาน</span>' +
      '    </a>' +
      '    <a href="#/unit/' + esc(unit.id) + '/practice" class="btn btn-sm review-bridge-btn" data-testid="jump-to-practice">' +
      icon('clipboard', 'nl-icon-sm') + '<span>คู่มือปฏิบัติการ</span>' +
      '    </a>' +
      '  </div>' +
      '</div>' +
      '<div id="unit-lab-mount" data-testid="lab-container"></div>';

    var labHost = bodyEl.querySelector('[data-testid="lab-container"]');
    var labMod = NetLab.labs && NetLab.labs[unit.id];
    if (!labHost || !labMod || typeof labMod.mount !== 'function') {
      if (labHost) {
        labHost.innerHTML =
          '<div class="card">' +
          '  <p style="color: var(--ink-muted);">ไม่พบโมดูลกิจกรรมทดลองสำหรับหน่วย ' + esc(unit.id) + ' กรุณารีเฟรชหน้าเว็บหรือเลือกหน่วยอื่น</p>' +
          '</div>';
      }
      return null;
    }

    if (cachedLab && cachedLab.unitId === unit.id) {
      labHost.replaceWith(cachedLab.host);
      return null;
    }
    releaseCachedLab();
    var controller = new AbortController();
    var ret = labMod.mount(labHost, Object.assign({}, ctx, { signal: controller.signal }));
    cachedLab = {
      unitId: unit.id,
      host: labHost,
      controller: controller,
      unmount: typeof ret === 'function' ? ret : ret && typeof ret.unmount === 'function'
        ? function () { ret.unmount(); } : null
    };
    return null;
  }

  /* ======================================================================
     Mode 2: Slide Viewer + Keyboard Navigation + Reverse Bridge
     ====================================================================== */
  function mountSlidesMode(bodyEl, unit, ctx, rootContainer) {
    var slides = Array.isArray(unit.slides) ? unit.slides : [];
    if (slides.length === 0) {
      bodyEl.innerHTML =
        '<div class="card" data-testid="slide-viewer"><p>ยังไม่มีข้อมูลสไลด์สำหรับหน่วยนี้</p></div>';
      return null;
    }

    var isTeacher = isTeacherSession();
    var savedLesson = !isTeacher && NetLab.progress && NetLab.progress.getState().lessons[unit.id];
    var idx = savedLesson ? savedLesson.lastSlide : 0;
    if (idx < 0 || idx >= slides.length) idx = 0;

    bodyEl.innerHTML =
      '<div class="slide-viewer" data-testid="slide-viewer">' +
      '  <div class="slide-layout">' +
      '    <aside class="slide-sidebar" aria-label="สารบัญสไลด์บทเรียน">' +
      '      <details class="slide-outline-disclosure" open>' +
      '        <summary class="slide-outline-summary"></summary>' +
      '        <div class="slide-outline-list" id="slide-outline-list"></div>' +
      '      </details>' +
      '    </aside>' +
      '    <article class="slide-stage" aria-live="polite" tabindex="0" id="slide-stage-panel"></article>' +
      '  </div>' +
      '  <div class="reverse-bridge">' +
      '    <div class="reverse-bridge-copy">' +
      '      <span>พร้อมแล้ว? ทดลองเล่นกิจกรรมโต้ตอบ หรือเข้าไปอ่านใบเนื้อหา/ทำใบงานทบทวนความเข้าใจ</span>' +
      '    </div>' +
      '    <div class="review-bridge-actions">' +
      '      <a href="#/unit/' + esc(unit.id) + '/study" class="btn btn-secondary btn-sm" data-testid="jump-to-study">' +
      icon('book', 'nl-icon-sm') + '<span>อ่านใบเนื้อหา / ทำใบงาน</span>' +
      '      </a>' +
      '      <a href="#/unit/' + esc(unit.id) + '/lab" class="btn btn-primary btn-sm" data-testid="jump-to-lab">' +
      icon('flask', 'nl-icon-sm') + '<span>พร้อมแล้ว? ทดลองเล่นกิจกรรมโต้ตอบ</span>' +
      '      </a>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    var viewerEl = bodyEl.querySelector('[data-testid="slide-viewer"]');
    var outlineEl = bodyEl.querySelector('#slide-outline-list');
    var stageEl = bodyEl.querySelector('#slide-stage-panel');
    var disclosureEl = bodyEl.querySelector('.slide-outline-disclosure');
    var summaryEl = bodyEl.querySelector('.slide-outline-summary');
    var mobileOutline = global.matchMedia('(max-width: 640px)');
    var isFocusMode = false;

    function setFocusMode(enabled, restoreFocus) {
      isFocusMode = Boolean(enabled);
      if (viewerEl) {
        viewerEl.classList.toggle('is-slide-focus', isFocusMode);
      }
      if (global.document && global.document.body) {
        global.document.body.classList.toggle('has-slide-focus', isFocusMode);
      }
      var toggleBtn = stageEl && stageEl.querySelector('[data-testid="slide-focus-toggle"]');
      if (toggleBtn) {
        toggleBtn.classList.toggle('is-active', isFocusMode);
        toggleBtn.setAttribute('aria-pressed', isFocusMode ? 'true' : 'false');
        toggleBtn.innerHTML =
          icon(isFocusMode ? 'close' : 'monitor', 'nl-icon-sm') +
          '<span>' + (isFocusMode ? 'ออกจากโหมดเต็มจอ' : 'โหมดอ่านเต็มจอ') + '</span>';
        if (restoreFocus && typeof toggleBtn.focus === 'function') {
          toggleBtn.focus();
        }
      }
    }

    function jumpToSlide() {
      stageEl.focus({ preventScroll: true });
      stageEl.scrollIntoView({ block: 'start' });
    }


    function syncOutlineLayout() {
      disclosureEl.open = !mobileOutline.matches;
    }

    syncOutlineLayout();
    mobileOutline.addEventListener('change', syncOutlineLayout);

    function renderSlide() {
      if (!isTeacher && NetLab.progress) {
        NetLab.progress.markSlideVisited(unit.id, idx);
        syncWorkspaceProgressBadge(rootContainer, unit.id);
      }
      var lessonProgress = !isTeacher && NetLab.progress && NetLab.progress.getState().lessons[unit.id];
      var visitedCount = lessonProgress ? lessonProgress.slideVisits.filter(function (n) {
        return n < slides.length;
      }).length : 0;
      var s = slides[idx];
      summaryEl.innerHTML = 'สารบัญสไลด์ · ' + (idx + 1) + ' / ' + slides.length +
        '<span class="slide-outline-current"> · ' + esc(s.title) + '</span>';

      if (outlineEl) {
        outlineEl.innerHTML = slides
          .map(function (item, i) {
            var activeCls = i === idx ? ' is-active' : '';
            return (
              '<button type="button" class="slide-outline-btn' + activeCls + '" data-slide-index="' + i + '"' +
              (i === idx ? ' aria-current="true"' : '') + '>' +
              '<span class="mono" style="font-weight: 700; min-width: 24px;">' + (i + 1) + '.</span>' +
              '<span>' + esc(item.title) + '</span>' +
              '</button>'
            );
          })
          .join('');
      }

      if (stageEl) {
        var bulletsHtml = Array.isArray(s.bullets) && s.bullets.length
          ? '<ul class="slide-bullets">' +
            s.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') +
            '</ul>'
          : '';
        var keyStatsHtml = renderSlideKeyStats(s.keyStats);
        var visualCardsHtml = renderSlideVisualCards(s.visualCards);
        var compareHtml = renderSlideCompare(s.compare);
        var stepsHtml = renderSlideSteps(s.steps);
        var cliHtml = renderSlideCliExample(s.cliExample);
        var diagramHtml = s.diagram ? renderDiagramFigure(s.diagram, 'nl-diagram-slide') : '';
        var tableHtml = s.table ? renderTableHtml(s.table, 'slide-table') : '';
        var takeawayHtml = s.takeaway
          ? '<div class="slide-takeaway">' +
            '  <div style="display: inline-flex; align-items: center; gap: 6px; font-weight: 700; margin-bottom: 4px;">' +
            icon('check-circle', 'nl-icon-sm') + '<span>ประเด็นสำคัญ</span>' +
            '  </div>' +
            '  <div>' + esc(s.takeaway) + '</div>' +
            '</div>'
          : '';

        var pct = Math.round(((idx + 1) / slides.length) * 100);
        var leftCol = bulletsHtml + visualCardsHtml + stepsHtml;
        var rightCol = diagramHtml + cliHtml;
        var useSplit = s.layout === 'split' && Boolean(leftCol) && Boolean(rightCol);
        var bodyContentHtml = '';

        if (useSplit) {
          bodyContentHtml =
            keyStatsHtml +
            '<div class="slide-split-grid" data-testid="slide-split-layout">' +
            '  <div class="slide-split-col">' + leftCol + '</div>' +
            '  <div class="slide-split-col">' + rightCol + '</div>' +
            '</div>' +
            compareHtml +
            tableHtml;
        } else {
          bodyContentHtml =
            keyStatsHtml +
            diagramHtml +
            visualCardsHtml +
            compareHtml +
            stepsHtml +
            cliHtml +
            bulletsHtml +
            tableHtml;
        }

        stageEl.innerHTML =
          '<div class="slide-progress-track" aria-hidden="true">' +
          '  <div class="slide-progress-fill" data-testid="slide-progress-fill" style="width: ' + pct + '%;"></div>' +
          '</div>' +
          '<div class="slide-stage-meta">' +
          '  <div class="slide-stage-meta-badges">' +
          '    <span class="badge badge-primary">' + esc(s.tag || unit.weekLabel) + '</span>' +
          '    <span class="badge">สไลด์ที่ ' + (idx + 1) + ' จาก ' + slides.length + ' (ใช้ปุ่มลูกศรซ้าย/ขวาได้)</span>' +
          '  </div>' +
          '  <button type="button" class="btn btn-sm slide-focus-toggle-btn' + (isFocusMode ? ' is-active' : '') + '" data-testid="slide-focus-toggle" aria-pressed="' + (isFocusMode ? 'true' : 'false') + '">' +
          icon(isFocusMode ? 'close' : 'monitor', 'nl-icon-sm') +
          '    <span>' + (isFocusMode ? 'ออกจากโหมดเต็มจอ' : 'โหมดอ่านเต็มจอ') + '</span>' +
          '  </button>' +
          '</div>' +
          '<h2 class="slide-stage-title">' + esc(s.title) + '</h2>' +
          (s.lead ? '<p class="slide-stage-lead">' + esc(s.lead) + '</p>' : '') +
          bodyContentHtml +
          takeawayHtml +
          (isTeacher
            ? '<p class="slide-visit-note" data-testid="teacher-slide-note">สไลด์ที่ ' + (idx + 1) + ' จาก ' + slides.length + ' หน้า • โหมดผู้สอน (ไม่บันทึกความก้าวหน้าส่วนตัว)</p>'
            : '<p class="slide-visit-note">เปิดดูแล้ว ' + visitedCount + ' จาก ' + slides.length + ' หน้า</p>') +
          '<div class="slide-controls">' +
          '  <button type="button" class="btn btn-secondary btn-sm" data-testid="slide-prev"' + (idx === 0 ? ' disabled' : '') + '>' +
          icon('chevron-left', 'nl-icon-sm') + '<span>สไลด์ก่อนหน้า</span>' +
          '  </button>' +
          '  <span class="slide-counter" data-testid="slide-counter">' + (idx + 1) + ' / ' + slides.length + '</span>' +
          '  <button type="button" class="btn btn-primary btn-sm" data-testid="slide-next"' + (idx === slides.length - 1 ? ' disabled' : '') + '>' +
          '<span>สไลด์ถัดไป</span>' + icon('chevron-right', 'nl-icon-sm') +
          '  </button>' +
          '</div>' +
          (idx === slides.length - 1
            ? '<a class="btn btn-primary slide-finish-link" href="#/unit/' + esc(unit.id) +
              '/study" data-testid="slide-finish-study">อ่านเนื้อหาและทำใบงาน</a>'
            : '');
      }
    }

    function focusSlideControl(control) {
      if (control === 'focus-toggle') {
        var toggle = stageEl.querySelector('[data-testid="slide-focus-toggle"]');
        if (toggle) toggle.focus();
        return;
      }
      if (control === 'focus-stage') {
        if (stageEl) stageEl.focus({ preventScroll: true });
        return;
      }
      var next = stageEl.querySelector('[data-testid="slide-next"]');
      var prev = stageEl.querySelector('[data-testid="slide-prev"]');
      var focusEl = control === 'outline'
        ? outlineEl.querySelector('[data-slide-index="' + idx + '"]')
        : control === 'prev' ? prev : next;
      if (focusEl && focusEl.disabled) focusEl = control === 'prev' ? next : prev;
      if (focusEl && !focusEl.disabled) focusEl.focus();
    }

    function handleClick(evt) {
      var target = evt.target;
      if (!target || !target.closest) return;

      if (target.closest('[data-testid="slide-focus-toggle"]')) {
        setFocusMode(!isFocusMode, true);
        return;
      }

      var outlineBtn = target.closest('[data-slide-index]');
      if (outlineBtn) {
        var nextIdx = parseInt(outlineBtn.getAttribute('data-slide-index'), 10);
        if (!isNaN(nextIdx) && nextIdx >= 0 && nextIdx < slides.length) {
          idx = nextIdx;
          renderSlide();
          if (mobileOutline.matches) {
            disclosureEl.open = false;
            jumpToSlide();
          } else {
            focusSlideControl('outline');
          }
        }
        return;
      }

      if (target.closest('[data-testid="slide-prev"]')) {
        if (idx > 0) {
          idx -= 1;
          renderSlide();
          focusSlideControl('prev');
        }
        return;
      }

      if (target.closest('[data-testid="slide-next"]')) {
        if (idx < slides.length - 1) {
          idx += 1;
          renderSlide();
          focusSlideControl('next');
        }
      }
    }

    function handleKeydown(evt) {
      if (evt.defaultPrevented || evt.isComposing || evt.altKey || evt.ctrlKey || evt.metaKey || evt.shiftKey) return;
      if (activeLightbox) return;
      if (evt.key === 'Escape' && isFocusMode) {
        evt.preventDefault();
        setFocusMode(false, true);
        return;
      }
      if (evt.key !== 'ArrowLeft' && evt.key !== 'ArrowRight') return;
      var active = global.document && global.document.activeElement;
      if (active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))) return;
      var inBody = active && bodyEl.contains(active);
      if (!inBody && !isFocusMode) return;
      var control = active && active.matches && active.matches('.slide-outline-btn') ? 'outline'
        : active && active.matches && active.matches('[data-testid="slide-prev"]') ? 'prev'
        : active && active.matches && active.matches('[data-testid="slide-next"]') ? 'next'
        : active && active.matches && active.matches('[data-testid="slide-focus-toggle"]') ? 'focus-toggle'
        : active === stageEl ? 'stage'
        : isFocusMode ? 'focus-stage' : null;
      if (!control) return;
      var nextIdx = idx + (evt.key === 'ArrowLeft' ? -1 : 1);
      if (nextIdx < 0 || nextIdx >= slides.length) return;
      evt.preventDefault();
      idx = nextIdx;
      renderSlide();
      if (control !== 'stage') focusSlideControl(control);
    }

    bodyEl.addEventListener('click', handleClick);
    global.document.addEventListener('keydown', handleKeydown);
    renderSlide();

    return function () {
      isFocusMode = false;
      if (global.document && global.document.body) {
        global.document.body.classList.remove('has-slide-focus');
      }
      bodyEl.removeEventListener('click', handleClick);
      global.document.removeEventListener('keydown', handleKeydown);
      mobileOutline.removeEventListener('change', syncOutlineLayout);
    };
  }

  /* ======================================================================
     Mode 3: Study Content + Interactive Worksheet Self-Check + Reverse Bridge
     ====================================================================== */
  function getWorksheetState(unitId) {
    if (!worksheetStateByUnit[unitId]) {
      worksheetStateByUnit[unitId] = {
        answers: {},
        checked: false
      };
    }
    return worksheetStateByUnit[unitId];
  }

  function isItemCorrect(item, userVal) {
    if (!item) return false;
    var type = item.type || 'input';

    if (type === 'matching') {
      var pairs = Array.isArray(item.pairs) ? item.pairs : [];
      if (!pairs.length || !userVal || typeof userVal !== 'object' || Array.isArray(userVal)) return false;
      for (var m = 0; m < pairs.length; m++) {
        var chosenRight = normalizeAnswer(userVal[m]);
        var expectedRight = normalizeAnswer(pairs[m] && pairs[m].right);
        if (!chosenRight || chosenRight !== expectedRight) return false;
      }
      return true;
    }

    if (type === 'ordering') {
      var correctOrder = Array.isArray(item.correctOrder) ? item.correctOrder : [];
      if (!correctOrder.length || !Array.isArray(userVal) || userVal.length !== correctOrder.length) return false;
      for (var o = 0; o < correctOrder.length; o++) {
        if (normalizeAnswer(userVal[o]) !== normalizeAnswer(correctOrder[o])) return false;
      }
      return true;
    }

    if (type === 'classify') {
      var cases = Array.isArray(item.cases) ? item.cases : [];
      if (!cases.length || !userVal || typeof userVal !== 'object' || Array.isArray(userVal)) return false;
      for (var c = 0; c < cases.length; c++) {
        var chosenCat = normalizeAnswer(userVal[c]);
        var expectedCat = normalizeAnswer(cases[c] && cases[c].category);
        if (!chosenCat || chosenCat !== expectedCat) return false;
      }
      return true;
    }

    if (type === 'analysis') {
      return evaluateAnalysis(item, userVal).passed;
    }

    var normUser = normalizeAnswer(userVal);
    if (!normUser) return false;
    var candidates = [item.answer].concat(Array.isArray(item.acceptedAnswers) ? item.acceptedAnswers : []);
    for (var i = 0; i < candidates.length; i++) {
      if (normalizeAnswer(candidates[i]) === normUser) return true;
    }
    return false;
  }

  function mountStudyMode(bodyEl, unit, rootContainer) {
    var isTeacher = isTeacherSession();
    if (!isTeacher && NetLab.progress && typeof NetLab.progress.markStudyVisited === 'function') {
      NetLab.progress.markStudyVisited(unit.id);
      syncWorkspaceProgressBadge(rootContainer, unit.id);
    }

    var study = unit.study || { summary: '', sections: [] };
    var worksheet = unit.worksheet || { title: 'ใบงานทบทวน', totalScore: 10, items: [] };
    var state = getWorksheetState(unit.id);

    var sectionsHtml = (study.sections || [])
      .map(function (sec, sectionIndex) {
        var diagramHtml = sec.diagram ? renderDiagramFigure(sec.diagram, 'nl-diagram-study') : '';
        var tableHtml = sec.table ? renderTableHtml(sec.table, 'study-table') : '';
        var calloutHtml = sec.callout
          ? '<div class="study-callout">' +
            '  <div style="display: inline-flex; align-items: center; gap: 6px; font-weight: 700; margin-bottom: 4px;">' +
            icon('info', 'nl-icon-sm') + '<span>ข้อควรจำและเชื่อมโยงหน้างาน</span>' +
            '  </div>' +
            '  <div>' + esc(sec.callout) + '</div>' +
            '</div>'
          : '';
        return (
          '<article class="study-section" id="study-section-' + sectionIndex + '" tabindex="-1">' +
          '  <h3>' + esc(sec.heading) + '</h3>' +
          '  <p>' + esc(sec.body) + '</p>' +
          diagramHtml +
          tableHtml +
          calloutHtml +
          '</article>'
        );
      })
      .join('');

    bodyEl.innerHTML =
      '<div class="study-layout">' +
      '  <nav class="study-quick-nav" aria-label="ไปยังส่วนของเนื้อหา">' +
      '    <button type="button" class="btn btn-secondary" data-study-target="study-reading">อ่านเนื้อหา</button>' +
      '    <button type="button" class="btn btn-primary" data-study-target="worksheet-quiz-section">ไปทำใบงาน</button>' +
      '  </nav>' +
      '  <section class="study-content" id="study-reading" tabindex="-1" data-testid="study-content" aria-label="ใบเนื้อหาบทเรียน">' +
      '    <div>' +
      '      <span class="badge badge-primary">' + icon('book', 'nl-icon-sm') + '<span>ใบเนื้อหาประจำ' + esc(unit.weekLabel) + '</span></span>' +
      '      <h2 class="section-title" style="margin-top: 8px;">สรุปองค์ความรู้สำหรับอ่านทบทวน</h2>' +
      '      <p class="section-subtitle" style="margin-top: 6px;">' + esc(study.summary) + '</p>' +
      '    </div>' +
      '<details class="study-outline"><summary>หัวข้อในบทนี้</summary>' +
      (study.sections || []).map(function (sec, i) {
        return '<button type="button" class="study-outline-link" data-study-target="study-section-' + i + '">' + esc(sec.heading) + '</button>';
      }).join('') +
      '</details>' +
      sectionsHtml +
      '  </section>' +
      '  <section class="worksheet-quiz" tabindex="-1" data-testid="worksheet-quiz" aria-label="ใบงานทบทวนพร้อมเฉลย" id="worksheet-quiz-section"></section>' +
      '  <div class="reverse-bridge">' +
      '    <div class="reverse-bridge-copy">' +
      '      <span>ทบทวนใบเนื้อหาและใบงานครบแล้ว? พร้อมกลับไปลงมือทดลองในกิจกรรมโต้ตอบได้ทันที</span>' +
      '    </div>' +
      '    <div class="review-bridge-actions">' +
      '      <a href="#/unit/' + esc(unit.id) + '/slides" class="btn btn-secondary btn-sm" data-testid="jump-to-slides">' +
      icon('slides', 'nl-icon-sm') + '<span>เปิดสไลด์บทเรียน</span>' +
      '      </a>' +
      '      <a href="#/unit/' + esc(unit.id) + '/lab" class="btn btn-primary btn-sm" data-testid="jump-to-lab">' +
      icon('flask', 'nl-icon-sm') + '<span>พร้อมแล้ว? ทดลองเล่นกิจกรรมโต้ตอบ</span>' +
      '      </a>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    var quizEl = bodyEl.querySelector('#worksheet-quiz-section');

    function goToStudySection(evt) {
      var button = evt.target.closest('[data-study-target]');
      if (!button) return;
      var target = bodyEl.querySelector('#' + button.getAttribute('data-study-target'));
      if (!target) return;
      var outline = button.closest('details');
      if (outline) outline.open = false;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'start' });
    }
    bodyEl.addEventListener('click', goToStudySection);

    function renderOrderingListHtml(item, currentOrder, showRowMarks) {
      return currentOrder
        .map(function (stepText, oIdx) {
          var rowCls = '';
          var markHtml = '';
          if (showRowMarks) {
            var rowOk = normalizeAnswer(stepText) === normalizeAnswer(item.correctOrder[oIdx]);
            rowCls = rowOk ? ' is-row-ok' : ' is-row-wrong';
            markHtml = '<span class="quiz-row-mark" aria-hidden="true">' + (rowOk ? '✓' : '✗') + '</span>';
          }
          return (
            '<div class="quiz-order-row' + rowCls + '">' +
            '  <span class="quiz-order-pos">' + (oIdx + 1) + '</span>' +
            '  <span class="quiz-order-text">' + esc(stepText) + '</span>' +
            '  <div class="quiz-order-btns">' +
            markHtml +
            '    <button type="button" class="quiz-order-btn" data-quiz-order-move="' + esc(item.id) + '" data-order-idx="' + oIdx + '" data-order-dir="-1" aria-label="เลื่อนลำดับที่ ' + (oIdx + 1) + ' ขึ้น"' + (oIdx === 0 ? ' disabled' : '') + '>▲</button>' +
            '    <button type="button" class="quiz-order-btn" data-quiz-order-move="' + esc(item.id) + '" data-order-idx="' + oIdx + '" data-order-dir="1" aria-label="เลื่อนลำดับที่ ' + (oIdx + 1) + ' ลง"' + (oIdx === currentOrder.length - 1 ? ' disabled' : '') + '>▼</button>' +
            '  </div>' +
            '</div>'
          );
        })
        .join('');
    }

    function renderWorksheet() {
      if (!quizEl) return;
      var items = Array.isArray(worksheet.items) ? worksheet.items : [];
      var totalScore = worksheet.totalScore || 0;
      var earnedScore = 0;
      var correctCount = 0;

      if (state.checked) {
        for (var k = 0; k < items.length; k++) {
          if (isItemCorrect(items[k], state.answers[items[k].id])) {
            earnedScore += Number(items[k].points || 0);
            correctCount += 1;
          }
        }
      }

      var pct = totalScore > 0 ? Math.round((earnedScore / totalScore) * 100) : 0;
      var bannerInnerHtml =
        '  <span style="display: inline-flex; align-items: center; gap: 8px;">' + icon(pct >= 70 ? 'award' : 'info', 'nl-icon-sm') +
        '<span>ผลตรวจใบงาน: ได้ ' + earnedScore + ' / ' + totalScore + ' คะแนน (' + pct + '%) — ถูก ' + correctCount + ' จาก ' + items.length + ' ข้อ</span></span>' +
        '  <span class="badge ' + (pct >= 70 ? 'badge-demo' : 'badge-planned') + '">' +
        (pct >= 70 ? 'ผ่านเกณฑ์ร้อยละ 70' : 'แนะนำอ่านใบเนื้อหาและลองทบทวนอีกครั้ง') +
        '  </span>';
      var bannerHtml = state.checked
        ? '<div class="quiz-score-banner" data-testid="worksheet-score-banner" role="status">' + bannerInnerHtml + '</div>'
        : '';

      var itemsHtml = items
        .map(function (item, idx) {
          var itemType = item.type || 'input';
          var typeMeta = getQuizTypeMeta(item);
          var savedVal = state.answers[item.id];
          var inputHtml = '';

          if (itemType === 'choice' && Array.isArray(item.options)) {
            var choiceVal = typeof savedVal === 'string' ? savedVal : '';
            var displayOptions = getOrderedOptions(item);
            inputHtml =
              '<div class="quiz-options">' +
              displayOptions
                .map(function (opt) {
                  var checkedAttr = choiceVal === opt ? ' checked' : '';
                  return (
                    '<label class="quiz-option">' +
                    '  <input type="radio" name="q-' + esc(item.id) + '" value="' + esc(opt) + '" data-quiz-choice="' + esc(item.id) + '"' + checkedAttr + ' />' +
                    '  <span>' + esc(opt) + '</span>' +
                    '</label>'
                  );
                })
                .join('') +
              '</div>';
          } else if (itemType === 'matching' && Array.isArray(item.pairs)) {
            var matchObj = (savedVal && typeof savedVal === 'object' && !Array.isArray(savedVal)) ? savedVal : {};
            var rightOptions = getMatchingRightOptions(item);
            inputHtml =
              '<div class="quiz-matching-list">' +
              item.pairs
                .map(function (pair, pIdx) {
                  var selVal = typeof matchObj[pIdx] === 'string' ? matchObj[pIdx] : '';
                  var rowCls = '';
                  var markHtml = '';
                  if (state.checked) {
                    var rowOk = Boolean(selVal) && normalizeAnswer(selVal) === normalizeAnswer(pair.right);
                    rowCls = rowOk ? ' is-row-ok' : ' is-row-wrong';
                    markHtml = '<span class="quiz-row-mark" aria-hidden="true">' + (rowOk ? '✓' : '✗') + '</span>';
                  }
                  var optsHtml = '<option value="">-- เลือกคู่ที่ตรงกัน --</option>' +
                    rightOptions
                      .map(function (optText) {
                        var isSel = selVal === optText ? ' selected' : '';
                        return '<option value="' + esc(optText) + '"' + isSel + '>' + esc(optText) + '</option>';
                      })
                      .join('');
                  return (
                    '<div class="quiz-match-row' + rowCls + '">' +
                    '  <div class="quiz-match-left">' +
                    '    <span class="quiz-match-index">' + (pIdx + 1) + '</span>' +
                    '    <span class="quiz-match-label">' + esc(pair.left) + '</span>' +
                    '  </div>' +
                    '  <div class="quiz-match-control">' +
                    '    <select class="form-select quiz-match-select" data-quiz-match="' + esc(item.id) + '" data-match-idx="' + pIdx + '" aria-label="จับคู่สำหรับ ' + esc(pair.left) + '">' +
                    optsHtml +
                    '    </select>' +
                    markHtml +
                    '  </div>' +
                    '</div>'
                  );
                })
                .join('') +
              '</div>';
          } else if (itemType === 'ordering' && Array.isArray(item.correctOrder)) {
            if (!Array.isArray(state.answers[item.id]) || state.answers[item.id].length !== item.correctOrder.length) {
              state.answers[item.id] = getInitialOrder(item);
            }
            var currentOrder = state.answers[item.id];
            inputHtml =
              '<div class="quiz-ordering-list" data-ordering-list="' + esc(item.id) + '">' +
              renderOrderingListHtml(item, currentOrder, state.checked) +
              '</div>';
          } else if (itemType === 'classify' && Array.isArray(item.cases) && Array.isArray(item.categories)) {
            var clsObj = (savedVal && typeof savedVal === 'object' && !Array.isArray(savedVal)) ? savedVal : {};
            inputHtml =
              '<div class="quiz-classify-list">' +
              item.cases
                .map(function (cObj, cIdx) {
                  var selectedCat = typeof clsObj[cIdx] === 'string' ? clsObj[cIdx] : '';
                  var rowCls = '';
                  var markHtml = '';
                  if (state.checked) {
                    var rowOk = Boolean(selectedCat) && normalizeAnswer(selectedCat) === normalizeAnswer(cObj.category);
                    rowCls = rowOk ? ' is-row-ok' : ' is-row-wrong';
                    markHtml = '<span class="quiz-row-mark" aria-hidden="true">' + (rowOk ? '✓' : '✗') + '</span>';
                  }
                  var chipsHtml = item.categories
                    .map(function (cat) {
                      var isSel = selectedCat === cat;
                      return (
                        '<button type="button" class="quiz-cat-chip' + (isSel ? ' is-selected' : '') + '"' +
                        ' data-quiz-classify="' + esc(item.id) + '" data-case-idx="' + cIdx + '" data-cat="' + esc(cat) + '"' +
                        ' aria-pressed="' + (isSel ? 'true' : 'false') + '">' + esc(cat) + '</button>'
                      );
                    })
                    .join('');
                  return (
                    '<div class="quiz-classify-row' + rowCls + '">' +
                    '  <div class="quiz-classify-case">' +
                    '    <span class="quiz-classify-text">' + esc(cObj.text) + '</span>' +
                    markHtml +
                    '  </div>' +
                    '  <div class="quiz-cat-chips" role="group" aria-label="เลือกหมวดหมู่สำหรับ ' + esc(cObj.text) + '">' + chipsHtml + '</div>' +
                    '</div>'
                  );
                })
                .join('') +
              '</div>';
          } else if (itemType === 'analysis') {
            var analysisText = typeof savedVal === 'string' ? savedVal : '';
            var minLen = Number(item.minLength) || 20;
            var curLen = analysisText.trim().length;
            inputHtml =
              '<div class="quiz-analysis-wrap">' +
              '  <textarea class="quiz-textarea" rows="3" data-quiz-analysis="' + esc(item.id) + '"' +
              ' placeholder="' + esc(item.placeholder || 'พิมพ์คำตอบเชิงวิเคราะห์พร้อมเหตุผลทางเทคนิคประกอบ...') + '"' +
              ' aria-label="คำตอบวิเคราะห์ข้อที่ ' + (idx + 1) + '">' + esc(analysisText) + '</textarea>' +
              '  <div class="quiz-analysis-meta">' +
              '    <span data-analysis-charcount="' + esc(item.id) + '">พิมพ์แล้ว ' + curLen + ' / อย่างน้อย ' + minLen + ' ตัวอักษร</span>' +
              '  </div>' +
              '</div>';
          } else {
            var textVal = typeof savedVal === 'string' ? savedVal : '';
            inputHtml =
              '<input type="text" class="quiz-input" data-quiz-input="' + esc(item.id) + '"' +
              ' placeholder="' + esc(item.placeholder || 'พิมพ์คำตอบที่นี่...') + '"' +
              ' value="' + esc(textVal) + '" aria-label="คำตอบข้อที่ ' + (idx + 1) + '" />';
          }

          var feedbackHtml = '';
          if (state.checked) {
            var ok = isItemCorrect(item, state.answers[item.id]);
            var headerText = '';
            var extraFeedbackHtml = '';

            if (itemType === 'analysis') {
              var evalRes = evaluateAnalysis(item, state.answers[item.id]);
              headerText = ok
                ? 'ผ่านเกณฑ์วิเคราะห์ (+' + esc(item.points) + ' คะแนน — ครบ ' + evalRes.matchedCount + '/' + evalRes.totalConcepts + ' ประเด็นหลัก)'
                : 'ยังไม่ครบเกณฑ์วิเคราะห์ (ความยาว ' + evalRes.length + '/' + evalRes.minLength + ' ตัวอักษร, พบ ' + evalRes.matchedCount + ' จากอย่างน้อย ' + evalRes.required + ' ประเด็นหลัก)';
              var rubricListHtml = evalRes.results.length
                ? '<ul class="quiz-analysis-rubric">' +
                  evalRes.results.map(function (r) {
                    return '<li class="' + (r.matched ? 'is-hit' : 'is-miss') + '">' +
                      (r.matched ? '✓ พบประเด็น: ' : '○ ควรเพิ่มประเด็น: ') + esc(r.label) + '</li>';
                  }).join('') +
                  '</ul>'
                : '';
              var sampleHtml = item.sampleAnswer
                ? '<div class="quiz-sample-answer">' +
                  '  <div class="quiz-sample-answer-title">แนวคำตอบตัวอย่าง (Model Answer)</div>' +
                  '  <div>' + esc(item.sampleAnswer) + '</div>' +
                  '</div>'
                : '';
              extraFeedbackHtml = rubricListHtml + sampleHtml;
            } else if (ok) {
              headerText = 'ถูกต้อง (+' + esc(item.points) + ' คะแนน)';
            } else if (itemType === 'matching' && Array.isArray(item.pairs)) {
              headerText = 'ยังไม่ถูกต้อง — คู่คำตอบที่ถูกต้อง:';
              extraFeedbackHtml =
                '<ul class="quiz-answer-list">' +
                item.pairs.map(function (p) {
                  return '<li><strong>' + esc(p.left) + '</strong> → ' + esc(p.right) + '</li>';
                }).join('') +
                '</ul>';
            } else if (itemType === 'ordering' && Array.isArray(item.correctOrder)) {
              headerText = 'ยังไม่ถูกต้อง — ลำดับที่ถูกต้อง:';
              extraFeedbackHtml =
                '<ol class="quiz-answer-list">' +
                item.correctOrder.map(function (st) {
                  return '<li>' + esc(st) + '</li>';
                }).join('') +
                '</ol>';
            } else if (itemType === 'classify' && Array.isArray(item.cases)) {
              headerText = 'ยังไม่ถูกต้อง — การจัดหมวดหมู่ที่ถูกต้อง:';
              extraFeedbackHtml =
                '<ul class="quiz-answer-list">' +
                item.cases.map(function (c) {
                  return '<li>' + esc(c.text) + ' → <strong>' + esc(c.category) + '</strong></li>';
                }).join('') +
                '</ul>';
            } else {
              headerText = 'ยังไม่ถูกต้อง — เฉลย: ' + esc(item.answer);
            }

            feedbackHtml =
              '<div class="quiz-feedback ' + (ok ? 'is-correct' : 'is-wrong') + '" data-testid="quiz-feedback-' + esc(item.id) + '">' +
              '  <div style="display: flex; align-items: center; gap: 6px; font-weight: 700; margin-bottom: 4px;">' +
              icon(ok ? 'check-circle' : 'x-circle', 'nl-icon-sm') +
              '    <span>' + headerText + '</span>' +
              '  </div>' +
              extraFeedbackHtml +
              (item.explanation ? '  <div class="quiz-explanation"><strong>คำอธิบาย:</strong> ' + esc(item.explanation) + '</div>' : '') +
              '</div>';
          }

          return (
            '<div class="quiz-item" data-quiz-item="' + esc(item.id) + '" data-quiz-type="' + esc(itemType) + '">' +
            '  <div class="quiz-prompt-row">' +
            '    <p><strong>ข้อที่ ' + (idx + 1) + '.</strong> ' + esc(item.prompt) + '</p>' +
            '    <div class="quiz-meta-badges">' +
            '      <span class="badge quiz-type-badge ' + esc(typeMeta.cls) + '">' + esc(typeMeta.label) + '</span>' +
            '      <span class="badge">' + esc(item.points) + ' คะแนน</span>' +
            '    </div>' +
            '  </div>' +
            inputHtml +
            feedbackHtml +
            '</div>'
          );
        })
        .join('');

      quizEl.innerHTML =
        '<div class="quiz-header">' +
        '  <div>' +
        '    <span class="badge badge-accent">' + icon('check-circle', 'nl-icon-sm') + '<span>แบบฝึกทบทวนพร้อมตรวจคำตอบทันที</span></span>' +
        '    <h2 class="section-title" style="margin-top: 8px;">' + esc(worksheet.title) + '</h2>' +
        '    <p class="section-subtitle" style="margin-top: 4px;">' +
        (isTeacher
          ? 'โหมดผู้สอน: ทดลองตรวจใบงานในหน่วยความจำเท่านั้น ไม่บันทึกคะแนนหรือความก้าวหน้าส่วนตัว'
          : 'ประมวลผลตรวจคะแนนและแสดงเฉลยในหน่วยความจำทันที พร้อมระบบป้องกันการแก้ไขผลคะแนนบนหน้าเว็บ') +
        '</p>' +
        '  </div>' +
        '  <span class="badge badge-primary">คะแนนเต็ม ' + esc(totalScore) + ' คะแนน</span>' +
        '</div>' +
        bannerHtml +
        '<div style="display: grid; gap: 16px;">' + itemsHtml + '</div>' +
        '<div class="quiz-actions">' +
        '  <button type="button" class="btn btn-primary" data-testid="check-worksheet-btn">' +
        icon('check-circle', 'nl-icon-sm') + '<span>ตรวจคำตอบและดูเฉลย</span>' +
        '  </button>' +
        '  <button type="button" class="btn btn-secondary" data-testid="reset-worksheet-btn">' +
        icon('refresh', 'nl-icon-sm') + '<span>ล้างคำตอบทำใหม่</span>' +
        '  </button>' +
        '</div>';

      if (NetLab.security) {
        if (state.checked) {
          var liveBanner = quizEl.querySelector('[data-testid="worksheet-score-banner"]');
          if (liveBanner && typeof NetLab.security.guardScoreElement === 'function') {
            NetLab.security.guardScoreElement(liveBanner, bannerInnerHtml);
          }
        } else if (typeof NetLab.security.disconnectScoreGuard === 'function') {
          NetLab.security.disconnectScoreGuard();
        }
      }
    }

    function findWorksheetItem(itemId) {
      var list = Array.isArray(worksheet.items) ? worksheet.items : [];
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].id === itemId) return list[i];
      }
      return null;
    }

    function handleInput(evt) {
      var target = evt.target;
      if (!target) return;
      var inputId = target.getAttribute('data-quiz-input');
      if (inputId) {
        state.answers[inputId] = target.value;
        return;
      }
      var analysisId = target.getAttribute('data-quiz-analysis');
      if (analysisId) {
        state.answers[analysisId] = target.value;
        var item = findWorksheetItem(analysisId);
        var minLen = Number(item && item.minLength) || 20;
        var counters = quizEl.querySelectorAll('[data-analysis-charcount]');
        for (var i = 0; i < counters.length; i++) {
          if (counters[i].getAttribute('data-analysis-charcount') === analysisId) {
            counters[i].textContent = 'พิมพ์แล้ว ' + target.value.trim().length + ' / อย่างน้อย ' + minLen + ' ตัวอักษร';
            break;
          }
        }
      }
    }

    function handleChange(evt) {
      var target = evt.target;
      if (!target) return;
      var choiceId = target.getAttribute('data-quiz-choice');
      if (choiceId) {
        state.answers[choiceId] = target.value;
        return;
      }
      var matchId = target.getAttribute('data-quiz-match');
      if (matchId) {
        var mIdx = target.getAttribute('data-match-idx');
        if (!state.answers[matchId] || typeof state.answers[matchId] !== 'object' || Array.isArray(state.answers[matchId])) {
          state.answers[matchId] = {};
        }
        state.answers[matchId][mIdx] = target.value;
      }
    }

    function handleClick(evt) {
      var target = evt.target;
      if (!target || !target.closest) return;

      var orderBtn = target.closest('[data-quiz-order-move]');
      if (orderBtn) {
        var orderId = orderBtn.getAttribute('data-quiz-order-move');
        var oIdx = parseInt(orderBtn.getAttribute('data-order-idx'), 10);
        var dir = parseInt(orderBtn.getAttribute('data-order-dir'), 10);
        var orderItem = findWorksheetItem(orderId);
        if (orderItem && Array.isArray(orderItem.correctOrder)) {
          if (!Array.isArray(state.answers[orderId]) || state.answers[orderId].length !== orderItem.correctOrder.length) {
            state.answers[orderId] = getInitialOrder(orderItem);
          }
          var arr = state.answers[orderId].slice();
          var nextIdx = oIdx + dir;
          if (nextIdx >= 0 && nextIdx < arr.length) {
            var swapTmp = arr[oIdx];
            arr[oIdx] = arr[nextIdx];
            arr[nextIdx] = swapTmp;
            state.answers[orderId] = arr;
            var orderLists = quizEl.querySelectorAll('[data-ordering-list]');
            var updatedList = false;
            for (var ol = 0; ol < orderLists.length; ol++) {
              if (orderLists[ol].getAttribute('data-ordering-list') === orderId) {
                orderLists[ol].innerHTML = renderOrderingListHtml(orderItem, arr, false);
                updatedList = true;
                break;
              }
            }
            if (!updatedList) renderWorksheet();
            var moveBtns = quizEl.querySelectorAll('[data-quiz-order-move]');
            var focusTarget = null;
            var fallbackTarget = null;
            for (var b = 0; b < moveBtns.length; b++) {
              var btn = moveBtns[b];
              if (btn.getAttribute('data-quiz-order-move') === orderId &&
                parseInt(btn.getAttribute('data-order-idx'), 10) === nextIdx) {
                var btnDir = parseInt(btn.getAttribute('data-order-dir'), 10);
                if (btnDir === dir && !btn.disabled) {
                  focusTarget = btn;
                  break;
                }
                if (!btn.disabled) fallbackTarget = btn;
              }
            }
            var toFocus = focusTarget || fallbackTarget;
            if (toFocus && typeof toFocus.focus === 'function') {
              toFocus.focus();
            }
          }
        }
        return;
      }

      var classifyBtn = target.closest('[data-quiz-classify]');
      if (classifyBtn) {
        var classifyId = classifyBtn.getAttribute('data-quiz-classify');
        var cIdx = classifyBtn.getAttribute('data-case-idx');
        var catVal = classifyBtn.getAttribute('data-cat');
        if (!state.answers[classifyId] || typeof state.answers[classifyId] !== 'object' || Array.isArray(state.answers[classifyId])) {
          state.answers[classifyId] = {};
        }
        state.answers[classifyId][cIdx] = catVal;
        var chips = quizEl.querySelectorAll('[data-quiz-classify]');
        for (var ch = 0; ch < chips.length; ch++) {
          if (chips[ch].getAttribute('data-quiz-classify') === classifyId &&
            chips[ch].getAttribute('data-case-idx') === cIdx) {
            var isNowSelected = chips[ch].getAttribute('data-cat') === catVal;
            chips[ch].classList.toggle('is-selected', isNowSelected);
            chips[ch].setAttribute('aria-pressed', isNowSelected ? 'true' : 'false');
          }
        }
        return;
      }

      if (target.closest('[data-testid="check-worksheet-btn"]')) {
        state.checked = true;
        var items = Array.isArray(worksheet.items) ? worksheet.items : [];
        var totalScore = Number(worksheet.totalScore || 0);
        var earnedScore = 0;
        for (var k = 0; k < items.length; k++) {
          if (isItemCorrect(items[k], state.answers[items[k].id])) {
            earnedScore += Number(items[k].points || 0);
          }
        }
        if (!isTeacher && NetLab.progress && typeof NetLab.progress.recordWorksheetResult === 'function') {
          NetLab.progress.recordWorksheetResult(unit.id, earnedScore, totalScore);
          syncWorkspaceProgressBadge(rootContainer, unit.id);
        }
        renderWorksheet();
        var banner = quizEl.querySelector('[data-testid="worksheet-score-banner"]');
        if (banner && typeof banner.scrollIntoView === 'function') {
          banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        return;
      }

      if (target.closest('[data-testid="reset-worksheet-btn"]')) {
        state.answers = {};
        state.checked = false;
        if (!isTeacher && NetLab.progress && typeof NetLab.progress.clearWorksheetResult === 'function') {
          NetLab.progress.clearWorksheetResult(unit.id);
          syncWorkspaceProgressBadge(rootContainer, unit.id);
        }
        renderWorksheet();
      }
    }

    quizEl.addEventListener('input', handleInput);
    quizEl.addEventListener('change', handleChange);
    quizEl.addEventListener('click', handleClick);
    renderWorksheet();

    return function () {
      bodyEl.removeEventListener('click', goToStudySection);
      if (NetLab.security && typeof NetLab.security.disconnectScoreGuard === 'function') {
        NetLab.security.disconnectScoreGuard();
      }
      quizEl.removeEventListener('input', handleInput);
      quizEl.removeEventListener('change', handleChange);
      quizEl.removeEventListener('click', handleClick);
    };
  }

  /* ======================================================================
     Mode 4: Lab Practice & Rubric (System-Verified Step Gate)
     ====================================================================== */
  function getPracticeDraftStore(unitId) {
    if (!practiceDraftByUnit[unitId]) {
      practiceDraftByUnit[unitId] = {
        values: {},
        feedback: {},
        notes: {}
      };
    }
    return practiceDraftByUnit[unitId];
  }

  function getStepVerifySpec(step) {
    if (step && step.verify && typeof step.verify === 'object') {
      return step.verify;
    }
    return {
      type: 'evidence',
      prompt: 'สรุปผลการลงมือปฏิบัติหรือบันทึกหลักฐานจากขั้นตอน "' + ((step && step.title) || '') + '" อย่างน้อย 15 ตัวอักษร',
      placeholder: 'บันทึกผลลัพธ์ ค่าที่วัดได้ หรือขั้นตอนที่ปฏิบัติสำเร็จ...',
      minLength: 15,
      hint: 'กรุณาพิมพ์สรุปหลักฐานการปฏิบัติงานจริงอย่างน้อย 15 ตัวอักษร เพื่อให้ระบบตรวจสอบและปลดล็อกขั้นตอน'
    };
  }

  function evaluatePracticeVerify(spec, rawVal) {
    var type = spec && spec.type ? String(spec.type) : 'evidence';
    var val = String(rawVal == null ? '' : rawVal);
    var hintSuffix = spec && spec.hint ? ' คำแนะนำ: ' + spec.hint : '';

    if (type === 'choice') {
      var selected = normalizeAnswer(val);
      if (!selected) {
        return { ok: false, message: 'กรุณาเลือกคำตอบตรวจสอบก่อนกดยืนยัน' + hintSuffix };
      }
      var acceptedChoices = [];
      if (spec.answer != null) acceptedChoices.push(spec.answer);
      if (Array.isArray(spec.answers)) acceptedChoices = acceptedChoices.concat(spec.answers);
      for (var c = 0; c < acceptedChoices.length; c++) {
        if (normalizeAnswer(acceptedChoices[c]) === selected) {
          return { ok: true, message: '✓ ระบบตรวจสอบหลักฐานผ่านแล้ว' };
        }
      }
      return { ok: false, message: 'คำตอบยังไม่ถูกต้อง ยังไม่สามารถปลดล็อกขั้นตอนนี้ได้' + hintSuffix };
    }

    if (type === 'answer') {
      var norm = normalizeAnswer(val);
      if (!norm) {
        return { ok: false, message: 'กรุณาพิมพ์คำตอบหรือหลักฐานที่ตรวจพบก่อนกดตรวจสอบ' + hintSuffix };
      }
      var exactList = [];
      if (Array.isArray(spec.answers)) exactList = exactList.concat(spec.answers);
      if (spec.answer != null) exactList.push(spec.answer);
      if (Array.isArray(spec.acceptedAnswers)) exactList = exactList.concat(spec.acceptedAnswers);
      for (var a = 0; a < exactList.length; a++) {
        if (normalizeAnswer(exactList[a]) === norm) {
          return { ok: true, message: '✓ ระบบตรวจสอบหลักฐานผ่านแล้ว' };
        }
      }
      if (Array.isArray(spec.contains) && spec.contains.length) {
        for (var k = 0; k < spec.contains.length; k++) {
          var token = normalizeAnswer(spec.contains[k]);
          if (token && norm.indexOf(token) !== -1) {
            return { ok: true, message: '✓ ระบบตรวจสอบหลักฐานผ่านแล้ว' };
          }
        }
      }
      return { ok: false, message: 'หลักฐานหรือคำตอบยังไม่ตรงตามเกณฑ์ที่กำหนด ยังไม่ปลดล็อกขั้นตอนนี้' + hintSuffix };
    }

    /* Default: type === 'evidence' */
    var trimmed = val.trim();
    var minLen = Number(spec && spec.minLength) || 15;
    if (!trimmed) {
      return { ok: false, message: 'กรุณาบันทึกหลักฐานหรือสรุปผลการปฏิบัติจริงก่อนกดตรวจสอบ' + hintSuffix };
    }
    if (isRepeatedSingleChar(trimmed)) {
      return { ok: false, message: 'ข้อความซ้ำตัวอักษรเดิมไม่สามารถใช้เป็นหลักฐานได้ กรุณาบันทึกผลการปฏิบัติจริง' + hintSuffix };
    }
    if (trimmed.length < minLen) {
      return {
        ok: false,
        message: 'หลักฐานยังสั้นเกินไป (พิมพ์แล้ว ' + trimmed.length + ' / อย่างน้อย ' + minLen + ' ตัวอักษร)' + hintSuffix
      };
    }
    if (Array.isArray(spec && spec.keywords) && spec.keywords.length > 0) {
      var lower = trimmed.toLowerCase();
      var foundKeyword = false;
      for (var w = 0; w < spec.keywords.length; w++) {
        var kw = String(spec.keywords[w] || '').trim().toLowerCase();
        if (kw && lower.indexOf(kw) !== -1) {
          foundKeyword = true;
          break;
        }
      }
      if (!foundKeyword) {
        return {
          ok: false,
          message: 'ยังไม่พบคำสำคัญหรือรายละเอียดทางเทคนิคตามเกณฑ์ในบันทึกหลักฐาน' + hintSuffix
        };
      }
    }
    return { ok: true, message: '✓ ระบบตรวจสอบหลักฐานผ่านแล้ว' };
  }

  function renderTeacherVerifyPreviewHtml(step) {
    var spec = getStepVerifySpec(step);
    var verifyType = spec.type || 'evidence';
    var typeLabel = verifyType === 'choice'
      ? 'เลือกตอบตรวจสอบ'
      : verifyType === 'answer' ? 'เติมคำตอบตรวจสอบ' : 'บันทึกหลักฐานปฏิบัติงาน';
    var criteriaDetailHtml = '';

    if (verifyType === 'choice' && Array.isArray(spec.options) && spec.options.length) {
      criteriaDetailHtml =
        '<div class="practice-verify-preview-detail">' +
        '  <strong>ตัวเลือกในกิจกรรม:</strong> ' +
        spec.options.map(function (opt) {
          return '<span class="badge">' + esc(opt) + '</span>';
        }).join(' ') +
        '</div>';
    } else if (verifyType === 'answer') {
      var accepted = [];
      if (spec.answer != null) accepted.push(spec.answer);
      if (Array.isArray(spec.answers)) accepted = accepted.concat(spec.answers);
      if (Array.isArray(spec.acceptedAnswers)) accepted = accepted.concat(spec.acceptedAnswers);
      if (Array.isArray(spec.contains)) accepted = accepted.concat(spec.contains);
      if (accepted.length) {
        criteriaDetailHtml =
          '<div class="practice-verify-preview-detail">' +
          '  <strong>แนวคำตอบ/คำสำคัญที่ตรวจรับ:</strong> <span class="mono">' + esc(accepted.slice(0, 4).join(' / ')) + '</span>' +
          '</div>';
      }
    } else {
      var minLen = Number(spec.minLength) || 15;
      var kws = Array.isArray(spec.keywords) ? spec.keywords : [];
      criteriaDetailHtml =
        '<div class="practice-verify-preview-detail">' +
        '  <span>ความยาวขั้นต่ำ <strong>' + minLen + '</strong> ตัวอักษร</span>' +
        (kws.length ? ' • <span>คำสำคัญที่ตรวจ: <span class="mono">' + esc(kws.slice(0, 6).join(', ')) + '</span></span>' : '') +
        '</div>';
    }

    return (
      '<div class="practice-verify-box practice-verify-preview" data-testid="practice-verify-preview-' + esc(step.id) + '">' +
      '  <div class="practice-verify-prompt">' +
      icon('shield', 'nl-icon-sm') +
      '    <span><strong>ภารกิจตรวจหลักฐาน:</strong> ' + esc(spec.prompt) + '</span>' +
      '    <span class="badge badge-primary" style="margin-left:auto;">' + esc(typeLabel) + '</span>' +
      '  </div>' +
      criteriaDetailHtml +
      '</div>'
    );
  }

  function mountPracticeMode(bodyEl, unit, rootContainer) {
    var isTeacher = isTeacherSession();
    var practices = NetLab.LAB_PRACTICES || {};
    var practice = practices[unit.id];

    if (!practice) {
      bodyEl.innerHTML =
        '<div class="practice-panel card" data-testid="practice-panel">' +
        '  <p style="color: var(--ink-muted);">ยังไม่มีข้อมูลคู่มือปฏิบัติการสำหรับบทเรียนนี้</p>' +
        '</div>';
      return null;
    }

    var objectivesHtml = (practice.objectives || [])
      .map(function (obj) { return '<li>' + esc(obj) + '</li>'; })
      .join('');
    var toolsHtml = (practice.tools || [])
      .map(function (t) { return '<li>' + esc(t) + '</li>'; })
      .join('');
    var steps = Array.isArray(practice.steps) ? practice.steps : [];
    var rubrics = Array.isArray(practice.rubrics) ? practice.rubrics : [];
    var draftStore = getPracticeDraftStore(unit.id);

    var rubricRowsHtml = rubrics
      .map(function (r) {
        return (
          '<tr>' +
          '  <td><strong>' + esc(r.criterion) + '</strong></td>' +
          '  <td><span class="badge">' + esc(r.points) + '</span></td>' +
          '  <td>' + esc(r.good) + '</td>' +
          '  <td>' + esc(r.fair) + '</td>' +
          '  <td>' + esc(r.improve) + '</td>' +
          '</tr>'
        );
      })
      .join('');

    var checklistSectionHtml = isTeacher
      ? (
        '  <section class="card practice-checklist-card" data-testid="practice-checklist">' +
        '    <div class="practice-checklist-head">' +
        '      <div>' +
        '        <h2 class="section-title">ขั้นตอนการปฏิบัติงานหน้างาน (มุมมองสำหรับผู้สอน)</h2>' +
        '        <p class="section-subtitle">แสดงลำดับขั้นตอนการฝึกปฏิบัติและเกณฑ์ภารกิจตรวจหลักฐานของนักเรียนทั้งหมดในรูปแบบอ่านอย่างเดียว</p>' +
        '      </div>' +
        '      <span class="badge badge-accent">' + icon('clipboard', 'nl-icon-sm') + '<span>' + steps.length + ' ขั้นตอน</span></span>' +
        '    </div>' +
        '    <div class="local-notice-banner teacher-practice-preview-notice" data-testid="teacher-practice-preview-notice">' +
        icon('info', 'nl-icon-sm') +
        '      <span>โหมดผู้สอน • Preview ขั้นตอนปฏิบัติการและเกณฑ์ตรวจหลักฐาน (ไม่บันทึกความก้าวหน้าส่วนตัว)</span>' +
        '    </div>' +
        '    <div class="practice-steps-list" id="practice-steps-list">' +
        steps.map(function (step) {
          return (
            '<article class="practice-step-card" data-practice-step="' + esc(step.id) + '">' +
            '  <div class="practice-step-header">' +
            '    <span class="practice-step-num">' + esc(step.num) + '</span>' +
            '    <div class="practice-step-content">' +
            '      <strong class="practice-step-title">' + esc(step.title) + '</strong>' +
            '      <span class="practice-step-detail">' + esc(step.detail) + '</span>' +
            '    </div>' +
            '    <div class="practice-step-badges">' +
            '      <span class="badge practice-step-pts">' + esc(step.points) + '</span>' +
            '    </div>' +
            '  </div>' +
            renderTeacherVerifyPreviewHtml(step) +
            '</article>'
          );
        }).join('') +
        '    </div>' +
        '  </section>'
      )
      : (
        '  <section class="card practice-checklist-card" data-testid="practice-checklist">' +
        '    <div class="practice-checklist-head">' +
        '      <div>' +
        '        <h2 class="section-title">Checklist ขั้นตอนการปฏิบัติงานหน้างาน</h2>' +
        '        <p class="section-subtitle">ทำภารกิจตรวจสอบหลักฐานในแต่ละขั้นตอนให้ผ่าน ระบบจะปลดล็อกเครื่องหมาย ✓ และบันทึกความก้าวหน้าให้อัตโนมัติ (ไม่สามารถกดติ๊กข้ามเองได้)</p>' +
        '      </div>' +
        '      <button type="button" class="btn btn-secondary btn-sm" data-testid="practice-reset-btn">' +
        icon('refresh', 'nl-icon-sm') + '<span>ล้าง Checklist บทนี้</span>' +
        '      </button>' +
        '    </div>' +
        '    <div class="practice-progress-wrap">' +
        '      <div class="practice-progress-text" data-testid="practice-progress" role="status"></div>' +
        '      <div class="practice-progress-track" aria-hidden="true"><div class="practice-progress-fill" id="practice-progress-fill"></div></div>' +
        '    </div>' +
        '    <div id="practice-complete-callout" class="feedback-box is-success" hidden></div>' +
        '    <div class="practice-steps-list" id="practice-steps-list"></div>' +
        '  </section>'
      );

    bodyEl.innerHTML =
      '<div class="practice-panel" data-testid="practice-panel">' +
      '  <section class="card practice-header-card">' +
      '    <div class="practice-header-top">' +
      '      <span class="badge badge-primary">' + icon('clipboard', 'nl-icon-sm') + '<span>เสาเสริม: คู่มือปฏิบัติการจริง (แผนปฏิบัติ ส.' + esc(practice.week) + ')</span></span>' +
      '      <div class="practice-meta-badges">' +
      '        <span class="badge">' + icon('clock', 'nl-icon-sm') + '<span>' + esc(practice.duration) + '</span></span>' +
      '        <span class="badge badge-accent">' + icon('award', 'nl-icon-sm') + '<span>คะแนนเต็ม ' + esc(practice.totalScore) + '</span></span>' +
      '      </div>' +
      '    </div>' +
      '    <h2 class="section-title" style="margin-top: 10px;">' + esc(practice.title) + '</h2>' +
      '    <div class="practice-meta-grid">' +
      '      <div class="card-muted">' +
      '        <h3 class="practice-subhead">วัตถุประสงค์เชิงพฤติกรรม</h3>' +
      '        <ul class="practice-list">' + objectivesHtml + '</ul>' +
      '      </div>' +
      '      <div class="card-muted">' +
      '        <h3 class="practice-subhead">เครื่องมือ วัสดุ และอุปกรณ์</h3>' +
      '        <ul class="practice-list">' + toolsHtml + '</ul>' +
      '      </div>' +
      '    </div>' +
      '  </section>' +

      checklistSectionHtml +

      '  <section class="card practice-rubric-card" data-testid="practice-rubric">' +
      '    <div style="margin-bottom: 14px;">' +
      '      <span class="badge badge-accent">' + icon('award', 'nl-icon-sm') + '<span>เกณฑ์การประเมินผล (Rubric)</span></span>' +
      '      <h2 class="section-title" style="margin-top: 8px;">ตารางเกณฑ์ประเมินการปฏิบัติงาน (เต็ม ' + esc(practice.totalScore) + ')</h2>' +
      '    </div>' +
      '    <div class="table-scroll">' +
      '      <table class="data-table">' +
      '        <thead>' +
      '          <tr>' +
      '            <th scope="col">หัวข้อประเมิน</th>' +
      '            <th scope="col">คะแนน</th>' +
      '            <th scope="col">ดี (ผ่านสมบูรณ์)</th>' +
      '            <th scope="col">พอใช้</th>' +
      '            <th scope="col">ปรับปรุง</th>' +
      '          </tr>' +
      '        </thead>' +
      '        <tbody>' + rubricRowsHtml + '</tbody>' +
      '      </table>' +
      '    </div>' +
      '  </section>' +

      '  <div class="reverse-bridge">' +
      '    <div class="reverse-bridge-copy">' +
      '      <span>พร้อมทบทวนหรือทดลองต่อ? สามารถสลับไปยังกิจกรรม Lab, ใบเนื้อหา หรือสไลด์ได้ทันที</span>' +
      '    </div>' +
      '    <div class="review-bridge-actions">' +
      '      <a href="#/unit/' + esc(unit.id) + '/lab" class="btn btn-primary btn-sm" data-testid="jump-to-lab">' +
      icon('flask', 'nl-icon-sm') + '<span>เปิดกิจกรรมทดลอง (Lab)</span>' +
      '      </a>' +
      '      <a href="#/unit/' + esc(unit.id) + '/study" class="btn btn-secondary btn-sm" data-testid="jump-to-study">' +
      icon('book', 'nl-icon-sm') + '<span>อ่านใบเนื้อหา / ใบงาน</span>' +
      '      </a>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    if (isTeacher) {
      return null;
    }

    var progressEl = bodyEl.querySelector('[data-testid="practice-progress"]');
    var fillEl = bodyEl.querySelector('#practice-progress-fill');
    var calloutEl = bodyEl.querySelector('#practice-complete-callout');
    var listEl = bodyEl.querySelector('#practice-steps-list');

    function findStepById(stepId) {
      for (var i = 0; i < steps.length; i++) {
        if (steps[i] && steps[i].id === stepId) return steps[i];
      }
      return null;
    }

    function renderVerifyGateHtml(step, isDone) {
      var spec = getStepVerifySpec(step);
      var draftVal = typeof draftStore.values[step.id] === 'string' ? draftStore.values[step.id] : '';
      var fb = draftStore.feedback[step.id] || null;

      if (isDone) {
        var notePreview = draftStore.notes[step.id] || '';
        return (
          '<div class="practice-verify-box is-verified-box">' +
          '  <div class="practice-verify-feedback is-ok" data-verify-feedback="' + esc(step.id) + '" role="status">' +
          '    <span>✓ ระบบตรวจสอบหลักฐานผ่านแล้ว</span>' +
          '  </div>' +
          (notePreview
            ? '  <div class="practice-note-preview"><strong>หลักฐานที่บันทึก:</strong> ' + esc(notePreview) + '</div>'
            : '') +
          '</div>'
        );
      }

      var controlHtml = '';
      var verifyType = spec.type || 'evidence';
      if (verifyType === 'choice' && Array.isArray(spec.options)) {
        var opts = getOrderedOptions({ id: step.id, options: spec.options });
        controlHtml =
          '<div class="quiz-options practice-verify-options">' +
          opts.map(function (opt) {
            var checkedAttr = draftVal === opt ? ' checked' : '';
            return (
              '<label class="quiz-option">' +
              '  <input type="radio" name="pv-' + esc(step.id) + '" value="' + esc(opt) + '" data-verify-choice="' + esc(step.id) + '"' + checkedAttr + ' />' +
              '  <span>' + esc(opt) + '</span>' +
              '</label>'
            );
          }).join('') +
          '</div>' +
          '<div class="practice-verify-row">' +
          '  <button type="button" class="btn btn-primary btn-sm" data-verify-submit="' + esc(step.id) + '">ตรวจหลักฐานเพื่อปลดล็อก ✓</button>' +
          '</div>';
      } else if (verifyType === 'answer') {
        controlHtml =
          '<div class="practice-verify-row">' +
          '  <input type="text" class="quiz-input" data-verify-input="' + esc(step.id) + '"' +
          ' placeholder="' + esc(spec.placeholder || 'พิมพ์คำตอบหรือหลักฐานที่ตรวจพบ...') + '"' +
          ' value="' + esc(draftVal) + '" aria-label="คำตอบตรวจสอบขั้นตอนที่ ' + esc(step.num) + '" />' +
          '  <button type="button" class="btn btn-primary btn-sm" data-verify-submit="' + esc(step.id) + '">ตรวจหลักฐานเพื่อปลดล็อก ✓</button>' +
          '</div>';
      } else {
        var minLen = Number(spec.minLength) || 15;
        var curLen = draftVal.trim().length;
        controlHtml =
          '<textarea class="quiz-textarea" rows="2" data-verify-evidence="' + esc(step.id) + '"' +
          ' placeholder="' + esc(spec.placeholder || 'บันทึกหลักฐาน ค่าที่วัดได้ หรือสรุปผลการลงมือปฏิบัติ...') + '"' +
          ' aria-label="บันทึกหลักฐานขั้นตอนที่ ' + esc(step.num) + '">' + esc(draftVal) + '</textarea>' +
          '<div class="practice-verify-row">' +
          '  <span class="practice-char-hint" data-verify-charcount="' + esc(step.id) + '">พิมพ์แล้ว ' + curLen + ' / อย่างน้อย ' + minLen + ' ตัวอักษร</span>' +
          '  <button type="button" class="btn btn-primary btn-sm" data-verify-submit="' + esc(step.id) + '">ตรวจหลักฐานเพื่อปลดล็อก ✓</button>' +
          '</div>';
      }

      var feedbackBlock =
        '<div class="practice-verify-feedback' + (fb ? (fb.ok ? ' is-ok' : ' is-error') : '') + '" data-verify-feedback="' + esc(step.id) + '" role="status"' + (fb ? '' : ' hidden') + '>' +
        (fb ? esc(fb.message) : '') +
        '</div>';

      return (
        '<div class="practice-verify-box">' +
        '  <div class="practice-verify-prompt">' +
        icon('shield', 'nl-icon-sm') +
        '    <span><strong>ภารกิจตรวจหลักฐาน:</strong> ' + esc(spec.prompt) + '</span>' +
        '  </div>' +
        controlHtml +
        feedbackBlock +
        '</div>'
      );
    }

    function renderChecklist() {
      var state = NetLab.progress && typeof NetLab.progress.getState === 'function'
        ? NetLab.progress.getState()
        : { lessons: {} };
      var lessonChecklist = (state.lessons && state.lessons[unit.id] && state.lessons[unit.id].checklist) || {};
      var summary = NetLab.progress && typeof NetLab.progress.getUnitChecklistSummary === 'function'
        ? NetLab.progress.getUnitChecklistSummary(unit.id)
        : { done: 0, total: steps.length, pct: 0, allDone: false };

      if (progressEl) {
        progressEl.textContent = 'ระบบตรวจสอบผ่านแล้ว ' + summary.done + ' / ' + summary.total + ' ขั้นตอน (' + summary.pct + '%)';
      }
      if (fillEl) {
        fillEl.style.width = summary.pct + '%';
      }
      if (calloutEl) {
        if (summary.allDone) {
          calloutEl.hidden = false;
          calloutEl.innerHTML = icon('check-circle', 'nl-icon-sm') +
            ' <span>ผ่านการตรวจสอบหลักฐานครบทุกขั้นตอน (100%) แล้ว! บันทึกสถานะ <strong>✓ เรียนแล้ว</strong> ลงบัญชีของคุณเรียบร้อย</span>';
        } else {
          calloutEl.hidden = true;
          calloutEl.innerHTML = '';
        }
      }

      if (listEl) {
        listEl.innerHTML = steps
          .map(function (step) {
            var isDone = Boolean(lessonChecklist[step.id]);
            var statusPill = isDone
              ? '<span class="badge badge-demo practice-status-badge is-verified" data-practice-status="' + esc(step.id) + '">✓ ผ่านการตรวจสอบแล้ว</span>'
              : '<span class="badge practice-status-badge is-locked" data-practice-status="' + esc(step.id) + '">🔒 รอระบบตรวจสอบ</span>';
            return (
              '<article class="practice-step-card' + (isDone ? ' is-done' : '') + '" data-practice-step="' + esc(step.id) + '" data-verified="' + (isDone ? 'true' : 'false') + '">' +
              '  <div class="practice-step-header">' +
              '    <span class="practice-step-num">' + esc(step.num) + '</span>' +
              '    <div class="practice-step-content">' +
              '      <strong class="practice-step-title">' + esc(step.title) + '</strong>' +
              '      <span class="practice-step-detail">' + esc(step.detail) + '</span>' +
              '    </div>' +
              '    <div class="practice-step-badges">' +
              '      <span class="badge practice-step-pts">' + esc(step.points) + '</span>' +
              statusPill +
              '    </div>' +
              '  </div>' +
              renderVerifyGateHtml(step, isDone) +
              '</article>'
            );
          })
          .join('');
      }
      syncWorkspaceProgressBadge(rootContainer, unit.id);
    }

    function verifyPracticeStep(stepId) {
      var step = findStepById(stepId);
      if (!step) return;
      var spec = getStepVerifySpec(step);
      var val = typeof draftStore.values[stepId] === 'string' ? draftStore.values[stepId] : '';
      var result = evaluatePracticeVerify(spec, val);

      if (!result.ok) {
        draftStore.feedback[stepId] = { ok: false, message: result.message };
        var feedbackNodes = bodyEl.querySelectorAll('[data-verify-feedback]');
        var updatedInPlace = false;
        for (var i = 0; i < feedbackNodes.length; i++) {
          if (feedbackNodes[i].getAttribute('data-verify-feedback') === stepId) {
            feedbackNodes[i].hidden = false;
            feedbackNodes[i].className = 'practice-verify-feedback is-error';
            feedbackNodes[i].textContent = result.message;
            updatedInPlace = true;
            break;
          }
        }
        if (!updatedInPlace) renderChecklist();
        return;
      }

      draftStore.feedback[stepId] = { ok: true, message: result.message };
      if ((spec.type || 'evidence') === 'evidence') {
        draftStore.notes[stepId] = val.trim();
      } else if (val.trim()) {
        draftStore.notes[stepId] = val.trim();
      }

      if (NetLab.progress) {
        if (typeof NetLab.progress.togglePracticeStep === 'function') {
          NetLab.progress.togglePracticeStep(unit.id, stepId, true);
        } else if (typeof NetLab.progress.toggleChecklistStep === 'function') {
          NetLab.progress.toggleChecklistStep(unit.id, stepId, true);
        }
      }
      renderChecklist();
    }

    function handleInput(evt) {
      var target = evt.target;
      if (!target) return;
      var inputStepId = target.getAttribute('data-verify-input');
      if (inputStepId) {
        draftStore.values[inputStepId] = target.value;
        return;
      }
      var evStepId = target.getAttribute('data-verify-evidence');
      if (evStepId) {
        draftStore.values[evStepId] = target.value;
        var step = findStepById(evStepId);
        var spec = getStepVerifySpec(step);
        var minLen = Number(spec.minLength) || 15;
        var counters = bodyEl.querySelectorAll('[data-verify-charcount]');
        for (var i = 0; i < counters.length; i++) {
          if (counters[i].getAttribute('data-verify-charcount') === evStepId) {
            counters[i].textContent = 'พิมพ์แล้ว ' + target.value.trim().length + ' / อย่างน้อย ' + minLen + ' ตัวอักษร';
            break;
          }
        }
      }
    }

    function handleChange(evt) {
      var target = evt.target;
      if (!target) return;
      var choiceStepId = target.getAttribute('data-verify-choice');
      if (choiceStepId) {
        draftStore.values[choiceStepId] = target.value;
      }
    }

    function handleKeydown(evt) {
      if (evt.key !== 'Enter') return;
      var target = evt.target;
      if (!target) return;
      var inputStepId = target.getAttribute('data-verify-input');
      if (inputStepId) {
        evt.preventDefault();
        draftStore.values[inputStepId] = target.value;
        verifyPracticeStep(inputStepId);
      }
    }

    function handleClick(evt) {
      var target = evt.target;
      if (!target || !target.closest) return;

      var submitBtn = target.closest('[data-verify-submit]');
      if (submitBtn) {
        var stepId = submitBtn.getAttribute('data-verify-submit');
        if (stepId) {
          verifyPracticeStep(stepId);
        }
        return;
      }

      if (target.closest('[data-testid="practice-reset-btn"]')) {
        practiceDraftByUnit[unit.id] = { values: {}, feedback: {}, notes: {} };
        draftStore = practiceDraftByUnit[unit.id];
        if (NetLab.progress && typeof NetLab.progress.resetUnitChecklist === 'function') {
          NetLab.progress.resetUnitChecklist(unit.id);
        }
        renderChecklist();
      }
    }

    bodyEl.addEventListener('input', handleInput);
    bodyEl.addEventListener('change', handleChange);
    bodyEl.addEventListener('keydown', handleKeydown);
    bodyEl.addEventListener('click', handleClick);
    renderChecklist();

    return function () {
      bodyEl.removeEventListener('input', handleInput);
      bodyEl.removeEventListener('change', handleChange);
      bodyEl.removeEventListener('keydown', handleKeydown);
      bodyEl.removeEventListener('click', handleClick);
    };
  }

  /* ======================================================================
     Public Entry: window.NetLab.renderUnitWorkspace(container, unitId, mode, ctx)
     ====================================================================== */
  NetLab.renderUnitWorkspace = function (container, unitId, mode, ctx) {
    if (!container) return function () {};

    var units = NetLab.DEMO_UNITS || {};
    var unit = units[unitId];
    if (!unit) {
      container.innerHTML =
        '<div class="container"><div class="card" data-testid="planned-unit-fallback"><p>ไม่พบข้อมูลหน่วยการเรียน</p></div></div>';
      return function () {};
    }

    var safeMode = (mode === 'pretest' || mode === 'slides' || mode === 'study' || mode === 'practice' || mode === 'posttest') ? mode : 'lab';
    if (cachedLab && cachedLab.unitId !== unitId) releaseCachedLab();
    if (!isTeacherSession() && NetLab.progress) NetLab.progress.setLastActivity(unitId, safeMode);
    var meta = NetLab.COURSE_META || { code: '21900-1005' };
    var modeLabel = safeMode === 'pretest'
      ? 'ทดสอบก่อนเรียน (10 ข้อ)'
      : safeMode === 'posttest'
        ? 'ทดสอบหลังเรียน (10 ข้อ)'
        : safeMode === 'slides'
          ? 'สไลด์เนื้อหา'
          : safeMode === 'study'
            ? 'ใบเนื้อหาและใบงาน'
            : safeMode === 'practice'
              ? 'คู่มือปฏิบัติการและ Rubric'
              : 'กิจกรรมทดลองโต้ตอบ';
    document.title = unit.weekLabel + ' (' + modeLabel + ') | ' + meta.code;

    container.innerHTML =
      '<div class="container">' +
      renderHeaderHtml(unit, safeMode) +
      (cachedLab && cachedLab.unitId === unitId && safeMode !== 'lab'
        ? '<div class="return-to-lab"><span>แล็บของบทนี้ยังเปิดค้างอยู่</span>' +
          '<a class="btn btn-secondary" href="#/unit/' + esc(unitId) + '/lab" data-testid="return-to-lab">กลับไปทำแล็บ</a></div>'
        : '') +
      '  <div id="workspace-mode-body"></div>' +
      '</div>';

    var bodyEl = container.querySelector('#workspace-mode-body');
    var pickerDisclosure = container.querySelector('.lesson-picker-disclosure');
    var mobilePicker = global.matchMedia('(max-width: 640px)');
    function syncPickerLayout() {
      if (pickerDisclosure) pickerDisclosure.open = !mobilePicker.matches;
    }
    syncPickerLayout();
    mobilePicker.addEventListener('change', syncPickerLayout);
    var switcherSelect = container.querySelector('[data-unit-select]');
    function onSwitchSelectChange() {
      var targetUnit = switcherSelect.value;
      if (targetUnit) {
        global.location.hash = '#/unit/' + targetUnit + '/' + safeMode;
      }
    }
    if (switcherSelect) {
      switcherSelect.addEventListener('change', onSwitchSelectChange);
    }

    function onDiagramZoomClick(evt) {
      var target = evt.target;
      if (!target || !target.closest) return;
      var zoomBtn = target.closest('[data-diagram-zoom]');
      var canvasEl = !zoomBtn ? target.closest('[data-diagram-canvas-id]') : null;
      if (!zoomBtn && !canvasEl) return;
      var diagId = zoomBtn
        ? zoomBtn.getAttribute('data-diagram-zoom')
        : canvasEl.getAttribute('data-diagram-canvas-id');
      var triggerEl = zoomBtn;
      if (!triggerEl && canvasEl) {
        var fig = canvasEl.closest('.nl-diagram-figure');
        triggerEl = (fig && fig.querySelector('[data-diagram-zoom]')) || canvasEl;
      }
      if (diagId) {
        evt.preventDefault();
        openDiagramLightbox(diagId, triggerEl);
      }
    }
    container.addEventListener('click', onDiagramZoomClick);

    var modeUnmount = null;

    if (safeMode === 'pretest' || safeMode === 'posttest') {
      if (typeof NetLab.renderWeeklyAssessmentPanel === 'function') {
        modeUnmount = NetLab.renderWeeklyAssessmentPanel(bodyEl, unit, safeMode, ctx);
      } else {
        bodyEl.innerHTML = '<div class="card"><p>ระบบแบบทดสอบกำลังโหลด กรุณารีเฟรชหน้า</p></div>';
      }
    } else if (safeMode === 'slides') {
      modeUnmount = mountSlidesMode(bodyEl, unit, ctx, container);
    } else if (safeMode === 'study') {
      modeUnmount = mountStudyMode(bodyEl, unit, container);
    } else if (safeMode === 'practice') {
      modeUnmount = mountPracticeMode(bodyEl, unit, container);
    } else {
      modeUnmount = mountLabMode(bodyEl, unit, ctx);
    }

    var cleaned = false;
    function unmount() {
      if (cleaned) return;
      cleaned = true;
      closeDiagramLightbox(false);
      container.removeEventListener('click', onDiagramZoomClick);
      if (switcherSelect) {
        switcherSelect.removeEventListener('change', onSwitchSelectChange);
      }
      mobilePicker.removeEventListener('change', syncPickerLayout);
      if (typeof modeUnmount === 'function') {
        try {
          modeUnmount();
        } catch (e) {
          /* ignore cleanup errors */
        }
        modeUnmount = null;
      }
    }

    if (ctx && ctx.signal) {
      if (ctx.signal.aborted) {
        unmount();
      } else {
        ctx.signal.addEventListener('abort', unmount, { once: true });
      }
    }

    return unmount;
  };
})(window);
