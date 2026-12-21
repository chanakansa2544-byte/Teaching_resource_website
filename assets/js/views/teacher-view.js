/* ==========================================================================
   NetLab 21900-1005 — Teacher Dashboard View (#/teacher) (v3.0.0 Phase 2 Shell)
   Full roster, class codes, release account, and CSV export land in Phase 5.
   Access is enforced by PostgreSQL RLS; route guard is UX only.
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

  NetLab.renderTeacherView = function (container) {
    if (!container) return;
    var auth = NetLab.auth || {};
    var profile = auth.profile || {};
    var teacherName = profile.full_name || 'ครูผู้สอน';
    var teacherCode = profile.student_code || '-';

    document.title = 'แดชบอร์ดครู | ' + (NetLab.COURSE_META ? NetLab.COURSE_META.code : '21900-1005');

    container.innerHTML =
      '<div class="container">' +
      '  <section class="card teacher-shell" data-testid="teacher-view">' +
      '    <div class="teacher-shell-head">' +
      '      <div>' +
      '        <span class="badge badge-primary">สิทธิ์ผู้สอน (role: teacher)</span>' +
      '        <h1 class="section-title" style="margin-top: 8px;">แดชบอร์ดครูผู้สอน</h1>' +
      '        <p style="color: var(--ink-muted); margin-top: 4px;">' +
      '          ลงชื่อเข้าใช้โดย <strong>' + esc(teacherName) + '</strong> (รหัส ' + esc(teacherCode) + ')' +
      '        </p>' +
      '      </div>' +
      '      <a href="#/home" class="btn btn-secondary">' + icon('arrow-left', 'nl-icon-sm') + '<span>กลับหน้าหลักบทเรียน</span></a>' +
      '    </div>' +
      '    <div class="teacher-phase-grid">' +
      '      <div class="card">' +
      '        <h3>ตารางรายชื่อและสถานะการสมัคร</h3>' +
      '        <p>กำลังพัฒนาในขั้นที่ 5: กรองตามห้อง (IT.1101 / IT.1102 / IT.1103), ตัวนับสมัครแล้ว/ทั้งหมด และรายชื่อคนที่ยังไม่สมัคร</p>' +
      '      </div>' +
      '      <div class="card">' +
      '        <h3>จัดการรหัสห้องเรียน</h3>' +
      '        <p>กำลังพัฒนาในขั้นที่ 5: เปิด/ปิดรหัสห้อง และสุ่มสร้างรหัสใหม่รูปแบบ <code>ชื่อห้อง-XXXXX</code></p>' +
      '      </div>' +
      '      <div class="card">' +
      '        <h3>ปลดบัญชี &amp; รีเซ็ตรหัสผ่าน</h3>' +
      '        <p>กำลังพัฒนาในขั้นที่ 5–6: ปลดบัญชีนักเรียนที่สมัครสวมรหัส และ Edge Function รีเซ็ตรหัสผ่านโดยไม่ลบความก้าวหน้า</p>' +
      '      </div>' +
      '      <div class="card">' +
      '        <h3>ส่งออกข้อมูล CSV</h3>' +
      '        <p>กำลังพัฒนาในขั้นที่ 5: ส่งออกสรุปความก้าวหน้าและคะแนนพร้อมคำเตือนข้อมูลส่วนบุคคล</p>' +
      '      </div>' +
      '    </div>' +
      '  </section>' +
      '</div>';
  };
})(window);
