import { useMemo, useState } from 'react';
import { Button, GlassButton, SegmentedControl, Switch } from '@lenso/ui';
import {
  Layers,
  MousePointerClick,
  RotateCcw,
  Search,
  Sparkles,
  Check,
  ShieldAlert,
  Bell,
} from 'lucide-react';
import {
  DEFAULT_GLASS_CONFIG,
  TINT_PALETTES,
  type GlassAnimationMode,
  type GlassThemeMode,
  type GlassTint,
  type LiquidGlassConfig,
  type SurfaceCategoryName,
  type WasmRuntimeInfo,
} from '../engine/types';
import {
  computeSurfaceTokens,
  resolveIsDark,
  type LiquidGlassWasmExports,
} from '../engine/wasmBridge';
import { isRestrictedTabUrl } from '../engine/browserDetect';
import { GlassSurface } from './GlassSurface';

interface LiveGlassDemoProps {
  core: LiquidGlassWasmExports;
  runtimeInfo: WasmRuntimeInfo;
  config: LiquidGlassConfig;
  onConfigChange: (next: LiquidGlassConfig) => void;
  systemPrefersDark: boolean;
}

interface SimulatedTab {
  id: string;
  title: string;
  url: string;
  host: string;
  applied: boolean;
  restricted: boolean;
}

const INITIAL_TABS: SimulatedTab[] = [
  {
    id: 'workspace',
    title: 'Design Notes',
    url: 'https://notes.example.org/liquid-glass',
    host: 'notes.example.org',
    applied: true,
    restricted: false,
  },
  {
    id: 'docs',
    title: 'Swift Reference',
    url: 'https://docs.swift.org/embedded-wasm',
    host: 'docs.swift.org',
    applied: false,
    restricted: false,
  },
  {
    id: 'extensions',
    title: 'Extensions',
    url: 'chrome://extensions',
    host: 'chrome://extensions',
    applied: false,
    restricted: true,
  },
];

const PREVIEW_SURFACES: Array<{ id: string; label: string; category: SurfaceCategoryName }> = [
  { id: 'nav', label: 'Navigation Bar', category: 'navigation' },
  { id: 'sidebar', label: 'Sidebar', category: 'sidebar' },
  { id: 'card-primary', label: 'Summary Card', category: 'card' },
  { id: 'card-metrics', label: 'Activity Card', category: 'card' },
  { id: 'toolbar', label: 'Floating Toolbar', category: 'toolbar' },
  { id: 'notification', label: 'Notification', category: 'notification' },
];

