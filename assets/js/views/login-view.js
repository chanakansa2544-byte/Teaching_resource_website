/* ==========================================================================
   NetLab 21900-1005 — Login & Registration View (#/login) (v3.0.0)
   Two tabs: เข้าสู่ระบบ / สมัครสมาชิก
   No full-name input on signup: identity is fetched from roster in DB.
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

  function renderWelcomeCard(container, signal) {
    var auth = NetLab.auth || {};
    var profile = auth.profile || {};
    var displayName = profile.full_name || (profile.student_code ? profile.student_code : 'ผู้เรียน');
    var className = profile.class_name || '-';
    var targetHash = auth.role === 'teacher' ? '#/teacher' : '#/home';
    var ctaLabel = auth.role === 'teacher' ? 'ไปที่แดชบอร์ดครู' : 'เข้าสู่บทเรียน';

    document.title = 'ยินดีต้อนรับ | ' + (NetLab.COURSE_META ? NetLab.COURSE_META.code : '21900-1005');

    container.innerHTML =
      '<div class="container login-shell" data-testid="login-view">' +
      '  <section class="card login-card login-welcome" data-testid="signup-welcome" role="status" aria-live="polite">' +
      '    <div class="login-welcome-icon" aria-hidden="true">' + icon('check-circle', 'nl-icon-lg') + '</div>' +
      '    <span class="badge badge-success">สมัครสมาชิกสำเร็จ</span>' +
      '    <h1 class="login-title">สวัสดี ' + esc(displayName) + '</h1>' +
      '    <p class="login-subtitle">ห้องเรียนของคุณ: <strong>' + esc(className) + '</strong></p>' +
      '    <p class="login-hint">กรุณาตรวจสอบว่าชื่อ-สกุลและห้องเรียนตรงกับของคุณ หากข้อมูลไม่ถูกต้องกรุณาแจ้งครูผู้สอนเพื่อปลดบัญชีและแก้ไขรายชื่อ</p>' +
      '    <button type="button" class="btn btn-primary login-submit-btn" id="welcome-continue-btn" data-testid="welcome-continue-btn">' +
      '      <span>' + esc(ctaLabel) + '</span>' + icon('arrow-right', 'nl-icon-sm') +
      '    </button>' +
      '  </section>' +
      '</div>';

    var btn = container.querySelector('#welcome-continue-btn');
    if (btn) {
      btn.addEventListener('click', function () {
        if (NetLab.auth && typeof NetLab.auth.dismissWelcome === 'function') {
          NetLab.auth.dismissWelcome();
        }
        global.location.hash = targetHash;
      }, signal ? { signal: signal } : false);
    }
    if (signal) {
      signal.addEventListener('abort', function () {
        if (NetLab.auth && typeof NetLab.auth.dismissWelcome === 'function') {
          NetLab.auth.dismissWelcome();
        }
      }, { once: true });
    }
  }

  NetLab.renderLoginView = function (container, ctx) {
    if (!container) return;
    var signal = ctx && ctx.signal;
    var listenerOpts = signal ? { signal: signal } : false;

    if (NetLab.auth && NetLab.auth.user && NetLab.auth.pendingWelcome) {
      renderWelcomeCard(container, signal);
      return;
    }

    var activeTab = 'signin';
    var notConfigured = Boolean(NetLab.SUPABASE_CONFIG && !NetLab.SUPABASE_CONFIG.isConfigured);
    document.title = 'เข้าสู่ระบบ | ' + (NetLab.COURSE_META ? NetLab.COURSE_META.code : '21900-1005');

    container.innerHTML =
      '<div class="container login-shell" data-testid="login-view">' +
      '  <div class="login-layout">' +
      '    <aside class="card login-brand-panel" aria-label="แนะนำรายวิชา">' +
      '      <span class="badge badge-primary">21900-1005 • ปวช.1 สาขาวิชาเทคโนโลยีสารสนเทศ</span>' +
      '      <h2 class="login-brand-title">ห้องเรียนเครือข่ายคอมพิวเตอร์</h2>' +
      '      <p class="login-brand-desc">แพลตฟอร์มสื่อการสอนและห้องปฏิบัติการจำลองครบ 17 สัปดาห์ สำหรับนักเรียนและครูผู้สอน</p>' +
      '      <ul class="login-brand-list">' +
      '        <li>สไลด์สรุปและใบเนื้อหาพร้อมภาพประกอบ 6 หน่วยการเรียนรู้</li>' +
      '        <li>แล็บจำลองโต้ตอบและแบบฝึกใบงานบันทึกคะแนนอัตโนมัติ</li>' +
      '        <li>ซิงก์ความก้าวหน้ารายบุคคลปลอดภัยบนเครื่องห้องแล็บ</li>' +
      '      </ul>' +
      '    </aside>' +
      '    <section class="card login-card">' +
      '      <div class="login-header">' +
      '        <span class="badge badge-primary">รายวิชา 21900-1005 • เครือข่ายคอมพิวเตอร์</span>' +
      '        <h1 class="login-title">เข้าสู่ระบบการเรียนรู้</h1>' +
      '        <p class="login-subtitle">ใช้รหัสนักเรียนและรหัสผ่านของคุณเพื่อบันทึกความก้าวหน้าและคะแนนเรียน</p>' +
      '      </div>' +
      (notConfigured
        ? '<div class="login-notice" role="note">ระบบฐานข้อมูลยังอยู่ระหว่างตั้งค่า `anon` key โดยผู้ดูแลระบบ</div>'
        : '') +
      '    <div class="login-tabs" role="tablist" aria-label="เลือกเข้าสู่ระบบหรือสมัครสมาชิก">' +
      '      <button type="button" role="tab" class="login-tab is-active" id="tab-signin" data-testid="tab-signin" aria-selected="true" aria-controls="panel-signin">เข้าสู่ระบบ</button>' +
      '      <button type="button" role="tab" class="login-tab" id="tab-signup" data-testid="tab-signup" aria-selected="false" aria-controls="panel-signup">สมัครสมาชิก</button>' +
      '    </div>' +
      '    <div class="login-error" id="login-error-box" data-testid="login-error" role="alert" hidden></div>' +
      '    <form id="panel-signin" class="login-form" role="tabpanel" aria-labelledby="tab-signin" data-testid="signin-form" novalidate>' +
      '      <div class="form-group">' +
      '        <label class="form-label" for="signin-student-code">รหัสนักเรียน</label>' +
      '        <input class="form-input login-input" id="signin-student-code" name="student_code" type="text" inputmode="text" autocomplete="username" placeholder="เช่น 68012345678 (รหัสนักศึกษา)" required />' +
      '      </div>' +
      '      <div class="form-group">' +
      '        <label class="form-label" for="signin-password">รหัสผ่าน</label>' +
      '        <div class="password-field-wrap">' +
      '          <input class="form-input login-input" id="signin-password" name="password" type="password" autocomplete="current-password" placeholder="กรอกรหัสผ่านของคุณ" required />' +
      '          <button type="button" class="password-toggle-btn" data-toggle-password="signin-password" data-testid="toggle-signin-password" aria-label="แสดงรหัสผ่าน" aria-pressed="false">' + icon('eye', 'nl-icon-sm') + '</button>' +
      '        </div>' +
      '      </div>' +
      '      <button type="submit" class="btn btn-primary login-submit-btn" id="signin-submit-btn" data-testid="signin-submit-btn">เข้าสู่ระบบ</button>' +
      '      <p class="login-hint">ลืมรหัสผ่าน? กรุณาแจ้งครูผู้สอนในคาบเรียนเพื่อช่วยรีเซ็ตให้</p>' +
      '    </form>' +
      '    <form id="panel-signup" class="login-form" role="tabpanel" aria-labelledby="tab-signup" data-testid="signup-form" hidden novalidate>' +
      '      <div class="form-group">' +
      '        <label class="form-label" for="signup-class-code">รหัสห้องเรียน</label>' +
      '        <input class="form-input login-input" id="signup-class-code" name="class_code" type="text" autocomplete="off" placeholder="รับรหัสห้องจากครูผู้สอนในคาบ" required />' +
      '      </div>' +
      '      <div class="form-group">' +
      '        <label class="form-label" for="signup-student-code">รหัสนักเรียน</label>' +
      '        <input class="form-input login-input" id="signup-student-code" name="student_code" type="text" inputmode="text" autocomplete="username" placeholder="เช่น 68012345678 (รหัสนักศึกษา)" required />' +
      '        <span class="login-field-note">ชื่อ-สกุลและห้องเรียนจะดึงจากรายชื่อที่ครูนำเข้าโดยอัตโนมัติ (ไม่ต้องพิมพ์ชื่อเอง)</span>' +
      '      </div>' +
      '      <div class="form-group">' +
      '        <label class="form-label" for="signup-password">ตั้งรหัสผ่าน (อย่างน้อย 8 ตัวอักษร)</label>' +
      '        <div class="password-field-wrap">' +
      '          <input class="form-input login-input" id="signup-password" name="password" type="password" autocomplete="new-password" minlength="8" placeholder="อย่างน้อย 8 ตัวอักษร" required />' +
      '          <button type="button" class="password-toggle-btn" data-toggle-password="signup-password" data-testid="toggle-signup-password" aria-label="แสดงรหัสผ่าน" aria-pressed="false">' + icon('eye', 'nl-icon-sm') + '</button>' +
      '        </div>' +
      '      </div>' +
      '      <div class="form-group">' +
      '        <label class="form-label" for="signup-confirm-password">ยืนยันรหัสผ่าน</label>' +
      '        <div class="password-field-wrap">' +
      '          <input class="form-input login-input" id="signup-confirm-password" name="confirm_password" type="password" autocomplete="new-password" minlength="8" placeholder="กรอกรหัสผ่านเดิมอีกครั้ง" required />' +
      '          <button type="button" class="password-toggle-btn" data-toggle-password="signup-confirm-password" data-testid="toggle-signup-confirm-password" aria-label="แสดงรหัสผ่าน" aria-pressed="false">' + icon('eye', 'nl-icon-sm') + '</button>' +
      '        </div>' +
      '      </div>' +
      '      <label class="login-consent" for="signup-consent">' +
      '        <input type="checkbox" id="signup-consent" name="consent" data-testid="signup-consent" />' +
      '        <span>ข้าพเจ้ายินยอมให้ระบบเก็บข้อมูลรหัสนักเรียน ความก้าวหน้าการเรียน และคะแนนใบงานเพื่อใช้ประกอบการจัดการเรียนการสอนรายวิชา 21900-1005</span>' +
      '      </label>' +
      '      <button type="submit" class="btn btn-primary login-submit-btn" id="signup-submit-btn" data-testid="signup-submit-btn">สมัครสมาชิก</button>' +
      '    </form>' +
      '    </section>' +
      '  </div>' +
      '</div>';

    var tabSignin = container.querySelector('#tab-signin');
    var tabSignup = container.querySelector('#tab-signup');
    var panelSignin = container.querySelector('#panel-signin');
    var panelSignup = container.querySelector('#panel-signup');
    var errorBox = container.querySelector('#login-error-box');
    var signinBtn = container.querySelector('#signin-submit-btn');
    var signupBtn = container.querySelector('#signup-submit-btn');

    function showError(msg) {
      if (!errorBox) return;
      errorBox.textContent = msg || 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง';
      errorBox.hidden = false;
    }

    function clearError() {
      if (!errorBox) return;
      errorBox.textContent = '';
      errorBox.hidden = true;
    }

    function switchTab(next) {
      activeTab = next === 'signup' ? 'signup' : 'signin';
      clearError();
      var isSignIn = activeTab === 'signin';
      tabSignin.classList.toggle('is-active', isSignIn);
      tabSignin.setAttribute('aria-selected', isSignIn ? 'true' : 'false');
      tabSignup.classList.toggle('is-active', !isSignIn);
      tabSignup.setAttribute('aria-selected', !isSignIn ? 'true' : 'false');
      panelSignin.hidden = !isSignIn;
      panelSignup.hidden = isSignIn;
    }

    tabSignin.addEventListener('click', function () { switchTab('signin'); }, listenerOpts);
    tabSignup.addEventListener('click', function () { switchTab('signup'); }, listenerOpts);

    container.addEventListener('click', function (evt) {
      var toggleBtn = evt.target && evt.target.closest ? evt.target.closest('[data-toggle-password]') : null;
      if (!toggleBtn) return;
      var targetId = toggleBtn.getAttribute('data-toggle-password');
      var input = targetId ? container.querySelector('#' + targetId) : null;
      if (!input) return;
      var showNow = input.type === 'password';
      input.type = showNow ? 'text' : 'password';
      toggleBtn.setAttribute('aria-pressed', showNow ? 'true' : 'false');
      toggleBtn.setAttribute('aria-label', showNow ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
      toggleBtn.innerHTML = icon(showNow ? 'eye-off' : 'eye', 'nl-icon-sm');
    }, listenerOpts);

    panelSignin.addEventListener('submit', async function (evt) {
      evt.preventDefault();
      clearError();
      var sid = container.querySelector('#signin-student-code').value;
      var pw = container.querySelector('#signin-password').value;

      signinBtn.disabled = true;
      signinBtn.textContent = 'กำลังเข้าสู่ระบบ...';
      try {
        var role = await NetLab.auth.signIn(sid, pw);
        if (signal && signal.aborted) return;
        global.location.hash = role === 'teacher' ? '#/teacher' : '#/home';
      } catch (err) {
        if (signal && signal.aborted) return;
        showError(err && err.message ? err.message : 'ไม่สามารถเข้าสู่ระบบได้');
      } finally {
        if (!signal || !signal.aborted) {
          signinBtn.disabled = false;
          signinBtn.textContent = 'เข้าสู่ระบบ';
        }
      }
    }, listenerOpts);

    panelSignup.addEventListener('submit', async function (evt) {
      evt.preventDefault();
      clearError();
      var classCode = container.querySelector('#signup-class-code').value;
      var sid = container.querySelector('#signup-student-code').value;
      var pw = container.querySelector('#signup-password').value;
      var confirmPw = container.querySelector('#signup-confirm-password').value;
      var consentAccepted = container.querySelector('#signup-consent').checked;

      signupBtn.disabled = true;
      signupBtn.textContent = 'กำลังตรวจสอบและสมัครสมาชิก...';
      try {
        await NetLab.auth.signUp({
          classCode: classCode,
          studentCode: sid,
          password: pw,
          confirmPassword: confirmPw,
          consentAccepted: consentAccepted
        });
        if (signal && signal.aborted) return;
        renderWelcomeCard(container, signal);
      } catch (err) {
        if (signal && signal.aborted) return;
        showError(err && err.message ? err.message : 'สมัครสมาชิกไม่สำเร็จ');
      } finally {
        if (!signal || !signal.aborted) {
          signupBtn.disabled = false;
          signupBtn.textContent = 'สมัครสมาชิก';
        }
      }
    }, listenerOpts);
  };
})(window);
