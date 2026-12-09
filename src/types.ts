export type AppCategory = 'Games' | 'Tools' | 'Mods' | 'Apps';

export type VipPassDuration = '24h' | '7d' | 'permanent';

export interface ApkApp {
  id: string;
  title: string;
  developer: string;
  category: AppCategory;
  version: string;
  file_size_mb: number;
  android_req: string;
  downloads: number;
  icon_url: string;
  icon_storage_path?: string | null;
  screenshots: string[];
  short_description: string;
  description: string;
  changelog: string;
  apk_url?: string | null;
  apk_storage_path?: string | null;
  mediafire_url?: string | null;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  id: number;
  site_name: string;
  tagline: string;
  logo_url: string;
  hero_badge: string;
  hero_title: string;
  hero_subtitle: string;
  announcement_enabled: boolean;
  announcement_text: string;
  primary_color: string;
  secondary_color: string;
  cyan_color: string;
  youtube_channel_url: string;
  vip_gate_enabled: boolean;
  free_size_limit_mb: number;
  vip_pin_enabled: boolean;
  vip_pin_code: string;
  vip_pass_duration: VipPassDuration;
  updated_at: string;
}

export interface VipPassRecord {
  verified: boolean;
  verifiedAt: number;
  expiresAt: number | null; // null = permanent
  duration: VipPassDuration;
  channelUrl: string;
}

export interface ApkFormValues {
  title: string;
  developer: string;
  category: AppCategory;
  version: string;
  file_size_mb: number;
  android_req: string;
  icon_url: string;
  icon_storage_path: string | null;
  screenshots: string[];
  short_description: string;
  description: string;
  changelog: string;
  apk_url: string;
  apk_storage_path: string | null;
  mediafire_url: string;
  is_featured: boolean;
}
