import path from 'node:path';
import { createServer } from 'vite';
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.resolve('.browsers');
const { chromium } = await import('@playwright/test');
import fs from 'node:fs';
fs.mkdirSync('artifacts', { recursive: true });
const server = await createServer({ server: { port: 5187, host: '127.0.0.1' } });
await server.listen();
const canvas = process.argv.includes('--canvas');
const b = await chromium.launch({ args: canvas ? ['--disable-webgl'] : [] });
try {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto(
    server.resolvedUrls.local[0] + (process.argv.includes('--webgl') ? '?renderer=webgl' : ''),
  );
  await p.getByRole('button', { name: 'Quick match', exact: true }).click();
  await p.getByRole('button', { name: 'Kick off', exact: true }).click();
  await p.waitForFunction(() => window.__NOGGIN__.app.match.phase === 'playing');
  const output = await p.evaluate(async () => {
    const app = window.__NOGGIN__.app,
      gl = app.game.renderer.gl,
      ext = gl?.getExtension('WEBGL_debug_renderer_info'),
      results = [];
    for (const quality of ['low', 'medium', 'high', 'ultra']) {
      app.settings.quality = quality;
      app.settings.stadium = 'rain';
      await new Promise((r) => setTimeout(r, 500));
      const samples = [];
      await new Promise((resolve) => {
        let prev;
        function frame() {
          const now = performance.now();
          if (prev !== undefined) samples.push(now - prev);
          prev = now;
          if (samples.length === 120) {
            app.game.events.off('postrender', frame);
            resolve();
          }
        }
        app.game.events.on('postrender', frame);
      });
      samples.sort((a, b) => a - b);
      results.push({
        quality,
        internal: app.renderResolution,
        meanFps: 1000 / (samples.reduce((a, b) => a + b, 0) / samples.length),
        p95FrameMs: samples[Math.floor(samples.length * 0.95)],
      });
    }
    return {
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl ? 'WebGL' : 'Canvas',
      viewport: { width: innerWidth, height: innerHeight },
      results,
    };
  });
  fs.writeFileSync(
    canvas ? 'artifacts/performance-canvas.json' : 'artifacts/performance.json',
    JSON.stringify(output, null, 2),
  );
  console.log(JSON.stringify(output));
} finally {
  await b.close();
  await server.close();
}
