import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import { mockSupabase } from './helpers/mock-supabase.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

let server;
let baseUrl;

test.beforeAll(async () => {
  server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
    let relPath = decodeURIComponent(reqUrl.pathname);
    if (relPath === '/' || relPath === '') relPath = '/index.html';
    const fullPath = path.resolve(ROOT_DIR, relPath.replace(/^\/+/, ''));
    if (!fullPath.startsWith(ROOT_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    try {
      const data = await fs.readFile(fullPath);
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[path.extname(fullPath).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end('Not Found');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.afterAll(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test.describe('v3.0.0 Phase 5: Teacher Dashboard (#/teacher)', () => {
  test('1. Shows per-class counters, progress weeks, latest score, and unclaimed filter', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });

    await expect(page.getByTestId('teacher-view')).toBeVisible();
    await expect(page.getByTestId('teacher-error')).toHaveCount(0);
    await expect(page.getByTestId('teacher-roster-table')).toBeVisible();
    await expect(page.getByTestId('teacher-roster-table')).toContainText('Pre-test (W01)');
    await expect(page.getByTestId('teacher-roster-table')).toContainText('Post-test (W01)');
    await expect(page.getByTestId('class-stat-TEST')).toContainText('สมัครแล้ว 1 / ทั้งหมด 2');
    await expect(page.getByTestId('class-stat-TEST_B')).toContainText('สมัครแล้ว 0 / ทั้งหมด 1');

    const row1 = page.locator('[data-student-row="TEST0001"]');
    await expect(row1).toContainText('2 / 17');
    await expect(row1).toContainText('w02: 9/10');
    await expect(row1.locator('[data-action="delete"]')).toBeDisabled();

    await page.getByTestId('teacher-show-unclaimed-btn').click();
    await expect(page.locator('[data-student-row="TEST0001"]')).toHaveCount(0);
    await expect(page.locator('[data-student-row="TEST0002"]')).toBeVisible();
    await expect(page.locator('[data-student-row="TEST0003"]')).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('2. Add, edit, and delete roster rows with confirmation modal', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-roster-table')).toBeVisible();

    // Add
    await page.locator('#add-student-code').fill('TEST0099');
    await page.locator('#add-full-name').fill('นายย้ายเข้า ทดสอบ');
    await page.locator('#add-class-name').fill('TEST');
    await page.getByTestId('teacher-add-roster-btn').click();
    await expect(page.locator('[data-student-row="TEST0099"]')).toBeVisible();

    // Edit
    await page.locator('[data-student-row="TEST0099"] [data-action="edit"]').click();
    await expect(page.getByTestId('teacher-edit-modal')).toBeVisible();
    await page.locator('#edit-full-name').fill('นายแก้ไขชื่อ ทดสอบ');
    await page.getByTestId('teacher-edit-save-btn').click();
    await expect(page.locator('[data-student-row="TEST0099"]')).toContainText('นายแก้ไขชื่อ ทดสอบ');

    // Delete
    await page.locator('[data-student-row="TEST0099"] [data-action="delete"]').click();
    await expect(page.getByTestId('teacher-delete-modal')).toBeVisible();
    await page.getByTestId('teacher-delete-confirm-btn').click();
    await expect(page.locator('[data-student-row="TEST0099"]')).toHaveCount(0);
  });

  test('3. Release student account warns of permanent deletion and calls RPC', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });

    await page.locator('[data-student-row="TEST0001"] [data-action="release"]').click();
    await expect(page.getByTestId('teacher-release-modal')).toBeVisible();
    await expect(page.getByTestId('teacher-release-modal')).toContainText('ลบถาวร');
    await page.getByTestId('teacher-release-confirm-btn').click();

    await expect(page.locator('[data-student-row="TEST0001"]')).toContainText('ยังไม่สมัคร');
    const released = await page.evaluate(() => window.__mockSupabaseState.releasedCodes);
    expect(released).toContain('TEST0001');
  });

  test('4. Toggle class code active status and generate random code', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });

    const codeRow = page.locator('[data-class-code-row="TEST-9K2M4"]');
    await expect(codeRow).toContainText('เปิดรับสมัคร');
    await codeRow.locator('[data-action="toggle-code"]').click();
    await expect(codeRow).toContainText('ปิดแล้ว');

    await page.locator('#gen-class-name').fill('TEST');
    await page.getByTestId('teacher-gen-code-btn').click();
    await expect(page.getByTestId('teacher-notice')).toContainText(/TEST-[A-HJ-NP-Z2-9]{5}/);
  });

  test('5. CSV export shows PDPA warning modal and neutralizes formula injection with UTF-8 BOM', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-roster-table')).toBeVisible();

    // Add a row with leading formula trigger + quotes to test CSV safety
    await page.locator('#add-student-code').fill('TEST0088');
    await page.locator('#add-full-name').fill('=HYPERLINK("http://bad")');
    await page.locator('#add-class-name').fill('TEST');
    await page.getByTestId('teacher-add-roster-btn').click();
    await expect(page.locator('[data-student-row="TEST0088"]')).toBeVisible();

    await page.getByTestId('teacher-export-csv-btn').click();
    await expect(page.getByTestId('teacher-export-modal')).toBeVisible();
    await expect(page.getByTestId('teacher-export-modal')).toContainText('PDPA');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('teacher-export-confirm-btn').click(),
    ]);
    const filePath = await download.path();
    const raw = await fs.readFile(filePath, 'utf8');
    expect(raw.charCodeAt(0)).toBe(0xfeff);
    expect(raw).toContain('"student_code","full_name","class_name"');
    expect(raw).toContain(`"'=HYPERLINK(""http://bad"")"`);
    await expect(page.getByTestId('teacher-export-modal')).toHaveCount(0);
    await expect(page.getByTestId('teacher-notice')).toContainText('ส่งออกไฟล์ CSV');
  });

  test('6. Mobile 390px Light & Dark Mode have zero page horizontal overflow', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-roster-table')).toBeVisible();

    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `Overflow in ${theme} mode`).toBeLessThanOrEqual(0);
    }
  });

  test('7. Search preserves Add form input, edit modal shows validation error inside modal, and XSS is escaped', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-roster-table')).toBeVisible();

    // Draft Add form must survive search filtering
    await page.locator('#add-student-code').fill('KEEP123');
    await page.getByTestId('teacher-search-input').fill('TEST0002');
    await expect(page.locator('[data-student-row="TEST0001"]')).toHaveCount(0);
    await expect(page.locator('[data-student-row="TEST0002"]')).toBeVisible();
    await expect(page.locator('#add-student-code')).toHaveValue('KEEP123');

    // Edit modal whitespace validation shows error inside modal
    await page.locator('[data-student-row="TEST0002"] [data-action="edit"]').click();
    await page.locator('#edit-full-name').fill('   ');
    await page.getByTestId('teacher-edit-save-btn').click();
    await expect(page.getByTestId('teacher-modal-error')).toBeVisible();
    await page.locator('[data-modal-close]').first().click();

    // XSS payload in student name is safely escaped
    await page.getByTestId('teacher-search-input').fill('');
    await page.locator('#add-student-code').fill('XSS0001');
    await page.locator('#add-full-name').fill('<img src=x onerror=window.__teacherXss=1>');
    await page.locator('#add-class-name').fill('TEST');
    await page.getByTestId('teacher-add-roster-btn').click();
    await expect(page.locator('[data-student-row="XSS0001"]')).toBeVisible();
    expect(await page.evaluate(() => Boolean(window.__teacherXss))).toBe(false);

    // Duplicate add error must NOT leave submit button permanently disabled
    await page.locator('#add-student-code').fill('TEST0001');
    await page.locator('#add-full-name').fill('นายซ้ำ ทดสอบ');
    await page.locator('#add-class-name').fill('TEST');
    await page.getByTestId('teacher-add-roster-btn').click();
    await expect(page.getByTestId('teacher-error')).toBeVisible();
    await expect(page.getByTestId('teacher-add-roster-btn')).toBeEnabled();
    await page.locator('#add-student-code').fill('TEST0077');
    await page.getByTestId('teacher-add-roster-btn').click();
    await expect(page.locator('[data-student-row="TEST0077"]')).toBeVisible();
  });

  test('8. Phase 6 password reset updates credentials via Edge Function without losing progress or scores', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });

    const row1 = page.locator('[data-student-row="TEST0001"]');
    await row1.locator('[data-action="reset-pw"]').click();
    await expect(page.getByTestId('teacher-reset-pw-modal')).toBeVisible();
    await expect(page.getByTestId('teacher-reset-pw-modal')).toContainText('ยังคงอยู่ครบถ้วน');

    // Rejects < 8 chars inside modal
    await page.locator('#reset-new-password').fill('short');
    await page.getByTestId('teacher-reset-pw-confirm-btn').click();
    await expect(page.getByTestId('teacher-modal-error')).toContainText('8–128');

    // Random password generator + submit succeeds and keeps student progress/score
    await page.getByTestId('teacher-gen-pw-btn').click();
    const genVal = await page.locator('#reset-new-password').inputValue();
    expect(genVal.length).toBeGreaterThanOrEqual(8);
    await page.getByTestId('teacher-reset-pw-confirm-btn').click();

    await expect(page.getByTestId('teacher-reset-pw-modal')).toHaveCount(0);
    await expect(page.getByTestId('teacher-notice')).toContainText('รีเซ็ตรหัสผ่านให้นักเรียนรหัส TEST0001 เรียบร้อยแล้ว');
    await expect(row1).toContainText('2 / 17');
    await expect(row1).toContainText('w02: 9/10');
    const resets = await page.evaluate(() => window.__mockSupabaseState.passwordResets);
    expect(resets).toEqual([{ student_code: 'TEST0001' }]);
  });

  test('9. Medium-width desktop (960x844) keeps theme toggle inside viewport with zero overflow', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'student', fullName: 'นางสาวทดสอบ ระบบสอง' });
    await page.setViewportSize({ width: 960, height: 844 });
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('signout-btn')).toBeVisible();

    const metrics = await page.evaluate(() => {
      const btn = document.querySelector('[data-theme-toggle]');
      const rect = btn ? btn.getBoundingClientRect() : { right: 9999, width: 0 };
      return {
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
        btnRight: rect.right,
        btnWidth: rect.width,
      };
    });
    expect(metrics.scrollW).toBeLessThanOrEqual(metrics.clientW);
    expect(metrics.btnWidth).toBeGreaterThan(0);
    expect(metrics.btnRight).toBeLessThanOrEqual(960);
  });

  test('10. Teacher #/progress shows 17-week student progress inspector with class/student filters and 1-click drill-down', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto(`${baseUrl}/index.html#/progress`, { waitUntil: 'domcontentloaded' });

    await expect(page.getByTestId('teacher-progress-view')).toBeVisible();
    await expect(page.getByTestId('teacher-progress-student-header')).toContainText('TEST0001');
    await expect(page.getByTestId('course-completion-meter')).toContainText('2 / 17 สัปดาห์');
    await expect(page.getByTestId('progress-row-w02')).toContainText('9 / 10 (90%)');

    // Switching to an unclaimed student clears previous data and shows unclaimed notice
    await page.getByTestId('teacher-progress-student-select').selectOption('TEST0002');
    await expect(page.getByTestId('teacher-progress-student-header')).toContainText('TEST0002');
    await expect(page.getByTestId('teacher-progress-unclaimed-notice')).toBeVisible();
    await expect(page.getByTestId('course-completion-meter')).toContainText('0 / 17 สัปดาห์ (0%)');
    await expect(page.getByTestId('progress-row-w02')).toContainText('ยังไม่ตรวจ');

    // Filtering by class TEST_B selects TEST0003
    await page.getByTestId('teacher-progress-class-select').selectOption('TEST_B');
    await expect(page.getByTestId('teacher-progress-student-header')).toContainText('TEST0003');

    // 1-click "ดู 17 สัปดาห์" link from #/teacher navigates to #/progress/TEST0001
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-roster-table')).toBeVisible();
    await page.locator('[data-student-row="TEST0001"] [data-action="view-progress"]').click();
    await expect(page.getByTestId('teacher-progress-view')).toBeVisible();
    await expect(page.getByTestId('teacher-progress-student-header')).toContainText('TEST0001');
    await expect(page.getByTestId('course-completion-meter')).toContainText('2 / 17 สัปดาห์');

    // Mobile 390x844 Light & Dark mode zero horizontal overflow on teacher #/progress
    await page.setViewportSize({ width: 390, height: 844 });
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `Teacher #/progress overflow in ${theme} mode`).toBeLessThanOrEqual(0);
    }
  });

  test('11. Teacher #/home hides student counter, and #/teacher supports sorting, copy-code, datalist & room typo warning', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });

    // Teacher #/home hero shows teacher badge and CTAs instead of 0 / 17 student counter
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('home-teacher-badge')).toBeVisible();
    await expect(page.getByTestId('teacher-dashboard-cta')).toBeVisible();
    await expect(page.getByTestId('teacher-progress-cta')).toBeVisible();
    await expect(page.getByTestId('home-progress-summary')).toHaveCount(0);

    // #/teacher sorting, datalist, copy-code, and mismatch guard
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-roster-table')).toBeVisible();

    await page.getByTestId('teacher-sort-by').selectOption('unclaimed_first');
    const firstUnclaimedCode = await page.locator('#teacher-roster-tbody tr').first().getAttribute('data-student-row');
    expect(['TEST0002', 'TEST0003']).toContain(firstUnclaimedCode);

    await page.getByTestId('teacher-sort-by').selectOption('weeks_desc');
    const firstProgressCode = await page.locator('#teacher-roster-tbody tr').first().getAttribute('data-student-row');
    expect(firstProgressCode).toBe('TEST0001');

    const datalistVals = await page.locator('#teacher-roster-classes option').evaluateAll((opts) => opts.map((o) => o.value));
    expect(datalistVals).toContain('TEST');
    expect(datalistVals).toContain('TEST_B');

    await page.locator('[data-class-code-row="TEST-9K2M4"] [data-action="copy-code"]').click();
    await expect(page.getByTestId('teacher-notice')).toContainText('TEST-9K2M4');

    await page.locator('#gen-class-name').fill('NO-SUCH-ROOM');
    await page.getByTestId('teacher-gen-code-btn').click();
    await expect(page.getByTestId('teacher-notice')).toContainText('คำเตือน');
    await expect(page.getByTestId('class-code-mismatch')).toBeVisible();
  });

  test('12. UI Polish Pack (Sprint 1–3): search chip, mobile header, home cards, w01 chips, login layout & teacher labels', async ({ page }) => {
    // Login 2-column brand panel on desktop + zero mobile overflow
    await mockSupabase(page, { loggedIn: false });
    await page.setViewportSize({ width: 1280, height: 844 });
    await page.goto(`${baseUrl}/index.html#/login`, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.login-brand-panel')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('.login-brand-panel')).toBeHidden();
    const loginOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(loginOverflow).toBeLessThanOrEqual(0);

    // Student views: Sprint 1 header/search + Sprint 2.1 cards + Sprint 2.2 w01 tap chips
    await mockSupabase(page, { loggedIn: true, role: 'student' });
    await page.goto('about:blank');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });

    await expect(page.getByTestId('global-search-input')).toHaveAttribute('placeholder', 'ค้นหาบทเรียนหรือคำศัพท์');
    const firstCard = page.getByTestId('lesson-card-w01');
    await expect(firstCard.locator('.lesson-status')).toBeVisible();
    await expect(firstCard.locator('.lesson-progress')).toBeVisible();
    await expect(firstCard.locator('.lesson-quick a')).toHaveCount(5);

    // 1100px, 1024px & 960px show inline search and collapse nav into drawer toggle; 390px hides topbar signout (stays in drawer)
    for (const tabletW of [1100, 1024, 960]) {
      await page.setViewportSize({ width: tabletW, height: 844 });
      await expect(page.locator('.topbar-nav')).toBeHidden();
      await expect(page.locator('[data-menu-toggle]')).toBeVisible();
      await expect(page.getByTestId('global-search-input')).toBeVisible();
      await expect(page.getByTestId('global-search-toggle')).toBeHidden();
      const tOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(tOverflow, `Tablet ${tabletW}px overflow`).toBeLessThanOrEqual(0);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('.topbar-actions [data-auth-signout]')).toBeHidden();
    const tabHeight = await page.locator('.home-unit-tab').first().evaluate((el) => el.getBoundingClientRect().height);
    expect(tabHeight).toBeGreaterThanOrEqual(44);
    const quickBoxes = await firstCard.locator('.lesson-quick a').evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { w: r.width, h: r.height };
      })
    );
    for (const b of quickBoxes) {
      expect(b.w).toBeGreaterThanOrEqual(44);
      expect(b.h).toBeGreaterThanOrEqual(44);
    }
    await page.locator('[data-menu-toggle]').click();
    await expect(page.locator('#mobile-drawer [data-auth-signout]')).toBeVisible();
    await page.locator('#drawer-close-btn').click();

    // Mobile 390px #/roadmap CTA stacks below body with >=44px height and 0 overflow
    await page.goto(`${baseUrl}/index.html#/roadmap`, { waitUntil: 'domcontentloaded' });
    const rmMetrics = await page.locator('.roadmap-card').first().evaluate((card) => {
      const bodyRect = card.querySelector('.roadmap-body').getBoundingClientRect();
      const btnRect = card.querySelector('.roadmap-actions .btn').getBoundingClientRect();
      return {
        bodyBottom: bodyRect.bottom,
        btnTop: btnRect.top,
        btnHeight: btnRect.height,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(rmMetrics.btnTop).toBeGreaterThanOrEqual(rmMetrics.bodyBottom - 2);
    expect(rmMetrics.btnHeight).toBeGreaterThanOrEqual(44);
    expect(rmMetrics.overflow).toBeLessThanOrEqual(0);

    // Sprint 2.2: w01 5-component tap chips + per-slot feedback
    await page.setViewportSize({ width: 1280, height: 844 });
    await page.goto(`${baseUrl}/index.html#/unit/w01/lab`, { waitUntil: 'domcontentloaded' });
    const chip = page.locator('[data-w01-chip="โน้ตบุ๊กของนักศึกษา"]');
    const slot = page.locator('[data-w01-slot="sender"]');
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await slot.click();
    await expect(slot).toContainText('โน้ตบุ๊กของนักศึกษา');
    await expect(chip).toBeDisabled();
    // Clicking filled slot returns chip to pool
    await slot.click();
    await expect(chip).toBeEnabled();
    await page.locator('[data-w01-action="check-comp"]').click();
    await expect(page.locator('.w01-slot-fb')).toHaveCount(5);

    // Sprint 3: Teacher accessible labels & real IT.1101 placeholder preserved
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto('about:blank');
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByLabel('รหัสนักเรียน', { exact: true })).toBeVisible();
    await expect(page.getByLabel('ชื่อ-สกุล', { exact: true })).toBeVisible();
    await expect(page.getByLabel('ห้องเรียน', { exact: true })).toHaveAttribute('placeholder', /IT\.1101/);
    await expect(page.getByLabel('ชื่อห้องเรียน', { exact: true })).toHaveAttribute('placeholder', /IT\.1101/);
  });

  test('13. Strict thenable db.rpc mock loads roster, class stats, and Pre-test/Post-test columns with zero errors', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await mockSupabase(page, {
      loggedIn: true,
      role: 'teacher',
      initialSubmissions: {
        'uuid-student-test': {
          w01: {
            pretest: { week: 'w01', kind: 'pretest', score: 6, max_score: 10, pct: 60, submitted_at: '2026-12-29T02:00:00Z' },
            posttest: { week: 'w01', kind: 'posttest', score: 9, max_score: 10, pct: 90, submitted_at: '2026-12-29T03:00:00Z' },
          },
        },
      },
    });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });

    await expect(page.getByTestId('teacher-roster-table')).toBeVisible();
    await expect(page.getByTestId('teacher-error')).toHaveCount(0);
    await expect(page.getByTestId('class-stat-TEST')).toContainText('สมัครแล้ว 1 / ทั้งหมด 2');
    await expect(page.getByTestId('class-stat-TEST_B')).toContainText('สมัครแล้ว 0 / ทั้งหมด 1');

    const headers = await page.locator('[data-testid="teacher-roster-table"] thead th').allTextContents();
    expect(headers).toContain('Pre-test (W01)');
    expect(headers).toContain('Post-test (W01)');

    const row1 = page.locator('[data-student-row="TEST0001"]');
    const preCell = row1.locator('td').nth(7);
    const postCell = row1.locator('td').nth(8);
    await expect(preCell).toContainText('6/10');
    await expect(postCell).toContainText('9/10');

    const hasCatchOnRpc = await page.evaluate(() => typeof window.NetLab.db.rpc('teacher_weekly_prepost_summary').catch);
    expect(hasCatchOnRpc).toBe('undefined');
    expect(pageErrors).toEqual([]);
  });

  test('14. Delete single class code (inactive + active student), protect active staff code, preserve claimed students & block deleted-code signup', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-class-codes-table')).toBeVisible();

    // Active staff/teacher class code shows badge and has delete button disabled while active
    const staffRow = page.locator('[data-class-code-row="STAFFTEST-4M7P2"]');
    await expect(staffRow.getByTestId('teacher-staff-code-badge')).toBeVisible();
    await expect(page.getByTestId('delete-code-STAFFTEST-4M7P2')).toBeDisabled();

    // Direct RPC attempt while active teacher class code is open must return error and keep code intact
    const staffRpcErr = await page.evaluate(async () => {
      return window.NetLab.db.rpc('teacher_delete_class_code', { p_code: 'STAFFTEST-4M7P2' });
    });
    expect(staffRpcErr.data).toBeNull();
    expect(staffRpcErr.error && staffRpcErr.error.message).toBe('cannot_delete_active_teacher_class_code');
    await expect(staffRow).toBeVisible();

    // 1. Delete inactive code TESTCLOSED-2H5N via modal
    await page.getByTestId('delete-code-TESTCLOSED-2H5N').click();
    const deleteModal = page.getByTestId('teacher-delete-code-modal');
    await expect(deleteModal).toBeVisible();
    await expect(deleteModal).toContainText('TESTCLOSED-2H5N');
    await expect(deleteModal).toContainText('TEST');
    await expect(deleteModal).toContainText('ปิดแล้ว');
    await page.getByTestId('teacher-delete-code-confirm-btn').click();
    await expect(deleteModal).toHaveCount(0);
    await expect(page.locator('[data-class-code-row="TESTCLOSED-2H5N"]')).toHaveCount(0);

    // 2. Delete active student code TEST-9K2M4 -> warns about active status & reassures student data survival
    await page.getByTestId('delete-code-TEST-9K2M4').click();
    await expect(deleteModal).toBeVisible();
    await expect(deleteModal).toContainText('TEST-9K2M4');
    await expect(deleteModal).toContainText('เปิดรับสมัคร');
    await expect(deleteModal).toContainText('ปิดรหัส');
    await page.getByTestId('teacher-delete-code-confirm-btn').click();
    await expect(deleteModal).toHaveCount(0);
    await expect(page.locator('[data-class-code-row="TEST-9K2M4"]')).toHaveCount(0);

    // Linked claimed student TEST0001 and progress/score rows stay completely intact
    const row1 = page.locator('[data-student-row="TEST0001"]');
    await expect(row1).toContainText('สมัครแล้ว');
    await expect(row1).toContainText('2 / 17');
    await expect(row1).toContainText('w02: 9/10');
    const surviving = await page.evaluate(() => ({
      hasProgress: Boolean(window.__mockSupabaseState.progressRows['uuid-student-test']),
      scoreCount: window.__mockSupabaseState.scoreRows.length,
    }));
    expect(surviving.hasProgress).toBe(true);
    expect(surviving.scoreCount).toBeGreaterThanOrEqual(1);

    // 3. Deactivating STAFFTEST-4M7P2 enables deleting it
    await staffRow.locator('[data-action="toggle-code"]').click();
    await expect(staffRow).toContainText('ปิดแล้ว');
    await expect(page.getByTestId('delete-code-STAFFTEST-4M7P2')).toBeEnabled();
    await page.getByTestId('delete-code-STAFFTEST-4M7P2').click();
    await expect(deleteModal).toBeVisible();
    await page.getByTestId('teacher-delete-code-confirm-btn').click();
    await expect(staffRow).toHaveCount(0);

    // 4. Sign out in same page: deleted TEST-9K2M4 blocks new signup, while claimed TEST0001 still signs in with progress intact
    await page.getByTestId('signout-btn').click();
    await expect(page.getByTestId('login-view')).toBeVisible();
    await page.getByTestId('tab-signup').click();
    await page.locator('#signup-class-code').fill('TEST-9K2M4');
    await page.locator('#signup-student-code').fill('TEST0002');
    await page.locator('#signup-password').fill('TestPass123!');
    await page.locator('#signup-confirm-password').fill('TestPass123!');
    await page.getByTestId('signup-consent').check();
    await page.getByTestId('signup-submit-btn').click();
    await expect(page.getByTestId('login-error')).toContainText('สมัครไม่สำเร็จ');

    await page.getByTestId('tab-signin').click();
    await page.locator('#signin-student-code').fill('TEST0001');
    await page.locator('#signin-password').fill('TestPass123!');
    await page.getByTestId('signin-submit-btn').click();
    await expect(page.getByTestId('auth-user-badge')).toContainText('นายทดสอบ ระบบหนึ่ง');
    await page.goto(`${baseUrl}/index.html#/progress`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('course-completion-meter')).toContainText('2 / 17 สัปดาห์');
    expect(pageErrors).toEqual([]);
  });

  test('15. Bulk cleanup of inactive class codes removes only inactive student codes and preserves active & teacher-class codes', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-class-codes-table')).toBeVisible();

    // Close TESTB-6Q8W3 (eligible inactive student code) and STAFFTEST-4M7P2 (inactive teacher code - must be spared)
    await page.locator('[data-class-code-row="TESTB-6Q8W3"] [data-action="toggle-code"]').click();
    await page.locator('[data-class-code-row="STAFFTEST-4M7P2"] [data-action="toggle-code"]').click();
    await expect(page.locator('[data-class-code-row="TESTB-6Q8W3"]')).toContainText('ปิดแล้ว');
    await expect(page.locator('[data-class-code-row="STAFFTEST-4M7P2"]')).toContainText('ปิดแล้ว');

    const cleanupBtn = page.getByTestId('teacher-cleanup-inactive-codes-btn');
    await expect(cleanupBtn).toBeEnabled();
    await cleanupBtn.click();

    const cleanupModal = page.getByTestId('teacher-cleanup-codes-modal');
    await expect(cleanupModal).toBeVisible();
    await expect(cleanupModal).toContainText('TESTCLOSED-2H5N');
    await expect(cleanupModal).toContainText('TESTB-6Q8W3');
    await expect(cleanupModal).not.toContainText('STAFFTEST-4M7P2');
    await expect(cleanupModal).not.toContainText('TEST-9K2M4');

    await page.getByTestId('teacher-cleanup-codes-confirm-btn').click();
    await expect(cleanupModal).toHaveCount(0);

    await expect(page.locator('[data-class-code-row="TESTCLOSED-2H5N"]')).toHaveCount(0);
    await expect(page.locator('[data-class-code-row="TESTB-6Q8W3"]')).toHaveCount(0);
    await expect(page.locator('[data-class-code-row="TEST-9K2M4"]')).toBeVisible();
    await expect(page.locator('[data-class-code-row="STAFFTEST-4M7P2"]')).toBeVisible();
    await expect(cleanupBtn).toBeDisabled();
    expect(pageErrors).toEqual([]);
  });

  test('16. Teacher routes responsive Light & Dark matrix (320..1440px) with zero overflow, zero topbar overlap & >=44px tap targets', async ({ page }) => {
    test.setTimeout(120_000);
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-roster-table')).toBeVisible();

    const widths = [320, 390, 960, 1024, 1150, 1200, 1440];
    const routes = ['#/home', '#/teacher', '#/roadmap', '#/glossary', '#/progress', '#/unit/w01/practice'];

    for (const w of widths) {
      await page.setViewportSize({ width: w, height: 844 });
      for (const hash of routes) {
        await page.evaluate((h) => { window.location.hash = h; }, hash);
        await page.waitForTimeout(35);
        for (const theme of ['light', 'dark']) {
          await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
          const metrics = await page.evaluate(() => {
            const innerWidth = window.innerWidth;
            const scrollWidth = document.documentElement.scrollWidth;
            const bodyScrollWidth = document.body.scrollWidth;
            const candidates = document.querySelectorAll(
              '.topbar-inner > .brand-link, .topbar-inner > .topbar-nav, .topbar-inner > .global-search-wrap, .topbar-actions > button, .topbar-actions > span'
            );
            const items = [];
            const clipped = [];
            candidates.forEach((el) => {
              if (el.closest('[hidden]') || el.hasAttribute('hidden')) return;
              const cs = window.getComputedStyle(el);
              if (cs.display === 'none' || cs.visibility === 'hidden') return;
              const r = el.getBoundingClientRect();
              if (r.width <= 0 || r.height <= 0) return;
              if (r.left < -1 || r.right > innerWidth + 1) {
                clipped.push({ cls: el.className, left: r.left, right: r.right, innerWidth });
              }
              items.push({ label: el.getAttribute('data-testid') || el.className || el.tagName, left: r.left, right: r.right, top: r.top, bottom: r.bottom });
            });
            const overlaps = [];
            for (let i = 0; i < items.length; i++) {
              for (let j = i + 1; j < items.length; j++) {
                const a = items[i];
                const b = items[j];
                const xOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                const yOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                if (xOverlap > 2 && yOverlap > 2) overlaps.push({ a: a.label, b: b.label });
              }
            }
            return { innerWidth, scrollWidth, bodyScrollWidth, clipped, overlaps };
          });
          expect(metrics.scrollWidth, `${hash} @ ${w}px (${theme}) doc overflow`).toBeLessThanOrEqual(metrics.innerWidth);
          expect(metrics.bodyScrollWidth, `${hash} @ ${w}px (${theme}) body overflow`).toBeLessThanOrEqual(metrics.innerWidth);
          expect(metrics.clipped, `${hash} @ ${w}px (${theme}) clipped`).toEqual([]);
          expect(metrics.overlaps, `${hash} @ ${w}px (${theme}) overlaps`).toEqual([]);
        }
      }
    }

    // Mobile 390px tap target check (>=44px) on teacher #/home and topbar controls
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-theme', 'light');
      window.location.hash = '#/home';
    });
    await expect(page.getByTestId('teacher-dashboard-cta')).toBeVisible();
    const tapHeights = await page.evaluate(() => {
      const els = [
        document.querySelector('[data-menu-toggle]'),
        document.querySelector('[data-theme-toggle]'),
        document.querySelector('[data-testid="teacher-dashboard-cta"]'),
        document.querySelector('[data-testid="teacher-progress-cta"]'),
      ].filter(Boolean);
      return els.map((el) => ({
        id: el.getAttribute('data-testid') || el.className,
        height: Math.round(el.getBoundingClientRect().height),
      }));
    });
    for (const item of tapHeights) {
      expect(item.height, `${item.id} tap target height`).toBeGreaterThanOrEqual(44);
    }
    expect(pageErrors).toEqual([]);
  });
});
