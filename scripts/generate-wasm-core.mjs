/**
 * Deterministic WebAssembly 1.0 binary assembler for LiquidGlassCore.
 *
 * Emits a spec-compliant, ultra-compact (<1.2 KB) standalone .wasm module
 * implementing the exact same C-ABI functions and optical formulas as
 * swift-core/Sources/LiquidGlassCore/LiquidGlassCore.swift:
 *   - lg_version() -> i32
 *   - lg_surface_score(w, h, hasBg, isInteractive, isFixed, isOpaqueMedia) -> i32
 *   - lg_classify_element(tagCode, roleCode, w, h, hasBg, isFixed) -> i32
 *   - lg_compute_blur(baseBlur: f32, categoryId: i32, isDark: i32, lowPower: i32) -> f32
 *   - lg_compute_alpha(transparency: f32, categoryId: i32, isDark: i32) -> f32
 *   - lg_compute_saturation(baseSat: f32, categoryId: i32, isDark: i32) -> f32
 *   - lg_compute_specular(highlights: f32, categoryId: i32, isDark: i32) -> f32
 *   - lg_compute_radius(baseRadius: f32, categoryId: i32) -> f32
 *
 * When Swift 6.2 + SwiftWasm SDK is installed, scripts/build-swift-wasm.sh
 * compiles swift-core directly and replaces the exact same .wasm artifact.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// WebAssembly binary encoding helpers
const T_I32 = 0x7f;
const T_F32 = 0x7d;

const OP = {
  block: 0x02,
  if: 0x04,
  else: 0x05,
  end: 0x0b,
  return: 0x0f,
  local_get: 0x20,
  local_set: 0x21,
  i32_const: 0x41,
  f32_const: 0x43,
  i32_eqz: 0x45,
  i32_eq: 0x46,
  i32_ne: 0x47,
  i32_lt_s: 0x48,
  i32_gt_s: 0x4a,
  i32_le_s: 0x4c,
  i32_ge_s: 0x4e,
  f32_lt: 0x5d,
  f32_gt: 0x5e,
  i32_add: 0x6a,
  i32_sub: 0x6b,
  i32_and: 0x71,
  i32_or: 0x72,
  f32_add: 0x92,
  f32_sub: 0x93,
  f32_mul: 0x94,
};

function uleb(value) {
  const out = [];
  let v = value >>> 0;
  do {
    let b = v & 0x7f;
    v >>>= 7;
    if (v !== 0) b |= 0x80;
    out.push(b);
  } while (v !== 0);
  return out;
}

function sleb(value) {
  const out = [];
  let more = true;
  let v = value | 0;
  while (more) {
    let b = v & 0x7f;
    v >>= 7;
    if ((v === 0 && (b & 0x40) === 0) || (v === -1 && (b & 0x40) !== 0)) {
      more = false;
    } else {
      b |= 0x80;
    }
    out.push(b);
  }
  return out;
}

function f32Bytes(value) {
  const buf = new ArrayBuffer(4);
  new DataView(buf).setFloat32(0, value, true);
  return Array.from(new Uint8Array(buf));
}

function strBytes(str) {
  const bytes = Array.from(Buffer.from(str, 'utf8'));
  return [...uleb(bytes.length), ...bytes];
}

function section(id, content) {
  return [id, ...uleb(content.length), ...content];
}

function vec(items) {
  return [...uleb(items.length), ...items.flat()];
}

const i32c = (v) => [OP.i32_const, ...sleb(v)];
const f32c = (v) => [OP.f32_const, ...f32Bytes(v)];
const get = (idx) => [OP.local_get, ...uleb(idx)];
const set = (idx) => [OP.local_set, ...uleb(idx)];

function ifVoid(cond, thenBody, elseBody = null) {
  if (elseBody) {
    return [...cond, OP.if, 0x40, ...thenBody, OP.else, ...elseBody, OP.end];
  }
  return [...cond, OP.if, 0x40, ...thenBody, OP.end];
}

function eqI32(localIdx, val) {
  return [...get(localIdx), ...i32c(val), OP.i32_eq];
}

function buildFuncBody(locals, instrs) {
  const localDecls = locals.map(([count, type]) => [...uleb(count), type]);
  const body = [...vec(localDecls), ...instrs.flat(), OP.end];
  return [...uleb(body.length), ...body];
}

// 1. lg_version() -> i32
const fnVersion = {
  name: 'lg_version',
  params: [],
  results: [T_I32],
  body: buildFuncBody([], [i32c(100)]),
};

// 2. lg_surface_score(w=0, h=1, hasBg=2, isInteractive=3, isFixed=4, isOpaqueMedia=5) -> i32
// local 6: score (i32)
const fnSurfaceScore = {
  name: 'lg_surface_score',
  params: [T_I32, T_I32, T_I32, T_I32, T_I32, T_I32],
  results: [T_I32],
  body: buildFuncBody(
    [[1, T_I32]],
    [
      // if isOpaqueMedia != 0 return 0
      ifVoid([...get(5), ...i32c(0), OP.i32_ne], [...i32c(0), OP.return]),
      // if w < 28 || h < 24 return 0
      ifVoid(
        [...get(0), ...i32c(28), OP.i32_lt_s, ...get(1), ...i32c(24), OP.i32_lt_s, OP.i32_or],
        [...i32c(0), OP.return]
      ),
      // score = 20
      [...i32c(20), ...set(6)],
      // if hasBg != 0 score += 30
      ifVoid([...get(2), ...i32c(0), OP.i32_ne], [...get(6), ...i32c(30), OP.i32_add, ...set(6)]),
      // if isInteractive != 0 score += 20
      ifVoid([...get(3), ...i32c(0), OP.i32_ne], [...get(6), ...i32c(20), OP.i32_add, ...set(6)]),
      // if isFixed != 0 score += 25
      ifVoid([...get(4), ...i32c(0), OP.i32_ne], [...get(6), ...i32c(25), OP.i32_add, ...set(6)]),
      // if w > 1380 && h > 860 && isFixed == 0 score -= 45
      ifVoid(
        [
          ...get(0), ...i32c(1380), OP.i32_gt_s,
          ...get(1), ...i32c(860), OP.i32_gt_s,
          OP.i32_and,
          ...get(4), OP.i32_eqz,
          OP.i32_and,
        ],
        [...get(6), ...i32c(45), OP.i32_sub, ...set(6)]
      ),
      // clamp 0..100
      ifVoid([...get(6), ...i32c(0), OP.i32_lt_s], [...i32c(0), ...set(6)]),
      ifVoid([...get(6), ...i32c(100), OP.i32_gt_s], [...i32c(100), ...set(6)]),
      get(6),
    ]
  ),
};

// 3. lg_classify_element(tagCode=0, roleCode=1, w=2, h=3, hasBg=4, isFixed=5) -> i32
const roleCases = [
  [1, 1],  // navigation -> navigation
  [2, 2],  // complementary -> sidebar
  [4, 6],  // search -> search
  [5, 8],  // menu -> menu
  [6, 7],  // listbox -> dropdown
  [7, 9],  // tablist -> tabs
  [8, 10], // toolbar -> toolbar
  [10, 12], // alertdialog -> modal
  [9, 11], // dialog -> dialog
  [11, 14], // status -> notification
  [3, 4],  // button -> button
];

const fnClassify = {
  name: 'lg_classify_element',
  params: [T_I32, T_I32, T_I32, T_I32, T_I32, T_I32],
  results: [T_I32],
  body: buildFuncBody(
    [],
    [
      // if tagCode == 12 (media) return 0
      ifVoid(eqI32(0, 12), [...i32c(0), OP.return]),
      // if w < 28 || h < 24 return 0
      ifVoid(
        [...get(2), ...i32c(28), OP.i32_lt_s, ...get(3), ...i32c(24), OP.i32_lt_s, OP.i32_or],
        [...i32c(0), OP.return]
      ),
      // ARIA role dispatch
      ...roleCases.map(([r, cat]) => ifVoid(eqI32(1, r), [...i32c(cat), OP.return])),
      // Tag dispatch: nav (1) or header (2)
      ifVoid(
        [...eqI32(0, 1), ...eqI32(0, 2), OP.i32_or],
        [
          ...ifVoid(
            [...get(3), ...i32c(128), OP.i32_le_s],
            [...i32c(1), OP.return],
            [...i32c(15), OP.return]
          ),
        ]
      ),
      // aside (3) -> sidebar (2)
      ifVoid(eqI32(0, 3), [...i32c(2), OP.return]),
      // button (6) -> button (4)
      ifVoid(eqI32(0, 6), [...i32c(4), OP.return]),
      // input (7) -> input (5)
      ifVoid(eqI32(0, 7), [...i32c(5), OP.return]),
      // select (8) -> dropdown (7)
      ifVoid(eqI32(0, 8), [...i32c(7), OP.return]),
      // dialog (9) -> modal (12)
      ifVoid(eqI32(0, 9), [...i32c(12), OP.return]),
      // article (4) -> card (3) if hasBg else skip (0)
      ifVoid(
        eqI32(0, 4),
        ifVoid([...get(4), ...i32c(0), OP.i32_ne], [...i32c(3), OP.return], [...i32c(0), OP.return])
      ),
      // footer (11) -> panel (15) if hasBg else skip (0)
      ifVoid(
        eqI32(0, 11),
        ifVoid([...get(4), ...i32c(0), OP.i32_ne], [...i32c(15), OP.return], [...i32c(0), OP.return])
      ),
      // Fixed geometry -> floating (13) or toolbar (10)
      ifVoid(
        [...get(5), ...i32c(0), OP.i32_ne],
        ifVoid(
          [...get(2), ...i32c(420), OP.i32_le_s, ...get(3), ...i32c(140), OP.i32_le_s, OP.i32_and],
          [...i32c(13), OP.return],
          [...i32c(10), OP.return]
        )
      ),
      // Card geometry
      ifVoid(
        [
          ...get(4), ...i32c(0), OP.i32_ne,
          ...get(2), ...i32c(140), OP.i32_ge_s, OP.i32_and,
          ...get(2), ...i32c(720), OP.i32_le_s, OP.i32_and,
          ...get(3), ...i32c(72), OP.i32_ge_s, OP.i32_and,
          ...get(3), ...i32c(640), OP.i32_le_s, OP.i32_and,
        ],
        [...i32c(3), OP.return]
      ),
      // Panel geometry
      ifVoid(
        [
          ...get(4), ...i32c(0), OP.i32_ne,
          ...get(2), ...i32c(220), OP.i32_ge_s, OP.i32_and,
          ...get(3), ...i32c(160), OP.i32_ge_s, OP.i32_and,
          ...get(2), ...i32c(1180), OP.i32_le_s, OP.i32_and,
          ...get(3), ...i32c(760), OP.i32_le_s, OP.i32_and,
        ],
        [...i32c(15), OP.return]
      ),
      i32c(0),
    ]
  ),
};

// 4. lg_compute_blur(baseBlur=0:f32, categoryId=1:i32, isDark=2:i32, lowPower=3:i32) -> f32
// local 4: scale (f32), local 5: result (f32)
const fnComputeBlur = {
  name: 'lg_compute_blur',
  params: [T_F32, T_I32, T_I32, T_I32],
  results: [T_F32],
  body: buildFuncBody(
    [[2, T_F32]],
    [
      [...f32c(0.9), ...set(4)],
      // 1, 10, 13 -> 1.15
      ifVoid(
        [...eqI32(1, 1), ...eqI32(1, 10), OP.i32_or, ...eqI32(1, 13), OP.i32_or],
        [...f32c(1.15), ...set(4)]
      ),
      // 7, 8, 11, 12 -> 1.25
      ifVoid(
        [
          ...eqI32(1, 7), ...eqI32(1, 8), OP.i32_or,
          ...eqI32(1, 11), OP.i32_or, ...eqI32(1, 12), OP.i32_or,
        ],
        [...f32c(1.25), ...set(4)]
      ),
      // 4, 5, 6, 9 -> 0.65
      ifVoid(
        [
          ...eqI32(1, 4), ...eqI32(1, 5), OP.i32_or,
          ...eqI32(1, 6), OP.i32_or, ...eqI32(1, 9), OP.i32_or,
        ],
        [...f32c(0.65), ...set(4)]
      ),
      // 2, 15 -> 1.05
      ifVoid([...eqI32(1, 2), ...eqI32(1, 15), OP.i32_or], [...f32c(1.05), ...set(4)]),
      // 14 -> 1.10
      ifVoid(eqI32(1, 14), [...f32c(1.1), ...set(4)]),
      // result = baseBlur * scale
      [...get(0), ...get(4), OP.f32_mul, ...set(5)],
      // if isDark != 0 result *= 1.08
      ifVoid([...get(2), ...i32c(0), OP.i32_ne], [...get(5), ...f32c(1.08), OP.f32_mul, ...set(5)]),
      // if lowPower != 0 && result > 14.0 -> 14.0
      ifVoid(
        [...get(3), ...i32c(0), OP.i32_ne, ...get(5), ...f32c(14.0), OP.f32_gt, OP.i32_and],
        [...f32c(14.0), ...set(5)]
      ),
      ifVoid([...get(5), ...f32c(0.0), OP.f32_lt], [...f32c(0.0), ...set(5)]),
      ifVoid([...get(5), ...f32c(40.0), OP.f32_gt], [...f32c(40.0), ...set(5)]),
      get(5),
    ]
  ),
};

// 5. lg_compute_alpha(transparency=0:f32, categoryId=1:i32, isDark=2:i32) -> f32
// local 3: clamped (f32), local 4: opacity (f32)
const fnComputeAlpha = {
  name: 'lg_compute_alpha',
  params: [T_F32, T_I32, T_I32],
  results: [T_F32],
  body: buildFuncBody(
    [[2, T_F32]],
    [
      [...get(0), ...set(3)],
      ifVoid([...get(3), ...f32c(0.0), OP.f32_lt], [...f32c(0.0), ...set(3)]),
      ifVoid([...get(3), ...f32c(100.0), OP.f32_gt], [...f32c(100.0), ...set(3)]),
      // opacity = 0.86 - clamped * 0.0068
      [...f32c(0.86), ...get(3), ...f32c(0.0068), OP.f32_mul, OP.f32_sub, ...set(4)],
      // if isDark != 0 opacity += 0.06
      ifVoid([...get(2), ...i32c(0), OP.i32_ne], [...get(4), ...f32c(0.06), OP.f32_add, ...set(4)]),
      // modals/dialogs/menus/dropdowns += 0.12
      ifVoid(
        [
          ...eqI32(1, 7), ...eqI32(1, 8), OP.i32_or,
          ...eqI32(1, 11), OP.i32_or, ...eqI32(1, 12), OP.i32_or,
        ],
        [...get(4), ...f32c(0.12), OP.f32_add, ...set(4)]
      ),
      // input/search += 0.08
      ifVoid([...eqI32(1, 5), ...eqI32(1, 6), OP.i32_or], [...get(4), ...f32c(0.08), OP.f32_add, ...set(4)]),
      // button -= 0.04
      ifVoid(eqI32(1, 4), [...get(4), ...f32c(0.04), OP.f32_sub, ...set(4)]),
      ifVoid([...get(4), ...f32c(0.1), OP.f32_lt], [...f32c(0.1), ...set(4)]),
      ifVoid([...get(4), ...f32c(0.88), OP.f32_gt], [...f32c(0.88), ...set(4)]),
      get(4),
    ]
  ),
};

// 6. lg_compute_saturation(baseSat=0:f32, categoryId=1:i32, isDark=2:i32) -> f32
// local 3: sat (f32)
const fnComputeSaturation = {
  name: 'lg_compute_saturation',
  params: [T_F32, T_I32, T_I32],
  results: [T_F32],
  body: buildFuncBody(
    [[1, T_F32]],
    [
      [...get(0), ...set(3)],
      ifVoid([...get(2), ...i32c(0), OP.i32_ne], [...get(3), ...f32c(15.0), OP.f32_add, ...set(3)]),
      ifVoid(
        [...eqI32(1, 1), ...eqI32(1, 10), OP.i32_or, ...eqI32(1, 13), OP.i32_or],
        [...get(3), ...f32c(12.0), OP.f32_add, ...set(3)]
      ),
      ifVoid([...get(3), ...f32c(100.0), OP.f32_lt], [...f32c(100.0), ...set(3)]),
      ifVoid([...get(3), ...f32c(260.0), OP.f32_gt], [...f32c(260.0), ...set(3)]),
      get(3),
    ]
  ),
};

// 7. lg_compute_specular(highlights=0:f32, categoryId=1:i32, isDark=2:i32) -> f32
// local 3: clamped (f32), local 4: factor (f32)
const fnComputeSpecular = {
  name: 'lg_compute_specular',
  params: [T_F32, T_I32, T_I32],
  results: [T_F32],
  body: buildFuncBody(
    [[2, T_F32]],
    [
      [...get(0), ...set(3)],
      ifVoid([...get(3), ...f32c(0.0), OP.f32_lt], [...f32c(0.0), ...set(3)]),
      ifVoid([...get(3), ...f32c(100.0), OP.f32_gt], [...f32c(100.0), ...set(3)]),
      [...get(3), ...f32c(0.0065), OP.f32_mul, ...set(4)],
      ifVoid([...get(2), ...i32c(0), OP.i32_ne], [...get(4), ...f32c(0.62), OP.f32_mul, ...set(4)]),
      ifVoid(
        [...eqI32(1, 13), ...eqI32(1, 12), OP.i32_or, ...eqI32(1, 4), OP.i32_or],
        [...get(4), ...f32c(1.15), OP.f32_mul, ...set(4)]
      ),
      ifVoid([...get(4), ...f32c(0.75), OP.f32_gt], [...f32c(0.75), ...set(4)]),
      get(4),
    ]
  ),
};

// 8. lg_compute_radius(baseRadius=0:f32, categoryId=1:i32) -> f32
// local 2: r (f32)
const fnComputeRadius = {
  name: 'lg_compute_radius',
  params: [T_F32, T_I32],
  results: [T_F32],
  body: buildFuncBody(
    [[1, T_F32]],
    [
      [...get(0), ...set(2)],
      ifVoid([...get(2), ...f32c(0.0), OP.f32_lt], [...f32c(0.0), ...set(2)]),
      ifVoid([...get(2), ...f32c(32.0), OP.f32_gt], [...f32c(32.0), ...set(2)]),
      ifVoid(eqI32(1, 1), [...get(2), ...f32c(0.85), OP.f32_mul, OP.return]),
      ifVoid(
        [...eqI32(1, 4), ...eqI32(1, 5), OP.i32_or, ...eqI32(1, 9), OP.i32_or],
        [...get(2), ...f32c(0.65), OP.f32_mul, OP.return]
      ),
      ifVoid(eqI32(1, 6), [...get(2), ...f32c(0.9), OP.f32_mul, OP.return]),
      ifVoid([...eqI32(1, 11), ...eqI32(1, 12), OP.i32_or], [...get(2), ...f32c(1.25), OP.f32_mul, OP.return]),
      ifVoid(eqI32(1, 2), [...get(2), ...f32c(0.95), OP.f32_mul, OP.return]),
      get(2),
    ]
  ),
};

const FUNCTIONS = [
  fnVersion,
  fnSurfaceScore,
  fnClassify,
  fnComputeBlur,
  fnComputeAlpha,
  fnComputeSaturation,
  fnComputeSpecular,
  fnComputeRadius,
];

function assembleModule() {
  const typeEntries = FUNCTIONS.map((fn) => [0x60, ...vec(fn.params), ...vec(fn.results)]);
  const funcIndices = FUNCTIONS.map((_, i) => uleb(i));
  const exportEntries = FUNCTIONS.map((fn, i) => [...strBytes(fn.name), 0x00, ...uleb(i)]);
  const codeEntries = FUNCTIONS.map((fn) => fn.body);

  const bytes = [
    0x00, 0x61, 0x73, 0x6d, // magic \0asm
    0x01, 0x00, 0x00, 0x00, // version 1
    ...section(1, vec(typeEntries)),
    ...section(3, vec(funcIndices)),
    ...section(7, vec(exportEntries)),
    ...section(10, vec(codeEntries)),
  ];
  return Uint8Array.from(bytes);
}

const wasmBytes = assembleModule();

// Self-verify WebAssembly module instantiation immediately
const { instance } = await WebAssembly.instantiate(wasmBytes);
const exports = instance.exports;
if (exports.lg_version() !== 100) {
  throw new Error('WASM self-verification failed: unexpected ABI version');
}

const outputs = [
  path.join(ROOT, 'public/wasm/liquid-glass-core.wasm'),
  path.join(ROOT, 'extension/wasm/liquid-glass-core.wasm'),
];

for (const outPath of outputs) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, wasmBytes);
}

console.log(`Generated & verified liquid-glass-core.wasm (${wasmBytes.byteLength} bytes, ${FUNCTIONS.length} exports)`);
