import { pathToFileURL } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
import fs from 'node:fs';
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.resolve('.browsers');
const { chromium } = await import('@playwright/test');
fs.mkdirSync('artifacts', { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, offline: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => errors.push(r.url().slice(0, 100)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 150));
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  await page.goto(pathToFileURL(path.resolve('release/Noggin Cup.html')).href);
  await button('Quick match').waitFor({ timeout: 12000 });
  await page.waitForTimeout(350);
  await page.screenshot({ path: 'artifacts/portable-home.png', fullPage: true });
  await button('World Cup 2014').click();
  assert.equal(await page.locator('.team-tile').count(), 32);
  await page.locator('[data-team="jpn"]').click();
  await button('Begin World Cup').click();
  await page.reload();
  await button('Quick match').waitFor();
  await button('World Cup 2014').click();
  await page.locator('.next-match').waitFor();
  assert.ok((await page.locator('.next-match').textContent()).includes('Japan'));
  assert.ok((await page.locator('caption').textContent()).includes('C'));
  await page.screenshot({ path: 'artifacts/portable-hub.png', fullPage: true });
  await button('Play match').click();
  await page.waitForFunction(() => document.querySelector('#clock')?.textContent === '0:59', null, {
    timeout: 15000,
  });
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(400);
  await page.keyboard.up('KeyD');
  await page.keyboard.press('Space');
  await page.screenshot({ path: 'artifacts/portable-match.png' });
  await page.keyboard.press('Escape');
  await page.locator('.pause').waitFor();
  const result = await page.evaluate(async () => {
    const context = new AudioContext();
    for (const [key, src] of Object.entries(globalThis.nogginAssets)) {
      if (!key.endsWith('.ogg') && !key.endsWith('.mp3')) continue;
      const bytes = Uint8Array.from(atob(src.split(',')[1]), (ch) => ch.charCodeAt(0));
      const buffer = await context.decodeAudioData(bytes.buffer);
      if (!buffer.duration || !buffer.getChannelData(0).some((v) => Math.abs(v) > 0.001))
        throw Error(key + ' is silent');
    }
    await context.close();
    return {
      fonts: [...document.fonts].map((f) => [f.family, f.status]),
      missingImages: [...document.images].filter((i) => !i.naturalWidth).length,
      audioCount: Object.keys(globalThis.nogginAssets).filter((k) => k.endsWith('.ogg')).length,
      external: performance.getEntriesByType('resource').filter((r) => r.name.startsWith('http')).length,
      pitchBottom: document.querySelector('canvas').getBoundingClientRect().bottom,
    };
  });
  console.log({ errors, ...result });
  assert.deepEqual(errors, []);
  assert.equal(result.external, 0);
  assert.equal(result.missingImages, 0);
  assert.equal(result.audioCount, 13);
  assert.ok(result.pitchBottom <= 769);
  assert.ok(result.fonts.some(([name, state]) => name === 'Nunito' && state === 'loaded'));
  await page.locator('.pause [data-action="hub"]').click();
  await button('Noggin Cup home').click();
  await page.click('[data-action="challenge"]');
  await page.locator('#match-banner').getByText('GET READY').waitFor();
  await page.waitForFunction(() => document.querySelector('#match-banner')?.textContent === '');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => document.querySelector('#score-home')?.textContent === '100');
  await page.screenshot({ path: 'artifacts/portable-challenge.png' });
  assert.deepEqual(errors, []);
  console.log('Offline challenge scored 100 points.');
  // Resume the abandoned fixture and let the production clock run to full time.
  await page.reload();
  await button('Quick match').click();
  await page.getByLabel('Match length').selectOption('30');
  await page.reload();
  await button('World Cup 2014').click();
  await button('Play match').click();
  await page.locator('.result [data-action="hub"]').click({ timeout: 95000 });
  const next = await page.locator('.next-match').innerText();
  assert.match(next, /matchday 2/i);
  const checkpoint = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('noggin-cup-v1-tournament')));
  const saved = await checkpoint();
  assert.equal(saved.fixtures.filter((f) => f.score && [f.home, f.away].includes('jpn')).length, 1);
  await page.reload();
  await button('World Cup 2014').click();
  assert.equal(await page.locator('.next-match').innerText(), next);
  assert.deepEqual(await checkpoint(), saved);
  assert.deepEqual(errors, []);
  assert.equal(await page.evaluate(() => Boolean(window.__NOGGIN__)), false);
  console.log('Completed a timed offline fixture, continued to matchday 2 and restored it on reload.');
  fs.writeFileSync(
    'artifacts/portable-smoke.json',
    JSON.stringify({ errors, ...result, matchday: 2 }, null, 2),
  );
} finally {
  await browser.close();
}
