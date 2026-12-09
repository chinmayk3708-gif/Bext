import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLoginModal } from './components/AdminLoginModal';
import { ApkCard } from './components/ApkCard';
import { ApkDetailModal } from './components/ApkDetailModal';
import { Footer } from './components/Footer';
import { HeroBanner } from './components/HeroBanner';
import { Navbar } from './components/Navbar';
import { VipVerificationModal } from './components/VipVerificationModal';
import { DEFAULT_SITE_SETTINGS } from './data/defaultData';
import {
  checkExistingAdminSession,
  fetchApps,
  fetchSiteSettings,
  incrementDownloadCounter,
  signOutAdmin,
} from './lib/supabaseService';
import type { ApkApp, AppCategory, SiteSettings, VipPassRecord } from './types';
import {
  clearStoredVipPass,
  getAuthorizedDownloadUrl,
  isCardVipLocked,
  readStoredVipPass,
  sanitizeHexColor,
  saveVipPass,
} from './utils/security';

const CATEGORIES: ('All' | AppCategory)[] = [
  'All',
  'Games',
  'Tools',
  'Mods',
  'Apps',
];

type SortOption = 'popular' | 'newest' | 'size_asc' | 'size_desc';

export default function App() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [apps, setApps] = useState<ApkApp[]>([]);
  const [loading, setLoading] = useState(true);

  // Storefront Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | AppCategory>(
    'All'
  );
  const [sortBy, setSortBy] = useState<SortOption>('popular');

  // Detail & VIP Modals
  const [selectedApp, setSelectedApp] = useState<ApkApp | null>(null);
  const [vipPass, setVipPass] = useState<VipPassRecord | null>(() =>
    readStoredVipPass()
  );
  const [vipModalOpen, setVipModalOpen] = useState(false);
  const [vipTargetApp, setVipTargetApp] = useState<ApkApp | null>(null);

  // Private Admin State
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminDashboardOpen, setAdminDashboardOpen] = useState(false);
  const [previewSessionPassword, setPreviewSessionPassword] = useState<
    string | null
  >(null);

  // Toast Notification
  const [toast, setToast] = useState<string | null>(null);
  const [supabaseWarning, setSupabaseWarning] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3600);
  }, []);

  // Apply customizable neon CSS variables & document title live
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty(
      '--accent-primary',
      sanitizeHexColor(settings.primary_color, '#8b5cf6')
    );
    root.style.setProperty(
      '--accent-secondary',
      sanitizeHexColor(settings.secondary_color, '#3b82f6')
    );
    root.style.setProperty(
      '--accent-cyan',
      sanitizeHexColor(settings.cyan_color, '#06b6d4')
    );
    document.title = `${settings.site_name} — Android APK & Gaming Portal`;
  }, [
    settings.primary_color,
    settings.secondary_color,
    settings.cyan_color,
    settings.site_name,
  ]);

  // Initial Data Load + Existing Admin Session Check
  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      setLoading(true);
      const [settingsRes, appsRes, adminSession] = await Promise.all([
        fetchSiteSettings(),
        fetchApps(),
        checkExistingAdminSession(),
      ]);
      if (!active) return;
      setSettings(settingsRes.settings);
      setApps(appsRes.apps);
      setSupabaseWarning(settingsRes.warning || appsRes.warning || null);
      if (adminSession) {
        setIsAdminLoggedIn(true);
      }
      setLoading(false);
    };
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  // Hidden #admin Hash Listener
  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash.toLowerCase() === '#admin') {
        if (isAdminLoggedIn) {
          setAdminDashboardOpen(true);
        } else {
          setAdminLoginOpen(true);
        }
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, [isAdminLoggedIn]);

  // Re-validate VIP Pass expiry periodically
  useEffect(() => {
    const interval = window.setInterval(() => {
      const current = readStoredVipPass();
      if (!current && vipPass) {
        setVipPass(null);
      }
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [vipPass]);

  const isVipActive = Boolean(vipPass?.verified);

  const featuredApp = useMemo(() => {
    return apps.find((a) => a.is_featured) || apps[0] || null;
  }, [apps]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = apps.filter((app) => {
      const matchesCat =
        selectedCategory === 'All' || app.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        app.title.toLowerCase().includes(q) ||
        app.developer.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q) ||
        app.short_description.toLowerCase().includes(q) ||
        app.version.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'popular') return b.downloads - a.downloads;
      if (sortBy === 'newest') {
        return (
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
        );
      }
      if (sortBy === 'size_asc') return a.file_size_mb - b.file_size_mb;
      return b.file_size_mb - a.file_size_mb;
    });
  }, [apps, searchQuery, selectedCategory, sortBy]);

  const handleRecordDownload = useCallback(
    async (app: ApkApp, source: 'apk' | 'mediafire') => {
      setApps((prev) =>
        prev.map((a) =>
          a.id === app.id ? { ...a, downloads: a.downloads + 1 } : a
        )
      );
      setSelectedApp((curr) =>
        curr && curr.id === app.id
          ? { ...curr, downloads: curr.downloads + 1 }
          : curr
      );
      await incrementDownloadCounter(app.id);
      showToast(
        source === 'mediafire'
          ? `Opening MediaFire VIP mirror for ${app.title}`
          : `Starting direct download for ${app.title} (${app.version})`
      );
    },
    [showToast]
  );

  const handleCardAction = useCallback(
    (app: ApkApp) => {
      const locked = isCardVipLocked(app, settings, isVipActive);
      if (locked) {
        setVipTargetApp(app);
        setVipModalOpen(true);
        return;
      }

      // Authorized download: open detail modal or trigger safe anchor navigation
      const directUrl = getAuthorizedDownloadUrl(
        app,
        'apk',
        settings,
        isVipActive
      );
      const mfUrl = getAuthorizedDownloadUrl(
        app,
        'mediafire',
        settings,
        isVipActive
      );

      if (directUrl) {
        handleRecordDownload(app, 'apk');
        const link = document.createElement('a');
        link.href = directUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.click();
      } else if (mfUrl) {
        handleRecordDownload(app, 'mediafire');
        const link = document.createElement('a');
        link.href = mfUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.click();
      } else {
        setSelectedApp(app);
      }
    },
    [settings, isVipActive, handleRecordDownload]
  );

  const handleVipVerified = () => {
    const newRecord = saveVipPass(
      settings.vip_pass_duration,
      settings.youtube_channel_url
    );
    setVipPass(newRecord);
    setVipModalOpen(false);
    showToast('VIP Subscriber Pass activated! All downloads unlocked.');

    if (vipTargetApp) {
      setSelectedApp(vipTargetApp);
      setVipTargetApp(null);
    }
  };

  const handleRevokeVip = () => {
    clearStoredVipPass();
    setVipPass(null);
    setVipModalOpen(false);
    showToast('VIP session reset.');
  };

  const handleTriggerAdmin = () => {
    if (isAdminLoggedIn) {
      setAdminDashboardOpen(true);
    } else {
      setAdminLoginOpen(true);
    }
  };

  const handleAdminSignOut = async () => {
    await signOutAdmin();
    setIsAdminLoggedIn(false);
    setAdminDashboardOpen(false);
    if (window.location.hash.toLowerCase() === '#admin') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    showToast('Signed out of Admin Console.');
  };

  if (adminDashboardOpen && isAdminLoggedIn) {
    return (
      <AdminDashboard
        settings={settings}
        apps={apps}
        supabaseWarning={supabaseWarning}
        onPreviewSettingsChange={(draft) => setSettings(draft)}
        onSettingsSaved={(saved) => {
          setSettings(saved);
          setSupabaseWarning(null);
        }}
        onAppsChanged={(updatedApps) => setApps(updatedApps)}
        onBackToStorefront={() => {
          setAdminDashboardOpen(false);
          if (window.location.hash.toLowerCase() === '#admin') {
            window.history.replaceState(null, '', window.location.pathname);
          }
        }}
        onSignOut={handleAdminSignOut}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#09090b] ambient-mesh flex flex-col">
      <Navbar
        settings={settings}
        vipPass={vipPass}
        onOpenVipModal={() => {
          setVipTargetApp(null);
          setVipModalOpen(true);
        }}
        onSelectCategory={setSelectedCategory}
        isAdminLoggedIn={isAdminLoggedIn}
        onOpenAdminDashboard={() => setAdminDashboardOpen(true)}
      />

      <main className="flex-1">
        <HeroBanner
          settings={settings}
          featuredApp={featuredApp}
          isVipActive={isVipActive}
          onOpenAppDetail={setSelectedApp}
          onActionClick={handleCardAction}
          onExploreCatalog={() => {
            const el = document.getElementById('catalog');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        {/* Catalog Section */}
        <section
          id="catalog"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-12 space-y-7"
        >
          {/* Search + Category Controls + Sort Bar */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Release Catalog
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                  Showing{' '}
                  <span className="font-mono-tabular text-zinc-200">
                    {filteredApps.length}
                  </span>{' '}
                  verified Android packages
                </p>
              </div>

              {/* Live Search Input */}
              <div className="relative w-full md:w-80 lg:w-96">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search games, mods, tools, versions..."
                  aria-label="Search Android APKs"
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-zinc-950/90 border border-white/12 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[var(--accent-cyan)] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Buttons & Sort Control */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div
                role="tablist"
                aria-label="Filter by category"
                className="flex items-center gap-1.5 p-1 rounded-xl bg-zinc-950/90 border border-white/10 overflow-x-auto"
              >
                {CATEGORIES.map((category) => {
                  const active = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(category)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'text-white shadow-sm'
                          : 'text-zinc-400 hover:text-white hover:bg-white/5'
                      }`}
                      style={
                        active
                          ? {
                              background:
                                'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                            }
                          : undefined
                      }
                    >
                      {category}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort APKs"
                  className="px-3 py-2 rounded-xl bg-zinc-950/90 border border-white/10 text-xs font-medium text-zinc-200 focus:outline-none focus:border-[var(--accent-cyan)] cursor-pointer"
                >
                  <option value="popular">Most Popular</option>
                  <option value="newest">Recently Updated</option>
                  <option value="size_asc">Smallest Size First</option>
                  <option value="size_desc">Largest Size First</option>
                </select>
              </div>
            </div>
          </div>

          {/* APK Grid / Skeleton / Empty State */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="glass-panel rounded-2xl p-5 h-60 animate-pulse space-y-4"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-14 h-14 rounded-xl bg-white/8" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 w-3/4 rounded bg-white/10" />
                      <div className="h-3 w-1/2 rounded bg-white/6" />
                    </div>
                  </div>
                  <div className="h-10 w-full rounded bg-white/6" />
                  <div className="h-10 w-full rounded-xl bg-white/8" />
                </div>
              ))}
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="glass-panel rounded-2xl p-12 text-center space-y-3">
              <SlidersHorizontal className="w-8 h-8 text-zinc-500 mx-auto" />
              <h3 className="font-display text-lg font-bold text-white">
                No matching APKs found
              </h3>
              <p className="text-sm text-zinc-400 max-w-md mx-auto">
                Try clearing your search query or switching to another category filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/12 transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredApps.map((app, index) => (
                <ApkCard
                  key={app.id}
                  app={app}
                  settings={settings}
                  isVipActive={isVipActive}
                  index={index}
                  onOpenDetail={setSelectedApp}
                  onDownloadOrUnlock={handleCardAction}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer
        settings={settings}
        onSelectCategory={setSelectedCategory}
        onTriggerAdminLogin={handleTriggerAdmin}
      />

      {/* Detail Modal */}
      <ApkDetailModal
        app={selectedApp}
        settings={settings}
        isVipActive={isVipActive}
        onClose={() => setSelectedApp(null)}
        onRequestVipUnlock={(app) => {
          setSelectedApp(null);
          setVipTargetApp(app);
          setVipModalOpen(true);
        }}
        onRecordDownload={handleRecordDownload}
      />

      {/* YouTube VIP Subscribe Verification Modal */}
      <VipVerificationModal
        isOpen={vipModalOpen}
        targetApp={vipTargetApp}
        settings={settings}
        vipPass={vipPass}
        onClose={() => {
          setVipModalOpen(false);
          setVipTargetApp(null);
        }}
        onVipVerified={handleVipVerified}
        onRevokeVip={handleRevokeVip}
      />

      {/* Private Hidden Admin Login Modal */}
      <AdminLoginModal
        isOpen={adminLoginOpen}
        previewPasswordSet={previewSessionPassword}
        onSetPreviewPassword={setPreviewSessionPassword}
        onClose={() => {
          setAdminLoginOpen(false);
          if (window.location.hash.toLowerCase() === '#admin') {
            window.history.replaceState(null, '', window.location.pathname);
          }
        }}
        onLoginSuccess={() => {
          setIsAdminLoggedIn(true);
          setAdminLoginOpen(false);
          setAdminDashboardOpen(true);
        }}
      />

      {/* Subtle Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl bg-zinc-900/95 border border-cyan-400/35 px-4 py-3 text-xs sm:text-sm text-zinc-100 shadow-2xl backdrop-blur-lg"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
