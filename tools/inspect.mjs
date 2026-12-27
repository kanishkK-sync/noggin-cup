import { chromium } from '@playwright/test';
import fs from 'node:fs';
fs.mkdirSync('artifacts', { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1040 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('requestfailed', (r) => errors.push(r.url() + ': ' + r.failure()?.errorText));
await page.goto('http://127.0.0.1:5173');
await page.getByRole('button', { name: 'Quick match', exact: true }).waitFor();
await page.waitForTimeout(800);
await page.screenshot({ path: 'artifacts/home.png', fullPage: true });
await page.getByRole('button', { name: 'Quick match', exact: true }).click();
await page.screenshot({ path: 'artifacts/setup.png', fullPage: true });
await page.getByRole('button', { name: 'Kick off', exact: true }).click();
await page.waitForTimeout(3500);
await page.keyboard.down('KeyD');
await page.keyboard.down('Space');
await page.waitForTimeout(500);
await page.keyboard.up('KeyD');
await page.keyboard.up('Space');
await page.screenshot({ path: 'artifacts/gameplay.png', fullPage: true });
console.log(
  JSON.stringify({
    errors,
    state: await page.evaluate(() => ({
      phase: window.__NOGGIN__.app.match.phase,
      renderer: window.__NOGGIN__.app.game.renderer.type,
      score: window.__NOGGIN__.app.match.score,
      fps: window.__NOGGIN__.app.game.loop.actualFps,
    })),
  }),
);
await browser.close();
