import { useState } from 'react';
import { Button, Modal } from '@lenso/ui';
import { Check, Copy, Download, ExternalLink } from 'lucide-react';
import {
  GITHUB_RELEASES_URL,
  type BrowserDownloadProfile,
} from '../engine/browserDetect';
import { MEASURED_BUILD_METRICS } from '../engine/buildMetrics';

interface QuickInstallModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: BrowserDownloadProfile;
}

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function QuickInstallModal({
  open,
  onOpenChange,
  profile,
}: QuickInstallModalProps) {
  const [copied, setCopied] = useState(false);

  const zipBytes =
    profile.id === 'safari'
      ? MEASURED_BUILD_METRICS.safariZipBytes
      : MEASURED_BUILD_METRICS.chromiumZipBytes;

  const handleCopy = async () => {
    if (!profile.copyCommand) return;
    try {
      await navigator.clipboard.writeText(profile.copyCommand);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <Modal.Backdrop variant="blur" />
      <Modal.Content size="md">
        <Modal.Header>
          <Modal.Title>{profile.addCtaLabel} — Quick Install</Modal.Title>
          <Modal.Description>
            <span className="text-slate-800 dark:text-slate-200">
              {profile.packageFileName
                ? `Your verified package (${profile.packageFileName}, ${formatKb(zipBytes)}) has been triggered for download. Follow the steps below to finish adding Swift Liquid Glass to ${profile.name}.`
                : profile.storeNote}
            </span>
          </Modal.Description>
        </Modal.Header>

        <Modal.Body>
          <div className="space-y-4">
            {profile.copyCommand && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white/95 px-3.5 py-2.5 shadow-sm dark:border-white/15 dark:bg-slate-900/90">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    {profile.id === 'safari'
                      ? 'macOS Xcode converter command'
                      : `Paste into ${profile.name} address bar`}
                  </p>
                  <code className="block truncate font-mono text-xs font-semibold text-slate-950 dark:text-white">
                    {profile.copyCommand}
                  </code>
                </div>
                <Button
                  variant="bordered"
                  size="sm"
                  onClick={handleCopy}
                >
                  {copied ? (
                    <>
                      <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
            )}

            <ol className="space-y-2.5 rounded-xl bg-white/60 p-3 dark:bg-slate-900/50">
              {profile.steps.slice(0, 4).map((step, idx) => (
                <li
                  key={step}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-900 dark:text-slate-100"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-600/15 font-mono text-[11px] font-semibold tabular-nums text-sky-800 dark:bg-sky-400/20 dark:text-sky-300">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
              Not yet listed on official browser web stores—installs directly from the verified
              local ZIP with zero telemetry.
            </p>
          </div>
        </Modal.Body>

        <Modal.Footer>
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            {profile.packageUrl && profile.packageFileName ? (
              <a
                href={profile.packageUrl}
                download={profile.packageFileName}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download ZIP again</span>
              </a>
            ) : (
              <a
                href={GITHUB_RELEASES_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline dark:text-sky-400"
              >
                <span>View GitHub Releases</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            <Modal.Close render={<Button variant="prominent" size="sm" />}>
              Done
            </Modal.Close>
          </div>
        </Modal.Footer>
      </Modal.Content>
    </Modal>
  );
}
