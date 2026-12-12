import {
  DEFAULT_GLASS_CONFIG,
  SURFACE_CATEGORY_BY_ID,
  SURFACE_ID_BY_CATEGORY,
  TINT_PALETTES,
  type ComputedSurfaceTokens,
  type DomElementDescriptor,
  type LiquidGlassConfig,
  type SurfaceCategoryName,
  type WasmRuntimeInfo,
} from './types';

export interface LiquidGlassWasmExports {
  lg_version: () => number;
  lg_surface_score: (
    width: number,
    height: number,
    hasBg: number,
    isInteractive: number,
    isFixed: number,
    isOpaqueMedia: number
  ) => number;
  lg_classify_element: (
    tagCode: number,
    roleCode: number,
    width: number,
    height: number,
    hasBg: number,
    isFixed: number
  ) => number;
  lg_compute_blur: (
    baseBlur: number,
    categoryId: number,
    isDark: number,
    lowPower: number
  ) => number;
  lg_compute_alpha: (
    transparency: number,
    categoryId: number,
    isDark: number
  ) => number;
  lg_compute_saturation: (
    baseSat: number,
    categoryId: number,
    isDark: number
  ) => number;
  lg_compute_specular: (
    highlights: number,
    categoryId: number,
    isDark: number
  ) => number;
  lg_compute_radius: (baseRadius: number, categoryId: number) => number;
}

const TAG_CODES: Record<string, number> = {
  nav: 1,
  header: 2,
  aside: 3,
  article: 4,
  section: 5,
  button: 6,
  input: 7,
  textarea: 7,
  select: 8,
  dialog: 9,
  form: 10,
  footer: 11,
  img: 12,
  video: 12,
  canvas: 12,
  svg: 12,
  iframe: 12,
  picture: 12,
};

const ROLE_CODES: Record<string, number> = {
  navigation: 1,
  complementary: 2,
  button: 3,
  search: 4,
  menu: 5,
  menubar: 5,
  listbox: 6,
  combobox: 6,
  tablist: 7,
  toolbar: 8,
  dialog: 9,
  alertdialog: 10,
  status: 11,
  alert: 11,
  region: 12,
};

export function encodeTag(tag: string): number {
  return TAG_CODES[tag.toLowerCase()] ?? 0;
}

export function encodeRole(role: string): number {
  return ROLE_CODES[role.toLowerCase()] ?? 0;
}

/**
 * Pure TypeScript fallback matching the exact Swift LiquidGlassCore.swift
 * & WebAssembly binary semantics (used only if CSP blocks WASM instantiation).
 */
