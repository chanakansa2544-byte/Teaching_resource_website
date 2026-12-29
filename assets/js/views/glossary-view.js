/* ==========================================================================
   NetLab 21900-1005 — Glossary & Flashcards View (#/glossary, #/glossary/<id>)
   Interactive 3D/smooth flip cards, filters, shuffle & local progress tracking
   Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};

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

  function shuffleArray(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  NetLab.renderGlossaryView = function (container, initialTermId, ctx) {
    if (!container) return function () {};

    var isTeacher = isTeacherSession();
    var allTerms = Array.isArray(NetLab.GLOSSARY_TERMS) ? NetLab.GLOSSARY_TERMS.slice() : [];
    var meta = NetLab.COURSE_META || { code: '21900-1005', titleTh: 'เครือข่ายคอมพิวเตอร์' };
    document.title = 'คลังคำศัพท์ & Flashcards | ' + meta.code + ' ' + meta.titleTh;

    var state = {
      viewMode: 'flashcards', // 'flashcards' | 'table'
      unitFilter: 'all',
      statusFilter: 'all',
      query: '',
      orderedIds: allTerms.map(function (t) { return t.id; }),
      currentIndex: 0,
      flipped: false
    };

    if (initialTermId) {
      var foundIdx = state.orderedIds.indexOf(initialTermId);
      if (foundIdx !== -1) {
        state.currentIndex = foundIdx;
      }
    }

    function getFlashcardMap() {
      if (isTeacher) return {};
      if (NetLab.progress && typeof NetLab.progress.getState === 'function') {
        var s = NetLab.progress.getState();
        return (s && s.flashcards) || {};
      }
      return {};
    }

    function getTermById(id) {
      for (var i = 0; i < allTerms.length; i++) {
        if (allTerms[i].id === id) return allTerms[i];
      }
      return null;
    }

    function getFilteredTerms() {
      var cardMap = getFlashcardMap();
      var q = state.query.trim().toLowerCase();
      var list = [];
      for (var i = 0; i < state.orderedIds.length; i++) {
        var term = getTermById(state.orderedIds[i]);
        if (!term) continue;
        if (state.unitFilter !== 'all' && String(term.unitId) !== state.unitFilter) continue;
        if (!isTeacher) {
          var st = cardMap[term.id] || 'unseen';
          if (state.statusFilter !== 'all' && st !== state.statusFilter) continue;
        }
        if (q) {
          var hay = (
            (term.term || '') + ' ' +
            (term.thai || '') + ' ' +
            (term.category || '') + ' ' +
            (term.definition || '') + ' ' +
            (term.example || '')
          ).toLowerCase();
          if (hay.indexOf(q) === -1) continue;
        }
        list.push(term);
      }
      return list;
    }

    function getStatusBadgeHtml(status) {
      if (status === 'mastered') {
        return '<span class="badge badge-demo">' + icon('check-circle', 'nl-icon-sm') + '<span>จำได้แล้ว</span></span>';
      }
      if (status === 'review') {
        return '<span class="badge badge-planned">' + icon('refresh', 'nl-icon-sm') + '<span>ทบทวนอีกครั้ง</span></span>';
      }
      return '<span class="badge"><span>ยังไม่ระบุ</span></span>';
    }

    var unitChipsHtml = ['<button type="button" class="filter-chip is-active" data-glossary-unit="all">ทุกหน่วย</button>']
      .concat([1, 2, 3, 4, 5, 6].map(function (num) {
        return '<button type="button" class="filter-chip" data-glossary-unit="' + num + '">หน่วยที่ ' + num + '</button>';
      }))
      .join('');

    var subtitleText = isTeacher
      ? 'ทบทวนคำศัพท์สำคัญทั้ง ' + allTerms.length + ' คำด้วยการพลิกการ์ด Flashcards หรือค้นหาในตารางคำศัพท์'
      : 'ทบทวนคำศัพท์สำคัญทั้ง ' + allTerms.length + ' คำด้วยการพลิกการ์ด Flashcards หรือค้นหาในตารางคำศัพท์ (ซิงก์สถานะกับบัญชีของคุณอัตโนมัติ)';

    var statusFilterRowHtml = isTeacher
      ? '    <div class="filter-row">' +
        '      <span class="badge badge-accent">' + icon('users', 'nl-icon-sm') + '<span>โหมดผู้สอน • แสดงคำศัพท์เพื่อประกอบการสอน</span></span>' +
        '      <span id="glossary-filtered-count" style="font-size: var(--text-xs); color: var(--ink-muted); font-weight: 600;"></span>' +
        '    </div>'
      : '    <div class="filter-row">' +
        '      <div class="filter-chips" role="group" aria-label="กรองตามสถานะการทบทวน">' +
        '        <button type="button" class="filter-chip is-active" data-glossary-status="all">ทั้งหมด</button>' +
        '        <button type="button" class="filter-chip" data-glossary-status="unseen">ยังไม่ระบุ</button>' +
        '        <button type="button" class="filter-chip" data-glossary-status="mastered">จำได้แล้ว</button>' +
        '        <button type="button" class="filter-chip" data-glossary-status="review">ทบทวนอีกครั้ง</button>' +
        '      </div>' +
        '      <span id="glossary-filtered-count" style="font-size: var(--text-xs); color: var(--ink-muted); font-weight: 600;"></span>' +
        '    </div>';

    container.innerHTML =
      '<div class="container glossary-view" id="glossary-root" data-testid="glossary-view">' +
      '  <section class="page-header-card">' +
      '    <div class="glossary-header-top">' +
      '      <div>' +
      '        <span class="badge badge-primary">' + icon('book', 'nl-icon-sm') + '<span>คลังคำศัพท์มาตรฐาน ปวช.1 (หน่วยที่ 1–6)</span></span>' +
      '        <h1 class="page-title" style="margin-top: 10px;">คลังคำศัพท์ &amp; Flashcards เครือข่ายคอมพิวเตอร์</h1>' +
      '        <p class="section-subtitle">' + esc(subtitleText) + '</p>' +
      '      </div>' +
      (isTeacher ? '' : '      <div class="glossary-stats-row" id="glossary-stats-row"></div>') +
      '    </div>' +
      '    <div class="glossary-mode-switcher" role="group" aria-label="สลับโหมดแสดงผลคลังคำศัพท์">' +
      '      <button type="button" class="btn btn-primary btn-sm" data-testid="glossary-mode-flashcards" data-glossary-mode="flashcards">' +
      icon('layers', 'nl-icon-sm') + '<span>โหมด Flashcards (พลิกการ์ด)</span></button>' +
      '      <button type="button" class="btn btn-ghost btn-sm" id="glossary-table-btn" data-testid="glossary-mode-table" data-glossary-mode="table">' +
      icon('book', 'nl-icon-sm') + '<span>โหมดตารางคำศัพท์ (ทั้งหมด)</span></button>' +
      '    </div>' +
      '  </section>' +

      '  <section class="filter-panel" aria-label="ตัวกรองคลังคำศัพท์">' +
      '    <div class="filter-row">' +
      '      <div class="filter-chips" role="group" aria-label="กรองตามหน่วยการเรียนรู้">' + unitChipsHtml + '</div>' +
      '      <div class="search-box">' +
      '        <span class="search-box-icon">' + icon('search', 'nl-icon-sm') + '</span>' +
      '        <input type="search" class="form-input" data-testid="glossary-search-input" placeholder="ค้นหาคำศัพท์ ภาษาไทย หรือคำอธิบาย..." value="" aria-label="ค้นหาคำศัพท์ในคลัง" />' +
      '      </div>' +
      '    </div>' +
      statusFilterRowHtml +
      '  </section>' +

      '  <section id="glossary-body-mount"></section>' +
      '</div>';

    var rootEl = container.querySelector('#glossary-root');
    var statsEl = container.querySelector('#glossary-stats-row');
    var countEl = container.querySelector('#glossary-filtered-count');
    var mountEl = container.querySelector('#glossary-body-mount');
    var searchInput = container.querySelector('[data-testid="glossary-search-input"]');

    function syncToolbarButtons() {
      var modeBtns = rootEl.querySelectorAll('[data-glossary-mode]');
      for (var i = 0; i < modeBtns.length; i++) {
        var isMatch = modeBtns[i].getAttribute('data-glossary-mode') === state.viewMode;
        modeBtns[i].classList.toggle('btn-primary', isMatch);
        modeBtns[i].classList.toggle('btn-ghost', !isMatch);
      }
      var unitBtns = rootEl.querySelectorAll('[data-glossary-unit]');
      for (var j = 0; j < unitBtns.length; j++) {
        unitBtns[j].classList.toggle('is-active', unitBtns[j].getAttribute('data-glossary-unit') === state.unitFilter);
      }
      var statusBtns = rootEl.querySelectorAll('[data-glossary-status]');
      for (var k = 0; k < statusBtns.length; k++) {
        statusBtns[k].classList.toggle('is-active', statusBtns[k].getAttribute('data-glossary-status') === state.statusFilter);
      }
    }

    function renderStats() {
      if (isTeacher || !statsEl) return;
      var stats = NetLab.progress && typeof NetLab.progress.getFlashcardStats === 'function'
        ? NetLab.progress.getFlashcardStats(allTerms.length)
        : { mastered: 0, review: 0, unseen: allTerms.length };
      statsEl.innerHTML =
        '<span class="badge badge-demo">' + icon('check-circle', 'nl-icon-sm') + '<span>จำได้แล้ว ' + stats.mastered + '</span></span>' +
        '<span class="badge badge-planned">' + icon('refresh', 'nl-icon-sm') + '<span>ทบทวน ' + stats.review + '</span></span>' +
        '<span class="badge"><span>ยังไม่ระบุ ' + stats.unseen + '</span></span>';
    }

    function renderBody() {
      renderStats();
      syncToolbarButtons();
      var filtered = getFilteredTerms();

      if (countEl) {
        countEl.textContent = 'พบ ' + filtered.length + ' จาก ' + allTerms.length + ' คำศัพท์';
      }

      if (!mountEl) return;

      if (filtered.length === 0) {
        mountEl.innerHTML =
          '<div class="card" style="text-align: center;">' +
          '  <p style="color: var(--ink-muted);">ไม่พบคำศัพท์ที่ตรงกับเงื่อนไข' + (state.query ? ': <strong>' + esc(state.query) + '</strong>' : '') + '</p>' +
          '  <button type="button" class="btn btn-secondary btn-sm" id="glossary-clear-filters" style="margin-top: 12px;">ล้างตัวกรองทั้งหมด</button>' +
          '</div>';
        return;
      }

      if (state.currentIndex >= filtered.length) {
        state.currentIndex = 0;
      }
      if (state.currentIndex < 0) {
        state.currentIndex = filtered.length - 1;
      }

      var cardMap = getFlashcardMap();

      if (state.viewMode === 'table') {
        var rowsHtml = filtered
          .map(function (t) {
            var st = cardMap[t.id] || 'unseen';
            return (
              '<tr>' +
              '  <td><strong class="mono">' + esc(t.term) + '</strong></td>' +
              '  <td>' + esc(t.thai) + '</td>' +
              '  <td><span class="badge badge-unit">หน่วยที่ ' + esc(t.unitId) + '</span> <span class="badge">' + esc(t.category) + '</span></td>' +
              '  <td>' +
              '    <div>' + esc(t.definition) + '</div>' +
              (t.example ? '<div style="font-size: var(--text-xs); color: var(--ink-muted); margin-top: 4px;"><strong>ตัวอย่าง:</strong> ' + esc(t.example) + '</div>' : '') +
              '  </td>' +
              (isTeacher ? '' : '  <td>' + getStatusBadgeHtml(st) + '</td>') +
              '  <td>' +
              '    <div style="display: flex; flex-direction: column; gap: 6px;">' +
              '      <button type="button" class="btn btn-secondary btn-sm" data-open-flashcard="' + esc(t.id) + '">เปิดการ์ด</button>' +
              '      <a href="#/unit/' + esc(t.weekId) + '/study" class="btn btn-ghost btn-sm">ไปที่บทเรียน</a>' +
              '    </div>' +
              '  </td>' +
              '</tr>'
            );
          })
          .join('');

        mountEl.innerHTML =
          '<section class="card" data-testid="glossary-table-panel">' +
          '  <div class="table-scroll">' +
          '    <table class="data-table">' +
          '      <thead>' +
          '        <tr>' +
          '          <th scope="col">คำศัพท์ (EN)</th>' +
          '          <th scope="col">ความหมาย (TH)</th>' +
          '          <th scope="col">หน่วย / หมวด</th>' +
          '          <th scope="col">คำอธิบาย &amp; ตัวอย่าง</th>' +
          (isTeacher ? '' : '          <th scope="col">สถานะ</th>') +
          '          <th scope="col">ดำเนินการ</th>' +
          '        </tr>' +
          '      </thead>' +
          '      <tbody>' + rowsHtml + '</tbody>' +
          '    </table>' +
          '  </div>' +
          '</section>';
        return;
      }

      // Flashcards mode
      var currentTerm = filtered[state.currentIndex];
      var currentStatus = cardMap[currentTerm.id] || 'unseen';

      var rateGroupHtml = isTeacher
        ? ''
        : (
          '    <div class="flashcard-rate-group">' +
          '      <button type="button" class="btn btn-primary btn-sm" data-testid="flashcard-mark-mastered">' +
          icon('check-circle', 'nl-icon-sm') + '<span>จำได้แล้ว</span></button>' +
          '      <button type="button" class="btn btn-secondary btn-sm" data-testid="flashcard-mark-review">' +
          icon('refresh', 'nl-icon-sm') + '<span>ทบทวนอีกครั้ง</span></button>' +
          '    </div>'
        );

      var resetBtnHtml = isTeacher
        ? ''
        : (
          '      <button type="button" class="btn btn-ghost btn-sm" data-testid="flashcard-reset">' +
          icon('trash', 'nl-icon-sm') + '<span>รีเซ็ตสถานะคำศัพท์</span></button>'
        );

      mountEl.innerHTML =
        '<section class="flashcard-stage unit-accent-u' + esc(currentTerm.unitId) + '" data-testid="flashcard-stage">' +
        '  <div class="flashcard-stage-top">' +
        '    <span class="badge badge-primary" data-testid="flashcard-counter">การ์ดที่ ' + (state.currentIndex + 1) + ' จาก ' + filtered.length + '</span>' +
        '    <div class="flashcard-stage-badges">' +
        '      <span class="badge badge-unit">หน่วยที่ ' + esc(currentTerm.unitId) + ' • ' + esc(currentTerm.weekId.toUpperCase()) + '</span>' +
        (isTeacher ? '' : '      ' + getStatusBadgeHtml(currentStatus)) +
        '    </div>' +
        '  </div>' +

        '  <div class="flashcard-card' + (state.flipped ? ' is-flipped' : '') + '"' +
        '       data-testid="flashcard-card"' +
        '       role="button"' +
        '       tabindex="0"' +
        '       aria-pressed="' + (state.flipped ? 'true' : 'false') + '"' +
        '       aria-label="การ์ดคำศัพท์ ' + esc(currentTerm.term) + ' กดเพื่อพลิกดูความหมาย">' +
        '    <div class="flashcard-inner">' +
        '      <div class="flashcard-face flashcard-front">' +
        '        <span class="badge">' + icon('tag', 'nl-icon-sm') + '<span>' + esc(currentTerm.category) + '</span></span>' +
        '        <div class="flashcard-term">' + esc(currentTerm.term) + '</div>' +
        '        <p class="flashcard-hint">คลิกการ์ด หรือกด Enter / Space เพื่อพลิกดูคำอธิบายภาษาไทย</p>' +
        '      </div>' +
        '      <div class="flashcard-face flashcard-back">' +
        '        <div class="flashcard-back-head">' +
        '          <span class="mono" style="font-weight: 700; color: var(--primary);">' + esc(currentTerm.term) + '</span>' +
        '          <span class="badge badge-unit">หน่วยที่ ' + esc(currentTerm.unitId) + '</span>' +
        '        </div>' +
        '        <h2 class="flashcard-thai">' + esc(currentTerm.thai) + '</h2>' +
        '        <p class="flashcard-def">' + esc(currentTerm.definition) + '</p>' +
        (currentTerm.example
          ? '<div class="flashcard-example"><strong>ตัวอย่างใช้งาน:</strong> ' + esc(currentTerm.example) + '</div>'
          : '') +
        '        <div class="flashcard-back-footer">' +
        '          <a href="#/unit/' + esc(currentTerm.weekId) + '/study" class="btn btn-secondary btn-sm" data-flashcard-study-link>' +
        icon('book', 'nl-icon-sm') + '<span>อ่านในใบเนื้อหา (' + esc(currentTerm.weekId.toUpperCase()) + ')</span></a>' +
        '        </div>' +
        '      </div>' +
        '    </div>' +
        '  </div>' +

        '  <div class="flashcard-actions">' +
        rateGroupHtml +
        '    <div class="flashcard-nav-group">' +
        '      <button type="button" class="btn btn-ghost btn-sm" data-testid="flashcard-prev">' +
        icon('chevron-left', 'nl-icon-sm') + '<span>ก่อนหน้า</span></button>' +
        '      <button type="button" class="btn btn-ghost btn-sm" data-testid="flashcard-next">' +
        '<span>ถัดไป</span>' + icon('chevron-right', 'nl-icon-sm') + '</button>' +
        '      <button type="button" class="btn btn-ghost btn-sm" data-testid="flashcard-shuffle">' +
        icon('shuffle', 'nl-icon-sm') + '<span>สุ่มลำดับ</span></button>' +
        resetBtnHtml +
        '    </div>' +
        '  </div>' +
        '</section>';
    }

    function flipCurrentCard() {
      state.flipped = !state.flipped;
      var cardEl = rootEl.querySelector('[data-testid="flashcard-card"]');
      if (cardEl) {
        cardEl.classList.toggle('is-flipped', state.flipped);
        cardEl.setAttribute('aria-pressed', state.flipped ? 'true' : 'false');
      }
    }

    function handleClick(evt) {
      var target = evt.target;
      if (!target || !target.closest) return;

      // Allow study link inside card back to navigate without flipping
      if (target.closest('[data-flashcard-study-link]')) {
        return;
      }

      var modeBtn = target.closest('[data-glossary-mode]');
      if (modeBtn) {
        state.viewMode = modeBtn.getAttribute('data-glossary-mode') === 'table' ? 'table' : 'flashcards';
        renderBody();
        return;
      }

      var unitBtn = target.closest('[data-glossary-unit]');
      if (unitBtn) {
        state.unitFilter = unitBtn.getAttribute('data-glossary-unit') || 'all';
        state.currentIndex = 0;
        state.flipped = false;
        renderBody();
        return;
      }

      var statusBtn = target.closest('[data-glossary-status]');
      if (statusBtn) {
        state.statusFilter = statusBtn.getAttribute('data-glossary-status') || 'all';
        state.currentIndex = 0;
        state.flipped = false;
        renderBody();
        return;
      }

      if (target.closest('#glossary-clear-filters')) {
        state.unitFilter = 'all';
        state.statusFilter = 'all';
        state.query = '';
        state.currentIndex = 0;
        state.flipped = false;
        if (searchInput) searchInput.value = '';
        renderBody();
        return;
      }

      var openBtn = target.closest('[data-open-flashcard]');
      if (openBtn) {
        var tid = openBtn.getAttribute('data-open-flashcard');
        var filtered = getFilteredTerms();
        for (var i = 0; i < filtered.length; i++) {
          if (filtered[i].id === tid) {
            state.currentIndex = i;
            break;
          }
        }
        state.viewMode = 'flashcards';
        state.flipped = false;
        renderBody();
        return;
      }

      if (target.closest('[data-testid="flashcard-card"]')) {
        flipCurrentCard();
        return;
      }

      if (target.closest('[data-testid="flashcard-prev"]')) {
        var fPrev = getFilteredTerms();
        if (fPrev.length > 0) {
          state.currentIndex = (state.currentIndex - 1 + fPrev.length) % fPrev.length;
          state.flipped = false;
          renderBody();
        }
        return;
      }

      if (target.closest('[data-testid="flashcard-next"]')) {
        var fNext = getFilteredTerms();
        if (fNext.length > 0) {
          state.currentIndex = (state.currentIndex + 1) % fNext.length;
          state.flipped = false;
          renderBody();
        }
        return;
      }

      if (target.closest('[data-testid="flashcard-shuffle"]')) {
        state.orderedIds = shuffleArray(state.orderedIds);
        state.currentIndex = 0;
        state.flipped = false;
        renderBody();
        return;
      }

      if (target.closest('[data-testid="flashcard-reset"]')) {
        if (!isTeacher && NetLab.progress && typeof NetLab.progress.resetFlashcards === 'function') {
          NetLab.progress.resetFlashcards();
        }
        state.flipped = false;
        renderBody();
        return;
      }

      if (target.closest('[data-testid="flashcard-mark-mastered"]') || target.closest('[data-testid="flashcard-mark-review"]')) {
        if (isTeacher) return;
        var isMastered = Boolean(target.closest('[data-testid="flashcard-mark-mastered"]'));
        var filteredNow = getFilteredTerms();
        var termNow = filteredNow[state.currentIndex];
        if (termNow && NetLab.progress && typeof NetLab.progress.setFlashcardStatus === 'function') {
          NetLab.progress.setFlashcardStatus(termNow.id, isMastered ? 'mastered' : 'review');
        }
        var filteredAfter = getFilteredTerms();
        if (filteredAfter.length > 0) {
          if (state.statusFilter === 'all') {
            state.currentIndex = (state.currentIndex + 1) % filteredAfter.length;
          } else if (state.currentIndex >= filteredAfter.length) {
            state.currentIndex = 0;
          }
        }
        state.flipped = false;
        renderBody();
      }
    }

    function handleKeydown(evt) {
      var target = evt.target;
      if (!target || !target.closest) return;
      if (target.closest('[data-testid="flashcard-card"]')) {
        if (evt.key === 'Enter' || evt.key === ' ') {
          evt.preventDefault();
          flipCurrentCard();
        }
      }
    }

    function handleSearchInput() {
      state.query = searchInput ? searchInput.value : '';
      state.currentIndex = 0;
      state.flipped = false;
      renderBody();
    }

    var listenerOpts = ctx && ctx.signal ? { signal: ctx.signal } : false;
    rootEl.addEventListener('click', handleClick, listenerOpts);
    rootEl.addEventListener('keydown', handleKeydown, listenerOpts);
    if (searchInput) {
      searchInput.addEventListener('input', handleSearchInput, listenerOpts);
    }

    renderBody();

    return function () {
      if (!listenerOpts) {
        rootEl.removeEventListener('click', handleClick);
        rootEl.removeEventListener('keydown', handleKeydown);
        if (searchInput) searchInput.removeEventListener('input', handleSearchInput);
      }
    };
  };
})(window);
