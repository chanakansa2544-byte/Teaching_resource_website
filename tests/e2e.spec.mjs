import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const DEMO_UNITS = ['w01', 'w02', 'w03', 'w04', 'w05', 'w06', 'w07', 'w08', 'w09', 'w10', 'w11', 'w12', 'w13', 'w14', 'w15', 'w16', 'w17'];
const PILLAR_MODES = ['slides', 'study', 'lab', 'practice'];
const STANDALONE_LABS = [
  { file: 'labs/w08-binary-subnet.html', unitId: 'w08' },
  { file: 'labs/w09-ipv6-cli-lab.html', unitId: 'w09' },
  { file: 'labs/w13-dhcp-dns.html', unitId: 'w13' },
  { file: 'labs/w15-firewall-phishing.html', unitId: 'w15' },
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

let server;
let baseUrl;

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const srv = http.createServer(async (req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        let relPath = decodeURIComponent(reqUrl.pathname);
        if (relPath === '/' || relPath === '') {
          relPath = '/index.html';
        }
        const safeRel = relPath.replace(/^\/+/, '');
        const fullPath = path.resolve(ROOT_DIR, safeRel);
        if (!fullPath.startsWith(ROOT_DIR)) {
          res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Forbidden');
          return;
        }

        let stat;
        try {
          stat = await fs.stat(fullPath);
        } catch {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not Found');
          return;
        }

        const targetFile = stat.isDirectory()
          ? path.join(fullPath, 'index.html')
          : fullPath;
        const data = await fs.readFile(targetFile);
        const ext = path.extname(targetFile).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store',
        });
        res.end(data);
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`Server error: ${err.message}`);
      }
    });

    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      resolve({ srv, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function attachGuards(page) {
  const errors = {
    consoleErrors: [],
    pageErrors: [],
    failedLocalResponses: [],
    failedLocalRequests: [],
    dialogs: [],
  };

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    errors.pageErrors.push(err.message || String(err));
  });
  page.on('response', (res) => {
    const url = res.url();
    if (url.startsWith(baseUrl) && res.status() >= 400) {
      errors.failedLocalResponses.push(`${res.status()} ${url}`);
    }
  });
  page.on('requestfailed', (req) => {
    const url = req.url();
    if (url.startsWith(baseUrl)) {
      errors.failedLocalRequests.push(`${req.failure()?.errorText || 'failed'} ${url}`);
    }
  });
  page.on('dialog', async (dialog) => {
    errors.dialogs.push(`${dialog.type()}: ${dialog.message()}`);
    await dialog.dismiss();
  });

  return errors;
}

function assertCleanGuards(errors, contextLabel = '') {
  expect(errors.consoleErrors, `${contextLabel} console.error`).toEqual([]);
  expect(errors.pageErrors, `${contextLabel} pageerror`).toEqual([]);
  expect(errors.failedLocalResponses, `${contextLabel} local >=400`).toEqual([]);
  expect(errors.failedLocalRequests, `${contextLabel} failed local requests`).toEqual([]);
  expect(errors.dialogs, `${contextLabel} unexpected window.alert/confirm`).toEqual([]);
}

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => {
    const innerWidth = window.innerWidth;
    const docScrollWidth = document.documentElement.scrollWidth;
    const bodyScrollWidth = document.body ? document.body.scrollWidth : 0;

    const selectors = [
      '.topbar',
      '.topbar-inner',
      '.card',
      '.study-content',
      '.study-section',
      '.worksheet-quiz',
      '.badge',
      '.lab-panel',
      '.table-scroll',
      '.nl-diagram-figure',
      '.flashcard-stage',
      '.practice-panel',
      '.teacher-guide-panel',
    ];
    const offendingBoxes = [];
    document.querySelectorAll(selectors.join(', ')).forEach((el) => {
      if (el.closest('[hidden]')) return;
      if (!el.classList.contains('table-scroll') && el.closest('.table-scroll')) return;
      const cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      if (rect.right > innerWidth + 1 || rect.left < -1) {
        offendingBoxes.push({
          tag: el.tagName.toLowerCase(),
          className: el.className,
          left: Math.round(rect.left * 10) / 10,
          right: Math.round(rect.right * 10) / 10,
          innerWidth,
          text: (el.textContent || '').trim().slice(0, 40),
        });
      }
    });

    // Topbar items viewport-bounds and pairwise overlap check
    const topbarItems = [];
    const topbarCandidates = document.querySelectorAll(
      '.topbar-inner > .brand-link, .topbar-inner > .topbar-nav, .topbar-inner > .global-search-wrap, .topbar-actions > button'
    );
    topbarCandidates.forEach((el) => {
      if (el.closest('[hidden]')) return;
      const cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      if (rect.right > innerWidth + 1 || rect.left < -1) {
        offendingBoxes.push({
          tag: el.tagName.toLowerCase(),
          className: `topbar-bounds:${el.className}`,
          left: Math.round(rect.left * 10) / 10,
          right: Math.round(rect.right * 10) / 10,
          innerWidth,
          text: (el.textContent || '').trim().slice(0, 40),
        });
      }
      topbarItems.push({
        label: el.getAttribute('data-testid') || el.className || el.tagName,
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
      });
    });

    const topbarOverlaps = [];
    for (let i = 0; i < topbarItems.length; i++) {
      for (let j = i + 1; j < topbarItems.length; j++) {
        const a = topbarItems[i];
        const b = topbarItems[j];
        const xOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const yOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (xOverlap > 2 && yOverlap > 2) {
          topbarOverlaps.push({ a: a.label, b: b.label, xOverlap, yOverlap });
        }
      }
    }

    return { docScrollWidth, bodyScrollWidth, innerWidth, offendingBoxes, topbarOverlaps };
  });

  expect(
    metrics.docScrollWidth,
    `${label}: documentElement.scrollWidth (${metrics.docScrollWidth}) > innerWidth (${metrics.innerWidth})`
  ).toBeLessThanOrEqual(metrics.innerWidth);
  expect(
    metrics.bodyScrollWidth,
    `${label}: document.body.scrollWidth (${metrics.bodyScrollWidth}) > innerWidth (${metrics.innerWidth})`
  ).toBeLessThanOrEqual(metrics.innerWidth);
  expect(
    metrics.offendingBoxes,
    `${label}: bounding box overflow (> ${metrics.innerWidth + 1}px)`
  ).toEqual([]);
  expect(
    metrics.topbarOverlaps,
    `${label}: topbar elements bounding-box overlap`
  ).toEqual([]);
}

