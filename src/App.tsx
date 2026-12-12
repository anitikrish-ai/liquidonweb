import { useEffect, useState } from 'react';
import { GlassProvider, SegmentedControl, ThemeScope } from '@lenso/ui';
import { ArrowDown, Check, Moon, Plus, Sparkles, Sun } from 'lucide-react';
import {
  DEFAULT_GLASS_CONFIG,
  type LiquidGlassConfig,
  type WasmRuntimeInfo,
} from './engine/types';
import {
  TS_FALLBACK_CORE,
  loadLiquidGlassEngine,
  resolveIsDark,
  type LiquidGlassWasmExports,
} from './engine/wasmBridge';
import { MEASURED_BUILD_METRICS } from './engine/buildMetrics';
import {
  BROWSER_PROFILES,
  CHROMIUM_PACKAGE_NAME,
  CHROMIUM_PACKAGE_URL,
  GITHUB_REPO_URL,
  detectBrowser,
  getConfiguredStoreUrl,
  type BrowserDownloadProfile,
  type BrowserId,
} from './engine/browserDetect';
import { GlassSurface } from './components/GlassSurface';
import { LiveGlassDemo } from './components/LiveGlassDemo';
import { LensoComponentShowcase } from './components/LensoComponentShowcase';
import { CapabilitiesAndArchitecture } from './components/CapabilitiesAndArchitecture';
import { DownloadSection } from './components/DownloadSection';
import { QuickInstallModal } from './components/QuickInstallModal';

const STORAGE_KEY = 'swift-liquid-glass-companion-config-v1';