export const TS_FALLBACK_CORE: LiquidGlassWasmExports = {
  lg_version: () => 100,
  lg_surface_score(width, height, hasBg, isInteractive, isFixed, isOpaqueMedia) {
    if (isOpaqueMedia !== 0) return 0;
    if (width < 28 || height < 24) return 0;
    let score = 20;
    if (hasBg !== 0) score += 30;
    if (isInteractive !== 0) score += 20;
    if (isFixed !== 0) score += 25;
    if (width > 1380 && height > 860 && isFixed === 0) score -= 45;
    return Math.max(0, Math.min(100, score));
  },
  lg_classify_element(tagCode, roleCode, width, height, hasBg, isFixed) {
    if (tagCode === 12 || width < 28 || height < 24) return 0;
    const roleMap: Record<number, number> = {
      1: 1,
      2: 2,
      3: 4,
      4: 6,
      5: 8,
      6: 7,
      7: 9,
      8: 10,
      9: 11,
      10: 12,
      11: 14,
    };
    if (roleMap[roleCode]) return roleMap[roleCode];
    if (tagCode === 1 || tagCode === 2) return height <= 128 ? 1 : 15;
    if (tagCode === 3) return 2;
    if (tagCode === 6) return 4;
    if (tagCode === 7) return 5;
    if (tagCode === 8) return 7;
    if (tagCode === 9) return 12;
    if (tagCode === 4) return hasBg !== 0 ? 3 : 0;
    if (tagCode === 11) return hasBg !== 0 ? 15 : 0;
    if (isFixed !== 0) return width <= 420 && height <= 140 ? 13 : 10;
    if (hasBg !== 0 && width >= 140 && width <= 720 && height >= 72 && height <= 640) return 3;
    if (hasBg !== 0 && width >= 220 && height >= 160 && width <= 1180 && height <= 760) return 15;
    return 0;
  },
  lg_compute_blur(baseBlur, categoryId, isDark, lowPower) {
    let scale = 0.9;
    if (categoryId === 1 || categoryId === 10 || categoryId === 13) scale = 1.15;
    else if (categoryId === 7 || categoryId === 8 || categoryId === 11 || categoryId === 12) scale = 1.25;
    else if (categoryId === 4 || categoryId === 5 || categoryId === 6 || categoryId === 9) scale = 0.65;
    else if (categoryId === 2 || categoryId === 15) scale = 1.05;
    else if (categoryId === 14) scale = 1.1;
    let res = baseBlur * scale;
    if (isDark !== 0) res *= 1.08;
    if (lowPower !== 0 && res > 14) res = 14;
    return Math.max(0, Math.min(40, res));
  },
  lg_compute_alpha(transparency, categoryId, isDark) {
    const clamped = Math.max(0, Math.min(100, transparency));
    let opacity = 0.86 - clamped * 0.0068;
    if (isDark !== 0) opacity += 0.06;
    if (categoryId === 7 || categoryId === 8 || categoryId === 11 || categoryId === 12) opacity += 0.12;
    if (categoryId === 5 || categoryId === 6) opacity += 0.08;
    if (categoryId === 4) opacity -= 0.04;
    return Math.max(0.1, Math.min(0.88, opacity));
  },
  lg_compute_saturation(baseSat, categoryId, isDark) {
    let sat = baseSat;
    if (isDark !== 0) sat += 15;
    if (categoryId === 1 || categoryId === 10 || categoryId === 13) sat += 12;
    return Math.max(100, Math.min(260, sat));
  },
  lg_compute_specular(highlights, categoryId, isDark) {
    const clamped = Math.max(0, Math.min(100, highlights));
    let factor = clamped * 0.0065;
    if (isDark !== 0) factor *= 0.62;
    if (categoryId === 13 || categoryId === 12 || categoryId === 4) factor *= 1.15;
    return Math.min(0.75, factor);
  },
  lg_compute_radius(baseRadius, categoryId) {
    const r = Math.max(0, Math.min(32, baseRadius));
    if (categoryId === 1) return r * 0.85;
    if (categoryId === 4 || categoryId === 5 || categoryId === 9) return r * 0.65;
    if (categoryId === 6) return r * 0.9;
    if (categoryId === 11 || categoryId === 12) return r * 1.25;
    if (categoryId === 2) return r * 0.95;
    return r;
  },
};

export interface LiquidGlassEngineInstance {
  core: LiquidGlassWasmExports;
  info: WasmRuntimeInfo;
}

let cachedEnginePromise: Promise<LiquidGlassEngineInstance> | null = null;

export async function loadLiquidGlassEngine(
  wasmUrl = '/wasm/liquid-glass-core.wasm'
): Promise<LiquidGlassEngineInstance> {
  if (cachedEnginePromise) return cachedEnginePromise;

  cachedEnginePromise = (async () => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const response = await fetch(wasmUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const bytes = await response.arrayBuffer();
      const { instance } = await WebAssembly.instantiate(bytes);
      const exports = instance.exports as unknown as LiquidGlassWasmExports;
      const abiVersion = exports.lg_version();
      const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      return {
        core: exports,
        info: {
          backend: 'wasm',
          abiVersion,
          wasmBytes: bytes.byteLength,
          initMs: Math.max(0.1, Number((t1 - t0).toFixed(2))),
        },
      };
    } catch {
      const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      return {
        core: TS_FALLBACK_CORE,
        info: {
          backend: 'ts-fallback',
          abiVersion: TS_FALLBACK_CORE.lg_version(),
          wasmBytes: 0,
          initMs: Math.max(0.1, Number((t1 - t0).toFixed(2))),
        },
      };
    }
  })();

  return cachedEnginePromise;
}

export async function instantiateWasmFromBytes(
  bytes: Uint8Array | ArrayBuffer
): Promise<LiquidGlassEngineInstance> {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const arrayBuffer =
    bytes instanceof Uint8Array
      ? bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
      : bytes;
  const { instance } = await WebAssembly.instantiate(arrayBuffer as ArrayBuffer);
  const exports = instance.exports as unknown as LiquidGlassWasmExports;
  const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    core: exports,
    info: {
      backend: 'wasm',
      abiVersion: exports.lg_version(),
      wasmBytes: arrayBuffer.byteLength,
      initMs: Math.max(0.1, Number((t1 - t0).toFixed(2))),
    },
  };
}

