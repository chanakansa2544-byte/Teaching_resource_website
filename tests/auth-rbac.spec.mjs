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

test.describe('v3.0.0 Phase 1 & 2: Auth Gate & RBAC', () => {
  test('1. Unauthenticated visitors are redirected to #/login with zero home flash', async ({ page }) => {
    await mockSupabase(page, { loggedIn: false });
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('login-view')).toBeVisible();
    expect(page.url()).toContain('#/login');
    await expect(page.locator('.topbar-nav')).toBeHidden();
    await expect(page.getByTestId('signout-btn')).toBeHidden();
    await expect(page.locator('#app-main')).not.toContainText('ประมวลรายวิชา 21900-1005 (72 ชั่วโมง');

    // Also blocks direct unit routes
    await page.evaluate(() => { window.location.hash = '#/unit/w08/lab'; });
    await expect(page.getByTestId('login-view')).toBeVisible();
    expect(page.url()).toContain('#/login');
  });

  test('2. Sign-up validates fields (no full-name input, consent required) and shows roster greeting', async ({ page }) => {
    await mockSupabase(page, { loggedIn: false });
    await page.goto(`${baseUrl}/index.html#/login`, { waitUntil: 'domcontentloaded' });

    await page.getByTestId('tab-signup').click();
    const form = page.getByTestId('signup-form');
    await expect(form).toBeVisible();
    // Must NOT contain any full_name input
    await expect(form.locator('input[name="full_name"]')).toHaveCount(0);

    // Rejects missing consent
    await page.locator('#signup-class-code').fill('TEST-9K2M4');
    await page.locator('#signup-student-code').fill('TEST0002');
    await page.locator('#signup-password').fill('TestPass123!');
    await page.locator('#signup-confirm-password').fill('TestPass123!');
    await page.getByTestId('signup-submit-btn').click();
    await expect(page.getByTestId('login-error')).toContainText('ยอมรับข้อตกลง');

    // Rejects invalid/closed class code
    await page.getByTestId('signup-consent').check();
    await page.locator('#signup-class-code').fill('TESTCLOSED-2H5N');
    await page.getByTestId('signup-submit-btn').click();
    await expect(page.getByTestId('login-error')).toContainText('สมัครไม่สำเร็จ');

    // Succeeds with valid TEST class code + unclaimed TEST0002
    await page.locator('#signup-class-code').fill('TEST-9K2M4');
    await page.getByTestId('signup-submit-btn').click();
    await expect(page.getByTestId('signup-welcome')).toBeVisible();
    await expect(page.getByTestId('signup-welcome')).toContainText('สวัสดี นางสาวทดสอบ ระบบสอง');

    const consentAt = await page.evaluate(() => window.__mockSupabaseState.lastConsentAt);
    expect(consentAt).toBeTruthy();

    await page.getByTestId('welcome-continue-btn').click();
    await expect(page.getByTestId('signout-btn')).toBeVisible();
    expect(page.url()).toContain('#/home');
  });

  test('3. Sign-in and Sign-out clear netlab-progress-v1 cache and block protected routes', async ({ page }) => {
    await mockSupabase(page, { loggedIn: false });
    await page.goto(`${baseUrl}/index.html#/login`, { waitUntil: 'domcontentloaded' });

    await page.locator('#signin-student-code').fill('TEST0001');
    await page.locator('#signin-password').fill('TestPass123!');
    await page.getByTestId('signin-submit-btn').click();

    await expect(page.getByTestId('signout-btn')).toBeVisible();
    await expect(page.getByTestId('auth-user-badge')).toContainText('นายทดสอบ ระบบหนึ่ง');

    // Seed local progress cache, then sign out
    await page.evaluate(() => {
      window.localStorage.setItem('netlab-progress-v1', JSON.stringify({ version: 1, lessons: { w01: { studyRead: true } } }));
    });
    await page.getByTestId('signout-btn').click();

    await expect(page.getByTestId('login-view')).toBeVisible();
    expect(page.url()).toContain('#/login');
    const cached = await page.evaluate(() => window.localStorage.getItem('netlab-progress-v1'));
    expect(cached).toBeNull();
  });

  test('4. RBAC: student is redirected from #/teacher and legacy PIN is disabled; teacher accesses #/teacher', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'student' });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    expect(page.url()).toContain('#/home');
    await expect(page.getByTestId('teacher-view')).toHaveCount(0);

    // Legacy PIN unlock must always fail
    const pinResult = await page.evaluate(() => window.NetLab.teacherAuth.unlockWithPin('21900'));
    expect(pinResult).toBe(false);
    expect(await page.evaluate(() => window.NetLab.teacherAuth.isUnlocked())).toBe(false);

    // Teacher can access #/teacher (reload via about:blank so new mock client initializes)
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto('about:blank');
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-view')).toBeVisible();
    await expect(page.getByTestId('teacher-view')).toContainText('อาจารย์ทดสอบ ระบบ');
  });

  test('5. Mobile 390px Light & Dark Mode on #/login have zero overflow and >=48px buttons', async ({ page }) => {
    await mockSupabase(page, { loggedIn: false });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}/index.html#/login`, { waitUntil: 'domcontentloaded' });

    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `Overflow in ${theme} mode`).toBeLessThanOrEqual(0);
      const btnBox = await page.getByTestId('signin-submit-btn').boundingBox();
      expect(btnBox.height).toBeGreaterThanOrEqual(48);
    }
  });

  test('6. Hardening: frozen NetLab.auth, Thai keyboard DevTools block, workspace reset, cross-tab SIGNED_OUT & standalone lab gate', async ({ page }) => {
    // 6a. Unauthenticated standalone lab redirects to #/login
    await mockSupabase(page, { loggedIn: false });
    await page.goto(`${baseUrl}/labs/w08-binary-subnet.html`, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/index\.html#\/login$/);
    await expect(page.getByTestId('login-view')).toBeVisible();

    // 6b. Logged-in student hardening checks
    await mockSupabase(page, { loggedIn: true, role: 'student' });
    await page.goto('about:blank');
    await page.goto(`${baseUrl}/index.html#/unit/w01/study`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('signout-btn')).toBeVisible();

    // Attempt mutating frozen NetLab.auth.role
    const roleCheck = await page.evaluate(() => {
      try { window.NetLab.auth.role = 'teacher'; } catch (e) {}
      try { window.NetLab.auth.user = { id: 'fake' }; } catch (e) {}
      return {
        frozen: Object.isFrozen(window.NetLab.auth),
        role: window.NetLab.auth.role,
        isTeacher: window.NetLab.auth.isTeacher(),
      };
    });
    expect(roleCheck.frozen).toBe(true);
    expect(roleCheck.role).toBe('student');
    expect(roleCheck.isTeacher).toBe(false);

    // Thai keyboard layout Ctrl+Shift+KeyI ('ณ') must be blocked for students
    const blockedThai = await page.evaluate(() => {
      const before = window.NetLab.security.getTamperCount();
      const evt = new KeyboardEvent('keydown', { key: 'ณ', code: 'KeyI', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true });
      document.dispatchEvent(evt);
      return { prevented: evt.defaultPrevented, delta: window.NetLab.security.getTamperCount() - before };
    });
    expect(blockedThai.prevented).toBe(true);
    expect(blockedThai.delta).toBe(1);

    // Cross-tab SIGNED_OUT immediately clears protected view and redirects to #/login
    await page.evaluate(() => {
      window.__mockSupabaseState.session = null;
      window.__mockSupabaseState.authListeners.forEach((fn) => fn('SIGNED_OUT', null));
    });
    await expect(page.getByTestId('login-view')).toBeVisible();
    expect(page.url()).toContain('#/login');
  });

  test('7. Mobile 390px drawer keeps logged-in user badge visible while topbar pill hides', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'student' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('auth-user-badge')).toBeHidden();
    await page.locator('[data-menu-toggle]').click();
    await expect(page.locator('#mobile-drawer .auth-user-pill-block')).toBeVisible();
  });

  test('8. Signing out from post-signup Welcome Card clears card and shows sign-in form', async ({ page }) => {
    await mockSupabase(page, { loggedIn: false });
    await page.goto(`${baseUrl}/index.html#/login`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('tab-signup').click();
    await page.locator('#signup-class-code').fill('TEST-9K2M4');
    await page.locator('#signup-student-code').fill('TEST0002');
    await page.locator('#signup-password').fill('TestPass123!');
    await page.locator('#signup-confirm-password').fill('TestPass123!');
    await page.getByTestId('signup-consent').check();
    await page.getByTestId('signup-submit-btn').click();
    await expect(page.getByTestId('signup-welcome')).toBeVisible();

    await page.getByTestId('signout-btn').click();
    await expect(page.getByTestId('signup-welcome')).toHaveCount(0);
    await expect(page.getByTestId('signin-form')).toBeVisible();
  });

  test('9. Login password visibility toggles work and #/login placeholders exclude TEST0001 with 0 mobile overflow', async ({ page }) => {
    await mockSupabase(page, { loggedIn: false });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}/index.html#/login`, { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#signin-student-code')).not.toHaveAttribute('placeholder', /TEST0001/);
    const signinPw = page.locator('#signin-password');
    const toggleSignin = page.getByTestId('toggle-signin-password');
    await expect(signinPw).toHaveAttribute('type', 'password');
    await expect(toggleSignin).toHaveAttribute('aria-pressed', 'false');
    await toggleSignin.click();
    await expect(signinPw).toHaveAttribute('type', 'text');
    await expect(toggleSignin).toHaveAttribute('aria-pressed', 'true');
    await toggleSignin.click();
    await expect(signinPw).toHaveAttribute('type', 'password');

    await page.getByTestId('tab-signup').click();
    await expect(page.locator('#signup-student-code')).not.toHaveAttribute('placeholder', /TEST0001/);
    await page.getByTestId('toggle-signup-password').click();
    await expect(page.locator('#signup-password')).toHaveAttribute('type', 'text');
    await page.getByTestId('toggle-signup-confirm-password').click();
    await expect(page.locator('#signup-confirm-password')).toHaveAttribute('type', 'text');

    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `Login toggle overflow in ${theme} mode`).toBeLessThanOrEqual(0);
    }
  });

  test('10. Student RBAC blocks teacher delete/cleanup/release RPCs and class_codes/roster mutations', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'student' });
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('signout-btn')).toBeVisible();

    const rbacRes = await page.evaluate(async () => {
      const db = window.NetLab.db;
      const delCode = await db.rpc('teacher_delete_class_code', { p_code: 'TEST-9K2M4' });
      const cleanupCodes = await db.rpc('teacher_cleanup_inactive_class_codes');
      const releaseStudent = await db.rpc('teacher_release_student', { p_student_code: 'TEST0001' });

      const ccSelect = await db.from('class_codes').select('*');
      const ccInsert = await db.from('class_codes').insert({ code: 'HACK-11111', class_name: 'TEST', active: true });
      const ccUpdate = await db.from('class_codes').update({ active: false }).eq('code', 'TEST-9K2M4');
      const ccDelete = await db.from('class_codes').delete().eq('code', 'TEST-9K2M4');

      const rosterSelect = await db.from('roster').select('*');
      const rosterInsert = await db.from('roster').insert({ student_code: 'HACK99', full_name: 'Hack', class_name: 'TEST' });
      const rosterUpdate = await db.from('roster').update({ full_name: 'Hack' }).eq('student_code', 'TEST0001');
      const rosterDelete = await db.from('roster').delete().eq('student_code', 'TEST0002');
      const itemsSelect = await db.from('assessment_items').select('*');

      return {
        delCode,
        cleanupCodes,
        releaseStudent,
        ccSelect,
        ccInsert,
        ccUpdate,
        ccDelete,
        rosterSelect,
        rosterInsert,
        rosterUpdate,
        rosterDelete,
        itemsSelect,
        classCodeStillExists: Boolean(window.__mockSupabaseState.classCodes['TEST-9K2M4']),
        closedCodeStillExists: Boolean(window.__mockSupabaseState.classCodes['TESTCLOSED-2H5N']),
        studentStillClaimed: Boolean(window.__mockSupabaseState.roster[0].claimed_by),
      };
    });

    expect(rbacRes.delCode.data).toBeNull();
    expect(rbacRes.delCode.error && rbacRes.delCode.error.message).toBe('forbidden');
    expect(rbacRes.cleanupCodes.data).toBeNull();
    expect(rbacRes.cleanupCodes.error && rbacRes.cleanupCodes.error.message).toBe('forbidden');
    expect(rbacRes.releaseStudent.data).toBeNull();
    expect(rbacRes.releaseStudent.error && rbacRes.releaseStudent.error.message).toBe('forbidden');

    expect(rbacRes.ccSelect.data).toEqual([]);
    expect(rbacRes.ccInsert.data).toBeNull();
    expect(rbacRes.ccInsert.error).toBeTruthy();
    expect(rbacRes.ccUpdate.data).toBeNull();
    expect(rbacRes.ccUpdate.error).toBeTruthy();
    expect(rbacRes.ccDelete.data).toBeNull();
    expect(rbacRes.ccDelete.error).toBeTruthy();

    expect(rbacRes.rosterSelect.data.length).toBe(1);
    expect(rbacRes.rosterSelect.data[0].student_code).toBe('TEST0001');
    expect(rbacRes.rosterInsert.data).toBeNull();
    expect(rbacRes.rosterInsert.error).toBeTruthy();
    expect(rbacRes.rosterUpdate.data).toBeNull();
    expect(rbacRes.rosterUpdate.error).toBeTruthy();
    expect(rbacRes.rosterDelete.data).toBeNull();
    expect(rbacRes.rosterDelete.error).toBeTruthy();
    expect(rbacRes.itemsSelect.data).toEqual([]);

    expect(rbacRes.classCodeStillExists).toBe(true);
    expect(rbacRes.closedCodeStillExists).toBe(true);
    expect(rbacRes.studentStillClaimed).toBe(true);
  });
});
