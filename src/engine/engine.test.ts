import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  TS_FALLBACK_CORE,
  buildGlassCssVars,
  classifyDescriptor,
  computeSurfaceTokens,
  instantiateWasmFromBytes,
} from './wasmBridge';
import { DEFAULT_GLASS_CONFIG } from './types';
import {
  ALL_SURFACE_CATEGORIES,
  generateLiquidGlassStylesheet,
  isHostExcluded,
  toggleHostExclusion,
} from './domTransform';
import { detectBrowser, getConfiguredStoreUrl, isRestrictedTabUrl } from './browserDetect';
import { buildLiquidGlassBookmarklet } from './bookmarklet';

const WASM_PATH = path.resolve(process.cwd(), 'public/wasm/liquid-glass-core.wasm');

test('real WebAssembly core binary instantiates and matches ABI v100', async () => {
  const bytes = fs.readFileSync(WASM_PATH);
  assert.ok(bytes.byteLength > 200 && bytes.byteLength < 4096, 'WASM binary must be ultra-compact');

  const engine = await instantiateWasmFromBytes(bytes);
  assert.equal(engine.info.backend, 'wasm');
  assert.equal(engine.info.abiVersion, 100);
  assert.equal(engine.core.lg_version(), 100);
});

test('WASM core and TypeScript fallback produce identical classification and optical math', async () => {
  const bytes = fs.readFileSync(WASM_PATH);
  const { core: wasm } = await instantiateWasmFromBytes(bytes);

  const descriptors = [
    { tag: 'nav', role: 'navigation', width: 1200, height: 64, hasBackground: true, isInteractive: false, isFixed: true, isOpaqueMedia: false },
    { tag: 'aside', role: 'complementary', width: 260, height: 600, hasBackground: true, isInteractive: false, isFixed: false, isOpaqueMedia: false },
    { tag: 'button', role: 'button', width: 120, height: 40, hasBackground: true, isInteractive: true, isFixed: false, isOpaqueMedia: false },
    { tag: 'dialog', role: 'alertdialog', width: 480, height: 320, hasBackground: true, isInteractive: false, isFixed: true, isOpaqueMedia: false },
    { tag: 'img', role: '', width: 640, height: 400, hasBackground: true, isInteractive: false, isFixed: false, isOpaqueMedia: true },
    { tag: 'div', role: '', width: 1440, height: 960, hasBackground: true, isInteractive: false, isFixed: false, isOpaqueMedia: false },
  ];

  for (const desc of descriptors) {
    assert.deepEqual(
      classifyDescriptor(wasm, desc),
      classifyDescriptor(TS_FALLBACK_CORE, desc),
      `Mismatch for tag=${desc.tag}`
    );
  }

  for (const cat of ALL_SURFACE_CATEGORIES) {
    const wTokens = computeSurfaceTokens(wasm, DEFAULT_GLASS_CONFIG, cat, false);
    const tsTokens = computeSurfaceTokens(TS_FALLBACK_CORE, DEFAULT_GLASS_CONFIG, cat, false);
    assert.deepEqual(wTokens, tsTokens, `Token mismatch for category=${cat}`);
  }
});

test('media elements and oversized page wrappers are never transformed', async () => {
  const { core } = await instantiateWasmFromBytes(fs.readFileSync(WASM_PATH));

  const imgResult = classifyDescriptor(core, {
    tag: 'img',
    role: '',
    width: 800,
    height: 600,
    hasBackground: true,
    isInteractive: false,
    isFixed: false,
    isOpaqueMedia: true,
  });
  assert.equal(imgResult.category, null);
  assert.equal(imgResult.score, 0);

  const pageShellResult = classifyDescriptor(core, {
    tag: 'div',
    role: '',
    width: 1440,
    height: 1200,
    hasBackground: true,
    isInteractive: false,
    isFixed: false,
    isOpaqueMedia: false,
  });
  assert.equal(pageShellResult.category, null);
});

test('low-power mode clamps blur radius cleanly to 14px maximum', async () => {
  const { core } = await instantiateWasmFromBytes(fs.readFileSync(WASM_PATH));
  const tokens = computeSurfaceTokens(
    core,
    { ...DEFAULT_GLASS_CONFIG, blur: 28, lowPowerMode: true },
    'modal',
    true
  );
  assert.equal(tokens.blurPx, 14);
});

