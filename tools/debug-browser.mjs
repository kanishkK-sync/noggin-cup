import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 1040 } });
p.on('pageerror', (e) => console.log('ERROR', e.message));
p.on('console', (m) => {
  if (m.type() === 'error') console.log('CONSOLE', m.text());
});
await p.goto('http://127.0.0.1:5173');
await p.waitForTimeout(2500);
console.log(await p.locator('body').innerText());
await p.screenshot({ path: 'artifacts/initial.png', fullPage: true });
await b.close();
