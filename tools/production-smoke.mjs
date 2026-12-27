import path from 'node:path';
import { preview } from 'vite';
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.resolve('.browsers');
const { chromium } = await import('@playwright/test');
import fs from 'node:fs';
fs.mkdirSync('artifacts', { recursive: true });
const server = await preview({
  build: { outDir: process.argv[2] || 'dist' },
  preview: { host: '127.0.0.1', port: 4192 },
});
try {
  const results = [];
  for (const canvas of [false, true]) {
    const browser = await chromium.launch({ args: canvas ? ['--disable-webgl'] : [] });
    const page = await browser.newPage({ viewport: { width: 1366, height: 900 } }),
      errors = [],
      failed = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('requestfailed', (r) => failed.push(r.url()));
    await page.goto(server.resolvedUrls.local[0] + (canvas ? '' : '?renderer=webgl'));
    await page.getByRole('button', { name: 'Quick match', exact: true }).click();
    await page.getByRole('button', { name: 'Kick off', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#clock')?.textContent === '0:59');
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(200);
    await page.keyboard.up('KeyD');
    const debug = await page.evaluate(() => Boolean(window.__NOGGIN__));
    const actual = await page
      .locator('#game-root canvas')
      .evaluate((el) => (el.getContext('2d') ? 'canvas' : 'webgl'));
    if (actual !== (canvas ? 'canvas' : 'webgl')) errors.push('Wrong renderer ' + actual);
    await page.screenshot({
      path: `artifacts/production-${canvas ? 'canvas' : 'webgl'}.png`,
      fullPage: true,
    });
    results.push({
      backend: canvas ? 'Canvas fallback' : 'WebGL',
      errors,
      failed,
      debugInterfacePresent: debug,
      hud: await page.locator('#clock').textContent(),
    });
    await browser.close();
  }
  fs.writeFileSync('artifacts/production-smoke.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results));
  if (results.some((r) => r.errors.length || r.failed.length || r.debugInterfacePresent))
    process.exitCode = 1;
} finally {
  await server.close();
}
