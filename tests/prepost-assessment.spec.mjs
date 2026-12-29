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

  test('4. Teacher toggles weekly Pre/Post controls, previews w01 Pre-test without saving, and inspects student 17-week gain', async ({ page }) => {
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

    // Teacher previews #/unit/w01/pretest without persisting teacher submission
    await page.goto(`${baseUrl}/index.html#/unit/w01/pretest`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('assessment-runner')).toBeVisible();
    await page.locator('input[data-item-id="mock-w01-q01"][value="ง"]').check();
    await page.locator('input[data-item-id="mock-w01-q02"][value="ข"]').check();
    await page.locator('input[data-item-id="mock-w01-q03"][value="ค"]').check();
    await page.getByTestId('assessment-submit-btn').click();
    await expect(page.getByTestId('assessment-result')).toContainText('โหมดครู');

    const teacherSubCount = await page.evaluate(() => {
      const subs = window.__mockSupabaseState.assessmentSubmissions['uuid-teacher-test'];
      return subs ? Object.keys(subs).length : 0;
    });
    expect(teacherSubCount).toBe(0);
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

    for (const vp of [{ width: 320, height: 844 }, { width: 390, height: 844 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }]) {
      await page.setViewportSize(vp);
      await page.goto(`${baseUrl}/index.html#/unit/w01/pretest`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('assessment-runner')).toBeVisible();
      const runnerOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(runnerOverflow).toBeLessThanOrEqual(0);

      await page.goto(`${baseUrl}/index.html#/progress`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('progress-panel')).toBeVisible();
      const progOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(progOverflow).toBeLessThanOrEqual(0);
    }
  });
});
