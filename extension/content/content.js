/**
 * Swift Liquid Glass — Lightweight Content Script & WASM DOM Bridge
 * - Transforms existing website DOM nodes non-destructively (never replaces nodes).
 * - Runs compact WebAssembly core (1.6 KB) with automatic JS fallback if page CSP restricts WASM.
 * - Uses rAF-batched MutationObserver for SPA & dynamic content with zero layout thrashing.
 * - Supports Automatic Detection, Manual Component Selection, and clean full Restoration.
 */

(() => {
  if (window.__SWIFT_LIQUID_GLASS_LOADED__) {
    return;
  }
  window.__SWIFT_LIQUID_GLASS_LOADED__ = true;

  const STYLE_ID = 'swift-liquid-glass-dynamic-css';
  const PICKER_HUD_ID = 'swift-liquid-glass-picker-hud';

  const CATEGORY_BY_ID = {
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

  const TINT_MAP = {
    neutral: { light: [255, 255, 255], dark: [26, 29, 36] },
    ice: { light: [242, 248, 255], dark: [20, 32, 46] },
    cobalt: { light: [236, 242, 255], dark: [22, 30, 52] },
    emerald: { light: [238, 250, 244], dark: [18, 36, 30] },
    amber: { light: [255, 248, 238], dark: [38, 30, 20] },
    rose: { light: [255, 242, 246], dark: [42, 24, 32] },
  };

  const TAG_CODES = {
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

  const ROLE_CODES = {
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

  // Fallback mirrors Swift LiquidGlassCore.swift if page CSP blocks WASM
  const JS_FALLBACK = {
    lg_version: () => 100,
    lg_surface_score(w, h, hasBg, isInteractive, isFixed, isOpaqueMedia) {
      if (isOpaqueMedia !== 0 || w < 28 || h < 24) return 0;
      let s = 20;
      if (hasBg) s += 30;
      if (isInteractive) s += 20;
      if (isFixed) s += 25;
      if (w > 1380 && h > 860 && !isFixed) s -= 45;
      return Math.max(0, Math.min(100, s));
    },
    lg_classify_element(tagCode, roleCode, w, h, hasBg, isFixed) {
      if (tagCode === 12 || w < 28 || h < 24) return 0;
      const rm = { 1: 1, 2: 2, 3: 4, 4: 6, 5: 8, 6: 7, 7: 9, 8: 10, 9: 11, 10: 12, 11: 14 };
      if (rm[roleCode]) return rm[roleCode];
      if (tagCode === 1 || tagCode === 2) return h <= 128 ? 1 : 15;
      if (tagCode === 3) return 2;
      if (tagCode === 6) return 4;
      if (tagCode === 7) return 5;
      if (tagCode === 8) return 7;
      if (tagCode === 9) return 12;
      if (tagCode === 4) return hasBg ? 3 : 0;
      if (tagCode === 11) return hasBg ? 15 : 0;
      if (isFixed) return w <= 420 && h <= 140 ? 13 : 10;
      if (hasBg && w >= 140 && w <= 720 && h >= 72 && h <= 640) return 3;
      if (hasBg && w >= 220 && h >= 160 && w <= 1180 && h <= 760) return 15;
      return 0;
    },
    lg_compute_blur(baseBlur, catId, isDark, lowPower) {
      let scale = 0.9;
      if (catId === 1 || catId === 10 || catId === 13) scale = 1.15;
      else if (catId === 7 || catId === 8 || catId === 11 || catId === 12) scale = 1.25;
      else if (catId === 4 || catId === 5 || catId === 6 || catId === 9) scale = 0.65;
      else if (catId === 2 || catId === 15) scale = 1.05;
      else if (catId === 14) scale = 1.1;
      let res = baseBlur * scale;
      if (isDark) res *= 1.08;
      if (lowPower && res > 14) res = 14;
      return Math.max(0, Math.min(40, res));
    },
    lg_compute_alpha(transparency, catId, isDark) {
      const c = Math.max(0, Math.min(100, transparency));
      let op = 0.86 - c * 0.0068;
      if (isDark) op += 0.06;
      if (catId === 7 || catId === 8 || catId === 11 || catId === 12) op += 0.12;
      if (catId === 5 || catId === 6) op += 0.08;
      if (catId === 4) op -= 0.04;
      return Math.max(0.1, Math.min(0.88, op));
    },
    lg_compute_saturation(baseSat, catId, isDark) {
      let sat = baseSat;
      if (isDark) sat += 15;
      if (catId === 1 || catId === 10 || catId === 13) sat += 12;
      return Math.max(100, Math.min(260, sat));
    },
    lg_compute_specular(highlights, catId, isDark) {
      const c = Math.max(0, Math.min(100, highlights));
      let f = c * 0.0065;
      if (isDark) f *= 0.62;
      if (catId === 13 || catId === 12 || catId === 4) f *= 1.15;
      return Math.min(0.75, f);
    },
    lg_compute_radius(baseRadius, catId) {
      const r = Math.max(0, Math.min(32, baseRadius));
      if (catId === 1) return r * 0.85;
      if (catId === 4 || catId === 5 || catId === 9) return r * 0.65;
      if (catId === 6) return r * 0.9;
      if (catId === 11 || catId === 12) return r * 1.25;
      if (catId === 2) return r * 0.95;
      return r;
    },
  };

  let core = JS_FALLBACK;
  let coreBackend = 'js-fallback';
  let currentConfig = null;
  let observer = null;
  let pendingNodes = new Set();
  let rafScheduled = false;
  let pickerActive = false;
  let lastHovered = null;
  const processedNodes = new WeakSet();
  const manualElements = new Set();

  async function initWasmCore() {
    if (coreBackend === 'wasm') return;
    try {
      const url = chrome.runtime.getURL('wasm/liquid-glass-core.wasm');
      const res = await fetch(url);
      const bytes = await res.arrayBuffer();
      const { instance } = await WebAssembly.instantiate(bytes);
      if (instance.exports && typeof instance.exports.lg_version === 'function') {
        core = instance.exports;
        coreBackend = 'wasm';
      }
    } catch {
      core = JS_FALLBACK;
      coreBackend = 'js-fallback';
    }
  }

  function resolveIsDark(config) {
    if (config.theme === 'dark') return true;
    if (config.theme === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function updateDynamicStylesheet(config) {
    const isDark = resolveIsDark(config);
    const tint = TINT_MAP[config.tint] || TINT_MAP.neutral;
    const [r, g, b] = isDark ? tint.dark : tint.light;
    const duration =
      config.animation === 'none' ? '0ms' : config.animation === 'reduced' ? '110ms' : '190ms';
    const lowPower = config.lowPowerMode ? 1 : 0;

    const lines = [`:root[data-lg-active="true"] { --lg-duration: ${duration}; }`];

    for (const [idStr, cat] of Object.entries(CATEGORY_BY_ID)) {
      const catId = Number(idStr);
      const blur = core.lg_compute_blur(config.blur, catId, isDark ? 1 : 0, lowPower).toFixed(1);
      const alpha = core.lg_compute_alpha(config.transparency, catId, isDark ? 1 : 0).toFixed(3);
      const sat = Math.round(core.lg_compute_saturation(config.saturation, catId, isDark ? 1 : 0));
      const spec = core.lg_compute_specular(config.highlights, catId, isDark ? 1 : 0).toFixed(3);
      const radius = Math.round(core.lg_compute_radius(config.cornerRadius, catId));
      const borderAlpha = Math.min(0.65, (config.borders / 100) * (isDark ? 0.28 : 0.62)).toFixed(3);
      const shadowAlpha = Math.min(0.45, (config.shadows / 100) * (isDark ? 0.42 : 0.16)).toFixed(3);
      const borderCol = isDark
        ? `rgba(255,255,255,${borderAlpha})`
        : `rgba(255,255,255,${Math.min(0.88, Number(borderAlpha) + 0.18).toFixed(3)})`;
      const outerCol = isDark
        ? `rgba(255,255,255,${(Number(borderAlpha) * 0.45).toFixed(3)})`
        : `rgba(15,23,42,${(Number(borderAlpha) * 0.16).toFixed(3)})`;
      const fallbackAlpha = Math.min(0.95, Number(alpha) + 0.28).toFixed(3);

      lines.push(
        `[data-lg-surface="${cat}"] {`,
        `  background-color: rgba(${r},${g},${b},${alpha}) !important;`,
        `  background-image: linear-gradient(180deg, rgba(255,255,255,${spec}) 0%, rgba(${r},${g},${b},0) 44%) !important;`,
        `  -webkit-backdrop-filter: blur(${blur}px) saturate(${sat}%) !important;`,
        `  backdrop-filter: blur(${blur}px) saturate(${sat}%) !important;`,
        `  border: 1px solid ${borderCol} !important;`,
        `  border-radius: ${radius}px !important;`,
        `  box-shadow: inset 0 1px 0 rgba(255,255,255,${spec}), 0 0 0 0.5px ${outerCol}, 0 12px 32px -12px rgba(15,23,42,${shadowAlpha}) !important;`,
        `}`,
        `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {`,
        `  [data-lg-surface="${cat}"] { background-color: rgba(${r},${g},${b},${fallbackAlpha}) !important; }`,
        `}`
      );
    }

    let styleEl = document.getElementById(STYLE_ID);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(styleEl);
    }
    styleEl.textContent = lines.join('\n');
  }

  function hasVisibleBackground(style) {
    const bg = style.backgroundColor;
    if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') {
      return style.boxShadow && style.boxShadow !== 'none';
    }
    return true;
  }

  function classifyAndMarkElements(elements) {
    // Batch DOM reads first to prevent layout thrashing
    const measurements = [];
    for (const el of elements) {
      if (!(el instanceof HTMLElement)) continue;
      if (processedNodes.has(el)) continue;
      if (el.id === PICKER_HUD_ID || el.dataset.lgSurface) continue;

      const tag = el.tagName.toLowerCase();
      if (tag === 'html' || tag === 'body' || tag === 'script' || tag === 'style' || tag === 'link') {
        continue;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width < 28 || rect.height < 24) continue;
      const computed = window.getComputedStyle(el);
      if (computed.display === 'none' || computed.visibility === 'hidden') continue;

      const tagCode = TAG_CODES[tag] ?? 0;
      const role = (el.getAttribute('role') || '').toLowerCase();
      const roleCode = ROLE_CODES[role] ?? 0;
      const isOpaqueMedia = tagCode === 12 ? 1 : 0;
      const hasBg = hasVisibleBackground(computed) ? 1 : 0;
      const isFixed = computed.position === 'fixed' || computed.position === 'sticky' ? 1 : 0;
      const isInteractive =
        tag === 'button' || tag === 'input' || tag === 'select' || tag === 'a' || roleCode === 3
          ? 1
          : 0;

      const score = core.lg_surface_score(
        Math.round(rect.width),
        Math.round(rect.height),
        hasBg,
        isInteractive,
        isFixed,
        isOpaqueMedia
      );

      if (score >= 40) {
        const catId = core.lg_classify_element(
          tagCode,
          roleCode,
          Math.round(rect.width),
          Math.round(rect.height),
          hasBg,
          isFixed
        );
        const category = CATEGORY_BY_ID[catId];
        if (category) {
          measurements.push([el, category]);
        }
      }
      processedNodes.add(el);
    }

    // Batch DOM writes together
    for (const [el, category] of measurements) {
      el.setAttribute('data-lg-surface', category);
      el.setAttribute('data-lg-auto', '1');
    }
    return measurements.length;
  }

  const CANDIDATE_SELECTOR =
    'nav, header, aside, article, button, input, select, dialog, footer, [role="navigation"], [role="complementary"], [role="search"], [role="menu"], [role="listbox"], [role="tablist"], [role="toolbar"], [role="dialog"], [role="alertdialog"], [role="status"], [class*="card"], [class*="panel"], [class*="modal"], [class*="toolbar"], [class*="sidebar"], [class*="toast"], [class*="dropdown"]';

  function scanTree(root) {
    if (!root || !currentConfig || !currentConfig.enabled) return 0;
    if (currentConfig.detectionMode !== 'auto') return 0;
    const candidates = Array.from(root.querySelectorAll(CANDIDATE_SELECTOR)).slice(0, 320);
    return classifyAndMarkElements(candidates);
  }

  function flushPendingMutations() {
    rafScheduled = false;
    if (!currentConfig || !currentConfig.enabled || currentConfig.detectionMode !== 'auto') {
      pendingNodes.clear();
      return;
    }
    const batch = [];
    for (const node of pendingNodes) {
      if (node instanceof HTMLElement) {
        batch.push(node);
        const nested = node.querySelectorAll(CANDIDATE_SELECTOR);
        for (let i = 0; i < Math.min(nested.length, 40); i++) {
          batch.push(nested[i]);
        }
      }
    }
    pendingNodes.clear();
    if (batch.length > 0) {
      classifyAndMarkElements(batch);
    }
  }

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver((mutations) => {
      if (!currentConfig || !currentConfig.enabled || currentConfig.detectionMode !== 'auto') {
        return;
      }
      for (const m of mutations) {
        for (const added of m.addedNodes) {
          if (added.nodeType === Node.ELEMENT_NODE) {
            pendingNodes.add(added);
          }
        }
      }
      if (pendingNodes.size > 0 && !rafScheduled) {
        rafScheduled = true;
        window.requestAnimationFrame(flushPendingMutations);
      }
    });
    observer.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  function stopObserver() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    pendingNodes.clear();
    rafScheduled = false;
  }

  function setPickerMode(active) {
    pickerActive = active;
    let hud = document.getElementById(PICKER_HUD_ID);
    if (active) {
      if (!hud) {
        hud = document.createElement('div');
        hud.id = PICKER_HUD_ID;
        hud.textContent = 'Swift Liquid Glass — Click any element to apply/remove glass (Esc to exit)';
        document.documentElement.appendChild(hud);
      }
      document.addEventListener('mouseover', onPickerMove, true);
      document.addEventListener('click', onPickerClick, true);
      document.addEventListener('keydown', onPickerKeydown, true);
    } else {
      if (hud) hud.remove();
      if (lastHovered) {
        lastHovered.removeAttribute('data-lg-picker-hover');
        lastHovered = null;
      }
      document.removeEventListener('mouseover', onPickerMove, true);
      document.removeEventListener('click', onPickerClick, true);
      document.removeEventListener('keydown', onPickerKeydown, true);
    }
  }

  function onPickerMove(e) {
    if (!pickerActive) return;
    const target = e.target;
    if (!(target instanceof HTMLElement) || target.id === PICKER_HUD_ID) return;
    if (lastHovered && lastHovered !== target) {
      lastHovered.removeAttribute('data-lg-picker-hover');
    }
    target.setAttribute('data-lg-picker-hover', 'true');
    lastHovered = target;
  }

  function onPickerClick(e) {
    if (!pickerActive) return;
    const target = e.target;
    if (!(target instanceof HTMLElement) || target.id === PICKER_HUD_ID) return;
    e.preventDefault();
    e.stopPropagation();
    if (target.hasAttribute('data-lg-surface')) {
      target.removeAttribute('data-lg-surface');
      target.removeAttribute('data-lg-manual');
      manualElements.delete(target);
    } else {
      const rect = target.getBoundingClientRect();
      const catId = core.lg_classify_element(
        TAG_CODES[target.tagName.toLowerCase()] ?? 0,
        ROLE_CODES[(target.getAttribute('role') || '').toLowerCase()] ?? 0,
        Math.round(rect.width),
        Math.round(rect.height),
        1,
        0
      );
      target.setAttribute('data-lg-surface', CATEGORY_BY_ID[catId] || 'panel');
      target.setAttribute('data-lg-manual', '1');
      manualElements.add(target);
    }
  }

  function onPickerKeydown(e) {
    if (e.key === 'Escape') {
      setPickerMode(false);
    }
  }

  async function applyGlass(config) {
    await initWasmCore();
    currentConfig = config;

    const host = window.location.hostname.toLowerCase();
    const isExcluded = (config.excludedHosts || []).some(
      (h) => h.toLowerCase() === host || host.endsWith(`.${h.toLowerCase()}`)
    );

    if (!config.enabled || isExcluded) {
      restoreOriginal();
      return { applied: 0, excluded: isExcluded, backend: coreBackend };
    }

    document.documentElement.setAttribute('data-lg-active', 'true');
    updateDynamicStylesheet(config);

    let count = 0;
    if (config.detectionMode === 'auto') {
      count = scanTree(document);
      startObserver();
    } else {
      stopObserver();
      count = document.querySelectorAll('[data-lg-surface]').length;
    }

    return {
      applied: document.querySelectorAll('[data-lg-surface]').length,
      newlyMarked: count,
      backend: coreBackend,
      abiVersion: core.lg_version(),
    };
  }

  function restoreOriginal() {
    setPickerMode(false);
    stopObserver();
    document.documentElement.removeAttribute('data-lg-active');
    const styleEl = document.getElementById(STYLE_ID);
    if (styleEl) styleEl.remove();
    const marked = document.querySelectorAll('[data-lg-surface]');
    for (const el of marked) {
      el.removeAttribute('data-lg-surface');
      el.removeAttribute('data-lg-auto');
      el.removeAttribute('data-lg-manual');
    }
    manualElements.clear();
    return { restored: marked.length };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || !message.type) return false;

    if (message.type === 'LG_APPLY') {
      applyGlass(message.config).then((res) => sendResponse({ ok: true, ...res }));
      return true;
    }
    if (message.type === 'LG_RESTORE') {
      const res = restoreOriginal();
      sendResponse({ ok: true, ...res });
      return false;
    }
    if (message.type === 'LG_TOGGLE_PICKER') {
      setPickerMode(Boolean(message.active));
      sendResponse({ ok: true, pickerActive });
      return false;
    }
    if (message.type === 'LG_STATUS') {
      sendResponse({
        ok: true,
        active: document.documentElement.getAttribute('data-lg-active') === 'true',
        markedCount: document.querySelectorAll('[data-lg-surface]').length,
        pickerActive,
        backend: coreBackend,
      });
      return false;
    }
    return false;
  });
})();
