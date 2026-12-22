/* ==========================================================================
   NetLab 21900-1005 — Authentication & Role Store (v3.0.0)
   Wraps Supabase Auth and loads trusted role/profile from PostgreSQL:
     - profiles.role ('student' | 'teacher')
     - roster.{student_code, full_name, class_name}
   Synthetic email domain '@netlab.local' MUST match handle_new_user() trigger.
   Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};
  var PROGRESS_STORAGE_KEY = 'netlab-progress-v1';
  var PROGRESS_OWNER_KEY = 'netlab-progress-owner';
  var ID_RE = /^[a-z0-9]{3,20}$/;
  var MIN_PASSWORD_LENGTH = 8;

  var listeners = [];
  var initPromise = null;
  var loadSessionPromise = null;
  var sessionGeneration = 0;

  var auth = {
    user: null,
    role: null,
    profile: null,
    initialized: false,
    pendingWelcome: false
  };

  function normalizeCode(val) {
    return String(val || '').replace(/\s/g, '').toLowerCase();
  }

  function normalizeClassCode(val) {
    return String(val || '').trim().toUpperCase();
  }

  function toEmail(studentId) {
    return studentId + '@netlab.local';
  }

  function getDb() {
    return NetLab.db || null;
  }

  function notify() {
    var snapshot = {
      user: auth.user,
      role: auth.role,
      profile: auth.profile,
      initialized: auth.initialized,
      pendingWelcome: auth.pendingWelcome
    };
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](snapshot);
      } catch (e) {
        /* ignore subscriber errors */
      }
    }
  }

  function clearProgressCache() {
    if (NetLab.progress && typeof NetLab.progress.cancelPendingSync === 'function') {
      NetLab.progress.cancelPendingSync();
    }
    try {
      global.localStorage.removeItem(PROGRESS_STORAGE_KEY);
      global.localStorage.removeItem(PROGRESS_OWNER_KEY);
    } catch (e) {
      /* ignore storage errors */
    }
  }

  function clearAuthState() {
    auth.user = null;
    auth.role = null;
    auth.profile = null;
    auth.pendingWelcome = false;
    if (NetLab.security && typeof NetLab.security.setTeacherBypass === 'function') {
      NetLab.security.setTeacherBypass(false);
    }
  }

  function mapSignInError(err) {
    var msg = err && err.message ? String(err.message).toLowerCase() : '';
    if (msg.indexOf('invalid login') !== -1 || msg.indexOf('invalid_credentials') !== -1) {
      return new Error('รหัสนักเรียนหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
    }
    if (msg.indexOf('rate limit') !== -1 || msg.indexOf('too many') !== -1) {
      return new Error('มีการพยายามเข้าสู่ระบบถี่เกินไป กรุณารอสักครู่แล้วลองใหม่');
    }
    return new Error('ไม่สามารถเข้าสู่ระบบได้ในขณะนี้ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่');
  }

  function mapSignUpError() {
    return new Error(
      'สมัครไม่สำเร็จ: กรุณาตรวจสอบรหัสห้องและรหัสนักเรียนให้ตรงกับห้องของคุณ ' +
      'หรือรหัสนี้ถูกใช้สมัครแล้ว (หากมีปัญหาโปรดแจ้งครูผู้สอน)'
    );
  }

  async function loadSession(forceFresh) {
    if (loadSessionPromise && !forceFresh) {
      return loadSessionPromise;
    }
    var myGen = ++sessionGeneration;
    var db = getDb();
    if (!db || !db.auth) {
      clearAuthState();
      auth.initialized = true;
      notify();
      return null;
    }

    var run = (async function () {
      try {
        var sessionRes = await db.auth.getSession();
        if (myGen !== sessionGeneration) return auth.role;
        var session = sessionRes && sessionRes.data ? sessionRes.data.session : null;
        if (!session || !session.user) {
          clearAuthState();
          auth.initialized = true;
          notify();
          return null;
        }

        auth.user = session.user;

        var role = null;
        try {
          var profileRes = await db
            .from('profiles')
            .select('role')
            .eq('id', auth.user.id)
            .single();
          if (myGen !== sessionGeneration) return auth.role;
          if (profileRes && !profileRes.error && profileRes.data && profileRes.data.role) {
            role = profileRes.data.role === 'teacher' ? 'teacher' : 'student';
          }
        } catch (e) {
          role = null;
        }
        if (myGen !== sessionGeneration) return auth.role;
        auth.role = role || 'student';

        var rosterRow = null;
        try {
          var rosterRes = await db
            .from('roster')
            .select('student_code, full_name, class_name')
            .eq('claimed_by', auth.user.id)
            .single();
          if (myGen !== sessionGeneration) return auth.role;
          if (rosterRes && !rosterRes.error && rosterRes.data) {
            rosterRow = rosterRes.data;
          }
        } catch (e) {
          rosterRow = null;
        }
        if (myGen !== sessionGeneration) return auth.role;
        auth.profile = rosterRow;

        if (auth.role !== 'teacher' && NetLab.security && typeof NetLab.security.setTeacherBypass === 'function') {
          NetLab.security.setTeacherBypass(false);
        }

        if (NetLab.progress && typeof NetLab.progress.hydrateFromRemote === 'function') {
          try {
            await NetLab.progress.hydrateFromRemote();
          } catch (e) {
            /* non-fatal hydration error */
          }
          if (myGen !== sessionGeneration) return auth.role;
        }

        auth.initialized = true;
        notify();
        return auth.role;
      } catch (e) {
        if (myGen !== sessionGeneration) return auth.role;
        clearAuthState();
        auth.initialized = true;
        notify();
        return null;
      } finally {
        if (myGen === sessionGeneration) {
          loadSessionPromise = null;
        }
      }
    })();

    loadSessionPromise = run;
    return run;
  }

  auth.init = function () {
    if (!initPromise) {
      initPromise = loadSession();
    }
    return initPromise;
  };

  auth.refreshSession = function () {
    return loadSession();
  };

  auth.signIn = async function (studentCode, password) {
    var db = getDb();
    if (!db || !db.auth) {
      throw new Error('ระบบฐานข้อมูลยังไม่พร้อมใช้งาน กรุณาติดต่อครูผู้สอน');
    }
    var sid = normalizeCode(studentCode);
    if (!ID_RE.test(sid)) {
      throw new Error('รหัสนักเรียนต้องเป็นตัวอักษรภาษาอังกฤษหรือตัวเลข 3–20 ตัว');
    }
    if (!password || String(password).length === 0) {
      throw new Error('กรุณากรอกรหัสผ่าน');
    }

    var res = await db.auth.signInWithPassword({
      email: toEmail(sid),
      password: String(password)
    });
    if (res && res.error) {
      throw mapSignInError(res.error);
    }

    auth.pendingWelcome = false;
    return loadSession();
  };

  auth.signUp = async function (opts) {
    var db = getDb();
    if (!db || !db.auth) {
      throw new Error('ระบบฐานข้อมูลยังไม่พร้อมใช้งาน กรุณาติดต่อครูผู้สอน');
    }

    var input = opts || {};
    var classCode = normalizeClassCode(input.classCode);
    var sid = normalizeCode(input.studentCode);
    var password = String(input.password || '');
    var confirmPassword = String(input.confirmPassword || '');
    var consentAccepted = Boolean(input.consentAccepted);

    if (!classCode) {
      throw new Error('กรุณากรอกรหัสห้องเรียน');
    }
    if (!ID_RE.test(sid)) {
      throw new Error('รหัสนักเรียนต้องเป็นตัวอักษรภาษาอังกฤษหรือตัวเลข 3–20 ตัว');
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new Error('รหัสผ่านต้องมีความยาวอย่างน้อย ' + MIN_PASSWORD_LENGTH + ' ตัวอักษร');
    }
    if (password !== confirmPassword) {
      throw new Error('รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน');
    }
    if (!consentAccepted) {
      throw new Error('กรุณายอมรับข้อตกลงการเก็บข้อมูลก่อนสมัครสมาชิก');
    }

    // NEVER send role or full_name from browser — database trigger reads them from roster.
    var res = await db.auth.signUp({
      email: toEmail(sid),
      password: password,
      options: {
        data: {
          student_code: sid,
          class_code: classCode
        }
      }
    });
    if (res && res.error) {
      throw mapSignUpError(res.error);
    }

    var signedUpUser = res && res.data ? res.data.user : null;
    if (signedUpUser && signedUpUser.id) {
      var consentTs = new Date().toISOString();
      var consentSaved = false;
      for (var attempt = 0; attempt < 2 && !consentSaved; attempt++) {
        try {
          var cRes = await db
            .from('profiles')
            .update({ consent_at: consentTs })
            .eq('id', signedUpUser.id);
          if (!cRes || !cRes.error) consentSaved = true;
        } catch (e) {
          consentSaved = false;
        }
      }
      if (!consentSaved) {
        try {
          global.dispatchEvent(new global.CustomEvent('netlab:sync-status', {
            detail: { status: 'error', message: 'บันทึกเวลาการยินยอมไม่สำเร็จชั่วคราว กรุณาแจ้งครูผู้สอนหากพบปัญหา' }
          }));
        } catch (e) {
          /* ignore */
        }
      }
    }

    auth.pendingWelcome = true;
    await loadSession(false);
    return {
      role: auth.role,
      profile: auth.profile
    };
  };

  auth.dismissWelcome = function () {
    auth.pendingWelcome = false;
    notify();
  };

  auth.signOut = async function () {
    sessionGeneration++;
    loadSessionPromise = null;
    var db = getDb();
    clearAuthState();
    clearProgressCache();
    notify();
    if (db && db.auth && typeof db.auth.signOut === 'function') {
      try {
        await db.auth.signOut();
      } catch (e) {
        /* local state already cleared */
      }
    }
    global.location.hash = '#/login';
  };

  auth.getRole = function () {
    return auth.role;
  };

  auth.isTeacher = function () {
    return Boolean(auth.user && auth.role === 'teacher');
  };

  auth.onAuthChange = function (fn) {
    if (typeof fn !== 'function') {
      return function () {};
    }
    listeners.push(fn);
    return function () {
      var idx = listeners.indexOf(fn);
      if (idx !== -1) {
        listeners.splice(idx, 1);
      }
    };
  };

  // Internal helper exports for testing/debugging (read-only metadata)
  auth.toEmail = toEmail;
  auth.normalizeCode = normalizeCode;

  var dbInstance = getDb();
  if (dbInstance && dbInstance.auth && typeof dbInstance.auth.onAuthStateChange === 'function') {
    dbInstance.auth.onAuthStateChange(function (event) {
      if (event === 'SIGNED_OUT') {
        sessionGeneration++;
        loadSessionPromise = null;
        clearAuthState();
        clearProgressCache();
        notify();
        return;
      }
      if (auth.initialized && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED')) {
        loadSession(false);
      }
    });
  }

  NetLab.auth = auth;
})(window);
