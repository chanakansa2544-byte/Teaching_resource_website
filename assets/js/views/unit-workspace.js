/* ==========================================================================
   NetLab 21900-1005 — 4-Pillar Unit Workspace View
   Modes: 'slides' | 'study' | 'lab' | 'practice'
   Exposes: window.NetLab.renderUnitWorkspace(container, unitId, mode, ctx)
   Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};

  /* Strictly in-memory session state for quiz answers and scores per R3 */
  var worksheetStateByUnit = {};
  var cachedLab = null;
  var activeLightbox = null;

  function esc(str) {
    return NetLab.escapeHtml ? NetLab.escapeHtml(str) : String(str || '');
  }

  function icon(name, cls) {
    return NetLab.icons && NetLab.icons.svg ? NetLab.icons.svg(name, cls) : '';
  }

  function closeDiagramLightbox(restoreFocus) {
    if (!activeLightbox) return;
    var lb = activeLightbox;
    activeLightbox = null;
    if (global.document) {
      global.document.removeEventListener('keydown', lb.onKeydown, true);
      global.removeEventListener('resize', lb.onResize);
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
      '  <div class="diagram-zoom-tools" aria-label="ปรับขนาดแผนภาพ">' +
      '    <button type="button" class="btn btn-secondary" data-diagram-scale="out" aria-label="ย่อภาพ">−</button>' +
      '    <output class="diagram-zoom-level" aria-live="polite"></output>' +
      '    <button type="button" class="btn btn-secondary" data-diagram-scale="in" aria-label="ขยายภาพ">+</button>' +
      '    <button type="button" class="btn btn-secondary" data-diagram-scale="fit">พอดีหน้าจอ</button>' +
      '  </div>' +
      '  <p class="diagram-zoom-help">เลื่อนภาพเพื่อดูส่วนที่อยู่นอกกรอบได้</p>' +
      '  <div class="diagram-lightbox-canvas" tabindex="0" role="region" aria-label="พื้นที่แผนภาพ">' + entry.renderSvg() + '</div>' +
      (entry.caption ? '  <p class="diagram-lightbox-caption">' + esc(entry.caption) + '</p>' : '') +
      '</div>';

    var canvas = overlay.querySelector('.diagram-lightbox-canvas');
    var svg = canvas.querySelector('svg');
    var level = overlay.querySelector('.diagram-zoom-level');
    var zoom = 1;
    var fit = false;

    function getBaseWidth() {
      var viewBox = svg && svg.viewBox && svg.viewBox.baseVal;
      var ratio = viewBox && viewBox.height ? viewBox.width / viewBox.height : 1.8;
      var availableHeight = Math.max(320, global.innerHeight * 0.60 - 24);
      return Math.max(1200, Math.min(canvas.clientWidth - 24, availableHeight * ratio));
    }

    function updateZoom() {
      if (!svg || !canvas.clientWidth) return;
      var width = fit ? Math.max(1, canvas.clientWidth - 24) : getBaseWidth() * zoom;
      svg.style.width = width + 'px';
      svg.style.height = 'auto';
      level.textContent = fit ? 'พอดี' : Math.round(zoom * 100) + '%';
      overlay.querySelector('[data-diagram-scale="out"]').disabled = fit || zoom <= 0.25;
      overlay.querySelector('[data-diagram-scale="in"]').disabled = !fit && zoom >= 2;
    }

    function onBackdropOrCloseClick(evt) {
      var zoomButton = evt.target && evt.target.closest && evt.target.closest('[data-diagram-scale]');
      if (zoomButton) {
        var action = zoomButton.getAttribute('data-diagram-scale');
        if (action === 'fit') {
          fit = true;
        } else {
          if (fit) zoom = Math.max(0.1, (canvas.clientWidth - 24) / getBaseWidth());
          fit = false;
          zoom = Math.min(2, Math.max(0.25, Math.round((zoom + (action === 'in' ? 0.25 : -0.25)) * 100) / 100));
        }
        updateZoom();
        return;
      }
      if (evt.target === overlay || (evt.target && evt.target.closest && evt.target.closest('[data-testid="diagram-lightbox-close"]'))) {
        evt.preventDefault();
        closeDiagramLightbox(true);
      }
    }

    function onKeydown(evt) {
      if (evt.key === 'Tab') {
        var items = Array.prototype.slice.call(overlay.querySelectorAll('button:not([disabled]), [tabindex="0"]'));
        var first = items[0];
        var last = items[items.length - 1];
        if (evt.shiftKey && global.document.activeElement === first) {
          evt.preventDefault();
          last.focus();
        } else if (!evt.shiftKey && global.document.activeElement === last) {
          evt.preventDefault();
          first.focus();
        }
      }
      if (evt.key === 'Escape') {
        evt.preventDefault();
        evt.stopImmediatePropagation();
        closeDiagramLightbox(true);
      }
    }

    function onResize() { updateZoom(); }
    global.addEventListener('resize', onResize);
    overlay.addEventListener('click', onBackdropOrCloseClick);
    global.document.addEventListener('keydown', onKeydown, true);
    global.document.body.classList.add('has-diagram-lightbox');
    global.document.body.appendChild(overlay);
    updateZoom();

    activeLightbox = {
      el: overlay,
      triggerEl: triggerEl || null,
      onKeydown: onKeydown,
      onResize: onResize
    };

    var closeBtn = overlay.querySelector('[data-testid="diagram-lightbox-close"]');
    if (closeBtn && typeof closeBtn.focus === 'function') {
      closeBtn.focus();
    }
  }

  function normalizeAnswer(str) {
    return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function getOrderedOptions(item) {
    var opts = Array.isArray(item.options) ? item.options.slice() : [];
    if (opts.length <= 1) return opts;
    var seedStr = String(item.id || '') + ':' + opts.length;
    var hash = 2166136261;
    for (var i = 0; i < seedStr.length; i++) {
      hash ^= seedStr.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    for (var j = opts.length - 1; j > 0; j--) {
      hash ^= hash << 13;
      hash ^= hash >>> 17;
      hash ^= hash << 5;
      var k = (hash >>> 0) % (j + 1);
      var tmp = opts[j];
      opts[j] = opts[k];
      opts[k] = tmp;
    }
    return opts;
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
    if (!container) return;
    var badgeEl = container.querySelector('[data-testid="unit-progress-badge"]');
    if (!badgeEl) return;
    var info = renderUnitProgressBadgeInner(unitId);
    badgeEl.className = info.cls;
    badgeEl.innerHTML = info.html;
  }

  function renderHeaderHtml(unit, mode) {
    var slideCount = Array.isArray(unit.slides) ? unit.slides.length : 0;
    var objectives = Array.isArray(unit.objectives) ? unit.objectives : [];
    var objectivesHtml = objectives
      .map(function (obj) {
        return '<li>' + esc(obj) + '</li>';
      })
      .join('');
    var progressBadge = renderUnitProgressBadgeInner(unit.id);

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
      '      <span class="' + esc(progressBadge.cls) + '" data-testid="unit-progress-badge">' + progressBadge.html + '</span>' +
      '    </div>' +
      '  </div>' +
      '  <div class="workspace-title-row">' +
      '    <h1 class="workspace-heading">' + esc(unit.title) + '</h1>' +
      '  </div>' +
      '<details class="lesson-picker-disclosure" open>' +
      '  <summary>เปลี่ยนบทเรียน</summary>' +
      renderUnitSwitcherHtml(unit.id, mode) +
      '</details>' +
      '  <p class="activity-nav-label">กิจกรรมในบทเรียน <span>เลือกได้ตามต้องการ</span></p>' +
      '  <nav class="pillar-tabs" aria-label="กิจกรรมในบทเรียน">' +
      '    <a href="#/unit/' + esc(unit.id) + '/slides" class="pillar-tab' + (mode === 'slides' ? ' is-active' : '') + '"' +
      (mode === 'slides' ? ' aria-current="page"' : '') + ' data-testid="pillar-tab-slides">' +
      '      <span class="pillar-step-num">1</span>' +
      icon('slides', 'nl-icon-sm') +
      '      <span>สไลด์ (' + slideCount + ' หน้า)</span>' +
      '    </a>' +
      '    <a href="#/unit/' + esc(unit.id) + '/study" class="pillar-tab' + (mode === 'study' ? ' is-active' : '') + '"' +
      (mode === 'study' ? ' aria-current="page"' : '') + ' data-testid="pillar-tab-study">' +
      '      <span class="pillar-step-num">2</span>' +
      icon('book', 'nl-icon-sm') +
      '      <span>เนื้อหาและใบงาน</span>' +
      '    </a>' +
      '    <a href="#/unit/' + esc(unit.id) + '/lab" class="pillar-tab' + (mode === 'lab' ? ' is-active' : '') + '"' +
      (mode === 'lab' ? ' aria-current="page"' : '') + ' data-testid="pillar-tab-lab">' +
      '      <span class="pillar-step-num">3</span>' +
      icon('flask', 'nl-icon-sm') +
      '      <span>ทดลองแล็บ</span>' +
      '    </a>' +
      '    <a href="#/unit/' + esc(unit.id) + '/practice" class="pillar-tab' + (mode === 'practice' ? ' is-active' : '') + '"' +
      (mode === 'practice' ? ' aria-current="page"' : '') + ' data-testid="pillar-tab-practice">' +
      '      <span class="pillar-step-num">4</span>' +
      icon('clipboard', 'nl-icon-sm') +
      '      <span>ฝึกปฏิบัติ</span>' +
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

    var savedLesson = NetLab.progress && NetLab.progress.getState().lessons[unit.id];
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
      if (NetLab.progress) {
        NetLab.progress.markSlideVisited(unit.id, idx);
        syncWorkspaceProgressBadge(rootContainer, unit.id);
      }
      var lessonProgress = NetLab.progress && NetLab.progress.getState().lessons[unit.id];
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
          '<p class="slide-visit-note">เปิดดูแล้ว ' + visitedCount + ' จาก ' + slides.length + ' หน้า</p>' +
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
      if (active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) ||
        (active.matches && active.matches('.nl-diagram-canvas')))) return;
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
    var normUser = normalizeAnswer(userVal);
    if (!normUser) return false;
    var candidates = [item.answer].concat(Array.isArray(item.acceptedAnswers) ? item.acceptedAnswers : []);
    for (var i = 0; i < candidates.length; i++) {
      if (normalizeAnswer(candidates[i]) === normUser) return true;
    }
    return false;
  }

  function mountStudyMode(bodyEl, unit, rootContainer) {
    if (NetLab.progress && typeof NetLab.progress.markStudyVisited === 'function') {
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
          var savedVal = state.answers[item.id] || '';
          var inputHtml = '';

          if (item.type === 'choice' && Array.isArray(item.options)) {
            var displayOptions = getOrderedOptions(item);
            inputHtml =
              '<div class="quiz-options">' +
              displayOptions
                .map(function (opt) {
                  var checkedAttr = savedVal === opt ? ' checked' : '';
                  return (
                    '<label class="quiz-option">' +
                    '  <input type="radio" name="q-' + esc(item.id) + '" value="' + esc(opt) + '" data-quiz-choice="' + esc(item.id) + '"' + checkedAttr + ' />' +
                    '  <span>' + esc(opt) + '</span>' +
                    '</label>'
                  );
                })
                .join('') +
              '</div>';
          } else {
            inputHtml =
              '<input type="text" class="quiz-input" data-quiz-input="' + esc(item.id) + '"' +
              ' placeholder="พิมพ์คำตอบที่นี่ (เช่น ตัวเลข, IPv6 ย่อ, ชื่อคำสั่ง CLI)"' +
              ' value="' + esc(savedVal) + '" aria-label="คำตอบข้อที่ ' + (idx + 1) + '" />';
          }

          var feedbackHtml = '';
          if (state.checked) {
            var ok = isItemCorrect(item, savedVal);
            feedbackHtml =
              '<div class="quiz-feedback ' + (ok ? 'is-correct' : 'is-wrong') + '" data-testid="quiz-feedback-' + esc(item.id) + '">' +
              '  <div style="display: flex; align-items: center; gap: 6px; font-weight: 700; margin-bottom: 4px;">' +
              icon(ok ? 'check-circle' : 'x-circle', 'nl-icon-sm') +
              '    <span>' + (ok
                ? 'ถูกต้อง (+' + esc(item.points) + ' คะแนน)'
                : 'ยังไม่ถูกต้อง — เฉลย: ' + esc(item.answer)) + '</span>' +
              '  </div>' +
              '  <div><strong>คำอธิบาย:</strong> ' + esc(item.explanation) + '</div>' +
              '</div>';
          }

          return (
            '<div class="quiz-item" data-quiz-item="' + esc(item.id) + '">' +
            '  <div class="quiz-prompt-row">' +
            '    <p><strong>ข้อที่ ' + (idx + 1) + '.</strong> ' + esc(item.prompt) + '</p>' +
            '    <span class="badge">' + esc(item.points) + ' คะแนน</span>' +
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
        '    <p class="section-subtitle" style="margin-top: 4px;">ประมวลผลตรวจคะแนนและแสดงเฉลยในหน่วยความจำทันที พร้อมระบบป้องกันการแก้ไขผลคะแนนบนหน้าเว็บ</p>' +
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

    function handleInput(evt) {
      var target = evt.target;
      if (!target) return;
      var inputId = target.getAttribute('data-quiz-input');
      if (inputId) {
        state.answers[inputId] = target.value;
      }
    }

    function handleChange(evt) {
      var target = evt.target;
      if (!target) return;
      var choiceId = target.getAttribute('data-quiz-choice');
      if (choiceId) {
        state.answers[choiceId] = target.value;
      }
    }

    function handleClick(evt) {
      var target = evt.target;
      if (!target || !target.closest) return;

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
        if (NetLab.progress && typeof NetLab.progress.recordWorksheetResult === 'function') {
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
        if (NetLab.progress && typeof NetLab.progress.clearWorksheetResult === 'function') {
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
     Mode 4: Lab Practice & Rubric (Supplementary Pillar from แผนปฏิบัติ)
     ====================================================================== */
  function mountPracticeMode(bodyEl, unit, rootContainer) {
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

      '  <section class="card practice-checklist-card" data-testid="practice-checklist">' +
      '    <div class="practice-checklist-head">' +
      '      <div>' +
      '        <h2 class="section-title">Checklist ขั้นตอนการปฏิบัติงานหน้างาน</h2>' +
      '        <p class="section-subtitle">ติ๊กขั้นตอนที่ลงมือปฏิบัติสำเร็จแล้ว ระบบบันทึกอัตโนมัติบนเบราว์เซอร์เครื่องนี้</p>' +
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
      '  </section>' +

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

    var progressEl = bodyEl.querySelector('[data-testid="practice-progress"]');
    var fillEl = bodyEl.querySelector('#practice-progress-fill');
    var calloutEl = bodyEl.querySelector('#practice-complete-callout');
    var listEl = bodyEl.querySelector('#practice-steps-list');

    function renderChecklist() {
      var state = NetLab.progress && typeof NetLab.progress.getState === 'function'
        ? NetLab.progress.getState()
        : { lessons: {} };
      var lessonChecklist = (state.lessons && state.lessons[unit.id] && state.lessons[unit.id].checklist) || {};
      var summary = NetLab.progress && typeof NetLab.progress.getUnitChecklistSummary === 'function'
        ? NetLab.progress.getUnitChecklistSummary(unit.id)
        : { done: 0, total: steps.length, pct: 0, allDone: false };

      if (progressEl) {
        progressEl.textContent = 'ปฏิบัติครบ ' + summary.done + ' / ' + summary.total + ' ขั้นตอน (' + summary.pct + '%)';
      }
      if (fillEl) {
        fillEl.style.width = summary.pct + '%';
      }
      if (calloutEl) {
        if (summary.allDone) {
          calloutEl.hidden = false;
          calloutEl.innerHTML = icon('check-circle', 'nl-icon-sm') +
            ' <span>ปฏิบัติครบทุกขั้นตอน (100%) แล้ว! บันทึกสถานะ <strong>✓ เรียนแล้ว</strong> บนเครื่องนี้เรียบร้อย</span>';
        } else {
          calloutEl.hidden = true;
          calloutEl.innerHTML = '';
        }
      }

      if (listEl) {
        listEl.innerHTML = steps
          .map(function (step) {
            var isChecked = Boolean(lessonChecklist[step.id]);
            return (
              '<label class="practice-step-item' + (isChecked ? ' is-done' : '') + '">' +
              '  <input type="checkbox" class="practice-step-checkbox" data-practice-step="' + esc(step.id) + '"' + (isChecked ? ' checked' : '') + ' />' +
              '  <span class="practice-step-num">' + esc(step.num) + '</span>' +
              '  <span class="practice-step-content">' +
              '    <strong class="practice-step-title">' + esc(step.title) + '</strong>' +
              '    <span class="practice-step-detail">' + esc(step.detail) + '</span>' +
              '  </span>' +
              '  <span class="badge practice-step-pts">' + esc(step.points) + '</span>' +
              '</label>'
            );
          })
          .join('');
      }
      syncWorkspaceProgressBadge(rootContainer, unit.id);
    }

    function handleChange(evt) {
      var target = evt.target;
      if (!target) return;
      var stepId = target.getAttribute('data-practice-step');
      if (!stepId) return;
      if (NetLab.progress && typeof NetLab.progress.toggleChecklistStep === 'function') {
        NetLab.progress.toggleChecklistStep(unit.id, stepId, Boolean(target.checked));
      }
      renderChecklist();
    }

    function handleClick(evt) {
      var target = evt.target;
      if (!target || !target.closest) return;
      if (target.closest('[data-testid="practice-reset-btn"]')) {
        if (NetLab.progress && typeof NetLab.progress.resetUnitChecklist === 'function') {
          NetLab.progress.resetUnitChecklist(unit.id);
        }
        renderChecklist();
      }
    }

    bodyEl.addEventListener('change', handleChange);
    bodyEl.addEventListener('click', handleClick);
    renderChecklist();

    return function () {
      bodyEl.removeEventListener('change', handleChange);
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

    var safeMode = (mode === 'slides' || mode === 'study' || mode === 'practice') ? mode : 'lab';
    if (cachedLab && cachedLab.unitId !== unitId) releaseCachedLab();
    if (NetLab.progress) NetLab.progress.setLastActivity(unitId, safeMode);
    var meta = NetLab.COURSE_META || { code: '21900-1005' };
    var modeLabel = safeMode === 'slides'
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

    if (safeMode === 'slides') {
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
