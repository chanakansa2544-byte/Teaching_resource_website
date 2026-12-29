/* ==========================================================================
   NetLab 21900-1005 — Student Progress & Teacher 17-Week Inspector View
   Route: #/progress and #/progress/<student_code> (plus #/teacher-guide)
   Scope:
     - Student (role === 'student'): Own 17-week progress summary only.
     - Teacher (role === 'teacher'): 17-week Student Progress Inspector
       with class filter, search, and per-student selector.
   Owner: คุณ ชนกันต์ แสงขัติย์ (Chanakan)
   ========================================================================== */
(function (global) {
  'use strict';

  var NetLab = global.NetLab = global.NetLab || {};
  var TOTAL_WEEKS = 17;

  function esc(str) {
    if (NetLab.escapeHtml) return NetLab.escapeHtml(str);
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function icon(name, cls) {
    return NetLab.icons && NetLab.icons.svg ? NetLab.icons.svg(name, cls) : '';
  }

  function padWeek(n) {
    return 'w' + (n < 10 ? '0' + n : String(n));
  }

  function getStatusText(status) {
    if (status === 'complete') {
      return '<span class="badge badge-demo progress-badge is-complete">' + icon('check-circle', 'nl-icon-sm') + '<span>✓ เรียนแล้ว</span></span>';
    }
    if (status === 'in-progress') {
      return '<span class="badge badge-primary progress-badge is-progress">' + icon('clock', 'nl-icon-sm') + '<span>กำลังเรียน</span></span>';
    }
    return '<span class="badge progress-badge"><span>ยังไม่เริ่ม</span></span>';
  }

  function formatThaiDateTime(iso) {
    if (!iso) return '-';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '-';
    try {
      return d.toLocaleString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return d.toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  function renderStudentProgressView(container, meta, ctx) {
    document.title = 'ความก้าวหน้าการเรียน | ' + meta.code + ' ' + meta.titleTh;
    var signal = ctx && ctx.signal ? ctx.signal : null;

    var weeks = Array.isArray(NetLab.WEEKS) ? NetLab.WEEKS : [];
    var termsCount = Array.isArray(NetLab.GLOSSARY_TERMS) ? NetLab.GLOSSARY_TERMS.length : 48;
    var summary = NetLab.progress && typeof NetLab.progress.getCourseSummary === 'function'
      ? NetLab.progress.getCourseSummary()
      : { completedWeeks: 0, totalWeeks: 17, pct: 0 };
    var flashStats = NetLab.progress && typeof NetLab.progress.getFlashcardStats === 'function'
      ? NetLab.progress.getFlashcardStats(termsCount)
      : { mastered: 0, review: 0, unseen: termsCount };
    var fullState = NetLab.progress && typeof NetLab.progress.getState === 'function'
      ? NetLab.progress.getState()
      : { lessons: {} };

    var progressRowsHtml = weeks
      .map(function (w) {
        var wkId = w.demoUnitId || padWeek(w.week);
        var lesson = (fullState.lessons && fullState.lessons[wkId]) || {};
        var checklistSum = NetLab.progress && typeof NetLab.progress.getUnitChecklistSummary === 'function'
          ? NetLab.progress.getUnitChecklistSummary(wkId)
          : { done: 0, total: 0, pct: 0 };
        var status = NetLab.progress && typeof NetLab.progress.getLessonStatus === 'function'
          ? NetLab.progress.getLessonStatus(wkId)
          : 'not-started';

        var scoreText = lesson.lastScore
          ? lesson.lastScore.earned + ' / ' + lesson.lastScore.total + ' (' + lesson.lastScore.pct + '%)'
          : 'ยังไม่ตรวจ';

        return (
          '<tr data-testid="progress-row-' + esc(wkId) + '">' +
          '  <td class="mono"><strong>ส.' + esc(w.week) + '</strong></td>' +
          '  <td><a href="#/unit/' + esc(wkId) + '/slides">' + esc(w.title) + '</a></td>' +
          '  <td class="mono" data-testid="student-pre-' + esc(wkId) + '"><a href="#/unit/' + esc(wkId) + '/pretest" class="table-inline-link">ทำก่อนเรียน</a></td>' +
          '  <td>' + (lesson.slidesRead ? 'อ่านแล้ว' : '—') + '</td>' +
          '  <td>' + (lesson.studyRead ? 'อ่านแล้ว' : '—') + '</td>' +
          '  <td class="mono">' + esc(scoreText) + '</td>' +
          '  <td class="mono">' + checklistSum.done + ' / ' + checklistSum.total + '</td>' +
          '  <td class="mono" data-testid="student-post-' + esc(wkId) + '"><a href="#/unit/' + esc(wkId) + '/posttest" class="table-inline-link">ทำหลังเรียน</a></td>' +
          '  <td class="mono" data-testid="student-gain-' + esc(wkId) + '">—</td>' +
          '  <td>' + getStatusText(status) + '</td>' +
          '</tr>'
        );
      })
      .join('');

    container.innerHTML =
      '<div class="container teacher-guide-panel" id="progress-root" data-testid="progress-panel">' +
      '  <section class="page-header-card">' +
      '    <span class="badge badge-primary">' + icon('award', 'nl-icon-sm') + '<span>ซิงก์ความก้าวหน้ากับบัญชีของคุณ</span></span>' +
      '    <h1 class="page-title" style="margin-top: 10px;">ความก้าวหน้าการเรียนของฉัน</h1>' +
      '    <p class="section-subtitle">ติดตามผลสอบก่อนเรียน–หลังเรียน (10 ข้อ/สัปดาห์) การเปิดอ่านสไลด์ ใบเนื้อหา คะแนนใบงาน และ Checklist ปฏิบัติการครบทั้ง 17 สัปดาห์ของรายวิชา 21900-1005</p>' +
      '    <div class="local-notice-banner" data-testid="local-only-notice">' +
      icon('info', 'nl-icon-sm') +
      '      <span>บันทึกความก้าวหน้า คะแนนใบงาน และคะแนนสอบก่อน–หลังเรียนผูกกับบัญชีของคุณผ่าน Supabase (ซิงก์ข้ามอุปกรณ์อัตโนมัติ)</span>' +
      '    </div>' +
      '  </section>' +

      '  <section class="card">' +
      '    <div class="teacher-summary-head">' +
      '      <div>' +
      '        <h2 class="section-title">สรุปความก้าวหน้าและพัฒนาการทั้ง 17 สัปดาห์</h2>' +
      '        <p class="section-subtitle">บทเรียนจะขึ้นเครื่องหมาย ✓ เรียนแล้ว เมื่อตรวจใบงานผ่าน &ge; 70% หรือผ่านการตรวจสอบ Checklist ปฏิบัติการครบ 100% — และเทียบคะแนนก่อนเรียนกับหลังเรียนรายสัปดาห์</p>' +
      '      </div>' +
      '      <div class="teacher-meter-box">' +
      '        <div class="teacher-meter-value mono" data-testid="course-completion-meter">' + summary.completedWeeks + ' / ' + summary.totalWeeks + ' สัปดาห์ (' + summary.pct + '%)</div>' +
      '        <div class="practice-progress-track" aria-hidden="true"><div class="practice-progress-fill" style="width: ' + summary.pct + '%;"></div></div>' +
      '        <div id="student-prepost-summary" class="mono" style="font-size: var(--text-xs); color: var(--ink-muted);">สอบก่อนเรียน: — / 17 • สอบหลังเรียน: — / 17</div>' +
      '        <div style="font-size: var(--text-xs); color: var(--ink-muted);">Flashcards: จำได้แล้ว ' + flashStats.mastered + ' • ทบทวน ' + flashStats.review + ' • ยังไม่ระบุ ' + flashStats.unseen + '</div>' +
      '      </div>' +
      '    </div>' +
      '    <div class="table-scroll" style="margin-top: 16px;">' +
      '      <table class="data-table" data-testid="progress-table">' +
      '        <thead>' +
      '          <tr>' +
      '            <th scope="col">สัปดาห์</th>' +
      '            <th scope="col">หัวข้อบทเรียน</th>' +
      '            <th scope="col">ก่อนเรียน (10)</th>' +
      '            <th scope="col">สไลด์</th>' +
      '            <th scope="col">ใบเนื้อหา</th>' +
      '            <th scope="col">ใบงานล่าสุด</th>' +
      '            <th scope="col">Checklist ปฏิบัติ</th>' +
      '            <th scope="col">หลังเรียน (10)</th>' +
      '            <th scope="col">พัฒนาการ</th>' +
      '            <th scope="col">ผลสรุป</th>' +
      '          </tr>' +
      '        </thead>' +
      '        <tbody>' + progressRowsHtml + '</tbody>' +
      '      </table>' +
      '    </div>' +
      '  </section>' +
      '</div>';

    if (NetLab.db && typeof NetLab.db.rpc === 'function') {
      (async function () {
        try {
          var res = await NetLab.db.rpc('get_weekly_prepost_status', { p_week: null });
          if (signal && signal.aborted) return;
          if (!res || res.error || !res.data) return;
          var subs = Array.isArray(res.data.submissions) ? res.data.submissions : [];
          var preMap = Object.create(null);
          var postMap = Object.create(null);
          for (var i = 0; i < subs.length; i++) {
            var s = subs[i];
            if (!s || !s.week) continue;
            if (s.kind === 'pretest') preMap[s.week] = s;
            if (s.kind === 'posttest') postMap[s.week] = s;
          }
          var preDone = 0;
          var postDone = 0;
          for (var w = 0; w < weeks.length; w++) {
            var wkId = weeks[w].demoUnitId || padWeek(weeks[w].week);
            var pre = preMap[wkId];
            var post = postMap[wkId];
            var preCell = container.querySelector('[data-testid="student-pre-' + wkId + '"]');
            var postCell = container.querySelector('[data-testid="student-post-' + wkId + '"]');
            var gainCell = container.querySelector('[data-testid="student-gain-' + wkId + '"]');
            if (pre) {
              preDone += 1;
              if (preCell) {
                preCell.innerHTML = '<a href="#/unit/' + esc(wkId) + '/pretest" class="table-inline-score"><strong>' + pre.score + '/' + pre.max_score + '</strong></a>';
              }
            }
            if (post) {
              postDone += 1;
              if (postCell) {
                postCell.innerHTML = '<a href="#/unit/' + esc(wkId) + '/posttest" class="table-inline-score"><strong>' + post.score + '/' + post.max_score + '</strong></a>';
              }
            }
            if (pre && post && gainCell) {
              var diff = Number(post.score) - Number(pre.score);
              var cls = diff > 0 ? 'badge-success' : (diff === 0 ? 'badge-primary' : 'badge-amber');
              var txt = diff > 0 ? '+' + diff : String(diff);
              gainCell.innerHTML = '<span class="badge ' + cls + ' mono">' + esc(txt) + '</span>';
            }
          }
          var sumEl = container.querySelector('#student-prepost-summary');
          if (sumEl) {
            sumEl.textContent = 'สอบก่อนเรียน: ' + preDone + ' / ' + weeks.length + ' • สอบหลังเรียน: ' + postDone + ' / ' + weeks.length;
          }
        } catch (e) {
          /* ignore optional pre/post fetch failures */
        }
      })();
    }

    return function () {};
  }

  function renderTeacherProgressView(container, meta, ctx) {
    document.title = 'ความก้าวหน้าการเรียนของนักเรียน | ' + meta.code + ' ' + meta.titleTh;

    var signal = ctx && ctx.signal ? ctx.signal : null;
    var initialCode = String((ctx && ctx.studentCode) || '').trim();
    var weeks = Array.isArray(NetLab.WEEKS) ? NetLab.WEEKS : [];
    var termsCount = Array.isArray(NetLab.GLOSSARY_TERMS) ? NetLab.GLOSSARY_TERMS.length : 48;
    var practices = NetLab.LAB_PRACTICES || {};

    var state = {
      roster: [],
      filterClass: 'all',
      searchQuery: '',
      selectedCode: initialCode,
      studentProgress: null,
      studentScores: [],
      loadingRoster: true,
      loadingDetail: false,
      error: '',
      rosterSeq: 0,
      detailSeq: 0
    };

    container.innerHTML =
      '<div class="container teacher-guide-panel" id="progress-root" data-testid="progress-panel" data-teacher-progress="true">' +
      '  <section class="page-header-card" data-testid="teacher-progress-view">' +
      '    <div class="teacher-progress-head">' +
      '      <div>' +
      '        <span class="badge badge-primary">' + icon('award', 'nl-icon-sm') + '<span>สิทธิ์ผู้สอน • ติดตามความก้าวหน้ารายบุคคล</span></span>' +
      '        <h1 class="page-title" style="margin-top: 10px;">ความก้าวหน้าการเรียนของนักเรียน</h1>' +
      '        <p class="section-subtitle">เลือกห้องเรียนและนักเรียนเพื่อตรวจสอบผลการเปิดอ่านสไลด์ ใบเนื้อหา คะแนนใบงาน และ Checklist ปฏิบัติการครบทั้ง 17 สัปดาห์</p>' +
      '      </div>' +
      '      <div class="teacher-progress-actions">' +
      '        <button type="button" class="btn btn-secondary btn-sm" id="tp-refresh-btn" data-testid="teacher-progress-refresh-btn">' + icon('refresh', 'nl-icon-sm') + '<span>รีเฟรช</span></button>' +
      '        <a href="#/teacher" class="btn btn-ghost btn-sm">' + icon('arrow-left', 'nl-icon-sm') + '<span>กลับแดชบอร์ดครู</span></a>' +
      '      </div>' +
      '    </div>' +
      '    <div class="teacher-progress-controls">' +
      '      <select id="tp-class-select" class="form-input" data-testid="teacher-progress-class-select" aria-label="กรองตามห้องเรียน">' +
      '        <option value="all">กำลังโหลดห้องเรียน...</option>' +
      '      </select>' +
      '      <input id="tp-search-input" class="form-input" data-testid="teacher-progress-search" type="search" placeholder="ค้นหารหัสหรือชื่อนักเรียน..." autocomplete="off" aria-label="ค้นหารหัสหรือชื่อนักเรียน" />' +
      '      <select id="tp-student-select" class="form-input tp-student-select" data-testid="teacher-progress-student-select" aria-label="เลือกนักเรียน">' +
      '        <option value="">กำลังโหลดรายชื่อ...</option>' +
      '      </select>' +
      '    </div>' +
      '  </section>' +
      '  <div id="tp-detail-container"></div>' +
      '</div>';

    var classSelectEl = container.querySelector('#tp-class-select');
    var searchInputEl = container.querySelector('#tp-search-input');
    var studentSelectEl = container.querySelector('#tp-student-select');
    var refreshBtnEl = container.querySelector('#tp-refresh-btn');
    var detailEl = container.querySelector('#tp-detail-container');

    function getDistinctClasses() {
      var map = Object.create(null);
      for (var i = 0; i < state.roster.length; i++) {
        var cls = state.roster[i].class_name;
        if (cls) map[cls] = true;
      }
      return Object.keys(map).sort();
    }

    function getFilteredStudents() {
      var q = state.searchQuery.trim().toLowerCase();
      return state.roster.filter(function (r) {
        if (state.filterClass !== 'all' && r.class_name !== state.filterClass) return false;
        if (q) {
          var codeMatch = String(r.student_code || '').toLowerCase().indexOf(q) !== -1;
          var nameMatch = String(r.full_name || '').toLowerCase().indexOf(q) !== -1;
          if (!codeMatch && !nameMatch) return false;
        }
        return true;
      });
    }

    function findStudentByCode(code) {
      if (!code) return null;
      var lower = String(code).toLowerCase();
      for (var i = 0; i < state.roster.length; i++) {
        if (String(state.roster[i].student_code || '').toLowerCase() === lower) {
          return state.roster[i];
        }
      }
      return null;
    }

    function pickBestStudent(list) {
      if (!list || list.length === 0) return null;
      for (var i = 0; i < list.length; i++) {
        if (list[i].claimed_by) return list[i];
      }
      return list[0];
    }

    function syncClassDropdown() {
      if (!classSelectEl) return;
      var classes = getDistinctClasses();
      if (state.filterClass !== 'all' && classes.indexOf(state.filterClass) === -1) {
        state.filterClass = 'all';
      }
      var html = '<option value="all"' + (state.filterClass === 'all' ? ' selected' : '') + '>ทุกห้อง (' + state.roster.length + ')</option>' +
        classes.map(function (cls) {
          return '<option value="' + esc(cls) + '"' + (state.filterClass === cls ? ' selected' : '') + '>' + esc(cls) + '</option>';
        }).join('');
      classSelectEl.innerHTML = html;
      classSelectEl.disabled = state.loadingRoster;
    }

    function syncStudentDropdown(ensureValidSelection) {
      if (!studentSelectEl) return false;
      var filtered = getFilteredStudents();
      var prevCode = state.selectedCode;

      if (ensureValidSelection) {
        var foundInFiltered = null;
        if (state.selectedCode) {
          var targetLower = state.selectedCode.toLowerCase();
          for (var i = 0; i < filtered.length; i++) {
            if (String(filtered[i].student_code || '').toLowerCase() === targetLower) {
              foundInFiltered = filtered[i];
              break;
            }
          }
        }
        if (foundInFiltered) {
          state.selectedCode = foundInFiltered.student_code;
        } else {
          var best = pickBestStudent(filtered);
          state.selectedCode = best ? best.student_code : '';
        }
      }

      if (filtered.length === 0) {
        studentSelectEl.innerHTML = '<option value="">ไม่พบนักเรียนที่ตรงกับเงื่อนไข</option>';
        studentSelectEl.disabled = true;
      } else {
        studentSelectEl.innerHTML = filtered.map(function (r) {
          var statusTag = r.claimed_by ? 'สมัครแล้ว' : 'ยังไม่สมัคร';
          var label = r.student_code + ' — ' + r.full_name + ' (' + r.class_name + ' • ' + statusTag + ')';
          var isSel = state.selectedCode && String(r.student_code || '').toLowerCase() === state.selectedCode.toLowerCase();
          return '<option value="' + esc(r.student_code) + '"' + (isSel ? ' selected' : '') + '>' + esc(label) + '</option>';
        }).join('');
        studentSelectEl.disabled = state.loadingRoster;
      }

      return prevCode !== state.selectedCode;
    }

    function buildLatestScoreByWeek(scores) {
      var map = Object.create(null);
      if (!Array.isArray(scores)) return map;
      for (var i = 0; i < scores.length; i++) {
        var row = scores[i];
        if (!row || !row.week) continue;
        if (row.kind && row.kind !== 'worksheet') continue;
        if (!map[row.week]) {
          map[row.week] = row;
        }
      }
      return map;
    }

    function extractPrePostByWeek(scores) {
      var out = { pre: Object.create(null), post: Object.create(null), preCount: 0, postCount: 0 };
      if (!Array.isArray(scores)) return out;
      for (var i = 0; i < scores.length; i++) {
        var r = scores[i];
        if (!r || !r.kind || !r.week) continue;
        if (r.kind === 'pretest' && !out.pre[r.week]) {
          out.pre[r.week] = r;
          out.preCount += 1;
        }
        if (r.kind === 'posttest' && !out.post[r.week]) {
          out.post[r.week] = r;
          out.postCount += 1;
        }
      }
      return out;
    }

    function computeFlashcardStats(progressData) {
      var flashcards = progressData && progressData.flashcards && typeof progressData.flashcards === 'object'
        ? progressData.flashcards
        : {};
      var mastered = 0;
      var review = 0;
      var keys = Object.keys(flashcards);
      for (var i = 0; i < keys.length; i++) {
        var st = flashcards[keys[i]];
        if (st === 'mastered') mastered += 1;
        else if (st === 'review') review += 1;
      }
      var unseen = Math.max(0, termsCount - mastered - review);
      return { mastered: mastered, review: review, unseen: unseen };
    }

    function renderDetail() {
      if (!detailEl || (signal && signal.aborted)) return;

      if (state.error) {
        detailEl.innerHTML =
          '<section class="card">' +
          '  <div class="login-error" role="alert" data-testid="teacher-progress-error">' + esc(state.error) + '</div>' +
          '</section>';
        return;
      }

      if (state.loadingRoster) {
        detailEl.innerHTML =
          '<section class="card">' +
          '  <p style="color: var(--ink-muted);">กำลังโหลดรายชื่อนักเรียน...</p>' +
          '</section>';
        return;
      }

      var student = findStudentByCode(state.selectedCode);
      if (!student) {
        detailEl.innerHTML =
          '<section class="card" data-testid="teacher-progress-empty">' +
          '  <p style="color: var(--ink-muted);">ไม่พบนักเรียนในเงื่อนไขที่เลือก กรุณาเปลี่ยนตัวกรองห้องเรียนหรือคำค้นหา</p>' +
          '</section>';
        return;
      }

      var isClaimed = Boolean(student.claimed_by);
      var progressRow = state.studentProgress;
      var progressData = progressRow && progressRow.data && typeof progressRow.data === 'object'
        ? progressRow.data
        : {};
      var lessons = progressData.lessons && typeof progressData.lessons === 'object'
        ? progressData.lessons
        : {};
      var latestScoreByWeek = buildLatestScoreByWeek(state.studentScores);
      var prepostByWeek = extractPrePostByWeek(state.studentScores);
      var flashStats = computeFlashcardStats(progressData);

      var completedWeeks = 0;
      var rowsHtml = weeks.map(function (w) {
        var wkId = w.demoUnitId || padWeek(w.week);
        var lesson = lessons[wkId] && typeof lessons[wkId] === 'object' ? lessons[wkId] : {};

        var practice = practices[wkId];
        var steps = practice && Array.isArray(practice.steps) ? practice.steps : [];
        var doneSteps = 0;
        if (steps.length > 0 && lesson.checklist && typeof lesson.checklist === 'object') {
          for (var i = 0; i < steps.length; i++) {
            var sid = steps[i] && steps[i].id;
            if (sid && lesson.checklist[sid] === true) doneSteps += 1;
          }
        }
        var totalSteps = steps.length;

        var scoreRow = latestScoreByWeek[wkId];
        var scoreText = 'ยังไม่ตรวจ';
        if (scoreRow && typeof scoreRow.score === 'number' && typeof scoreRow.max_score === 'number') {
          var scorePct = scoreRow.max_score > 0 ? Math.round((scoreRow.score / scoreRow.max_score) * 100) : 0;
          scoreText = scoreRow.score + ' / ' + scoreRow.max_score + ' (' + scorePct + '%)';
        } else if (lesson.lastScore && typeof lesson.lastScore.earned === 'number' && typeof lesson.lastScore.total === 'number') {
          scoreText = lesson.lastScore.earned + ' / ' + lesson.lastScore.total + ' (' + (lesson.lastScore.pct || 0) + '%)';
        }

        var preRow = prepostByWeek.pre[wkId];
        var postRow = prepostByWeek.post[wkId];
        var preText = preRow ? (preRow.score + '/' + preRow.max_score) : '—';
        var postText = postRow ? (postRow.score + '/' + postRow.max_score) : '—';
        var gainHtml = '—';
        if (preRow && postRow) {
          var diff = Number(postRow.score) - Number(preRow.score);
          var diffCls = diff > 0 ? 'badge-success' : (diff === 0 ? 'badge-primary' : 'badge-amber');
          var diffTxt = diff > 0 ? '+' + diff : String(diff);
          gainHtml = '<span class="badge ' + diffCls + ' mono">' + esc(diffTxt) + '</span>';
        }

        // Security rule: ignore student-writable manualOverride; derive completion strictly from verified worksheet pass or 100% checklist.
        var isComplete = lesson.worksheetPassed === true || (totalSteps > 0 && doneSteps >= totalSteps);
        var status = 'not-started';
        if (isComplete) {
          status = 'complete';
          completedWeeks += 1;
        } else if (lesson.slidesRead || lesson.studyRead || lesson.worksheetChecked || doneSteps > 0 || Boolean(scoreRow) || Boolean(preRow) || Boolean(postRow)) {
          status = 'in-progress';
        }

        return (
          '<tr data-testid="progress-row-' + esc(wkId) + '">' +
          '  <td class="mono"><strong>ส.' + esc(w.week) + '</strong></td>' +
          '  <td><a href="#/unit/' + esc(wkId) + '/slides">' + esc(w.title) + '</a></td>' +
          '  <td class="mono" data-testid="teacher-pre-' + esc(wkId) + '">' + esc(preText) + '</td>' +
          '  <td>' + (lesson.slidesRead ? 'อ่านแล้ว' : '—') + '</td>' +
          '  <td>' + (lesson.studyRead ? 'อ่านแล้ว' : '—') + '</td>' +
          '  <td class="mono">' + esc(scoreText) + '</td>' +
          '  <td class="mono">' + doneSteps + ' / ' + totalSteps + '</td>' +
          '  <td class="mono" data-testid="teacher-post-' + esc(wkId) + '">' + esc(postText) + '</td>' +
          '  <td class="mono" data-testid="teacher-gain-' + esc(wkId) + '">' + gainHtml + '</td>' +
          '  <td>' + getStatusText(status) + '</td>' +
          '</tr>'
        );
      }).join('');

      var totalWeeksCount = weeks.length || TOTAL_WEEKS;
      var overallPct = totalWeeksCount > 0 ? Math.round((completedWeeks / totalWeeksCount) * 100) : 0;
      var updatedLabel = progressRow && progressRow.updated_at
        ? formatThaiDateTime(progressRow.updated_at)
        : (isClaimed ? 'ยังไม่มีการบันทึกความก้าวหน้า' : '-');

      detailEl.innerHTML =
        '<section class="card">' +
        '  <div class="teacher-progress-student-bar" data-testid="teacher-progress-student-header">' +
        '    <div class="teacher-progress-student-meta">' +
        '      <code class="mono">' + esc(student.student_code) + '</code>' +
        '      <strong>' + esc(student.full_name) + '</strong>' +
        '      <span class="badge">' + esc(student.class_name) + '</span>' +
        (isClaimed
          ? '<span class="badge badge-success">สมัครแล้ว</span>'
          : '<span class="badge badge-planned">ยังไม่สมัคร</span>') +
        '    </div>' +
        '    <div style="font-size: var(--text-xs); color: var(--ink-muted);">ซิงก์ล่าสุด: ' + esc(updatedLabel) + '</div>' +
        '  </div>' +
        (!isClaimed
          ? '<div class="local-notice-banner" data-testid="teacher-progress-unclaimed-notice" style="margin-bottom: 16px;">' +
            icon('info', 'nl-icon-sm') +
            '  <span>นักเรียนคนนี้ยังไม่ได้สมัครบัญชี จึงยังไม่มีข้อมูลความก้าวหน้าในระบบ</span>' +
            '</div>'
          : '') +
        (state.loadingDetail
          ? '<p style="color: var(--ink-muted);">กำลังโหลดข้อมูลความก้าวหน้า 17 สัปดาห์...</p>'
          : (
            '  <div class="teacher-summary-head">' +
            '    <div>' +
            '      <h2 class="section-title">สรุปความก้าวหน้าการเรียนทั้ง 17 สัปดาห์</h2>' +
            '      <p class="section-subtitle">บทเรียนจะขึ้นเครื่องหมาย ✓ เรียนแล้ว เมื่อตรวจใบงานผ่าน &ge; 70% หรือผ่านการตรวจสอบ Checklist ปฏิบัติการครบ 100%</p>' +
            '    </div>' +
            '    <div class="teacher-meter-box">' +
            '      <div class="teacher-meter-value mono" data-testid="course-completion-meter">' + completedWeeks + ' / ' + totalWeeksCount + ' สัปดาห์ (' + overallPct + '%)</div>' +
            '      <div class="practice-progress-track" aria-hidden="true"><div class="practice-progress-fill" style="width: ' + overallPct + '%;"></div></div>' +
            '      <div class="mono" style="font-size: var(--text-xs); color: var(--ink-muted);" data-testid="teacher-progress-prepost-summary">สอบก่อนเรียน: ' + prepostByWeek.preCount + ' / ' + totalWeeksCount + ' • สอบหลังเรียน: ' + prepostByWeek.postCount + ' / ' + totalWeeksCount + '</div>' +
            '      <div style="font-size: var(--text-xs); color: var(--ink-muted);">Flashcards: จำได้แล้ว ' + flashStats.mastered + ' • ทบทวน ' + flashStats.review + ' • ยังไม่ระบุ ' + flashStats.unseen + '</div>' +
            '    </div>' +
            '  </div>' +
            '  <div class="table-scroll" style="margin-top: 16px;">' +
            '    <table class="data-table" data-testid="progress-table">' +
            '      <thead>' +
            '        <tr>' +
            '          <th scope="col">สัปดาห์</th>' +
            '          <th scope="col">หัวข้อบทเรียน</th>' +
            '          <th scope="col">ก่อนเรียน (10)</th>' +
            '          <th scope="col">สไลด์</th>' +
            '          <th scope="col">ใบเนื้อหา</th>' +
            '          <th scope="col">ใบงานล่าสุด</th>' +
            '          <th scope="col">Checklist ปฏิบัติ</th>' +
            '          <th scope="col">หลังเรียน (10)</th>' +
            '          <th scope="col">พัฒนาการ</th>' +
            '          <th scope="col">ผลสรุป</th>' +
            '        </tr>' +
            '      </thead>' +
            '      <tbody>' + rowsHtml + '</tbody>' +
            '    </table>' +
            '  </div>'
          )) +
        '</section>';
    }

    async function loadStudentDetail() {
      if (signal && signal.aborted) return;
      var mySeq = ++state.detailSeq;
      var student = findStudentByCode(state.selectedCode);
      state.error = '';

      if (!student || !student.claimed_by) {
        state.studentProgress = null;
        state.studentScores = [];
        state.loadingDetail = false;
        renderDetail();
        return;
      }

      var db = NetLab.db;
      if (!db || typeof db.from !== 'function') {
        state.error = 'ระบบฐานข้อมูลยังไม่พร้อมใช้งาน';
        state.loadingDetail = false;
        renderDetail();
        return;
      }

      state.loadingDetail = true;
      renderDetail();

      try {
        var results = await Promise.all([
          db.from('progress').select('user_id, data, updated_at').eq('user_id', student.claimed_by).maybeSingle(),
          db.from('scores').select('week, kind, score, max_score, created_at').eq('user_id', student.claimed_by).order('created_at', { ascending: false })
        ]);
        if ((signal && signal.aborted) || mySeq !== state.detailSeq) return;

        var progRes = results[0];
        var scoreRes = results[1];
        if (progRes.error || scoreRes.error) {
          throw (progRes.error || scoreRes.error);
        }

        state.studentProgress = progRes.data || null;
        state.studentScores = Array.isArray(scoreRes.data) ? scoreRes.data : [];
        state.loadingDetail = false;
        renderDetail();
      } catch (err) {
        if ((signal && signal.aborted) || mySeq !== state.detailSeq) return;
        state.studentProgress = null;
        state.studentScores = [];
        state.loadingDetail = false;
        state.error = (err && err.message) ? err.message : 'ไม่สามารถโหลดความก้าวหน้าของนักเรียนได้';
        renderDetail();
      }
    }

    async function loadRoster() {
      if (signal && signal.aborted) return;
      var db = NetLab.db;
      if (!db || typeof db.from !== 'function') {
        state.loadingRoster = false;
        state.error = 'ระบบฐานข้อมูลยังไม่พร้อมใช้งาน';
        syncClassDropdown();
        syncStudentDropdown(false);
        renderDetail();
        return;
      }

      var mySeq = ++state.rosterSeq;
      state.loadingRoster = true;
      state.error = '';
      syncClassDropdown();
      syncStudentDropdown(false);
      renderDetail();

      try {
        var res = await db
          .from('roster')
          .select('student_code, full_name, class_name, role, claimed_by, claimed_at')
          .eq('role', 'student')
          .order('class_name', { ascending: true })
          .order('student_code', { ascending: true });

        if ((signal && signal.aborted) || mySeq !== state.rosterSeq) return;
        if (res.error) throw res.error;

        state.roster = Array.isArray(res.data) ? res.data.filter(function (r) { return r && r.role === 'student'; }) : [];
        state.loadingRoster = false;

        if (state.selectedCode) {
          var matched = findStudentByCode(state.selectedCode);
          if (matched) {
            state.selectedCode = matched.student_code;
          } else {
            state.selectedCode = '';
          }
        }
        if (!state.selectedCode) {
          var best = pickBestStudent(getFilteredStudents());
          state.selectedCode = best ? best.student_code : '';
        }

        syncClassDropdown();
        syncStudentDropdown(true);
        await loadStudentDetail();
      } catch (err) {
        if ((signal && signal.aborted) || mySeq !== state.rosterSeq) return;
        state.loadingRoster = false;
        state.error = (err && err.message) ? err.message : 'ไม่สามารถโหลดรายชื่อนักเรียนได้';
        syncClassDropdown();
        syncStudentDropdown(false);
        renderDetail();
      }
    }

    var listenerOpts = signal ? { signal: signal } : undefined;

    if (classSelectEl) {
      classSelectEl.addEventListener('change', function () {
        state.filterClass = classSelectEl.value || 'all';
        syncStudentDropdown(true);
        loadStudentDetail();
      }, listenerOpts);
    }

    if (searchInputEl) {
      searchInputEl.addEventListener('input', function () {
        state.searchQuery = searchInputEl.value || '';
        var changed = syncStudentDropdown(true);
        if (changed) {
          loadStudentDetail();
        }
      }, listenerOpts);
    }

    if (studentSelectEl) {
      studentSelectEl.addEventListener('change', function () {
        state.selectedCode = studentSelectEl.value || '';
        if (state.selectedCode) {
          global.history.replaceState(null, '', '#/progress/' + encodeURIComponent(state.selectedCode));
        } else {
          global.history.replaceState(null, '', '#/progress');
        }
        loadStudentDetail();
      }, listenerOpts);
    }

    if (refreshBtnEl) {
      refreshBtnEl.addEventListener('click', function () {
        loadRoster();
      }, listenerOpts);
    }

    loadRoster();
    return function () {};
  }

  NetLab.renderProgressView = function (container, ctx) {
    if (!container) return function () {};

    var meta = NetLab.COURSE_META || { code: '21900-1005', titleTh: 'เครือข่ายคอมพิวเตอร์' };
    var isTeacher = Boolean(
      NetLab.auth &&
      typeof NetLab.auth.isTeacher === 'function' &&
      NetLab.auth.isTeacher()
    );

    if (isTeacher) {
      return renderTeacherProgressView(container, meta, ctx || {});
    }
    return renderStudentProgressView(container, meta, ctx || {});
  };
})(window);
