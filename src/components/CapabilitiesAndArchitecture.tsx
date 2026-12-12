import { MEASURED_BUILD_METRICS } from '../engine/buildMetrics';
import type { LiquidGlassConfig, WasmRuntimeInfo } from '../engine/types';
import type { LiquidGlassWasmExports } from '../engine/wasmBridge';
import { GlassSurface } from './GlassSurface';

interface CapabilitiesAndArchitectureProps {
  core: LiquidGlassWasmExports;
  runtimeInfo: WasmRuntimeInfo;
  config: LiquidGlassConfig;
  systemPrefersDark: boolean;
}

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function CapabilitiesAndArchitecture({
  core,
  runtimeInfo,
  config,
  systemPrefersDark,
}: CapabilitiesAndArchitectureProps) {
  return (
    <div id="how-it-works">
      {/* Capabilities — Asymmetric Bento Layout with Clean Editorial Numbering */}
      <section
        aria-labelledby="capabilities-heading"
        className="mx-auto max-w-6xl px-6 py-20 lg:py-24"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
            Engine Capabilities · Apple HIG Discipline · Zero Runtime Bloat
          </p>
          <h2
            id="capabilities-heading"
            className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-4xl"
          >
            Built for optical clarity and low-power efficiency
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-12">
          <GlassSurface
            core={core}
            config={config}
            category="card"
            systemPrefersDark={systemPrefersDark}
            className="md:col-span-7 p-7"
          >
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              01. Pure CSS backdrop-filter optical renderer
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Every translucent surface is rendered strictly with native CSS{' '}
              <code className="font-mono text-xs">backdrop-filter</code>, multi-stop linear
              gradient specular highlights, hairline borders, and ambient shadows. Zero SVG
              displacement filters, zero Canvas buffers, zero WebGL contexts, and zero texture
              images—keeping GPU memory minimal even across dozens of open tabs.
            </p>
          </GlassSurface>

          <GlassSurface
            core={core}
            config={config}
            category="card"
            systemPrefersDark={systemPrefersDark}
            className="md:col-span-5 p-7"
          >
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              02. Non-destructive DOM transformation
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Original website nodes are never cloned or replaced. Event listeners, React/Vue fiber
              trees, and form state remain untouched. One click on Restore Original strips every
              injected attribute and stylesheet cleanly.
            </p>
          </GlassSurface>

          <GlassSurface
            core={core}
            config={config}
            category="card"
            systemPrefersDark={systemPrefersDark}
            className="md:col-span-5 p-7"
          >
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              03. Batched SPA MutationObserver
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Dynamic modals, menus, and infinite feeds are observed via a WeakSet-tracked observer
              coalesced inside <code className="font-mono text-xs">requestAnimationFrame</code>.
              DOM reads and writes are separated in two clean passes to eliminate layout thrashing.
            </p>
          </GlassSurface>

          <GlassSurface
            core={core}
            config={config}
            category="card"
            systemPrefersDark={systemPrefersDark}
            className="md:col-span-7 p-7"
          >
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              04. Swift 6 Core + Compact WebAssembly ABI
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Surface classification, media-element protection, low-power blur capping, and
              per-category translucency math are authored in zero-dependency Swift 6 under{' '}
              <code className="font-mono text-xs">swift-core/</code> and compiled to an ABI-v
              {runtimeInfo.abiVersion} freestanding WebAssembly binary (
              <span className="font-mono tabular-nums">{MEASURED_BUILD_METRICS.wasmBytes} B</span>)
              with an automatic TypeScript fallback for strict-CSP sites.
            </p>
          </GlassSurface>
        </div>
      </section>

      {/* How It Works + Measured Footprint Strip */}
      <section
        aria-labelledby="architecture-heading"
        className="mx-auto max-w-6xl px-6 py-16 lg:py-20"
      >
        <div className="border-t border-slate-200/80 pt-16 dark:border-white/10">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
                How It Works · Measured Build Output
              </p>
              <h2
                id="architecture-heading"
                className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl"
              >
                Three lightweight stages, zero background drain
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Unpacked extension total: {formatKb(MEASURED_BUILD_METRICS.extensionTotalUnpackedBytes)}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="border-t border-slate-300/70 pt-5 dark:border-white/15">
              <p className="font-mono text-xs tabular-nums text-sky-700 dark:text-sky-400">
                Stage 01 · {MEASURED_BUILD_METRICS.wasmBytes} B WASM
              </p>
              <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                Classify & Score Surfaces
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                The WebAssembly module evaluates element semantics, ARIA roles, geometry, and
                media guards to pick the right material tier while skipping images, videos, and
                full-page wrappers.
              </p>
            </div>

            <div className="border-t border-slate-300/70 pt-5 dark:border-white/15">
              <p className="font-mono text-xs tabular-nums text-sky-700 dark:text-sky-400">
                Stage 02 · {formatKb(MEASURED_BUILD_METRICS.contentJsBytes)} Bridge
              </p>
              <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                Emit Pure CSS Variables
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                A minimal content script stamps <code className="font-mono text-xs">data-lg-surface</code>{' '}
                categories and injects one dynamic stylesheet with light/dark optical tokens and
                reduced-motion fallbacks.
              </p>
            </div>

            <div className="border-t border-slate-300/70 pt-5 dark:border-white/15">
              <p className="font-mono text-xs tabular-nums text-sky-700 dark:text-sky-400">
                Stage 03 · {formatKb(MEASURED_BUILD_METRICS.serviceWorkerBytes)} MV3 Worker
              </p>
              <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                Event-Driven Tab Control
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                The Manifest V3 service worker wakes only when you trigger Current Tab, All Open
                Tabs, or Restore Original—consuming zero idle CPU when your browser is at rest.
              </p>
            </div>
          </div>

          {/* 4-column Measured Performance Strip */}
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              {
                label: 'WebAssembly Core',
                value: `${MEASURED_BUILD_METRICS.wasmBytes} B`,
                sub: '8 exported ABI functions',
              },
              {
                label: 'Chromium MV3 ZIP',
                value: formatKb(MEASURED_BUILD_METRICS.chromiumZipBytes),
                sub: 'Chrome 116+ & Edge 116+',
              },
              {
                label: 'Safari Adapter ZIP',
                value: formatKb(MEASURED_BUILD_METRICS.safariZipBytes),
                sub: 'Includes Xcode converter',
              },
              {
                label: 'WASM Startup Time',
                value: `${runtimeInfo.initMs} ms`,
                sub: runtimeInfo.backend === 'wasm' ? 'Verified in this browser' : 'TS CSP fallback active',
              },
            ].map((metric) => (
              <div
                key={metric.label}
                className="rounded-2xl border border-slate-200/80 bg-white/60 p-5 dark:border-white/10 dark:bg-slate-900/50"
              >
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {metric.label}
                </p>
                <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{metric.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