export function LiveGlassDemo({
  core,
  runtimeInfo,
  config,
  onConfigChange,
  systemPrefersDark,
}: LiveGlassDemoProps) {
  const [tabs, setTabs] = useState<SimulatedTab[]>(INITIAL_TABS);
  const [activeTabId, setActiveTabId] = useState<string>('workspace');
  const [selectedManualIds, setSelectedManualIds] = useState<string[]>([
    'nav',
    'card-primary',
    'toolbar',
  ]);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Liquid Glass active on current preview tab'
  );
  const [searchQuery, setSearchQuery] = useState<string>('');

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const isDark = resolveIsDark(config.theme, systemPrefersDark);
  const isSiteExcluded = config.excludedHosts.includes(activeTab.host);
  const effectiveGlassEnabled =
    config.enabled && activeTab.applied && !activeTab.restricted && !isSiteExcluded;

  const isSurfaceGlass = (surfaceId: string) => {
    if (!effectiveGlassEnabled) return false;
    if (config.detectionMode === 'auto') return true;
    return selectedManualIds.includes(surfaceId);
  };

  const handleToggleManualSurface = (surfaceId: string, label: string) => {
    if (config.detectionMode !== 'manual' || !effectiveGlassEnabled) return;
    setSelectedManualIds((prev) => {
      const exists = prev.includes(surfaceId);
      const next = exists ? prev.filter((id) => id !== surfaceId) : [...prev, surfaceId];
      setStatusMessage(
        exists ? `Removed Liquid Glass from ${label}` : `Applied Liquid Glass to ${label}`
      );
      return next;
    });
  };

  const handleApplyCurrentTab = () => {
    if (activeTab.restricted) {
      setStatusMessage('Restricted browser page (chrome://) safely skipped');
      return;
    }
    onConfigChange({ ...config, enabled: true });
    setTabs((prev) => prev.map((t) => (t.id === activeTab.id ? { ...t, applied: true } : t)));
    setStatusMessage(`Applied Liquid Glass to ${activeTab.title}`);
  };

  const handleApplyAllTabs = () => {
    onConfigChange({ ...config, enabled: true });
    let appliedCount = 0;
    let skippedCount = 0;
    setTabs((prev) =>
      prev.map((t) => {
        if (isRestrictedTabUrl(t.url)) {
          skippedCount += 1;
          return { ...t, applied: false };
        }
        appliedCount += 1;
        return { ...t, applied: true };
      })
    );
    setStatusMessage(`Applied to ${appliedCount} eligible tabs · ${skippedCount} restricted skipped`);
  };

  const handleRestoreOriginal = () => {
    setTabs((prev) => prev.map((t) => (t.id === activeTab.id ? { ...t, applied: false } : t)));
    setStatusMessage(`Restored original DOM appearance on ${activeTab.title}`);
  };

  const handleResetDefaults = () => {
    onConfigChange({ ...DEFAULT_GLASS_CONFIG, theme: config.theme });
    setTabs(INITIAL_TABS);
    setStatusMessage('Reset customization sliders to Apple Liquid Glass defaults');
  };

  const handleToggleExcludeSite = () => {
    if (activeTab.restricted) return;
    const exists = config.excludedHosts.includes(activeTab.host);
    const excludedHosts = exists
      ? config.excludedHosts.filter((h) => h !== activeTab.host)
      : [...config.excludedHosts, activeTab.host];
    onConfigChange({ ...config, excludedHosts });
    setStatusMessage(
      exists ? `Re-enabled ${activeTab.host}` : `Excluded ${activeTab.host} from automatic glass`
    );
  };

  const cardTokens = useMemo(
    () => computeSurfaceTokens(core, config, 'card', systemPrefersDark),
    [core, config, systemPrefersDark]
  );

  const navTokens = useMemo(
    () => computeSurfaceTokens(core, config, 'navigation', systemPrefersDark),
    [core, config, systemPrefersDark]
  );

  const activeSurfaceCount = PREVIEW_SURFACES.filter((s) => isSurfaceGlass(s.id)).length;

  return (
    <section
      id="demo"
      aria-labelledby="demo-heading"
      className="mx-auto max-w-6xl px-6 py-20 lg:py-24"
    >
      <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
            Live Extension Workbench · Pure CSS backdrop-filter · Real WASM Token Engine
          </p>
          <h2
            id="demo-heading"
            className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-4xl"
          >
            Inspect every control before you install
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            Adjust the extension popup controls on the left. Every change invokes the live{' '}
            <code className="font-mono text-sm text-sky-700 dark:text-sky-300">
              liquid-glass-core.wasm
            </code>{' '}
            optical calculator and updates pure CSS variables on the preview DOM without replacing a
            single element.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          <span>
            Engine: {runtimeInfo.backend === 'wasm' ? 'WebAssembly' : 'TS Fallback'} v
            {runtimeInfo.abiVersion}
          </span>
          <span aria-hidden="true">·</span>
          <span>{runtimeInfo.wasmBytes || 1579} B</span>
          <span aria-hidden="true">·</span>
          <span>{runtimeInfo.initMs} ms</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left column: Faithful Extension Popup built with real Lenso UI components */}
        <GlassSurface
          core={core}
          config={{ ...config, enabled: true }}
          category="panel"
          systemPrefersDark={systemPrefersDark}
          className="lg:col-span-5 p-6"
          aria-label="Extension Popup Controls"
        >
          <div className="flex items-center justify-between gap-4 border-b border-slate-900/10 pb-4 dark:border-white/10">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Extension Popup
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{activeTab.host}</p>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {config.enabled ? 'Enabled' : 'Disabled'}
              </span>
              <Switch
                aria-label="Enable Liquid Glass"
                checked={config.enabled}
                onCheckedChange={(checked) => {
                  onConfigChange({ ...config, enabled: checked });
                  setStatusMessage(checked ? 'Liquid Glass enabled' : 'Liquid Glass paused');
                }}
              >
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
              </Switch>
            </div>
          </div>

          {/* Primary Extension Actions */}
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Button
              variant="prominent"
              size="sm"
              style={{ width: '100%' }}
              onClick={handleApplyCurrentTab}
            >
              Apply to Tab
            </Button>
            <GlassButton
              size="sm"
              style={{ width: '100%' }}
              onClick={handleApplyAllTabs}
            >
              All Open Tabs
            </GlassButton>
            <Button
              variant="bordered"
              size="sm"
              style={{ width: '100%' }}
              onClick={handleRestoreOriginal}
            >
              Restore Original
            </Button>
            <Button
              variant="borderless"
              size="sm"
              style={{ width: '100%' }}
              onClick={handleResetDefaults}
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Reset Defaults
            </Button>
          </div>

          {/* 1-Click Optical Material Presets */}
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Material Presets
            </p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Material presets">
              {(
                [
                  {
                    id: 'daylight',
                    label: 'Daylight',
                    patch: {
                      blur: 18,
                      transparency: 62,
                      saturation: 175,
                      highlights: 68,
                      tint: 'neutral' as GlassTint,
                      theme: 'light' as GlassThemeMode,
                      lowPowerMode: false,
                    },
                  },
                  {
                    id: 'crystal',
                    label: 'Crystal',
                    patch: {
                      blur: 24,
                      transparency: 80,
                      saturation: 210,
                      highlights: 88,
                      tint: 'ice' as GlassTint,
                      theme: 'light' as GlassThemeMode,
                      lowPowerMode: false,
                    },
                  },
                  {
                    id: 'midnight',
                    label: 'Midnight',
                    patch: {
                      blur: 22,
                      transparency: 68,
                      saturation: 195,
                      highlights: 74,
                      tint: 'cobalt' as GlassTint,
                      theme: 'dark' as GlassThemeMode,
                      lowPowerMode: false,
                    },
                  },
                  {
                    id: 'sage',
                    label: 'Botanical',
                    patch: {
                      blur: 16,
                      transparency: 58,
                      saturation: 165,
                      highlights: 60,
                      tint: 'emerald' as GlassTint,
                      lowPowerMode: false,
                    },
                  },
                  {
                    id: 'eco',
                    label: 'Low-Power',
                    patch: {
                      blur: 12,
                      transparency: 54,
                      saturation: 145,
                      highlights: 45,
                      lowPowerMode: true,
                    },
                  },
                ] as const
              ).map((preset) => {
                const isActive = Object.entries(preset.patch).every(
                  ([key, value]) => config[key as keyof LiquidGlassConfig] === value
                );
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      onConfigChange({ ...config, enabled: true, ...preset.patch });
                      setStatusMessage(`Applied ${preset.label} preset`);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'border-sky-500 bg-sky-600 text-white shadow-sm dark:border-sky-400 dark:bg-sky-500 dark:text-white'
                        : 'border-slate-300/70 bg-white/65 text-slate-700 hover:bg-white hover:text-slate-900 dark:border-white/15 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detection Mode & Theme Segmented Controls */}
          <div className="mt-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Detection
              </span>
              <SegmentedControl
                size="sm"
                value={config.detectionMode}
                onValueChange={(val) => {
                  const mode = val === 'manual' ? 'manual' : 'auto';
                  onConfigChange({ ...config, detectionMode: mode });
                  setStatusMessage(
                    mode === 'manual'
                      ? 'Manual selection active — click elements inside the preview'
                      : 'Automatic DOM detection active'
                  );
                }}
                items={[
                  { value: 'auto', label: 'Automatic' },
                  { value: 'manual', label: 'Manual Pick' },
                ]}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Theme
              </span>
              <SegmentedControl
                size="sm"
                value={config.theme}
                onValueChange={(val) => {
                  const nextTheme = (val as GlassThemeMode) || 'auto';
                  onConfigChange({ ...config, theme: nextTheme });
                }}
                items={[
                  { value: 'auto', label: 'Auto' },
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                ]}
              />
            </div>
          </div>

          {/* 7 Precision Sliders */}
          <div className="mt-5 space-y-3 border-t border-slate-900/10 pt-4 dark:border-white/10">
            {(
              [
                { key: 'blur', label: 'Blur', min: 0, max: 32, unit: 'px' },
                { key: 'transparency', label: 'Transparency', min: 0, max: 100, unit: '%' },
                { key: 'saturation', label: 'Saturation', min: 100, max: 240, unit: '%' },
                { key: 'highlights', label: 'Highlights', min: 0, max: 100, unit: '%' },
                { key: 'borders', label: 'Borders', min: 0, max: 100, unit: '%' },
                { key: 'shadows', label: 'Shadows', min: 0, max: 100, unit: '%' },
                { key: 'cornerRadius', label: 'Corner Radius', min: 0, max: 28, unit: 'px' },
              ] as const
            ).map((item) => (
              <label key={item.key} className="block">
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {item.label}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {config[item.key]}
                    {item.unit}
                  </span>
                </div>
                <input
                  type="range"
                  aria-label={item.label}
                  min={item.min}
                  max={item.max}
                  value={config[item.key]}
                  onChange={(e) =>
                    onConfigChange({ ...config, [item.key]: Number(e.target.value) })
                  }
                  className="h-1.5 w-full cursor-pointer accent-sky-600"
                />
              </label>
            ))}
          </div>

          {/* Tint & Animation & Low-Power Row */}
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-900/10 pt-4 dark:border-white/10">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Adaptive Tint
              </span>
              <select
                aria-label="Adaptive Tint"
                value={config.tint}
                onChange={(e) =>
                  onConfigChange({ ...config, tint: e.target.value as GlassTint })
                }
                className="w-full rounded-lg border border-slate-300/70 bg-white/75 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:border-white/15 dark:bg-slate-900/70 dark:text-slate-100"
              >
                {(Object.keys(TINT_PALETTES) as GlassTint[]).map((key) => (
                  <option key={key} value={key}>
                    {TINT_PALETTES[key].label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Animation
              </span>
              <select
                aria-label="Animation"
                value={config.animation}
                onChange={(e) =>
                  onConfigChange({
                    ...config,
                    animation: e.target.value as GlassAnimationMode,
                  })
                }
                className="w-full rounded-lg border border-slate-300/70 bg-white/75 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:border-white/15 dark:bg-slate-900/70 dark:text-slate-100"
              >
                <option value="smooth">Smooth (190ms)</option>
                <option value="reduced">Reduced (110ms)</option>
                <option value="none">None (0ms)</option>
              </select>
            </label>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-900/10 pt-3.5 text-xs dark:border-white/10">
            <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={config.lowPowerMode}
                onChange={(e) =>
                  onConfigChange({ ...config, lowPowerMode: e.target.checked })
                }
                className="accent-sky-600"
              />
              <span>Low-power GPU cap (14px max blur)</span>
            </label>

            <button
              type="button"
              onClick={handleToggleExcludeSite}
              disabled={activeTab.restricted}
              className="font-medium text-sky-700 hover:underline disabled:opacity-40 dark:text-sky-400"
            >
              {isSiteExcluded ? `Include ${activeTab.host}` : `Exclude ${activeTab.host}`}
            </button>
          </div>
        </GlassSurface>

        {/* Right column: Multi-Tab Live Browser Preview */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/80 shadow-sm dark:border-white/10 dark:bg-slate-900/80">
            {/* Browser Tab Bar */}
            <div
              className="flex items-center gap-2 overflow-x-auto border-b border-slate-200/80 bg-slate-100/80 px-4 py-2.5 dark:border-white/10 dark:bg-slate-950/60"
              role="tablist"
              aria-label="Simulated browser tabs"
            >
              {tabs.map((tab) => {
                const selected = tab.id === activeTab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTabId(tab.id)}
                    className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      selected
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <span>{tab.title}</span>
                    {tab.restricted ? (
                      <span className="text-[11px] text-amber-600 dark:text-amber-400">
                        Restricted
                      </span>
                    ) : tab.applied && config.enabled && !config.excludedHosts.includes(tab.host) ? (
                      <Check className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Address bar & live status */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 px-4 py-2 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
              <span className="truncate font-mono">{activeTab.url}</span>
              <span
                role="status"
                aria-live="polite"
                className="shrink-0 font-medium text-slate-700 dark:text-slate-300"
              >
                {statusMessage}
              </span>
            </div>

            {/* Live Webpage Surface */}
            {activeTab.restricted ? (
              <div className="flex min-h-[460px] flex-col items-center justify-center p-10 text-center">
                <ShieldAlert className="h-10 w-10 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <h4 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                  Restricted Browser Page Protected
                </h4>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Chromium and Safari intentionally block content script injection on{' '}
                  <code className="font-mono">chrome://extensions</code> and browser settings pages.
                  When you click &ldquo;Apply to All Tabs&rdquo;, Swift Liquid Glass automatically skips
                  restricted tabs without throwing errors.
                </p>
                <div className="mt-5">
                  <Button
                    variant="bordered"
                    size="sm"
                    onClick={() => setActiveTabId('workspace')}
                  >
                    Return to Eligible Tab
                  </Button>
                </div>
              </div>
            ) : (
              <div
                data-testid="live-preview-stage"
                data-glass-enabled={effectiveGlassEnabled ? 'true' : 'false'}
                className={`relative min-h-[460px] p-5 transition-colors ${
                  isDark ? 'lg-preview-backdrop-dark text-slate-100' : 'lg-preview-backdrop-light text-slate-900'
                }`}
              >
                {config.detectionMode === 'manual' && effectiveGlassEnabled && (
                  <div className="mb-3 flex items-center gap-2 text-xs font-medium text-sky-800 dark:text-sky-200">
                    <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Manual selection mode: click any panel below to toggle Liquid Glass on that
                      element individually.
                    </span>
                  </div>
                )}

                {/* Preview Navigation Bar */}
                <GlassSurface
                  core={core}
                  config={config}
                  category="navigation"
                  systemPrefersDark={systemPrefersDark}
                  active={isSurfaceGlass('nav')}
                  onClick={() => handleToggleManualSurface('nav', 'Navigation Bar')}
                  className={`flex items-center justify-between gap-4 px-4 py-3 ${
                    !isSurfaceGlass('nav')
                      ? 'rounded-xl border border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                      : ''
                  } ${config.detectionMode === 'manual' ? 'cursor-crosshair' : ''}`}
                >
                  <div className="flex items-center gap-3">
                    <Layers className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                    <span className="text-sm font-semibold">{activeTab.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                      <input
                        type="search"
                        aria-label="Filter preview notes"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Filter..."
                        className="w-32 rounded-lg border border-slate-300/60 bg-white/60 py-1 pl-8 pr-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/40 dark:border-white/15 dark:bg-slate-900/50 dark:text-white sm:w-40"
                      />
                    </div>
                  </div>
                </GlassSurface>

                {/* Preview Main Split: Sidebar + Cards */}
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
                  {/* Sidebar */}
                  <GlassSurface
                    core={core}
                    config={config}
                    category="sidebar"
                    systemPrefersDark={systemPrefersDark}
                    active={isSurfaceGlass('sidebar')}
                    onClick={() => handleToggleManualSurface('sidebar', 'Sidebar')}
                    className={`sm:col-span-4 p-3.5 ${
                      !isSurfaceGlass('sidebar')
                        ? 'rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
                        : ''
                    } ${config.detectionMode === 'manual' ? 'cursor-crosshair' : ''}`}
                  >
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Workspace
                    </p>
                    <ul className="mt-2.5 space-y-1.5 text-xs font-medium">
                      {['Optical Materials', 'Spatial Depth', 'Contrast Budget', 'Motion Curves']
                        .filter((item) =>
                          item.toLowerCase().includes(searchQuery.trim().toLowerCase())
                        )
                        .map((item, idx) => (
                          <li
                            key={item}
                            className={`rounded-lg px-2.5 py-1.5 ${
                              idx === 0
                                ? 'bg-sky-600/15 text-sky-800 dark:bg-sky-400/20 dark:text-sky-200'
                                : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {item}
                          </li>
                        ))}
                    </ul>
                  </GlassSurface>

                  {/* Content Cards */}
                  <div className="sm:col-span-8 flex flex-col gap-4">
                    <GlassSurface
                      core={core}
                      config={config}
                      category="card"
                      systemPrefersDark={systemPrefersDark}
                      active={isSurfaceGlass('card-primary')}
                      onClick={() => handleToggleManualSurface('card-primary', 'Summary Card')}
                      className={`p-4 ${
                        !isSurfaceGlass('card-primary')
                          ? 'rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
                          : ''
                      } ${config.detectionMode === 'manual' ? 'cursor-crosshair' : ''}`}
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold">Non-Destructive DOM Surface</h4>
                        <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {activeSurfaceCount}/{PREVIEW_SURFACES.length} glass
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        Existing elements keep their original React/Vue state, event handlers, and
                        layout flow. Only CSS custom properties and{' '}
                        <code className="font-mono">data-lg-surface</code> attributes are attached.
                      </p>
                    </GlassSurface>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <GlassSurface
                        core={core}
                        config={config}
                        category="card"
                        systemPrefersDark={systemPrefersDark}
                        active={isSurfaceGlass('card-metrics')}
                        onClick={() => handleToggleManualSurface('card-metrics', 'Activity Card')}
                        className={`p-4 ${
                          !isSurfaceGlass('card-metrics')
                            ? 'rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
                            : ''
                        } ${config.detectionMode === 'manual' ? 'cursor-crosshair' : ''}`}
                      >
                        <p className="text-xs text-slate-500 dark:text-slate-400">Computed Blur</p>
                        <p className="mt-1 font-mono text-base font-semibold tabular-nums whitespace-nowrap">
                          {cardTokens.blurPx}px · {navTokens.blurPx}px
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                          Card vs. Navigation hierarchy
                        </p>
                      </GlassSurface>

                      <GlassSurface
                        core={core}
                        config={config}
                        category="notification"
                        systemPrefersDark={systemPrefersDark}
                        active={isSurfaceGlass('notification')}
                        onClick={() => handleToggleManualSurface('notification', 'Notification')}
                        className={`p-4 ${
                          !isSurfaceGlass('notification')
                            ? 'rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
                            : ''
                        } ${config.detectionMode === 'manual' ? 'cursor-crosshair' : ''}`}
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold">
                          <Bell className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                          <span>SPA Observer Ready</span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                          Batched via requestAnimationFrame to transform dynamic popovers and drawers
                          without layout thrashing.
                        </p>
                      </GlassSurface>
                    </div>
                  </div>
                </div>

                {/* Floating Toolbar */}
                <div className="mt-4 flex justify-center">
                  <GlassSurface
                    core={core}
                    config={config}
                    category="toolbar"
                    systemPrefersDark={systemPrefersDark}
                    active={isSurfaceGlass('toolbar')}
                    onClick={() => handleToggleManualSurface('toolbar', 'Floating Toolbar')}
                    className={`inline-flex items-center gap-4 px-5 py-2.5 text-xs font-medium ${
                      !isSurfaceGlass('toolbar')
                        ? 'rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800'
                        : ''
                    } ${config.detectionMode === 'manual' ? 'cursor-crosshair' : ''}`}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                    <span className="font-mono tabular-nums">
                      backdrop-filter: blur({navTokens.blurPx}px) saturate({navTokens.saturationPct}
                      %)
                    </span>
                  </GlassSurface>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
