export type BrowserId =
  | 'chrome'
  | 'edge'
  | 'safari'
  | 'brave'
  | 'opera'
  | 'vivaldi'
  | 'firefox'
  | 'unsupported';

export type SupportTier =
  | 'primary'
  | 'chromium-manual'
  | 'safari-adapter'
  | 'unsupported';

export interface BrowserDownloadProfile {
  id: BrowserId;
  name: string;
  shortName: string;
  engine: string;
  minVersion: string;
  supportTier: SupportTier;
  supportLabel: string;
  storeListed: false;
  storeNote: string;
  packageUrl: string | null;
  packageFileName: string | null;
  packageLabel: string;
  addCtaLabel: string;
  extensionsPageUrl: string | null;
  copyCommand: string | null;
  copyLabel: string | null;
  steps: string[];
  notes: string[];
}

export const CHROMIUM_PACKAGE_URL = '/downloads/swift-liquid-glass-chromium-mv3.zip';
export const CHROMIUM_PACKAGE_NAME = 'swift-liquid-glass-chromium-mv3.zip';
export const SAFARI_PACKAGE_URL = '/downloads/swift-liquid-glass-safari-adapter.zip';
export const SAFARI_PACKAGE_NAME = 'swift-liquid-glass-safari-adapter.zip';
export const GITHUB_REPO_URL = 'https://github.com/swift-liquid-glass/swift-liquid-glass';
export const GITHUB_RELEASES_URL = 'https://github.com/swift-liquid-glass/swift-liquid-glass/releases';

export interface StoreUrlEnv {
  VITE_CHROME_STORE_URL?: string;
  VITE_EDGE_STORE_URL?: string;
  VITE_SAFARI_STORE_URL?: string;
}

/**
 * Returns a real official browser store URL only when explicitly configured by
 * the publisher via environment variables. Never fabricates placeholder store links.
 */
export function getConfiguredStoreUrl(
  browserId: BrowserId,
  env: StoreUrlEnv = (typeof import.meta !== 'undefined' && (import.meta as { env?: StoreUrlEnv }).env) || {}
): string | null {
  const clean = (val?: string) => {
    if (!val) return null;
    const trimmed = val.trim();
    if (!trimmed.startsWith('https://')) return null;
    return trimmed;
  };
  if (browserId === 'chrome' || browserId === 'brave' || browserId === 'opera' || browserId === 'vivaldi') {
    return clean(env.VITE_CHROME_STORE_URL);
  }
  if (browserId === 'edge') {
    return clean(env.VITE_EDGE_STORE_URL) ?? clean(env.VITE_CHROME_STORE_URL);
  }
  if (browserId === 'safari') {
    return clean(env.VITE_SAFARI_STORE_URL);
  }
  return null;
}

