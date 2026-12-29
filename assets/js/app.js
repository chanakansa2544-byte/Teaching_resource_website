/* ==========================================================================
   NetLab Application Shell: Router, Navigation, Primary Views & Lifecycle
   Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};
  var activeController = null;
  var activeUnmount = null;
  var lastFocusedBeforeModal = null;

  var roadmapState = {
    unit: 'all',
    status: 'all',
    query: ''
  };
  var homeUnitFilter = 'all';

  function icon(name, cls) {
    return NetLab.icons && NetLab.icons.svg ? NetLab.icons.svg(name, cls) : '';
  }

  function esc(str) {
    return NetLab.escapeHtml ? NetLab.escapeHtml(str) : String(str || '');
  }

  function isTeacherSession() {
    if (NetLab.auth && typeof NetLab.auth.isTeacher === 'function') {
      return Boolean(NetLab.auth.isTeacher());
    }
    return Boolean(NetLab.auth && NetLab.auth.user && NetLab.auth.role === 'teacher');
  }

  function cleanupActiveView() {
    if (activeController) {
      try {
        activeController.abort();
      } catch (e) {
        /* ignore abort errors */
      }
      activeController = null;
    }
    if (typeof activeUnmount === 'function') {
      try {
        activeUnmount();
      } catch (e) {
        /* ignore unmount errors */
      }
      activeUnmount = null;
    }
  }

  function setupChromeIcons() {
    var brandMark = document.getElementById('brand-mark-icon');
    if (brandMark) brandMark.innerHTML = icon('network', 'nl-icon');

    var menuBtn = document.querySelector('[data-menu-toggle]');
    if (menuBtn) menuBtn.innerHTML = icon('menu', 'nl-icon');

    var drawerClose = document.getElementById('drawer-close-btn');
    if (drawerClose) drawerClose.innerHTML = icon('close', 'nl-icon');

    var modalClose = document.getElementById('future-modal-close');
    if (modalClose) modalClose.innerHTML = icon('close', 'nl-icon');

    var searchIcon = document.getElementById('global-search-icon');
    if (searchIcon) searchIcon.innerHTML = icon('search', 'nl-icon-sm');

    var searchToggle = document.querySelector('[data-testid="global-search-toggle"]');
    if (searchToggle) searchToggle.innerHTML = icon('search', 'nl-icon');

    var futureBtns = document.querySelectorAll('[data-future-trigger]');
    for (var i = 0; i < futureBtns.length; i++) {
      futureBtns[i].innerHTML = icon('lock', 'nl-icon-sm') + '<span>ระบบผู้เรียน (แผนเฟส 2)</span>';
    }
  }

  /* ========================================================================
     Global Topbar Search (Indexed dynamically across Weeks, Slides, Study, Practice, Glossary)
     ======================================================================== */
  function buildGlobalSearchIndex() {
    var items = [];
    var weeks = Array.isArray(NetLab.WEEKS) ? NetLab.WEEKS : [];
    var demoUnits = NetLab.DEMO_UNITS || {};
    var practices = NetLab.LAB_PRACTICES || {};
    var terms = Array.isArray(NetLab.GLOSSARY_TERMS) ? NetLab.GLOSSARY_TERMS : [];

    for (var i = 0; i < weeks.length; i++) {
      var w = weeks[i];
      var unitId = w.demoUnitId || ('w' + (w.week < 10 ? '0' + w.week : w.week));
      items.push({
        typeLabel: 'บทเรียน ส.' + w.week,
        title: w.title,
        subtitle: w.plannedActivity || w.objectives || '',
        hash: '#/unit/' + unitId + '/lab',
        searchText: ('สัปดาห์ที่ ' + w.week + ' ' + unitId + ' ' + w.title + ' ' + w.objectives + ' ' + w.plannedActivity).toLowerCase()
      });

      var du = demoUnits[unitId];
      if (du) {
        if (Array.isArray(du.slides)) {
          for (var s = 0; s < du.slides.length; s++) {
            var sl = du.slides[s];
            items.push({
              typeLabel: 'สไลด์ ส.' + w.week,
              title: sl.title || '',
              subtitle: sl.lead || sl.takeaway || '',
              hash: '#/unit/' + unitId + '/slides',
              searchText: (unitId + ' ' + (sl.title || '') + ' ' + (sl.lead || '') + ' ' + (sl.takeaway || '')).toLowerCase()
            });
          }
        }
        if (du.study && Array.isArray(du.study.sections)) {
          for (var secIdx = 0; secIdx < du.study.sections.length; secIdx++) {
            var sec = du.study.sections[secIdx];
            items.push({
              typeLabel: 'ใบเนื้อหา ส.' + w.week,
              title: sec.heading || '',
              subtitle: (sec.body || '').slice(0, 90),
              hash: '#/unit/' + unitId + '/study',
              searchText: (unitId + ' ' + (sec.heading || '') + ' ' + (sec.body || '') + ' ' + (sec.callout || '')).toLowerCase()
            });
          }
        }
        if (du.worksheet && du.worksheet.title) {
          items.push({
            typeLabel: 'ใบงาน ส.' + w.week,
            title: du.worksheet.title,
            subtitle: 'แบบฝึกทบทวนพร้อมเฉลย ' + unitId.toUpperCase(),
            hash: '#/unit/' + unitId + '/study',
            searchText: (unitId + ' ใบงาน ' + du.worksheet.title).toLowerCase()
          });
        }
      }

      var pr = practices[unitId];
      if (pr) {
        var stepText = Array.isArray(pr.steps)
          ? pr.steps.map(function (st) { return (st.title || '') + ' ' + (st.detail || ''); }).join(' ')
          : '';
        items.push({
          typeLabel: 'ปฏิบัติการ ส.' + w.week,
          title: pr.title || '',
          subtitle: 'คู่มือปฏิบัติการจริง & Rubric (' + (pr.totalScore || '10 คะแนน') + ')',
          hash: '#/unit/' + unitId + '/practice',
          searchText: (unitId + ' ปฏิบัติการ rubric ' + (pr.title || '') + ' ' + stepText).toLowerCase()
        });
      }
    }

    for (var g = 0; g < terms.length; g++) {
      var t = terms[g];
      items.push({
        typeLabel: 'คำศัพท์ หน่วย ' + t.unitId,
        title: t.term + ' — ' + t.thai,
        subtitle: t.category + ': ' + (t.definition || '').slice(0, 80),
        hash: '#/glossary/' + t.id,
        searchText: ((t.term || '') + ' ' + (t.thai || '') + ' ' + (t.category || '') + ' ' + (t.definition || '')).toLowerCase()
      });
    }

    return items;
  }

  function closeGlobalSearch(clearInput) {
    var bar = document.getElementById('global-search-bar');
    var resultsEl = document.getElementById('global-search-results');
    var toggleBtn = document.querySelector('[data-testid="global-search-toggle"]');
    var inputEl = document.getElementById('global-search-input');
    var topbar = document.querySelector('.topbar');

    if (resultsEl) {
      resultsEl.hidden = true;
      resultsEl.innerHTML = '';
    }
    if (bar) bar.classList.remove('is-open');
    if (topbar) topbar.classList.remove('is-search-open');
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'false');
    if (clearInput && inputEl) inputEl.value = '';
  }

  function initGlobalSearch() {
    var bar = document.getElementById('global-search-bar');
    var inputEl = document.getElementById('global-search-input');
    var resultsEl = document.getElementById('global-search-results');
    var toggleBtn = document.querySelector('[data-testid="global-search-toggle"]');
    var topbar = document.querySelector('.topbar');
    if (!bar || !inputEl || !resultsEl) return;

    function renderSearchResults(rawQuery) {
      var q = String(rawQuery || '').trim();
      if (!q) {
        resultsEl.hidden = true;
        resultsEl.innerHTML = '';
        return;
      }

      var lowerQ = q.toLowerCase();
      var index = buildGlobalSearchIndex();
      var matches = [];
      for (var i = 0; i < index.length; i++) {
        if (index[i].searchText.indexOf(lowerQ) !== -1) {
          matches.push(index[i]);
          if (matches.length >= 10) break;
        }
      }

      if (matches.length === 0) {
        resultsEl.innerHTML =
          '<div class="global-search-empty">ไม่พบเนื้อหาหรือคำศัพท์ที่ตรงกับ &#39;' + esc(q) + '&#39;</div>';
        resultsEl.hidden = false;
        return;
      }

      resultsEl.innerHTML = matches
        .map(function (m) {
          return (
            '<button type="button" class="global-search-item" role="option" data-global-search-hash="' + esc(m.hash) + '">' +
            '  <span class="badge badge-primary global-search-type">' + esc(m.typeLabel) + '</span>' +
            '  <span class="global-search-item-body">' +
            '    <strong class="global-search-item-title">' + esc(m.title) + '</strong>' +
            (m.subtitle ? '<span class="global-search-item-sub">' + esc(m.subtitle) + '</span>' : '') +
            '  </span>' +
            '</button>'
          );
        })
        .join('');
      resultsEl.hidden = false;
    }

    inputEl.addEventListener('input', function () {
      renderSearchResults(inputEl.value);
    });

    inputEl.addEventListener('focus', function () {
      if (inputEl.value.trim()) {
        renderSearchResults(inputEl.value);
      }
    });

    resultsEl.addEventListener('click', function (evt) {
      var itemBtn = evt.target && evt.target.closest ? evt.target.closest('[data-global-search-hash]') : null;
      if (!itemBtn) return;
      var targetHash = itemBtn.getAttribute('data-global-search-hash');
      closeGlobalSearch(true);
      if (targetHash) {
        global.location.hash = targetHash;
      }
    });

    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        var willOpen = !bar.classList.contains('is-open');
        bar.classList.toggle('is-open', willOpen);
        if (topbar) topbar.classList.toggle('is-search-open', willOpen);
        toggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        if (willOpen) {
          inputEl.focus();
          if (inputEl.value.trim()) {
            renderSearchResults(inputEl.value);
          }
        } else {
          resultsEl.hidden = true;
        }
      });
    }

    document.addEventListener('click', function (evt) {
      var target = evt.target;
      if (!target || !target.closest) return;
      if (target.closest('#global-search-bar') || target.closest('[data-testid="global-search-toggle"]')) {
        return;
      }
      if (!resultsEl.hidden || bar.classList.contains('is-open')) {
        closeGlobalSearch(false);
      }
    });

    document.addEventListener('keydown', function (evt) {
      if (evt.key === 'Escape') {
        if (!resultsEl.hidden || bar.classList.contains('is-open')) {
          var active = document.activeElement;
          if (active && (bar.contains(active) || active === toggleBtn)) {
            var toggleVisible = toggleBtn && toggleBtn.getClientRects().length > 0;
            (toggleVisible ? toggleBtn : inputEl).focus();
          }
          closeGlobalSearch(false);
        }
        return;
      }
      if (evt.key === '/' && !evt.ctrlKey && !evt.metaKey && !evt.altKey) {
        var active = document.activeElement;
        var tag = active ? active.tagName : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (active && active.isContentEditable)) {
          return;
        }
        evt.preventDefault();
        if (!bar.classList.contains('is-open')) {
          bar.classList.add('is-open');
          if (topbar) topbar.classList.add('is-search-open');
          if (toggleBtn) toggleBtn.setAttribute('aria-expanded', 'true');
        }
        inputEl.focus();
      }
    });
  }

  function updateActiveNav(routeKey) {
    var links = document.querySelectorAll('[data-nav-route]');
    for (var i = 0; i < links.length; i++) {
      var isMatch = links[i].getAttribute('data-nav-route') === routeKey;
      links[i].classList.toggle('is-active', isMatch);
      if (isMatch) {
        links[i].setAttribute('aria-current', 'page');
      } else {
        links[i].removeAttribute('aria-current');
      }
    }
  }

  function openDrawer() {
    var drawer = document.getElementById('mobile-drawer');
    var backdrop = document.getElementById('drawer-backdrop');
    var toggle = document.querySelector('[data-menu-toggle]');
    if (!drawer || !backdrop) return;
    drawer.hidden = false;
    backdrop.classList.add('is-open');
    requestAnimationFrame(function () {
      drawer.classList.add('is-open');
    });
    if (toggle) toggle.setAttribute('aria-expanded', 'true');
    var closeBtn = document.getElementById('drawer-close-btn');
    if (closeBtn) closeBtn.focus();
  }

  function closeDrawer() {
    var drawer = document.getElementById('mobile-drawer');
    var backdrop = document.getElementById('drawer-backdrop');
    var toggle = document.querySelector('[data-menu-toggle]');
    if (!drawer || !backdrop) return;
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    drawer.hidden = true;
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  }

  function renderFutureModalContent() {
    var listEl = document.getElementById('future-modal-list');
    if (!listEl) return;
    var items = NetLab.FUTURE_FEATURES || [];
    listEl.innerHTML = items
      .map(function (item) {
        return (
          '<div class="future-item">' +
          '<div class="future-item-head">' +
          icon(item.icon || 'lock', 'nl-icon-sm') +
          '<span>' + esc(item.title) + '</span>' +
          '<span class="badge badge-planned" style="margin-left:auto;">' + esc(item.phase) + '</span>' +
          '</div>' +
          '<p>' + esc(item.desc) + '</p>' +
          '</div>'
        );
      })
      .join('');
  }

  function openFutureModal() {
    var modal = document.getElementById('future-modal');
    if (!modal) return;
    lastFocusedBeforeModal = document.activeElement;
    renderFutureModalContent();
    modal.hidden = false;
    var closeBtn = document.getElementById('future-modal-close');
    if (closeBtn) closeBtn.focus();
  }

  function closeFutureModal() {
    var modal = document.getElementById('future-modal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      lastFocusedBeforeModal.focus();
    }
    lastFocusedBeforeModal = null;
  }

  function setupGlobalListeners() {
    document.addEventListener('click', function (evt) {
      var target = evt.target;
      if (!target || !target.closest) return;

      if (target.closest('[data-theme-toggle]')) {
        NetLab.toggleTheme();
        return;
      }

      if (target.closest('[data-menu-toggle]')) {
        var drawer = document.getElementById('mobile-drawer');
        if (drawer && !drawer.hidden) {
          closeDrawer();
        } else {
          openDrawer();
        }
        return;
      }

      if (target.closest('#drawer-close-btn') || target.closest('#drawer-backdrop')) {
        closeDrawer();
        return;
      }

      if (target.closest('[data-drawer-link]')) {
        closeDrawer();
      }

      if (target.closest('[data-auth-signout]')) {
        if (NetLab.auth && typeof NetLab.auth.signOut === 'function') {
          NetLab.auth.signOut();
        }
        return;
      }

      if (target.closest('[data-future-trigger]')) {
        openFutureModal();
        return;
      }

      if (
        target.closest('#future-modal-close') ||
        target.closest('#future-modal-ok') ||
        target === document.getElementById('future-modal')
      ) {
        closeFutureModal();
        return;
      }
    });

    document.addEventListener('keydown', function (evt) {
      if (evt.key === 'Escape') {
        var modal = document.getElementById('future-modal');
        if (modal && !modal.hidden) {
          closeFutureModal();
          return;
        }
        var drawer = document.getElementById('mobile-drawer');
        if (drawer && !drawer.hidden) {
          closeDrawer();
        }
      }
    });
  }

  /* ========================================================================
     View 1: #/home — Guided Unit-Grouped Course Hub (Scales cleanly 1..17)
     ======================================================================== */
  function renderHomeView(container, ctx) {
    var meta = NetLab.COURSE_META;
    var highlights = NetLab.DEMO_HIGHLIGHTS || [];
    var units = NetLab.UNITS || [];
    var weeks = NetLab.WEEKS || [];
    var futureItems = NetLab.FUTURE_FEATURES || [];
    var signal = ctx && ctx.signal;

    document.title = meta.code + ' ' + meta.titleTh + ' | สื่อการสอนอีเลิร์นนิง';

    var firstLiveId = highlights.length ? highlights[0].id : 'w04';
    var firstLiveLabel = highlights.length ? highlights[0].weekLabel : 'สัปดาห์ที่ 4';
    var isTeacher = isTeacherSession();

    function renderLessonGroupsHtml() {
      var activeUnits = homeUnitFilter === 'all'
        ? units
        : units.filter(function (u) { return String(u.id) === homeUnitFilter; });

      var blocks = activeUnits
        .map(function (u) {
          var unitCards = highlights.filter(function (h) { return h.unitId === u.id; });
          if (!unitCards.length) return '';
          var cardsHtml = unitCards
            .map(function (item) {
              if (isTeacher) {
                return (
                  '<article class="lesson-card unit-accent-u' + esc(u.id) + '" data-testid="lesson-card-' + esc(item.id) + '">' +
                  '  <div class="lesson-card-head">' +
                  '    <div class="lesson-week-stamp">' +
                  '      <span class="lesson-week-icon">' + icon(item.icon, 'nl-icon') + '</span>' +
                  '      <span class="lesson-week-text">' + esc(item.shortWeek || item.weekLabel) + '</span>' +
                  '    </div>' +
                  '    <span class="lesson-status is-teacher">พร้อมสอน</span>' +
                  '  </div>' +
                  '  <div class="lesson-card-body">' +
                  '    <h3 class="lesson-card-title"><a class="lesson-stretch" href="#/unit/' + esc(item.id) + '/slides">' + esc(item.title) + '</a></h3>' +
                  '    <p class="lesson-card-desc">' + esc(item.desc) + '</p>' +
                  '  </div>' +
                  '  <div class="lesson-card-footer lesson-card-footer-teacher">' +
                  '    <span class="lesson-progress-text">สไลด์ • ใบงาน • แล็บ • ปฏิบัติ</span>' +
                  '    <span class="lesson-go">เปิดสื่อการสอน →</span>' +
                  '  </div>' +
                  '  <div class="lesson-quick">' +
                  '    <a href="#/unit/' + esc(item.id) + '/pretest" class="lesson-sub-link">เฉลยก่อนเรียน</a>' +
                  '    <a href="#/unit/' + esc(item.id) + '/slides" class="lesson-sub-link">สไลด์</a>' +
                  '    <a href="#/unit/' + esc(item.id) + '/study" class="lesson-sub-link">ใบงาน</a>' +
                  '    <a href="#/unit/' + esc(item.id) + '/lab" class="lesson-sub-link">แล็บ</a>' +
                  '    <a href="#/unit/' + esc(item.id) + '/posttest" class="lesson-sub-link">เฉลยหลังเรียน</a>' +
                  '  </div>' +
                  '</article>'
                );
              }
              var status = NetLab.progress && typeof NetLab.progress.getLessonStatus === 'function'
                ? NetLab.progress.getLessonStatus(item.id)
                : 'not-started';
              var sum = NetLab.progress && typeof NetLab.progress.getUnitChecklistSummary === 'function'
                ? NetLab.progress.getUnitChecklistSummary(item.id)
                : { done: 0, total: 0, pct: 0 };
              var pct = status === 'complete'
                ? 100
                : (sum.total ? Math.round((sum.done / sum.total) * 100) : 0);
              var statusCls = status === 'complete'
                ? 'is-done'
                : status === 'in-progress' ? 'is-doing' : 'is-new';
              var statusTxt = status === 'complete'
                ? '✓ เรียนแล้ว'
                : status === 'in-progress' ? 'กำลังเรียน ' + pct + '%' : 'ยังไม่เริ่ม';
              var badgeAttr = status === 'complete'
                ? ' data-testid="progress-badge-' + esc(item.id) + '"'
                : '';
              return (
                '<article class="lesson-card unit-accent-u' + esc(u.id) + '" data-testid="lesson-card-' + esc(item.id) + '">' +
                '  <div class="lesson-card-head">' +
                '    <div class="lesson-week-stamp">' +
                '      <span class="lesson-week-icon">' + icon(item.icon, 'nl-icon') + '</span>' +
                '      <span class="lesson-week-text">' + esc(item.shortWeek || item.weekLabel) + '</span>' +
                '    </div>' +
                '    <span class="lesson-status ' + statusCls + '"' + badgeAttr + '>' + esc(statusTxt) + '</span>' +
                '  </div>' +
                '  <div class="lesson-card-body">' +
                '    <h3 class="lesson-card-title"><a class="lesson-stretch" href="#/unit/' + esc(item.id) + '/slides">' + esc(item.title) + '</a></h3>' +
                '    <p class="lesson-card-desc">' + esc(item.desc) + '</p>' +
                '  </div>' +
                '  <div class="lesson-progress" aria-hidden="true"><span style="width: ' + pct + '%"></span></div>' +
                '  <div class="lesson-card-footer">' +
                '    <span class="lesson-progress-text">' + pct + '% • ' + sum.done + '/' + sum.total + ' ขั้นตอน</span>' +
                '    <span class="lesson-go">' + (status === 'not-started' ? 'เริ่มเรียน' : 'เรียนต่อ') + ' →</span>' +
                '  </div>' +
                '  <div class="lesson-quick">' +
                '    <a href="#/unit/' + esc(item.id) + '/pretest" class="lesson-sub-link">ก่อนเรียน</a>' +
                '    <a href="#/unit/' + esc(item.id) + '/slides" class="lesson-sub-link">สไลด์</a>' +
                '    <a href="#/unit/' + esc(item.id) + '/study" class="lesson-sub-link">ใบงาน</a>' +
                '    <a href="#/unit/' + esc(item.id) + '/lab" class="lesson-sub-link">แล็บ</a>' +
                '    <a href="#/unit/' + esc(item.id) + '/posttest" class="lesson-sub-link">หลังเรียน</a>' +
                '  </div>' +
                '</article>'
              );
            })
            .join('');

          return (
            '<div class="unit-group-block">' +
            '  <div class="unit-group-header unit-accent-u' + esc(u.id) + '">' +
            '    <div class="unit-group-title-wrap">' +
            '      <span class="unit-group-badge">' + esc(u.code) + '</span>' +
            '      <h3 class="unit-group-title">' + esc(u.title) + '</h3>' +
            '    </div>' +
            '    <span class="unit-group-meta">สัปดาห์ที่ ' + esc(u.weeks[0]) + '–' + esc(u.weeks[u.weeks.length - 1]) + ' • พร้อมใช้งาน ' + unitCards.length + ' บทเรียน</span>' +
            '  </div>' +
            '  <div class="lesson-cards-grid">' + cardsHtml + '</div>' +
            '</div>'
          );
        })
        .filter(Boolean)
        .join('');

      if (!blocks) {
        return '<div class="card"><p style="color: var(--ink-muted);">บทเรียนในหน่วยนี้กำลังจัดเตรียมในเวอร์ชันถัดไป กรุณาดูตารางแผน 17 สัปดาห์</p></div>';
      }
      return blocks;
    }

    var unitTabBtnsHtml = ['<button type="button" class="home-unit-tab' + (homeUnitFilter === 'all' ? ' is-active' : '') + '" data-home-unit="all">ทุกหน่วย (' + highlights.length + ' บท)</button>']
      .concat(
        units.map(function (u) {
          var cnt = highlights.filter(function (h) { return h.unitId === u.id; }).length;
          if (!cnt) return '';
          var active = homeUnitFilter === String(u.id) ? ' is-active' : '';
          return '<button type="button" class="home-unit-tab' + active + '" data-home-unit="' + esc(u.id) + '">' + esc(u.code) + ' (' + cnt + ')</button>';
        }).filter(Boolean)
      )
      .join('');

    var unitOverviewHtml = units
      .map(function (u) {
        var liveInUnit = weeks.some(function (w) { return w.unitId === u.id && w.status === 'demo'; });
        return (
          '<a href="#/roadmap" class="unit-mini-pill' + (liveInUnit ? ' has-demo' : '') + '">' +
          '  <span class="unit-mini-dot" aria-hidden="true"></span>' +
          '  <span class="unit-mini-code">' + esc(u.code) + '</span>' +
          '  <span class="unit-mini-weeks">ส.' + esc(u.weeks[0]) + '–' + esc(u.weeks[u.weeks.length - 1]) + '</span>' +
          '</a>'
        );
      })
      .join('');

    var futureChipsHtml = futureItems
      .slice(0, 3)
      .map(function (item) {
        return (
          '<span class="future-chip">' +
          icon(item.icon, 'nl-icon-sm') +
          '<span>' + esc(item.title.split('(')[0].trim()) + '</span>' +
          '</span>'
        );
      })
      .join('');

    var courseSummary = (!isTeacher && NetLab.progress && typeof NetLab.progress.getCourseSummary === 'function')
      ? NetLab.progress.getCourseSummary()
      : { completedWeeks: 0, totalWeeks: 17, pct: 0 };
    var lastActivity = (!isTeacher && NetLab.progress) ? NetLab.progress.getState().lastActivity : null;
    var lastLesson = lastActivity && highlights.filter(function (h) { return h.id === lastActivity.unitId; })[0];
    var startId = lastLesson ? lastLesson.id : firstLiveId;
    var startMode = lastLesson ? lastActivity.mode : 'slides';
    var startLabel = lastLesson ? 'เรียนต่อ ' + lastLesson.weekLabel : 'เริ่มเรียน ' + firstLiveLabel;

    var heroSecondBadgeText = isTeacher
      ? 'คลังสื่อการสอนครบ ' + highlights.length + ' สัปดาห์'
      : 'เปิดใช้งาน ' + highlights.length + ' บทเรียนแล้ว • ซิงก์ความก้าวหน้าอัตโนมัติ';

    var heroThirdBadgeHtml = isTeacher
      ? '<span class="badge badge-accent" data-testid="home-teacher-badge">' + icon('users', 'nl-icon-sm') + '<span>โหมดผู้สอน (สิทธิ์ครู)</span></span>'
      : '<span class="badge badge-accent" data-testid="home-progress-summary">' + icon('award', 'nl-icon-sm') + '<span>ความคืบหน้าของคุณ: ' + courseSummary.completedWeeks + ' / ' + courseSummary.totalWeeks + ' สัปดาห์</span></span>';

    var heroCtaHtml = isTeacher
      ? '<a href="#/teacher" class="btn btn-primary hero-primary-cta" data-testid="teacher-dashboard-cta">' +
        icon('users', 'nl-icon-sm') + '<span>แดชบอร์ดครูผู้สอน</span>' + icon('arrow-right', 'nl-icon-sm') + '</a>' +
        '<a href="#/progress" class="btn btn-secondary" data-testid="teacher-progress-cta">' +
        icon('award', 'nl-icon-sm') + '<span>ความก้าวหน้านักเรียน</span></a>' +
        '<a href="#/unit/' + esc(startId) + '/' + esc(startMode) + '" class="btn btn-ghost" data-testid="continue-learning">' +
        icon('book', 'nl-icon-sm') + '<span>เปิดสื่อการสอน</span></a>'
      : '<a href="#/unit/' + esc(startId) + '/' + esc(startMode) + '" class="btn btn-primary hero-primary-cta" data-testid="continue-learning">' +
        icon('book', 'nl-icon-sm') + '<span>' + esc(startLabel) + '</span>' + icon('arrow-right', 'nl-icon-sm') + '</a>' +
        '<a href="#/glossary" class="btn btn-secondary">' +
        icon('book', 'nl-icon-sm') + '<span>คลังคำศัพท์ &amp; Flashcards</span></a>' +
        '<a href="#/progress" class="btn btn-ghost">' +
        icon('award', 'nl-icon-sm') + '<span>ความก้าวหน้าของฉัน</span></a>';

    var heroNoticeText = isTeacher
      ? 'คุณกำลังใช้งานในสิทธิ์ครูผู้สอน — จัดการรายชื่อ รหัสห้อง และติดตามความก้าวหน้านักเรียนทั้ง 17 สัปดาห์ได้ที่แดชบอร์ดครู'
      : 'บันทึกความก้าวหน้าและคะแนนใบงานผูกกับบัญชีของคุณ (ซิงก์ข้ามอุปกรณ์อัตโนมัติ)';

    container.innerHTML =
      '<div class="container" id="home-root">' +
      '  <section class="hero hero-guided" aria-labelledby="hero-heading">' +
      '    <div class="hero-grid">' +
      '      <div class="hero-copy">' +
      '        <div class="hero-badge-row">' +
      '          <span class="badge badge-primary">' + icon('compass', 'nl-icon-sm') + '<span>' + esc(meta.code) + ' • ' + esc(meta.level) + '</span></span>' +
      '          <span class="badge badge-demo">' + icon('check-circle', 'nl-icon-sm') + '<span>' + esc(heroSecondBadgeText) + '</span></span>' +
      heroThirdBadgeHtml +
      '        </div>' +
      '        <h1 id="hero-heading" class="hero-heading">ห้องเรียนเครือข่ายคอมพิวเตอร์</h1>' +
      '        <p class="hero-lead">' +
      '          เรียนจากสไลด์ อ่านเนื้อหา ทำใบงาน และทดลองแล็บตามหัวข้อประจำสัปดาห์' +
      '        </p>' +
      '        <div class="hero-cta-row">' +
      heroCtaHtml +
      '        </div>' +
      '        <div class="local-notice-banner" data-testid="home-local-notice">' +
      icon('info', 'nl-icon-sm') +
      '          <span>' + esc(heroNoticeText) + '</span>' +
      '        </div>' +
      '      </div>' +
      '      <details class="quick-steps-card"' + (global.matchMedia('(min-width: 769px)').matches ? ' open' : '') + '>' +
      '        <summary class="quick-steps-title">เส้นทางการเรียนประจำสัปดาห์</summary>' +
      '        <ol class="quick-steps-list">' +
      '          <li>' +
      '            <span class="step-dot">1</span>' +
      '            <div><strong>ทดสอบก่อนเรียน (10 ข้อ)</strong><span>วัดพื้นฐานก่อนเริ่มบทเรียนในแต่ละสัปดาห์</span></div>' +
      '          </li>' +
      '          <li>' +
      '            <span class="step-dot">2</span>' +
      '            <div><strong>เรียนสไลด์ ใบงาน และแล็บ</strong><span>ทำความเข้าใจเนื้อหาและลงมือทดลองปฏิบัติ</span></div>' +
      '          </li>' +
      '          <li>' +
      '            <span class="step-dot">3</span>' +
      '            <div><strong>ทดสอบหลังเรียน (10 ข้อ)</strong><span>เปรียบเทียบพัฒนาการก่อนเรียน–หลังเรียนรายสัปดาห์</span></div>' +
      '          </li>' +
      '        </ol>' +
      '      </details>' +
      '    </div>' +
      '  </section>' +

      '  <section class="page-section lessons-focal" aria-labelledby="demo-units-heading">' +
      '    <div class="section-header">' +
      '      <div>' +
      '        <h2 id="demo-units-heading" class="section-title">เลือกบทเรียนที่พร้อมใช้งาน (' + highlights.length + ' บทเรียน)</h2>' +
      '        <p class="section-subtitle">เลือกตามหน่วยหรือสัปดาห์ แล้วเริ่มบทเรียนที่ต้องการ</p>' +
      '      </div>' +
      '      <a href="#/roadmap" class="btn btn-ghost btn-sm">' + icon('layers', 'nl-icon-sm') + '<span>ดูครบทั้ง 17 สัปดาห์</span></a>' +
      '    </div>' +
      '    <div class="home-unit-tabs" role="group" aria-label="เลือกดูบทเรียนตามหน่วย">' + unitTabBtnsHtml + '</div>' +
      '    <div class="unit-groups-stack" id="home-unit-groups">' + renderLessonGroupsHtml() + '</div>' +
      '  </section>' +

      '  <section class="page-section" aria-label="ภาพรวมโครงสร้างหลักสูตร 6 หน่วย">' +
      '    <div class="course-strip">' +
      '      <div class="course-strip-head">' +
      '        <div>' +
      '          <strong class="course-strip-title">ภาพรวมหลักสูตรครบ 6 หน่วยการเรียนรู้ (17 สัปดาห์ • 72 ชม.)</strong>' +
      '          <span class="course-strip-note">จุดสีเขียว = มีบทเรียนพร้อมทดลองใช้งานจริงแล้ว</span>' +
      '        </div>' +
      '        <a href="#/roadmap" class="btn btn-ghost btn-sm">' + icon('layers', 'nl-icon-sm') + '<span>ดูแผนครบ 17 สัปดาห์</span></a>' +
      '      </div>' +
      '      <div class="unit-mini-row">' + unitOverviewHtml + '</div>' +
      '    </div>' +
      '  </section>' +

      '  <section class="page-section" aria-label="แผนพัฒนาในอนาคต">' +
      '    <div class="card future-notice-bar" data-testid="home-roadmap-notice">' +
      '      <div class="future-notice-top">' +
      '        <div class="future-notice-copy">' +
      '          <span class="badge badge-demo">' + icon('check-circle', 'nl-icon-sm') + '<span>Pre-test &amp; Post-test รายสัปดาห์ • 17 สัปดาห์ × 10 ข้อ</span></span>' +
      '          <div>' +
      '            <h2 class="future-bar-title">ทดสอบก่อนเรียน–หลังเรียนครบทุกสัปดาห์ในบทเรียน</h2>' +
      '            <p class="future-bar-desc">เปิดทำแบบทดสอบก่อนเรียนและหลังเรียนได้โดยตรงในแต่ละบทเรียน (แท็บ 1 และแท็บ 6) ส่วนข้อสอบปลายภาค W18 และสถิติวิเคราะห์ข้อสอบจะเปิดเพิ่มเติมในเฟสถัดไป</p>' +
      '          </div>' +
      '        </div>' +
      (isTeacher
        ? '<a href="#/teacher" class="btn btn-secondary btn-sm">' + icon('users', 'nl-icon-sm') + '<span>เปิด/ปิดสิทธิ์สอบรายสัปดาห์ (แดชบอร์ดครู)</span></a>'
        : '<a href="#/progress" class="btn btn-secondary btn-sm">' + icon('award', 'nl-icon-sm') + '<span>ดูพัฒนาการทั้ง 17 สัปดาห์</span></a>') +
      '      </div>' +
      '      <div class="future-chips-row">' + futureChipsHtml + '</div>' +
      '    </div>' +
      '  </section>' +
      '</div>';

    var rootEl = container.querySelector('#home-root') || container;
    var groupsEl = container.querySelector('#home-unit-groups');
    var listenerOpts = signal ? { signal: signal } : false;
    rootEl.addEventListener('click', function (evt) {
      var tab = evt.target && evt.target.closest ? evt.target.closest('[data-home-unit]') : null;
      if (!tab) return;
      homeUnitFilter = tab.getAttribute('data-home-unit') || 'all';
      var tabs = rootEl.querySelectorAll('[data-home-unit]');
      for (var i = 0; i < tabs.length; i++) {
        tabs[i].classList.toggle('is-active', tabs[i].getAttribute('data-home-unit') === homeUnitFilter);
      }
      if (groupsEl) {
        groupsEl.innerHTML = renderLessonGroupsHtml();
      }
    }, listenerOpts);
  }

  /* ========================================================================
     View 2: #/roadmap — Filterable 17-Week Curriculum Roadmap
     ======================================================================== */
  function renderRoadmapView(container, ctx) {
    var meta = NetLab.COURSE_META;
    var units = NetLab.UNITS || [];
    var weeks = NetLab.WEEKS || [];
    var signal = ctx && ctx.signal;
    var isTeacher = isTeacherSession();

    document.title = 'แผนการสอน 17 สัปดาห์ | ' + meta.code + ' ' + meta.titleTh;

    function getUnitName(unitId) {
      for (var i = 0; i < units.length; i++) {
        if (units[i].id === unitId) return units[i].code + ': ' + units[i].title;
      }
      return 'หน่วยที่ ' + unitId;
    }

    function filterWeeks() {
      var q = roadmapState.query.trim().toLowerCase();
      return weeks.filter(function (w) {
        if (roadmapState.unit !== 'all' && String(w.unitId) !== roadmapState.unit) return false;
        if (roadmapState.status !== 'all' && w.status !== roadmapState.status) return false;
        if (q) {
          var hay = (
            'สัปดาห์ที่ ' + w.week + ' ' + w.title + ' ' + w.objectives + ' ' + w.assets + ' ' + w.plannedActivity
          ).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });
    }

    function renderRows() {
      var listEl = container.querySelector('[data-testid="roadmap-list"]');
      var countEl = container.querySelector('#roadmap-count');
      if (!listEl) return;

      var matched = filterWeeks();
      if (countEl) {
        countEl.textContent = 'แสดง ' + matched.length + ' จาก ' + weeks.length + ' สัปดาห์ (+ สัปดาห์ที่ 18 สอบปลายภาค)';
      }

      if (matched.length === 0) {
        listEl.innerHTML =
          '<div class="card" style="text-align: center;">' +
          '  <p style="color: var(--ink-muted);">ไม่พบสัปดาห์ที่ตรงกับเงื่อนไขการค้นหา: <strong>' + esc(roadmapState.query) + '</strong></p>' +
          '  <button type="button" class="btn btn-secondary btn-sm" id="roadmap-clear-btn" style="margin-top: 12px;">ล้างตัวกรองทั้งหมด</button>' +
          '</div>';
        return;
      }

      listEl.innerHTML = matched
        .map(function (w) {
          var isDemo = w.status === 'demo' && w.demoUnitId;
          var isComplete = !isTeacher && isDemo && NetLab.progress && typeof NetLab.progress.isLessonComplete === 'function'
            ? NetLab.progress.isLessonComplete(w.demoUnitId)
            : false;
          var progressBadge = isComplete
            ? '<span class="badge badge-demo progress-badge is-complete" data-testid="roadmap-progress-' + esc(w.demoUnitId) + '">' + icon('check-circle', 'nl-icon-sm') + '<span>✓ เรียนแล้ว</span></span>'
            : '';
          var statusBadge = isDemo
            ? '<span class="badge badge-demo">' + icon('check-circle', 'nl-icon-sm') + '<span>เปิดให้ทดลองแล้ว (' + esc(w.releaseTarget) + ')</span></span>'
            : '<span class="badge badge-planned">' + icon('clock', 'nl-icon-sm') + '<span>อยู่ในแผนพัฒนา (' + esc(w.releaseTarget) + ')</span></span>';

          var actionHtml = isDemo
            ? '<a href="#/unit/' + esc(w.demoUnitId) + '/lab" class="btn btn-primary btn-sm">' +
              icon('flask', 'nl-icon-sm') + '<span>เปิดห้องทดลอง</span></a>' +
              '<a href="#/unit/' + esc(w.demoUnitId) + '/slides" class="btn btn-ghost btn-sm">' +
              icon('slides', 'nl-icon-sm') + '<span>สไลด์และใบงาน</span></a>'
            : '<span class="badge">เตรียมพัฒนาใน ' + esc(w.releaseTarget) + '</span>' +
              '<a href="#/unit/w' + (w.week < 10 ? '0' + w.week : w.week) + '/lab" class="btn btn-ghost btn-sm">ดูรายละเอียดแผน</a>';

          return (
            '<article class="roadmap-card ' + (isDemo ? 'is-demo unit-accent-' + esc(w.demoUnitId) : 'is-planned') + '">' +
            '  <div class="roadmap-week-badge">' +
            '    <span class="roadmap-week-num">' + esc(w.week) + '</span>' +
            '    <span class="roadmap-week-lbl">สัปดาห์</span>' +
            '  </div>' +
            '  <div class="roadmap-body">' +
            '    <div class="roadmap-meta">' +
            '      <span class="badge badge-unit">' + esc(getUnitName(w.unitId)) + '</span>' +
            statusBadge +
            progressBadge +
            '    </div>' +
            '    <h3 class="roadmap-title">' + esc(w.title) + '</h3>' +
            '    <p class="roadmap-detail"><strong>กิจกรรมโต้ตอบ:</strong> ' + esc(w.plannedActivity) + '</p>' +
            '    <p class="roadmap-detail roadmap-detail-sub">' + esc(w.assets) + '</p>' +
            '  </div>' +
            '  <div class="roadmap-actions">' + actionHtml + '</div>' +
            '</article>'
          );
        })
        .join('');
    }

    var unitChips = ['<button type="button" class="filter-chip' + (roadmapState.unit === 'all' ? ' is-active' : '') + '" data-unit-filter="all">ทุกหน่วย (1-6)</button>']
      .concat(
        units.map(function (u) {
          var active = roadmapState.unit === String(u.id) ? ' is-active' : '';
          return '<button type="button" class="filter-chip' + active + '" data-unit-filter="' + esc(u.id) + '">' + esc(u.code) + '</button>';
        })
      )
      .join('');

    container.innerHTML =
      '<div class="container" id="roadmap-root">' +
      '  <section class="page-header-card">' +
      '    <span class="badge badge-primary">ประมวลรายวิชา 21900-1005 (72 ชั่วโมง: ทฤษฎี 18 ชม. + ปฏิบัติ 54 ชม.)</span>' +
      '    <h1 class="page-title" style="margin-top: 10px;">แผนการพัฒนาสื่อการสอนครบทั้ง 17 สัปดาห์ (6 หน่วยการเรียนรู้)</h1>' +
      '    <p class="section-subtitle">แสดงความเชื่อมโยงระหว่างแผนทฤษฎี สไลด์สอน ใบเนื้อหา ใบงาน และกิจกรรมโต้ตอบ — ปัจจุบันเปิดใช้งานครบทั้ง 17 สัปดาห์ (หน่วยที่ 1–6) แล้ว</p>' +
      '  </section>' +

      '  <section class="filter-panel" aria-label="ตัวกรองแผนการสอน">' +
      '    <div class="filter-row">' +
      '      <div class="filter-chips" role="group" aria-label="กรองตามหน่วยการเรียนรู้">' + unitChips + '</div>' +
      '      <div class="search-box">' +
      '        <span class="search-box-icon">' + icon('search', 'nl-icon-sm') + '</span>' +
      '        <input type="search" class="form-input" id="roadmap-search-input" placeholder="ค้นหาหัวข้อ สัปดาห์ หรือคำสำคัญ..." value="' + esc(roadmapState.query) + '" aria-label="ค้นหาในแผนการสอน" />' +
      '      </div>' +
      '    </div>' +
      '    <div class="filter-row">' +
      '      <div class="filter-chips" role="group" aria-label="กรองตามสถานะการพัฒนา">' +
      '        <button type="button" class="filter-chip' + (roadmapState.status === 'all' ? ' is-active' : '') + '" data-status-filter="all">ทั้งหมด (17 สัปดาห์)</button>' +
      '        <button type="button" class="filter-chip' + (roadmapState.status === 'demo' ? ' is-active' : '') + '" data-status-filter="demo">เปิดให้ทดลองใช้งานจริง (ครบ 17 สัปดาห์)</button>' +
      '        <button type="button" class="filter-chip' + (roadmapState.status === 'planned' ? ' is-active' : '') + '" data-status-filter="planned">รอพัฒนาเพิ่มเติม</button>' +
      '      </div>' +
      '      <span id="roadmap-count" style="font-size: var(--text-xs); color: var(--ink-muted); font-weight: 600;"></span>' +
      '    </div>' +
      '  </section>' +

      '  <section class="roadmap-list" data-testid="roadmap-list" aria-label="รายการแผนการสอนรายสัปดาห์"></section>' +

      '  <section class="page-section">' +
      '    <div class="card-muted" style="display: flex; flex-wrap: wrap; justify-content: space-between; gap: 16px; align-items: center;">' +
      '      <div>' +
      '        <strong>สัปดาห์ที่ 18: การสอบปลายภาคและการประเมินสมรรถนะรายวิชา</strong>' +
      '        <p style="font-size: var(--text-sm); color: var(--ink-muted); margin-top: 4px;">ทฤษฎี 1 ชั่วโมง + ปฏิบัติ 3 ชั่วโมง ประเมินผลรวมหน่วยที่ 1 ถึง 6 (แบบทดสอบ Pre-test / Post-test 30 ข้อ เปิดใช้งานแล้วที่หน้าแบบทดสอบ ส่วนข้อสอบปลายภาค W18 จะเปิดในขั้นถัดไป)</p>' +
      '      </div>' +
      '      <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      (isTeacher
        ? '        <a href="#/teacher" class="btn btn-primary btn-sm">จัดการ Pre/Post รายสัปดาห์</a>' +
          '        <a href="#/progress" class="btn btn-secondary btn-sm">ดูความก้าวหน้านักเรียน</a>'
        : '        <a href="#/assessment" class="btn btn-primary btn-sm">ไปหน้าแบบทดสอบ Pre/Post</a>' +
          '        <a href="#/progress" class="btn btn-secondary btn-sm">ดูความก้าวหน้าการเรียนของฉัน</a>') +
      '      </div>' +
      '    </div>' +
      '  </section>' +
      '</div>';

    var rootEl = container.querySelector('#roadmap-root') || container;
    renderRows();

    function syncFilterChips() {
      var allUnitBtns = rootEl.querySelectorAll('[data-unit-filter]');
      for (var i = 0; i < allUnitBtns.length; i++) {
        allUnitBtns[i].classList.toggle('is-active', allUnitBtns[i].getAttribute('data-unit-filter') === roadmapState.unit);
      }
      var allStatusBtns = rootEl.querySelectorAll('[data-status-filter]');
      for (var j = 0; j < allStatusBtns.length; j++) {
        allStatusBtns[j].classList.toggle('is-active', allStatusBtns[j].getAttribute('data-status-filter') === roadmapState.status);
      }
    }

    var listenerOpts = signal ? { signal: signal } : false;

    rootEl.addEventListener('click', function (evt) {
      var unitBtn = evt.target.closest('[data-unit-filter]');
      if (unitBtn) {
        roadmapState.unit = unitBtn.getAttribute('data-unit-filter') || 'all';
        syncFilterChips();
        renderRows();
        return;
      }

      var statusBtn = evt.target.closest('[data-status-filter]');
      if (statusBtn) {
        roadmapState.status = statusBtn.getAttribute('data-status-filter') || 'all';
        syncFilterChips();
        renderRows();
        return;
      }

      if (evt.target.closest('#roadmap-clear-btn')) {
        roadmapState.unit = 'all';
        roadmapState.status = 'all';
        roadmapState.query = '';
        var clearSearchInput = rootEl.querySelector('#roadmap-search-input');
        if (clearSearchInput) clearSearchInput.value = '';
        syncFilterChips();
        renderRows();
      }
    }, listenerOpts);

    var searchInput = rootEl.querySelector('#roadmap-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        roadmapState.query = searchInput.value;
        renderRows();
      }, listenerOpts);
    }
  }

  /* ========================================================================
     View 3: Planned Unit / Invalid Route Fallback
     ======================================================================== */
  function renderPlannedFallback(container, unitId) {
    var weeks = NetLab.WEEKS || [];
    var matchedWeek = null;
    var numericWeek = /^w(\d{1,2})$/i.exec(unitId || '');
    if (numericWeek) {
      var num = parseInt(numericWeek[1], 10);
      for (var i = 0; i < weeks.length; i++) {
        if (weeks[i].week === num) {
          matchedWeek = weeks[i];
          break;
        }
      }
    }

    document.title = (matchedWeek ? 'สัปดาห์ที่ ' + matchedWeek.week : 'ไม่พบหน้านี้') + ' | ' + NetLab.COURSE_META.code;

    var titleText = matchedWeek
      ? 'หน่วยการเรียนนี้ยังอยู่ในแผนพัฒนา (สัปดาห์ที่ ' + matchedWeek.week + ')'
      : 'ไม่พบหน่วยการเรียนหรือหน้าที่ร้องขอ';
    var descText = matchedWeek
      ? 'หัวข้อ "' + matchedWeek.title + '" อยู่ในแผนขยายผล (' + matchedWeek.releaseTarget + ') — กิจกรรมตามแผน: ' + matchedWeek.plannedActivity
      : 'เส้นทางที่เปิดไม่ตรงกับบทเรียนในหลักสูตร 17 สัปดาห์ (หรือเป็นส่วนสอบปลายภาคสัปดาห์ที่ 18 ที่ยังเว้นไว้สำหรับเฟส 2) คุณสามารถเลือกดูแผนครบ 17 สัปดาห์ หรือเข้าเรียนบทที่ 1 ได้ด้านล่าง';

    container.innerHTML =
      '<div class="container">' +
      '  <section class="fallback-card" data-testid="planned-unit-fallback">' +
      '    <span class="badge badge-planned">' + icon('clock', 'nl-icon-sm') + '<span>สถานะ: ยังไม่เปิดใช้งานในเฟสนี้</span></span>' +
      '    <h1 class="section-title">' + esc(titleText) + '</h1>' +
      '    <p style="color: var(--ink-muted); max-width: 56ch;">' + esc(descText) + '</p>' +
      '    <div style="display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin-top: 8px;">' +
      '      <a href="#/roadmap" class="btn btn-primary">' + icon('layers', 'nl-icon-sm') + '<span>กลับไปหน้าแผน 17 สัปดาห์</span></a>' +
      '      <a href="#/unit/w01/lab" class="btn btn-secondary">' + icon('flask', 'nl-icon-sm') + '<span>เริ่มเรียนสัปดาห์ที่ 1</span></a>' +
      '      <a href="#/home" class="btn btn-ghost">' + icon('arrow-left', 'nl-icon-sm') + '<span>กลับหน้าหลัก</span></a>' +
      '    </div>' +
      '  </section>' +
      '</div>';
  }

  /* ========================================================================
     Router
     ======================================================================== */
  function parseHash() {
    var raw = global.location.hash || '#/home';
    var clean = raw.replace(/^#\/?/, '').split('?')[0];
    var parts = clean.split('/').filter(Boolean);
    if (parts.length === 0) return { route: 'home' };
    return { route: parts[0], parts: parts };
  }

  function updateAuthChrome() {
    var auth = NetLab.auth || {};
    var isLoggedIn = Boolean(auth.user);
    var isTeacher = isTeacherSession();
    var profile = auth.profile || {};
    var userLabel = profile.full_name || profile.student_code || (isTeacher ? 'ครูผู้สอน' : 'นักเรียน');

    document.body.classList.toggle('app-auth-locked', !isLoggedIn);

    var userBadges = document.querySelectorAll('[data-auth-user]');
    for (var i = 0; i < userBadges.length; i++) {
      userBadges[i].hidden = !isLoggedIn;
      userBadges[i].textContent = isLoggedIn ? userLabel : '';
    }

    var signOutBtns = document.querySelectorAll('[data-auth-signout]');
    for (var j = 0; j < signOutBtns.length; j++) {
      signOutBtns[j].hidden = !isLoggedIn;
    }

    var teacherEls = document.querySelectorAll('[data-teacher-only]');
    for (var k = 0; k < teacherEls.length; k++) {
      teacherEls[k].hidden = !isTeacher;
    }

    var unitLinks = document.querySelectorAll('[data-nav-route="unit"]');
    for (var u = 0; u < unitLinks.length; u++) {
      var isDrawerUnit = unitLinks[u].hasAttribute('data-drawer-link');
      unitLinks[u].textContent = isTeacher
        ? (isDrawerUnit ? 'สื่อการสอน (เริ่มที่ ส.1)' : 'สื่อการสอน')
        : (isDrawerUnit ? 'เข้าห้องเรียน (เริ่มที่ ส.1)' : 'เข้าห้องเรียน');
    }

    var progressLinks = document.querySelectorAll('[data-nav-route="progress"]');
    for (var p = 0; p < progressLinks.length; p++) {
      var isDrawerProg = progressLinks[p].hasAttribute('data-drawer-link');
      progressLinks[p].textContent = isTeacher
        ? 'ความก้าวหน้านักเรียน'
        : (isDrawerProg ? 'ความก้าวหน้าการเรียน' : 'ความก้าวหน้า');
    }

    var footerProgLinks = document.querySelectorAll('[data-footer-progress]');
    for (var f = 0; f < footerProgLinks.length; f++) {
      footerProgLinks[f].textContent = isTeacher ? 'ความก้าวหน้านักเรียน' : 'ความก้าวหน้า';
    }
  }

  function guardRoute(route) {
    var auth = NetLab.auth || {};
    var isLoggedIn = Boolean(auth.user);

    if (!isLoggedIn && route !== 'login') {
      global.history.replaceState(null, '', '#/login');
      return 'login';
    }
    if (isLoggedIn && route === 'login' && !auth.pendingWelcome) {
      global.history.replaceState(null, '', '#/home');
      return 'home';
    }
    var isTeacher = typeof auth.isTeacher === 'function' ? Boolean(auth.isTeacher()) : (isLoggedIn && auth.role === 'teacher');
    if (route === 'teacher' && !isTeacher) {
      global.history.replaceState(null, '', '#/home');
      return 'home';
    }
    return route;
  }

  function handleRoute() {
    var main = document.getElementById('app-main');
    if (!main) return;

    cleanupActiveView();
    closeDrawer();
    closeGlobalSearch(false);
    closeFutureModal();

    var parsed = parseHash();
    var route = guardRoute(parsed.route);

    updateAuthChrome();

    if (route === 'login') {
      updateActiveNav('');
      if (typeof NetLab.renderLoginView === 'function') {
        activeController = new AbortController();
        NetLab.renderLoginView(main, { signal: activeController.signal });
      }
      global.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    if (route === 'teacher') {
      updateActiveNav('teacher');
      if (typeof NetLab.renderTeacherView === 'function') {
        activeController = new AbortController();
        NetLab.renderTeacherView(main, { signal: activeController.signal });
      } else {
        renderPlannedFallback(main, '');
      }
      global.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    if (route === 'home') {
      updateActiveNav('home');
      activeController = new AbortController();
      renderHomeView(main, { signal: activeController.signal });
    } else if (route === 'roadmap') {
      updateActiveNav('roadmap');
      activeController = new AbortController();
      renderRoadmapView(main, { signal: activeController.signal });
    } else if (route === 'glossary') {
      updateActiveNav('glossary');
      var termId = parsed.parts && parsed.parts[1] ? parsed.parts[1] : '';
      if (typeof NetLab.renderGlossaryView === 'function') {
        activeController = new AbortController();
        var glosUnmount = NetLab.renderGlossaryView(main, termId, {
          signal: activeController.signal
        });
        if (typeof glosUnmount === 'function') {
          activeUnmount = glosUnmount;
        }
      } else {
        renderPlannedFallback(main, '');
      }
    } else if (route === 'progress' || route === 'teacher-guide') {
      if (route === 'teacher-guide') {
        global.history.replaceState(null, '', '#/progress');
      }
      updateActiveNav('progress');
      var progressStudentCode = '';
      if (parsed.parts && parsed.parts[1]) {
        try {
          progressStudentCode = decodeURIComponent(parsed.parts[1]);
        } catch (e) {
          progressStudentCode = parsed.parts[1];
        }
      }
      if (typeof NetLab.renderProgressView === 'function') {
        activeController = new AbortController();
        var prUnmount = NetLab.renderProgressView(main, {
          signal: activeController.signal,
          studentCode: progressStudentCode
        });
        if (typeof prUnmount === 'function') {
          activeUnmount = prUnmount;
        }
      } else {
        renderPlannedFallback(main, '');
      }
    } else if (route === 'assessment') {
      global.history.replaceState(null, '', '#/progress');
      updateActiveNav('progress');
      if (typeof NetLab.renderProgressView === 'function') {
        activeController = new AbortController();
        var prRedirectUnmount = NetLab.renderProgressView(main, {
          signal: activeController.signal,
          studentCode: ''
        });
        if (typeof prRedirectUnmount === 'function') {
          activeUnmount = prRedirectUnmount;
        }
      } else {
        renderPlannedFallback(main, '');
      }
    } else if (route === 'demo-guide') {
      global.history.replaceState(null, '', '#/home');
      updateActiveNav('home');
      activeController = new AbortController();
      renderHomeView(main, { signal: activeController.signal });
    } else if (route === 'unit') {
      updateActiveNav('unit');
      var unitId = parsed.parts[1] || '';
      var mode = parsed.parts[2] || 'lab';
      var validModes = { pretest: true, slides: true, study: true, lab: true, practice: true, posttest: true };
      var hasDemoUnit = NetLab.DEMO_UNITS && Object.prototype.hasOwnProperty.call(NetLab.DEMO_UNITS, unitId);

      if (!hasDemoUnit || !validModes[mode]) {
        renderPlannedFallback(main, unitId);
      } else if (typeof NetLab.renderUnitWorkspace === 'function') {
        activeController = new AbortController();
        var result = NetLab.renderUnitWorkspace(main, unitId, mode, {
          signal: activeController.signal
        });
        if (typeof result === 'function') {
          activeUnmount = result;
        } else if (result && typeof result.unmount === 'function') {
          activeUnmount = result.unmount;
        }
      } else {
        renderPlannedFallback(main, unitId);
      }
    } else {
      updateActiveNav('');
      renderPlannedFallback(main, '');
    }

    global.scrollTo({ top: 0, behavior: 'auto' });
  }

  var syncNoticeTimer = null;

  function renderMergePromptIfNeeded() {
    var existing = document.getElementById('nl-progress-merge-banner');
    if (isTeacherSession()) {
      if (existing) existing.remove();
      return;
    }
    var shouldShow = Boolean(
      NetLab.auth &&
      NetLab.auth.user &&
      NetLab.progress &&
      typeof NetLab.progress.hasPendingMerge === 'function' &&
      NetLab.progress.hasPendingMerge()
    );

    if (!shouldShow) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;

    var main = document.getElementById('app-main');
    if (!main || !main.parentNode) return;

    var banner = document.createElement('div');
    banner.id = 'nl-progress-merge-banner';
    banner.className = 'progress-merge-banner';
    banner.setAttribute('data-testid', 'progress-merge-prompt');
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'พบความก้าวหน้าการเรียนเดิมในเครื่องนี้');
    banner.innerHTML =
      '<div class="container progress-merge-inner">' +
      '  <div class="progress-merge-copy">' +
      '    <strong>พบความก้าวหน้าการเรียนเดิมในเครื่องนี้</strong>' +
      '    <span>ต้องการนำความก้าวหน้าในเครื่องนี้มารวมเข้ากับบัญชีของคุณหรือไม่? (หากเป็นเครื่องที่ใช้ร่วมกันกับเพื่อน กรุณาเลือก &ldquo;ไม่นำเข้า&rdquo;)</span>' +
      '  </div>' +
      '  <div class="progress-merge-actions">' +
      '    <button type="button" class="btn btn-primary btn-sm" id="nl-merge-confirm" data-testid="merge-confirm-btn">นำความก้าวหน้าเข้าบัญชี</button>' +
      '    <button type="button" class="btn btn-secondary btn-sm" id="nl-merge-discard" data-testid="merge-discard-btn">ไม่นำเข้า (ใช้ข้อมูลของบัญชี)</button>' +
      '  </div>' +
      '</div>';

    main.parentNode.insertBefore(banner, main);

    var confirmBtn = banner.querySelector('#nl-merge-confirm');
    var discardBtn = banner.querySelector('#nl-merge-discard');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', async function () {
        confirmBtn.disabled = true;
        if (discardBtn) discardBtn.disabled = true;
        await NetLab.progress.resolvePendingMerge(true);
        banner.remove();
      });
    }
    if (discardBtn) {
      discardBtn.addEventListener('click', async function () {
        discardBtn.disabled = true;
        if (confirmBtn) confirmBtn.disabled = true;
        await NetLab.progress.resolvePendingMerge(false);
        banner.remove();
      });
    }
  }

  function showSyncNotice(status, message) {
    if (!document.body) return;
    var el = document.getElementById('nl-sync-status-notice');
    if (!message || status === 'idle' || status === 'synced' || status === 'syncing') {
      if (el) el.hidden = true;
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'nl-sync-status-notice';
      el.className = 'sync-status-notice';
      el.setAttribute('data-testid', 'sync-status-notice');
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.toggle('is-error', status === 'error' || status === 'offline');
    el.hidden = false;
    if (syncNoticeTimer) global.clearTimeout(syncNoticeTimer);
    syncNoticeTimer = global.setTimeout(function () {
      if (el) el.hidden = true;
      syncNoticeTimer = null;
    }, 6000);
  }

  async function boot() {
    NetLab.initTheme();
    setupChromeIcons();
    setupGlobalListeners();
    initGlobalSearch();

    global.addEventListener('netlab:progress-merge-needed', renderMergePromptIfNeeded);
    global.addEventListener('netlab:progress-synced', function () {
      renderMergePromptIfNeeded();
      var parsed = parseHash();
      var isTeacherUser = Boolean(
        NetLab.auth &&
        typeof NetLab.auth.isTeacher === 'function' &&
        NetLab.auth.isTeacher()
      );
      if (parsed.route === 'progress' && isTeacherUser) {
        return;
      }
      if (parsed.route === 'home' || parsed.route === 'roadmap' || parsed.route === 'progress' || parsed.route === 'glossary') {
        handleRoute();
      }
    });
    global.addEventListener('netlab:sync-status', function (evt) {
      var detail = evt && evt.detail ? evt.detail : {};
      showSyncNotice(detail.status, detail.message);
    });

    if (NetLab.auth && typeof NetLab.auth.init === 'function') {
      await NetLab.auth.init();
      if (typeof NetLab.auth.onAuthChange === 'function') {
        NetLab.auth.onAuthChange(function () {
          var isLoggedInNow = Boolean(NetLab.auth && NetLab.auth.user);
          if (!isLoggedInNow) {
            homeUnitFilter = 'all';
            roadmapState.unit = 'all';
            roadmapState.status = 'all';
            roadmapState.query = '';
            if (typeof NetLab.clearAssessmentDrafts === 'function') {
              NetLab.clearAssessmentDrafts();
            }
            showSyncNotice('idle', '');
            var secToast = document.getElementById('nl-security-toast');
            if (secToast) {
              secToast.classList.remove('is-visible');
              secToast.hidden = true;
            }
            var parsedNow = parseHash();
            if (parsedNow.route !== 'login' || document.querySelector('[data-testid="signup-welcome"]')) {
              global.history.replaceState(null, '', '#/login');
              handleRoute();
              renderMergePromptIfNeeded();
              return;
            }
          }
          updateAuthChrome();
          renderMergePromptIfNeeded();
        });
      }
    }

    updateAuthChrome();

    if (!NetLab.auth || !NetLab.auth.user) {
      global.history.replaceState(null, '', '#/login');
    } else if (!global.location.hash || global.location.hash === '#' || global.location.hash === '#/') {
      global.history.replaceState(null, '', '#/home');
    }

    global.addEventListener('hashchange', handleRoute);
    handleRoute();
    renderMergePromptIfNeeded();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
