/* ==========================================================================
   Playwright Supabase JS v2 Mock (Dummy TEST data ONLY — zero backdoor in app)
   Intercepts the pinned CDN script URL via page.route() and provides an
   in-memory window.supabase.createClient compatible with auth-store.js.
   ========================================================================== */
export const SUPABASE_CDN_GLOB = '**/assets/vendor/supabase.min.js*';

export async function mockSupabase(page, options = {}) {
  const {
    loggedIn = true,
    role = 'student',
    studentCode = role === 'teacher' ? 'TTEST01' : 'TEST0001',
    fullName = role === 'teacher' ? 'อาจารย์ทดสอบ ระบบ' : 'นายทดสอบ ระบบหนึ่ง',
    className = role === 'teacher' ? 'STAFF_TEST' : 'TEST',
    initialProgress = null,
    failSync = false,
    assessmentOpen = { pretest: true, posttest: true },
    weeklyAssessmentOpen = null,
    initialSubmissions = {},
  } = options;

  const initConfig = JSON.stringify({
    loggedIn,
    role,
    studentCode,
    fullName,
    className,
    initialProgress,
    failSync,
    assessmentOpen,
    weeklyAssessmentOpen,
    initialSubmissions,
  });

  const mockScript = `
(function () {
  var cfg = ${initConfig};
  var state = {
    session: cfg.loggedIn
      ? {
          user: {
            id: cfg.role === 'teacher' ? 'uuid-teacher-test' : 'uuid-student-test',
            email: cfg.studentCode.toLowerCase() + '@netlab.local',
          },
        }
      : null,
    profiles: {
      'uuid-student-test': { id: 'uuid-student-test', role: 'student', consent_at: null },
      'uuid-teacher-test': { id: 'uuid-teacher-test', role: 'teacher', consent_at: null },
      'uuid-new-test': { id: 'uuid-new-test', role: 'student', consent_at: null },
    },
    roster: [
      {
        student_code: 'TEST0001',
        full_name: 'นายทดสอบ ระบบหนึ่ง',
        class_name: 'TEST',
        role: 'student',
        claimed_by: cfg.loggedIn && cfg.role === 'student' ? 'uuid-student-test' : null,
        claimed_at: cfg.loggedIn && cfg.role === 'student' ? '2026-12-21T08:00:00Z' : null,
      },
      {
        student_code: 'TEST0002',
        full_name: 'นางสาวทดสอบ ระบบสอง',
        class_name: 'TEST',
        role: 'student',
        claimed_by: null,
        claimed_at: null,
      },
      {
        student_code: 'TEST0003',
        full_name: 'นายทดสอบ ต่างห้อง',
        class_name: 'TEST_B',
        role: 'student',
        claimed_by: null,
        claimed_at: null,
      },
      {
        student_code: 'TTEST01',
        full_name: 'อาจารย์ทดสอบ ระบบ',
        class_name: 'STAFF_TEST',
        role: 'teacher',
        claimed_by: cfg.loggedIn && cfg.role === 'teacher' ? 'uuid-teacher-test' : null,
        claimed_at: cfg.loggedIn && cfg.role === 'teacher' ? '2026-12-21T07:00:00Z' : null,
      },
    ],
    classCodes: {
      'TEST-9K2M4': { code: 'TEST-9K2M4', class_name: 'TEST', active: true, created_at: '2026-12-21T06:00:00Z' },
      'TESTB-6Q8W3': { code: 'TESTB-6Q8W3', class_name: 'TEST_B', active: true, created_at: '2026-12-21T06:00:00Z' },
      'STAFFTEST-4M7P2': { code: 'STAFFTEST-4M7P2', class_name: 'STAFF_TEST', active: true, created_at: '2026-12-21T06:00:00Z' },
      'TESTCLOSED-2H5N': { code: 'TESTCLOSED-2H5N', class_name: 'TEST', active: false, created_at: '2026-12-21T06:00:00Z' },
    },
    authListeners: [],
    lastConsentAt: null,
    progressRows: {},
    progressUpserts: [],
    scoreRows: [],
    scoreInserts: [],
    releasedCodes: [],
    passwordResets: [],
    failSync: Boolean(cfg.failSync),
    weeklyAssessmentSettings: (function () {
      var map = {};
      for (var wi = 1; wi <= 17; wi++) {
        var wk = 'w' + (wi < 10 ? '0' + wi : String(wi));
        ['pretest', 'posttest'].forEach(function (k) {
          var wkOverride = cfg.weeklyAssessmentOpen && cfg.weeklyAssessmentOpen[wk];
          var isOpen = wkOverride && typeof wkOverride[k] === 'boolean'
            ? wkOverride[k]
            : (cfg.assessmentOpen && typeof cfg.assessmentOpen[k] === 'boolean' ? cfg.assessmentOpen[k] : true);
          map[wk + ':' + k] = {
            week: wk,
            kind: k,
            is_open: Boolean(isOpen),
            time_limit_minutes: 15,
            updated_at: '2026-12-29T00:00:00Z'
          };
        });
      }
      return map;
    })(),
    assessmentSubmissions: cfg.initialSubmissions ? JSON.parse(JSON.stringify(cfg.initialSubmissions)) : {},
  };

  function getWeeklyMockItems(weekCode) {
    var m = /^w(0[1-9]|1[0-7])$/i.exec(String(weekCode || '').trim());
    if (!m) return [];
    var wCode = 'w' + m[1];
    var wNum = parseInt(m[1], 10);
    if (wNum < 1 || wNum > 17) return [];
    var uNum = Math.min(6, Math.ceil(wNum / 3));
    var objCode = 'OBJ-MOCK-' + wCode.toUpperCase();
    return [
      { set_code: 'weekly', item_no: 1, item_id: 'mock-' + wCode + '-q01', unit: uNum, week: wNum, obj_code: objCode, stem: 'Mock ' + wCode + ' Q1: Protocol meaning?', choices: { 'ก': 'Option A', 'ข': 'Option B', 'ค': 'Option C', 'ง': 'Correct Key D' }, answer_key: 'ง' },
      { set_code: 'weekly', item_no: 2, item_id: 'mock-' + wCode + '-q02', unit: uNum, week: wNum, obj_code: objCode, stem: 'Mock ' + wCode + ' Q2: Network concept?', choices: { 'ก': 'Option A', 'ข': 'Correct Key B', 'ค': 'Option C', 'ง': 'Option D' }, answer_key: 'ข' },
      { set_code: 'weekly', item_no: 3, item_id: 'mock-' + wCode + '-q03', unit: uNum, week: wNum, obj_code: objCode, stem: 'Mock ' + wCode + ' Q3: Standard rule?', choices: { 'ก': 'Option A', 'ข': 'Option B', 'ค': 'Correct Key C', 'ง': 'Option D' }, answer_key: 'ค' },
    ];
  }

  if (cfg.role === 'teacher') {
    state.roster[0].claimed_by = 'uuid-student-test';
    state.roster[0].claimed_at = '2026-12-21T08:00:00Z';
    state.progressRows['uuid-student-test'] = {
      user_id: 'uuid-student-test',
      data: { version: 1, lessons: { w01: { worksheetPassed: true }, w02: { worksheetPassed: true } }, flashcards: {} },
      updated_at: '2026-12-22T01:00:00Z',
    };
    state.scoreRows.push({
      user_id: 'uuid-student-test',
      week: 'w02',
      kind: 'worksheet',
      score: 9,
      max_score: 10,
      created_at: '2026-12-22T01:05:00Z',
    });
    if (cfg.initialSubmissions) {
      Object.keys(cfg.initialSubmissions).forEach(function (subUid) {
        var wkMap = cfg.initialSubmissions[subUid] || {};
        Object.keys(wkMap).forEach(function (wk) {
          var subMap = wkMap[wk] || {};
          ['pretest', 'posttest'].forEach(function (k) {
            var sub = subMap[k];
            if (sub) {
              state.scoreRows.push({
                user_id: subUid,
                week: wk,
                kind: k,
                score: sub.score,
                max_score: sub.max_score,
                created_at: sub.submitted_at || '2026-12-29T02:00:00Z',
              });
            }
          });
        });
      });
    }
  }

  if (cfg.initialProgress) {
    var initUid = cfg.role === 'teacher' ? 'uuid-teacher-test' : 'uuid-student-test';
    state.progressRows[initUid] = { user_id: initUid, data: cfg.initialProgress, updated_at: '2026-12-22T01:00:00Z' };
  }

  window.__mockSupabaseState = state;

  function isTeacherCaller() {
    return Boolean(
      state.session &&
      state.profiles[state.session.user.id] &&
      state.profiles[state.session.user.id].role === 'teacher'
    );
  }

  function emit(event) {
    state.authListeners.forEach(function (fn) {
      try { fn(event, state.session); } catch (e) {}
    });
  }

  function makePostgrestThenable(executor) {
    var shouldThrowOnError = false;
    var builder = {
      select: function () { return builder; },
      eq: function () { return builder; },
      order: function () { return builder; },
      limit: function () { return builder; },
      ilike: function () { return builder; },
      in: function () { return builder; },
      single: function () { return builder; },
      maybeSingle: function () { return builder; },
      throwOnError: function () { shouldThrowOnError = true; return builder; },
      setHeader: function () { return builder; },
      then: function (resolve, reject) {
        return Promise.resolve().then(executor).then(function (res) {
          if (shouldThrowOnError && res && res.error) {
            throw res.error;
          }
          return res;
        }).then(resolve, reject);
      }
    };
    return builder;
  }

  function makeQuery(table) {
    var filters = [];
    var orders = [];
    var limitCount = null;
    var mode = 'select';
    var payload = null;
    var rowMode = null;
    var shouldThrowOnError = false;

    function ilikeToRegex(pattern) {
      var p = String(pattern || '');
      var bs = String.fromCharCode(92);
      var special = '^$.*+?()[]{}|' + bs;
      var rx = '';
      for (var i = 0; i < p.length; i++) {
        var ch = p[i];
        if (ch === '%') rx += '.*';
        else if (ch === '_') rx += '.';
        else if (special.indexOf(ch) !== -1) rx += bs + ch;
        else rx += ch;
      }
      return new RegExp('^' + rx + '$', 'i');
    }

    function applyFilters(rows) {
      return rows.filter(function (r) {
        return filters.every(function (f) {
          if (f.type === 'eq') return r[f.col] === f.val;
          if (f.type === 'in') return f.vals.indexOf(r[f.col]) !== -1;
          if (f.type === 'ilike') return r[f.col] != null && ilikeToRegex(f.pattern).test(String(r[f.col]));
          return true;
        });
      });
    }

    function applyOrdersAndLimit(rows) {
      var out = rows.slice();
      if (orders.length > 0) {
        out.sort(function (a, b) {
          for (var i = 0; i < orders.length; i++) {
            var o = orders[i];
            var av = a ? a[o.col] : undefined;
            var bv = b ? b[o.col] : undefined;
            if (av === bv) continue;
            if (av == null) return o.ascending ? 1 : -1;
            if (bv == null) return o.ascending ? -1 : 1;
            var cmp = 0;
            if (typeof av === 'number' && typeof bv === 'number') {
              cmp = av - bv;
            } else {
              cmp = String(av).localeCompare(String(bv));
            }
            if (cmp !== 0) return o.ascending ? cmp : -cmp;
          }
          return 0;
        });
      }
      if (limitCount != null && Number.isFinite(limitCount) && limitCount >= 0) {
        out = out.slice(0, limitCount);
      }
      return out;
    }

    function formatSelectResult(rows) {
      var out = applyOrdersAndLimit(applyFilters(rows));
      if (rowMode === 'single') {
        return out.length > 0 ? { data: out[0], error: null } : { data: null, error: { message: 'Not found' } };
      }
      if (rowMode === 'maybeSingle') {
        return { data: out[0] || null, error: null };
      }
      return { data: out, error: null };
    }

    function execute() {
      var callerIsTeacher = isTeacherCaller();
      var callerUid = state.session && state.session.user ? state.session.user.id : null;

      if (mode === 'update' && table === 'profiles') {
        if (!callerUid) {
          return { data: null, error: { message: 'new row violates row-level security policy' } };
        }
        var idFilter = filters.find(function (f) { return f.type === 'eq' && f.col === 'id'; });
        if (!idFilter || idFilter.val !== callerUid) {
          return { data: null, error: { message: 'new row violates row-level security policy' } };
        }
        if (state.profiles[idFilter.val] && payload && payload.consent_at) {
          state.profiles[idFilter.val].consent_at = payload.consent_at;
          state.lastConsentAt = payload.consent_at;
        }
        return { data: null, error: null };
      }
      if (mode === 'upsert' && table === 'progress') {
        if (!callerUid || callerIsTeacher) {
          return { data: null, error: { message: 'new row violates row-level security policy' } };
        }
        if (state.failSync) {
          return { data: null, error: { message: 'Sync failed' } };
        }
        state.progressUpserts.push(payload);
        if (payload && payload.user_id) {
          state.progressRows[payload.user_id] = payload;
        }
        return { data: payload, error: null };
      }
      if (table === 'progress' && (mode === 'insert' || mode === 'update' || mode === 'delete')) {
        if (!callerUid || callerIsTeacher) {
          return { data: null, error: { message: 'new row violates row-level security policy' } };
        }
        if (state.failSync) {
          return { data: null, error: { message: 'Sync failed' } };
        }
        if (mode === 'delete') {
          delete state.progressRows[callerUid];
          return { data: null, error: null };
        }
        if (payload) {
          state.progressUpserts.push(payload);
          state.progressRows[callerUid] = payload;
        }
        return { data: payload, error: null };
      }
      if (mode === 'insert' && table === 'scores') {
        if (!callerUid || callerIsTeacher) {
          return { data: null, error: { message: 'new row violates row-level security policy' } };
        }
        if (state.failSync) {
          return { data: null, error: { message: 'Insert failed' } };
        }
        state.scoreInserts.push(payload);
        state.scoreRows.unshift(Object.assign({ user_id: callerUid }, payload));
        return { data: payload, error: null };
      }
      if (table === 'scores' && (mode === 'update' || mode === 'delete')) {
        return { data: null, error: { message: 'new row violates row-level security policy' } };
      }
      if (table === 'profiles') {
        if (!callerUid) return formatSelectResult([]);
        var profileRows = Object.keys(state.profiles).map(function (k) { return state.profiles[k]; });
        if (!callerIsTeacher) {
          profileRows = profileRows.filter(function (p) { return p.id === callerUid; });
        }
        return formatSelectResult(profileRows);
      }
      if (table === 'roster') {
        if (mode === 'insert') {
          if (!callerIsTeacher) {
            return { data: null, error: { message: 'forbidden' } };
          }
          if (payload && payload.role && payload.role !== 'student') {
            return { data: null, error: { message: 'new row violates row-level security policy' } };
          }
          if (state.roster.some(function (r) { return r.student_code === payload.student_code; })) {
            return { data: null, error: { message: 'duplicate' } };
          }
          state.roster.push({ student_code: payload.student_code, full_name: payload.full_name, class_name: payload.class_name, role: payload.role || 'student', claimed_by: null, claimed_at: null });
          return { data: payload, error: null };
        }
        if (mode === 'update') {
          if (!callerIsTeacher) {
            return { data: null, error: { message: 'forbidden' } };
          }
          var scUpd = filters.find(function (f) { return f.type === 'eq' && f.col === 'student_code'; });
          var rowUpd = state.roster.find(function (r) { return scUpd && r.student_code === scUpd.val; });
          if (rowUpd && rowUpd.role !== 'student') {
            return { data: null, error: { message: 'new row violates row-level security policy' } };
          }
          if (rowUpd && payload) {
            if (payload.full_name != null) rowUpd.full_name = payload.full_name;
            if (payload.class_name != null) rowUpd.class_name = payload.class_name;
          }
          return { data: rowUpd || null, error: null };
        }
        if (mode === 'delete') {
          if (!callerIsTeacher) {
            return { data: null, error: { message: 'forbidden' } };
          }
          var scDel = filters.find(function (f) { return f.type === 'eq' && f.col === 'student_code'; });
          var targetDel = state.roster.find(function (r) { return scDel && r.student_code === scDel.val; });
          if (targetDel && targetDel.claimed_by) {
            return { data: null, error: { message: 'Cannot delete claimed roster row' } };
          }
          if (targetDel && targetDel.role !== 'student') {
            return { data: null, error: { message: 'Cannot delete teacher roster row' } };
          }
          state.roster = state.roster.filter(function (r) { return !(scDel && r.student_code === scDel.val); });
          return { data: null, error: null };
        }
        if (!callerUid) return formatSelectResult([]);
        var visibleRoster = callerIsTeacher
          ? state.roster
          : state.roster.filter(function (r) { return r.claimed_by === callerUid; });
        return formatSelectResult(visibleRoster);
      }
      if (table === 'class_codes') {
        if (!callerIsTeacher) {
          if (mode === 'insert' || mode === 'update' || mode === 'delete') {
            return { data: null, error: { message: 'new row violates row-level security policy' } };
          }
          return formatSelectResult([]);
        }
        if (mode === 'insert') {
          var insCode = String((payload && payload.code) || '').trim().toUpperCase();
          if (state.classCodes[insCode]) {
            return { data: null, error: { message: 'duplicate' } };
          }
          state.classCodes[insCode] = { code: insCode, class_name: payload.class_name, active: Boolean(payload.active), created_at: new Date().toISOString() };
          return { data: state.classCodes[insCode], error: null };
        }
        if (mode === 'update') {
          var ccFilter = filters.find(function (f) { return f.type === 'eq' && f.col === 'code'; });
          if (ccFilter && state.classCodes[ccFilter.val] && payload) {
            if (payload.active !== undefined) state.classCodes[ccFilter.val].active = Boolean(payload.active);
            if (payload.class_name !== undefined) state.classCodes[ccFilter.val].class_name = payload.class_name;
          }
          return { data: null, error: null };
        }
        if (mode === 'delete') {
          var ccDelFilter = filters.find(function (f) { return f.type === 'eq' && f.col === 'code'; });
          if (ccDelFilter && state.classCodes[ccDelFilter.val]) {
            delete state.classCodes[ccDelFilter.val];
          }
          return { data: null, error: null };
        }
        return formatSelectResult(Object.keys(state.classCodes).map(function (k) { return state.classCodes[k]; }));
      }
      if (table === 'progress') {
        if (rowMode === 'maybeSingle' && state.failSync) {
          return { data: null, error: { message: 'Network error' } };
        }
        if (!callerUid) return formatSelectResult([]);
        var progressList = Object.keys(state.progressRows).map(function (k) { return state.progressRows[k]; });
        if (!callerIsTeacher) {
          progressList = progressList.filter(function (p) { return p.user_id === callerUid; });
        }
        return formatSelectResult(progressList);
      }
      if (table === 'scores') {
        if (!callerUid) return formatSelectResult([]);
        var visibleScores = callerIsTeacher
          ? state.scoreRows
          : state.scoreRows.filter(function (s) { return s.user_id === callerUid; });
        return formatSelectResult(visibleScores);
      }
      if (table === 'assessment_items') {
        if (!callerIsTeacher) {
          return formatSelectResult([]);
        }
        var allItems = [];
        for (var aw = 1; aw <= 17; aw++) {
          var awCode = 'w' + (aw < 10 ? '0' + aw : String(aw));
          allItems = allItems.concat(getWeeklyMockItems(awCode));
        }
        return formatSelectResult(allItems);
      }
      return formatSelectResult([]);
    }

    var builder = {
      select: function () { return builder; },
      eq: function (col, val) { filters.push({ type: 'eq', col: col, val: val }); return builder; },
      in: function (col, vals) { filters.push({ type: 'in', col: col, vals: Array.isArray(vals) ? vals.slice() : [] }); return builder; },
      ilike: function (col, pattern) { filters.push({ type: 'ilike', col: col, pattern: String(pattern || '') }); return builder; },
      order: function (col, opts) { orders.push({ col: col, ascending: !opts || opts.ascending !== false }); return builder; },
      limit: function (n) { limitCount = Number(n); return builder; },
      update: function (obj) { mode = 'update'; payload = obj; return builder; },
      insert: function (obj) { mode = 'insert'; payload = obj; return builder; },
      delete: function () { mode = 'delete'; return builder; },
      upsert: function (obj) { mode = 'upsert'; payload = obj; return builder; },
      single: function () { rowMode = 'single'; return builder; },
      maybeSingle: function () { rowMode = 'maybeSingle'; return builder; },
      throwOnError: function () { shouldThrowOnError = true; return builder; },
      setHeader: function () { return builder; },
      then: function (resolve, reject) {
        return Promise.resolve().then(execute).then(function (res) {
          if (shouldThrowOnError && res && res.error) {
            throw res.error;
          }
          return res;
        }).then(resolve, reject);
      },
    };
    return builder;
  }

  window.supabase = {
    createClient: function () {
      return {
        auth: {
          getSession: async function () {
            return { data: { session: state.session }, error: null };
          },
          signInWithPassword: async function (creds) {
            var email = String((creds && creds.email) || '').toLowerCase();
            var password = String((creds && creds.password) || '');
            if (email === 'test0001@netlab.local' && password === 'TestPass123!') {
              state.session = { user: { id: 'uuid-student-test', email: email } };
              state.roster[0].claimed_by = 'uuid-student-test';
              emit('SIGNED_IN');
              return { data: { session: state.session, user: state.session.user }, error: null };
            }
            if (email === 'ttest01@netlab.local' && password === 'TeacherPass123!') {
              state.session = { user: { id: 'uuid-teacher-test', email: email } };
              state.roster[3].claimed_by = 'uuid-teacher-test';
              emit('SIGNED_IN');
              return { data: { session: state.session, user: state.session.user }, error: null };
            }
            return { data: { session: null, user: null }, error: { message: 'Invalid login credentials' } };
          },
          signUp: async function (args) {
            var email = String((args && args.email) || '').toLowerCase();
            var meta = (args && args.options && args.options.data) || {};
            var classCode = String(meta.class_code || '').toUpperCase();
            var sid = String(meta.student_code || '').toLowerCase();
            var cc = state.classCodes[classCode];
            if (!cc || !cc.active) {
              return { data: { user: null, session: null }, error: { message: 'Database error saving new user' } };
            }
            if (email !== sid + '@netlab.local') {
              return { data: { user: null, session: null }, error: { message: 'Database error saving new user' } };
            }
            var row = state.roster.find(function (r) {
              return r.student_code.toLowerCase() === sid && r.class_name === cc.class_name;
            });
            if (!row || row.claimed_by) {
              return { data: { user: null, session: null }, error: { message: 'Database error saving new user' } };
            }
            var uid = 'uuid-new-test';
            row.claimed_by = uid;
            state.profiles[uid] = { id: uid, role: row.role, consent_at: null };
            state.session = { user: { id: uid, email: email } };
            emit('SIGNED_IN');
            return { data: { user: state.session.user, session: state.session }, error: null };
          },
          signOut: async function () {
            state.session = null;
            emit('SIGNED_OUT');
            return { error: null };
          },
          onAuthStateChange: function (cb) {
            if (typeof cb === 'function') state.authListeners.push(cb);
            return { data: { subscription: { unsubscribe: function () {} } } };
          },
        },
        from: makeQuery,
        functions: {
          invoke: async function (fnName, opts) {
            if (fnName === 'teacher-reset-password') {
              if (!state.session || state.profiles[state.session.user.id]?.role !== 'teacher') {
                return { data: null, error: { message: 'forbidden' } };
              }
              var body = (opts && opts.body) || {};
              var code = String(body.student_code || '').trim().toLowerCase();
              var pw = String(body.new_password || '');
              if (pw.length < 8 || pw.length > 128) {
                return { data: null, error: { message: 'invalid_password_length' } };
              }
              var targetRow = state.roster.find(function (r) {
                return r.student_code.toLowerCase() === code && r.role === 'student' && r.claimed_by;
              });
              if (!targetRow) {
                return { data: null, error: { message: 'student_not_claimed' } };
              }
              state.passwordResets.push({ student_code: targetRow.student_code });
              return { data: { ok: true, student_code: targetRow.student_code }, error: null };
            }
            return { data: null, error: { message: 'Unknown function' } };
          }
        },
        rpc: function (fn, args) {
          return makePostgrestThenable(function () {
          if (fn === 'get_weekly_prepost_status') {
            if (!state.session) return { data: null, error: { message: 'unauthenticated' } };
            var filterWeek = (args && args.p_week) || null;
            var uid = state.session.user.id;
            var settingsList = [];
            Object.keys(state.weeklyAssessmentSettings).sort().forEach(function (k) {
              var st = state.weeklyAssessmentSettings[k];
              if (!filterWeek || st.week === filterWeek) settingsList.push(st);
            });
            var uWkMap = state.assessmentSubmissions[uid] || {};
            var subsList = [];
            Object.keys(uWkMap).sort().forEach(function (wk) {
              if (filterWeek && wk !== filterWeek) return;
              ['pretest', 'posttest'].forEach(function (k) {
                if (uWkMap[wk] && uWkMap[wk][k]) {
                  subsList.push(Object.assign({ week: wk, kind: k }, uWkMap[wk][k]));
                }
              });
            });
            return { data: { settings: settingsList, submissions: subsList }, error: null };
          }
          if (fn === 'get_weekly_prepost_items') {
            if (!state.session) return { data: null, error: { message: 'unauthenticated' } };
            var gWeek = (args && args.p_week) || 'w01';
            var gKind = args && args.p_kind;
            var gUid = state.session.user.id;
            var gIsTeacher = state.profiles[gUid] && state.profiles[gUid].role === 'teacher';
            var gSetting = state.weeklyAssessmentSettings[gWeek + ':' + gKind];
            if (!gSetting) return { data: { status: 'closed', week: gWeek, kind: gKind, items: [] }, error: null };
            var peerKind = gKind === 'pretest' ? 'posttest' : 'pretest';
            var uWkSubs = (state.assessmentSubmissions[gUid] && state.assessmentSubmissions[gUid][gWeek]) || {};
            var existingSub = uWkSubs[gKind] || null;
            var peerSub = uWkSubs[peerKind] || null;
            if (!gIsTeacher && existingSub) {
              return { data: { status: 'already_submitted', week: gWeek, kind: gKind, submission: existingSub, peer_submission: peerSub, items: [] }, error: null };
            }
            if (!gIsTeacher && !gSetting.is_open) {
              return { data: { status: 'closed', week: gWeek, kind: gKind, time_limit_minutes: gSetting.time_limit_minutes, items: [] }, error: null };
            }
            var gItems = getWeeklyMockItems(gWeek);
            return {
              data: {
                status: 'open',
                is_preview: Boolean(gIsTeacher),
                week: gWeek,
                kind: gKind,
                time_limit_minutes: gSetting.time_limit_minutes,
                peer_submission: peerSub,
                items: gItems.map(function (it) {
                  return { item_no: it.item_no, item_id: it.item_id, unit: it.unit, week: it.week, stem: it.stem, choices: it.choices };
                }),
              },
              error: null,
            };
          }
          if (fn === 'submit_weekly_prepost') {
            if (!state.session) return { data: null, error: { message: 'unauthenticated' } };
            var sWeek = (args && args.p_week) || 'w01';
            var sKind = args && args.p_kind;
            var sAns = (args && args.p_answers) || {};
            var sUid = state.session.user.id;
            var sIsTeacher = state.profiles[sUid] && state.profiles[sUid].role === 'teacher';
            var sItems = getWeeklyMockItems(sWeek);
            var maxScore = sItems.length;
            var score = 0;
            for (var qi = 0; qi < sItems.length; qi++) {
              var qItem = sItems[qi];
              if (sAns[qItem.item_id] === qItem.answer_key) score += 1;
            }
            var pct = Math.round((score / maxScore) * 100);
            var nowIso = new Date().toISOString();
            if (sIsTeacher) {
              return { data: { already_submitted: false, is_preview: true, week: sWeek, kind: sKind, score: score, max_score: maxScore, pct: pct, submitted_at: nowIso, peer_submission: null }, error: null };
            }
            if (!state.assessmentSubmissions[sUid]) state.assessmentSubmissions[sUid] = {};
            if (!state.assessmentSubmissions[sUid][sWeek]) state.assessmentSubmissions[sUid][sWeek] = {};
            var sPeerKind = sKind === 'pretest' ? 'posttest' : 'pretest';
            var sPeerSub = state.assessmentSubmissions[sUid][sWeek][sPeerKind] || null;
            if (state.assessmentSubmissions[sUid][sWeek][sKind]) {
              var prevSub = state.assessmentSubmissions[sUid][sWeek][sKind];
              return { data: { already_submitted: true, is_preview: false, week: sWeek, kind: sKind, score: prevSub.score, max_score: prevSub.max_score, pct: prevSub.pct, submitted_at: prevSub.submitted_at, peer_submission: sPeerSub }, error: null };
            }
            var sSetting = state.weeklyAssessmentSettings[sWeek + ':' + sKind];
            if (!sSetting || !sSetting.is_open) {
              return { data: null, error: { message: 'assessment_closed' } };
            }
            var savedSub = { week: sWeek, kind: sKind, score: score, max_score: maxScore, pct: pct, submitted_at: nowIso };
            state.assessmentSubmissions[sUid][sWeek][sKind] = savedSub;
            state.scoreRows.unshift({ user_id: sUid, week: sWeek, kind: sKind, score: score, max_score: maxScore, created_at: nowIso });
            return { data: { already_submitted: false, is_preview: false, week: sWeek, kind: sKind, score: score, max_score: maxScore, pct: pct, submitted_at: nowIso, peer_submission: sPeerSub }, error: null };
          }
          if (fn === 'teacher_set_weekly_assessment_open') {
            if (!state.session || state.profiles[state.session.user.id]?.role !== 'teacher') {
              return { data: null, error: { message: 'forbidden' } };
            }
            var tWeek = (args && args.p_week) || 'all';
            var tKind = (args && args.p_kind) || 'all';
            var tOpen = Boolean(args && args.p_is_open);
            var cnt = 0;
            Object.keys(state.weeklyAssessmentSettings).forEach(function (k) {
              var st = state.weeklyAssessmentSettings[k];
              if ((tWeek === 'all' || st.week === tWeek) && (tKind === 'all' || st.kind === tKind)) {
                st.is_open = tOpen;
                st.updated_at = new Date().toISOString();
                cnt += 1;
              }
            });
            return { data: { ok: true, week: tWeek, kind: tKind, is_open: tOpen, updated_count: cnt }, error: null };
          }
          if (fn === 'teacher_weekly_prepost_summary') {
            if (!state.session || state.profiles[state.session.user.id]?.role !== 'teacher') {
              return { data: null, error: { message: 'forbidden' } };
            }
            var ppRows = Object.keys(state.assessmentSubmissions).map(function (u) {
              var wkMap = state.assessmentSubmissions[u] || {};
              var preDone = 0;
              var postDone = 0;
              Object.keys(wkMap).forEach(function (wk) {
                if (wkMap[wk] && wkMap[wk].pretest) preDone += 1;
                if (wkMap[wk] && wkMap[wk].posttest) postDone += 1;
              });
              return {
                user_id: u,
                pretest_done: preDone,
                posttest_done: postDone,
                by_week: wkMap
              };
            });
            return { data: ppRows, error: null };
          }
          if (fn === 'teacher_latest_scores') {
            if (!state.session || state.profiles[state.session.user.id]?.role !== 'teacher') {
              return { data: null, error: { message: 'forbidden' } };
            }
            var byUser = {};
            var out = [];
            var sorted = state.scoreRows.slice().sort(function (a, b) {
              return String(b.created_at || '').localeCompare(String(a.created_at || ''));
            });
            for (var i = 0; i < sorted.length; i++) {
              var sr = sorted[i];
              if (sr.user_id && !byUser[sr.user_id]) {
                byUser[sr.user_id] = true;
                out.push(sr);
              }
            }
            return { data: out, error: null };
          }
          if (fn === 'teacher_release_student') {
            if (!isTeacherCaller()) {
              return { data: null, error: { message: 'forbidden' } };
            }
            var target = String((args && args.p_student_code) || '').toLowerCase();
            var anyRow = state.roster.find(function (r) { return r.student_code.toLowerCase() === target; });
            if (anyRow && anyRow.claimed_by === state.session.user.id) {
              return { data: null, error: { message: 'cannot_release_self' } };
            }
            if (anyRow && anyRow.role !== 'student') {
              return { data: null, error: { message: 'cannot_release_non_student' } };
            }
            if (anyRow) {
              var oldUid = anyRow.claimed_by;
              anyRow.claimed_by = null;
              anyRow.claimed_at = null;
              if (oldUid) delete state.progressRows[oldUid];
              state.releasedCodes.push(anyRow.student_code);
            }
            return { data: null, error: null };
          }
          if (fn === 'teacher_delete_class_code') {
            if (!isTeacherCaller()) {
              return { data: null, error: { message: 'forbidden' } };
            }
            var dCode = String((args && args.p_code) || '').trim().toUpperCase();
            if (!dCode) {
              return { data: null, error: { message: 'invalid_class_code' } };
            }
            var cc = state.classCodes[dCode];
            if (!cc) {
              return { data: null, error: { message: 'class_code_not_found' } };
            }
            var hasTeacherRoster = state.roster.some(function (r) {
              return r.class_name === cc.class_name && r.role === 'teacher';
            });
            if (cc.active && hasTeacherRoster) {
              return { data: null, error: { message: 'cannot_delete_active_teacher_class_code' } };
            }
            var classStudents = state.roster.filter(function (r) {
              return r.class_name === cc.class_name && r.role === 'student';
            });
            var claimedCount = classStudents.filter(function (r) {
              return Boolean(r.claimed_by);
            }).length;
            delete state.classCodes[dCode];
            return {
              data: {
                ok: true,
                deleted_code: cc.code,
                class_name: cc.class_name,
                was_active: Boolean(cc.active),
                has_teacher_roster: hasTeacherRoster,
                roster_student_count: classStudents.length,
                claimed_student_count: claimedCount,
              },
              error: null,
            };
          }
          if (fn === 'teacher_cleanup_inactive_class_codes') {
            if (!isTeacherCaller()) {
              return { data: null, error: { message: 'forbidden' } };
            }
            var deletedCodes = [];
            Object.keys(state.classCodes).forEach(function (codeKey) {
              var codeObj = state.classCodes[codeKey];
              if (!codeObj || codeObj.active !== false) return;
              var hasTeacher = state.roster.some(function (r) {
                return r.class_name === codeObj.class_name && r.role === 'teacher';
              });
              if (hasTeacher) return;
              deletedCodes.push(codeObj.code);
              delete state.classCodes[codeKey];
            });
            return {
              data: {
                ok: true,
                deleted_count: deletedCodes.length,
                deleted_codes: deletedCodes,
              },
              error: null,
            };
          }
          return { data: null, error: { message: 'Unknown RPC' } };
          });
        },
      };
    },
  };
})();
`;

  await page.route(SUPABASE_CDN_GLOB, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript; charset=utf-8',
      body: mockScript,
    });
  });
}