export const BROWSER_PROFILES: Record<BrowserId, BrowserDownloadProfile> = {
  chrome: {
    id: 'chrome',
    name: 'Google Chrome',
    shortName: 'Chrome',
    engine: 'Chromium Manifest V3',
    minVersion: 'Chrome 116+',
    supportTier: 'primary',
    supportLabel: 'Primary Support (Chromium MV3)',
    storeListed: false,
    storeNote:
      'Click Add to Chrome to confirm adding Swift Liquid Glass with zero automatic downloads—activate instantly in this browser or load the verified Manifest V3 extension.',
    packageUrl: CHROMIUM_PACKAGE_URL,
    packageFileName: CHROMIUM_PACKAGE_NAME,
    packageLabel: 'Download for Google Chrome (.zip)',
    addCtaLabel: 'Add to Chrome',
    extensionsPageUrl: 'chrome://extensions',
    copyCommand: 'chrome://extensions',
    copyLabel: 'Copy chrome://extensions',
    steps: [
      'Unzip swift-liquid-glass-chromium-mv3.zip into a permanent folder on your computer.',
      'Open a new tab in Google Chrome and paste chrome://extensions into the address bar.',
      'Toggle Developer mode ON in the top-right corner of the Extensions page.',
      'Click Load unpacked and select the extracted folder containing manifest.json.',
      'Pin Swift Liquid Glass from the toolbar puzzle menu and click it on any http/https page.',
    ],
    notes: [
      'Chrome restricts extensions on chrome:// pages and the Chrome Web Store by security design.',
      'The package runs a compact 1.6 KB WebAssembly rules engine locally with zero external network calls.',
    ],
  },
  edge: {
    id: 'edge',
    name: 'Microsoft Edge',
    shortName: 'Edge',
    engine: 'Chromium Manifest V3',
    minVersion: 'Edge 116+',
    supportTier: 'primary',
    supportLabel: 'Primary Support (Chromium MV3)',
    storeListed: false,
    storeNote:
      'Not yet published on Microsoft Edge Add-ons. Clicking Add to Edge downloads the verified Chromium Manifest V3 package for Edge Developer mode.',
    packageUrl: CHROMIUM_PACKAGE_URL,
    packageFileName: CHROMIUM_PACKAGE_NAME,
    packageLabel: 'Download for Microsoft Edge (.zip)',
    addCtaLabel: 'Add to Edge',
    extensionsPageUrl: 'edge://extensions',
    copyCommand: 'edge://extensions',
    copyLabel: 'Copy edge://extensions',
    steps: [
      'Extract swift-liquid-glass-chromium-mv3.zip to a permanent directory.',
      'Open Microsoft Edge and paste edge://extensions into the address bar.',
      'Enable Developer mode in the left sidebar (bottom-left toggle).',
      'Click Load unpacked in the top toolbar and choose the extracted extension directory.',
      'Click the Extensions icon beside the address bar to show Swift Liquid Glass on your toolbar.',
    ],
    notes: [
      'Shares the Manifest V3 Chromium build verified on Blink/V8 with Edge-specific extension management steps.',
      'Restricted edge:// pages and Microsoft Edge Add-ons cannot be modified by extensions.',
    ],
  },
  safari: {
    id: 'safari',
    name: 'Safari',
    shortName: 'Safari',
    engine: 'Safari Web Extension Adapter (macOS / Xcode)',
    minVersion: 'Safari 17+ (macOS Sonoma or later)',
    supportTier: 'safari-adapter',
    supportLabel: 'Separate Verified Adapter (Xcode Required)',
    storeListed: false,
    storeNote:
      'Safari does not allow loading raw Chromium ZIP files directly. Clicking Add to Safari downloads the dedicated Safari adapter bundle to wrap with Xcode on macOS.',
    packageUrl: SAFARI_PACKAGE_URL,
    packageFileName: SAFARI_PACKAGE_NAME,
    packageLabel: 'Download Safari Adapter Bundle (.zip)',
    addCtaLabel: 'Add to Safari',
    extensionsPageUrl: 'Safari Settings → Extensions',
    copyCommand: './convert-for-xcode.sh',
    copyLabel: 'Copy Xcode converter command',
    steps: [
      'Extract swift-liquid-glass-safari-adapter.zip on macOS.',
      'Run ./convert-for-xcode.sh (uses xcrun safari-web-extension-converter) to generate the native Xcode wrapper project.',
      'Open the generated Xcode project, choose your Apple Development signing team, and press Run (⌘R).',
      'In Safari, open Settings → Advanced → Show features for web developers, then Developer → Allow Unsigned Extensions (for local testing).',
      'Enable Swift Liquid Glass in Safari Settings → Extensions and grant website access.',
    ],
    notes: [
      'Requires macOS and Xcode 15+ to compile and sign the native Safari App Extension container.',
      'Safari uses -webkit-backdrop-filter automatically via our CSS renderer.',
    ],
  },
  brave: {
    id: 'brave',
    name: 'Brave',
    shortName: 'Brave',
    engine: 'Chromium Manifest V3 (Manual Unpacked)',
    minVersion: 'Brave 1.58+',
    supportTier: 'chromium-manual',
    supportLabel: 'Compatible via Manual Unpacked Install',
    storeListed: false,
    storeNote:
      'Brave supports Manifest V3 unpacked packages through brave://extensions with no store account required.',
    packageUrl: CHROMIUM_PACKAGE_URL,
    packageFileName: CHROMIUM_PACKAGE_NAME,
    packageLabel: 'Download Chromium MV3 ZIP for Brave',
    addCtaLabel: 'Add to Brave',
    extensionsPageUrl: 'brave://extensions',
    copyCommand: 'brave://extensions',
    copyLabel: 'Copy brave://extensions',
    steps: [
      'Extract swift-liquid-glass-chromium-mv3.zip to a permanent folder.',
      'Open brave://extensions in a new Brave tab.',
      'Enable Developer mode in the upper-right corner.',
      'Click Load unpacked and pick the extracted folder.',
      'Pin Swift Liquid Glass in the toolbar to apply Liquid Glass to open tabs.',
    ],
    notes: [
      'Brave Shields may block third-party resources on some pages; Swift Liquid Glass operates 100% locally.',
    ],
  },
  opera: {
    id: 'opera',
    name: 'Opera',
    shortName: 'Opera',
    engine: 'Chromium Manifest V3 (Manual Unpacked)',
    minVersion: 'Opera 102+',
    supportTier: 'chromium-manual',
    supportLabel: 'Compatible via Manual Unpacked Install',
    storeListed: false,
    storeNote:
      'Opera uses opera://extensions for loading unpacked Manifest V3 packages.',
    packageUrl: CHROMIUM_PACKAGE_URL,
    packageFileName: CHROMIUM_PACKAGE_NAME,
    packageLabel: 'Download Chromium MV3 ZIP for Opera',
    addCtaLabel: 'Add to Opera',
    extensionsPageUrl: 'opera://extensions',
    copyCommand: 'opera://extensions',
    copyLabel: 'Copy opera://extensions',
    steps: [
      'Extract swift-liquid-glass-chromium-mv3.zip to a permanent folder.',
      'Open opera://extensions in Opera.',
      'Enable Developer mode at the top right.',
      'Select Load unpacked and choose the extracted directory containing manifest.json.',
      'Click the cube Extensions icon in Opera to pin Swift Liquid Glass.',
    ],
    notes: [
      'Opera uses its own extension sidebar and does not automatically prompt for unpacked extensions.',
    ],
  },
  vivaldi: {
    id: 'vivaldi',
    name: 'Vivaldi',
    shortName: 'Vivaldi',
    engine: 'Chromium Manifest V3 (Manual Unpacked)',
    minVersion: 'Vivaldi 6.2+',
    supportTier: 'chromium-manual',
    supportLabel: 'Compatible via Manual Unpacked Install',
    storeListed: false,
    storeNote:
      'Vivaldi supports loading unpacked Manifest V3 extensions at vivaldi://extensions.',
    packageUrl: CHROMIUM_PACKAGE_URL,
    packageFileName: CHROMIUM_PACKAGE_NAME,
    packageLabel: 'Download Chromium MV3 ZIP for Vivaldi',
    addCtaLabel: 'Add to Vivaldi',
    extensionsPageUrl: 'vivaldi://extensions',
    copyCommand: 'vivaldi://extensions',
    copyLabel: 'Copy vivaldi://extensions',
    steps: [
      'Unzip swift-liquid-glass-chromium-mv3.zip to a permanent folder.',
      'Navigate to vivaldi://extensions in Vivaldi.',
      'Switch Developer mode ON in the top-right corner.',
      'Click Load unpacked and open the extracted extension directory.',
      'Access Swift Liquid Glass from the Vivaldi address bar extensions strip.',
    ],
    notes: [
      'Compatible with Vivaldi workspaces and tab stacks via the Chromium tabs API.',
    ],
  },
  firefox: {
    id: 'firefox',
    name: 'Mozilla Firefox',
    shortName: 'Firefox',
    engine: 'Gecko (Not Currently Supported)',
    minVersion: 'Not supported in v1.0',
    supportTier: 'unsupported',
    supportLabel: 'Unsupported in Current Release',
    storeListed: false,
    storeNote:
      'Firefox requires a separate Gecko Manifest V3 background script and CSS backdrop-filter verification profile that is not shipped in this release.',
    packageUrl: null,
    packageFileName: null,
    packageLabel: 'Not Available for Firefox Yet',
    addCtaLabel: 'Check Supported Browsers',
    extensionsPageUrl: null,
    copyCommand: null,
    copyLabel: null,
    steps: [
      'Use Google Chrome (116+), Microsoft Edge (116+), or Safari (17+ via Xcode adapter) to install Swift Liquid Glass today.',
      'You can still download the Chromium MV3 source package or inspect the repository on GitHub to track Gecko support.',
    ],
    notes: [
      'We do not claim Firefox compatibility until an automated Gecko test suite is verified.',
    ],
  },
  unsupported: {
    id: 'unsupported',
    name: 'Your Browser',
    shortName: 'Other Browser',
    engine: 'Unverified Browser Engine',
    minVersion: 'Requires Chrome 116+, Edge 116+, or Safari 17+',
    supportTier: 'unsupported',
    supportLabel: 'Unverified Browser',
    storeListed: false,
    storeNote:
      'We could not match your browser to a verified installation target. Download the Chromium MV3 ZIP if your browser supports unpacked Manifest V3 extensions, or switch to Chrome, Edge, or Safari.',
    packageUrl: null,
    packageFileName: null,
    packageLabel: 'Browser Not Directly Supported',
    addCtaLabel: 'Download Extension Package',
    extensionsPageUrl: null,
    copyCommand: null,
    copyLabel: null,
    steps: [
      'Verify whether your browser supports Manifest V3 unpacked extensions and CSS backdrop-filter.',
      'For primary verified support, install on Google Chrome 116+ or Microsoft Edge 116+.',
      'On macOS, Safari 17+ is supported through the separate Xcode adapter bundle.',
    ],
    notes: [
      'Fallback GitHub Releases archives are always available for manual inspection.',
    ],
  },
};

