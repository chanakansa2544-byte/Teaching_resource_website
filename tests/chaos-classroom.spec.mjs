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

async function assertTopbarAndViewportClean(page, label, width) {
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
        clipped.push({
          tag: el.tagName.toLowerCase(),
          cls: el.className,
          left: Math.round(r.left * 10) / 10,
          right: Math.round(r.right * 10) / 10,
          innerWidth,
        });
      }
      items.push({
        label: el.getAttribute('data-testid') || el.className || el.tagName,
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
      });
    });

    const overlaps = [];
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        const xOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const yOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (xOverlap > 2 && yOverlap > 2) {
          overlaps.push({ a: a.label, b: b.label, xOverlap: Math.round(xOverlap) });
        }
      }
    }
    return { innerWidth, scrollWidth, bodyScrollWidth, clipped, overlaps };
  });

  expect(metrics.scrollWidth, `${label} @ ${width}px doc overflow`).toBeLessThanOrEqual(metrics.innerWidth);
  expect(metrics.bodyScrollWidth, `${label} @ ${width}px body overflow`).toBeLessThanOrEqual(metrics.innerWidth);
  expect(metrics.clipped, `${label} @ ${width}px topbar clipped`).toEqual([]);
  expect(metrics.overlaps, `${label} @ ${width}px topbar overlap`).toEqual([]);
}

