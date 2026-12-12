/**
 * Reproducible packaging script for Swift Liquid Glass extensions.
 * 1. Generates crisp valid PNG icons (16, 32, 48, 128) using built-in Node zlib.
 * 2. Syncs extension assets into Safari adapter bundle.
 * 3. Builds real, verified ZIP packages into public/downloads/ and releases/.
 * 4. Measures exact byte sizes and writes src/engine/buildMetrics.ts.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// ---- Minimal pure-Node PNG encoder for clean rounded-glass extension icons ----
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createGlassIconPng(size) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  const rCorner = size * 0.24;
  const cx = size / 2;
  const cy = size / 2;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0; // filter type None
    for (let x = 0; x < size; x++) {
      const px = rowStart + 1 + x * 4;
      // Rounded-square SDF
      const dx = Math.abs(x + 0.5 - cx) - (size / 2 - rCorner - 0.5);
      const dy = Math.abs(y + 0.5 - cy) - (size / 2 - rCorner - 0.5);
      const dist =
        Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - rCorner;

      if (dist > 0.75) {
        raw[px] = 0;
        raw[px + 1] = 0;
        raw[px + 2] = 0;
        raw[px + 3] = 0;
        continue;
      }

      const aa = dist > -0.75 ? Math.max(0, Math.min(1, 0.5 - dist / 1.5)) : 1;
      const u = x / size;
      const v = y / size;

      // Cool Apple-inspired sapphire-to-ice diagonal gradient
      let r = Math.round(14 + u * 36 + (1 - v) * 28);
      let g = Math.round(108 + u * 64 + (1 - v) * 46);
      let b = Math.round(224 + u * 24 + (1 - v) * 10);

      // Inner translucent glass lens highlight
      const lx = (x - cx) / (size * 0.34);
      const ly = (y - cy) / (size * 0.34);
      const lensDist = Math.hypot(lx, ly);
      if (lensDist < 1.0) {
        const gloss = Math.max(0, 1 - v * 1.45) * 0.55 + 0.18;
        r = Math.min(255, Math.round(r + (255 - r) * gloss));
        g = Math.min(255, Math.round(g + (255 - g) * gloss));
        b = Math.min(255, Math.round(b + (255 - b) * gloss));
      }

      // Specular rim near top edge
      if (dist > -size * 0.08 && v < 0.45) {
        r = Math.min(255, r + 42);
        g = Math.min(255, g + 42);
        b = Math.min(255, b + 42);
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = Math.round(aa * 255);
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// 1. Ensure icons exist
const iconDir = path.join(ROOT, 'extension/icons');
fs.mkdirSync(iconDir, { recursive: true });
for (const size of [16, 32, 48, 128]) {
  fs.writeFileSync(path.join(iconDir, `icon${size}.png`), createGlassIconPng(size));
}

// 2. Ensure WASM core is freshly generated
execFileSync('node', [path.join(ROOT, 'scripts/generate-wasm-core.mjs')], { stdio: 'inherit' });

// 3. Stage Safari adapter shared files in temp staging dir so repo stays clean
const publicDownloads = path.join(ROOT, 'public/downloads');
const releasesDir = path.join(ROOT, 'releases');
fs.mkdirSync(publicDownloads, { recursive: true });
fs.mkdirSync(releasesDir, { recursive: true });

const chromiumZipPath = path.join(publicDownloads, 'swift-liquid-glass-chromium-mv3.zip');
const safariZipPath = path.join(publicDownloads, 'swift-liquid-glass-safari-adapter.zip');

// Use Python's built-in zipfile module for deterministic, cross-platform standard ZIP creation
const pyZipScript = `
import os, sys, zipfile

root = sys.argv[1]
chromium_zip = sys.argv[2]
safari_zip = sys.argv[3]

def add_dir(zf, base_dir, skip_names=None):
    skip_names = skip_names or set()
    for folder, _, files in os.walk(base_dir):
        for fname in sorted(files):
            if fname in skip_names:
                continue
            full = os.path.join(folder, fname)
            rel = os.path.relpath(full, base_dir)
            zf.write(full, rel)

with zipfile.ZipFile(chromium_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    add_dir(zf, os.path.join(root, 'extension'))

with zipfile.ZipFile(safari_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    # Shared assets from extension except Chromium manifest
    add_dir(zf, os.path.join(root, 'extension'), skip_names={'manifest.json'})
    # Safari-specific manifest, converter script, and README
    add_dir(zf, os.path.join(root, 'extension-safari'))

# Verify both ZIP archives with testzip()
for p in (chromium_zip, safari_zip):
    with zipfile.ZipFile(p, 'r') as zf:
        bad = zf.testzip()
        if bad is not None:
            raise RuntimeError(f"Corrupt ZIP member {bad} in {p}")
        print(f"Verified ZIP {os.path.basename(p)}: {len(zf.namelist())} files, {os.path.getsize(p)} bytes")
`;

execFileSync('python3', ['-c', pyZipScript, ROOT, chromiumZipPath, safariZipPath], {
  stdio: 'inherit',
});

// Mirror into releases/ for GitHub Releases-ready deliverables
fs.copyFileSync(chromiumZipPath, path.join(releasesDir, 'swift-liquid-glass-chromium-mv3.zip'));
fs.copyFileSync(safariZipPath, path.join(releasesDir, 'swift-liquid-glass-safari-adapter.zip'));

// 4. Measure real file sizes and emit src/engine/buildMetrics.ts
const sizeOf = (relPath) => fs.statSync(path.join(ROOT, relPath)).size;

const metrics = {
  wasmBytes: sizeOf('extension/wasm/liquid-glass-core.wasm'),
  contentJsBytes: sizeOf('extension/content/content.js'),
  contentCssBytes: sizeOf('extension/content/liquid-glass.css'),
  serviceWorkerBytes: sizeOf('extension/background/service-worker.js'),
  popupHtmlBytes: sizeOf('extension/popup/popup.html'),
  popupCssBytes: sizeOf('extension/popup/popup.css'),
  popupJsBytes: sizeOf('extension/popup/popup.js'),
  chromiumZipBytes: sizeOf('public/downloads/swift-liquid-glass-chromium-mv3.zip'),
  safariZipBytes: sizeOf('public/downloads/swift-liquid-glass-safari-adapter.zip'),
  extensionTotalUnpackedBytes:
    sizeOf('extension/manifest.json') +
    sizeOf('extension/wasm/liquid-glass-core.wasm') +
    sizeOf('extension/content/content.js') +
    sizeOf('extension/content/liquid-glass.css') +
    sizeOf('extension/background/service-worker.js') +
    sizeOf('extension/popup/popup.html') +
    sizeOf('extension/popup/popup.css') +
    sizeOf('extension/popup/popup.js'),
};

const metricsFile = `// Auto-generated by scripts/package-extensions.mjs — actual measured byte sizes
export const MEASURED_BUILD_METRICS = ${JSON.stringify(metrics, null, 2)} as const;
`;

fs.writeFileSync(path.join(ROOT, 'src/engine/buildMetrics.ts'), metricsFile);
console.log('Measured extension metrics written to src/engine/buildMetrics.ts');
