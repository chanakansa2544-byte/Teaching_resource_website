/* ==========================================================================
   NetLab 21900-1005 — Student Local Progress Summary View
   Route: #/progress (backward-compatible redirect from #/teacher-guide)
   Scope: Student-facing local progress summary only (Teacher Control Panel &
          Teacher Usage Manual are deferred to Phase 2 Teacher Dashboard).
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

  NetLab.renderProgressView = function (container) {
    if (!container) return function () {};

    var meta = NetLab.COURSE_META || { code: '21900-1005', titleTh: 'เครือข่ายคอมพิวเตอร์' };
    document.title = 'ความก้าวหน้าการเรียน | ' + meta.code + ' ' + meta.titleTh;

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
          '  <td><a href="#/unit/' + esc(wkId) + '/lab">' + esc(w.title) + '</a></td>' +
          '  <td>' + (lesson.slidesRead ? 'อ่านแล้ว' : '—') + '</td>' +
          '  <td>' + (lesson.studyRead ? 'อ่านแล้ว' : '—') + '</td>' +
          '  <td class="mono">' + esc(scoreText) + '</td>' +
          '  <td class="mono">' + checklistSum.done + ' / ' + checklistSum.total + '</td>' +
          '  <td>' + getStatusText(status) + '</td>' +
          '</tr>'
        );
      })
      .join('');

    container.innerHTML =
      '<div class="container teacher-guide-panel" id="progress-root" data-testid="progress-panel">' +
      '  <section class="page-header-card">' +
      '    <span class="badge badge-primary">' + icon('award', 'nl-icon-sm') + '<span>สรุปความก้าวหน้าการเรียนเฉพาะเครื่อง (Local-Only)</span></span>' +
      '    <h1 class="page-title" style="margin-top: 10px;">ความก้าวหน้าการเรียนของฉัน</h1>' +
      '    <p class="section-subtitle">ติดตามผลการเปิดอ่านสไลด์ ใบเนื้อหา คะแนนใบงาน และ Checklist ปฏิบัติการครบทั้ง 17 สัปดาห์ของรายวิชา 21900-1005</p>' +
      '    <div class="local-notice-banner" data-testid="local-only-notice">' +
      icon('info', 'nl-icon-sm') +
      '      <span>บันทึกสถานะเฉพาะบนเบราว์เซอร์เครื่องนี้เท่านั้น (Local-Only — ไม่ใช้ระบบ Login หรือฐานข้อมูลหลังบ้าน)</span>' +
      '    </div>' +
      '  </section>' +

      '  <section class="card">' +
      '    <div class="teacher-summary-head">' +
      '      <div>' +
      '        <h2 class="section-title">สรุปความก้าวหน้าบนเครื่องนี้</h2>' +
      '        <p class="section-subtitle">บทเรียนจะขึ้นเครื่องหมาย ✓ เรียนแล้ว เมื่อตรวจใบงานผ่าน &ge; 70% หรือผ่านการตรวจสอบ Checklist ปฏิบัติการครบ 100%</p>' +
      '      </div>' +
      '      <div class="teacher-meter-box">' +
      '        <div class="teacher-meter-value mono" data-testid="course-completion-meter">' + summary.completedWeeks + ' / ' + summary.totalWeeks + ' สัปดาห์ (' + summary.pct + '%)</div>' +
      '        <div class="practice-progress-track" aria-hidden="true"><div class="practice-progress-fill" style="width: ' + summary.pct + '%;"></div></div>' +
      '        <div style="font-size: var(--text-xs); color: var(--ink-muted);">Flashcards: จำได้แล้ว ' + flashStats.mastered + ' • ทบทวน ' + flashStats.review + ' • ยังไม่ระบุ ' + flashStats.unseen + '</div>' +
      '      </div>' +
      '    </div>' +
      '    <div class="table-scroll" style="margin-top: 16px;">' +
      '      <table class="data-table" data-testid="progress-table">' +
      '        <thead>' +
      '          <tr>' +
      '            <th scope="col">สัปดาห์</th>' +
      '            <th scope="col">หัวข้อบทเรียน</th>' +
      '            <th scope="col">สไลด์</th>' +
      '            <th scope="col">ใบเนื้อหา</th>' +
      '            <th scope="col">ใบงานล่าสุด</th>' +
      '            <th scope="col">Checklist ปฏิบัติ</th>' +
      '            <th scope="col">ผลสรุป</th>' +
      '          </tr>' +
      '        </thead>' +
      '        <tbody>' + progressRowsHtml + '</tbody>' +
      '      </table>' +
      '    </div>' +
      '  </section>' +
      '</div>';

    return function () {};
  };
})(window);
