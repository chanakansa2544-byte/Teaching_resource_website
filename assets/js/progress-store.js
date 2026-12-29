/* ==========================================================================
   NetLab 21900-1005 — Progress Store & Supabase Sync (v3.0.0)
   Local cache keys: 'netlab-progress-v1' + 'netlab-progress-owner'
   Debounced upsert to public.progress + worksheet insert to public.scores
   Teacher Auth facade is backed by NetLab.auth.isTeacher() (RBAC)
   Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};
  var STORAGE_KEY = 'netlab-progress-v1';
  var OWNER_KEY = 'netlab-progress-owner';
  var PENDING_SCORES_KEY = 'netlab-pending-scores';
  var MAX_PENDING_SCORES = 50;
  var SCHEMA_VERSION = 1;
  var TOTAL_WEEKS = 17;
  var SYNC_DEBOUNCE_MS = 1200;
  var SCORE_DEDUPE_MS = 10000;

  var syncTimer = null;
  var syncDirty = false;
  var syncStatus = 'idle'; // 'idle' | 'syncing' | 'synced' | 'offline' | 'error'
  var syncListeners = [];
  var syncGeneration = 0;
  var hydratedUserId = null;
  var hydratePromise = null;
  var hydratePromiseUserId = null;
  var pendingMerge = null;
  var pendingScores = [];
  var lastScoreSubmission = null;
  var mergeBaseDirty = false;

  // Legacy PIN state removed in v3.0.0 — teacher state comes from NetLab.auth.role

  function padWeek(n) {
    return 'w' + (n < 10 ? '0' + n : String(n));
  }

  function getAllWeekIds() {
    var ids = [];
    for (var i = 1; i <= TOTAL_WEEKS; i++) {
      ids.push(padWeek(i));
    }
    return ids;
  }

  function createEmptyLesson() {
    return {
      slidesRead: false,
      slideVisits: [],
      lastSlide: 0,
      studyRead: false,
      worksheetChecked: false,
      worksheetPassed: false,
      lastScore: null,
      checklist: {},
      manualOverride: null
    };
  }

  function normalizeLesson(raw) {
    var base = createEmptyLesson();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return base;
    }
    base.slidesRead = Boolean(raw.slidesRead);
    if (Array.isArray(raw.slideVisits)) {
      base.slideVisits = raw.slideVisits.filter(function (n, i, all) {
        return Number.isInteger(n) && n >= 0 && n < 500 && all.indexOf(n) === i;
      });
    }
    if (Number.isInteger(raw.lastSlide) && raw.lastSlide >= 0 && raw.lastSlide < 500) {
      base.lastSlide = raw.lastSlide;
    }
    base.studyRead = Boolean(raw.studyRead);
    base.worksheetChecked = Boolean(raw.worksheetChecked);
    base.worksheetPassed = Boolean(raw.worksheetPassed);

    if (
      raw.lastScore &&
      typeof raw.lastScore === 'object' &&
      !Array.isArray(raw.lastScore) &&
      typeof raw.lastScore.earned === 'number' &&
      typeof raw.lastScore.total === 'number'
    ) {
      var earned = Number(raw.lastScore.earned) || 0;
      var total = Number(raw.lastScore.total) || 0;
      var pct = typeof raw.lastScore.pct === 'number'
        ? raw.lastScore.pct
        : (total > 0 ? Math.round((earned / total) * 100) : 0);
      base.lastScore = { earned: earned, total: total, pct: pct };
    }

    if (raw.checklist && typeof raw.checklist === 'object' && !Array.isArray(raw.checklist)) {
      var cleanChecklist = {};
      var keys = Object.keys(raw.checklist);
      for (var i = 0; i < keys.length; i++) {
        if (raw.checklist[keys[i]] === true) {
          cleanChecklist[keys[i]] = true;
        }
      }
      base.checklist = cleanChecklist;
    }

    if (raw.manualOverride === true || raw.manualOverride === false) {
      base.manualOverride = raw.manualOverride;
    } else {
      base.manualOverride = null;
    }

    return base;
  }

  function createDefaultState() {
    return {
      version: SCHEMA_VERSION,
      lessons: {},
      flashcards: {},
      lastActivity: null
    };
  }

  function cloneState(parsed) {
    var clean = createDefaultState();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return clean;
    }
    if (parsed.lastActivity && /^w(0[1-9]|1[0-7])$/.test(parsed.lastActivity.unitId) &&
      ['slides', 'study', 'lab', 'practice'].indexOf(parsed.lastActivity.mode) >= 0) {
      clean.lastActivity = { unitId: parsed.lastActivity.unitId, mode: parsed.lastActivity.mode };
    }

    if (parsed.lessons && typeof parsed.lessons === 'object' && !Array.isArray(parsed.lessons)) {
      var lKeys = Object.keys(parsed.lessons);
      for (var i = 0; i < lKeys.length; i++) {
        var wk = lKeys[i];
        if (/^w(0[1-9]|1[0-7])$/.test(wk)) {
          clean.lessons[wk] = normalizeLesson(parsed.lessons[wk]);
        }
      }
    }

    if (parsed.flashcards && typeof parsed.flashcards === 'object' && !Array.isArray(parsed.flashcards)) {
      var fKeys = Object.keys(parsed.flashcards);
      for (var j = 0; j < fKeys.length; j++) {
        var tid = fKeys[j];
        var st = parsed.flashcards[tid];
        if (st === 'mastered' || st === 'review') {
          clean.flashcards[tid] = st;
        }
      }
    }

    return clean;
  }

  function isTeacherSession() {
    if (NetLab.auth && typeof NetLab.auth.isTeacher === 'function') {
      return Boolean(NetLab.auth.isTeacher());
    }
    return Boolean(NetLab.auth && NetLab.auth.user && NetLab.auth.role === 'teacher');
  }

  function purgeLocalProgressStorage() {
    try {
      if (global.localStorage) {
        global.localStorage.removeItem(STORAGE_KEY);
        global.localStorage.removeItem(OWNER_KEY);
        global.localStorage.removeItem(PENDING_SCORES_KEY);
      }
    } catch (e) {
      /* ignore storage errors */
    }
  }

  function getState() {
    if (isTeacherSession()) {
      return createDefaultState();
    }
    try {
      if (!global.localStorage) return createDefaultState();
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      var parsed = JSON.parse(raw);
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed) ||
        parsed.version !== SCHEMA_VERSION ||
        !parsed.lessons ||
        typeof parsed.lessons !== 'object' ||
        Array.isArray(parsed.lessons)
      ) {
        return createDefaultState();
      }
      return cloneState(parsed);
    } catch (e) {
      return createDefaultState();
    }
  }

  function setSyncStatus(status, message) {
    syncStatus = status || 'idle';
    var detail = { status: syncStatus, message: message || '' };
    for (var i = 0; i < syncListeners.length; i++) {
      try {
        syncListeners[i](detail);
      } catch (e) {
        /* ignore subscriber errors */
      }
    }
    try {
      global.dispatchEvent(new global.CustomEvent('netlab:sync-status', { detail: detail }));
    } catch (e) {
      /* ignore CustomEvent errors */
    }
  }

  function dispatchEvent(name, detail) {
    try {
      global.dispatchEvent(new global.CustomEvent(name, { detail: detail || {} }));
    } catch (e) {
      /* ignore CustomEvent errors */
    }
  }

  function getCurrentUser() {
    return NetLab.auth && NetLab.auth.user ? NetLab.auth.user : null;
  }

  function readOwner() {
    try {
      return global.localStorage ? global.localStorage.getItem(OWNER_KEY) : null;
    } catch (e) {
      return null;
    }
  }

  function writeOwner(userId) {
    try {
      if (!global.localStorage) return;
      if (userId) {
        global.localStorage.setItem(OWNER_KEY, String(userId));
      } else {
        global.localStorage.removeItem(OWNER_KEY);
      }
    } catch (e) {
      /* ignore storage errors */
    }
  }

  function hasMeaningfulProgress(state) {
    var safe = cloneState(state);
    if (safe.flashcards && Object.keys(safe.flashcards).length > 0) return true;
    var lKeys = Object.keys(safe.lessons || {});
    for (var i = 0; i < lKeys.length; i++) {
      var l = safe.lessons[lKeys[i]];
      if (!l) continue;
      if (
        l.slidesRead ||
        l.studyRead ||
        l.worksheetChecked ||
        l.worksheetPassed ||
        l.manualOverride !== null ||
        l.lastScore !== null ||
        (Array.isArray(l.slideVisits) && l.slideVisits.length > 0) ||
        (l.checklist && Object.keys(l.checklist).length > 0)
      ) {
        return true;
      }
    }
    return false;
  }

  function mergeLesson(remoteL, localL) {
    var r = normalizeLesson(remoteL);
    var l = normalizeLesson(localL);
    var out = createEmptyLesson();
    out.slidesRead = r.slidesRead || l.slidesRead;
    out.studyRead = r.studyRead || l.studyRead;
    out.worksheetChecked = r.worksheetChecked || l.worksheetChecked;
    out.worksheetPassed = r.worksheetPassed || l.worksheetPassed;

    var visits = r.slideVisits.concat(l.slideVisits).filter(function (n, idx, all) {
      return Number.isInteger(n) && n >= 0 && n < 500 && all.indexOf(n) === idx;
    });
    visits.sort(function (a, b) { return a - b; });
    out.slideVisits = visits;
    out.lastSlide = Math.max(r.lastSlide || 0, l.lastSlide || 0);

    var checklist = {};
    var rk = Object.keys(r.checklist);
    for (var i = 0; i < rk.length; i++) {
      if (r.checklist[rk[i]] === true) checklist[rk[i]] = true;
    }
    var lk = Object.keys(l.checklist);
    for (var j = 0; j < lk.length; j++) {
      if (l.checklist[lk[j]] === true) checklist[lk[j]] = true;
    }
    out.checklist = checklist;

    out.manualOverride = r.manualOverride !== null ? r.manualOverride : l.manualOverride;

    if (r.lastScore && l.lastScore) {
      out.lastScore = l.lastScore.pct > r.lastScore.pct ? l.lastScore : r.lastScore;
    } else {
      out.lastScore = r.lastScore || l.lastScore || null;
    }
    return out;
  }

  function mergeProgressStates(remoteState, localState) {
    var r = cloneState(remoteState);
    var l = cloneState(localState);
    var merged = createDefaultState();
    merged.lastActivity = r.lastActivity || l.lastActivity || null;

    var ids = {};
    Object.keys(r.lessons).forEach(function (k) { ids[k] = true; });
    Object.keys(l.lessons).forEach(function (k) { ids[k] = true; });
    Object.keys(ids).forEach(function (wk) {
      merged.lessons[wk] = mergeLesson(r.lessons[wk], l.lessons[wk]);
    });

    var fIds = {};
    Object.keys(r.flashcards).forEach(function (k) { fIds[k] = true; });
    Object.keys(l.flashcards).forEach(function (k) { fIds[k] = true; });
    Object.keys(fIds).forEach(function (tid) {
      var rv = r.flashcards[tid];
      var lv = l.flashcards[tid];
      if (rv === 'mastered' || lv === 'mastered') merged.flashcards[tid] = 'mastered';
      else if (rv === 'review' || lv === 'review') merged.flashcards[tid] = 'review';
    });

    return merged;
  }

  function readPersistedPendingScores(expectedUserId) {
    if (!expectedUserId || !global.localStorage) return [];
    try {
      var raw = global.localStorage.getItem(PENDING_SCORES_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || parsed.owner !== String(expectedUserId) || !Array.isArray(parsed.items)) {
        global.localStorage.removeItem(PENDING_SCORES_KEY);
        return [];
      }
      var clean = [];
      for (var i = 0; i < parsed.items.length && clean.length < MAX_PENDING_SCORES; i++) {
        var it = parsed.items[i];
        if (!it || typeof it !== 'object') continue;
        var wk = String(it.week || '');
        var sc = Number(it.score);
        var mx = Number(it.maxScore);
        if (!/^w(0[1-9]|1[0-8])$/.test(wk)) continue;
        if (!Number.isFinite(sc) || !Number.isFinite(mx) || mx <= 0 || mx > 100 || sc < 0 || sc > mx) continue;
        clean.push({
          userId: String(expectedUserId),
          week: wk,
          score: sc,
          maxScore: mx
        });
      }
      return clean;
    } catch (e) {
      try {
        if (global.localStorage) global.localStorage.removeItem(PENDING_SCORES_KEY);
      } catch (err2) {
        /* ignore */
      }
      return [];
    }
  }

  function writePersistedPendingScores(userId, items) {
    try {
      if (!global.localStorage) return;
      if (!userId || !Array.isArray(items) || items.length === 0) {
        global.localStorage.removeItem(PENDING_SCORES_KEY);
        return;
      }
      var clean = [];
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (!it || String(it.userId || '') !== String(userId)) continue;
        clean.push({
          week: String(it.week || ''),
          score: Number(it.score),
          maxScore: Number(it.maxScore)
        });
      }
      if (clean.length === 0) {
        global.localStorage.removeItem(PENDING_SCORES_KEY);
        return;
      }
      if (clean.length > MAX_PENDING_SCORES) {
        clean = clean.slice(clean.length - MAX_PENDING_SCORES);
      }
      global.localStorage.setItem(PENDING_SCORES_KEY, JSON.stringify({
        owner: String(userId),
        items: clean
      }));
    } catch (e) {
      /* ignore storage errors */
    }
  }

  function mergePendingQueues(userId, memQueue, diskQueue) {
    var combined = [];
    var seen = Object.create(null);
    var sources = [diskQueue || [], memQueue || []];
    for (var s = 0; s < sources.length; s++) {
      var list = sources[s];
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        if (!it || String(it.userId || '') !== String(userId)) continue;
        var sig = it.week + '|' + it.score + '|' + it.maxScore;
        if (seen[sig]) continue;
        seen[sig] = true;
        combined.push({
          userId: String(userId),
          week: it.week,
          score: it.score,
          maxScore: it.maxScore
        });
      }
    }
    if (combined.length > MAX_PENDING_SCORES) {
      combined = combined.slice(combined.length - MAX_PENDING_SCORES);
    }
    return combined;
  }

  function enqueuePendingScore(userId, week, score, maxScore) {
    if (!userId) return;
    var diskQueue = readPersistedPendingScores(userId);
    pendingScores = mergePendingQueues(userId, pendingScores, diskQueue);
    var sig = week + '|' + score + '|' + maxScore;
    var exists = pendingScores.some(function (it) {
      return (it.week + '|' + it.score + '|' + it.maxScore) === sig;
    });
    if (!exists) {
      pendingScores.push({ userId: String(userId), week: week, score: score, maxScore: maxScore });
      if (pendingScores.length > MAX_PENDING_SCORES) {
        pendingScores = pendingScores.slice(pendingScores.length - MAX_PENDING_SCORES);
      }
    }
    writePersistedPendingScores(userId, pendingScores);
  }

  function cancelPendingSync() {
    syncGeneration++;
    if (syncTimer) {
      global.clearTimeout(syncTimer);
      syncTimer = null;
    }
    syncDirty = false;
    pendingMerge = null;
    pendingScores = [];
    try {
      if (global.localStorage) {
        global.localStorage.removeItem(PENDING_SCORES_KEY);
      }
    } catch (e) {
      /* ignore storage errors */
    }
    lastScoreSubmission = null;
    mergeBaseDirty = false;
    hydratedUserId = null;
    hydratePromise = null;
    hydratePromiseUserId = null;
    syncStatus = 'idle';
  }

  async function upsertRemoteProgress(stateSnapshot) {
    if (isTeacherSession()) return false;
    var user = getCurrentUser();
    var db = NetLab.db;
    if (!user || !db || typeof db.from !== 'function') return false;
    if (hydratedUserId !== user.id || pendingMerge) return false;
    var reqUserId = user.id;
    var reqGen = syncGeneration;
    if (global.navigator && global.navigator.onLine === false) {
      syncDirty = true;
      setSyncStatus('offline', 'ออฟไลน์: บันทึกไว้ในเครื่องแล้ว จะซิงก์เมื่อกลับมาออนไลน์');
      return false;
    }
    setSyncStatus('syncing', 'กำลังซิงก์ความก้าวหน้า...');
    try {
      var safe = cloneState(stateSnapshot || getState());
      var res = await db
        .from('progress')
        .upsert(
          {
            user_id: reqUserId,
            data: safe,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'user_id' }
        );
      var activeUser = getCurrentUser();
      if (reqGen !== syncGeneration || !activeUser || activeUser.id !== reqUserId) return false;
      if (res && res.error) {
        syncDirty = true;
        setSyncStatus('error', 'ซิงก์ความก้าวหน้าไม่สำเร็จชั่วคราว (ข้อมูลยังอยู่ในเครื่องและจะลองใหม่)');
        return false;
      }
      syncDirty = false;
      setSyncStatus('synced', '');
      if (pendingScores.length > 0) {
        flushPendingScores();
      }
      return true;
    } catch (e) {
      var activeUserErr = getCurrentUser();
      if (reqGen !== syncGeneration || !activeUserErr || activeUserErr.id !== reqUserId) return false;
      syncDirty = true;
      setSyncStatus('error', 'ซิงก์ความก้าวหน้าไม่สำเร็จชั่วคราว (ข้อมูลยังอยู่ในเครื่องและจะลองใหม่)');
      return false;
    }
  }

  function scheduleRemoteSync(stateSnapshot) {
    if (isTeacherSession()) return;
    var user = getCurrentUser();
    if (!user || !NetLab.db) return;
    // CRITICAL (shared-PC safety): never upload before hydration finishes or while merge prompt is open
    if (hydratedUserId !== user.id || pendingMerge) return;
    syncDirty = true;
    if (syncTimer) {
      global.clearTimeout(syncTimer);
    }
    syncTimer = global.setTimeout(function () {
      syncTimer = null;
      upsertRemoteProgress(stateSnapshot);
    }, SYNC_DEBOUNCE_MS);
  }

  async function syncNow() {
    if (syncTimer) {
      global.clearTimeout(syncTimer);
      syncTimer = null;
    }
    if (isTeacherSession()) return false;
    var user = getCurrentUser();
    if (!user || !NetLab.db) return false;
    if (hydratedUserId !== user.id || pendingMerge) return false;
    return upsertRemoteProgress(getState());
  }

  async function hydrateFromRemote() {
    if (isTeacherSession()) {
      cancelPendingSync();
      purgeLocalProgressStorage();
      setSyncStatus('idle', '');
      return createDefaultState();
    }
    var user = getCurrentUser();
    var db = NetLab.db;
    if (!user || !db || typeof db.from !== 'function') return null;
    if (hydratedUserId === user.id) return getState();
    if (hydratePromise && hydratePromiseUserId === user.id) return hydratePromise;

    var reqUserId = user.id;
    var reqGen = syncGeneration;
    hydratePromiseUserId = reqUserId;

    var run = (async function () {
      var localOwner = readOwner();
      // Shared-PC safety: NEVER offer or display another user's owned localStorage cache
      if (localOwner && localOwner !== reqUserId) {
        try {
          if (global.localStorage) {
            global.localStorage.removeItem(STORAGE_KEY);
            global.localStorage.removeItem(OWNER_KEY);
            global.localStorage.removeItem(PENDING_SCORES_KEY);
          }
        } catch (e) {
          /* ignore storage errors */
        }
        localOwner = null;
      }
      var localState = getState();
      var hadUnsyncedOwnEdits = Boolean(localOwner === reqUserId && syncDirty && hasMeaningfulProgress(localState));
      var remoteState = createDefaultState();
      var hasRemote = false;

      try {
        var res = await db
          .from('progress')
          .select('data, updated_at')
          .eq('user_id', reqUserId)
          .maybeSingle();
        var activeUser = getCurrentUser();
        if (reqGen !== syncGeneration || !activeUser || activeUser.id !== reqUserId) return null;
        if (res && res.error) {
          setSyncStatus('error', 'ไม่สามารถโหลดความก้าวหน้าจากเซิร์ฟเวอร์ได้ในขณะนี้');
          return createDefaultState();
        }
        if (res && res.data && res.data.data) {
          remoteState = cloneState(res.data.data);
          hasRemote = hasMeaningfulProgress(remoteState);
        }
      } catch (e) {
        var activeUserErr = getCurrentUser();
        if (reqGen !== syncGeneration || !activeUserErr || activeUserErr.id !== reqUserId) return null;
        setSyncStatus('error', 'ไม่สามารถโหลดความก้าวหน้าจากเซิร์ฟเวอร์ได้ในขณะนี้');
        return createDefaultState();
      }

      hydratedUserId = reqUserId;

      // Only prompt for merge when local cache is unowned legacy v2.x data
      if (hasMeaningfulProgress(localState) && !localOwner) {
        pendingMerge = {
          userId: reqUserId,
          localState: localState,
          remoteState: remoteState
        };
        mergeBaseDirty = false;
        saveState(remoteState, { skipRemote: true, skipOwner: true });
        dispatchEvent('netlab:progress-merge-needed', {
          hasRemote: hasRemote
        });
        return remoteState;
      }

      if (hasRemote) {
        if (hadUnsyncedOwnEdits) {
          var combined = mergeProgressStates(remoteState, localState);
          saveState(combined, { skipRemote: true });
          writeOwner(reqUserId);
          syncDirty = true;
          scheduleRemoteSync(combined);
          dispatchEvent('netlab:progress-synced', { source: 'merged' });
          flushPendingScores();
          return combined;
        }
        saveState(remoteState, { skipRemote: true });
        writeOwner(reqUserId);
        dispatchEvent('netlab:progress-synced', { source: 'remote' });
        flushPendingScores();
        return remoteState;
      }

      writeOwner(reqUserId);
      if (hadUnsyncedOwnEdits) {
        scheduleRemoteSync(localState);
      }
      flushPendingScores();
      return localState;
    })();

    hydratePromise = run;
    try {
      return await run;
    } finally {
      if (hydratePromise === run) {
        hydratePromise = null;
        hydratePromiseUserId = null;
      }
    }
  }

  async function resolvePendingMerge(shouldMerge) {
    if (isTeacherSession()) {
      pendingMerge = null;
      mergeBaseDirty = false;
      return createDefaultState();
    }
    if (!pendingMerge) return getState();
    var user = getCurrentUser();
    var ctx = pendingMerge;
    var hadEditsDuringBanner = mergeBaseDirty;
    pendingMerge = null;
    mergeBaseDirty = false;

    var current = getState();
    var baseRemote = (hadEditsDuringBanner && hasMeaningfulProgress(current)) ? current : ctx.remoteState;
    var nextState = shouldMerge
      ? mergeProgressStates(baseRemote, ctx.localState)
      : cloneState(baseRemote);

    saveState(nextState, { skipRemote: true });
    if (user && user.id) {
      writeOwner(user.id);
    }

    if (shouldMerge || hadEditsDuringBanner) {
      await upsertRemoteProgress(nextState);
    }
    flushPendingScores();
    dispatchEvent('netlab:progress-synced', {
      source: shouldMerge ? 'merged' : 'remote'
    });
    return nextState;
  }

  async function flushPendingScores() {
    if (isTeacherSession()) return false;
    var user = getCurrentUser();
    var db = NetLab.db;
    if (!user || !db || typeof db.from !== 'function') return;
    var reqUserId = user.id;
    var diskQueue = readPersistedPendingScores(reqUserId);
    pendingScores = mergePendingQueues(reqUserId, pendingScores, diskQueue);
    if (pendingScores.length === 0) return;
    if (global.navigator && global.navigator.onLine === false) return;
    var reqGen = syncGeneration;
    var queue = pendingScores.slice();
    var remaining = [];
    for (var i = 0; i < queue.length; i++) {
      var item = queue[i];
      if (!item || item.userId !== reqUserId) continue;
      try {
        var res = await db.from('scores').insert({
          week: item.week,
          kind: 'worksheet',
          score: item.score,
          max_score: item.maxScore
        });
        if (reqGen !== syncGeneration) return;
        if (res && res.error) {
          remaining.push(item);
        }
      } catch (e) {
        if (reqGen !== syncGeneration) return;
        remaining.push(item);
      }
    }
    var activeUserAfter = getCurrentUser();
    if (reqGen !== syncGeneration || !activeUserAfter || activeUserAfter.id !== reqUserId) return;
    pendingScores = mergePendingQueues(reqUserId, remaining, []);
    writePersistedPendingScores(reqUserId, pendingScores);
  }

  async function submitWorksheetScore(unitId, earned, total) {
    if (isTeacherSession()) return false;
    var user = getCurrentUser();
    var db = NetLab.db;
    if (!user || !db || typeof db.from !== 'function') return false;
    var week = String(unitId || '');
    var score = Number(earned);
    var maxScore = Number(total);
    if (!/^w(0[1-9]|1[0-8])$/.test(week)) return false;
    if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0 || score < 0 || score > maxScore) {
      return false;
    }
    var nowMs = Date.now();
    var dedupeKey = user.id + '|' + week + '|' + score + '|' + maxScore;
    if (lastScoreSubmission && lastScoreSubmission.key === dedupeKey && (nowMs - lastScoreSubmission.ts) < SCORE_DEDUPE_MS) {
      return false;
    }
    lastScoreSubmission = { key: dedupeKey, ts: nowMs };
    var reqGen = syncGeneration;
    if (global.navigator && global.navigator.onLine === false) {
      enqueuePendingScore(user.id, week, score, maxScore);
      setSyncStatus('offline', 'ออฟไลน์: บันทึกคะแนนใบงานรอซิงก์เมื่อกลับมาออนไลน์');
      return false;
    }
    try {
      // NEVER send user_id from client — PostgreSQL default auth.uid() & RLS enforce owner
      var res = await db.from('scores').insert({
        week: week,
        kind: 'worksheet',
        score: score,
        max_score: maxScore
      });
      if (reqGen !== syncGeneration) return false;
      if (res && res.error) {
        enqueuePendingScore(user.id, week, score, maxScore);
        setSyncStatus('error', 'บันทึกคะแนนใบงานขึ้นระบบไม่สำเร็จชั่วคราว (จะลองส่งใหม่อัตโนมัติ)');
        return false;
      }
      return true;
    } catch (e) {
      if (reqGen !== syncGeneration) return false;
      enqueuePendingScore(user.id, week, score, maxScore);
      setSyncStatus('error', 'บันทึกคะแนนใบงานขึ้นระบบไม่สำเร็จชั่วคราว (จะลองส่งใหม่อัตโนมัติ)');
      return false;
    }
  }

  function saveState(state, opts) {
    if (isTeacherSession()) {
      return createDefaultState();
    }
    var safe = cloneState(state);
    var user = getCurrentUser();
    var isOwnedAndReady = Boolean(user && user.id && hydratedUserId === user.id && !pendingMerge);
    if (pendingMerge && (!opts || !opts.skipRemote)) {
      mergeBaseDirty = true;
    }
    if ((!opts || !opts.skipRemote) && user && user.id && !pendingMerge && hydratedUserId !== user.id && readOwner() === user.id) {
      syncDirty = true;
    }
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
        if (isOwnedAndReady && (!opts || !opts.skipOwner)) {
          global.localStorage.setItem(OWNER_KEY, String(user.id));
        }
      }
    } catch (e) {
      /* Ignore storage quota or private mode errors */
    }
    if (!opts || !opts.skipRemote) {
      scheduleRemoteSync(safe);
    }
    return safe;
  }

  function ensureLesson(state, unitId) {
    if (!/^w(0[1-9]|1[0-7])$/.test(String(unitId || ''))) {
      return null;
    }
    if (!state.lessons[unitId]) {
      state.lessons[unitId] = createEmptyLesson();
    } else {
      state.lessons[unitId] = normalizeLesson(state.lessons[unitId]);
    }
    return state.lessons[unitId];
  }

  function markSlideVisited(unitId, index) {
    if (isTeacherSession()) return createEmptyLesson();
    var state = getState();
    var lesson = ensureLesson(state, unitId);
    if (!lesson) return null;
    lesson.slidesRead = true;
    if (Number.isInteger(index) && index >= 0 && index < 500) {
      if (lesson.slideVisits.indexOf(index) < 0) lesson.slideVisits.push(index);
      lesson.lastSlide = index;
    }
    saveState(state);
    return lesson;
  }

  function setLastActivity(unitId, mode) {
    if (isTeacherSession()) return;
    if (!/^w(0[1-9]|1[0-7])$/.test(unitId) ||
      ['slides', 'study', 'lab', 'practice'].indexOf(mode) < 0) return;
    var state = getState();
    state.lastActivity = { unitId: unitId, mode: mode };
    saveState(state);
  }

  function markStudyVisited(unitId) {
    if (isTeacherSession()) return createEmptyLesson();
    var state = getState();
    var lesson = ensureLesson(state, unitId);
    if (!lesson) return null;
    lesson.studyRead = true;
    saveState(state);
    return lesson;
  }

  function recordWorksheetResult(unitId, earned, total) {
    if (isTeacherSession()) return createEmptyLesson();
    var state = getState();
    var lesson = ensureLesson(state, unitId);
    if (!lesson) return null;
    var numTotal = Math.max(0, Number(total) || 0);
    var numEarned = Math.max(0, Number(earned) || 0);
    if (numTotal > 0 && numEarned > numTotal) {
      numEarned = numTotal;
    }
    var pct = numTotal > 0 ? Math.round((numEarned / numTotal) * 100) : 0;
    lesson.studyRead = true;
    lesson.worksheetChecked = true;
    lesson.lastScore = {
      earned: numEarned,
      total: numTotal,
      pct: pct
    };
    lesson.worksheetPassed = numTotal > 0 && pct >= 70;
    saveState(state);
    submitWorksheetScore(unitId, numEarned, numTotal);
    return lesson;
  }

  function clearWorksheetResult(unitId) {
    if (isTeacherSession()) return createEmptyLesson();
    var state = getState();
    var lesson = ensureLesson(state, unitId);
    if (!lesson) return null;
    lesson.worksheetChecked = false;
    lesson.worksheetPassed = false;
    lesson.lastScore = null;
    lastScoreSubmission = null;
    saveState(state);
    return lesson;
  }

  function toggleChecklistStep(unitId, stepId, checked) {
    if (isTeacherSession()) return getUnitChecklistSummary(unitId);
    var state = getState();
    var lesson = ensureLesson(state, unitId);
    if (!lesson || !stepId) return null;
    if (checked) {
      lesson.checklist[String(stepId)] = true;
    } else {
      delete lesson.checklist[String(stepId)];
    }
    saveState(state);
    return getUnitChecklistSummary(unitId);
  }

  function resetUnitChecklist(unitId) {
    if (isTeacherSession()) return getUnitChecklistSummary(unitId);
    var state = getState();
    var lesson = ensureLesson(state, unitId);
    if (!lesson) return null;
    lesson.checklist = {};
    saveState(state);
    return getUnitChecklistSummary(unitId);
  }

  function getUnitChecklistSummary(unitId) {
    var practices = NetLab.LAB_PRACTICES || {};
    var practice = practices[unitId];
    var steps = practice && Array.isArray(practice.steps) ? practice.steps : [];
    var total = steps.length;
    if (isTeacherSession()) {
      return {
        done: 0,
        total: total,
        pct: 0,
        allDone: false
      };
    }
    var state = getState();
    var lesson = state.lessons[unitId] ? normalizeLesson(state.lessons[unitId]) : createEmptyLesson();
    var done = 0;
    for (var i = 0; i < total; i++) {
      var sid = steps[i] && steps[i].id;
      if (sid && lesson.checklist[sid] === true) {
        done += 1;
      }
    }
    var pct = total > 0 ? Math.round((done / total) * 100) : 0;
    var allDone = Boolean(total > 0 && done === total);
    return {
      done: done,
      total: total,
      pct: pct,
      allDone: allDone
    };
  }

  function isLessonComplete(unitId) {
    if (isTeacherSession()) return false;
    if (!/^w(0[1-9]|1[0-7])$/.test(String(unitId || ''))) {
      return false;
    }
    var state = getState();
    var lesson = state.lessons[unitId] ? normalizeLesson(state.lessons[unitId]) : createEmptyLesson();
    if (lesson.manualOverride === true) return true;
    if (lesson.manualOverride === false) return false;
    var checklistSummary = getUnitChecklistSummary(unitId);
    return Boolean(
      lesson.worksheetPassed ||
      (checklistSummary.total > 0 && checklistSummary.allDone)
    );
  }

  function getLessonStatus(unitId) {
    if (isTeacherSession()) return 'not-started';
    if (isLessonComplete(unitId)) return 'complete';
    var state = getState();
    var lesson = state.lessons[unitId] ? normalizeLesson(state.lessons[unitId]) : createEmptyLesson();
    var checklistSummary = getUnitChecklistSummary(unitId);
    if (
      lesson.slidesRead ||
      lesson.studyRead ||
      lesson.worksheetChecked ||
      checklistSummary.done > 0
    ) {
      return 'in-progress';
    }
    return 'not-started';
  }

  function getCourseSummary() {
    if (isTeacherSession()) {
      return {
        completedWeeks: 0,
        totalWeeks: TOTAL_WEEKS,
        pct: 0
      };
    }
    var ids = getAllWeekIds();
    var completedWeeks = 0;
    for (var i = 0; i < ids.length; i++) {
      if (isLessonComplete(ids[i])) {
        completedWeeks += 1;
      }
    }
    return {
      completedWeeks: completedWeeks,
      totalWeeks: TOTAL_WEEKS,
      pct: Math.round((completedWeeks / TOTAL_WEEKS) * 100)
    };
  }

  function setFlashcardStatus(termId, status) {
    if (isTeacherSession()) return null;
    if (!termId) return null;
    var state = getState();
    if (status === 'mastered' || status === 'review') {
      state.flashcards[String(termId)] = status;
    } else {
      delete state.flashcards[String(termId)];
    }
    saveState(state);
    return state.flashcards[String(termId)] || null;
  }

  function getFlashcardStats(totalTerms) {
    var terms = Array.isArray(NetLab.GLOSSARY_TERMS) ? NetLab.GLOSSARY_TERMS : null;
    var total = typeof totalTerms === 'number'
      ? Math.max(0, totalTerms)
      : (terms ? terms.length : 0);
    if (isTeacherSession()) {
      return {
        mastered: 0,
        review: 0,
        unseen: total
      };
    }
    var state = getState();

    var mastered = 0;
    var review = 0;
    if (terms && terms.length > 0) {
      for (var i = 0; i < terms.length; i++) {
        var st = state.flashcards[terms[i].id];
        if (st === 'mastered') mastered += 1;
        else if (st === 'review') review += 1;
      }
    } else {
      var keys = Object.keys(state.flashcards);
      for (var j = 0; j < keys.length; j++) {
        if (state.flashcards[keys[j]] === 'mastered') mastered += 1;
        else if (state.flashcards[keys[j]] === 'review') review += 1;
      }
    }

    var unseen = Math.max(0, total - mastered - review);
    return {
      mastered: mastered,
      review: review,
      unseen: unseen
    };
  }

  function resetFlashcards() {
    if (isTeacherSession()) return true;
    var state = getState();
    state.flashcards = {};
    saveState(state);
    return true;
  }

  /* ======================================================================
     Teacher-Only Mutation API (Gated by NetLab.teacherAuth.isUnlocked())
     ====================================================================== */
  function isTeacherUnlocked() {
    return Boolean(NetLab.teacherAuth && typeof NetLab.teacherAuth.isUnlocked === 'function' && NetLab.teacherAuth.isUnlocked());
  }

  function setManualOverride(unitId, val) {
    if (isTeacherSession() || !isTeacherUnlocked()) return false;
    var state = getState();
    var lesson = ensureLesson(state, unitId);
    if (!lesson) return false;
    if (val === true || val === false) {
      lesson.manualOverride = val;
    } else {
      lesson.manualOverride = null;
    }
    saveState(state);
    return true;
  }

  function markAllComplete() {
    if (isTeacherSession() || !isTeacherUnlocked()) return false;
    var state = getState();
    var ids = getAllWeekIds();
    for (var i = 0; i < ids.length; i++) {
      var lesson = ensureLesson(state, ids[i]);
      if (lesson) {
        lesson.manualOverride = true;
      }
    }
    saveState(state);
    return true;
  }

  function resetAllChecklists() {
    if (isTeacherSession() || !isTeacherUnlocked()) return false;
    var state = getState();
    var ids = getAllWeekIds();
    for (var i = 0; i < ids.length; i++) {
      if (state.lessons[ids[i]]) {
        state.lessons[ids[i]].checklist = {};
      }
    }
    saveState(state);
    return true;
  }

  function resetAllProgress() {
    if (isTeacherSession() || !isTeacherUnlocked()) return false;
    saveState(createDefaultState());
    return true;
  }

  /* ======================================================================
     Teacher Auth Facade (v3.0.0 RBAC — backed by NetLab.auth.role)
     ====================================================================== */
  function dispatchTeacherToggle(unlocked) {
    try {
      global.dispatchEvent(new global.CustomEvent('netlab:teacher-toggle', {
        detail: { unlocked: Boolean(unlocked) }
      }));
    } catch (e) {
      /* Ignore CustomEvent errors in older environments */
    }
  }

  NetLab.teacherAuth = {
    isUnlocked: function () {
      if (NetLab.auth && typeof NetLab.auth.isTeacher === 'function') {
        return Boolean(NetLab.auth.isTeacher());
      }
      return Boolean(NetLab.auth && NetLab.auth.user && NetLab.auth.role === 'teacher');
    },
    unlockWithPin: function () {
      // Legacy PIN authentication was removed in v3.0.0; use Supabase role === 'teacher'.
      return false;
    },
    lock: function () {
      if (NetLab.security && typeof NetLab.security.setTeacherBypass === 'function') {
        NetLab.security.setTeacherBypass(false);
      }
      dispatchTeacherToggle(false);
      return true;
    }
  };

  if (global.addEventListener) {
    global.addEventListener('online', function () {
      if (isTeacherSession()) return;
      var u = getCurrentUser();
      if (!u || !NetLab.db) return;
      if (hydratedUserId !== u.id) {
        hydrateFromRemote().then(function () {
          flushPendingScores();
        });
        return;
      }
      if (syncDirty && !pendingMerge) {
        syncNow();
      }
      flushPendingScores();
    });
    global.addEventListener('pagehide', function () {
      if (isTeacherSession()) return;
      if (syncDirty && getCurrentUser() && NetLab.db && !pendingMerge) {
        syncNow();
      }
    });
    if (global.document && global.document.addEventListener) {
      global.document.addEventListener('visibilitychange', function () {
        if (isTeacherSession()) return;
        if (global.document.visibilityState === 'hidden' && syncDirty && getCurrentUser() && NetLab.db && !pendingMerge) {
          syncNow();
        }
      });
    }
  }

  NetLab.progress = {
    STORAGE_KEY: STORAGE_KEY,
    OWNER_KEY: OWNER_KEY,
    getState: getState,
    setLastActivity: setLastActivity,
    markSlideVisited: markSlideVisited,
    markStudyVisited: markStudyVisited,
    recordWorksheetResult: recordWorksheetResult,
    clearWorksheetResult: clearWorksheetResult,
    toggleChecklistStep: toggleChecklistStep,
    resetUnitChecklist: resetUnitChecklist,
    getUnitChecklistSummary: getUnitChecklistSummary,
    isLessonComplete: isLessonComplete,
    getLessonStatus: getLessonStatus,
    getCourseSummary: getCourseSummary,
    setFlashcardStatus: setFlashcardStatus,
    getFlashcardStats: getFlashcardStats,
    resetFlashcards: resetFlashcards,
    setManualOverride: setManualOverride,
    markAllComplete: markAllComplete,
    resetAllChecklists: resetAllChecklists,
    resetAllProgress: resetAllProgress,
    hydrateFromRemote: hydrateFromRemote,
    resolvePendingMerge: resolvePendingMerge,
    hasPendingMerge: function () { return !isTeacherSession() && Boolean(pendingMerge); },
    cancelPendingSync: cancelPendingSync,
    syncNow: syncNow,
    getSyncStatus: function () { return syncStatus; },
    onSyncChange: function (fn) {
      if (typeof fn !== 'function') return function () {};
      syncListeners.push(fn);
      return function () {
        var idx = syncListeners.indexOf(fn);
        if (idx !== -1) syncListeners.splice(idx, 1);
      };
    }
  };
})(window);
