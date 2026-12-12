export type GlassTint = 'neutral' | 'ice' | 'cobalt' | 'emerald' | 'amber' | 'rose';
export type GlassThemeMode = 'auto' | 'light' | 'dark';
export type GlassAnimationMode = 'smooth' | 'reduced' | 'none';
export type DetectionMode = 'auto' | 'manual';

export type SurfaceCategoryName =
  | 'navigation'
  | 'sidebar'
  | 'card'
  | 'button'
  | 'input'
  | 'search'
  | 'dropdown'
  | 'menu'
  | 'tabs'
  | 'toolbar'
  | 'dialog'
  | 'modal'
  | 'floating'
  | 'notification'
  | 'panel';

export const SURFACE_CATEGORY_BY_ID: Record<number, SurfaceCategoryName> = {
  1: 'navigation',
  2: 'sidebar',
  3: 'card',
  4: 'button',
  5: 'input',
  6: 'search',
  7: 'dropdown',
  8: 'menu',
  9: 'tabs',
  10: 'toolbar',
  11: 'dialog',
  12: 'modal',
  13: 'floating',
  14: 'notification',
  15: 'panel',
};

export const SURFACE_ID_BY_CATEGORY: Record<SurfaceCategoryName, number> = {
  navigation: 1,
  sidebar: 2,
  card: 3,
  button: 4,
  input: 5,
  search: 6,
  dropdown: 7,
  menu: 8,
  tabs: 9,
  toolbar: 10,
  dialog: 11,
  modal: 12,
  floating: 13,
  notification: 14,
  panel: 15,
};

export interface LiquidGlassConfig {
  enabled: boolean;
  blur: number; // 0 - 32 px
  transparency: number; // 0 - 100 %
  tint: GlassTint;
  saturation: number; // 100 - 240 %
  highlights: number; // 0 - 100 %
  borders: number; // 0 - 100 %
  shadows: number; // 0 - 100 %
  cornerRadius: number; // 0 - 28 px
  animation: GlassAnimationMode;
  theme: GlassThemeMode;
  detectionMode: DetectionMode;
  lowPowerMode: boolean;
  excludedHosts: string[];
}

export const DEFAULT_GLASS_CONFIG: LiquidGlassConfig = {
  enabled: true,
  blur: 18,
  transparency: 62,
  tint: 'neutral',
  saturation: 175,
  highlights: 68,
  borders: 55,
  shadows: 48,
  cornerRadius: 16,
  animation: 'smooth',
  theme: 'light',
  detectionMode: 'auto',
  lowPowerMode: false,
  excludedHosts: [],
};

export interface TintRgb {
  light: [number, number, number];
  dark: [number, number, number];
  accent: string;
  label: string;
}

export const TINT_PALETTES: Record<GlassTint, TintRgb> = {
  neutral: {
    light: [255, 255, 255],
    dark: [26, 29, 36],
    accent: '#0071e3',
    label: 'Neutral',
  },
  ice: {
    light: [242, 248, 255],
    dark: [20, 32, 46],
    accent: '#0284c7',
    label: 'Frost',
  },
  cobalt: {
    light: [236, 242, 255],
    dark: [22, 30, 52],
    accent: '#2563eb',
    label: 'Cobalt',
  },
  emerald: {
    light: [238, 250, 244],
    dark: [18, 36, 30],
    accent: '#059669',
    label: 'Sage',
  },
  amber: {
    light: [255, 248, 238],
    dark: [38, 30, 20],
    accent: '#d97706',
    label: 'Warm',
  },
  rose: {
    light: [255, 242, 246],
    dark: [42, 24, 32],
    accent: '#e11d48',
    label: 'Blush',
  },
};

export interface DomElementDescriptor {
  tag: string;
  role: string;
  width: number;
  height: number;
  hasBackground: boolean;
  isInteractive: boolean;
  isFixed: boolean;
  isOpaqueMedia: boolean;
}

export interface ComputedSurfaceTokens {
  category: SurfaceCategoryName;
  blurPx: number;
  alpha: number;
  saturationPct: number;
  specularAlpha: number;
  borderAlpha: number;
  shadowAlpha: number;
  radiusPx: number;
  tintRgb: [number, number, number];
  accent: string;
}

export interface WasmRuntimeInfo {
  backend: 'wasm' | 'ts-fallback';
  abiVersion: number;
  wasmBytes: number;
  initMs: number;
}
