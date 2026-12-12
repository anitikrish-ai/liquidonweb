/**
 * Pure non-destructive CSS rule builder for Liquid Glass extension injection
 * and live preview sandboxes. Uses 100% pure HTML & CSS backdrop-filter
 * (ZERO SVG filters, Canvas, WebGL, or image textures).
 */
import {
  SURFACE_CATEGORY_BY_ID,
  type LiquidGlassConfig,
  type SurfaceCategoryName,
} from './types';
import {
  computeSurfaceTokens,
  resolveIsDark,
  type LiquidGlassWasmExports,
} from './wasmBridge';

export function generateLiquidGlassStylesheet(
  core: LiquidGlassWasmExports,
  config: LiquidGlassConfig,
  systemPrefersDark = false
): string {
  const isDark = resolveIsDark(config.theme, systemPrefersDark);
  const categories = Object.values(SURFACE_CATEGORY_BY_ID);
  const duration =
    config.animation === 'none' ? '0ms' : config.animation === 'reduced' ? '110ms' : '200ms';

  const rules: string[] = [
    '/* Swift Liquid Glass — Pure CSS Engine (zero SVG/Canvas/WebGL/image textures) */',
    `[data-lg-surface] {`,
    `  transition: backdrop-filter ${duration} cubic-bezier(0.16, 1, 0.3, 1),`,
    `    -webkit-backdrop-filter ${duration} cubic-bezier(0.16, 1, 0.3, 1),`,
    `    background-color ${duration} cubic-bezier(0.16, 1, 0.3, 1),`,
    `    box-shadow ${duration} cubic-bezier(0.16, 1, 0.3, 1),`,
    `    transform ${duration} cubic-bezier(0.16, 1, 0.3, 1);`,
    `  isolation: isolate;`,
    `}`,
    `@media (prefers-reduced-motion: reduce) {`,
    `  [data-lg-surface] { transition: none !important; }`,
    `}`,
  ];

  for (const cat of categories) {
    const t = computeSurfaceTokens(core, config, cat, systemPrefersDark);
    const [r, g, b] = t.tintRgb;
    const borderCol = isDark
      ? `rgba(255, 255, 255, ${t.borderAlpha})`
      : `rgba(255, 255, 255, ${Math.min(0.88, t.borderAlpha + 0.18).toFixed(3)})`;
    const outerCol = isDark
      ? `rgba(255, 255, 255, ${(t.borderAlpha * 0.45).toFixed(3)})`
      : `rgba(15, 23, 42, ${(t.borderAlpha * 0.16).toFixed(3)})`;
    const specTop = `rgba(255, 255, 255, ${t.specularAlpha})`;
    const specBot = isDark
      ? `rgba(255, 255, 255, ${(t.specularAlpha * 0.18).toFixed(3)})`
      : `rgba(255, 255, 255, ${(t.specularAlpha * 0.35).toFixed(3)})`;
    const fallbackAlpha = Math.min(0.95, t.alpha + 0.28).toFixed(3);

    rules.push(
      `[data-lg-surface="${cat}"] {`,
      `  background-color: rgba(${r}, ${g}, ${b}, ${t.alpha}) !important;`,
      `  background-image: linear-gradient(180deg, ${specTop} 0%, rgba(${r}, ${g}, ${b}, 0) 42%, ${specBot} 100%) !important;`,
      `  -webkit-backdrop-filter: blur(${t.blurPx}px) saturate(${t.saturationPct}%) !important;`,
      `  backdrop-filter: blur(${t.blurPx}px) saturate(${t.saturationPct}%) !important;`,
      `  border: 1px solid ${borderCol} !important;`,
      `  border-radius: ${t.radiusPx}px !important;`,
      `  box-shadow: inset 0 1px 0 ${specTop}, 0 0 0 0.5px ${outerCol}, 0 12px 32px -12px rgba(15, 23, 42, ${t.shadowAlpha}) !important;`,
      `}`,
      `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {`,
      `  [data-lg-surface="${cat}"] { background-color: rgba(${r}, ${g}, ${b}, ${fallbackAlpha}) !important; }`,
      `}`
    );
  }

  return rules.join('\n');
}

export function isHostExcluded(hostname: string, excludedHosts: string[]): boolean {
  const clean = hostname.trim().toLowerCase();
  if (!clean) return false;
  return excludedHosts.some((entry) => {
    const target = entry.trim().toLowerCase();
    return target === clean || clean.endsWith(`.${target}`);
  });
}

export function toggleHostExclusion(hostname: string, excludedHosts: string[]): string[] {
  const clean = hostname.trim().toLowerCase();
  if (!clean) return excludedHosts;
  if (isHostExcluded(clean, excludedHosts)) {
    return excludedHosts.filter((h) => h.trim().toLowerCase() !== clean);
  }
  return [...excludedHosts, clean];
}

export const ALL_SURFACE_CATEGORIES: SurfaceCategoryName[] = Object.values(SURFACE_CATEGORY_BY_ID);