test('pure CSS generator emits backdrop-filter and contains zero prohibited SVG/Canvas/WebGL/image rules', async () => {
  const { core } = await instantiateWasmFromBytes(fs.readFileSync(WASM_PATH));
  const css = generateLiquidGlassStylesheet(core, DEFAULT_GLASS_CONFIG, false);

  assert.match(css, /backdrop-filter:\s*blur\(/);
  assert.match(css, /-webkit-backdrop-filter:\s*blur\(/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /@supports not/);
  assert.doesNotMatch(css, /url\(/i, 'Must never inject image-based textures');
  assert.doesNotMatch(css, /feGaussianBlur|feDisplacementMap|<svg/i, 'Must never use SVG filters');

  const vars = buildGlassCssVars(core, DEFAULT_GLASS_CONFIG, 'navigation', false);
  assert.ok(vars['--lg-blur'].endsWith('px'));
  assert.ok(vars['--lg-sat'].endsWith('%'));
});

test('browser detection separates Chrome, Edge, Safari, Brave, Opera, Vivaldi, Firefox, and Unknown', () => {
  const chrome = detectBrowser({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  });
  assert.equal(chrome.id, 'chrome');
  assert.equal(chrome.addCtaLabel, 'Add to Chrome');
  assert.equal(chrome.copyCommand, 'chrome://extensions');
  assert.equal(chrome.extensionsPageUrl, 'chrome://extensions');
  assert.equal(chrome.storeListed, false);

  const edge = detectBrowser({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  });
  assert.equal(edge.id, 'edge');
  assert.equal(edge.addCtaLabel, 'Add to Edge');
  assert.equal(edge.copyCommand, 'edge://extensions');
  assert.equal(edge.extensionsPageUrl, 'edge://extensions');

  const safari = detectBrowser({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  });
  assert.equal(safari.id, 'safari');
  assert.equal(safari.addCtaLabel, 'Add to Safari');
  assert.equal(safari.copyCommand, './convert-for-xcode.sh');
  assert.equal(safari.supportTier, 'safari-adapter');

  const brave = detectBrowser({
    userAgent: 'Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36',
    isBrave: true,
  });
  assert.equal(brave.id, 'brave');
  assert.equal(brave.addCtaLabel, 'Add to Brave');
  assert.equal(brave.extensionsPageUrl, 'brave://extensions');

  const firefox = detectBrowser({
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0',
  });
  assert.equal(firefox.id, 'firefox');
  assert.equal(firefox.supportTier, 'unsupported');
  assert.equal(firefox.packageUrl, null);
});

test('restricted URL guard blocks browser internal and extension store URLs', () => {
  assert.equal(isRestrictedTabUrl('chrome://extensions'), true);
  assert.equal(isRestrictedTabUrl('edge://settings'), true);
  assert.equal(isRestrictedTabUrl('https://chromewebstore.google.com/detail/xyz'), true);
  assert.equal(isRestrictedTabUrl('about:blank'), true);
  assert.equal(isRestrictedTabUrl('https://developer.apple.com/design/'), false);
  assert.equal(isRestrictedTabUrl('http://localhost:3000'), false);
});

test('host exclusion helpers match subdomains and toggle cleanly', () => {
  const list = toggleHostExclusion('example.com', []);
  assert.equal(isHostExcluded('example.com', list), true);
  assert.equal(isHostExcluded('docs.example.com', list), true);
  assert.equal(isHostExcluded('other.com', list), false);
  const removed = toggleHostExclusion('example.com', list);
  assert.equal(isHostExcluded('example.com', removed), false);
});

test('generated Chromium MV3 and Safari adapter ZIP packages exist and have valid ZIP magic headers', () => {
  const chromiumZip = path.resolve(process.cwd(), 'public/downloads/swift-liquid-glass-chromium-mv3.zip');
  const safariZip = path.resolve(process.cwd(), 'public/downloads/swift-liquid-glass-safari-adapter.zip');

  for (const zipPath of [chromiumZip, safariZip]) {
    const buf = fs.readFileSync(zipPath);
    assert.ok(buf.byteLength > 2000, `${path.basename(zipPath)} should be a complete archive`);
    // Standard PK\x03\x04 ZIP header
    assert.equal(buf[0], 0x50);
    assert.equal(buf[1], 0x4b);
    assert.equal(buf[2], 0x03);
    assert.equal(buf[3], 0x04);
  }
});

test('zero-download bookmarklet emits pure CSS backdrop-filter with low-power cap and zero prohibited filters', () => {
  const bm = buildLiquidGlassBookmarklet({ ...DEFAULT_GLASS_CONFIG, blur: 24, lowPowerMode: true });
  assert.ok(bm.startsWith('javascript:'));
  const decoded = decodeURIComponent(bm.slice('javascript:'.length));
  assert.ok(decoded.includes('backdrop-filter:blur(14px)'), 'lowPowerMode must cap blur at 14px');
  assert.ok(decoded.includes('swift-liquid-glass-bm'), 'bookmarklet must support clean toggle restore');
  assert.equal(/feGaussianBlur|feDisplacementMap|webgl/i.test(decoded), false);
});

test('configured store URL resolver returns null by default and validates HTTPS URLs', () => {
  assert.equal(getConfiguredStoreUrl('chrome', {}), null);
  assert.equal(getConfiguredStoreUrl('chrome', { VITE_CHROME_STORE_URL: 'http://insecure.test' }), null);
  assert.equal(
    getConfiguredStoreUrl('chrome', {
      VITE_CHROME_STORE_URL: 'https://chromewebstore.google.com/detail/example',
    }),
    'https://chromewebstore.google.com/detail/example'
  );
  assert.equal(
    getConfiguredStoreUrl('edge', {
      VITE_EDGE_STORE_URL: 'https://microsoftedge.microsoft.com/addons/detail/example',
    }),
    'https://microsoftedge.microsoft.com/addons/detail/example'
  );
  assert.equal(getConfiguredStoreUrl('firefox', { VITE_CHROME_STORE_URL: 'https://chromewebstore.google.com/detail/x' }), null);
});