export function classifyDescriptor(
  core: LiquidGlassWasmExports,
  desc: DomElementDescriptor
): { category: SurfaceCategoryName | null; score: number } {
  const score = core.lg_surface_score(
    Math.round(desc.width),
    Math.round(desc.height),
    desc.hasBackground ? 1 : 0,
    desc.isInteractive ? 1 : 0,
    desc.isFixed ? 1 : 0,
    desc.isOpaqueMedia ? 1 : 0
  );
  if (score < 40) {
    return { category: null, score };
  }
  const catId = core.lg_classify_element(
    encodeTag(desc.tag),
    encodeRole(desc.role),
    Math.round(desc.width),
    Math.round(desc.height),
    desc.hasBackground ? 1 : 0,
    desc.isFixed ? 1 : 0
  );
  return {
    category: SURFACE_CATEGORY_BY_ID[catId] ?? null,
    score,
  };
}

export function resolveIsDark(
  theme: LiquidGlassConfig['theme'],
  systemPrefersDark = false
): boolean {
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  return systemPrefersDark;
}

export function computeSurfaceTokens(
  core: LiquidGlassWasmExports,
  config: LiquidGlassConfig,
  category: SurfaceCategoryName,
  systemPrefersDark = false
): ComputedSurfaceTokens {
  const catId = SURFACE_ID_BY_CATEGORY[category];
  const isDark = resolveIsDark(config.theme, systemPrefersDark) ? 1 : 0;
  const lowPower = config.lowPowerMode ? 1 : 0;

  const blurPx = Number(core.lg_compute_blur(config.blur, catId, isDark, lowPower).toFixed(1));
  const alpha = Number(core.lg_compute_alpha(config.transparency, catId, isDark).toFixed(3));
  const saturationPct = Math.round(core.lg_compute_saturation(config.saturation, catId, isDark));
  const specularAlpha = Number(core.lg_compute_specular(config.highlights, catId, isDark).toFixed(3));
  const radiusPx = Math.round(core.lg_compute_radius(config.cornerRadius, catId));

  const borderAlpha = Number(
    Math.min(0.65, (config.borders / 100) * (isDark ? 0.28 : 0.62)).toFixed(3)
  );
  const shadowAlpha = Number(
    Math.min(0.45, (config.shadows / 100) * (isDark ? 0.42 : 0.16)).toFixed(3)
  );

  const palette = TINT_PALETTES[config.tint] ?? TINT_PALETTES.neutral;
  const tintRgb = isDark ? palette.dark : palette.light;

  return {
    category,
    blurPx,
    alpha,
    saturationPct,
    specularAlpha,
    borderAlpha,
    shadowAlpha,
    radiusPx,
    tintRgb,
    accent: palette.accent,
  };
}

export function buildGlassCssVars(
  core: LiquidGlassWasmExports,
  config: LiquidGlassConfig = DEFAULT_GLASS_CONFIG,
  category: SurfaceCategoryName = 'card',
  systemPrefersDark = false
): Record<string, string> {
  const t = computeSurfaceTokens(core, config, category, systemPrefersDark);
  const isDark = resolveIsDark(config.theme, systemPrefersDark);
  const [r, g, b] = t.tintRgb;
  const duration =
    config.animation === 'none' ? '0ms' : config.animation === 'reduced' ? '110ms' : '190ms';

  return {
    '--lg-blur': `${t.blurPx}px`,
    '--lg-sat': `${t.saturationPct}%`,
    '--lg-bg': `rgba(${r}, ${g}, ${b}, ${t.alpha})`,
    '--lg-bg-elevated': `rgba(${r}, ${g}, ${b}, ${Math.min(0.92, t.alpha + 0.12).toFixed(3)})`,
    '--lg-border': isDark
      ? `rgba(255, 255, 255, ${t.borderAlpha})`
      : `rgba(255, 255, 255, ${Math.min(0.85, t.borderAlpha + 0.18).toFixed(3)})`,
    '--lg-outer-border': isDark
      ? `rgba(255, 255, 255, ${(t.borderAlpha * 0.55).toFixed(3)})`
      : `rgba(15, 23, 42, ${(t.borderAlpha * 0.22).toFixed(3)})`,
    '--lg-specular': `rgba(255, 255, 255, ${t.specularAlpha})`,
    '--lg-shadow': `0 10px 30px -12px rgba(15, 23, 42, ${t.shadowAlpha}), 0 1px 2px rgba(15, 23, 42, ${(t.shadowAlpha * 0.5).toFixed(3)})`,
    '--lg-radius': `${t.radiusPx}px`,
    '--lg-accent': t.accent,
    '--lg-duration': duration,
  };
}
