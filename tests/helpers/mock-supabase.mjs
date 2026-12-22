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
      },
      {
        student_code: 'TEST0002',
        full_name: 'นางสาวทดสอบ ระบบสอง',
        class_name: 'TEST',
        role: 'student',
        claimed_by: null,
      },
      {
        student_code: 'TTEST01',
        full_name: 'อาจารย์ทดสอบ ระบบ',
        class_name: 'STAFF_TEST',
        role: 'teacher',
        claimed_by: cfg.loggedIn && cfg.role === 'teacher' ? 'uuid-teacher-test' : null,
      },
    ],
    classCodes: {
      'TEST-9K2M4': { class_name: 'TEST', active: true },
      'STAFFTEST-4M7P2': { class_name: 'STAFF_TEST', active: true },
      'TESTCLOSED-2H5N': { class_name: 'TEST', active: false },
    },
    authListeners: [],
    lastConsentAt: null,
    progressRows: {},
    progressUpserts: [],
    scoreInserts: [],
    failSync: Boolean(cfg.failSync),
  };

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
      update: function (obj) { mode = 'update'; payload = obj; return builder; },
      insert: function (obj) { mode = 'insert'; payload = obj; return builder; },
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
          return Promise.resolve({ data: payload, error: null }).then(resolve, reject);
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
              state.roster[2].claimed_by = 'uuid-teacher-test';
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
