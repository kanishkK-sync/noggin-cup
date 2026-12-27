import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { AUDIO_ASSETS } from '../src/config/assets.js';
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.resolve('.browsers');
const { chromium } = await import('@playwright/test');
if (!process.argv[2]) throw Error('Supply the deployed game URL');
const base = new URL(process.argv[2]);
fs.mkdirSync('artifacts', { recursive: true });
const browser = await chromium.launch();
try {
  const results = [];
  for (const renderer of ['canvas', 'webgl']) {
    const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('requestfailed', r => errors.push(r.url()));
    const url = new URL(base);
    url.searchParams.set('renderer', renderer);
    await page.goto(url.href);
    const button = name => page.getByRole('button', { name, exact: true });
    await button('Quick match').click();
    await page.getByLabel('Match length').selectOption('30');
    await button('Kick off').click();
    await page.waitForFunction(() => document.querySelector('#clock')?.textContent === '0:29');
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(350);
    await page.keyboard.up('KeyD');
    await page.keyboard.press('KeyW');
    await page.keyboard.press('Space');
    await page.click('[data-action="fullscreen"]');
    await page.waitForFunction(() => Boolean(document.fullscreenElement));
    await page.evaluate(() => document.exitFullscreen());
    const backend = await page.locator('canvas').evaluate(el => el.getContext('2d') ? 'canvas' : 'webgl');
    assert.equal(backend, renderer);
    assert.equal(await page.evaluate(() => Boolean(window.__NOGGIN__)), false);
    await page.screenshot({ path: 'artifacts/public-' + renderer + '.png' });
    await page.keyboard.press('Escape');
    await page.locator('.pause [data-action="home"]').click();
    if (renderer === 'canvas') {
      const decoded = await page.evaluate(async paths => {
        const context = new AudioContext();
        try {
          for (const asset of paths) {
            const response = await fetch(asset);
            if (!response.ok) throw Error('Missing audio ' + asset);
            const buffer = await context.decodeAudioData(await response.arrayBuffer());
            if (!buffer.getChannelData(0).some(v => Math.abs(v) > 0.001)) throw Error('Silent audio');
          }
          return paths.length;
        } finally { await context.close(); }
      }, Object.values(AUDIO_ASSETS).map(a => new URL(a.src[0], base).href));
      assert.equal(decoded, 13);
      await button('World Cup 2014').click();
      await page.click('[data-team="jpn"]');
      await button('Begin World Cup').click();
      await page.reload();
      await button('World Cup 2014').click();
      assert.match(await page.locator('.next-match').innerText(), /Japan/);
      await button('Play match').click();
      await page.locator('.result [data-action="hub"]').click({ timeout: 100000 });
      assert.match(await page.locator('.next-match').innerText(), /matchday 2/i);
      const saved = await page.evaluate(() => localStorage.getItem('noggin-cup-v1-tournament'));
      await page.reload();
      await button('World Cup 2014').click();
      assert.equal(await page.evaluate(() => localStorage.getItem('noggin-cup-v1-tournament')), saved);
    }
    const external = await page.evaluate(origin => performance.getEntriesByType('resource')
      .filter(r => /^https?:/.test(r.name) && new URL(r.name).origin !== origin)
      .map(r => r.name), base.origin);
    assert.deepEqual(external, []);
    assert.deepEqual(errors, []);
    results.push({ renderer, errors, external, saveRoundTrip: renderer === 'canvas' });
    await page.close();
  }
  fs.writeFileSync('artifacts/public-smoke.json', JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
