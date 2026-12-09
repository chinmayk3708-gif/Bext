import { Crown, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import type { AppCategory, SiteSettings, VipPassRecord } from '../types';
import { formatTimeRemaining, sanitizeSafeUrl } from '../utils/security';

interface NavbarProps {
  settings: SiteSettings;
  vipPass: VipPassRecord | null;
  onOpenVipModal: () => void;
  onSelectCategory: (cat: 'All' | AppCategory) => void;
  isAdminLoggedIn: boolean;
  onOpenAdminDashboard: () => void;
}

export function Navbar({
  settings,
  vipPass,
  onOpenVipModal,
  onSelectCategory,
  isAdminLoggedIn,
  onOpenAdminDashboard,
}: NavbarProps) {
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const safeLogoUrl = sanitizeSafeUrl(settings.logo_url);
  const isVipActive = Boolean(vipPass?.verified);

  const scrollToSection = (id: string, category?: 'All' | AppCategory) => {
    if (category) {
      onSelectCategory(category);
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="sticky top-0 z-40">
      {settings.announcement_enabled &&
        settings.announcement_text.trim().length > 0 &&
        !announcementDismissed && (
          <div className="bg-zinc-950/95 border-b border-white/10 px-4 py-1.5 text-xs text-zinc-300">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
              <p className="truncate">{settings.announcement_text}</p>
              <button
                type="button"
                onClick={() => setAnnouncementDismissed(true)}
                className="p-1 text-zinc-400 hover:text-white transition-colors shrink-0"
                aria-label="Dismiss announcement"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

      <header className="bg-[#09090b]/85 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark (single line) */}
          <a
            href="#featured"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('featured');
            }}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded-lg"
          >
            {safeLogoUrl && !logoError ? (
              <img
                src={safeLogoUrl}
                alt={settings.site_name}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-8 h-8 rounded-lg object-cover border border-white/10 shrink-0"
              />
            ) : (
              <span
                className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-display font-extrabold text-sm shrink-0"
                style={{
                  background:
                    'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                }}
              >
                {settings.site_name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="font-display">{settings.site_name}</span>
          </a>

          {/* Zone 2: Clean single-line text nav links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
          >
            <button
              type="button"
              onClick={() => scrollToSection('featured')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Featured
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('catalog', 'All')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('catalog', 'Games')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Games
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('catalog', 'Mods')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Mods
            </button>
          </nav>

          {/* Zone 3: Single primary action (VIP Pass state; no public Admin button) */}
          <div className="flex items-center gap-3 shrink-0">
            {isAdminLoggedIn && (
              <button
                type="button"
                onClick={onOpenAdminDashboard}
                className="px-3 py-2 rounded-lg text-xs font-semibold text-cyan-200 bg-cyan-500/15 border border-cyan-400/30 hover:bg-cyan-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dashboard
              </button>
            )}

            {settings.vip_gate_enabled ? (
              isVipActive ? (
                <button
                  type="button"
                  onClick={onOpenVipModal}
                  className="vip-active-badge px-3.5 py-2 rounded-lg text-xs font-semibold text-cyan-100 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer hover:brightness-110 transition-all"
                  title={formatTimeRemaining(vipPass?.expiresAt ?? null)}
                >
                  <ShieldCheck className="w-4 h-4 text-cyan-300 shrink-0" />
                  <span>VIP Subscriber Pass Active</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenVipModal}
                  className="neon-btn-primary px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-white flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Crown className="w-4 h-4 shrink-0" />
                  <span>Unlock VIP Pass</span>
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => scrollToSection('catalog', 'All')}
                className="neon-btn-primary px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Browse APKs
              </button>
            )}
          </div>
        </div>
      </header>
    </div>
  );
}
