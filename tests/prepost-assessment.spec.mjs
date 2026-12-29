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

test.describe('v3.0.0 Per-Week Pre-test / Post-test (Weeks 1–17)', () => {
  test('1. Student takes w01 Pre-test inside unit workspace, cannot retake w01, and can take w02 Pre-test independently', async ({ page }) => {
    await mockSupabase(page, {
      loggedIn: true,
      role: 'student',
    });

    await page.goto(`${baseUrl}/index.html#/unit/w01/pretest`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('pillar-tab-pretest')).toBeVisible();
    await expect(page.getByTestId('pillar-tab-posttest')).toBeVisible();
    await expect(page.getByTestId('assessment-runner')).toBeVisible();
    await expect(page.getByTestId('assessment-runner')).toHaveAttribute('data-week', 'w01');
    await expect(page.getByTestId('assessment-timer')).toBeVisible();
    await expect(page.getByTestId('assessment-answered-count')).toContainText('0 / 3');

    await page.locator('input[data-item-id="mock-w01-q01"][value="ง"]').check();
    await page.locator('input[data-item-id="mock-w01-q02"][value="ข"]').check();
    await page.locator('input[data-item-id="mock-w01-q03"][value="ค"]').check();
    await expect(page.getByTestId('assessment-answered-count')).toContainText('3 / 3');

    await page.getByTestId('assessment-submit-btn').click();
    await expect(page.getByTestId('assessment-result')).toBeVisible();
    await expect(page.getByTestId('assessment-result-score')).toContainText('3 / 3');

    // Switch to slides tab then back to pretest: must show recorded result and block retake
    await page.getByTestId('pillar-tab-slides').click();
    await expect(page.getByTestId('assessment-runner')).toHaveCount(0);
    await page.getByTestId('pillar-tab-pretest').click();
    await expect(page.getByTestId('assessment-result')).toBeVisible();
    await expect(page.getByTestId('assessment-result-score')).toContainText('3 / 3');
    await expect(page.getByTestId('assessment-runner')).toHaveCount(0);

    // Navigate to w02 Pre-test: must be open & independent
    await page.goto(`${baseUrl}/index.html#/unit/w02/pretest`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('assessment-runner')).toBeVisible();
    await expect(page.getByTestId('assessment-runner')).toHaveAttribute('data-week', 'w02');
    await expect(page.locator('input[data-item-id="mock-w02-q01"]')).toHaveCount(4);
  });

  test('2. Student completes w01 Pre-test (1/3) and Post-test (3/3), sees +2 gain, and verifies #/progress table', async ({ page }) => {
    await mockSupabase(page, {
      loggedIn: true,
      role: 'student',
    });

    // Submit Pre-test with 1 correct, 2 wrong
    await page.goto(`${baseUrl}/index.html#/unit/w01/pretest`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('assessment-runner')).toBeVisible();
    await page.locator('input[data-item-id="mock-w01-q01"][value="ง"]').check(); // right
    await page.locator('input[data-item-id="mock-w01-q02"][value="ก"]').check(); // wrong
    await page.locator('input[data-item-id="mock-w01-q03"][value="ก"]').check(); // wrong
    await page.getByTestId('assessment-submit-btn').click();
    await expect(page.getByTestId('assessment-result-score')).toContainText('1 / 3');

    // Submit Post-test with all 3 correct
    await page.getByTestId('pillar-tab-posttest').click();
    await expect(page.getByTestId('assessment-runner')).toBeVisible();
    await expect(page.getByTestId('assessment-runner')).toHaveAttribute('data-kind', 'posttest');
    await page.locator('input[data-item-id="mock-w01-q01"][value="ง"]').check();
    await page.locator('input[data-item-id="mock-w01-q02"][value="ข"]').check();
    await page.locator('input[data-item-id="mock-w01-q03"][value="ค"]').check();
    await page.getByTestId('assessment-submit-btn').click();

    await expect(page.getByTestId('assessment-result-score')).toContainText('3 / 3');
    await expect(page.getByTestId('assessment-gain-box')).toBeVisible();
    await expect(page.getByTestId('assessment-gain-delta')).toContainText('+2');

    // Check #/progress table displays w01 pre, post, and gain +2
    await page.goto(`${baseUrl}/index.html#/progress`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('student-pre-w01')).toContainText('1/3');
    await expect(page.getByTestId('student-post-w01')).toContainText('3/3');
    await expect(page.getByTestId('student-gain-w01')).toContainText('+2');
  });

  test('3. Closed week Post-test blocks student runner cleanly', async ({ page }) => {
    await mockSupabase(page, {
      loggedIn: true,
      role: 'student',
      weeklyAssessmentOpen: {
        w01: { pretest: true, posttest: false },
      },
    });

    await page.goto(`${baseUrl}/index.html#/unit/w01/posttest`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('assessment-closed')).toBeVisible();
    await expect(page.getByTestId('assessment-runner')).toHaveCount(0);
  });

  test('4. Teacher inspects w01 Pre/Post questions & answer keys with no timer/submit, and student RLS blocks assessment_items', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await mockSupabase(page, {
      loggedIn: true,
      role: 'teacher',
      weeklyAssessmentOpen: {
        w01: { pretest: true, posttest: false },
      },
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
    await expect(page.getByTestId('teacher-assessment-controls')).toBeVisible();
    await expect(page.getByTestId('teacher-assess-week-select')).toHaveValue('w01');
    await expect(page.locator('tr[data-student-row="TEST0001"]')).toContainText('6/10');
    await expect(page.locator('tr[data-student-row="TEST0001"]')).toContainText('9/10');

    // Toggle w01 Post-test open
    const togglePostBtn = page.getByTestId('toggle-posttest-btn');
    await expect(togglePostBtn).toContainText('เปิดให้เข้าสอบ');
    await togglePostBtn.click();
    await expect(page.getByTestId('teacher-notice')).toContainText('เปิด แบบทดสอบหลังเรียน W01');
    await expect(page.getByTestId('toggle-posttest-btn')).toContainText('ปิดระบบสอบ');

    // Teacher inspects student 17-week table in #/progress/TEST0001
    await page.goto(`${baseUrl}/index.html#/progress/TEST0001`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-pre-w01')).toContainText('6/10');
    await expect(page.getByTestId('teacher-post-w01')).toContainText('9/10');
    await expect(page.getByTestId('teacher-gain-w01')).toContainText('+3');

    // Click "เปิดดูข้อสอบ W01" on #/teacher -> #/unit/w01/pretest opens teacher inspector immediately
    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-assessment-preview-link')).toContainText('เปิดดูข้อสอบ W01');
    await page.getByTestId('teacher-assessment-preview-link').click();

    await expect(page.getByTestId('teacher-assessment-inspector')).toBeVisible();
    await expect(page.getByTestId('teacher-assessment-inspector')).toHaveAttribute('data-week', 'w01');
    await expect(page.getByTestId('teacher-assessment-inspector')).toHaveAttribute('data-kind', 'pretest');
    await expect(page.getByTestId('assessment-timer')).toHaveCount(0);
    await expect(page.getByTestId('assessment-runner')).toHaveCount(0);
    await expect(page.getByTestId('assessment-submit-btn')).toHaveCount(0);

    for (const [itemId, key, choiceText] of [
      ['mock-w01-q01', 'ง', 'Correct Key D'],
      ['mock-w01-q02', 'ข', 'Correct Key B'],
      ['mock-w01-q03', 'ค', 'Correct Key C'],
    ]) {
      const qCard = page.getByTestId(`teacher-inspector-question-${itemId}`);
      await expect(qCard).toBeVisible();
      await expect(qCard.locator('.teacher-inspector-choice')).toHaveCount(4);
      await expect(page.getByTestId(`teacher-answer-key-${itemId}`)).toContainText(`เฉลย: ${key}`);
      await expect(page.getByTestId(`teacher-choice-correct-${itemId}`)).toContainText(choiceText);
    }

    // Switch to #/unit/w01/posttest -> also renders teacher inspector with zero timer/submit
    await page.getByTestId('pillar-tab-posttest').click();
    await expect(page.getByTestId('teacher-assessment-inspector')).toBeVisible();
    await expect(page.getByTestId('teacher-assessment-inspector')).toHaveAttribute('data-kind', 'posttest');
    await expect(page.getByTestId('assessment-timer')).toHaveCount(0);
    await expect(page.getByTestId('assessment-runner')).toHaveCount(0);
    await expect(page.getByTestId('assessment-submit-btn')).toHaveCount(0);
    await expect(page.getByTestId('teacher-answer-key-mock-w01-q01')).toContainText('เฉลย: ง');

    // Out-of-range weeks fail closed without querying assessment_items
    await page.goto(`${baseUrl}/index.html#/unit/w99/pretest`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-assessment-inspector')).toHaveCount(0);

    // Teacher submissions stay absent & mock builders are strict thenables (no .catch / .finally)
    const teacherCheck = await page.evaluate(() => {
      const subs = window.__mockSupabaseState.assessmentSubmissions['uuid-teacher-test'];
      const rpcBuilder = window.NetLab.db.rpc('get_weekly_prepost_status', { p_week: null });
      const queryBuilder = window.NetLab.db.from('assessment_items').select('*');
      const singleBuilder = queryBuilder.single();
      return {
        teacherSubCount: subs ? Object.keys(subs).length : 0,
        rpcCatchType: typeof rpcBuilder.catch,
        rpcFinallyType: typeof rpcBuilder.finally,
        queryCatchType: typeof queryBuilder.catch,
        singleCatchType: typeof singleBuilder.catch,
      };
    });
    expect(teacherCheck.teacherSubCount).toBe(0);
    expect(teacherCheck.rpcCatchType).toBe('undefined');
    expect(teacherCheck.rpcFinallyType).toBe('undefined');
    expect(teacherCheck.queryCatchType).toBe('undefined');
    expect(teacherCheck.singleCatchType).toBe('undefined');

    // RLS isolation: student role querying assessment_items gets [] and still uses normal exam runner with timer
    await mockSupabase(page, { loggedIn: true, role: 'student' });
    await page.goto('about:blank');
    await page.goto(`${baseUrl}/index.html#/unit/w01/pretest`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('assessment-runner')).toBeVisible();
    await expect(page.getByTestId('assessment-timer')).toBeVisible();
    await expect(page.getByTestId('teacher-assessment-inspector')).toHaveCount(0);

    const studentItemsRes = await page.evaluate(async () => {
      return window.NetLab.db
        .from('assessment_items')
        .select('item_id, answer_key')
        .eq('set_code', 'weekly')
        .eq('week', 1);
    });
    expect(studentItemsRes.data).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('5. Navigation hygiene (no standalone assessment button or GitHub links) and 320–1440px responsive overflow check', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'student' });

    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('home-assessment-cta')).toHaveCount(0);
    await expect(page.getByTestId('home-assessment-card')).toHaveCount(0);
    await expect(page.locator('.topbar-nav a[href="#/assessment"]')).toHaveCount(0);

    const hasGithubLink = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a'));
      return links.some((a) => /github\.com|คลังโค้ด/i.test((a.href || '') + ' ' + (a.textContent || '')));
    });
    expect(hasGithubLink).toBe(false);

    // Legacy #/assessment hash redirects cleanly to #/progress
    await page.goto(`${baseUrl}/index.html#/assessment`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('progress-panel')).toBeVisible();

    const viewports = [
      { width: 320, height: 844 },
      { width: 390, height: 844 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto(`${baseUrl}/index.html#/unit/w01/pretest`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('assessment-runner')).toBeVisible();
      const runnerOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(runnerOverflow, `Student runner overflow at ${vp.width}px`).toBeLessThanOrEqual(0);

      await page.goto(`${baseUrl}/index.html#/progress`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('progress-panel')).toBeVisible();
      const progOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(progOverflow, `Progress overflow at ${vp.width}px`).toBeLessThanOrEqual(0);
    }

    // Teacher inspector responsive check (320px, 390px, 1024px, 1440px in Light & Dark themes)
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    await page.goto('about:blank');
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.goto(`${baseUrl}/index.html#/unit/w01/pretest`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('teacher-assessment-inspector')).toBeVisible();
      for (const theme of ['light', 'dark']) {
        await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
        const inspectorOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(inspectorOverflow, `Teacher inspector overflow at ${vp.width}px (${theme})`).toBeLessThanOrEqual(0);
      }
    }
  });

  test('6. Hygiene: zero .catch()/.finally() on Supabase builders and zero GitHub links across teacher & student views', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'teacher' });
    for (const hash of ['#/home', '#/teacher', '#/roadmap', '#/glossary', '#/progress']) {
      await page.goto(`${baseUrl}/index.html${hash}`, { waitUntil: 'domcontentloaded' });
      const hasGithubLink = await page.evaluate(() => {
        const links = Array.from(document.querySelectorAll('a'));
        return links.some((a) => /github\.com|คลังโค้ด/i.test((a.href || '') + ' ' + (a.textContent || '')));
      });
      expect(hasGithubLink, `GitHub link found on ${hash}`).toBe(false);
    }

    const builderCheck = await page.evaluate(() => {
      const db = window.NetLab.db;
      const builders = [
        db.from('class_codes').select('*'),
        db.from('progress').upsert({}),
        db.rpc('teacher_delete_class_code', { p_code: 'TEST-9K2M4' }),
        db.rpc('teacher_cleanup_inactive_class_codes'),
      ];
      return builders.map((b) => ({
        hasThen: typeof b.then === 'function',
        catchType: typeof b.catch,
        finallyType: typeof b.finally,
      }));
    });
    for (const b of builderCheck) {
      expect(b.hasThen).toBe(true);
      expect(b.catchType).toBe('undefined');
      expect(b.finallyType).toBe('undefined');
    }

    // Static check on assets/js/*.js: zero direct .catch( on Supabase builders
    const jsDir = path.join(ROOT_DIR, 'assets', 'js');
    async function collectJs(dir) {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      let files = [];
      for (const e of entries) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) files = files.concat(await collectJs(full));
        else if (e.name.endsWith('.js')) files.push(full);
      }
      return files;
    }
    const jsFiles = await collectJs(jsDir);
    for (const f of jsFiles) {
      const src = await fs.readFile(f, 'utf8');
      expect(src, `Direct .rpc/.from .catch in ${path.relative(ROOT_DIR, f)}`).not.toMatch(/\.(?:rpc|from)\([^)]*\)[\s\S]{0,160}\.\s*(?:catch|finally)\s*\(/);
    }
  });
});