async function gotoHash(page, hash) {
  const currentUrl = page.url();
  if (currentUrl.startsWith(`${baseUrl}/index.html`)) {
    await page.evaluate((h) => {
      window.location.hash = h;
    }, hash);
    await page.waitForTimeout(80);
  } else {
    await page.goto(`${baseUrl}/index.html${hash}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(150);
  }
}

async function selectSlide(page, index) {
  const disclosure = page.locator('.slide-outline-disclosure');
  const summary = disclosure.locator('summary');
  if (await summary.isVisible() && !(await disclosure.evaluate((element) => element.open))) {
    await summary.click();
  }
  await page.locator(`[data-slide-index="${index}"]`).click();
}

test.beforeAll(async () => {
  const started = await startStaticServer();
  server = started.srv;
  baseUrl = started.url;
});

test.afterAll(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test.describe('21900-1005 E-Learning Demo v2.0 Acceptance Suite', () => {
  test('1. Desktop (1440x900), Tablet (1024x768) & Mobile (390x844) layout integrity, zero errors, theme toggle, drawer, and fallback routes', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = attachGuards(page);

    // Desktop 1440x900 pass across all routes
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHash(page, '#/home');

    // Default theme = light, toggle -> dark, reload persists, toggle -> light
    const htmlEl = page.locator('html');
    await expect(htmlEl).toHaveAttribute('data-theme', 'light');
    const themeToggle = page
      .locator(
        '[data-theme-toggle], [data-testid="theme-toggle"], button[aria-label*="โหมด"], button[aria-label*="ธีม"], button[aria-label*="theme" i], #theme-toggle'
      )
      .first();
    await expect(themeToggle).toBeVisible();
    await themeToggle.click();
    await expect(htmlEl).toHaveAttribute('data-theme', 'dark');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(htmlEl).toHaveAttribute('data-theme', 'dark');
    await page
      .locator(
        '[data-theme-toggle], [data-testid="theme-toggle"], button[aria-label*="โหมด"], button[aria-label*="ธีม"], button[aria-label*="theme" i], #theme-toggle'
      )
      .first()
      .click();
    await expect(htmlEl).toHaveAttribute('data-theme', 'light');

    // Check core SPA views at 1440x900
    await assertNoHorizontalOverflow(page, 'Desktop #/home');

    await gotoHash(page, '#/roadmap');
    await expect(page.getByTestId('roadmap-list')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Desktop #/roadmap');

    // Verify roadmap renders all 17 weeks
    const roadmapText = await page.getByTestId('roadmap-list').innerText();
    expect(roadmapText).toMatch(/\b1\s+สัปดาห์/);
    expect(roadmapText).toMatch(/\b17\s+สัปดาห์/);

    // Verify internal Demo Guide & Teacher Guide are NOT exposed in student Topbar / Drawer
    await expect(page.locator('.topbar-nav')).not.toContainText(/สรุปเดโม|คู่มือครู/);
    await expect(page.locator('.topbar-nav')).toContainText('ความก้าวหน้า');

    // Backward-compatible redirect: #/demo-guide -> #/home
    await gotoHash(page, '#/demo-guide');
    await expect(page).toHaveURL(/#\/home$/);
    await expect(page.locator('#home-root')).toBeVisible();
    await expect(page.getByTestId('demo-guide-view')).toHaveCount(0);
    await assertNoHorizontalOverflow(page, 'Desktop #/demo-guide redirect -> #/home');

    for (const unitId of DEMO_UNITS) {
      for (const mode of PILLAR_MODES) {
        const hash = `#/unit/${unitId}/${mode}`;
        await gotoHash(page, hash);
        await assertNoHorizontalOverflow(page, `Desktop ${hash}`);
      }
    }

    await gotoHash(page, '#/glossary');
    await expect(page.getByTestId('glossary-view')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Desktop #/glossary');

    await gotoHash(page, '#/progress');
    await expect(page.getByTestId('progress-panel')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Desktop #/progress');

    // Backward-compatible redirect: #/teacher-guide -> #/progress
    await gotoHash(page, '#/teacher-guide');
    await expect(page).toHaveURL(/#\/progress$/);
    await expect(page.getByTestId('progress-panel')).toBeVisible();

    // Planned unit & unknown route fallbacks
    await gotoHash(page, '#/unit/w18/lab');
    await expect(page.getByTestId('planned-unit-fallback')).toBeVisible();
    await expect(
      page.getByTestId('planned-unit-fallback').locator('a[href*="#/roadmap"], a[href*="#/home"]').first()
    ).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Desktop #/unit/w18/lab fallback');

    await gotoHash(page, '#/unknown-route-check');
    await expect(page.getByTestId('planned-unit-fallback')).toBeVisible();

    // Tablet 1024x768 unified compact breakpoint pass
    await page.setViewportSize({ width: 1024, height: 768 });
    for (const hash of ['#/home', '#/roadmap', '#/glossary', '#/progress', '#/unit/w04/slides', '#/unit/w01/practice']) {
      await gotoHash(page, hash);
      await assertNoHorizontalOverflow(page, `Tablet 1024x768 ${hash}`);
    }

    // Mobile 390x844 pass + hamburger drawer toggle
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoHash(page, '#/home');
    await assertNoHorizontalOverflow(page, 'Mobile #/home');

    const mobileMenuBtn = page
      .locator(
        '[data-testid="mobile-menu-toggle"], header button[aria-controls], header button[aria-expanded], button[aria-label*="เมนู"], button[aria-label*="menu" i]'
      )
      .first();
    await expect(mobileMenuBtn).toBeVisible();
    await mobileMenuBtn.click();
    const expandedAfterOpen = await mobileMenuBtn.getAttribute('aria-expanded');
    expect(expandedAfterOpen).toBe('true');
    // Close drawer cleanly via drawer close button (note: "เปิดเมนู" contains substring "ปิดเมนู", so anchor start ^)
    const drawerCloseBtn = page.locator('#drawer-close-btn, button[aria-label^="ปิดเมนู"]').first();
    if ((await drawerCloseBtn.count()) > 0 && (await drawerCloseBtn.isVisible())) {
      await drawerCloseBtn.click();
    } else {
      await mobileMenuBtn.click();
    }
    const expandedAfterClose = await mobileMenuBtn.getAttribute('aria-expanded');
    expect(expandedAfterClose).toBe('false');

    await gotoHash(page, '#/roadmap');
    await assertNoHorizontalOverflow(page, 'Mobile #/roadmap');

    await gotoHash(page, '#/glossary');
    await expect(page.getByTestId('glossary-view')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Mobile #/glossary');

    await gotoHash(page, '#/progress');
    await expect(page.getByTestId('progress-panel')).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Mobile #/progress');

    for (const unitId of DEMO_UNITS) {
      for (const mode of PILLAR_MODES) {
        const hash = `#/unit/${unitId}/${mode}`;
        await gotoHash(page, hash);
        await assertNoHorizontalOverflow(page, `Mobile ${hash}`);
      }
    }

    assertCleanGuards(errors, 'Layout & navigation suite');
  });

  test('2. Attribution (ชนกันต์ แสงขัติย์) & non-login scope notice + topbar button', async ({ page }) => {
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHash(page, '#/home');

    // Footer attribution
    const footer = page.locator('footer');
    await expect(footer).toContainText('ชนกันต์ แสงขัติย์');

    // Future plan inline notice visible without login blocker
    const notice = page.getByTestId('future-plan-notice');
    await expect(notice).toBeVisible();

    // Topbar button "ระบบผู้เรียน (แผนเฟส 2)"
    const futureBtn = page.getByRole('button', { name: /ระบบผู้เรียน.*แผนเฟส 2/i });
    await expect(futureBtn).toBeVisible();
    await futureBtn.click();

    // Either a dialog opens (which must close on Escape) or it scrolls to future-plan-notice
    const modal = page.locator('[aria-modal="true"]');
    if ((await modal.count()) > 0 && (await modal.first().isVisible())) {
      await expect(modal.first()).toContainText(/ล็อกอิน|เฟส 2|อนาคต/);
      await page.keyboard.press('Escape');
      await expect(modal.first()).toBeHidden();
    } else {
      await expect(notice).toBeInViewport();
    }

    // Direct lab access works with zero login gate
    await gotoHash(page, '#/unit/w08/lab');
    await expect(page.getByTestId('lab-container')).toBeVisible();

    assertCleanGuards(errors, 'Attribution & non-login suite');
  });

  test('3. Interactive Lab w04: OSI 7-Layer & Media Advisor interaction + feedback', async ({ page }) => {
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHash(page, '#/unit/w04/lab');

    const lab = page.getByTestId('lab-container');
    await expect(lab).toBeVisible();
    const initialText = await lab.innerText();

    // Interact with OSI layer selector/button or builder controls + verify/check
    const clickableLayer = lab
      .locator('button, [role="button"]')
      .filter({ hasText: /Layer|Application|Transport|Network|Data Link|Physical|UTP|Fiber/i })
      .first();
    await expect(clickableLayer).toBeVisible();
    await clickableLayer.click();

    // If there are select inputs in media advisor / OSI builder, interact with first select if present
    const selects = lab.locator('select');
    if ((await selects.count()) > 0) {
      const firstSelect = selects.first();
      const optionValues = await firstSelect.locator('option').evaluateAll((opts) =>
        opts.map((o) => o.value).filter(Boolean)
      );
      if (optionValues.length > 1) {
        await firstSelect.selectOption(optionValues[1]);
      }
    }

    // Trigger check/verify/recommend action
    const verifyBtn = lab
      .locator('button')
      .filter({ hasText: /ตรวจ|วิเคราะห์|แนะนำ|ยืนยัน|Check|Verify/i })
      .first();
    if ((await verifyBtn.count()) > 0) {
      await verifyBtn.click();
    }

    await page.waitForTimeout(150);
    const updatedText = await lab.innerText();
    expect(updatedText).not.toEqual(initialText);

    assertCleanGuards(errors, 'Lab w04');
  });

  test('4. Interactive Lab w08: Binary 128+64 -> 192 / 11000000, /26 -> 4 subnets, Picker + Timer', async ({
    page,
  }) => {
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHash(page, '#/unit/w08/lab');

    const lab = page.getByTestId('lab-container');
    await expect(lab).toBeVisible();

    // Reset bits first if a reset/clear button exists so we start at 0
    const resetBitsBtn = lab.locator('button').filter({ hasText: /รีเซ็ต|ล้าง|Reset|Clear/i }).first();
    if ((await resetBitsBtn.count()) > 0) {
      await resetBitsBtn.click();
    }

    // Toggle 128 and 64 bit switches (Tab 1)
    const bit128 = lab.locator('button[data-weight="128"], .w08-sw-col:has-text("128") button').first();
    const bit64 = lab.locator('button[data-weight="64"], .w08-sw-col:has-text("64") button').first();
    await expect(bit128).toBeVisible();
    await expect(bit64).toBeVisible();

    const is128Active = await bit128.getAttribute('aria-pressed');
    if (is128Active !== 'true') await bit128.click();
    const is64Active = await bit64.getAttribute('aria-pressed');
    if (is64Active !== 'true') await bit64.click();

    await expect(lab).toContainText('192');
    await expect(lab).toContainText('11000000');

    // Switch to Tab 2: IP & Subnet Splitter, select /26 and assert 4 subnet rooms render
    const subnetTab = lab.getByRole('tab', { name: /Subnet|แยกวง/i });
    if ((await subnetTab.count()) > 0) {
      await subnetTab.click();
    }

    const cidrBtn26 = lab.locator('button').filter({ hasText: /^\/26\b/ }).first();
    if ((await cidrBtn26.count()) > 0) {
      await cidrBtn26.click();
    } else {
      const cidrSelect = lab.locator('select').filter({ hasText: /\/26/ }).first();
      await cidrSelect.selectOption('26');
    }

    // Verify 4 subnets / rooms appear (.0, .64, .128, .192)
    await expect(lab).toContainText(/\.64/);
    await expect(lab).toContainText(/\.128/);
    await expect(lab).toContainText(/\.192/);
    await expect(lab.locator('.w08-sub-room')).toHaveCount(4);

    // Switch to Tab 3: Student Picker + Countdown Timer
    const pickerTab = lab.getByRole('tab', { name: /สุ่มเลขที่|จับเวลา/i });
    if ((await pickerTab.count()) > 0) {
      await pickerTab.click();
    }

    const pickerBtn = lab.locator('button').filter({ hasText: /สุ่มเลขที่|เลือกนักเรียน|Pick/i }).first();
    await expect(pickerBtn).toBeVisible();
    await pickerBtn.click();
    await page.waitForTimeout(350);

    const timerBtn = lab.locator('button').filter({ hasText: /เริ่ม 15|เริ่ม 30|จับเวลา|Start/i }).first();
    await expect(timerBtn).toBeVisible();
    await timerBtn.click();
    await page.waitForTimeout(200);

    assertCleanGuards(errors, 'Lab w08');
  });

  test('5. Interactive Lab w09: IPv6 compression, Break-Fix PC-LAB-04, ncpa.cpl IPv4 repair, CLI ipconfig/ping', async ({
    page,
  }) => {
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHash(page, '#/unit/w09/lab');

    const lab = page.getByTestId('lab-container');
    await expect(lab).toBeVisible();

    // 1. IPv6 compression
    const ipv6Input = lab.locator('[data-testid="w09-ipv6-input"], input[type="text"], input:not([type])').first();
    await expect(ipv6Input).toBeVisible();
    await ipv6Input.fill('2001:0db8:0000:0000:0000:0000:0000:0001');
    const ipv6Action = lab
      .locator('[data-testid="w09-ipv6-compress-btn"], button')
      .filter({ hasText: /ย่อรูป|ย่อ|แปลง|Compress|Convert/i })
      .first();
    await ipv6Action.click();
    await expect(lab).toContainText('2001:db8::1');

    // 2. Break-Fix PC-LAB-04: load mission and verify it initially reports error before fixing
    const breakfixTab = lab.getByRole('tab', { name: /Break-Fix|PC-LAB-04|กู้เน็ต/i }).first();
    await expect(breakfixTab).toBeVisible();
    await breakfixTab.click();

    const loadMissionBtn = lab.locator('[data-testid="w09-load-mission"], button:has-text("โหลดเคสนี้เข้าเครื่อง")').first();
    await expect(loadMissionBtn).toBeVisible();
    await loadMissionBtn.click();
    await expect(lab).toContainText('PC-LAB-04');

    const verifyMissionBtn = lab.locator('[data-testid="w09-verify-mission"], button:has-text("ตรวจผลการกู้เน็ต")').first();
    await verifyMissionBtn.click();
    await expect(lab).toContainText(/ยังไม่ผ่าน|ยัง|ผิด|Subnet|Gateway/i);

    // 3. ncpa.cpl IPv4 properties: inspect broken PC-LAB-04 settings, repair Mask & Gateway, and save
    const ncpaTab = lab.getByRole('tab', { name: /ncpa\.cpl|TCP\/IPv4/i }).first();
    await expect(ncpaTab).toBeVisible();
    await ncpaTab.click();

    const maskInput = lab.locator('[data-testid="w09-in-mask"], #w09InMask').first();
    const gwInput = lab.locator('[data-testid="w09-in-gw"], #w09InGw').first();
    await expect(maskInput).toHaveValue('255.255.0.0');
    await expect(gwInput).toHaveValue('192.168.100.1');

    await maskInput.fill('255.255.255.0');
    await gwInput.fill('192.168.10.1');
    const saveNicBtn = lab.locator('[data-testid="w09-save-nic"], button:has-text("บันทึกค่าลงการ์ดแลน")').first();
    await saveNicBtn.click();
    await expect(lab).toContainText(/ออนไลน์|Online|พร้อม|ผ่าน/i);

    // 4. Return to Break-Fix and verify PC-LAB-04 passes
    await breakfixTab.click();
    await verifyMissionBtn.click();
    await expect(lab).toContainText(/ผ่าน|สำเร็จ|กู้เน็ต.*PC-LAB-04|ออนไลน์/i);

    // 5. Switch to CLI tab and run ipconfig /all and ping 8.8.8.8
    const cliTab = lab.getByRole('tab', { name: /CLI|Terminal|คำสั่ง/i }).first();
    await cliTab.click();
    const cliInput = lab
      .locator('[data-testid="w09-term-input"], input[placeholder*="ipconfig" i], input[placeholder*="ping" i]')
      .first();
    await expect(cliInput).toBeVisible();
    await cliInput.fill('ipconfig /all');
    await cliInput.press('Enter');
    await expect(lab).toContainText('192.168.10.45');
    await expect(lab).toContainText('255.255.255.0');

    await cliInput.fill('ping 8.8.8.8');
    await cliInput.press('Enter');
    await expect(lab).toContainText(/Reply from 8\.8\.8\.8|TTL=|Packets:/i);

    assertCleanGuards(errors, 'Lab w09');
  });

  test('6. Interactive Lab w13: DORA step-through (D->O->R->A lease row), DNS nslookup, Picker + Timer', async ({
    page,
  }) => {
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHash(page, '#/unit/w13/lab');

    const lab = page.getByTestId('lab-container');
    await expect(lab).toBeVisible();

    // Spawn client / start DORA and step through D -> O -> R -> A
    const spawnOrStartBtn = lab
      .locator('button:not([role="tab"])')
      .filter({ hasText: /เพิ่มเครื่อง|Spawn|New Client/i })
      .first();
    await expect(spawnOrStartBtn).toBeVisible();
    await spawnOrStartBtn.click();

    const stepBtn = lab
      .locator('button:not([role="tab"])')
      .filter({ hasText: /ก้าวถัดไป|ขั้นถัดไป|Step|D → O → R → A|ส่งแพ็กเก็ต/i })
      .first();
    await expect(stepBtn).toBeEnabled();
    for (let i = 0; i < 4; i++) {
      if (await stepBtn.isEnabled()) {
        await stepBtn.click();
        await page.waitForTimeout(100);
      }
    }

    // Assert lease row added (e.g. IP address 192.168.x.x in lease table)
    const leaseTable = lab.locator('table').first();
    await expect(leaseTable).toContainText(/192\.168\.\d+\.\d+/);

    // Switch to DNS tab and run nslookup lannapoly.ac.th
    const dnsTab = lab.getByRole('tab', { name: /DNS|nslookup/i }).first();
    if ((await dnsTab.count()) > 0) {
      await dnsTab.click();
    }
    const dnsInput = lab
      .locator('input[placeholder*="lannapoly" i], input[placeholder*="domain" i], input[placeholder*="โดเมน"], input[placeholder*="nslookup" i]')
      .first();
    await expect(dnsInput).toBeVisible();
    await dnsInput.fill('lannapoly.ac.th');
    const lookupBtn = lab.locator('button').filter({ hasText: /nslookup|ค้นหา|Query|Resolve/i }).first();
    if ((await lookupBtn.count()) > 0) {
      await lookupBtn.click();
    } else {
      await dnsInput.press('Enter');
    }
    await expect(lab).toContainText(/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/);

    // Switch to Picker & Timer tab
    const pickerTab13 = lab.getByRole('tab', { name: /สุ่มเลขที่|จับเวลา/i }).first();
    if ((await pickerTab13.count()) > 0) {
      await pickerTab13.click();
    }
    const pickerBtn = lab.locator('button').filter({ hasText: /สุ่มเลขที่|เลือกนักเรียน|Pick/i }).first();
    await expect(pickerBtn).toBeVisible();
    await pickerBtn.click();

    const timerBtn = lab.locator('button').filter({ hasText: /เริ่ม 15|เริ่ม 30|จับเวลา|Start/i }).first();
    await expect(timerBtn).toBeVisible();
    await timerBtn.click();

    assertCleanGuards(errors, 'Lab w13');
  });

  test('7. Interactive Lab w15: Firewall packet verdict, Phishing Case 1 vote + explanation, Picker + Timer', async ({
    page,
  }) => {
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHash(page, '#/unit/w15/lab');

    const lab = page.getByTestId('lab-container');
    await expect(lab).toBeVisible();

    // Fire test packet (Port 23 Telnet or Port 443 HTTPS)
    const telnetChip = lab.locator('button').filter({ hasText: /Telnet|23/i }).first();
    await expect(telnetChip).toBeVisible();
    await telnetChip.click();

    const fireBtn = lab.locator('button').filter({ hasText: /ยิงแพ็กเก็ตทดสอบ|ส่งแพ็กเก็ต|Evaluate/i }).first();
    await expect(fireBtn).toBeVisible();
    await fireBtn.click();

    await expect(lab).toContainText(/ALLOW|BLOCK|DENY|DROP/i);

    // Switch to Phishing tab & vote Case 1
    const phishTab = lab.getByRole('tab', { name: /Phishing|ฟิชชิง/i }).first();
    await phishTab.click();
    const voteBtn = lab
      .locator('.w15-panel.active button, [role="tabpanel"]:not([hidden]) button')
      .filter({ hasText: /ปลอม|Phishing|ปลอดภัย|เว็บจริง/i })
      .first();
    await expect(voteBtn).toBeVisible();
    await voteBtn.click();
    await expect(lab).toContainText(/kbank-verify-login\.xyz|ปลอม|Phishing|เหตุผล|คำอธิบาย/);

    // Switch to Student Picker + Timer tab
    const pickerTab15 = lab.getByRole('tab', { name: /สุ่มเลขที่|จับเวลา/i }).first();
    await pickerTab15.click();
    const pickerBtn = lab
      .locator('.w15-panel.active button')
      .filter({ hasText: /สุ่มเลขที่|เลือกนักเรียน|Pick/i })
      .first();
    await expect(pickerBtn).toBeVisible();
    await pickerBtn.click();

    const timerBtn = lab
      .locator('.w15-panel.active button')
      .filter({ hasText: /เริ่ม 15|เริ่ม 30|จับเวลา|Start/i })
      .first();
    await expect(timerBtn).toBeVisible();
    await timerBtn.click();

    assertCleanGuards(errors, 'Lab w15');
  });

  test('8. Bidirectional Contextual Review Bridge, Slide Viewer & Worksheet Self-Check across all units', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const unitId of DEMO_UNITS) {
      // Start in Lab mode -> assert review bridge exists
      await gotoHash(page, `#/unit/${unitId}/lab`);
      const bridge = page.getByTestId('lab-review-bridge');
      await expect(bridge).toBeVisible();
      await expect(page.getByTestId('jump-to-slides')).toBeVisible();
      await expect(page.getByTestId('jump-to-study')).toBeVisible();

      // Jump to Slides from lab bridge
      await page.getByTestId('jump-to-slides').click();
      await expect(page).toHaveURL(new RegExp(`#/unit/${unitId}/slides$`));
      await expect(page.getByTestId('slide-viewer')).toBeVisible();

      const counter = page.getByTestId('slide-counter');
      await expect(counter).toContainText(/(?:^|\D)1\s*\/\s*\d+/);
      await page.getByTestId('slide-next').click();
      await expect(counter).toContainText(/(?:^|\D)2\s*\/\s*\d+/);
      await page.getByTestId('slide-prev').click();
      await expect(counter).toContainText(/(?:^|\D)1\s*\/\s*\d+/);

      // Reverse CTA jump-to-lab from slides
      await expect(page.getByTestId('jump-to-lab')).toBeVisible();

      // Jump directly to Study from lab bridge on next visit
      await gotoHash(page, `#/unit/${unitId}/lab`);
      await page.getByTestId('jump-to-study').click();
      await expect(page).toHaveURL(new RegExp(`#/unit/${unitId}/study$`));

      await expect(page.getByTestId('study-content')).toBeVisible();
      const studyText = await page.getByTestId('study-content').innerText();
      expect(studyText.trim().length).toBeGreaterThan(50);

      const quiz = page.getByTestId('worksheet-quiz');
      await expect(quiz).toBeVisible();

      // Answer choice radios & text inputs inside worksheet-quiz
      const radioGroups = await quiz
        .locator('input[type="radio"]')
        .evaluateAll((els) => [...new Set(els.map((el) => el.name))]);
      for (const groupName of radioGroups) {
        await quiz.locator(`input[type="radio"][name="${groupName}"]`).first().check();
      }
      const textInputs = quiz.locator('input[type="text"], input:not([type])');
      const inputCount = await textInputs.count();
      for (let i = 0; i < inputCount; i++) {
        await textInputs.nth(i).fill('test');
      }

      // Check worksheet -> expect graded score & explanation
      await page.getByTestId('check-worksheet-btn').click();
      await expect(quiz).toContainText(/คะแนน|เฉลย|\/10|\/14/);

      // Reset worksheet -> cleared state
      await page.getByTestId('reset-worksheet-btn').click();
      for (const groupName of radioGroups) {
        const checkedCount = await quiz
          .locator(`input[type="radio"][name="${groupName}"]:checked`)
          .count();
        expect(checkedCount).toBe(0);
      }
      for (let i = 0; i < inputCount; i++) {
        await expect(textInputs.nth(i)).toHaveValue('');
      }

      // Reverse CTA jump-to-lab from study
      await page.getByTestId('jump-to-lab').click();
      await expect(page).toHaveURL(new RegExp(`#/unit/${unitId}/lab$`));
      await expect(page.getByTestId('lab-container')).toBeVisible();
    }

    assertCleanGuards(errors, 'Bidirectional bridge, slides & worksheet suite');
  });

  test('9. Backward-compatible standalone labs/*.html pages (zero errors, zero mobile overflow, SPA links)', async ({
    page,
  }) => {
    const errors = attachGuards(page);

    for (const item of STANDALONE_LABS) {
      // Desktop check
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`${baseUrl}/${item.file}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(150);

      await expect(page.getByTestId('lab-container')).toBeVisible();
      await expect(page.getByTestId('lab-review-bridge')).toBeVisible();
      await expect(page.locator('footer')).toContainText('ชนกันต์ แสงขัติย์');

      const slidesLink = page.getByTestId('jump-to-slides');
      const studyLink = page.getByTestId('jump-to-study');
      await expect(slidesLink).toHaveAttribute('href', new RegExp(`\\.\\./index\\.html#/unit/${item.unitId}/slides`));
      await expect(studyLink).toHaveAttribute('href', new RegExp(`\\.\\./index\\.html#/unit/${item.unitId}/study`));

      // Mobile overflow check
      await page.setViewportSize({ width: 390, height: 844 });
      await assertNoHorizontalOverflow(page, `Mobile ${item.file}`);

      // Verify link actually navigates cleanly to SPA slides
      await slidesLink.click();
      await expect(page).toHaveURL(new RegExp(`/index\\.html#/unit/${item.unitId}/slides$`));
      await expect(page.getByTestId('slide-viewer')).toBeVisible();
    }

    assertCleanGuards(errors, 'Standalone labs/*.html suite');
  });

  test('10. Interactive Labs Units 1-2 (w01, w02, w03, w05, w06) interaction & feedback', async ({ page }) => {
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const unitId of ['w01', 'w02', 'w03', 'w05', 'w06']) {
      await gotoHash(page, `#/unit/${unitId}/lab`);
      const lab = page.getByTestId('lab-container');
      await expect(lab).toBeVisible();
      const firstBtn = lab.locator('button:not([role="tab"])').first();
      await expect(firstBtn).toBeVisible();
      await firstBtn.click();
      const tabs = lab.locator('[role="tab"]');
      if ((await tabs.count()) > 1) {
        await tabs.nth(1).click();
      }
      await page.waitForTimeout(80);
    }

    assertCleanGuards(errors, 'Units 1-2 interactive labs');
  });

  test('11. Interactive Labs Units 3-4 (w07, w10, w11, w12) interaction & feedback', async ({ page }) => {
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const unitId of ['w07', 'w10', 'w11', 'w12']) {
      await gotoHash(page, `#/unit/${unitId}/lab`);
      const lab = page.getByTestId('lab-container');
      await expect(lab).toBeVisible();
      const firstBtn = lab.locator('button:not([role="tab"])').first();
      await expect(firstBtn).toBeVisible();
      await firstBtn.click();
      const tabs = lab.locator('[role="tab"]');
      if ((await tabs.count()) > 1) {
        await tabs.nth(1).click();
      }
      await page.waitForTimeout(80);
    }

    assertCleanGuards(errors, 'Units 3-4 interactive labs');
  });

  test('12. Interactive Labs Units 5-6 (w14, w16, w17) interaction & feedback', async ({ page }) => {
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    for (const unitId of ['w14', 'w16', 'w17']) {
      await gotoHash(page, `#/unit/${unitId}/lab`);
      const lab = page.getByTestId('lab-container');
      await expect(lab).toBeVisible();
      const firstBtn = lab.locator('button:not([role="tab"])').first();
      await expect(firstBtn).toBeVisible();
      await firstBtn.click();
      const tabs = lab.locator('[role="tab"]');
      if ((await tabs.count()) > 1) {
        await tabs.nth(1).click();
      }
      await page.waitForTimeout(80);
    }

    assertCleanGuards(errors, 'Units 5-6 interactive labs');
  });

  test('13. v2.6.1 Theme & Viewport Matrix: Practice routes (w01-w17), Glossary, Progress in Light & Dark modes, zero backend/login calls', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = attachGuards(page);
    const suspiciousRequests = [];
    page.on('request', (req) => {
      const url = req.url();
      if (!url.startsWith(baseUrl) && !url.startsWith('data:') && !url.startsWith('https://fonts.')) {
        suspiciousRequests.push(url);
      }
      if (/\/(api|auth|login|oauth|sso|session)\b/i.test(url)) {
        suspiciousRequests.push(url);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHash(page, '#/home');

    // Light & Dark passes on #/glossary, #/progress across 1440x900, 1024x768, 390x844
    // plus all 17 practice routes in Dark mode on Desktop and Mobile
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => {
        document.documentElement.setAttribute('data-theme', t);
      }, theme);

      for (const vp of [
        { width: 1440, height: 900, label: 'Desktop' },
        { width: 1024, height: 768, label: 'Tablet' },
        { width: 390, height: 844, label: 'Mobile' },
      ]) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await gotoHash(page, '#/glossary');
        await expect(page.getByTestId('glossary-view')).toBeVisible();
        await assertNoHorizontalOverflow(page, `${vp.label} (${theme}) #/glossary`);

        await gotoHash(page, '#/progress');
        await expect(page.getByTestId('progress-panel')).toBeVisible();
        await assertNoHorizontalOverflow(page, `${vp.label} (${theme}) #/progress`);
      }

      for (const vp of [
        { width: 1440, height: 900, label: 'Desktop' },
        { width: 390, height: 844, label: 'Mobile' },
      ]) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        for (const unitId of DEMO_UNITS) {
          await gotoHash(page, `#/unit/${unitId}/practice`);
          await expect(page.getByTestId('practice-panel')).toBeVisible();
          await assertNoHorizontalOverflow(page, `${vp.label} (${theme}) #/unit/${unitId}/practice`);
        }
      }
    }

    // Confirm w18 remains planned fallback with no exam mode
    await gotoHash(page, '#/unit/w18/lab');
    await expect(page.getByTestId('planned-unit-fallback')).toBeVisible();
    await gotoHash(page, '#/unit/w18/practice');
    await expect(page.getByTestId('planned-unit-fallback')).toBeVisible();

    expect(suspiciousRequests, 'Zero backend/auth/login calls allowed').toEqual([]);
    assertCleanGuards(errors, 'v2.6.0 theme & viewport matrix');
  });

  test('14. R2 Lab Practice & Rubric (v2.7.3 System-Verified): anti-skip gate, persistence, unit/home/roadmap ✓ badges, reset, and rubric tables', async ({
    page,
  }) => {
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    await gotoHash(page, '#/unit/w01/lab');
    await page.getByTestId('pillar-tab-practice').click();
    await expect(page).toHaveURL(/#\/unit\/w01\/practice$/);
    await expect(page.getByTestId('practice-panel')).toBeVisible();

    const checklist = page.getByTestId('practice-checklist');
    // Must have ZERO passive self-tick checkboxes
    await expect(checklist.locator('input[type="checkbox"]')).toHaveCount(0);

    const stepCards = checklist.locator('.practice-step-card[data-practice-step]');
    const stepCount = await stepCards.count();
    expect(stepCount).toBe(5);

    // Anti-skip check 1: submitting empty/wrong answer on w01-s1 keeps step locked
    await checklist.locator('[data-verify-submit="w01-s1"]').click();
    await expect(checklist.locator('[data-practice-step="w01-s1"]')).toHaveAttribute('data-verified', 'false');
    await expect(checklist.locator('[data-verify-feedback="w01-s1"]')).toBeVisible();
    await checklist.locator('[data-verify-input="w01-s1"]').fill('wrong_cmd');
    await checklist.locator('[data-verify-submit="w01-s1"]').click();
    await expect(checklist.locator('[data-practice-step="w01-s1"]')).toHaveAttribute('data-verified', 'false');
    await expect(page.getByTestId('practice-progress')).toContainText('0 / 5 ขั้นตอน (0%)');

    // Anti-skip check 2: repeated single-char spam on evidence step w01-s5 is rejected
    await checklist.locator('[data-verify-evidence="w01-s5"]').fill('aaaaaaaaaaaaaaaaaaaaaaaaa');
    await checklist.locator('[data-verify-submit="w01-s5"]').click();
    await expect(checklist.locator('[data-practice-step="w01-s5"]')).toHaveAttribute('data-verified', 'false');
    await expect(checklist.locator('[data-verify-feedback="w01-s5"]')).toContainText('ข้อความซ้ำ');

    // Now verify all 5 steps legitimately through the UI
    const stepsData = await page.evaluate(() => window.NetLab.LAB_PRACTICES.w01.steps);
    for (const step of stepsData) {
      const v = step.verify;
      if (v.type === 'answer') {
        await checklist.locator(`[data-verify-input="${step.id}"]`).fill(v.answers[0]);
      } else if (v.type === 'choice') {
        const radios = checklist.locator(`[data-verify-choice="${step.id}"]`);
        for (const r of await radios.all()) {
          if ((await r.inputValue()) === v.answer) {
            await r.check();
            break;
          }
        }
      } else {
        const kw = (v.keywords && v.keywords[0]) || 'sender';
        await checklist
          .locator(`[data-verify-evidence="${step.id}"]`)
          .fill(`บันทึกหลักฐานการปฏิบัติจริงครบถ้วน: ${kw} และขั้นตอนการทำงาน`);
      }
      await checklist.locator(`[data-verify-submit="${step.id}"]`).click();
      await expect(checklist.locator(`[data-practice-step="${step.id}"]`)).toHaveAttribute('data-verified', 'true');
      await expect(checklist.locator(`[data-practice-status="${step.id}"]`)).toContainText('✓ ผ่านการตรวจสอบแล้ว');
    }

    await expect(page.getByTestId('practice-progress')).toContainText('5 / 5 ขั้นตอน (100%)');
    await expect(page.locator('#practice-complete-callout')).toBeVisible();
    await expect(page.getByTestId('unit-progress-badge')).toContainText('✓ เรียนแล้ว');

    // Reload and verify verified state + badge persistence
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(120);
    for (let i = 0; i < stepCount; i++) {
      await expect(page.locator('.practice-step-card[data-practice-step]').nth(i)).toHaveAttribute('data-verified', 'true');
    }
    await expect(page.getByTestId('unit-progress-badge')).toContainText('✓ เรียนแล้ว');

    // Verify ✓ badge appears on #/home and #/roadmap
    await gotoHash(page, '#/home');
    await expect(page.getByTestId('progress-badge-w01')).toBeVisible();
    await expect(page.getByTestId('progress-badge-w01')).toContainText('✓ เรียนแล้ว');

    await gotoHash(page, '#/roadmap');
    await expect(page.getByTestId('roadmap-progress-w01')).toBeVisible();
    await expect(page.getByTestId('roadmap-progress-w01')).toContainText('✓ เรียนแล้ว');

    // Reset checklist and confirm state clears back to locked
    await gotoHash(page, '#/unit/w01/practice');
    await page.getByTestId('practice-reset-btn').click();
    await expect(page.getByTestId('practice-progress')).toContainText('0 / 5 ขั้นตอน (0%)');
    await expect(page.locator('#practice-complete-callout')).toBeHidden();
    for (let i = 0; i < stepCount; i++) {
      await expect(page.locator('.practice-step-card[data-practice-step]').nth(i)).toHaveAttribute('data-verified', 'false');
    }

    // Verify explicit rubric tables and total scores on w05, w08, w14, w17
    const rubricExpectations = [
      { unitId: 'w05', score: '10 คะแนน' },
      { unitId: 'w08', score: '14 คะแนน' },
      { unitId: 'w14', score: '14 คะแนน' },
      { unitId: 'w17', score: '10 คะแนน' },
    ];
    for (const item of rubricExpectations) {
      await gotoHash(page, `#/unit/${item.unitId}/practice`);
      const panel = page.getByTestId('practice-panel');
      await expect(panel).toContainText(item.score);
      await expect(page.getByTestId('practice-checklist').locator('input[type="checkbox"]')).toHaveCount(0);
      const rubricRows = page.getByTestId('practice-rubric').locator('tbody tr');
      expect(await rubricRows.count()).toBeGreaterThanOrEqual(4);
    }

    assertCleanGuards(errors, 'R2 Lab Practice & Rubric');
  });

  test('15. R3 SVG Diagrams: all 20 curriculum diagrams (17/17 weeks) render visible <svg> in Light & Dark modes across Study & Slides', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    const diagrams = [
      { id: 'comm-duplex', unitId: 'w01', slideIndex: 4 },
      { id: 'network-scope', unitId: 'w02', slideIndex: 3 },
      { id: 'p2p-vs-client-server', unitId: 'w03', slideIndex: 1 },
      { id: 'topology-types', unitId: 'w04', slideIndex: 0 },
      { id: 'osi-7-layers', unitId: 'w04', slideIndex: 1 },
      { id: 't568ab-pinout', unitId: 'w05', slideIndex: 1 },
      { id: 'network-devices-wifi', unitId: 'w06', slideIndex: 1 },
      { id: 'tcpip-encapsulation', unitId: 'w07', slideIndex: 2 },
      { id: 'binary-8bit-weights', unitId: 'w08', slideIndex: 2 },
      { id: 'subnet-cidr', unitId: 'w08', slideIndex: 8 },
      { id: 'ipv6-compression', unitId: 'w09', slideIndex: 1 },
      { id: 'subnet-troubleshoot-flow', unitId: 'w10', slideIndex: 1 },
      { id: 'vm-network-modes', unitId: 'w11', slideIndex: 5 },
      { id: 'linux-chmod-ntfs', unitId: 'w12', slideIndex: 3 },
      { id: 'dhcp-dora', unitId: 'w13', slideIndex: 1 },
      { id: 'dns-resolution-flow', unitId: 'w13', slideIndex: 6 },
      { id: 'soho-rack-topology', unitId: 'w14', slideIndex: 1 },
      { id: 'firewall-dmz', unitId: 'w15', slideIndex: 4 },
      { id: 'cloud-321-backup', unitId: 'w16', slideIndex: 6 },
      { id: 'cyberlaw-papa-trends', unitId: 'w17', slideIndex: 0 },
    ];

    await gotoHash(page, '#/home');

    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => {
        document.documentElement.setAttribute('data-theme', t);
      }, theme);

      for (const d of diagrams) {
        // Study mode check
        await gotoHash(page, `#/unit/${d.unitId}/study`);
        const studySvg = page.getByTestId(`diagram-${d.id}`).locator('svg');
        await expect(studySvg, `${theme} study diagram-${d.id}`).toBeVisible();
        const studyBox = await studySvg.boundingBox();
        expect(studyBox && studyBox.width, `${theme} study diagram-${d.id} width`).toBeGreaterThan(50);
        expect(studyBox && studyBox.height, `${theme} study diagram-${d.id} height`).toBeGreaterThan(30);

        // Slides mode check
        await gotoHash(page, `#/unit/${d.unitId}/slides`);
        await selectSlide(page, d.slideIndex);
        const slideSvg = page.getByTestId(`diagram-${d.id}`).locator('svg');
        await expect(slideSvg, `${theme} slide diagram-${d.id}`).toBeVisible();
        const slideBox = await slideSvg.boundingBox();
        expect(slideBox && slideBox.width, `${theme} slide diagram-${d.id} width`).toBeGreaterThan(50);
        expect(slideBox && slideBox.height, `${theme} slide diagram-${d.id} height`).toBeGreaterThan(30);
      }
    }

    assertCleanGuards(errors, 'R3 SVG Diagrams');
  });

  test('16. R3 Glossary & Flashcards: 48 terms, unit/status filters, search, click+Enter flip, persistence, shuffle & reset', async ({
    page,
  }) => {
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHash(page, '#/glossary');

    const root = page.getByTestId('glossary-view');
    await expect(root).toBeVisible();
    await expect(page.locator('#glossary-filtered-count')).toContainText('พบ 48 จาก 48 คำศัพท์');

    // Table mode shows 48 rows
    await page.getByTestId('glossary-mode-table').click();
    await expect(page.getByTestId('glossary-table-panel').locator('tbody tr')).toHaveCount(48);
    await page.getByTestId('glossary-mode-flashcards').click();

    // Unit filter (Unit 3 -> 8 terms)
    await page.locator('[data-glossary-unit="3"]').click();
    await expect(page.locator('#glossary-filtered-count')).toContainText('พบ 8 จาก 48 คำศัพท์');
    await page.locator('[data-glossary-unit="all"]').click();
    await expect(page.locator('#glossary-filtered-count')).toContainText('พบ 48 จาก 48 คำศัพท์');

    // Inline search filter
    const searchInput = page.getByTestId('glossary-search-input');
    await searchInput.fill('DORA');
    await expect(page.getByTestId('flashcard-card')).toContainText(/DHCP|DORA/i);
    await searchInput.fill('');

    // Click and Enter flip card
    const card = page.getByTestId('flashcard-card');
    await expect(card).toHaveAttribute('aria-pressed', 'false');
    await card.click();
    await expect(card).toHaveClass(/is-flipped/);
    await expect(card).toHaveAttribute('aria-pressed', 'true');
    await card.press('Enter');
    await expect(card).not.toHaveClass(/is-flipped/);
    await expect(card).toHaveAttribute('aria-pressed', 'false');

    // Mark mastered + review and verify status filters + reload persistence
    await page.getByTestId('flashcard-mark-mastered').click();
    await page.getByTestId('flashcard-mark-review').click();
    await expect(page.locator('#glossary-stats-row')).toContainText('จำได้แล้ว 1');
    await expect(page.locator('#glossary-stats-row')).toContainText('ทบทวน 1');

    await page.locator('[data-glossary-status="mastered"]').click();
    await expect(page.locator('#glossary-filtered-count')).toContainText('พบ 1 จาก 48 คำศัพท์');
    await page.locator('[data-glossary-status="review"]').click();
    await expect(page.locator('#glossary-filtered-count')).toContainText('พบ 1 จาก 48 คำศัพท์');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(100);
    await expect(page.locator('#glossary-stats-row')).toContainText('จำได้แล้ว 1');
    await expect(page.locator('#glossary-stats-row')).toContainText('ทบทวน 1');

    // Prev / Next / Shuffle / Reset
    await page.locator('[data-glossary-status="all"]').click();
    await expect(page.getByTestId('flashcard-counter')).toContainText('การ์ดที่ 1 จาก 48');
    await page.getByTestId('flashcard-next').click();
    await expect(page.getByTestId('flashcard-counter')).toContainText('การ์ดที่ 2 จาก 48');
    await page.getByTestId('flashcard-prev').click();
    await expect(page.getByTestId('flashcard-counter')).toContainText('การ์ดที่ 1 จาก 48');

    await page.getByTestId('flashcard-shuffle').click();
    await expect(page.getByTestId('flashcard-counter')).toContainText('การ์ดที่ 1 จาก 48');

    await page.getByTestId('flashcard-reset').click();
    await expect(page.locator('#glossary-stats-row')).toContainText('จำได้แล้ว 0');
    await expect(page.locator('#glossary-stats-row')).toContainText('ทบทวน 0');
    await expect(page.locator('#glossary-stats-row')).toContainText('ยังไม่ระบุ 48');

    assertCleanGuards(errors, 'R3 Glossary & Flashcards');
  });

  test('17. R3 Topbar Global Search: Desktop search + click-to-navigate (DORA/T568B) & Mobile 390x844 toggle', async ({
    page,
  }) => {
    const errors = attachGuards(page);

    // Desktop search
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHash(page, '#/home');

    const input = page.getByTestId('global-search-input');
    await expect(input).toBeVisible();
    await input.fill('DORA');
    const results = page.getByTestId('global-search-results');
    await expect(results).toBeVisible();
    await expect(results).toContainText(/w13|DHCP|DORA/i);

    // Click glossary or unit result for DORA
    const doraGlossaryResult = results.locator('[data-global-search-hash^="#/glossary/"]').first();
    if ((await doraGlossaryResult.count()) > 0) {
      await doraGlossaryResult.click();
      await expect(page).toHaveURL(/#\/glossary\/term-\d+/);
      await expect(page.getByTestId('glossary-view')).toBeVisible();
    } else {
      await results.locator('[data-global-search-hash]').first().click();
    }
    await expect(results).toBeHidden();

    // Search T568B and navigate to w05
    await input.fill('T568B');
    await expect(results).toBeVisible();
    const w05Result = results.locator('[data-global-search-hash^="#/unit/w05/"]').first();
    await expect(w05Result).toBeVisible();
    await w05Result.click();
    await expect(page).toHaveURL(/#\/unit\/w05\//);

    // Mobile 390x844 search toggle & overflow check
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoHash(page, '#/home');
    const toggleBtn = page.getByTestId('global-search-toggle');
    await expect(toggleBtn).toBeVisible();
    await toggleBtn.click();

    const mobileBar = page.getByTestId('global-search-mobile-bar');
    await expect(mobileBar).toHaveClass(/is-open/);
    await expect(input).toBeVisible();
    await input.fill('Subnet');
    await expect(results).toBeVisible();
    await assertNoHorizontalOverflow(page, 'Mobile 390x844 Global Search Open');

    await results.locator('[data-global-search-hash]').first().click();
    await expect(results).toBeHidden();

    assertCleanGuards(errors, 'R3 Topbar Global Search');
  });

  test('18. R4 Student Progress View (#/progress): clean 17-week summary only, zero teacher controls/manuals, live local progress & reload persistence', async ({
    page,
  }) => {
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHash(page, '#/progress');

    const panel = page.getByTestId('progress-panel');
    await expect(panel).toBeVisible();
    await expect(page.getByTestId('local-only-notice')).toBeVisible();
    await expect(page.getByTestId('progress-table').locator('tbody tr')).toHaveCount(17);

    // Must NOT expose teacher control panel, PIN unlock, or teacher usage manual on student-facing view
    await expect(page.getByTestId('teacher-panel-locked')).toHaveCount(0);
    await expect(page.getByTestId('teacher-panel-unlocked')).toHaveCount(0);
    await expect(page.getByTestId('teacher-unlock-btn')).toHaveCount(0);
    await expect(panel).not.toContainText(/แผงควบคุมสำหรับครูผู้สอน|คู่มือการใช้งานสื่อการสอนสำหรับครูผู้สอน|ปลดล็อกด้วยรหัสผ่านผู้สอน/);

    // Opening slides and study starts the lesson. Completing practice records completion.
    await gotoHash(page, '#/unit/w01/slides');
    await gotoHash(page, '#/unit/w01/study');
    await gotoHash(page, '#/progress');
    await expect(page.getByTestId('progress-row-w01')).toContainText('อ่านแล้ว');
    await expect(page.getByTestId('progress-row-w01')).toContainText('กำลังเรียน');
    await gotoHash(page, '#/unit/w01/practice');
    const checklist = page.getByTestId('practice-checklist');
    await expect(checklist.locator('[data-practice-step]').first()).toBeVisible();
    const w01Steps = await page.evaluate(() => window.NetLab.LAB_PRACTICES.w01.steps);
    for (const step of w01Steps) {
      const v = step.verify;
      if (v.type === 'answer') {
        await checklist.locator(`[data-verify-input="${step.id}"]`).fill(v.answers[0]);
      } else if (v.type === 'choice') {
        const radios = checklist.locator(`[data-verify-choice="${step.id}"]`);
        for (const r of await radios.all()) {
          if ((await r.inputValue()) === v.answer) {
            await r.check();
            break;
          }
        }
      } else {
        const kw = (v.keywords && v.keywords[0]) || 'sender';
        await checklist
          .locator(`[data-verify-evidence="${step.id}"]`)
          .fill(`สรุปหลักฐานปฏิบัติการครบถ้วน: ${kw} และทิศทางสื่อสาร`);
      }
      await checklist.locator(`[data-verify-submit="${step.id}"]`).click();
    }
    await gotoHash(page, '#/progress');
    await expect(page.getByTestId('progress-row-w01')).toContainText('✓ เรียนแล้ว');
    await expect(page.getByTestId('course-completion-meter')).toContainText('1 / 17 สัปดาห์');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(100);
    await expect(page.getByTestId('progress-row-w01')).toContainText('✓ เรียนแล้ว');

    // Clean up local test progress
    await page.evaluate(() => {
      window.localStorage.removeItem('netlab-progress-v1');
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('course-completion-meter')).toContainText('0 / 17 สัปดาห์ (0%)');

    assertCleanGuards(errors, 'R4 Student Progress View');
  });

  test('19. v2.7.0 Visual Slide Engine & Pilot Weeks (w03, w06, w11): keyStats, visualCards, compare, steps, cliExample, split layout, progress bar & Mobile 390px zero overflow', async ({
    page,
  }) => {
    const errors = attachGuards(page);

    for (const vp of [
      { width: 1440, height: 900, label: 'Desktop' },
      { width: 390, height: 844, label: 'Mobile' },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      // w03: slide 1 (keyStats + visualCards), slide 2 (split + SVG), slide 4 (compare), slide 6 (split + steps + cliExample)
      await gotoHash(page, '#/unit/w03/slides');
      await selectSlide(page, 0);
      await expect(page.getByTestId('slide-progress-fill')).toBeVisible();
      await expect(page.getByTestId('slide-key-stats')).toBeVisible();
      await expect(page.getByTestId('slide-visual-cards')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${vp.label} w03 slide 1`);

      await selectSlide(page, 1);
      await expect(page.getByTestId('slide-split-layout')).toBeVisible();
      await expect(page.getByTestId('diagram-p2p-vs-client-server')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${vp.label} w03 slide 2`);

      await selectSlide(page, 3);
      await expect(page.getByTestId('slide-compare')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${vp.label} w03 slide 4`);

      await selectSlide(page, 5);
      await expect(page.getByTestId('slide-steps')).toBeVisible();
      await expect(page.getByTestId('slide-cli-example')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${vp.label} w03 slide 6`);

      // w06: slide 2 (network-devices-wifi SVG + steps), slide 6 (cliExample)
      await gotoHash(page, '#/unit/w06/slides');
      await selectSlide(page, 1);
      await expect(page.getByTestId('diagram-network-devices-wifi')).toBeVisible();
      await expect(page.getByTestId('slide-steps')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${vp.label} w06 slide 2`);

      await selectSlide(page, 5);
      await expect(page.getByTestId('slide-cli-example')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${vp.label} w06 slide 6`);

      // w11: slide 6 (vm-network-modes SVG), slide 7 (keyStats + steps)
      await gotoHash(page, '#/unit/w11/slides');
      await selectSlide(page, 5);
      await expect(page.getByTestId('diagram-vm-network-modes')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${vp.label} w11 slide 6`);

      await selectSlide(page, 6);
      await expect(page.getByTestId('slide-key-stats')).toBeVisible();
      await expect(page.getByTestId('slide-steps')).toBeVisible();
      await assertNoHorizontalOverflow(page, `${vp.label} w11 slide 7`);
    }

    assertCleanGuards(errors, 'v2.7.0 Visual Slide Engine Pilot');
  });

  test('20. v2.7.2 Slide Focus Mode, Diagram Zoom Lightbox & 100% Visual Slide Coverage across all 17 weeks (Desktop & Mobile 390px)', async ({
    page,
  }) => {
    const errors = attachGuards(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHash(page, '#/unit/w14/slides');
    await selectSlide(page, 1);

    // Verify 100% rich visual coverage via runtime data check
    const coverage = await page.evaluate(() => {
      const units = window.NetLab.DEMO_UNITS || {};
      let total = 0;
      let rich = 0;
      for (const id of Object.keys(units)) {
        for (const s of units[id].slides || []) {
          total++;
          if (s.diagram || s.visualCards || s.compare || s.steps || s.cliExample || s.keyStats) rich++;
        }
      }
      return { total, rich, diagrams: Object.keys(window.NetLab.DIAGRAMS || {}).length };
    });
    expect(coverage.total).toBe(128);
    expect(coverage.rich).toBe(128);
    expect(coverage.diagrams).toBe(20);

    // 1. Test Diagram Zoom Lightbox (open -> visible SVG -> Escape closes -> focus restored)
    const zoomBtn = page.locator('[data-diagram-zoom="soho-rack-topology"]').first();
    await expect(zoomBtn).toBeVisible();
    await zoomBtn.click();
    const lightbox = page.getByTestId('diagram-lightbox');
    await expect(lightbox).toBeVisible();
    await expect(lightbox.locator('.diagram-lightbox-canvas svg[role="img"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(lightbox).toHaveCount(0);
    await expect(zoomBtn).toBeFocused();

    // 2. Test Slide Focus Mode (toggle on -> Escape closes Lightbox first without exiting Focus -> second Escape exits Focus)
    const focusToggle = page.getByTestId('slide-focus-toggle');
    await expect(focusToggle).toBeVisible();
    await focusToggle.click();
    await expect(page.locator('body')).toHaveClass(/has-slide-focus/);
    await expect(page.getByTestId('slide-viewer')).toHaveClass(/is-slide-focus/);

    await zoomBtn.click();
    await expect(lightbox).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(lightbox).toHaveCount(0);
    await expect(page.locator('body')).toHaveClass(/has-slide-focus/);

    await page.keyboard.press('Escape');
    await expect(page.locator('body')).not.toHaveClass(/has-slide-focus/);

    // 3. Mobile 390x844 spot check on newly upgraded units (w09, w10, w12, w14, w16, w17)
    await page.setViewportSize({ width: 390, height: 844 });
    for (const check of [
      { unitId: 'w09', slideIndex: 1, diag: 'ipv6-compression' },
      { unitId: 'w10', slideIndex: 1, diag: 'subnet-troubleshoot-flow' },
      { unitId: 'w12', slideIndex: 3, diag: 'linux-chmod-ntfs' },
      { unitId: 'w14', slideIndex: 1, diag: 'soho-rack-topology' },
      { unitId: 'w16', slideIndex: 6, diag: 'cloud-321-backup' },
      { unitId: 'w17', slideIndex: 0, diag: 'cyberlaw-papa-trends' },
    ]) {
      await gotoHash(page, `#/unit/${check.unitId}/slides`);
      await selectSlide(page, check.slideIndex);
      await expect(page.getByTestId(`diagram-${check.diag}`)).toBeVisible();
      await assertNoHorizontalOverflow(page, `Mobile 390x844 ${check.unitId} slide ${check.slideIndex + 1}`);
    }

    assertCleanGuards(errors, 'v2.7.2 Focus Mode, Lightbox & 100% Visual Slides');
  });
});

test.describe('Slide navigation accessibility', () => {
  test('preserves focus when changing slides and at the ends', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHash(page, '#/unit/w03/slides');
    const next = page.getByTestId('slide-next');
    const prev = page.getByTestId('slide-prev');
    const counter = page.getByTestId('slide-counter');
    await expect(counter).toContainText('1 /');
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(counter).toContainText('2 /');
    await expect(next).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(prev).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(next).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(counter).toContainText('3 /');
    await expect(next).toBeFocused();
    const count = await page.locator('[data-slide-index]').count();
    await selectSlide(page, count - 2);
    await expect(page.locator(`[data-slide-index="${count - 2}"]`)).toBeFocused();
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(next).toBeDisabled();
    await expect(prev).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(prev).toBeFocused();
    await expect(counter).toContainText(`${count - 1} /`);
  });

  test('uses a collapsible outline and usable touch targets on small screens', async ({ page }) => {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await gotoHash(page, '#/unit/w03/slides');
      const disclosure = page.locator('.slide-outline-disclosure');
      const summary = disclosure.locator('summary');
      await expect(page.locator('#slide-stage-panel')).toBeVisible();
      await expect(summary).toBeVisible();
      await expect(disclosure).not.toHaveAttribute('open', '');
      await summary.click();
      await page.locator('[data-slide-index="1"]').click();
      await expect(disclosure).not.toHaveAttribute('open', '');
      await expect(page.locator('#slide-stage-panel')).toBeFocused();
      await expect(page.getByTestId('slide-counter')).toContainText('2 /');
      await expect(summary).toContainText('2 /');
      const nextBox = await page.getByTestId('slide-next').boundingBox();
      const summaryBox = await summary.boundingBox();
      expect(nextBox.height).toBeGreaterThanOrEqual(48);
      expect(summaryBox.height).toBeGreaterThanOrEqual(48);
      await page.locator('.lesson-picker-disclosure summary').click();
      for (const control of [
        page.locator('.unit-switcher-select'),
        page.getByTestId('pillar-tab-slides'),
      ]) {
        const box = await control.boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(48);
      }
      const sizes = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));
      expect(sizes.content).toBeLessThanOrEqual(sizes.viewport);
      await page.locator('.unit-switcher-select').selectOption('w06');
      await expect(page).toHaveURL(/#\/unit\/w06\/slides$/);
      await expect(page.locator('#slide-stage-panel')).toBeVisible();
    }
  });

  test('keeps search keyboard navigation separate from slides', async ({ page }) => {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await gotoHash(page, '#/unit/w03/slides');
      const toggle = page.getByTestId('global-search-toggle');
      const input = page.locator('#global-search-input');
      if (await toggle.isVisible()) await toggle.click();
      await input.fill('Ethernet');
      const result = page.locator('.global-search-item').first();
      await expect(result).toBeVisible();
      await result.focus();
      await page.keyboard.press('ArrowRight');
      await expect(page.getByTestId('slide-counter')).toContainText('1 /');
      await page.keyboard.press('Escape');
      await expect(result).toBeHidden();
      await expect((await toggle.isVisible()) ? toggle : input).toBeFocused();
    }
  });

  test('shows the updated Ethernet explanation and worksheet question', async ({ page }) => {
    await gotoHash(page, '#/unit/w01/study');
    await expect(page.getByText(/^ข้อที่ 3\. เมื่อพอร์ตเชื่อมต่อแบบ 1000BASE-T/)).toBeVisible();
    await expect(page.getByText(/โดยใช้สายทั้ง 4 คู่รับและส่งข้อมูล/)).toBeVisible();
  });

  test('21. v2.7.3 Creative 6-Format Worksheets (matching/ordering/classify/input/choice/analysis) & Mobile Light/Dark Matrix', async ({
    page,
  }) => {
    const errors = attachGuards(page);
    await page.setViewportSize({ width: 1440, height: 900 });

    // w04 includes all 6 creative activity formats
    await gotoHash(page, '#/unit/w04/study');
    const quiz = page.getByTestId('worksheet-quiz');
    await expect(quiz).toBeVisible();

    // 1. Check empty submission shows 0/10, model answer & rubric checklist
    await page.getByTestId('check-worksheet-btn').click();
    await expect(page.getByTestId('worksheet-score-banner')).toContainText('ได้ 0 / 10 คะแนน (0%)');
    await expect(quiz.locator('.quiz-analysis-rubric').first()).toBeVisible();
    await expect(quiz.locator('.quiz-sample-answer').first()).toBeVisible();

    // Reset and solve all 6 formats interactively via UI
    await page.getByTestId('reset-worksheet-btn').click();
    await expect(page.getByTestId('worksheet-score-banner')).toHaveCount(0);

    const w04Items = await page.evaluate(() => window.NetLab.DEMO_UNITS.w04.worksheet.items);
    const seenTypes = new Set(w04Items.map((it) => it.type));
    for (const t of ['matching', 'ordering', 'classify', 'input', 'choice', 'analysis']) {
      expect(seenTypes.has(t), `w04 must include format ${t}`).toBe(true);
    }

    for (const item of w04Items) {
      if (item.type === 'choice') {
        const radios = quiz.locator(`[data-quiz-choice="${item.id}"]`);
        for (const r of await radios.all()) {
          if ((await r.inputValue()) === item.answer) {
            await r.check();
            break;
          }
        }
      } else if (item.type === 'input') {
        await quiz.locator(`[data-quiz-input="${item.id}"]`).fill(item.answer);
      } else if (item.type === 'matching') {
        for (let pIdx = 0; pIdx < item.pairs.length; pIdx++) {
          await quiz
            .locator(`select[data-quiz-match="${item.id}"][data-match-idx="${pIdx}"]`)
            .selectOption(item.pairs[pIdx].right);
        }
      } else if (item.type === 'classify') {
        for (let cIdx = 0; cIdx < item.cases.length; cIdx++) {
          const btn = quiz.locator(
            `[data-quiz-classify="${item.id}"][data-case-idx="${cIdx}"][data-cat="${item.cases[cIdx].category}"]`
          );
          await btn.click();
          await expect(btn).toHaveAttribute('aria-pressed', 'true');
        }
      } else if (item.type === 'ordering') {
        const list = quiz.locator(`[data-ordering-list="${item.id}"]`);
        for (let targetIdx = 0; targetIdx < item.correctOrder.length; targetIdx++) {
          const wanted = item.correctOrder[targetIdx];
          for (let guard = 0; guard < 15; guard++) {
            const currentTexts = await list.locator('.quiz-order-text').allTextContents();
            const curIdx = currentTexts.findIndex((txt) => txt.trim() === wanted.trim());
            if (curIdx === targetIdx) break;
            if (curIdx > targetIdx) {
              await list
                .locator(`button[data-quiz-order-move="${item.id}"][data-order-idx="${curIdx}"][data-order-dir="-1"]`)
                .click();
            } else {
              await list
                .locator(`button[data-quiz-order-move="${item.id}"][data-order-idx="${curIdx}"][data-order-dir="1"]`)
                .click();
            }
          }
        }
      } else if (item.type === 'analysis') {
        await quiz.locator(`[data-quiz-analysis="${item.id}"]`).fill(item.sampleAnswer);
      }
    }

    await page.getByTestId('check-worksheet-btn').click();
    const banner = page.getByTestId('worksheet-score-banner');
    await expect(banner).toContainText('ได้ 10 / 10 คะแนน (100%)');
    await expect(banner).toContainText('ผ่านเกณฑ์ร้อยละ 70');

    // Score tamper guard must still revert DOM tampering
    const originalBannerText = await banner.textContent();
    await banner.evaluate((el) => {
      el.textContent = 'HACKED 999 / 10';
    });
    await page.waitForTimeout(80);
    await expect(banner).toContainText('ได้ 10 / 10 คะแนน (100%)');
    expect(originalBannerText).toContain('10 / 10');

    // Mobile 390x844 Light & Dark zero overflow check on both creative worksheet & verified practice
    await page.setViewportSize({ width: 390, height: 844 });
    for (const theme of ['light', 'dark']) {
      await page.evaluate((t) => {
        document.documentElement.setAttribute('data-theme', t);
      }, theme);
      await gotoHash(page, '#/unit/w04/study');
      await assertNoHorizontalOverflow(page, `Mobile 390px ${theme} w04 creative worksheet`);
      await gotoHash(page, '#/unit/w08/practice');
      await assertNoHorizontalOverflow(page, `Mobile 390px ${theme} w08 verified practice`);
      const mobileInputBox = await page.locator('.practice-verify-row .quiz-input').first().boundingBox();
      expect(mobileInputBox && mobileInputBox.height, `Mobile 390px ${theme} practice input height`).toBeLessThanOrEqual(80);
    }

    assertCleanGuards(errors, 'v2.7.3 Creative 6-Format Worksheets & Verified Practice Matrix');
  });
});
