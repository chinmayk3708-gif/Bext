import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Database,
  Edit3,
  KeyRound,
  LogOut,
  Package,
  Palette,
  Plus,
  Save,
  Trash2,
  Upload,
  Youtube,
} from 'lucide-react';
import {
  ADMIN_USERNAME,
  STORAGE_BUCKETS,
  isSupabaseConfigured,
} from '../config/supabaseConfig';
import {
  createApkApp,
  deleteApkApp,
  saveSiteSettings,
  uploadFileWithProgress,
  updateApkApp,
} from '../lib/supabaseService';
import type {
  ApkApp,
  ApkFormValues,
  AppCategory,
  SiteSettings,
  VipPassDuration,
} from '../types';
import {
  formatDownloads,
  formatFileSize,
  sanitizeHexColor,
} from '../utils/security';
import { AppIcon } from './AppIcon';

interface AdminDashboardProps {
  settings: SiteSettings;
  apps: ApkApp[];
  supabaseWarning?: string | null;
  onPreviewSettingsChange: (draft: SiteSettings) => void;
  onSettingsSaved: (updated: SiteSettings) => void;
  onAppsChanged: (updatedApps: ApkApp[]) => void;
  onBackToStorefront: () => void;
  onSignOut: () => void;
}

type AdminTab = 'customizer' | 'vip' | 'apks';

const EMPTY_FORM: ApkFormValues = {
  title: '',
  developer: '',
  category: 'Games',
  version: 'v1.0.0',
  file_size_mb: 120,
  android_req: 'Android 10+',
  icon_url: '',
  icon_storage_path: null,
  screenshots: [],
  short_description: '',
  description: '',
  changelog: '',
  apk_url: '',
  apk_storage_path: null,
  mediafire_url: '',
  is_featured: false,
};