export default function App() {
  const [config, setConfig] = useState<LiquidGlassConfig>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_GLASS_CONFIG, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_GLASS_CONFIG;
  });

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const [detectedProfile, setDetectedProfile] = useState<BrowserDownloadProfile>(
    BROWSER_PROFILES.chrome
  );
  const [installModalProfile, setInstallModalProfile] = useState<BrowserDownloadProfile | null>(
    null
  );
  const [addedBrowserId, setAddedBrowserId] = useState<BrowserId | null>(null);
  const [heroPreviewMode, setHeroPreviewMode] = useState<'glass' | 'original'>('glass');

  const [core, setCore] = useState<LiquidGlassWasmExports>(TS_FALLBACK_CORE);
  const [runtimeInfo, setRuntimeInfo] = useState<WasmRuntimeInfo>({
    backend: 'ts-fallback',
    abiVersion: 100,
    wasmBytes: MEASURED_BUILD_METRICS.wasmBytes,
    initMs: 0.4,
  });

  useEffect(() => {
    const nav = window.navigator as Navigator & {
      brave?: { isBrave?: () => Promise<boolean> };
      userAgentData?: { brands?: Array<{ brand: string; version: string }> };
    };
    const initial = detectBrowser({
      userAgent: nav.userAgent,
      brands: nav.userAgentData?.brands,
    });
    setDetectedProfile(initial);

    if (nav.brave && typeof nav.brave.isBrave === 'function') {
      nav.brave
        .isBrave()
        .then((isBrave) => {
          if (isBrave) {
            setDetectedProfile(
              detectBrowser({
                userAgent: nav.userAgent,
                isBrave: true,
                brands: nav.userAgentData?.brands,
              })
            );
          }
        })
        .catch(() => {
          // Ignore optional Brave probe failures
        });
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadLiquidGlassEngine('/wasm/liquid-glass-core.wasm').then((engine) => {
      if (!active) return;
      setCore(engine.core);
      setRuntimeInfo(engine.info);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isDark = resolveIsDark(config.theme, systemPrefersDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const handleConfigChange = (next: LiquidGlassConfig) => {
    setConfig(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleAddToBrowser = (profile: BrowserDownloadProfile) => {
    if (profile.supportTier !== 'unsupported') {
      // Open the Yes/Cancel browser confirmation popup — never auto-download files
      setInstallModalProfile(profile);
    } else {
      const el = document.getElementById('download');
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleConfirmAddToBrowser = (profile: BrowserDownloadProfile) => {
    setAddedBrowserId(profile.id);
    setHeroPreviewMode('glass');
    handleConfigChange({ ...config, enabled: true });

    const storeUrl = getConfiguredStoreUrl(profile.id);
    if (storeUrl) {
      const link = document.createElement('a');
      link.href = storeUrl;
      link.target = '_blank';
      link.rel = 'noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const isDetectedAdded = addedBrowserId === detectedProfile.id;

  return (
    <ThemeScope
      theme={isDark ? 'dark' : 'light'}
      glassRefraction="off"
      glassTint={config.transparency / 100}
    >
      <GlassProvider defaultTint={0.5}>
        <div
          className="lg-ambient-canvas min-h-screen text-slate-900 dark:text-slate-100"
          data-wasm-backend={runtimeInfo.backend}
        >
          {/* Strict 3-Zone Top Bar Contract */}
          <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/72 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/72">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-3.5">
              {/* Zone 1: Single text wordmark */}
              <a
                href="#top"
                className="font-bold tracking-tight text-base text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
              >
                Swift Liquid Glass
              </a>

              {/* Zone 2: 5 single-line nav links */}
              <nav
                aria-label="Primary navigation"
                className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
              >
                <a
                  href="#demo"
                  className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Live Demo
                </a>
                <a
                  href="#how-it-works"
                  className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  How It Works
                </a>
                <a
                  href="#components"
                  className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Components
                </a>
                <a
                  href="#download"
                  className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Download
                </a>
                <a
                  href="#compatibility"
                  className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Compatibility
                </a>
              </nav>

              {/* Zone 3: 1 primary browser-aware CTA */}
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() => handleAddToBrowser(detectedProfile)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isDetectedAdded ? (
                    <>
                      <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400 dark:text-emerald-600" aria-hidden="true" />
                      <span>Active in {detectedProfile.shortName}</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{detectedProfile.addCtaLabel}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </header>

          <main id="top">
            {/* Hero Section */}
            <section className="mx-auto max-w-6xl px-6 pb-16 pt-16 lg:pb-24 lg:pt-24">
              <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-6">
                  <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
                    Ready for {detectedProfile.name} ·{' '}
                    {(MEASURED_BUILD_METRICS.wasmBytes / 1024).toFixed(1)} KB WASM Core · Lenso UI
                  </p>
                  <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.07]">
                    Liquid Glass for every open tab on the web
                  </h1>
                  <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
                    Transform existing websites into Apple-inspired translucent interfaces using
                    pure CSS <code className="font-mono text-sm">backdrop-filter</code>, a compact
                    Swift-architected WebAssembly rules engine, and instant one-click restoration.
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => handleAddToBrowser(detectedProfile)}
                      className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-sky-700 whitespace-nowrap cursor-pointer"
                    >
                      {isDetectedAdded ? (
                        <>
                          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Added to {detectedProfile.shortName}</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{detectedProfile.addCtaLabel}</span>
                        </>
                      )}
                    </button>
                    <a
                      href="#demo"
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-300/80 bg-white/70 px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-white dark:border-white/15 dark:bg-slate-900/60 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <span>Live Workbench</span>
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        handleConfigChange({
                          ...config,
                          theme: isDark ? 'light' : 'dark',
                        })
                      }
                      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      {isDark ? (
                        <Sun className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Moon className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>{isDark ? 'Light' : 'Dark'}</span>
                    </button>
                  </div>

                  <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                    {detectedProfile.supportTier === 'unsupported'
                      ? `${detectedProfile.name} is not supported yet — Chrome, Edge & Safari packages available below.`
                      : `Verified ${(MEASURED_BUILD_METRICS.chromiumZipBytes / 1024).toFixed(1)} KB Manifest V3 package · Zero telemetry · Instant restore`}
                  </p>
                </div>

                {/* Focal Visual Carrier: Interactive Before / After Optical Liquid Glass Window */}
                <div className="lg:col-span-6">
                  <div
                    className={`relative overflow-hidden rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-sm dark:border-white/10 ${
                      isDark ? 'lg-preview-backdrop-dark' : 'lg-preview-backdrop-light'
                    }`}
                  >
                    {/* Live Before / After Switcher */}
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Interactive Preview
                      </span>
                      <SegmentedControl
                        size="sm"
                        value={heroPreviewMode}
                        onValueChange={(val) =>
                          setHeroPreviewMode(val === 'original' ? 'original' : 'glass')
                        }
                        items={[
                          { value: 'glass', label: 'Liquid Glass' },
                          { value: 'original', label: 'Original Web' },
                        ]}
                      />
                    </div>

                    <GlassSurface
                      core={core}
                      config={config}
                      category="navigation"
                      systemPrefersDark={systemPrefersDark}
                      active={heroPreviewMode === 'glass'}
                      className={`flex items-center justify-between px-4 py-3 text-xs font-semibold ${
                        heroPreviewMode === 'original'
                          ? 'rounded-xl border border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                          : ''
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Sparkles className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                        <span>Navigation Bar</span>
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-slate-300">
                        {heroPreviewMode === 'glass' ? `${config.blur}px blur` : 'Flat CSS'}
                      </span>
                    </GlassSurface>

                    <div className="mt-3.5 grid grid-cols-2 gap-3.5">
                      <GlassSurface
                        core={core}
                        config={config}
                        category="card"
                        systemPrefersDark={systemPrefersDark}
                        active={heroPreviewMode === 'glass'}
                        className={`p-4 ${
                          heroPreviewMode === 'original'
                            ? 'rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
                            : ''
                        }`}
                      >
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-300">
                          WASM Core
                        </p>
                        <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                          {MEASURED_BUILD_METRICS.wasmBytes} B
                        </p>
                        <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                          {runtimeInfo.backend === 'wasm' ? 'Active in browser' : 'TS fallback'}
                        </p>
                      </GlassSurface>

                      <GlassSurface
                        core={core}
                        config={config}
                        category="card"
                        systemPrefersDark={systemPrefersDark}
                        active={heroPreviewMode === 'glass'}
                        className={`p-4 ${
                          heroPreviewMode === 'original'
                            ? 'rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
                            : ''
                        }`}
                      >
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-300">
                          Package Size
                        </p>
                        <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                          {(MEASURED_BUILD_METRICS.chromiumZipBytes / 1024).toFixed(1)} KB
                        </p>
                        <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                          {detectedProfile.shortName} ready
                        </p>
                      </GlassSurface>
                    </div>

                    <GlassSurface
                      core={core}
                      config={config}
                      category="floating"
                      systemPrefersDark={systemPrefersDark}
                      active={heroPreviewMode === 'glass'}
                      className={`mt-3.5 flex items-center justify-between px-4 py-3 text-xs ${
                        heroPreviewMode === 'original'
                          ? 'rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
                          : ''
                      }`}
                    >
                      <span className="font-medium">
                        {heroPreviewMode === 'glass'
                          ? 'Pure CSS backdrop-filter active'
                          : 'Original website surfaces untouched'}
                      </span>
                      <span className="font-mono tabular-nums text-sky-700 dark:text-sky-300">
                        0 SVG · 0 Canvas
                      </span>
                    </GlassSurface>
                  </div>
                </div>
              </div>
            </section>

            {/* Live Liquid Glass Workbench */}
            <LiveGlassDemo
              core={core}
              runtimeInfo={runtimeInfo}
              config={config}
              onConfigChange={handleConfigChange}
              systemPrefersDark={systemPrefersDark}
            />

            {/* Capabilities & How It Works */}
            <CapabilitiesAndArchitecture
              core={core}
              runtimeInfo={runtimeInfo}
              config={config}
              systemPrefersDark={systemPrefersDark}
            />

            {/* Complete Interactive Lenso UI Component Showcase */}
            <LensoComponentShowcase
              core={core}
              config={config}
              systemPrefersDark={systemPrefersDark}
            />

            {/* Browser-Aware Download & Installation + Compatibility */}
            <DownloadSection
              core={core}
              config={config}
              systemPrefersDark={systemPrefersDark}
              detectedProfile={detectedProfile}
              onAddToBrowser={handleAddToBrowser}
            />
          </main>

          {/* Direct Add-to-Browser Confirmation Modal (Zero Auto-Download) */}
          <QuickInstallModal
            open={installModalProfile !== null}
            onOpenChange={(open) => {
              if (!open) setInstallModalProfile(null);
            }}
            profile={installModalProfile ?? detectedProfile}
            config={config}
            onConfirmAdd={handleConfirmAddToBrowser}
          />

          {/* Quiet Footer */}
          <footer className="border-t border-slate-200/80 py-10 dark:border-white/10">
            <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Swift Liquid Glass</p>
                <p className="mt-1">
                  Apache-2.0 / MIT · Built with Lenso UI, Swift 6 WebAssembly ABI, and pure CSS
                  backdrop-filter.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <a
                  href={CHROMIUM_PACKAGE_URL}
                  download={CHROMIUM_PACKAGE_NAME}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  Chromium MV3 ZIP
                </a>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  GitHub Repository
                </a>
                <a href="#compatibility" className="hover:text-slate-900 dark:hover:text-white">
                  Permissions &amp; Limitations
                </a>
              </div>
            </div>
          </footer>
        </div>
      </GlassProvider>
    </ThemeScope>
  );
}
