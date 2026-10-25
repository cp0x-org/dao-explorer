import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
// Usage: pnpm preview --port 4173 --strictPort &  then  node scripts/smoke/smoke.mjs
// Requires playwright-core (npm i -g playwright-core or a scratch install on NODE_PATH) and a Playwright Chromium headless shell.

const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const SHOTS = new URL('./shots/', import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });
const exe = process.env.CHROME ?? '/Users/philpher/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell';

const routes = [
  '/overview',
  '/daos',
  '/daos/lido',
  '/decisions',
  '/decisions?dao=uniswap&measurable=yes&sort=outcome&dir=asc',
  '/decisions/UNI-2024-A1',
  '/decisions/LIDO-2023-A1',
  '/decisions/SKY-2025-B14',
  '/outcomes',
  '/outcomes?h=12&measure=fixedcov',
  '/accountability',
  '/compare',
  '/methodology',
  '/decisions/NOPE-1',
  '/nothing-here'
];

const browser = await chromium.launch({ executablePath: exe, headless: true });
const results = [];
for (const width of [1280, 375]) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 200)}`);
  });
  page.on('requestfailed', (r) => errors.push(`requestfailed: ${r.url()}`));
  for (const route of routes) {
    errors.length = 0;
    await page.goto(BASE + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const h1 = await page.locator('h1').first().textContent().catch(() => null);
    const bodyW = await page.evaluate(() => document.documentElement.scrollWidth);
    const innerW = await page.evaluate(() => window.innerWidth);
    const text = await page.locator('body').innerText();
    const fname = `${width}-${route.replace(/[^a-z0-9]+/gi, '_').slice(0, 60)}.png`;
    await page.screenshot({ path: SHOTS + fname, fullPage: true });
    results.push({ width, route, h1: h1?.trim(), hscroll: bodyW > innerW ? `${bodyW}>${innerW}` : 'ok', errors: [...errors], textLen: text.length, snippet: text.slice(0, 120).replace(/\n/g, ' | ') });
  }
  // interaction: explorer filters -> url, row click -> detail, export button
  if (width === 1280) {
    await page.goto(BASE + '/decisions', { waitUntil: 'networkidle' });
    await page.getByRole('combobox', { name: /^Class / }).click();
    await page.getByRole('option', { name: 'B — value distribution' }).click();
    await page.waitForTimeout(300);
    const url1 = page.url();
    const countText = await page.getByText(/of 112 rows/).textContent();
    const firstLink = page.getByRole('link', { name: /^(SKY|AAVE|UNI|LIDO)-20\d\d-B\d+/ }).first();
    const linkName = await firstLink.textContent();
    await firstLink.click();
    await page.waitForURL(/decisions\/[A-Z]+-20\d\d-B\d+/);
    const detailH1 = await page.locator('h1').first().textContent();
    results.push({ width, route: 'interaction', h1: detailH1?.trim(), hscroll: url1, errors: [], textLen: 0, snippet: `${countText} -> ${linkName?.slice(0, 40)}` });
    // outcomes toggle
    await page.goto(BASE + '/outcomes', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: '24 m' }).click();
    await page.waitForTimeout(300);
    results.push({ width, route: 'outcomes-toggle', h1: page.url(), hscroll: 'ok', errors: [], textLen: 0, snippet: (await page.locator('body').innerText()).match(/Observed at 24 months[\s\S]{0,40}/)?.[0].replace(/\n/g, ' | ') ?? '' });
  }
  await ctx.close();
}
await browser.close();
writeFileSync(new URL('./results.json', import.meta.url).pathname, JSON.stringify(results, null, 2));
for (const r of results) console.log(`${r.width} ${r.route} | h1=${r.h1} | hscroll=${r.hscroll} | errors=${r.errors.length} ${r.errors.slice(0, 2).join(' ; ')} | ${r.snippet}`);
