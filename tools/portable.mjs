import fs from 'node:fs';
import path from 'node:path';
import { AUDIO_ASSETS, IMAGE_ASSETS, FLAG_ASSETS, FONT_ASSETS } from '../src/config/assets.js';

const output = 'release';
fs.mkdirSync(output, { recursive: true });
const read = (file) => fs.readFileSync(path.join('dist', file), 'utf8');
const mime = {
  '.svg': 'image/svg+xml',
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
};
function inline(file) {
  const type = mime[path.extname(file)];
  return 'data:' + type + ';base64,' + fs.readFileSync(path.join('dist', file)).toString('base64');
}
let html = read('index.html');
const runtime = Object.fromEntries(
  [
    ...Object.values(IMAGE_ASSETS),
    ...Object.values(FLAG_ASSETS),
    ...Object.values(AUDIO_ASSETS).flatMap((a) => a.src),
  ].map((f) => [f, inline(f)]),
);
const licenses = fs
  .readdirSync('dist/assets/licenses')
  .map((file) => file + '\n' + read('assets/licenses/' + file))
  .join('\n\n');
html = html.replace('./' + IMAGE_ASSETS.favicon, runtime[IMAGE_ASSETS.favicon]);
html = html.replace(/<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/, (_, href) => {
  let css = read(href);
  for (const file of Object.values(FONT_ASSETS)) {
    const reference = path.posix.relative(path.posix.dirname(href), file);
    css = css
      .replaceAll('../' + file, inline(file))
      .replaceAll('url(./' + reference + ')', 'url(' + inline(file) + ')');
  }
  return '<style>' + css + '</style>';
});
html = html.replace(/<script type="module"[^>]+src="([^"]+)"[^>]*><\/script>/, (_, src) => {
  const js = read(src).replaceAll(/<\/script/gi, '<\\/script');
  // Phaser reads SVG text through XHR. A local Blob URL works without a file server.
  const assets =
    'globalThis.nogginAssets=' +
    JSON.stringify(runtime) +
    ';' +
    'for(const [key,url] of Object.entries(nogginAssets)){if(key.endsWith(".svg")){const bytes=Uint8Array.from(atob(url.split(",")[1]),ch=>ch.charCodeAt(0));nogginAssets[key]=URL.createObjectURL(new Blob([bytes],{type:"image/svg+xml"}));}}';
  return '<script>' + assets + '</script><script type="module">' + js + '</script>';
});
html = html.replace(
  '</body>',
  () =>
    '<template id="third-party-notices"><pre>' +
    licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
    '</pre></template></body>',
);
if (!html.includes('globalThis.nogginAssets=') || !html.includes('data:font/woff2'))
  throw Error('Unexpected Vite output');
fs.writeFileSync(path.join(output, 'Noggin Cup.html'), html);
console.log('Portable edition written to release/Noggin Cup.html');
