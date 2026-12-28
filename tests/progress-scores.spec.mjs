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

test.describe('v3.0.0 Phase 3 & 4: Progress Sync & Worksheet Scores', () => {
  test('1. Progress mutations debounce-upsert to Supabase progress table', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'student' });
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('signout-btn')).toBeVisible();

    await page.evaluate(() => {
      window.NetLab.progress.markStudyVisited('w01');
      window.NetLab.progress.toggleChecklistStep('w01', 's1', true);
    });

    await expect.poll(async () => {
      return page.evaluate(() => window.__mockSupabaseState.progressUpserts.length);
    }, { timeout: 5000 }).toBe(1);

    const payload = await page.evaluate(() => window.__mockSupabaseState.progressUpserts[0]);
    expect(payload.user_id).toBe('uuid-student-test');
    expect(payload.data.lessons.w01.studyRead).toBe(true);
    expect(payload.data.lessons.w01.checklist.s1).toBe(true);
  });

  test('2. Cross-device hydration loads remote progress into #/progress', async ({ page }) => {
    const remoteProgress = {
      version: 1,
      lessons: {
        w02: { slidesRead: true, studyRead: true, worksheetChecked: true, worksheetPassed: true, lastScore: { earned: 8, total: 10, pct: 80 }, checklist: {} },
      },
      flashcards: { lan: 'mastered' },
      lastActivity: { unitId: 'w02', mode: 'study' },
    };
    await mockSupabase(page, { loggedIn: true, role: 'student', initialProgress: remoteProgress });
    await page.goto(`${baseUrl}/index.html#/progress`, { waitUntil: 'domcontentloaded' });

    await expect(page.getByTestId('progress-panel')).toBeVisible();
    const isW02Complete = await page.evaluate(() => window.NetLab.progress.isLessonComplete('w02'));
    expect(isW02Complete).toBe(true);
    const owner = await page.evaluate(() => window.localStorage.getItem('netlab-progress-owner'));
    expect(owner).toBe('uuid-student-test');
  });

  test('3. Shared-PC legacy localStorage prompts before merging (discard and confirm paths)', async ({ page }) => {
    const remoteProgress = {
      version: 1,
      lessons: {
        w03: { slidesRead: true, studyRead: true, worksheetChecked: true, worksheetPassed: true, lastScore: { earned: 9, total: 10, pct: 90 }, checklist: {} },
      },
      flashcards: {},
    };
    const foreignLocal = {
      version: 1,
      lessons: {
        w01: { slidesRead: true, studyRead: true, worksheetChecked: false, worksheetPassed: false, checklist: {} },
      },
      flashcards: {},
    };

    // Path A: Discard foreign cache
    await mockSupabase(page, { loggedIn: true, role: 'student', initialProgress: remoteProgress });
    await page.addInitScript((data) => {
      window.localStorage.setItem('netlab-progress-v1', JSON.stringify(data));
      window.localStorage.removeItem('netlab-progress-owner');
    }, foreignLocal);
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('progress-merge-prompt')).toBeVisible();
    await page.getByTestId('merge-discard-btn').click();
    await expect(page.getByTestId('progress-merge-prompt')).toBeHidden();

    const afterDiscard = await page.evaluate(() => ({
      w01Study: window.NetLab.progress.getState().lessons.w01?.studyRead || false,
      w03Complete: window.NetLab.progress.isLessonComplete('w03'),
      upserts: window.__mockSupabaseState.progressUpserts.length,
    }));
    expect(afterDiscard.w01Study).toBe(false);
    expect(afterDiscard.w03Complete).toBe(true);
    expect(afterDiscard.upserts).toBe(0);

    // Path B: Confirm additive merge
    await page.goto('about:blank');
    await mockSupabase(page, { loggedIn: true, role: 'student', initialProgress: remoteProgress });
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('progress-merge-prompt')).toBeVisible();
    await page.getByTestId('merge-confirm-btn').click();
    await expect(page.getByTestId('progress-merge-prompt')).toBeHidden();

    const afterMerge = await page.evaluate(() => ({
      w01Study: window.NetLab.progress.getState().lessons.w01?.studyRead || false,
      w03Complete: window.NetLab.progress.isLessonComplete('w03'),
      upserts: window.__mockSupabaseState.progressUpserts.length,
    }));
    expect(afterMerge.w01Study).toBe(true);
    expect(afterMerge.w03Complete).toBe(true);
    expect(afterMerge.upserts).toBe(1);
  });

  test('4. Sign-out cancels pending debounced sync and clears cache + owner key', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'student' });
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('signout-btn')).toBeVisible();

    await page.evaluate(() => {
      window.NetLab.progress.markStudyVisited('w04');
    });
    await page.getByTestId('signout-btn').click();
    await expect(page.getByTestId('login-view')).toBeVisible();
    await page.waitForTimeout(1500);

    const state = await page.evaluate(() => ({
      progressCache: window.localStorage.getItem('netlab-progress-v1'),
      ownerCache: window.localStorage.getItem('netlab-progress-owner'),
      upserts: window.__mockSupabaseState.progressUpserts.length,
    }));
    expect(state.progressCache).toBeNull();
    expect(state.ownerCache).toBeNull();
    expect(state.upserts).toBe(0);
  });

  test('5. Checking a worksheet inserts score without client-supplied user_id', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'student' });
    await page.goto(`${baseUrl}/index.html#/unit/w01/study`, { waitUntil: 'domcontentloaded' });
    await page.getByTestId('check-worksheet-btn').click();

    await expect.poll(async () => {
      return page.evaluate(() => window.__mockSupabaseState.scoreInserts.length);
    }, { timeout: 5000 }).toBe(1);

    const inserted = await page.evaluate(() => window.__mockSupabaseState.scoreInserts[0]);
    expect(inserted.week).toBe('w01');
    expect(inserted.kind).toBe('worksheet');
    expect(inserted.max_score).toBeGreaterThan(0);
    expect(inserted.score).toBeGreaterThanOrEqual(0);
    expect(inserted.score).toBeLessThanOrEqual(inserted.max_score);
    expect(Object.prototype.hasOwnProperty.call(inserted, 'user_id')).toBe(false);
  });

  test('6. Failed remote sync displays non-blocking notice while keeping local progress', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'student', failSync: true });
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('sync-status-notice')).toBeVisible();

    await page.evaluate(() => {
      window.NetLab.progress.markStudyVisited('w05');
    });
    await page.waitForTimeout(1400);
    const localState = await page.evaluate(() => ({
      w05Study: window.NetLab.progress.getState().lessons.w05?.studyRead,
      owner: window.localStorage.getItem('netlab-progress-owner'),
      upserts: window.__mockSupabaseState.progressUpserts.length,
    }));
    expect(localState.w05Study).toBe(true);
    // Shared-PC safety: must NOT claim owner or upload when hydration failed
    expect(localState.owner).toBeNull();
    expect(localState.upserts).toBe(0);
    await expect(page.getByTestId('sync-status-notice')).toBeVisible();
  });

  test('7. Purges foreign-owned localStorage immediately with NO merge prompt', async ({ page }) => {
    const remoteProgress = {
      version: 1,
      lessons: {
        w03: { slidesRead: true, studyRead: true, worksheetChecked: true, worksheetPassed: true, lastScore: { earned: 9, total: 10, pct: 90 }, checklist: {} },
      },
      flashcards: {},
    };
    const foreignLocal = {
      version: 1,
      lessons: {
        w01: { slidesRead: true, studyRead: true, worksheetChecked: true, worksheetPassed: true, lastScore: { earned: 10, total: 10, pct: 100 }, checklist: {} },
      },
      flashcards: {},
    };

    await mockSupabase(page, { loggedIn: true, role: 'student', initialProgress: remoteProgress });
    await page.addInitScript((data) => {
      window.localStorage.setItem('netlab-progress-v1', JSON.stringify(data));
      window.localStorage.setItem('netlab-progress-owner', 'uuid-other-student');
    }, foreignLocal);
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('signout-btn')).toBeVisible();
    await expect(page.getByTestId('progress-merge-prompt')).toHaveCount(0);

    // Foreign w01 must be purged immediately and NOT displayed or offered for merge
    const stateAfter = await page.evaluate(() => ({
      w01Complete: window.NetLab.progress.isLessonComplete('w01'),
      w03Complete: window.NetLab.progress.isLessonComplete('w03'),
      owner: window.localStorage.getItem('netlab-progress-owner'),
    }));
    expect(stateAfter.w01Complete).toBe(false);
    expect(stateAfter.w03Complete).toBe(true);
    expect(stateAfter.owner).toBe('uuid-student-test');
  });

  test('8. Preserves and syncs owned offline edits made before hydration on reconnect', async ({ page }) => {
    const remoteProgress = {
      version: 1,
      lessons: {
        w03: { slidesRead: true, studyRead: true, worksheetChecked: true, worksheetPassed: true, lastScore: { earned: 9, total: 10, pct: 90 }, checklist: {} },
      },
      flashcards: {},
    };
    const ownCached = {
      version: 1,
      lessons: {
        w03: { slidesRead: true, studyRead: true, worksheetChecked: true, worksheetPassed: true, lastScore: { earned: 9, total: 10, pct: 90 }, checklist: {} },
      },
      flashcards: {},
    };

    await mockSupabase(page, { loggedIn: true, role: 'student', initialProgress: remoteProgress, failSync: true });
    await page.addInitScript((data) => {
      window.localStorage.setItem('netlab-progress-v1', JSON.stringify(data));
      window.localStorage.setItem('netlab-progress-owner', 'uuid-student-test');
    }, ownCached);
    await page.goto(`${baseUrl}/index.html#/home`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('sync-status-notice')).toBeVisible();

    await page.evaluate(() => {
      window.NetLab.progress.markStudyVisited('w06');
      window.__mockSupabaseState.failSync = false;
      window.dispatchEvent(new Event('online'));
    });

    await expect.poll(async () => {
      return page.evaluate(() => window.__mockSupabaseState.progressUpserts.length);
    }, { timeout: 5000 }).toBeGreaterThanOrEqual(1);

    const synced = await page.evaluate(() => ({
      w03Complete: window.NetLab.progress.isLessonComplete('w03'),
      w06Study: Boolean(window.NetLab.progress.getState().lessons.w06?.studyRead),
    }));
    expect(synced.w03Complete).toBe(true);
    expect(synced.w06Study).toBe(true);
  });

  test('9. Persists offline worksheet score queue across page reload and clears on flush or sign-out', async ({ page }) => {
    await mockSupabase(page, { loggedIn: true, role: 'student', failSync: false });
    await page.goto(`${baseUrl}/index.html#/unit/w09/study`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('worksheet-quiz')).toBeVisible();
    await expect.poll(async () => {
      return page.evaluate(() => window.localStorage.getItem('netlab-progress-owner'));
    }, { timeout: 5000 }).toBe('uuid-student-test');

    // Simulate network/remote failure during worksheet submission
    await page.evaluate(() => {
      window.__mockSupabaseState.failSync = true;
    });
    await page.locator('[data-quiz-input="w09-q1"]').fill('2001:DB8::1');
    await page.getByTestId('check-worksheet-btn').click();
    await expect(page.getByTestId('sync-status-notice')).toBeVisible();

    const persistedRaw = await page.evaluate(() => window.localStorage.getItem('netlab-pending-scores'));
    expect(persistedRaw).toBeTruthy();
    const persisted = JSON.parse(persistedRaw);
    expect(persisted.owner).toBe('uuid-student-test');
    expect(persisted.items.some((it) => it.week === 'w09' && it.score >= 1)).toBe(true);

    // Reload with remote sync recovered (mock resets failSync to false): score queue flushes automatically
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect.poll(async () => {
      return page.evaluate(() => window.__mockSupabaseState.scoreInserts.length);
    }, { timeout: 5000 }).toBeGreaterThanOrEqual(1);

    const clearedAfterFlush = await page.evaluate(() => window.localStorage.getItem('netlab-pending-scores'));
    expect(clearedAfterFlush).toBeNull();

    // Queue created before sign-out must also be removed cleanly on sign-out
    await page.evaluate(() => {
      window.localStorage.setItem('netlab-pending-scores', JSON.stringify({
        owner: 'uuid-student-test',
        items: [{ week: 'w01', score: 8, maxScore: 10 }],
      }));
    });
    await page.getByTestId('signout-btn').click();
    await expect(page.getByTestId('login-view')).toBeVisible();
    expect(await page.evaluate(() => window.localStorage.getItem('netlab-pending-scores'))).toBeNull();
  });
});
