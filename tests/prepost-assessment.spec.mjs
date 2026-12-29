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

test.describe('v3.0.0 Pre-test / Post-test (Set A)', () => {
  test('1. Student sees Pre-test open and Post-test closed, and direct navigation to closed Post-test is blocked', async ({ page }) => {
    await mockSupabase(page, {
      loggedIn: true,
      role: 'student',
      assessmentOpen: { pretest: true, posttest: false },
    });

    await page.goto(`${baseUrl}/index.html#/assessment`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('assessment-hub-grid')).toBeVisible();
    await expect(page.getByTestId('assessment-status-pretest')).toContainText('เปิดให้เข้าสอบ');
    await expect(page.getByTestId('assessment-status-posttest')).toContainText('ยังไม่เปิดสอบ');
    await expect(page.getByTestId('assessment-start-btn-pretest')).toBeVisible();
    await expect(page.getByTestId('assessment-locked-btn-posttest')).toBeDisabled();

    // Direct navigation to closed posttest must not render items
    await page.goto(`${baseUrl}/index.html#/assessment/posttest`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('assessment-closed')).toBeVisible();
    await expect(page.getByTestId('assessment-runner')).toHaveCount(0);
  });

  test('2. Student completes Pre-test, receives server-graded score, cannot retake, and sees score in #/progress', async ({ page }) => {
    await mockSupabase(page, {
      loggedIn: true,
      role: 'student',
      assessmentOpen: { pretest: true, posttest: false },
    });

    await page.goto(`${baseUrl}/index.html#/assessment/pretest`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('assessment-runner')).toBeVisible();
    await expect(page.getByTestId('assessment-timer')).toBeVisible();
    await expect(page.getByTestId('assessment-answered-count')).toContainText('0 / 3');

    // Select correct answers for the 3 mock items regardless of shuffled order
    await page.locator('input[data-item-id="test-q01"][value="ง"]').check();
    await page.locator('input[data-item-id="test-q02"][value="ข"]').check();
    await page.locator('input[data-item-id="test-q03"][value="ค"]').check();
    await expect(page.getByTestId('assessment-answered-count')).toContainText('3 / 3');

    await page.getByTestId('assessment-submit-btn').click();
    await expect(page.getByTestId('assessment-result')).toBeVisible();
    await expect(page.getByTestId('assessment-result-score')).toContainText('3 / 3');

    // Returning via Hub and reopening #/assessment/pretest must show recorded submission and block retake
    await page.getByTestId('assessment-back-hub-btn').click();
    await expect(page.getByTestId('assessment-status-pretest')).toContainText('ทำแบบทดสอบแล้ว');
    await expect(page.getByTestId('assessment-hub-score-pretest')).toContainText('3 / 3');
    await page.getByTestId('assessment-view-btn-pretest').click();
    await expect(page.getByTestId('assessment-result')).toBeVisible();
    await expect(page.getByTestId('assessment-result-score')).toContainText('3 / 3');
    await expect(page.getByTestId('assessment-runner')).toHaveCount(0);

    // Check #/progress student Pre-test display
    await page.goto(`${baseUrl}/index.html#/progress`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('student-prepost-card')).toBeVisible();
    await expect(page.getByTestId('student-pretest-score')).toContainText('3 / 3');
    await expect(page.getByTestId('student-posttest-score')).toContainText('ยังไม่ทำ');
  });

  test('3. Teacher sees Pre-test score, toggles Post-test open, and previews exam without saving student record', async ({ page }) => {
    await mockSupabase(page, {
      loggedIn: true,
      role: 'teacher',
      assessmentOpen: { pretest: true, posttest: false },
      initialSubmissions: {
        'uuid-student-test': {
          pretest: { kind: 'pretest', score: 24, max_score: 30, pct: 80, submitted_at: '2026-12-29T02:00:00Z' },
        },
      },
    });

    await page.goto(`${baseUrl}/index.html#/teacher`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('teacher-assessment-controls')).toBeVisible();
    await expect(page.locator('tr[data-student-row="TEST0001"]')).toContainText('Pre-test: 24/30');
    await expect(page.locator('tr[data-student-row="TEST0001"]')).not.toContainText('w01: 24/30');

    // Toggle Post-test open
    const togglePostBtn = page.getByTestId('toggle-posttest-btn');
    await expect(togglePostBtn).toContainText('เปิดให้เข้าสอบ');
    await togglePostBtn.click();
    await expect(page.getByTestId('teacher-notice')).toContainText('เปิด แบบทดสอบหลังเรียน');
    await expect(page.getByTestId('toggle-posttest-btn')).toContainText('ปิดระบบสอบ');

    // Teacher can preview closed/open assessment and submit preview without writing to teacher account
    await page.goto(`${baseUrl}/index.html#/assessment/pretest`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('assessment-runner')).toBeVisible();
    await page.locator('input[data-item-id="test-q01"][value="ง"]').check();
    await page.locator('input[data-item-id="test-q02"][value="ข"]').check();
    await page.locator('input[data-item-id="test-q03"][value="ค"]').check();
    await page.getByTestId('assessment-submit-btn').click();
    await expect(page.getByTestId('assessment-result')).toContainText('โหมดครู');

    const teacherSubCount = await page.evaluate(() => {
      const subs = window.__mockSupabaseState.assessmentSubmissions['uuid-teacher-test'];
      return subs ? Object.keys(subs).length : 0;
    });
    expect(teacherSubCount).toBe(0);
  });

  test('4. Mobile (390px) and Desktop (1440px) #/assessment layouts have zero horizontal overflow', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'student' });

    for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      await page.setViewportSize(vp);
      await page.goto(`${baseUrl}/index.html#/assessment`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('assessment-hub-grid')).toBeVisible();
      const hubOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(hubOverflow).toBeLessThanOrEqual(0);

      await page.goto(`${baseUrl}/index.html#/assessment/pretest`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('assessment-runner')).toBeVisible();
      const runOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(runOverflow).toBeLessThanOrEqual(0);
    }
  });

  test('5. Home surfaces Pre/Post live entry for students & teachers and hides GitHub repo links', async ({ page }) => {
    for (const role of ['student', 'teacher']) {
      await mockSupabase(page, { loggedIn: true, role });
      await page.goto('about:blank');
      await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });

      await expect(page.getByTestId('home-assessment-cta')).toBeVisible();
      await expect(page.getByTestId('home-assessment-card')).toBeVisible();
      await expect(page.getByTestId('home-assessment-card')).toContainText('เปิดใช้งานแล้ว');
      await expect(page.getByTestId('future-plan-notice')).toHaveCount(0);

      // Zero GitHub links in footer or page
      const hasGithubLink = await page.evaluate(() => {
        const links = Array.from(document.querySelectorAll('a'));
        return links.some((a) => /github\.com|คลังโค้ด/i.test((a.href || '') + ' ' + (a.textContent || '')));
      });
      expect(hasGithubLink).toBe(false);
    }
  });
});
