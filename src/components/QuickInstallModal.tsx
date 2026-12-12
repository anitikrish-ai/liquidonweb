import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Modal } from '@lenso/ui';
import {
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  GITHUB_RELEASES_URL,
  getConfiguredStoreUrl,
  type BrowserDownloadProfile,
} from '../engine/browserDetect';
import { buildLiquidGlassBookmarklet } from '../engine/bookmarklet';
import { MEASURED_BUILD_METRICS } from '../engine/buildMetrics';
import type { LiquidGlassConfig } from '../engine/types';

interface QuickInstallModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: BrowserDownloadProfile;
  config: LiquidGlassConfig;
  onConfirmAdd: (profile: BrowserDownloadProfile) => void;
}

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function QuickInstallModal({
  open,
  onOpenChange,
  profile,
  config,
  onConfirmAdd,
}: QuickInstallModalProps) {
  const [step, setStep] = useState<'confirm' | 'added'>('confirm');
  const [showManualPackage, setShowManualPackage] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [copiedBookmarklet, setCopiedBookmarklet] = useState(false);
  const [dragHint, setDragHint] = useState(false);
  const bookmarkletLinkRef = useRef<HTMLAnchorElement | null>(null);

  const configuredStoreUrl = useMemo(() => getConfiguredStoreUrl(profile.id), [profile.id]);
  const bookmarkletHref = useMemo(() => buildLiquidGlassBookmarklet(config), [config]);

  const zipBytes =
    profile.id === 'safari'
      ? MEASURED_BUILD_METRICS.safariZipBytes
      : MEASURED_BUILD_METRICS.chromiumZipBytes;

  useEffect(() => {
    if (open) {
      setStep('confirm');
      setShowManualPackage(false);
      setCopiedCmd(false);
      setCopiedBookmarklet(false);
      setDragHint(false);
    }
  }, [open, profile.id]);

  // Attach javascript: bookmarklet href via DOM ref so React 19 emits zero warnings
  useEffect(() => {
    if (step === 'added' && bookmarkletLinkRef.current) {
      bookmarkletLinkRef.current.setAttribute('href', bookmarkletHref);
    }
  }, [step, bookmarkletHref]);

  const handleConfirm = () => {
    onConfirmAdd(profile);
    setStep('added');
  };

  const handleCopyCommand = async () => {
    if (!profile.copyCommand) return;
    try {
      await navigator.clipboard.writeText(profile.copyCommand);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      setCopiedCmd(false);
    }
  };

  const handleCopyBookmarklet = async () => {
    try {
      await navigator.clipboard.writeText(bookmarkletHref);
      setCopiedBookmarklet(true);
      window.setTimeout(() => setCopiedBookmarklet(false), 2200);
    } catch {
      setCopiedBookmarklet(false);
    }
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Backdrop variant="blur" />
      <Modal.Content size="md">
        {step === 'confirm' ? (
          <>
            <Modal.Header>
              <Modal.Title>Add &ldquo;Swift Liquid Glass&rdquo; to {profile.name}?</Modal.Title>
              <Modal.Description>
                <span className="text-slate-800 dark:text-slate-200">
                  Do you want to add the Swift Liquid Glass extension to {profile.name}? No files
                  will be downloaded automatically.
                </span>
              </Modal.Description>
            </Modal.Header>

            <Modal.Body>
              <div className="space-y-3.5">
                <div className="rounded-xl border border-slate-200/90 bg-white/85 p-3.5 shadow-xs dark:border-white/15 dark:bg-slate-900/75">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                    <ShieldCheck
                      className="h-4 w-4 text-sky-600 dark:text-sky-400"
                      aria-hidden="true"
                    />
                    <span>What Swift Liquid Glass can do</span>
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                    <li>• Apply pure CSS backdrop-filter Liquid Glass to the active tab</li>
                    <li>• Transform or restore all eligible open tabs in one click</li>
                    <li>• Save your blur, tint, and site exclusions locally with zero telemetry</li>
                  </ul>
                </div>

                <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                  {configuredStoreUrl
                    ? `Clicking Yes opens the official ${profile.name} store listing for native one-click installation.`
                    : `Clicking Yes activates Liquid Glass in ${profile.shortName} immediately with a zero-download bookmarklet for any site—no ZIP download triggered.`}
                </p>
              </div>
            </Modal.Body>

            <Modal.Footer>
              <div className="flex w-full items-center justify-end gap-2.5">
                <Modal.Close render={<Button variant="bordered" size="sm" />}>
                  Cancel
                </Modal.Close>
                <Button variant="prominent" size="sm" onClick={handleConfirm}>
                  Yes, {profile.addCtaLabel}
                </Button>
              </div>
            </Modal.Footer>
          </>
        ) : (
          <>
            <Modal.Header>
              <Modal.Title>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2
                    className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>Swift Liquid Glass Active for {profile.shortName}</span>
                </span>
              </Modal.Title>
              <Modal.Description>
                <span className="text-slate-800 dark:text-slate-200">
                  {configuredStoreUrl
                    ? `Opened the official ${profile.name} store listing to finish one-click installation.`
                    : `Activated live in this ${profile.name} session with zero downloads. Add the one-click bookmarklet below to use Liquid Glass on any website right away.`}
                </span>
              </Modal.Description>
            </Modal.Header>

            <Modal.Body>
              <div className="space-y-3.5">
                {/* Zero-Download Anywhere Bookmarklet */}
                <div className="rounded-xl border border-slate-200/90 bg-white/90 p-3.5 shadow-xs dark:border-white/15 dark:bg-slate-900/80">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                      <Bookmark className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                      <span>Use on any site (No download)</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyBookmarklet}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-white/10 dark:text-slate-200 cursor-pointer"
                    >
                      {copiedBookmarklet ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    Drag this button onto your {profile.shortName} bookmarks bar, then click it on
                    any website to toggle pure-CSS Liquid Glass on or off:
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
                    <a
                      ref={bookmarkletLinkRef}
                      draggable
                      onClick={(e) => {
                        e.preventDefault();
                        setDragHint(true);
                      }}
                      className="inline-flex cursor-grab items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-sky-700 active:cursor-grabbing"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Swift Liquid Glass</span>
                    </a>
                    {dragHint && (
                      <span className="text-[11px] font-medium text-sky-700 dark:text-sky-300">
                        Drag into your bookmarks bar (or click Copy URL)
                      </span>
                    )}
                  </div>
                </div>

                {/* Honest Browser Security Explanation */}
                <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                  {profile.name} blocks websites from silently auto-installing full Manifest V3
                  toolbar extensions unless installed from its official Web Store.
                </p>

                {/* Optional Manual Full-Extension Package (Never auto-downloaded) */}
                {profile.packageUrl && profile.packageFileName && (
                  <div className="rounded-xl border border-slate-200/80 bg-white/60 p-3 dark:border-white/10 dark:bg-slate-900/55">
                    <button
                      type="button"
                      onClick={() => setShowManualPackage((prev) => !prev)}
                      className="flex w-full items-center justify-between text-left text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                    >
                      <span>Need the full Manifest V3 toolbar extension?</span>
                      {showManualPackage ? (
                        <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
                      )}
                    </button>

                    {showManualPackage && (
                      <div className="mt-3 space-y-2.5 border-t border-slate-200/70 pt-3 dark:border-white/10">
                        {profile.copyCommand && (
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 dark:border-white/15 dark:bg-slate-900">
                            <code className="truncate font-mono text-xs font-semibold text-slate-950 dark:text-white">
                              {profile.copyCommand}
                            </code>
                            <Button variant="bordered" size="sm" onClick={handleCopyCommand}>
                              {copiedCmd ? (
                                <>
                                  <Check
                                    className="mr-1 h-3 w-3 text-emerald-600"
                                    aria-hidden="true"
                                  />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="mr-1 h-3 w-3" aria-hidden="true" />
                                  Copy
                                </>
                              )}
                            </Button>
                          </div>
                        )}

                        <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
                          Unzip the verified package, open{' '}
                          <code className="font-mono">{profile.extensionsPageUrl}</code>, turn on
                          Developer mode, and click Load unpacked.
                        </p>

                        <a
                          href={profile.packageUrl}
                          download={profile.packageFileName}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            Download verified package ({formatKb(zipBytes)})
                          </span>
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </Modal.Body>

            <Modal.Footer>
              <div className="flex w-full items-center justify-between gap-2">
                {configuredStoreUrl ? (
                  <a
                    href={configuredStoreUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
                  >
                    <span>Open {profile.shortName} Store</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  <a
                    href={GITHUB_RELEASES_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-sky-700 dark:text-slate-300 dark:hover:text-sky-400"
                  >
                    <span>GitHub Releases</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
                <Modal.Close render={<Button variant="prominent" size="sm" />}>
                  Done
                </Modal.Close>
              </div>
            </Modal.Footer>
          </>
        )}
      </Modal.Content>
    </Modal>
  );
}
