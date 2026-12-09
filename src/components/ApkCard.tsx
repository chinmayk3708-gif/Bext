import { Download, HardDrive, Lock, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import type { ApkApp, SiteSettings } from '../types';
import {
  formatDownloads,
  formatFileSize,
  isCardVipLocked,
} from '../utils/security';
import { AppIcon } from './AppIcon';

interface ApkCardProps {
  app: ApkApp;
  settings: SiteSettings;
  isVipActive: boolean;
  index: number;
  onOpenDetail: (app: ApkApp) => void;
  onDownloadOrUnlock: (app: ApkApp) => void;
}

export function ApkCard({
  app,
  settings,
  isVipActive,
  index,
  onOpenDetail,
  onDownloadOrUnlock,
}: ApkCardProps) {
  const locked = isCardVipLocked(app, settings, isVipActive);
  const isVipEligible =
    settings.vip_gate_enabled &&
    (Number(app.file_size_mb) > Number(settings.free_size_limit_mb) ||
      Boolean(app.mediafire_url));

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.32,
        delay: Math.min(index * 0.04, 0.24),
        ease: [0.16, 1, 0.3, 1],
      }}
      onClick={() => onOpenDetail(app)}
      className="glass-panel glass-panel-hover rounded-2xl p-5 flex flex-col justify-between gap-4 cursor-pointer group"
    >
      <div>
        {/* Top Row: Icon + Title + Version */}
        <div className="flex items-start gap-3.5">
          <AppIcon
            src={app.icon_url}
            title={app.title}
            category={app.category}
            sizeClass="w-14 h-14"
            roundedClass="rounded-xl"
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-base font-bold text-white group-hover:text-cyan-200 transition-colors truncate">
                {app.title}
              </h3>
              <span className="font-mono-tabular text-[11px] font-medium text-zinc-300 bg-white/6 border border-white/10 px-2 py-0.5 rounded-md shrink-0">
                {app.version}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-zinc-400 mt-1 truncate">
              <span className="truncate">{app.developer}</span>
              <span aria-hidden="true">·</span>
              <span className="text-zinc-300 shrink-0">{app.category}</span>
            </div>
          </div>
        </div>

        {/* Short Description */}
        <p className="text-sm text-zinc-400 leading-relaxed mt-3.5 line-clamp-2 min-h-[2.75rem]">
          {app.short_description}
        </p>

        {/* Clean Tabular Stats Row */}
        <div className="flex items-center justify-between gap-3 mt-4 pt-3.5 border-t border-white/8 text-xs font-mono-tabular text-zinc-400">
          <span className="flex items-center gap-1.5 text-zinc-300">
            <HardDrive className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            {formatFileSize(app.file_size_mb)}
          </span>
          <span className="flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            {formatDownloads(app.downloads)}
          </span>
          <span className="text-zinc-500 truncate">{app.android_req}</span>
        </div>
      </div>

      {/* Bottom Status + Action Button (Link Protected: zero VIP URLs in DOM when locked) */}
      <div className="space-y-2.5 pt-1">
        {locked ? (
          <>
            <div className="flex items-center justify-between text-[11px] font-medium text-amber-300/95">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-rose-400 shrink-0" />
                <span>
                  {Number(app.file_size_mb) > Number(settings.free_size_limit_mb)
                    ? `Over ${settings.free_size_limit_mb} MB · VIP Tier`
                    : 'MediaFire Mirror · VIP Tier'}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDownloadOrUnlock(app);
              }}
              className="vip-locked-btn w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">VIP Locked — Subscribe to Unlock</span>
            </button>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between text-[11px] font-medium">
              {isVipEligible && isVipActive ? (
                <span className="flex items-center gap-1.5 text-cyan-300">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>VIP Pass Unlocked</span>
                </span>
              ) : (
                <span className="text-zinc-400">Free Direct APK</span>
              )}
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDownloadOrUnlock(app);
              }}
              className="neon-btn-primary w-full px-4 py-2.5 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>
                {app.apk_url
                  ? 'Download APK'
                  : app.mediafire_url
                    ? 'Open MediaFire VIP'
                    : 'View Details'}
              </span>
            </button>
          </>
        )}
      </div>
    </motion.article>
  );
}
