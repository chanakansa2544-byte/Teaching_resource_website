/* ==========================================================================
   NetLab 21900-1005 — Classroom Anti-Tamper & DevTools Protection (v2.2.0)
   - Blocks DevTools/Source shortcuts (F12, Ctrl+Shift+I/J/C, Ctrl+U, Ctrl+S)
   - Blocks right-click Inspect menu on non-input content
   - Detects docked DevTools open and displays classroom integrity notice
   - Guards worksheet score DOM against manual Inspect Element tampering
   - Provides Teacher Bypass toggle (Ctrl+Alt+Shift+D) for instructor use
   Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};
  var teacherBypass = false;
  var toastTimer = null;
  var activeScoreObserver = null;
  var devToolsCheckTimer = null;
  var devToolsOverlayOpen = false;
  var tamperEventsCount = 0;

  function isEditableTarget(el) {
    if (!el) return false;
    var tag = (el.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
  }

  function ensureGuardUi() {
    if (!document.body) return;

    if (!document.getElementById('nl-security-toast')) {
      var toast = document.createElement('div');
      toast.id = 'nl-security-toast';
      toast.className = 'security-toast';
      toast.setAttribute('data-testid', 'security-toast');
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      toast.hidden = true;
      document.body.appendChild(toast);
    }

    if (!document.getElementById('nl-devtools-overlay')) {
      var overlay = document.createElement('div');
      overlay.id = 'nl-devtools-overlay';
      overlay.className = 'security-overlay';
      overlay.setAttribute('data-testid', 'devtools-overlay');
      overlay.setAttribute('role', 'alertdialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-labelledby', 'nl-devtools-title');
      overlay.hidden = true;
      overlay.innerHTML =
        '<div class="security-overlay-card">' +
        '  <span class="badge badge-danger">ระบบป้องกันการแก้ไขหน้าเว็บในห้องเรียน</span>' +
        '  <h2 id="nl-devtools-title">ตรวจพบการเปิดเครื่องมือนักพัฒนา (DevTools)</h2>' +
        '  <p>สื่อการสอนรายวิชา <strong>21900-1005 เครือข่ายคอมพิวเตอร์</strong> เปิดใช้งานโหมดป้องกันการตรวจสอบโค้ดและแก้ไขคะแนนในห้องเรียน กรุณาปิดหน้าต่าง DevTools (F12) เพื่อใช้งานบทเรียนตามปกติ</p>' +
        '  <div class="security-overlay-actions">' +
        '    <button type="button" class="btn btn-primary" id="nl-devtools-dismiss">ปิดหน้าต่างแจ้งเตือน</button>' +
        '  </div>' +
        '</div>';
      document.body.appendChild(overlay);

      var dismissBtn = overlay.querySelector('#nl-devtools-dismiss');
      if (dismissBtn) {
        dismissBtn.addEventListener('click', function () {
          overlay.hidden = true;
          devToolsOverlayOpen = false;
        });
      }
    }
  }

  function showSecurityToast(message, isTamper) {
    ensureGuardUi();
    var toast = document.getElementById('nl-security-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.toggle('is-tamper', Boolean(isTamper));
    toast.hidden = false;
    toast.classList.add('is-visible');

    if (toastTimer) {
      global.clearTimeout(toastTimer);
    }
    toastTimer = global.setTimeout(function () {
      toast.classList.remove('is-visible');
      toast.hidden = true;
      toastTimer = null;
    }, 3200);
  }

  function printConsoleDeterrent() {
    try {
      if (global.console && typeof global.console.log === 'function') {
        global.console.log(
          '%cหยุดก่อน! โหมดป้องกันสื่อการสอนในห้องเรียน (21900-1005)',
          'color:#E11D48;font-size:18px;font-weight:700;'
        );
        global.console.log(
          '%cเว็บไซต์นี้เป็นสื่อการสอนรายวิชา 21900-1005 เครือข่ายคอมพิวเตอร์ โดย อ.ชนกันต์ แสงขัติย์ — กรุณาไม่แก้ไขโค้ดหรือคะแนนผ่าน DevTools',
          'color:#0F766E;font-size:13px;font-weight:600;'
        );
      }
    } catch (e) {
      /* ignore console errors */
    }
  }

  function isTeacherRole() {
    if (NetLab.auth && typeof NetLab.auth.isTeacher === 'function') {
      return Boolean(NetLab.auth.isTeacher());
    }
    return Boolean(NetLab.auth && NetLab.auth.user && NetLab.auth.role === 'teacher');
  }

  function setTeacherBypass(enabled, showToastNotice) {
    var next = Boolean(enabled);
    if (next && !isTeacherRole()) {
      teacherBypass = false;
      if (showToastNotice) {
        showSecurityToast('คีย์ลัดผู้สอนใช้งานได้เฉพาะบัญชีครูผู้สอนเท่านั้น', false);
      }
      return false;
    }
    if (next === teacherBypass) return teacherBypass;
    teacherBypass = next;
    var overlay = document.getElementById('nl-devtools-overlay');
    if (teacherBypass && overlay) {
      overlay.hidden = true;
      devToolsOverlayOpen = false;
    }
    try {
      global.dispatchEvent(new global.CustomEvent('netlab:teacher-toggle', {
        detail: { unlocked: teacherBypass }
      }));
    } catch (e) {
      /* ignore CustomEvent errors */
    }
    if (showToastNotice) {
      showSecurityToast(
        teacherBypass
          ? 'ปลดล็อกโหมดผู้สอนชั่วคราวแล้ว (กด Ctrl+Alt+Shift+D อีกครั้งเพื่อเปิดป้องกัน)'
          : 'เปิดใช้งานระบบป้องกัน F12 ในห้องเรียนอีกครั้งแล้ว',
        false
      );
    }
    return teacherBypass;
  }

  function handleKeydown(evt) {
    var key = (evt.key || '').toLowerCase();
    var code = evt.keyCode || evt.which || 0;
    var ctrlOrMeta = Boolean(evt.ctrlKey || evt.metaKey);

    // Secret Teacher Bypass toggle: Ctrl + Alt + Shift + D (IME-safe via evt.code)
    var isDKey = (key === 'd') || (evt.code === 'KeyD');
    if (evt.ctrlKey && evt.altKey && evt.shiftKey && isDKey) {
      evt.preventDefault();
      evt.stopPropagation();
      setTeacherBypass(!teacherBypass, true);
      return;
    }

    if (teacherBypass && !isTeacherRole()) {
      teacherBypass = false;
    }
    if (teacherBypass) return;

    var evtCode = evt.code || '';
    var isF12 = key === 'f12' || evtCode === 'F12' || code === 123;
    var isDevToolsKey =
      key === 'i' || key === 'j' || key === 'c' || key === 'k' ||
      evtCode === 'KeyI' || evtCode === 'KeyJ' || evtCode === 'KeyC' || evtCode === 'KeyK';
    var isDevToolsMacKey =
      key === 'i' || key === 'j' || key === 'c' ||
      evtCode === 'KeyI' || evtCode === 'KeyJ' || evtCode === 'KeyC';
    var isDevToolsCombo =
      (ctrlOrMeta && evt.shiftKey && isDevToolsKey) ||
      (evt.metaKey && evt.altKey && isDevToolsMacKey);
    var isViewSourceOrSave =
      ctrlOrMeta && !evt.shiftKey && !evt.altKey &&
      (key === 'u' || key === 's' || evtCode === 'KeyU' || evtCode === 'KeyS');

    if (isF12 || isDevToolsCombo || isViewSourceOrSave) {
      evt.preventDefault();
      evt.stopPropagation();
      tamperEventsCount += 1;
      showSecurityToast(
        'โหมดป้องกันในห้องเรียน: ปิดใช้งานปุ่มลัดนักพัฒนา (F12 / Inspect / View Source)',
        false
      );
    }
  }

  function handleContextMenu(evt) {
    if (teacherBypass && isTeacherRole()) return;
    if (isEditableTarget(evt.target)) return;
    evt.preventDefault();
    tamperEventsCount += 1;
    showSecurityToast('ปิดใช้งานเมนูคลิกขวา (Inspect) ในโหมดห้องเรียน', false);
  }

  function handleDragStart(evt) {
    if (teacherBypass && isTeacherRole()) return;
    if (isEditableTarget(evt.target)) return;
    if (evt.target && evt.target.tagName === 'IMG') {
      evt.preventDefault();
    }
  }

  function checkDockedDevTools() {
    if ((teacherBypass && isTeacherRole()) || devToolsOverlayOpen) return;
    // Skip automated headless browsers or environments without outer chrome metrics
    if (global.navigator && global.navigator.webdriver) return;
    if (!global.outerWidth || !global.outerHeight) return;

    var widthDiff = Math.abs(global.outerWidth - global.innerWidth);
    var heightDiff = Math.abs(global.outerHeight - global.innerHeight);

    if (widthDiff > 220 || heightDiff > 240) {
      ensureGuardUi();
      var overlay = document.getElementById('nl-devtools-overlay');
      if (overlay) {
        overlay.hidden = false;
        devToolsOverlayOpen = true;
        tamperEventsCount += 1;
      }
    }
  }

  function disconnectScoreGuard() {
    if (activeScoreObserver) {
      try {
        activeScoreObserver.disconnect();
      } catch (e) {
        /* ignore disconnect errors */
      }
      activeScoreObserver = null;
    }
  }

  function guardScoreElement(scoreBannerEl, expectedHtml) {
    disconnectScoreGuard();
    if (!scoreBannerEl || typeof global.MutationObserver !== 'function') return;

    var restoring = false;
    var expectedText = scoreBannerEl.textContent;

    activeScoreObserver = new global.MutationObserver(function () {
      if ((teacherBypass && isTeacherRole()) || restoring) return;
      if (scoreBannerEl.textContent !== expectedText) {
        restoring = true;
        tamperEventsCount += 1;
        scoreBannerEl.innerHTML = expectedHtml;
        expectedText = scoreBannerEl.textContent;
        showSecurityToast('ตรวจพบการแก้ไขผลคะแนนบนหน้าเว็บ — คืนค่าคะแนนจริงอัตโนมัติแล้ว', true);
        restoring = false;
      }
    });

    activeScoreObserver.observe(scoreBannerEl, {
      characterData: true,
      childList: true,
      subtree: true
    });
  }

  function freezeStaticData() {
    try {
      if (typeof Object.freeze !== 'function') return;
      if (NetLab.COURSE_META) {
        Object.freeze(NetLab.COURSE_META);
      }
      if (Array.isArray(NetLab.UNITS)) {
        NetLab.UNITS.forEach(function (u) { Object.freeze(u); });
        Object.freeze(NetLab.UNITS);
      }
      if (Array.isArray(NetLab.WEEKS)) {
        NetLab.WEEKS.forEach(function (w) { Object.freeze(w); });
        Object.freeze(NetLab.WEEKS);
      }
      if (NetLab.LAB_PRACTICES && typeof NetLab.LAB_PRACTICES === 'object') {
        Object.keys(NetLab.LAB_PRACTICES).forEach(function (k) {
          var p = NetLab.LAB_PRACTICES[k];
          if (p && typeof p === 'object') {
            if (Array.isArray(p.objectives)) Object.freeze(p.objectives);
            if (Array.isArray(p.tools)) Object.freeze(p.tools);
            if (Array.isArray(p.steps)) {
              p.steps.forEach(function (s) { if (s && typeof s === 'object') Object.freeze(s); });
              Object.freeze(p.steps);
            }
            if (Array.isArray(p.rubrics)) {
              p.rubrics.forEach(function (r) { if (r && typeof r === 'object') Object.freeze(r); });
              Object.freeze(p.rubrics);
            }
            Object.freeze(p);
          }
        });
        Object.freeze(NetLab.LAB_PRACTICES);
      }
      if (Array.isArray(NetLab.GLOSSARY_TERMS)) {
        NetLab.GLOSSARY_TERMS.forEach(function (t) { if (t && typeof t === 'object') Object.freeze(t); });
        Object.freeze(NetLab.GLOSSARY_TERMS);
      }
    } catch (e) {
      /* ignore freeze errors */
    }
  }

  function initSecurityGuard() {
    ensureGuardUi();
    printConsoleDeterrent();
    freezeStaticData();

    document.addEventListener('keydown', handleKeydown, true);
    document.addEventListener('contextmenu', handleContextMenu, true);
    document.addEventListener('dragstart', handleDragStart, true);

    if (!(global.navigator && global.navigator.webdriver)) {
      global.addEventListener('resize', checkDockedDevTools);
      if (!devToolsCheckTimer) {
        devToolsCheckTimer = global.setInterval(checkDockedDevTools, 1800);
      }
    }
  }

  NetLab.security = Object.freeze({
    isProtected: function () { return !(teacherBypass && isTeacherRole()); },
    isTeacherBypass: function () { return Boolean(teacherBypass && isTeacherRole()); },
    setTeacherBypass: function (enabled) { return setTeacherBypass(enabled, false); },
    getTamperCount: function () { return tamperEventsCount; },
    guardScoreElement: guardScoreElement,
    disconnectScoreGuard: disconnectScoreGuard,
    showNotice: showSecurityToast
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSecurityGuard);
  } else {
    initSecurityGuard();
  }
})(window);
