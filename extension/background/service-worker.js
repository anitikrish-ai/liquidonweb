/**
 * Swift Liquid Glass — Manifest V3 Background Service Worker
 * Handles current-tab injection, all-open-tabs batching, restricted-page filtering,
 * per-site settings, and safe restoration. Zero persistent polling or background timers.
 */

const DEFAULT_CONFIG = {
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
  theme: 'auto',
  detectionMode: 'auto',
  lowPowerMode: false,
  excludedHosts: [],
  siteOverrides: {},
};

const BLOCKED_PREFIXES = [
  'chrome://',
  'chrome-extension://',
  'edge://',
  'extension://',
  'about:',
  'brave://',
  'opera://',
  'vivaldi://',
  'view-source:',
  'devtools://',
  'file://',
];

function isRestrictedUrl(url) {
  if (!url) return true;
  const lower = url.toLowerCase();
  if (BLOCKED_PREFIXES.some((p) => lower.startsWith(p))) return true;
  if (
    lower.startsWith('https://chrome.google.com/webstore') ||
    lower.startsWith('https://chromewebstore.google.com') ||
    lower.startsWith('https://microsoftedge.microsoft.com/addons')
  ) {
    return true;
  }
  return !(lower.startsWith('http://') || lower.startsWith('https://'));
}

async function getStoredConfig() {
  const result = await chrome.storage.local.get('lgConfig');
  return { ...DEFAULT_CONFIG, ...(result.lgConfig || {}) };
}

function resolveTabConfig(baseConfig, url) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    const override = baseConfig.siteOverrides?.[host];
    return override ? { ...baseConfig, ...override } : baseConfig;
  } catch {
    return baseConfig;
  }
}

async function ensureInjected(tabId) {
  await chrome.scripting.insertCSS({
    target: { tabId },
    files: ['content/liquid-glass.css'],
  });
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['content/content.js'],
  });
}

async function applyToTab(tab, baseConfig) {
  if (!tab?.id || isRestrictedUrl(tab.url)) {
    return { tabId: tab?.id, skipped: true, reason: 'restricted-page' };
  }
  try {
    await ensureInjected(tab.id);
    const config = resolveTabConfig(baseConfig, tab.url);
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'LG_APPLY', config });
    return { tabId: tab.id, ok: true, ...res };
  } catch (err) {
    return { tabId: tab.id, skipped: true, reason: String(err?.message || err) };
  }
}

async function restoreTab(tab) {
  if (!tab?.id || isRestrictedUrl(tab.url)) {
    return { tabId: tab?.id, skipped: true };
  }
  try {
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'LG_RESTORE' });
    return { tabId: tab.id, ok: true, ...res };
  } catch {
    return { tabId: tab.id, skipped: true };
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message?.type) return false;

  (async () => {
    const config = message.config ? { ...DEFAULT_CONFIG, ...message.config } : await getStoredConfig();
    if (message.config) {
      await chrome.storage.local.set({ lgConfig: config });
    }

    if (message.type === 'APPLY_CURRENT_TAB') {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const res = await applyToTab(tab, config);
      sendResponse(res);
      return;
    }

    if (message.type === 'APPLY_ALL_TABS') {
      const tabs = await chrome.tabs.query({});
      const results = await Promise.all(tabs.map((tab) => applyToTab(tab, config)));
      const applied = results.filter((r) => r.ok).length;
      const skipped = results.filter((r) => r.skipped).length;
      sendResponse({ ok: true, applied, skipped, total: tabs.length });
      return;
    }

    if (message.type === 'RESTORE_CURRENT_TAB') {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const res = await restoreTab(tab);
      sendResponse(res);
      return;
    }

    if (message.type === 'RESTORE_ALL_TABS') {
      const tabs = await chrome.tabs.query({});
      const results = await Promise.all(tabs.map((tab) => restoreTab(tab)));
      sendResponse({ ok: true, restored: results.filter((r) => r.ok).length });
      return;
    }

    if (message.type === 'TOGGLE_PICKER') {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id || isRestrictedUrl(tab.url)) {
        sendResponse({ ok: false, reason: 'restricted-page' });
        return;
      }
      await ensureInjected(tab.id);
      await chrome.tabs.sendMessage(tab.id, { type: 'LG_APPLY', config });
      const res = await chrome.tabs.sendMessage(tab.id, {
        type: 'LG_TOGGLE_PICKER',
        active: Boolean(message.active),
      });
      sendResponse(res);
      return;
    }

    sendResponse({ ok: false, reason: 'unknown-action' });
  })();

  return true;
});
