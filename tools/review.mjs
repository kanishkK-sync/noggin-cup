import { chromium } from '@playwright/test';
import fs from 'node:fs';
fs.mkdirSync('artifacts', { recursive: true });
const b = await chromium.launch(),
  p = await b.newPage({ viewport: { width: 1440, height: 1040 } });
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('requestfailed', (r) => errors.push(r.url()));
await p.goto('http://127.0.0.1:5173');
await p.getByRole('button', { name: 'Quick match', exact: true }).waitFor();
await p.screenshot({ path: 'artifacts/home.png', fullPage: true });
await p.getByRole('button', { name: 'Quick match', exact: true }).click();
await p.screenshot({ path: 'artifacts/setup.png', fullPage: true });
await p.getByLabel('Stadium', { exact: true }).selectOption('rain');
await p.getByRole('button', { name: 'Kick off', exact: true }).click();
await p.waitForFunction(() => window.__NOGGIN__.app.match.phase === 'playing');
await p.waitForTimeout(2000);
await p.screenshot({ path: 'artifacts/rain-gameplay.png', fullPage: true });
await p.evaluate(() =>
  Object.assign(window.__NOGGIN__.app.match.world.ball, { x: 1395, y: 630, vx: 790, vy: 0 }),
);
await p.waitForTimeout(400);
await p.screenshot({ path: 'artifacts/goal.png', fullPage: true });
await p.evaluate(() => {
  window.__NOGGIN__.app.match.remaining = 0;
  window.__NOGGIN__.app.match.phaseTime = 0;
});
await p.getByRole('button', { name: 'Watch last goal', exact: false }).click();
await p.waitForTimeout(300);
await p.screenshot({ path: 'artifacts/replay.png', fullPage: true });
await p.getByRole('button', { name: 'Back to result', exact: false }).click();
await p.getByRole('button', { name: 'Back to clubhouse', exact: true }).click();
await p.getByRole('button', { name: 'World Cup 2014', exact: true }).click();
await p.getByRole('button', { name: 'Begin World Cup', exact: true }).click();
await p.screenshot({ path: 'artifacts/tournament.png', fullPage: true });
await p.getByRole('button', { name: 'Settings', exact: true }).click();
await p.screenshot({ path: 'artifacts/settings.png', fullPage: true });
await p.getByRole('button', { name: 'Done', exact: false }).click();
await p.getByRole('button', { name: 'Noggin Cup home', exact: true }).click();
await p.setViewportSize({ width: 390, height: 844 });
await p.screenshot({ path: 'artifacts/mobile.png', fullPage: true });
console.log(JSON.stringify({ errors }));
await b.close();
