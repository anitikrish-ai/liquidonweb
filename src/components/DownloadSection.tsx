import { useEffect, useState } from 'react';
import { Button, GlassButton } from '@lenso/ui';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Info,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import {
  BROWSER_PROFILES,
  CHROMIUM_PACKAGE_NAME,
  CHROMIUM_PACKAGE_URL,
  GITHUB_RELEASES_URL,
  GITHUB_REPO_URL,
  SAFARI_PACKAGE_NAME,
  SAFARI_PACKAGE_URL,
  type BrowserDownloadProfile,
  type BrowserId,
} from '../engine/browserDetect';
import { MEASURED_BUILD_METRICS } from '../engine/buildMetrics';
import type { LiquidGlassConfig } from '../engine/types';
import type { LiquidGlassWasmExports } from '../engine/wasmBridge';
import { GlassSurface } from './GlassSurface';

interface DownloadSectionProps {
  core: LiquidGlassWasmExports;
  config: LiquidGlassConfig;
  systemPrefersDark: boolean;
  detectedProfile: BrowserDownloadProfile;
  onAddToBrowser: (profile: BrowserDownloadProfile) => void;
}

const SELECTABLE_BROWSERS: BrowserId[] = [
  'chrome',
  'edge',
  'safari',
  'brave',
  'opera',
  'vivaldi',
  'firefox',
  'unsupported',
];

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function DownloadSection({
  core,
  config,
  systemPrefersDark,
  detectedProfile,
  onAddToBrowser,
}: DownloadSectionProps) {
  const [selectedBrowserId, setSelectedBrowserId] = useState<BrowserId>(detectedProfile.id);
  const [downloadFeedback, setDownloadFeedback] = useState<string>('');
  const [copiedCmd, setCopiedCmd] = useState<boolean>(false);

  useEffect(() => {
    setSelectedBrowserId(detectedProfile.id);
  }, [detectedProfile.id]);

  const activeProfile = BROWSER_PROFILES[selectedBrowserId];
  const isDetectedSelection = activeProfile.id === detectedProfile.id;
  const activeZipBytes =
    activeProfile.packageUrl === SAFARI_PACKAGE_URL
      ? MEASURED_BUILD_METRICS.safariZipBytes
      : MEASURED_BUILD_METRICS.chromiumZipBytes;

  const handleCopyCommand = async () => {
    if (!activeProfile.copyCommand) return;
    try {
      await navigator.clipboard.writeText(activeProfile.copyCommand);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      setCopiedCmd(false);
    }
  };

  return (
    <div id="download">
      <section
        aria-labelledby="download-heading"
        className="mx-auto max-w-6xl px-6 py-20 lg:py-24"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
            Detected Browser: {detectedProfile.name} · Verified Local Extension Packages
          </p>
          <h2
            id="download-heading"
            className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-4xl"
          >
            Download Liquid Glass
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            Bring a premium Liquid Glass experience to your browser. Add it directly to{' '}
            <strong className="font-semibold text-slate-900 dark:text-white">
              {detectedProfile.name}
            </strong>{' '}
            or select another browser below for exact installation steps and verified ZIP packages.
          </p>
        </div>

        {/* Browser Selector Bar */}
        <div
          className="mt-8 flex flex-wrap gap-2"
          role="tablist"
          aria-label="Choose target browser"
        >
          {SELECTABLE_BROWSERS.map((id) => {
            const profile = BROWSER_PROFILES[id];
            const selected = id === selectedBrowserId;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setSelectedBrowserId(id);
                  setDownloadFeedback('');
                  setCopiedCmd(false);
                }}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  selected
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'border border-slate-200 bg-white/70 text-slate-700 hover:bg-white dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {profile.shortName}
                {id === detectedProfile.id ? ' (Detected)' : ''}
              </button>
            );
          })}
        </div>

        {/* Active Browser Installation Card */}
        <GlassSurface
          core={core}
          config={config}
          category="panel"
          systemPrefersDark={systemPrefersDark}
          className="mt-6 p-7 sm:p-8"
        >
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Left: Heading, Honest Store Status, Direct Add to [Browser Name] CTA */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {activeProfile.supportLabel} · {activeProfile.minVersion}
                </p>
                <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {activeProfile.supportTier === 'unsupported'
                    ? `${activeProfile.name} is not currently supported`
                    : `Add Liquid Glass to ${activeProfile.name}`}
                </h3>
                {isDetectedSelection && (
                  <p className="mt-1 text-xs font-medium text-sky-700 dark:text-sky-400">
                    Automatically matched to your current browser
                  </p>
                )}

                <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeProfile.storeNote}
                </p>

                {/* Honest Publication Notice */}
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white/55 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-white/10 dark:bg-slate-950/40 dark:text-slate-300">
                  {activeProfile.supportTier === 'unsupported' ? (
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Info
                      className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {activeProfile.supportTier === 'unsupported'
                      ? 'Official support is currently verified on Google Chrome 116+, Microsoft Edge 116+, and Safari 17+ (via Xcode adapter).'
                      : `Direct local package (${formatKb(activeZipBytes)}): Not yet listed on official browser web stores—installs cleanly via ${activeProfile.extensionsPageUrl}.`}
                  </span>
                </div>
              </div>

              {/* Functional Real Add to [Browser Name] & Optional Explicit ZIP Actions */}
              <div className="space-y-3">
                {activeProfile.packageUrl && activeProfile.packageFileName ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onAddToBrowser(activeProfile)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-sky-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{activeProfile.addCtaLabel}</span>
                    </button>
                    <a
                      href={activeProfile.packageUrl}
                      download={activeProfile.packageFileName}
                      onClick={() =>
                        setDownloadFeedback(
                          `Downloading ${activeProfile.packageFileName} (${formatKb(activeZipBytes)})`
                        )
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300/80 bg-white/65 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-white dark:border-white/15 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Or download verified ZIP directly ({formatKb(activeZipBytes)})
                      </span>
                    </a>
                  </>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    <a
                      href={CHROMIUM_PACKAGE_URL}
                      download={CHROMIUM_PACKAGE_NAME}
                      onClick={() =>
                        setDownloadFeedback(
                          `Downloading ${CHROMIUM_PACKAGE_NAME} (${formatKb(MEASURED_BUILD_METRICS.chromiumZipBytes)})`
                        )
                      }
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white/80 px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-white dark:border-white/15 dark:bg-slate-800/80 dark:text-white whitespace-nowrap"
                    >
                      <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        Download Chromium MV3 ZIP ({formatKb(MEASURED_BUILD_METRICS.chromiumZipBytes)})
                      </span>
                    </a>
                    <a
                      href={SAFARI_PACKAGE_URL}
                      download={SAFARI_PACKAGE_NAME}
                      onClick={() =>
                        setDownloadFeedback(
                          `Downloading ${SAFARI_PACKAGE_NAME} (${formatKb(MEASURED_BUILD_METRICS.safariZipBytes)})`
                        )
                      }
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white/80 px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-white dark:border-white/15 dark:bg-slate-800/80 dark:text-white whitespace-nowrap"
                    >
                      <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        Download Safari Adapter ZIP ({formatKb(MEASURED_BUILD_METRICS.safariZipBytes)})
                      </span>
                    </a>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <a
                    href={GITHUB_RELEASES_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-sky-700 dark:text-slate-300 dark:hover:text-sky-400"
                  >
                    <span>Fallback: GitHub Releases</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-sky-700 dark:text-slate-300 dark:hover:text-sky-400"
                  >
                    <span>Source Repository</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>

                {downloadFeedback && (
                  <p
                    role="status"
                    aria-live="polite"
                    className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{downloadFeedback}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Right: Browser-Specific Step-by-Step Instructions */}
            <div className="lg:col-span-7 border-t border-slate-200/80 pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0 dark:border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Step-by-step installation for {activeProfile.name}
                </h4>
                {activeProfile.copyCommand && (
                  <button
                    type="button"
                    onClick={handleCopyCommand}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 bg-slate-900/5 px-2.5 py-1 font-mono text-xs text-slate-700 transition-colors hover:bg-slate-900/10 dark:border-white/15 dark:bg-white/10 dark:text-slate-200 dark:hover:bg-white/15"
                  >
                    <span>{activeProfile.copyCommand}</span>
                    {copiedCmd ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>

              <ol className="mt-4 space-y-3">
                {activeProfile.steps.map((step, index) => (
                  <li key={step} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-600/12 font-mono text-xs font-semibold tabular-nums text-sky-700 dark:bg-sky-400/20 dark:text-sky-300">
                      {index + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>

              <div className="mt-6 border-t border-slate-200/70 pt-4 dark:border-white/10">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Browser-specific notes
                </p>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeProfile.notes.map((note) => (
                    <li key={note}>• {note}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </GlassSurface>
      </section>

      {/* Supported Browsers, Permissions & Genuine Limitations */}
      <section
        id="compatibility"
        aria-labelledby="compatibility-heading"
        className="mx-auto max-w-6xl px-6 py-16 lg:py-20"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Supported Browsers Table */}
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400">
              Verified Compatibility Matrix
            </p>
            <h2
              id="compatibility-heading"
              className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
            >
              Supported browsers and installation models
            </h2>

            <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/65 dark:border-white/10 dark:bg-slate-900/50">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 text-xs font-semibold text-slate-500 dark:border-white/10 dark:text-slate-400">
                    <th className="px-4 py-3">Browser</th>
                    <th className="px-4 py-3">Minimum Version</th>
                    <th className="px-4 py-3">Package & Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 text-slate-700 dark:divide-white/10 dark:text-slate-200">
                  <tr>
                    <td className="px-4 py-3 font-medium">Google Chrome</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">116+</td>
                    <td className="px-4 py-3 text-xs">Chromium MV3 ZIP · chrome://extensions</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Microsoft Edge</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">116+</td>
                    <td className="px-4 py-3 text-xs">Chromium MV3 ZIP · edge://extensions</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Safari (macOS)</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">17+</td>
                    <td className="px-4 py-3 text-xs">Separate Safari Adapter · Xcode converter</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Brave / Opera / Vivaldi</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">Chromium 116+</td>
                    <td className="px-4 py-3 text-xs">Chromium MV3 ZIP · browser-specific extensions page</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium">Mozilla Firefox</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">Not in v1.0</td>
                    <td className="px-4 py-3 text-xs">Requires separate Gecko MV3 profile</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Permissions & Genuine Limitations */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <ShieldCheck className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <span>Minimum Necessary Manifest V3 Permissions</span>
              </div>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-4 border-b border-slate-200/70 pb-2.5 dark:border-white/10">
                  <dt className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                    activeTab
                  </dt>
                  <dd className="text-right text-xs text-slate-600 dark:text-slate-300">
                    Transforms the current page only when requested.
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-slate-200/70 pb-2.5 dark:border-white/10">
                  <dt className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                    scripting & tabs
                  </dt>
                  <dd className="text-right text-xs text-slate-600 dark:text-slate-300">
                    Applies or restores Liquid Glass across eligible open tabs.
                  </dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-slate-200/70 pb-2.5 dark:border-white/10">
                  <dt className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                    storage
                  </dt>
                  <dd className="text-right text-xs text-slate-600 dark:text-slate-300">
                    Stores sliders, per-site presets, and host exclusions locally.
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white/60 p-5 text-xs leading-relaxed text-slate-600 dark:border-white/10 dark:bg-slate-900/50 dark:text-slate-300">
              <p className="font-semibold text-slate-900 dark:text-white">
                Documented Genuine Limitations
              </p>
              <ul className="mt-2 space-y-1.5">
                <li>
                  • Rebuilding the Swift 6 source (<code className="font-mono">swift-core/</code>)
                  directly with <code className="font-mono">swiftc</code> requires a host with
                  Swift 6.2+ and the SwiftWasm SDK; this repository ships the verified ABI-identical
                  1.6 KB <code className="font-mono">.wasm</code> binary plus reproducible build
                  scripts.
                </li>
                <li>
                  • Sites enforcing strict <code className="font-mono">wasm-unsafe-eval</code>{' '}
                  blocking automatically fall back to the parity TypeScript core.
                </li>
                <li>
                  • Browser internal pages (<code className="font-mono">chrome://</code>,{' '}
                  <code className="font-mono">edge://</code>) and web store pages cannot be modified
                  by extensions.
                </li>
              </ul>
            </div>

            <div className="flex items-center gap-3">
              <GlassButton
                size="sm"
                onClick={() => {
                  const el = document.getElementById('demo');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Try Live Workbench
              </GlassButton>
              <Button
                variant="borderless"
                size="sm"
                onClick={() => {
                  const el = document.getElementById('components');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Browse Lenso Gallery
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