test.describe('v3.0.0 Classroom Chaos, Responsive Matrix & Abuse Suite', () => {
  test('1. Responsive Topbar & Viewport Matrix (320..1440px) for Student & Teacher without clipping or overlap', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const widths = [320, 390, 640, 768, 960, 1024, 1150, 1200, 1280, 1360, 1440];

    // Student views
    await mockSupabase(page, { loggedIn: true, role: 'student', fullName: 'นางสาวทดสอบ ระบบสอง' });
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('signout-btn')).toBeVisible();

    for (const w of widths) {
      await page.setViewportSize({ width: w, height: 844 });
      for (const hash of ['#/home', '#/progress', '#/unit/w01/study']) {
        await page.evaluate((h) => { window.location.hash = h; }, hash);
        await page.waitForTimeout(40);
        await assertTopbarAndViewportClean(page, `student:${hash}`, w);
      }
    }

    // Teacher views (6 nav links including แดชบอร์ดครู) across all teacher routes
    await mockSupabase(page, { loggedIn: true, role: 'teacher', fullName: 'อาจารย์ทดสอบ สอง' });
    await page.goto('about:blank');
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-roster-table')).toBeVisible();

    const teacherRoutes = ['#/teacher', '#/home', '#/roadmap', '#/glossary', '#/progress', '#/unit/w01/practice'];
    for (const w of widths) {
      await page.setViewportSize({ width: w, height: 844 });
      for (const hash of teacherRoutes) {
        await page.evaluate((h) => { window.location.hash = h; }, hash);
        await page.waitForTimeout(35);
        await assertTopbarAndViewportClean(page, `teacher:${hash}`, w);
      }
      if (w >= 960) {
        await expect(page.getByTestId('signout-btn')).toBeVisible();
        await expect(page.locator('[data-theme-toggle]')).toBeVisible();
      }
    }

    // Also dark mode & #/login at mobile + mid + desktop widths
    await mockSupabase(page, { loggedIn: false });
    await page.goto('about:blank');
    await page.goto(`${baseUrl}/index.html#/login`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    for (const w of [320, 390, 960, 1280]) {
      await page.setViewportSize({ width: w, height: 844 });
      await assertTopbarAndViewportClean(page, 'anon-dark:#/login', w);
    }

    expect(errors).toEqual([]);
  });

  test('2. Mischievous Student Inputs: XSS, SQLi, Emojis, 3000-char Garbage, Worksheet Spam & Rapid Route Hopping', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const payloads = [
      '<img src=x onerror="window.__chaosXss=1">',
      '<script>window.__chaosXss=2</script>',
      "' OR 1=1; -- DROP TABLE roster; --",
      '😎🔥🧪💥',
      'ก'.repeat(3000),
    ];

    // 2a. Sign-in / Sign-up garbage & whitespace tricks
    await mockSupabase(page, { loggedIn: false });
    await page.goto(`${baseUrl}/index.html#/login`, { waitUntil: 'domcontentloaded' });
    for (const p of payloads) {
      await page.locator('#signin-student-code').fill(p);
      await page.locator('#signin-password').fill(p);
      await page.getByTestId('signin-submit-btn').click();
      await expect(page.getByTestId('login-error')).toBeVisible();
    }

    // 2b. Logged-in abuse: global search, glossary search, worksheet input, anti-skip practice, spam clicks, route hopping
    await mockSupabase(page, { loggedIn: true, role: 'student' });
    await page.goto('about:blank');
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('signout-btn')).toBeVisible();

    for (const p of payloads) {
      await page.locator('#global-search-input').fill(p);
      await page.waitForTimeout(20);
    }

    await page.evaluate(() => { window.location.hash = '#/glossary'; });
    await expect(page.getByTestId('glossary-search-input')).toBeVisible();
    for (const p of payloads) {
      await page.getByTestId('glossary-search-input').fill(p);
    }

    // Practice anti-skip evidence: repeated chars & 3-char garbage must NOT verify
    await page.evaluate(() => { window.location.hash = '#/unit/w01/practice'; });
    const practiceInput = page.locator('[data-verify-evidence], [data-verify-input]').first();
    const practiceBtn = page.locator('[data-verify-submit]').first();
    await expect(practiceInput).toBeVisible();
    await practiceInput.fill('aaaaaaaaaaaaaaaaaaaaa');
    await practiceBtn.click();
    const stepVerified = await page.locator('[data-practice-step]').first().getAttribute('data-verified');
    expect(stepVerified).toBe('false');

    // Worksheet XSS payload + 5x rapid spam clicks -> 3s dedupe limits to 1 score insert
    await page.evaluate(() => { window.location.hash = '#/unit/w01/study'; });
    const wsInput = page.locator('.quiz-input, .quiz-textarea').first();
    if (await wsInput.count() > 0) {
      await wsInput.fill(payloads[0]);
    }
    const checkBtn = page.getByTestId('check-worksheet-btn');
    for (let i = 0; i < 5; i++) {
      await checkBtn.click();
    }
    await page.waitForTimeout(300);
    const insertsCount = await page.evaluate(() => window.__mockSupabaseState.scoreInserts.length);
    expect(insertsCount).toBe(1);

    // Rapid route hopping 12 times
    const hops = ['#/home', '#/unit/w08/lab', '#/unit/w09/study', '#/glossary', '#/progress', '#/unit/w13/lab'];
    for (let i = 0; i < 12; i++) {
      const target = hops[i % hops.length];
      await page.evaluate((h) => { window.location.hash = h; }, target);
      await page.waitForTimeout(25);
    }
    await page.waitForTimeout(100);

    expect(await page.evaluate(() => Boolean(window.__chaosXss))).toBe(false);
    expect(pageErrors).toEqual([]);
  });

  test('3. Cheating & Privilege Escalation Attempts + Editable Contextmenu Safety', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await mockSupabase(page, { loggedIn: true, role: 'student' });
    await page.goto(`${baseUrl}/index.html#/unit/w01/study`, { waitUntil: 'domcontentloaded' });

    // Escalation attempts in DevTools context
    const cheatResults = await page.evaluate(() => {
      try { window.NetLab.auth.role = 'teacher'; } catch (e) {}
      const pin = window.NetLab.teacherAuth.unlockWithPin('21900');
      const bypass = window.NetLab.security.setTeacherBypass(true);
      const markAll = window.NetLab.progress.markAllComplete();
      return {
        role: window.NetLab.auth.role,
        isUnlocked: window.NetLab.teacherAuth.isUnlocked(),
        pin,
        bypass,
        markAll,
      };
    });
    expect(cheatResults).toEqual({
      role: 'student',
      isUnlocked: false,
      pin: false,
      bypass: false,
      markAll: false,
    });

    // Student RPC abuse attempts on teacher delete/cleanup RPCs must fail with forbidden
    const rpcAbuse = await page.evaluate(async () => {
      const del = await window.NetLab.db.rpc('teacher_delete_class_code', { p_code: 'TEST-9K2M4' });
      const cln = await window.NetLab.db.rpc('teacher_cleanup_inactive_class_codes');
      return {
        delErr: del.error && del.error.message,
        clnErr: cln.error && cln.error.message,
        codeIntact: Boolean(window.__mockSupabaseState.classCodes['TEST-9K2M4']),
      };
    });
    expect(rpcAbuse).toEqual({
      delErr: 'forbidden',
      clnErr: 'forbidden',
      codeIntact: true,
    });

    // Right-click on non-input is blocked, but right-click inside quiz input is allowed
    const ctxChecks = await page.evaluate(() => {
      const bodyEvt = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      document.body.dispatchEvent(bodyEvt);
      const inputEl = document.querySelector('#global-search-input');
      const inputEvt = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      inputEl.dispatchEvent(inputEvt);
      return { bodyBlocked: bodyEvt.defaultPrevented, inputBlocked: inputEvt.defaultPrevented };
    });
    expect(ctxChecks.bodyBlocked).toBe(true);
    expect(ctxChecks.inputBlocked).toBe(false);

    // Tampering score banner DOM reverts automatically
    await page.getByTestId('check-worksheet-btn').click();
    const banner = page.getByTestId('worksheet-score-banner');
    await expect(banner).toBeVisible();
    const beforeText = await banner.textContent();
    await page.evaluate(() => {
      document.querySelector('[data-testid="worksheet-score-banner"]').textContent = '10 / 10 (100%) เต็ม!';
    });
    await page.waitForTimeout(80);
    await expect(banner).toHaveText(beforeText);

    expect(pageErrors).toEqual([]);
  });

  test('4. Shared-PC Chaos: Back-button after Sign Out, Cross-Student RAM Quiz Isolation & Corrupted Storage', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await mockSupabase(page, { loggedIn: false });
    await page.goto(`${baseUrl}/index.html#/login`, { waitUntil: 'domcontentloaded' });

    // Student 1 signs in, answers worksheet, checks it, then signs out
    await page.locator('#signin-student-code').fill('TEST0001');
    await page.locator('#signin-password').fill('TestPass123!');
    await page.getByTestId('signin-submit-btn').click();
    await expect(page.getByTestId('signout-btn')).toBeVisible();

    await page.evaluate(() => { window.location.hash = '#/unit/w01/study'; });
    const qInput = page.locator('.quiz-input').first();
    await expect(qInput).toBeVisible();
    await qInput.fill('StudentA-Secret-Answer');
    await page.getByTestId('check-worksheet-btn').click();
    await expect(page.getByTestId('worksheet-score-banner')).toBeVisible();

    await page.getByTestId('signout-btn').click();
    await expect(page.getByTestId('login-view')).toBeVisible();

    // Pressing browser Back must NOT return Student A's worksheet view
    await page.goBack();
    await page.waitForTimeout(120);
    await expect(page.getByTestId('login-view')).toBeVisible();
    expect(page.url()).toContain('#/login');

    // Re-login in SAME page context (mock session switched to clean student) -> worksheet RAM state must be empty!
    await page.locator('#signin-student-code').fill('TEST0001');
    await page.locator('#signin-password').fill('TestPass123!');
    await page.getByTestId('signin-submit-btn').click();
    await expect(page.getByTestId('signout-btn')).toBeVisible();
    await page.evaluate(() => { window.location.hash = '#/unit/w01/study'; });
    await expect(page.locator('.quiz-input').first()).toHaveValue('');
    await expect(page.getByTestId('worksheet-score-banner')).toHaveCount(0);

    // Corrupt localStorage payloads recover cleanly
    for (const bad of ['{bad json', 'null', '[]', JSON.stringify({ lessons: 'oops', flashcards: 123 })]) {
      await page.evaluate((val) => {
        window.localStorage.setItem('netlab-progress-v1', val);
      }, bad);
      await page.evaluate(() => { window.location.hash = '#/progress'; });
      await expect(page.getByTestId('progress-panel')).toBeVisible();
    }

    expect(pageErrors).toEqual([]);
  });

  test('5. Resize & Modal/Drawer Chaos (Drawer 390->1440->390, Teacher Modal Escape & Mobile Resize)', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await mockSupabase(page, { loggedIn: true, role: 'student' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-menu-toggle]').click();
    await expect(page.locator('#mobile-drawer')).toBeVisible();

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(80);
    await assertTopbarAndViewportClean(page, 'drawer-resize-desktop', 1440);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(80);
    await page.evaluate(() => { window.location.hash = '#/roadmap'; });
    await expect(page.locator('#mobile-drawer')).toBeHidden();
    await assertTopbarAndViewportClean(page, 'drawer-resize-mobile', 390);

    // Teacher modal Escape + resize chaos
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto('about:blank');
    await page.setViewportSize({ width: 1280, height: 844 });
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-roster-table')).toBeVisible();

    await page.locator('[data-student-row="TEST0001"] [data-action="reset-pw"]').click();
    await expect(page.getByTestId('teacher-reset-pw-modal')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(50);
    const modalOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(modalOverflow).toBeLessThanOrEqual(0);

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('teacher-reset-pw-modal')).toHaveCount(0);
    await page.setViewportSize({ width: 1280, height: 844 });
    await assertTopbarAndViewportClean(page, 'teacher-post-modal-resize', 1280);

    expect(pageErrors).toEqual([]);
  });
});
