import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { IMAGE_ASSETS, FLAG_ASSETS, AUDIO_ASSETS, FONT_ASSETS } from '../src/config/assets.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(PROJECT_ROOT, 'public');

const args = new Set(process.argv.slice(2));
const downloadedOnly = args.has('--downloaded-only');

function checkMagic(filePath, ext) {
  const buf = fs.readFileSync(filePath);
  if (buf.length === 0) return { ok: false, reason: 'empty file (0 bytes)' };
  if (ext === '.svg') {
    const text = buf.toString('utf8');
    if (!text.includes('<svg') || !text.includes('</svg>')) {
      return { ok: false, reason: 'invalid SVG markup' };
    }
    return { ok: true, bytes: buf.length };
  }
  if (ext === '.woff2') {
    if (buf.length < 4 || buf.subarray(0, 4).toString('ascii') !== 'wOF2') {
      return { ok: false, reason: 'invalid WOFF2 signature' };
    }
    return { ok: true, bytes: buf.length };
  }
  if (ext === '.ogg') {
    if (buf.length < 4 || buf.subarray(0, 4).toString('ascii') !== 'OggS') {
      return { ok: false, reason: 'invalid OGG signature' };
    }
    return { ok: true, bytes: buf.length };
  }
  if (ext === '.mp3') {
    const isId3 = buf.length >= 3 && buf.subarray(0, 3).toString('ascii') === 'ID3';
    const isSync = buf.length >= 2 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
    if (!isId3 && !isSync) {
      return { ok: false, reason: 'invalid MP3 header' };
    }
    return { ok: true, bytes: buf.length };
  }
  return { ok: true, bytes: buf.length };
}

function validateGroup(name, entries, { required = true } = {}) {
  const missing = [];
  const invalid = [];
  let okCount = 0;

  for (const relPath of entries) {
    const fullPath = path.join(PUBLIC_DIR, relPath);
    if (!fs.existsSync(fullPath)) {
      missing.push(relPath);
      continue;
    }
    const ext = path.extname(relPath).toLowerCase();
    const res = checkMagic(fullPath, ext);
    if (!res.ok) {
      invalid.push({ relPath, reason: res.reason });
    } else {
      okCount += 1;
    }
  }

  const total = entries.length;
  const tag = required ? 'REQUIRED' : 'OPTIONAL';
  console.log(`[${tag}] ${name}: ${okCount}/${total} valid`);
  if (missing.length > 0) {
    console.log(`  Missing (${missing.length}): ${missing.join(', ')}`);
  }
  if (invalid.length > 0) {
    for (const item of invalid) {
      console.log(`  Invalid: ${item.relPath} (${item.reason})`);
    }
  }

  return required ? missing.length + invalid.length : 0;
}

const audioPaths = Object.values(AUDIO_ASSETS).flatMap((entry) => entry.src);

let failures = 0;
failures += validateGroup('Flags (§7.3)', Object.values(FLAG_ASSETS), { required: true });
failures += validateGroup('Audio (§7.4)', audioPaths, { required: true });
failures += validateGroup('Fonts (§7.5)', Object.values(FONT_ASSETS), { required: true });
failures += validateGroup('Original SVG artwork', Object.values(IMAGE_ASSETS), {
  required: !downloadedOnly,
});

if (failures > 0) {
  console.error(`\nAsset validation failed with ${failures} missing/invalid file(s).`);
  process.exit(1);
}

console.log(
  downloadedOnly
    ? '\nAll downloaded manifest assets (flags, audio, fonts) are present and valid.'
    : '\nAll manifest assets are present and valid.',
);
