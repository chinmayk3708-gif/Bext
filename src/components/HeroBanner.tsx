import { ArrowRight, Download, Lock } from 'lucide-react';
import { motion } from 'motion/react';
import { HERO_BANNER_IMAGE } from '../data/defaultData';
import type { ApkApp, SiteSettings } from '../types';
import {
  formatDownloads,
  formatFileSize,
  isCardVipLocked,
} from '../utils/security';
import { AppIcon } from './AppIcon';

interface HeroBannerProps {
  settings: SiteSettings;
  featuredApp: ApkApp | null;
  isVipActive: boolean;
  onOpenAppDetail: (app: ApkApp) => void;
  onActionClick: (app: ApkApp) => void;
  onExploreCatalog: () => void;
}

export function HeroBanner({
  settings,
  featuredApp,
  isVipActive,
  onOpenAppDetail,
  onActionClick,
  onExploreCatalog,
}: HeroBannerProps) {
  const featuredLocked = featuredApp
    ? isCardVipLocked(featuredApp, settings, isVipActive)
    : false;

  return (
    <section id="featured" className="relative pt-8 pb-10 sm:pt-12 sm:pb-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950"
        >
          {/* Hero 16:9 Artwork Backdrop with Measured Scrim */}
          <div className="absolute inset-0">
            <img
              src={HERO_BANNER_IMAGE}
              alt="Featured Android gaming showcase backdrop"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/85 to-[#09090b]/55" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-transparent to-[#09090b]/40" />
          </div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch p-6 sm:p-10 lg:p-12">
            {/* Left Copy Column */}
            <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
              {settings.hero_badge.trim() && (
                <p
                  className="text-xs font-semibold tracking-wider uppercase"
                  style={{ color: 'var(--accent-cyan)' }}
                >
                  {settings.hero_badge}
                </p>
              )}

              <h1
                className="font-display font-bold text-white leading-[1.08] tracking-tight"
                style={{
                  fontSize: 'clamp(2rem, 3.8vw, 3.45rem)',
                  textWrap: 'balance',
                }}
              >
                {settings.hero_title}
              </h1>

              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl">
                {settings.hero_subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onExploreCatalog}
                  className="neon-btn-primary px-5 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <span>Explore Catalog</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {featuredApp && (
                  <button
                    type="button"
                    onClick={() => onOpenAppDetail(featuredApp)}
                    className="px-5 py-2.5 rounded-xl text-sm font-semibold text-zinc-100 bg-white/8 hover:bg-white/14 border border-white/12 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    View Featured Release
                  </button>
                )}
              </div>

              {/* Clean Unboxed Key Rules Line */}
              <div className="pt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                <span>
                  Free Direct APKs up to{' '}
                  <strong className="text-zinc-200 font-mono-tabular">
                    {settings.free_size_limit_mb} MB
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>MediaFire High-Speed Mirrors</span>
                <span aria-hidden="true">·</span>
                <span>YouTube Subscriber VIP Access</span>
              </div>
            </div>

            {/* Right Featured APK Spotlight */}
            {featuredApp && (
              <div className="lg:col-span-5 flex flex-col justify-center">
                <div className="glass-panel rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-5 h-full">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-400 mb-4">
                      <span className="font-medium text-zinc-300">Featured Release</span>
                      <span className="font-mono-tabular text-zinc-400">
                        {featuredApp.category} · {featuredApp.version}
                      </span>
                    </div>

                    <div className="flex items-start gap-4">
                      <AppIcon
                        src={featuredApp.icon_url}
                        title={featuredApp.title}
                        category={featuredApp.category}
                        sizeClass="w-16 h-16"
                        roundedClass="rounded-2xl"
                      />
                      <div className="min-w-0 flex-1">
                        <h2 className="font-display text-xl font-bold text-white truncate">
                          {featuredApp.title}
                        </h2>
                        <p className="text-xs text-zinc-400 mt-0.5 truncate">
                          {featuredApp.developer}
                        </p>
                        <div className="flex items-center gap-2.5 mt-2.5 text-xs font-mono-tabular text-zinc-300">
                          <span>{formatFileSize(featuredApp.file_size_mb)}</span>
                          <span className="text-zinc-600">·</span>
                          <span>{featuredApp.android_req}</span>
                          <span className="text-zinc-600">·</span>
                          <span>{formatDownloads(featuredApp.downloads)} DL</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-zinc-300 leading-relaxed mt-4 line-clamp-3">
                      {featuredApp.short_description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 pt-2">
                    {featuredLocked ? (
                      <button
                        type="button"
                        onClick={() => onActionClick(featuredApp)}
                        className="vip-locked-btn flex-1 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        <Lock className="w-4 h-4 text-amber-300 shrink-0" />
                        <span className="truncate">VIP Locked — Subscribe to Unlock</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onActionClick(featuredApp)}
                        className="neon-btn-primary flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Download Now</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenAppDetail(featuredApp)}
                      className="px-3.5 py-2.5 rounded-xl text-xs font-semibold text-zinc-200 bg-white/6 hover:bg-white/12 border border-white/10 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Details
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
