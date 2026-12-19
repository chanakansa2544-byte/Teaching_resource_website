import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};
let server;
let baseUrl;

test.beforeAll(async () => {
  server = http.createServer(async (req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.join(root, pathname === '/' ? 'index.html' : pathname);
    try {
      const contents = await fs.readFile(file);
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
      res.end(contents);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  baseUrl = 'http://127.0.0.1:' + server.address().port;
});

test.afterAll(async () => {
  await new Promise(resolve => server.close(resolve));
});

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://fonts.gstatic.com/**', route => route.abort());
});

test('reading size changes the page and survives reload', async ({ page }) => {
  await page.goto(baseUrl + '/#/unit/w03/slides');
  await expect(page.locator('.slide-stage')).toBeVisible();
  const fontSize = () => page.locator('body').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  expect(await fontSize()).toBeGreaterThanOrEqual(24);
  await page.locator('.reading-size-control > summary').click();
  await page.getByLabel('ใหญ่มาก', { exact: true }).check();
  expect(await fontSize()).toBeGreaterThanOrEqual(30);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-reading-size', 'extra');
  await page.locator('.reading-size-control > summary').click();
  await page.getByLabel('ปกติ', { exact: true }).check();
  await expect(page.locator('html')).toHaveAttribute('data-reading-size', 'normal');
});

test('navigation remains within desktop and phone widths', async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1025, 1200, 1201, 1250, 1280, 1366, 1420, 1421, 1440, 1600, 1920]) {
    await page.setViewportSize({ width, height: 850 });
    await page.goto(baseUrl + '/#/home');
    const dimensions = await page.evaluate(() => {
      const header = document.querySelector('.topbar-inner').getBoundingClientRect();
      const actions = document.querySelector('.topbar-actions').getBoundingClientRect();
      const brand = document.querySelector('.brand-link').getBoundingClientRect();
      const search = document.querySelector('.global-search-wrap').getBoundingClientRect();
      return {
        page: document.documentElement.scrollWidth,
        actionsRight: actions.right,
        headerRight: header.right,
        brandRight: brand.right,
        searchLeft: search.left,
        searchRight: search.right,
        actionsLeft: actions.left,
        navigation: Array.from(document.querySelectorAll(".topbar-nav .nav-link")).map(link => link.getBoundingClientRect().right),
      };
    });
    expect(dimensions.page, 'page width at ' + width).toBeLessThanOrEqual(width);
    expect(dimensions.actionsRight, 'actions at ' + width).toBeLessThanOrEqual(dimensions.headerRight);
    if (width <= 640) expect(dimensions.brandRight, 'brand at ' + width).toBeLessThanOrEqual(dimensions.actionsLeft);
    if (width >= 1025) {
      expect(dimensions.brandRight, 'brand before search at ' + width).toBeLessThanOrEqual(dimensions.searchLeft);
      expect(dimensions.searchRight, 'search before actions at ' + width).toBeLessThanOrEqual(dimensions.actionsLeft);
      for (const right of dimensions.navigation) {
        expect(right, 'visible navigation at ' + width).toBeGreaterThan(0);
        expect(right, 'navigation at ' + width).toBeLessThanOrEqual(dimensions.headerRight);
      }
    }
  }
});

test('diagram lightbox supports zoom, fit and keyboard close on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseUrl + '/#/unit/w03/slides');
  const disclosure = page.locator('.slide-outline-disclosure');
  if (!(await disclosure.evaluate(el => el.open))) {
    await page.locator('.slide-outline-summary').click();
  }
  await page.locator('[data-slide-index="1"]').click();
  const trigger = page.locator('.slide-stage .nl-diagram-zoom-btn').first();
  await expect(trigger).toBeVisible();
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'ขยายดูแผนภาพ' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('output')).toHaveText('100%');
  const canvas = dialog.locator('.diagram-lightbox-canvas');
  expect(await canvas.locator('svg').first().evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThanOrEqual(1200);
  expect(await canvas.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  await dialog.getByRole('button', { name: 'ขยายภาพ' }).click();
  await expect(dialog.locator('output')).toHaveText('125%');
  await dialog.getByRole('button', { name: 'ย่อภาพ' }).click();
  await expect(dialog.locator('output')).toHaveText('100%');
  await dialog.getByRole('button', { name: 'พอดีหน้าจอ' }).click();
  await expect(dialog.locator('output')).toHaveText('พอดี');
  const fitWidth = await canvas.locator('svg').first().evaluate(el => el.getBoundingClientRect().width);
  await dialog.getByRole('button', { name: 'ขยายภาพ' }).click();
  const zoomedWidth = await canvas.locator('svg').first().evaluate(el => el.getBoundingClientRect().width);
  expect(zoomedWidth).toBeGreaterThan(fitWidth);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('small screens can scroll the diagram without changing slides', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseUrl + '/#/unit/w03/slides');
  const disclosure = page.locator('.slide-outline-disclosure');
  if (!(await disclosure.evaluate(el => el.open))) {
    await page.locator('.slide-outline-summary').click();
  }
  await page.locator('[data-slide-index="1"]').click();
  const canvas = page.locator('.slide-stage .nl-diagram-canvas').first();
  await canvas.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => canvas.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await expect(page.getByTestId('slide-counter')).toContainText('2 /');
});

test('larger reading sizes retain accessible navigation', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto(baseUrl + '/#/home');
  await page.locator('.reading-size-control > summary').click();
  await page.getByLabel('ใหญ่', { exact: true }).check();
  const menu = page.getByRole('button', { name: 'เปิดเมนูนำทาง' });
  await expect(menu).toBeVisible();
  await menu.click();
  await expect(page.locator('#mobile-drawer')).toBeVisible();
});

test('lesson text and navigation use the enlarged default scale', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(baseUrl + '/#/unit/w01/slides');
  await expect(page.locator('.slide-stage')).toBeVisible();
  const size = selector => page.locator(selector).first().evaluate(el => parseFloat(getComputedStyle(el).fontSize));
  expect(await size('.slide-stage-lead')).toBeGreaterThanOrEqual(24);
  expect(await size('.slide-stage-title')).toBeGreaterThanOrEqual(40);
  expect(await size('.topbar-nav .nav-link')).toBeGreaterThanOrEqual(20);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await size('.slide-stage-lead')).toBeGreaterThanOrEqual(24);
});