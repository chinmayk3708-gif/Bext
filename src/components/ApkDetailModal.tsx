import { useEffect, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  HardDrive,
  Lock,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ApkApp, SiteSettings } from '../types';
import {
  formatDownloads,
  formatFileSize,
  getAuthorizedDownloadUrl,
  isDirectApkVipLocked,
  isMediaFireVipLocked,
  sanitizeSafeUrl,
} from '../utils/security';
import { AppIcon } from './AppIcon';

interface ApkDetailModalProps {
  app: ApkApp | null;
  settings: SiteSettings;
  isVipActive: boolean;
  onClose: () => void;
  onRequestVipUnlock: (app: ApkApp) => void;
  onRecordDownload: (app: ApkApp, source: 'apk' | 'mediafire') => void;
}

export function ApkDetailModal({
  app,
  settings,
  isVipActive,
  onClose,
  onRequestVipUnlock,
  onRecordDownload,
}: ApkDetailModalProps) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    setActiveSlide(0);
  }, [app?.id]);

  useEffect(() => {
    if (!app) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [app, onClose]);

  if (!app) return null;

  const validScreenshots = (app.screenshots || [])
    .map((u) => sanitizeSafeUrl(u))
    .filter((u): u is string => Boolean(u));

  const directLocked = isDirectApkVipLocked(app, settings, isVipActive);
  const mediaFireLocked = isMediaFireVipLocked(app, settings, isVipActive);

  // Link Protection: URLs are strictly null until authorized (never injected into DOM when locked)
  const authorizedDirectUrl = getAuthorizedDownloadUrl(
    app,
    'apk',
    settings,
    isVipActive
  );
  const authorizedMediaFireUrl = getAuthorizedDownloadUrl(
    app,
    'mediafire',
    settings,
    isVipActive
  );

  const hasDirectSlot = Boolean(app.apk_url && app.apk_url.trim().length > 0);
  const hasMediaFireSlot = Boolean(
    app.mediafire_url && app.mediafire_url.trim().length > 0
  );

  const formattedDate = (() => {
    try {
      return new Date(app.updated_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return 'Recently updated';
    }
  })();

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md overflow-y-auto"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="apk-detail-title"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#111116] border border-white/12 shadow-2xl"
        >
          {/* Sticky Top Modal Header */}
          <div className="sticky top-0 z-20 flex items-center justify-between gap-4 px-6 py-4 bg-[#111116]/95 backdrop-blur-lg border-b border-white/10">
            <div className="flex items-center gap-3.5 min-w-0">
              <AppIcon
                src={app.icon_url}
                title={app.title}
                category={app.category}
                sizeClass="w-12 h-12"
                roundedClass="rounded-xl"
              />
              <div className="min-w-0">
                <h2
                  id="apk-detail-title"
                  className="font-display text-lg sm:text-xl font-bold text-white truncate"
                >
                  {app.title}
                </h2>
                <p className="text-xs text-zinc-400 truncate">
                  {app.developer} · {app.category} ·{' '}
                  <span className="font-mono-tabular text-zinc-300">{app.version}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer shrink-0"
              aria-label="Close details"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            {/* Screenshots Gallery */}
            {validScreenshots.length > 0 && (
              <div className="space-y-3">
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-zinc-950 border border-white/10">
                  <img
                    src={validScreenshots[activeSlide] || validScreenshots[0]}
                    alt={`${app.title} screenshot ${activeSlide + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />

                  {validScreenshots.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSlide((prev) =>
                            prev === 0 ? validScreenshots.length - 1 : prev - 1
                          )
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-black/70 text-white border border-white/15 hover:bg-black/90 transition-colors cursor-pointer"
                        aria-label="Previous screenshot"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveSlide((prev) =>
                            prev === validScreenshots.length - 1 ? 0 : prev + 1
                          )
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-black/70 text-white border border-white/15 hover:bg-black/90 transition-colors cursor-pointer"
                        aria-label="Next screenshot"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>

                {validScreenshots.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {validScreenshots.map((shot, idx) => (
                      <button
                        key={shot + idx}
                        type="button"
                        onClick={() => setActiveSlide(idx)}
                        className={`relative w-24 aspect-video rounded-lg overflow-hidden border transition-all shrink-0 cursor-pointer ${
                          activeSlide === idx
                            ? 'border-[var(--accent-cyan)] opacity-100'
                            : 'border-white/10 opacity-55 hover:opacity-85'
                        }`}
                      >
                        <img
                          src={shot}
                          alt={`Thumbnail ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Key Specs Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-y border-white/10">
              <div>
                <p className="text-[11px] text-zinc-500">File Size</p>
                <p className="font-mono-tabular text-sm font-semibold text-white mt-0.5 flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-zinc-400" />
                  {formatFileSize(app.file_size_mb)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Android Req.</p>
                <p className="text-sm font-semibold text-white mt-0.5 flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-zinc-400" />
                  {app.android_req}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Downloads</p>
                <p className="font-mono-tabular text-sm font-semibold text-white mt-0.5 flex items-center gap-1.5">
                  <Download className="w-3.5 h-3.5 text-zinc-400" />
                  {formatDownloads(app.downloads)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-500">Updated</p>
                <p className="text-sm font-semibold text-white mt-0.5 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                  {formattedDate}
                </p>
              </div>
            </div>

            {/* Download Buttons Panel (Link Protected) */}
            <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-sm font-semibold text-white">
                  Download Options
                </h3>
                {settings.vip_gate_enabled && isVipActive && (
                  <span className="text-xs font-medium text-cyan-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    VIP Subscriber Pass Active
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Direct APK Button */}
                {hasDirectSlot &&
                  (directLocked ? (
                    <button
                      type="button"
                      onClick={() => onRequestVipUnlock(app)}
                      className="vip-locked-btn px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>VIP Locked — Subscribe to Unlock</span>
                    </button>
                  ) : authorizedDirectUrl ? (
                    <a
                      href={authorizedDirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      onClick={() => onRecordDownload(app, 'apk')}
                      className="neon-btn-primary px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold text-white flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>
                        Direct APK ({formatFileSize(app.file_size_mb)})
                      </span>
                    </a>
                  ) : null)}

                {/* MediaFire Link Button */}
                {hasMediaFireSlot &&
                  (mediaFireLocked ? (
                    <button
                      type="button"
                      onClick={() => onRequestVipUnlock(app)}
                      className="vip-locked-btn px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>VIP Locked — Subscribe for MediaFire</span>
                    </button>
                  ) : authorizedMediaFireUrl ? (
                    <a
                      href={authorizedMediaFireUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onRecordDownload(app, 'mediafire')}
                      className="px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold text-cyan-100 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 transition-colors flex items-center justify-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4 shrink-0 text-cyan-300" />
                      <span>MediaFire High-Speed Mirror</span>
                    </a>
                  ) : null)}
              </div>

              {(directLocked || mediaFireLocked) && (
                <p className="text-xs text-zinc-400">
                  Apps over {settings.free_size_limit_mb} MB and MediaFire high-speed mirrors are protected for YouTube subscribers. Verify in seconds to unlock all downloads.
                </p>
              )}
            </div>

            {/* Full Description */}
            <div className="space-y-2">
              <h3 className="font-display text-base font-semibold text-white">
                About this Release
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                {app.description}
              </p>
            </div>

            {/* What's New / Changelog */}
            {app.changelog.trim().length > 0 && (
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-white">
                    What&apos;s New / Changelog
                  </h3>
                  <span className="font-mono-tabular text-xs text-zinc-400">
                    {app.version}
                  </span>
                </div>
                <div className="rounded-xl bg-zinc-950/90 border border-white/8 p-4 text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                  {app.changelog}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
