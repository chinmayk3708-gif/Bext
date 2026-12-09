import type { ApkApp, SiteSettings, VipPassDuration, VipPassRecord } from '../types';

const VIP_STORAGE_KEY = 'nexusapk_yt_vip_pass_v1';

/**
 * Validates external or local asset URLs to block javascript:, data:, vbscript:, etc.
 */
export function sanitizeSafeUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Allow relative local bundled assets (e.g., /src/assets/images/...)
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Validates hex colors used for live CSS variable theming.
 */
export function sanitizeHexColor(color: string, fallback: string): string {
  const trimmed = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

/**
 * VIP Access Rule Evaluator
 * - Unverified visitors can freely download direct APKs <= free_size_limit_mb (default 500 MB).
 * - Any app > free_size_limit_mb OR any MediaFire link requires VIP when vip_gate_enabled is true.
 */
export function isDirectApkVipLocked(
  app: ApkApp,
  settings: SiteSettings,
  isVipActive: boolean
): boolean {
  if (!settings.vip_gate_enabled || isVipActive) return false;
  return Number(app.file_size_mb) > Number(settings.free_size_limit_mb);
}

export function isMediaFireVipLocked(
  app: ApkApp,
  settings: SiteSettings,
  isVipActive: boolean
): boolean {
  if (!app.mediafire_url) return false;
  if (!settings.vip_gate_enabled || isVipActive) return false;
  return true;
}

/**
 * Determines whether the app card's primary download slot is VIP locked.
 * - If size > free_size_limit_mb -> VIP locked
 * - If MediaFire link is present and there is no free direct APK -> VIP locked
 * - Note: If an app has a MediaFire link AND size > 500MB -> VIP locked
 * - Also per spec: "Any app over 500 MB OR any MediaFire link displays a glowing red/gold VIP Locked badge and button"
 */
export function isCardVipLocked(
  app: ApkApp,
  settings: SiteSettings,
  isVipActive: boolean
): boolean {
  if (!settings.vip_gate_enabled || isVipActive) return false;
  const overLimit = Number(app.file_size_mb) > Number(settings.free_size_limit_mb);
  const hasMediaFire = Boolean(app.mediafire_url && app.mediafire_url.trim().length > 0);
  return overLimit || hasMediaFire;
}

/**
 * Link Protection helper:
 * Returns null unless the visitor is authorized to access this download link.
 * Prevents unverified visitors from seeing protected URLs anywhere in the DOM.
 */
export function getAuthorizedDownloadUrl(
  app: ApkApp,
  channel: 'apk' | 'mediafire',
  settings: SiteSettings,
  isVipActive: boolean
): string | null {
  if (channel === 'mediafire') {
    if (isMediaFireVipLocked(app, settings, isVipActive)) return null;
    return sanitizeSafeUrl(app.mediafire_url);
  }
  if (isDirectApkVipLocked(app, settings, isVipActive)) return null;
  return sanitizeSafeUrl(app.apk_url);
}

export function readStoredVipPass(): VipPassRecord | null {
  try {
    const raw = window.localStorage.getItem(VIP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VipPassRecord;
    if (!parsed || !parsed.verified) return null;
    if (parsed.expiresAt !== null && Date.now() > parsed.expiresAt) {
      window.localStorage.removeItem(VIP_STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveVipPass(duration: VipPassDuration, channelUrl: string): VipPassRecord {
  const now = Date.now();
  let expiresAt: number | null = null;
  if (duration === '24h') {
    expiresAt = now + 24 * 60 * 60 * 1000;
  } else if (duration === '7d') {
    expiresAt = now + 7 * 24 * 60 * 60 * 1000;
  }

  const record: VipPassRecord = {
    verified: true,
    verifiedAt: now,
    expiresAt,
    duration,
    channelUrl,
  };

  try {
    window.localStorage.setItem(VIP_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage quota or private mode fallback
  }
  return record;
}

export function clearStoredVipPass(): void {
  try {
    window.localStorage.removeItem(VIP_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function formatDownloads(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return String(count);
}

export function formatFileSize(mb: number): string {
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2)} GB`;
  }
  return `${Number.isInteger(mb) ? mb : mb.toFixed(1)} MB`;
}

export function formatTimeRemaining(expiresAt: number | null): string {
  if (expiresAt === null) return 'Permanent Access';
  const diff = expiresAt - Date.now();
  if (diff <= 0) return 'Expired';
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  if (days >= 1) {
    return `${days}d ${hours % 24}h left`;
  }
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m left`;
}