export interface NavigatorHints {
  userAgent: string;
  isBrave?: boolean;
  brands?: Array<{ brand: string; version: string }>;
}

/**
 * Pure, deterministic browser detection that never lumps every Chromium browser
 * into identical installation steps.
 */
export function detectBrowser(hints: NavigatorHints): BrowserDownloadProfile {
  const ua = hints.userAgent || '';
  const brandNames = (hints.brands || []).map((b) => b.brand.toLowerCase());

  if (hints.isBrave || brandNames.some((b) => b.includes('brave')) || /Brave/i.test(ua)) {
    return BROWSER_PROFILES.brave;
  }
  if (/Edg\//i.test(ua) || brandNames.some((b) => b.includes('microsoft edge'))) {
    return BROWSER_PROFILES.edge;
  }
  if (/OPR\//i.test(ua) || /Opera/i.test(ua) || brandNames.some((b) => b.includes('opera'))) {
    return BROWSER_PROFILES.opera;
  }
  if (/Vivaldi\//i.test(ua)) {
    return BROWSER_PROFILES.vivaldi;
  }
  if (/Firefox\//i.test(ua) || /FxiOS\//i.test(ua)) {
    return BROWSER_PROFILES.firefox;
  }
  if (
    /Chrome\//i.test(ua) ||
    /Chromium\//i.test(ua) ||
    /HeadlessChrome\//i.test(ua) ||
    brandNames.some((b) => b.includes('google chrome') || b.includes('chromium'))
  ) {
    return BROWSER_PROFILES.chrome;
  }
  if (/Safari\//i.test(ua) && !/Chrome|Chromium|Edg|OPR|Vivaldi/i.test(ua)) {
    return BROWSER_PROFILES.safari;
  }

  return BROWSER_PROFILES.unsupported;
}

export function isRestrictedTabUrl(url: string): boolean {
  if (!url) return true;
  const lower = url.toLowerCase();
  const blockedPrefixes = [
    'chrome://',
    'chrome-extension://',
    'edge://',
    'extension://',
    'about:',
    'brave://',
    'opera://',
    'vivaldi://',
    'safari-extension://',
    'view-source:',
    'devtools://',
    'file://',
  ];
  if (blockedPrefixes.some((prefix) => lower.startsWith(prefix))) {
    return true;
  }
  if (
    lower.startsWith('https://chrome.google.com/webstore') ||
    lower.startsWith('https://chromewebstore.google.com') ||
    lower.startsWith('https://microsoftedge.microsoft.com/addons')
  ) {
    return true;
  }
  return !(lower.startsWith('http://') || lower.startsWith('https://'));
}