export function AdminDashboard({
  settings,
  apps,
  supabaseWarning,
  onPreviewSettingsChange,
  onSettingsSaved,
  onAppsChanged,
  onBackToStorefront,
  onSignOut,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('customizer');
  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Logo Upload State (Tab 1)
  const [logoUploadPct, setLogoUploadPct] = useState<number | null>(null);

  // APK Manager State (Tab 3)
  const [editingApp, setEditingApp] = useState<ApkApp | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formValues, setFormValues] = useState<ApkFormValues>(EMPTY_FORM);
  const [screenshotsText, setScreenshotsText] = useState('');
  const [savingApk, setSavingApk] = useState(false);
  const [apkUploadPct, setApkUploadPct] = useState<number | null>(null);
  const [iconUploadPct, setIconUploadPct] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const supabaseLive = isSupabaseConfigured();

  const flashStatus = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  };

  const updateDraft = <K extends keyof SiteSettings>(
    key: K,
    value: SiteSettings[K]
  ) => {
    const next = { ...draftSettings, [key]: value };
    setDraftSettings(next);
    onPreviewSettingsChange(next);
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    const cleaned: SiteSettings = {
      ...draftSettings,
      primary_color: sanitizeHexColor(draftSettings.primary_color, '#8b5cf6'),
      secondary_color: sanitizeHexColor(draftSettings.secondary_color, '#3b82f6'),
      cyan_color: sanitizeHexColor(draftSettings.cyan_color, '#06b6d4'),
      free_size_limit_mb: Math.max(0, Number(draftSettings.free_size_limit_mb) || 0),
    };

    const { settings: saved, error } = await saveSiteSettings(cleaned);
    setSavingSettings(false);
    if (error) {
      flashStatus('error', `Could not save settings: ${error}`);
      return;
    }
    setDraftSettings(saved);
    onSettingsSaved(saved);
    flashStatus(
      'success',
      supabaseLive
        ? 'Site settings saved to Supabase.'
        : 'Site settings saved locally (Preview Mode).'
    );
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      flashStatus('error', 'Please select a valid image file for the logo.');
      return;
    }
    setLogoUploadPct(5);
    const res = await uploadFileWithProgress(
      STORAGE_BUCKETS.ICONS,
      file,
      (pct) => setLogoUploadPct(pct)
    );
    setLogoUploadPct(null);
    if (res.error || !res.publicUrl) {
      flashStatus('error', res.error || 'Logo upload failed.');
      return;
    }
    updateDraft('logo_url', res.publicUrl);
    flashStatus('success', 'Logo uploaded. Click Save Settings to publish.');
  };

  // APK Form Helpers
  const openAddForm = () => {
    setEditingApp(null);
    setFormValues(EMPTY_FORM);
    setScreenshotsText('');
    setApkUploadPct(null);
    setIconUploadPct(null);
    setIsFormOpen(true);
  };

  const openEditForm = (app: ApkApp) => {
    setEditingApp(app);
    setFormValues({
      title: app.title,
      developer: app.developer,
      category: app.category,
      version: app.version,
      file_size_mb: app.file_size_mb,
      android_req: app.android_req,
      icon_url: app.icon_url,
      icon_storage_path: app.icon_storage_path ?? null,
      screenshots: app.screenshots || [],
      short_description: app.short_description,
      description: app.description,
      changelog: app.changelog,
      apk_url: app.apk_url || '',
      apk_storage_path: app.apk_storage_path ?? null,
      mediafire_url: app.mediafire_url || '',
      is_featured: app.is_featured,
    });
    setScreenshotsText((app.screenshots || []).join('\n'));
    setApkUploadPct(null);
    setIconUploadPct(null);
    setIsFormOpen(true);
  };

  const handleIconFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      flashStatus('error', 'Please choose a PNG, JPG, or WebP icon image.');
      return;
    }
    setIconUploadPct(5);
    const res = await uploadFileWithProgress(
      STORAGE_BUCKETS.ICONS,
      file,
      (pct) => setIconUploadPct(pct)
    );
    setIconUploadPct(null);
    if (res.error || !res.publicUrl) {
      flashStatus('error', res.error || 'Icon upload failed.');
      return;
    }
    setFormValues((prev) => ({
      ...prev,
      icon_url: res.publicUrl!,
      icon_storage_path: res.storagePath ?? null,
    }));
    flashStatus('success', 'App icon uploaded to icons bucket.');
  };

  const handleApkFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isApk =
      file.name.toLowerCase().endsWith('.apk') ||
      file.name.toLowerCase().endsWith('.xapk') ||
      file.name.toLowerCase().endsWith('.zip');
    if (!isApk) {
      flashStatus('error', 'Please upload an .apk, .xapk, or .zip package.');
      return;
    }
    const sizeMb = Math.max(1, Math.round((file.size / (1024 * 1024)) * 10) / 10);
    setApkUploadPct(2);
    const res = await uploadFileWithProgress(
      STORAGE_BUCKETS.APKS,
      file,
      (pct) => setApkUploadPct(pct)
    );
    setApkUploadPct(null);
    if (res.error || !res.publicUrl) {
      flashStatus('error', res.error || 'APK upload failed.');
      return;
    }
    setFormValues((prev) => ({
      ...prev,
      apk_url: res.publicUrl!,
      apk_storage_path: res.storagePath ?? null,
      file_size_mb: sizeMb,
    }));
    flashStatus(
      'success',
      `Uploaded ${file.name} (${sizeMb} MB) to Supabase apks bucket.`
    );
  };

  const handleSaveApk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formValues.title.trim() || !formValues.version.trim()) {
      flashStatus('error', 'Title and Version are required.');
      return;
    }
    if (!formValues.apk_url.trim() && !formValues.mediafire_url.trim()) {
      flashStatus(
        'error',
        'Provide at least a Direct APK URL/Upload or a MediaFire Download Link.'
      );
      return;
    }

    const parsedScreenshots = screenshotsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload: ApkFormValues = {
      ...formValues,
      screenshots: parsedScreenshots,
    };

    setSavingApk(true);
    if (editingApp) {
      const { app: updated, error } = await updateApkApp(editingApp, payload);
      setSavingApk(false);
      if (error || !updated) {
        flashStatus('error', `Update failed: ${error || 'Unknown error'}`);
        return;
      }
      onAppsChanged(apps.map((a) => (a.id === updated.id ? updated : a)));
      setIsFormOpen(false);
      setEditingApp(null);
      flashStatus(
        'success',
        `Updated "${updated.title}" (${updated.version}) while preserving ${formatDownloads(updated.downloads)} downloads.`
      );
    } else {
      const { app: created, error } = await createApkApp(payload);
      setSavingApk(false);
      if (error || !created) {
        flashStatus('error', `Creation failed: ${error || 'Unknown error'}`);
        return;
      }
      onAppsChanged([created, ...apps]);
      setIsFormOpen(false);
      flashStatus('success', `Published "${created.title}" to the catalog.`);
    }
  };

  const handleDeleteApk = async (app: ApkApp) => {
    const { error } = await deleteApkApp(app);
    setConfirmDeleteId(null);
    if (error) {
      flashStatus('error', `Delete failed: ${error}`);
      return;
    }
    onAppsChanged(apps.filter((a) => a.id !== app.id));
    flashStatus('success', `Deleted "${app.title}" and cleaned up storage files.`);
  };

  const navItems: { id: AdminTab; label: string; icon: typeof Palette }[] = [
    { id: 'customizer', label: 'Site Customizer', icon: Palette },
    { id: 'vip', label: 'YouTube VIP Gate', icon: Youtube },
    { id: 'apks', label: 'APK Manager', icon: Package },
  ];

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#0c0c10]/95 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToStorefront}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-300 bg-white/6 hover:bg-white/12 border border-white/10 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Storefront
            </button>
            <div className="h-5 w-px bg-white/10 hidden sm:block" />
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold text-white truncate">
                {draftSettings.site_name} Admin Console
              </h1>
              <p className="text-[11px] text-zinc-400 truncate hidden sm:block">
                Signed in as {ADMIN_USERNAME} ·{' '}
                {supabaseLive ? 'Supabase Live' : 'Local Preview Mode'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold text-rose-200 bg-rose-500/12 hover:bg-rose-500/20 border border-rose-500/25 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Navigation Sidebar */}
        <aside className="lg:col-span-3 space-y-2">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-3 transition-all cursor-pointer ${
                    active
                      ? 'bg-white/10 text-white border border-white/15'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  <Icon
                    className="w-4 h-4 shrink-0"
                    style={active ? { color: 'var(--accent-cyan)' } : undefined}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Compact Catalog Summary */}
          <div className="mt-6 pt-6 border-t border-white/10 space-y-3 px-2">
            <p className="text-xs font-semibold text-zinc-400">Portal Overview</p>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-zinc-400">
                <span>Published APKs</span>
                <span className="font-mono-tabular font-semibold text-white">
                  {apps.length}
                </span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>Total Downloads</span>
                <span className="font-mono-tabular font-semibold text-white">
                  {formatDownloads(
                    apps.reduce((sum, a) => sum + (a.downloads || 0), 0)
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>VIP Gate</span>
                <span
                  className={`font-semibold ${
                    draftSettings.vip_gate_enabled
                      ? 'text-emerald-400'
                      : 'text-zinc-500'
                  }`}
                >
                  {draftSettings.vip_gate_enabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>Backend</span>
                <span className="font-mono-tabular text-zinc-300 flex items-center gap-1">
                  <Database className="w-3 h-3 text-cyan-400" />
                  {supabaseLive ? 'Supabase' : 'Local'}
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Workspace Viewport */}
        <main className="lg:col-span-9 space-y-6">
          {supabaseWarning && (
            <div className="rounded-xl px-4 py-3 text-xs sm:text-sm bg-amber-500/10 border border-amber-400/30 text-amber-200 space-y-1">
              <p className="font-semibold">
                Supabase Permissions Needed ({supabaseWarning})
              </p>
              <p className="text-xs text-amber-200/80">
                Run the updated <code className="font-mono-tabular">supabase/schema.sql</code> script (including the <code className="font-mono-tabular">GRANT SELECT</code> statements) in your Supabase SQL Editor to enable live database reads and writes.
              </p>
            </div>
          )}

          {statusMessage && (
            <div
              className={`rounded-xl px-4 py-3 text-sm font-medium border flex items-center justify-between ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
              }`}
            >
              <span>{statusMessage.text}</span>
            </div>
          )}

          {/* TAB 1: SITE CUSTOMIZER */}
          {activeTab === 'customizer' && (
            <section className="glass-panel rounded-2xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Site Customizer
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Brand identity, hero copy, announcement bar, and live neon accents.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={handleSaveSettings}
                  className="neon-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold text-white flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? 'Saving...' : 'Save Site Settings'}</span>
                </button>
              </div>

              {/* Live Color Preview Bar */}
              <div className="rounded-xl bg-zinc-950 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-zinc-300">
                    Live Theme Preview
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Colors update immediately across CSS variables as you adjust them.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <span
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                    style={{
                      background: `linear-gradient(135deg, ${draftSettings.primary_color}, ${draftSettings.secondary_color})`,
                    }}
                  >
                    Primary CTA
                  </span>
                  <span
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                    style={{
                      color: draftSettings.cyan_color,
                      borderColor: `${draftSettings.cyan_color}66`,
                      backgroundColor: `${draftSettings.cyan_color}18`,
                    }}
                  >
                    Cyan Accent
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    Site Name
                  </label>
                  <input
                    type="text"
                    value={draftSettings.site_name}
                    onChange={(e) => updateDraft('site_name', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    Hero Eyebrow / Label
                  </label>
                  <input
                    type="text"
                    value={draftSettings.hero_badge}
                    onChange={(e) => updateDraft('hero_badge', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>

                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={draftSettings.tagline}
                    onChange={(e) => updateDraft('tagline', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>

                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    Logo URL (or Upload to Icons Bucket)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="url"
                      value={draftSettings.logo_url}
                      onChange={(e) => updateDraft('logo_url', e.target.value)}
                      placeholder="https://... (leave empty for monogram mark)"
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[var(--accent-primary)]"
                    />
                    <label className="px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-zinc-100 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {logoUploadPct !== null
                          ? `Uploading ${logoUploadPct}%`
                          : 'Upload Logo'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    Hero Banner Headline
                  </label>
                  <input
                    type="text"
                    value={draftSettings.hero_title}
                    onChange={(e) => updateDraft('hero_title', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>

                <div className="md:col-span-2 space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    Hero Banner Subtitle
                  </label>
                  <textarea
                    rows={3}
                    value={draftSettings.hero_subtitle}
                    onChange={(e) => updateDraft('hero_subtitle', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>

                {/* Announcement Bar */}
                <div className="md:col-span-2 space-y-3 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-zinc-200">
                      Top Announcement Bar
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft(
                          'announcement_enabled',
                          !draftSettings.announcement_enabled
                        )
                      }
                      className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        draftSettings.announcement_enabled
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                          : 'bg-zinc-900 border-white/10 text-zinc-400'
                      }`}
                    >
                      {draftSettings.announcement_enabled ? 'Visible' : 'Hidden'}
                    </button>
                  </div>
                  <input
                    type="text"
                    value={draftSettings.announcement_text}
                    onChange={(e) =>
                      updateDraft('announcement_text', e.target.value)
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                </div>

                {/* Neon Theme Colors */}
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-white/10">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300 block">
                      Primary Neon Accent
                    </label>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="color"
                        value={draftSettings.primary_color}
                        onChange={(e) =>
                          updateDraft('primary_color', e.target.value)
                        }
                        className="w-10 h-10 rounded-lg bg-transparent border border-white/15 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={draftSettings.primary_color}
                        onChange={(e) =>
                          updateDraft('primary_color', e.target.value)
                        }
                        className="flex-1 px-3 py-2 rounded-lg bg-zinc-950 border border-white/12 font-mono-tabular text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300 block">
                      Secondary Neon Accent
                    </label>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="color"
                        value={draftSettings.secondary_color}
                        onChange={(e) =>
                          updateDraft('secondary_color', e.target.value)
                        }
                        className="w-10 h-10 rounded-lg bg-transparent border border-white/15 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={draftSettings.secondary_color}
                        onChange={(e) =>
                          updateDraft('secondary_color', e.target.value)
                        }
                        className="flex-1 px-3 py-2 rounded-lg bg-zinc-950 border border-white/12 font-mono-tabular text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300 block">
                      Cyan Highlight Accent
                    </label>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="color"
                        value={draftSettings.cyan_color}
                        onChange={(e) => updateDraft('cyan_color', e.target.value)}
                        className="w-10 h-10 rounded-lg bg-transparent border border-white/15 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={draftSettings.cyan_color}
                        onChange={(e) => updateDraft('cyan_color', e.target.value)}
                        className="flex-1 px-3 py-2 rounded-lg bg-zinc-950 border border-white/12 font-mono-tabular text-xs text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* TAB 2: YOUTUBE VIP GATE SETTINGS */}
          {activeTab === 'vip' && (
            <section className="glass-panel rounded-2xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    YouTube VIP Gate Settings
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Control channel subscribe requirements, free size threshold, PIN verification, and pass duration.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingSettings}
                  onClick={handleSaveSettings}
                  className="neon-btn-primary px-5 py-2.5 rounded-xl text-xs font-semibold text-white flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? 'Saving...' : 'Save VIP Settings'}</span>
                </button>
              </div>

              <div className="space-y-5">
                {/* Master Toggle */}
                <div className="rounded-xl bg-zinc-950 border border-white/10 p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      YouTube Subscribe VIP Gate
                    </p>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      When enabled, APKs over {draftSettings.free_size_limit_mb} MB and all MediaFire links require VIP verification.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft('vip_gate_enabled', !draftSettings.vip_gate_enabled)
                    }
                    className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                      draftSettings.vip_gate_enabled
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-zinc-900 border-white/10 text-zinc-400'
                    }`}
                  >
                    {draftSettings.vip_gate_enabled ? 'VIP Gate ON' : 'VIP Gate OFF'}
                  </button>
                </div>

                {/* YouTube Channel URL */}
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    YouTube Subscribe Channel URL
                  </label>
                  <input
                    type="url"
                    value={draftSettings.youtube_channel_url}
                    onChange={(e) =>
                      updateDraft('youtube_channel_url', e.target.value)
                    }
                    placeholder="https://www.youtube.com/@HACKERX-v5?sub_confirmation=1"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                  />
                  <p className="text-[11px] text-zinc-500">
                    Tip: Keep <span className="font-mono-tabular">?sub_confirmation=1</span> at the end to prompt visitors directly to subscribe.
                  </p>
                </div>

                {/* Free Size Limit + Pass Duration */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300 block">
                      Free Direct Download Size Limit (MB)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      value={draftSettings.free_size_limit_mb}
                      onChange={(e) =>
                        updateDraft(
                          'free_size_limit_mb',
                          Math.max(0, Number(e.target.value))
                        )
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 font-mono-tabular text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                    />
                    <p className="text-[11px] text-zinc-500">
                      Apps over this size require VIP verification (default: 500 MB).
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300 block">
                      VIP Pass Duration
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { value: '24h', label: '24 Hours' },
                          { value: '7d', label: '7 Days' },
                          { value: 'permanent', label: 'Permanent' },
                        ] as { value: VipPassDuration; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            updateDraft('vip_pass_duration', opt.value)
                          }
                          className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                            draftSettings.vip_pass_duration === opt.value
                              ? 'bg-white/12 border-[var(--accent-cyan)] text-white'
                              : 'bg-zinc-950 border-white/10 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Optional Subscriber PIN Code */}
                <div className="rounded-xl bg-zinc-950 border border-white/10 p-4 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <KeyRound className="w-4 h-4 text-amber-300 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-white">
                          Strict Subscriber PIN / Code
                        </p>
                        <p className="text-xs text-zinc-400">
                          Require visitors to enter a secret code from your YouTube description in Step 2.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft(
                          'vip_pin_enabled',
                          !draftSettings.vip_pin_enabled
                        )
                      }
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                        draftSettings.vip_pin_enabled
                          ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                          : 'bg-zinc-900 border-white/10 text-zinc-400'
                      }`}
                    >
                      {draftSettings.vip_pin_enabled ? 'PIN Required' : 'Optional OFF'}
                    </button>
                  </div>

                  {draftSettings.vip_pin_enabled && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-zinc-300 block">
                        Active Subscriber PIN Code
                      </label>
                      <input
                        type="text"
                        value={draftSettings.vip_pin_code}
                        onChange={(e) =>
                          updateDraft('vip_pin_code', e.target.value)
                        }
                        placeholder="e.g. HACKERX2026"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#111116] border border-white/12 font-mono-tabular text-sm text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* TAB 3: APK MANAGER */}
          {activeTab === 'apks' && (
            <section className="space-y-6">
              {!isFormOpen ? (
                <div className="glass-panel rounded-2xl p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                    <div>
                      <h2 className="font-display text-xl font-bold text-white">
                        APK Manager
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">
                        Add, update, or remove APKs. Editing preserves download counters and replaces old storage files cleanly.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openAddForm}
                      className="neon-btn-primary px-4 py-2.5 rounded-xl text-xs font-semibold text-white flex items-center gap-2 whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add New APK</span>
                    </button>
                  </div>

                  {apps.length === 0 ? (
                    <div className="py-12 text-center space-y-3">
                      <p className="text-sm text-zinc-400">
                        No APKs published yet. Add your first Android build to populate the storefront.
                      </p>
                      <button
                        type="button"
                        onClick={openAddForm}
                        className="neon-btn-primary px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
                      >
                        Add First APK
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-white/10 text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                            <th className="py-3 pr-4">Application</th>
                            <th className="py-3 px-3">Category</th>
                            <th className="py-3 px-3">Version</th>
                            <th className="py-3 px-3 text-right">Size</th>
                            <th className="py-3 px-3 text-right">Downloads</th>
                            <th className="py-3 px-3">Tier</th>
                            <th className="py-3 pl-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/8 text-sm">
                          {apps.map((app) => {
                            const isVip =
                              Number(app.file_size_mb) >
                                Number(draftSettings.free_size_limit_mb) ||
                              Boolean(app.mediafire_url);
                            return (
                              <tr
                                key={app.id}
                                className="hover:bg-white/[0.03] transition-colors"
                              >
                                <td className="py-3.5 pr-4">
                                  <div className="flex items-center gap-3 min-w-[200px]">
                                    <AppIcon
                                      src={app.icon_url}
                                      title={app.title}
                                      category={app.category}
                                      sizeClass="w-10 h-10"
                                      roundedClass="rounded-lg"
                                    />
                                    <div className="min-w-0">
                                      <p className="font-semibold text-white truncate max-w-[220px]">
                                        {app.title}
                                      </p>
                                      <p className="text-xs text-zinc-500 truncate">
                                        {app.developer}
                                        {app.is_featured ? ' · Featured' : ''}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3.5 px-3 text-xs text-zinc-300">
                                  {app.category}
                                </td>
                                <td className="py-3.5 px-3 font-mono-tabular text-xs text-zinc-300">
                                  {app.version}
                                </td>
                                <td className="py-3.5 px-3 font-mono-tabular text-xs text-zinc-300 text-right whitespace-nowrap">
                                  {formatFileSize(app.file_size_mb)}
                                </td>
                                <td className="py-3.5 px-3 font-mono-tabular text-xs text-zinc-300 text-right whitespace-nowrap">
                                  {formatDownloads(app.downloads)}
                                </td>
                                <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                                  <span
                                    className={
                                      isVip
                                        ? 'text-amber-300 font-medium'
                                        : 'text-emerald-300 font-medium'
                                    }
                                  >
                                    {isVip ? 'VIP Protected' : 'Free Direct'}
                                  </span>
                                </td>
                                <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                                  {confirmDeleteId === app.id ? (
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteApk(app)}
                                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-500 cursor-pointer"
                                      >
                                        Confirm
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-2.5 py-1 rounded-lg bg-white/8 text-zinc-300 text-xs hover:bg-white/14 cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => openEditForm(app)}
                                        className="p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                                        aria-label={`Edit ${app.title}`}
                                      >
                                        <Edit3 className="w-4 h-4" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(app.id)}
                                        className="p-2 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                        aria-label={`Delete ${app.title}`}
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : (
                /* Add / Edit APK Form */
                <form
                  onSubmit={handleSaveApk}
                  className="glass-panel rounded-2xl p-6 space-y-6"
                >
                  <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
                    <div>
                      <h2 className="font-display text-xl font-bold text-white">
                        {editingApp
                          ? `Edit APK: ${editingApp.title}`
                          : 'Add New APK Release'}
                      </h2>
                      <p className="text-xs text-zinc-400 mt-1">
                        {editingApp
                          ? `Download count (${formatDownloads(editingApp.downloads)}) will be preserved automatically.`
                          : 'Upload directly to Supabase Storage or attach a MediaFire high-speed link.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsFormOpen(false);
                        setEditingApp(null);
                      }}
                      className="px-3.5 py-2 rounded-xl text-xs font-semibold text-zinc-300 bg-white/8 hover:bg-white/14 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-zinc-300 block">
                        App Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={formValues.title}
                        onChange={(e) =>
                          setFormValues((p) => ({ ...p, title: e.target.value }))
                        }
                        placeholder="e.g. Cyber Drift: Apex Horizon"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-zinc-300 block">
                        Developer / Studio
                      </label>
                      <input
                        type="text"
                        value={formValues.developer}
                        onChange={(e) =>
                          setFormValues((p) => ({
                            ...p,
                            developer: e.target.value,
                          }))
                        }
                        placeholder="e.g. Vortex Mobile Interactive"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-zinc-300 block">
                        Category
                      </label>
                      <select
                        value={formValues.category}
                        onChange={(e) =>
                          setFormValues((p) => ({
                            ...p,
                            category: e.target.value as AppCategory,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                      >
                        {(['Games', 'Tools', 'Mods', 'Apps'] as AppCategory[]).map(
                          (cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          )
                        )}
                      </select>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-zinc-300 block">
                          Version *
                        </label>
                        <input
                          type="text"
                          required
                          value={formValues.version}
                          onChange={(e) =>
                            setFormValues((p) => ({
                              ...p,
                              version: e.target.value,
                            }))
                          }
                          placeholder="v2.1.0"
                          className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/12 font-mono-tabular text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-zinc-300 block">
                          Size (MB) *
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="0.1"
                          required
                          value={formValues.file_size_mb}
                          onChange={(e) =>
                            setFormValues((p) => ({
                              ...p,
                              file_size_mb: Number(e.target.value),
                            }))
                          }
                          className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/12 font-mono-tabular text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-zinc-300 block">
                          Android Req.
                        </label>
                        <input
                          type="text"
                          value={formValues.android_req}
                          onChange={(e) =>
                            setFormValues((p) => ({
                              ...p,
                              android_req: e.target.value,
                            }))
                          }
                          placeholder="Android 10+"
                          className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                        />
                      </div>
                    </div>

                    {/* Icon URL + Upload to icons bucket */}
                    <div className="md:col-span-2 space-y-2">
                      <label className="text-xs font-medium text-zinc-300 block">
                        App Icon (URL or Upload to Supabase `icons` bucket)
                      </label>
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <AppIcon
                          src={formValues.icon_url}
                          title={formValues.title || 'Preview'}
                          category={formValues.category}
                          sizeClass="w-12 h-12"
                          roundedClass="rounded-xl"
                        />
                        <input
                          type="text"
                          value={formValues.icon_url}
                          onChange={(e) =>
                            setFormValues((p) => ({
                              ...p,
                              icon_url: e.target.value,
                            }))
                          }
                          placeholder="https://... or upload an icon"
                          className="flex-1 px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[var(--accent-primary)]"
                        />
                        <label className="px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap">
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {iconUploadPct !== null
                              ? `Uploading ${iconUploadPct}%`
                              : 'Upload Icon'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleIconFileUpload}
                            className="hidden"
                          />
                        </label>
                      </div>
                      {iconUploadPct !== null && (
                        <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                          <div
                            className="h-full bg-cyan-400 transition-all"
                            style={{ width: `${iconUploadPct}%` }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Direct APK Upload (`apks` bucket with progress bar) + URL */}
                    <div className="md:col-span-2 rounded-xl bg-zinc-950 border border-white/10 p-4 space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-semibold text-zinc-200">
                            Direct APK Download URL or Upload (.apk → `apks` bucket)
                          </label>
                          <span className="text-[11px] text-zinc-500">
                            {Number(formValues.file_size_mb) >
                            Number(draftSettings.free_size_limit_mb)
                              ? `Auto VIP Locked (>${draftSettings.free_size_limit_mb} MB)`
                              : `Free Direct (≤${draftSettings.free_size_limit_mb} MB)`}
                          </span>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <input
                            type="url"
                            value={formValues.apk_url}
                            onChange={(e) =>
                              setFormValues((p) => ({
                                ...p,
                                apk_url: e.target.value,
                              }))
                            }
                            placeholder="https://...direct-download.apk"
                            className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#111116] border border-white/12 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[var(--accent-primary)]"
                          />
                          <label className="px-4 py-2.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/35 text-xs font-semibold text-violet-100 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap">
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {apkUploadPct !== null
                                ? `Uploading ${apkUploadPct}%`
                                : 'Upload .APK File'}
                            </span>
                            <input
                              type="file"
                              accept=".apk,.xapk,.zip"
                              onChange={handleApkFileUpload}
                              className="hidden"
                            />
                          </label>
                        </div>

                        {apkUploadPct !== null && (
                          <div className="space-y-1">
                            <div className="h-2 w-full rounded-full bg-zinc-900 overflow-hidden border border-white/10">
                              <div
                                className="h-full transition-all duration-200"
                                style={{
                                  width: `${apkUploadPct}%`,
                                  background:
                                    'linear-gradient(90deg, var(--accent-primary), var(--accent-cyan))',
                                }}
                              />
                            </div>
                            <p className="font-mono-tabular text-[11px] text-cyan-300">
                              Uploading APK to Supabase Storage: {apkUploadPct}%
                            </p>
                          </div>
                        )}
                      </div>

                      {/* MediaFire Download Link */}
                      <div className="space-y-1.5 pt-3 border-t border-white/8">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-semibold text-zinc-200">
                            MediaFire Download Link (Always VIP Protected)
                          </label>
                          <span className="text-[11px] text-amber-300">
                            Hidden from DOM until VIP verified
                          </span>
                        </div>
                        <input
                          type="url"
                          value={formValues.mediafire_url}
                          onChange={(e) =>
                            setFormValues((p) => ({
                              ...p,
                              mediafire_url: e.target.value,
                            }))
                          }
                          placeholder="https://www.mediafire.com/file/..."
                          className="w-full px-3.5 py-2.5 rounded-xl bg-[#111116] border border-white/12 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>

                    {/* Short Description */}
                    <div className="md:col-span-2 space-y-1.5">
                      <label className="text-xs font-medium text-zinc-300 block">
                        Short Summary (shown on Storefront Card)
                      </label>
                      <input
                        type="text"
                        value={formValues.short_description}
                        onChange={(e) =>
                          setFormValues((p) => ({
                            ...p,
                            short_description: e.target.value,
                          }))
                        }
                        placeholder="Concise 1-2 sentence overview"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>

                    {/* Full Description */}
                    <div className="md:col-span-2 space-y-1.5">
                      <label className="text-xs font-medium text-zinc-300 block">
                        Full Description (Detail Modal)
                      </label>
                      <textarea
                        rows={4}
                        value={formValues.description}
                        onChange={(e) =>
                          setFormValues((p) => ({
                            ...p,
                            description: e.target.value,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>

                    {/* Changelog */}
                    <div className="md:col-span-2 space-y-1.5">
                      <label className="text-xs font-medium text-zinc-300 block">
                        What&apos;s New / Changelog
                      </label>
                      <textarea
                        rows={3}
                        value={formValues.changelog}
                        onChange={(e) =>
                          setFormValues((p) => ({
                            ...p,
                            changelog: e.target.value,
                          }))
                        }
                        placeholder="• Added new features&#10;• Performance improvements"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 text-sm text-white focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>

                    {/* Screenshot URLs */}
                    <div className="md:col-span-2 space-y-1.5">
                      <label className="text-xs font-medium text-zinc-300 block">
                        Screenshot URLs (one URL per line)
                      </label>
                      <textarea
                        rows={2}
                        value={screenshotsText}
                        onChange={(e) => setScreenshotsText(e.target.value)}
                        placeholder="https://example.com/screenshot-1.jpg"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/12 font-mono-tabular text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[var(--accent-primary)]"
                      />
                    </div>

                    {/* Featured Flag */}
                    <div className="md:col-span-2 flex items-center justify-between pt-2 border-t border-white/10">
                      <label className="flex items-center gap-2.5 text-sm text-zinc-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formValues.is_featured}
                          onChange={(e) =>
                            setFormValues((p) => ({
                              ...p,
                              is_featured: e.target.checked,
                            }))
                          }
                          className="w-4 h-4 rounded accent-violet-500"
                        />
                        <span>Feature in Hero Spotlight Banner</span>
                      </label>

                      <button
                        type="submit"
                        disabled={savingApk || apkUploadPct !== null || iconUploadPct !== null}
                        className="neon-btn-primary px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white flex items-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        <Check className="w-4 h-4" />
                        <span>
                          {savingApk
                            ? 'Saving...'
                            : editingApp
                              ? 'Update APK Release'
                              : 'Publish APK'}
                        </span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
