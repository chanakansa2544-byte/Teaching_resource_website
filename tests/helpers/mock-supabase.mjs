/* ==========================================================================
   Playwright Supabase JS v2 Mock (Dummy TEST data ONLY — zero backdoor in app)
   Intercepts the pinned CDN script URL via page.route() and provides an
   in-memory window.supabase.createClient compatible with auth-store.js.
   ========================================================================== */
export const SUPABASE_CDN_GLOB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.99.3/**';

export async function mockSupabase(page, options = {}) {
  const {
    loggedIn = true,
    role = 'student',
    studentCode = role === 'teacher' ? 'TTEST01' : 'TEST0001',
    fullName = role === 'teacher' ? 'อาจารย์ทดสอบ ระบบ' : 'นายทดสอบ ระบบหนึ่ง',
    className = role === 'teacher' ? 'STAFF_TEST' : 'TEST',
    initialProgress = null,
    failSync = false,
  } = options;

  const initConfig = JSON.stringify({
    loggedIn,
    role,
    studentCode,
    fullName,
    className,
    initialProgress,
    failSync,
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
  };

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
  }

  if (cfg.initialProgress) {
    var initUid = cfg.role === 'teacher' ? 'uuid-teacher-test' : 'uuid-student-test';
    state.progressRows[initUid] = { user_id: initUid, data: cfg.initialProgress, updated_at: '2026-12-22T01:00:00Z' };
  }

  window.__mockSupabaseState = state;

  function emit(event) {
    state.authListeners.forEach(function (fn) {
      try { fn(event, state.session); } catch (e) {}
    });
  }

  function makeQuery(table) {
    var filters = [];
    var mode = 'select';
    var payload = null;
    var builder = {
      select: function () { return builder; },
      eq: function (col, val) { filters.push([col, val]); return builder; },
      order: function () { return builder; },
      update: function (obj) { mode = 'update'; payload = obj; return builder; },
      insert: function (obj) { mode = 'insert'; payload = obj; return builder; },
      delete: function () { mode = 'delete'; return builder; },
      upsert: function (obj) { mode = 'upsert'; payload = obj; return builder; },
      single: async function () {
        if (table === 'profiles') {
          var idFilter = filters.find(function (f) { return f[0] === 'id'; });
          var row = idFilter ? state.profiles[idFilter[1]] : null;
          return row ? { data: row, error: null } : { data: null, error: { message: 'Not found' } };
        }
        if (table === 'roster') {
          var cbFilter = filters.find(function (f) { return f[0] === 'claimed_by'; });
          var found = state.roster.find(function (r) {
            return cbFilter ? r.claimed_by === cbFilter[1] : false;
          });
          return found ? { data: found, error: null } : { data: null, error: { message: 'Not found' } };
        }
        if (table === 'progress') {
          var uidFilter = filters.find(function (f) { return f[0] === 'user_id'; });
          var pRow = uidFilter ? state.progressRows[uidFilter[1]] : null;
          return pRow ? { data: pRow, error: null } : { data: null, error: { message: 'Not found' } };
        }
        return { data: null, error: null };
      },
      maybeSingle: async function () {
        if (table === 'progress') {
          if (state.failSync) return { data: null, error: { message: 'Network error' } };
          var uidFilter = filters.find(function (f) { return f[0] === 'user_id'; });
          var pRow = uidFilter ? state.progressRows[uidFilter[1]] : null;
          return { data: pRow || null, error: null };
        }
        return builder.single();
      },
      then: function (resolve, reject) {
        if (mode === 'update' && table === 'profiles') {
          var idFilter = filters.find(function (f) { return f[0] === 'id'; });
          if (idFilter && state.profiles[idFilter[1]] && payload && payload.consent_at) {
            state.profiles[idFilter[1]].consent_at = payload.consent_at;
            state.lastConsentAt = payload.consent_at;
          }
          return Promise.resolve({ data: null, error: null }).then(resolve, reject);
        }
        if (mode === 'upsert' && table === 'progress') {
          if (state.failSync) {
            return Promise.resolve({ data: null, error: { message: 'Sync failed' } }).then(resolve, reject);
          }
          state.progressUpserts.push(payload);
          if (payload && payload.user_id) {
            state.progressRows[payload.user_id] = payload;
          }
          return Promise.resolve({ data: payload, error: null }).then(resolve, reject);
        }
        if (mode === 'insert' && table === 'scores') {
          if (state.failSync) {
            return Promise.resolve({ data: null, error: { message: 'Insert failed' } }).then(resolve, reject);
          }
          state.scoreInserts.push(payload);
          state.scoreRows.unshift(payload);
          return Promise.resolve({ data: payload, error: null }).then(resolve, reject);
        }
        if (table === 'roster') {
          if (mode === 'insert') {
            if (state.roster.some(function (r) { return r.student_code === payload.student_code; })) {
              return Promise.resolve({ data: null, error: { message: 'duplicate' } }).then(resolve, reject);
            }
            state.roster.push({ student_code: payload.student_code, full_name: payload.full_name, class_name: payload.class_name, role: payload.role || 'student', claimed_by: null, claimed_at: null });
            return Promise.resolve({ data: payload, error: null }).then(resolve, reject);
          }
          if (mode === 'update') {
            var scUpd = filters.find(function (f) { return f[0] === 'student_code'; });
            var rowUpd = state.roster.find(function (r) { return scUpd && r.student_code === scUpd[1]; });
            if (rowUpd && payload) {
              if (payload.full_name != null) rowUpd.full_name = payload.full_name;
              if (payload.class_name != null) rowUpd.class_name = payload.class_name;
            }
            return Promise.resolve({ data: rowUpd || null, error: null }).then(resolve, reject);
          }
          if (mode === 'delete') {
            var scDel = filters.find(function (f) { return f[0] === 'student_code'; });
            var targetDel = state.roster.find(function (r) { return scDel && r.student_code === scDel[1]; });
            if (targetDel && targetDel.claimed_by) {
              return Promise.resolve({ data: null, error: { message: 'Cannot delete claimed roster row' } }).then(resolve, reject);
            }
            if (targetDel && targetDel.role !== 'student') {
              return Promise.resolve({ data: null, error: { message: 'Cannot delete teacher roster row' } }).then(resolve, reject);
            }
            state.roster = state.roster.filter(function (r) { return !(scDel && r.student_code === scDel[1]); });
            return Promise.resolve({ data: null, error: null }).then(resolve, reject);
          }
          return Promise.resolve({
            data: state.roster.filter(function (r) {
              return filters.every(function (f) { return r[f[0]] === f[1]; });
            }),
            error: null
          }).then(resolve, reject);
        }
        if (table === 'class_codes') {
          if (mode === 'insert') {
            state.classCodes[payload.code] = { code: payload.code, class_name: payload.class_name, active: Boolean(payload.active), created_at: new Date().toISOString() };
            return Promise.resolve({ data: payload, error: null }).then(resolve, reject);
          }
          if (mode === 'update') {
            var ccFilter = filters.find(function (f) { return f[0] === 'code'; });
            if (ccFilter && state.classCodes[ccFilter[1]]) {
              state.classCodes[ccFilter[1]].active = Boolean(payload.active);
            }
            return Promise.resolve({ data: null, error: null }).then(resolve, reject);
          }
          return Promise.resolve({ data: Object.keys(state.classCodes).map(function (k) { return state.classCodes[k]; }), error: null }).then(resolve, reject);
        }
        if (table === 'progress') {
          return Promise.resolve({ data: Object.keys(state.progressRows).map(function (k) { return state.progressRows[k]; }), error: null }).then(resolve, reject);
        }
        if (table === 'scores') {
          return Promise.resolve({
            data: state.scoreRows.filter(function (r) {
              return filters.every(function (f) { return r[f[0]] === f[1]; });
            }),
            error: null
          }).then(resolve, reject);
        }
        return Promise.resolve({ data: [], error: null }).then(resolve, reject);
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
        rpc: async function (fn, args) {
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
            var target = String((args && args.p_student_code) || '').toLowerCase();
            var row = state.roster.find(function (r) { return r.student_code.toLowerCase() === target && r.role === 'student'; });
            if (row) {
              var oldUid = row.claimed_by;
              row.claimed_by = null;
              row.claimed_at = null;
              if (oldUid) delete state.progressRows[oldUid];
              state.releasedCodes.push(row.student_code);
            }
            return { data: null, error: null };
          }
          return { data: null, error: { message: 'Unknown RPC' } };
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
