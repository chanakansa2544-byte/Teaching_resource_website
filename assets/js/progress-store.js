/* ==========================================================================
   NetLab 21900-1005 — Local-Only Progress Store & Teacher Session Auth
   Single localStorage key: 'netlab-progress-v1' (no login, no backend)
   Teacher Auth state is strictly in-memory (resets to locked on reload)
   Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};
  var STORAGE_KEY = 'netlab-progress-v1';
  var SCHEMA_VERSION = 1;
  var TOTAL_WEEKS = 17;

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

  function getState() {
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

  function saveState(state) {
    var safe = cloneState(state);
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
      }
    } catch (e) {
      /* Ignore storage quota or private mode errors */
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
    if (!/^w(0[1-9]|1[0-7])$/.test(unitId) ||
      ['slides', 'study', 'lab', 'practice'].indexOf(mode) < 0) return;
    var state = getState();
    state.lastActivity = { unitId: unitId, mode: mode };
    saveState(state);
  }

  function markStudyVisited(unitId) {
    var state = getState();
    var lesson = ensureLesson(state, unitId);
    if (!lesson) return null;
    lesson.studyRead = true;
    saveState(state);
    return lesson;
  }

  function recordWorksheetResult(unitId, earned, total) {
    var state = getState();
    var lesson = ensureLesson(state, unitId);
    if (!lesson) return null;
    var numEarned = Math.max(0, Number(earned) || 0);
    var numTotal = Math.max(0, Number(total) || 0);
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
    return lesson;
  }

  function clearWorksheetResult(unitId) {
    var state = getState();
    var lesson = ensureLesson(state, unitId);
    if (!lesson) return null;
    lesson.worksheetChecked = false;
    lesson.worksheetPassed = false;
    lesson.lastScore = null;
    saveState(state);
    return lesson;
  }

  function toggleChecklistStep(unitId, stepId, checked) {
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
    var state = getState();
    var terms = Array.isArray(NetLab.GLOSSARY_TERMS) ? NetLab.GLOSSARY_TERMS : null;
    var total = typeof totalTerms === 'number'
      ? Math.max(0, totalTerms)
      : (terms ? terms.length : 0);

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
    if (!isTeacherUnlocked()) return false;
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
    if (!isTeacherUnlocked()) return false;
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
    if (!isTeacherUnlocked()) return false;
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
    if (!isTeacherUnlocked()) return false;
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
      return Boolean(NetLab.auth && NetLab.auth.role === 'teacher');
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

  NetLab.progress = {
    STORAGE_KEY: STORAGE_KEY,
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
    resetAllProgress: resetAllProgress
  };
})(window);
