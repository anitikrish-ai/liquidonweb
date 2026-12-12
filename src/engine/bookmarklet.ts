import type { LiquidGlassConfig } from './types';

/**
 * Generates a self-contained, zero-download pure-CSS Liquid Glass bookmarklet
 * (`javascript:...`) that toggles Apple-inspired translucent backdrop-filter
 * surfaces on any http/https website and restores the original page cleanly
 * when clicked a second time.
 *
 * Strictly pure CSS backdrop-filter: zero SVG filters, zero Canvas, zero WebGL,
 * zero image-based textures, and zero external network calls.
 */
export function buildLiquidGlassBookmarklet(config: LiquidGlassConfig): string {
  const blurPx = config.lowPowerMode ? Math.min(config.blur, 14) : config.blur;
  const satPct = Math.max(100, Math.min(260, Math.round(config.saturation)));
  const alphaLight = Math.max(0.28, Math.min(0.84, +(1 - (config.transparency / 100) * 0.62).toFixed(2)));
  const alphaDark = Math.max(0.24, Math.min(0.78, +(1 - (config.transparency / 100) * 0.68).toFixed(2)));
  const radiusPx = Math.max(8, Math.min(28, Math.round(config.cornerRadius)));

  const css = [
    `header,nav,aside,dialog,[role="navigation"],[role="dialog"],[role="menu"],[role="toolbar"],article,section>div[class*="card"],div[class*="modal"],div[class*="panel"],div[class*="popover"]{`,
    `-webkit-backdrop-filter:blur(${blurPx}px) saturate(${satPct}%)!important;`,
    `backdrop-filter:blur(${blurPx}px) saturate(${satPct}%)!important;`,
    `background-color:rgba(255,255,255,${alphaLight})!important;`,
    `background-image:linear-gradient(180deg,rgba(255,255,255,0.46) 0%,rgba(255,255,255,0.06) 52%,rgba(255,255,255,0.12) 100%)!important;`,
    `border:1px solid rgba(255,255,255,0.52)!important;`,
    `box-shadow:inset 0 1px 0 rgba(255,255,255,0.72),0 10px 28px rgba(15,23,42,0.1)!important;`,
    `border-radius:${radiusPx}px!important;`,
    `transition:backdrop-filter 180ms ease,background-color 180ms ease!important;`,
    `}`,
    `@media(prefers-color-scheme:dark){header,nav,aside,dialog,[role="navigation"],[role="dialog"],[role="menu"],[role="toolbar"],article,section>div[class*="card"],div[class*="modal"],div[class*="panel"],div[class*="popover"]{`,
    `background-color:rgba(20,24,34,${alphaDark})!important;`,
    `background-image:linear-gradient(180deg,rgba(255,255,255,0.16) 0%,rgba(255,255,255,0.02) 55%,rgba(255,255,255,0.06) 100%)!important;`,
    `border-color:rgba(255,255,255,0.18)!important;`,
    `box-shadow:inset 0 1px 0 rgba(255,255,255,0.24),0 14px 32px rgba(2,6,23,0.42)!important;`,
    `}}`,
    `img,video,canvas,svg,iframe{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;}`,
  ].join('');

  const script = `(()=>{const id='swift-liquid-glass-bm';const ex=document.getElementById(id);if(ex){ex.remove();return;}const s=document.createElement('style');s.id=id;s.textContent=${JSON.stringify(css)};document.head.appendChild(s);})();`;
  return `javascript:${encodeURIComponent(script)}`;
}
