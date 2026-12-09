import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  ADMIN_EMAIL,
  ADMIN_USERNAME,
  STORAGE_BUCKETS,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  isSupabaseConfigured,
} from '../config/supabaseConfig';
import { DEFAULT_APPS, DEFAULT_SITE_SETTINGS } from '../data/defaultData';
import type { ApkApp, ApkFormValues, SiteSettings } from '../types';

const PREVIEW_APPS_KEY = 'nexusapk_preview_apps_v1';
const PREVIEW_SETTINGS_KEY = 'nexusapk_preview_settings_v1';

let supabaseClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return supabaseClient;
}

/**
 * Helper to verify that the authenticated Supabase user strictly matches the configured Admin account.
 */
export function isVerifiedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

/**
 * Admin Authentication (Username + Password ONLY)
 * Maps `username` -> `${username}@admin.local` behind the scenes.
 */
export async function signInAdminWithUsername(
  username: string,
  password: string
): Promise<{ success: boolean; error?: string; mode: 'supabase' | 'preview' }> {
  const cleanUser = username.trim().toLowerCase();
  if (!cleanUser || !password) {
    return { success: false, error: 'Please enter both username and password.', mode: 'supabase' };
  }

  if (cleanUser !== ADMIN_USERNAME.toLowerCase()) {
    return {
      success: false,
      error: 'Invalid admin credentials.',
      mode: isSupabaseConfigured() ? 'supabase' : 'preview',
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      success: false,
      error: 'Supabase is not configured yet. Use Preview Mode setup below to test the dashboard locally.',
      mode: 'preview',
    };
  }

  const mappedEmail = `${cleanUser}@admin.local`;
  const { data, error } = await client.auth.signInWithPassword({
    email: mappedEmail,
    password,
  });

  if (error || !data.user) {
    return {
      success: false,
      error: error?.message || 'Authentication failed. Check your password and Supabase Auth user.',
      mode: 'supabase',
    };
  }

  // Strictly confirm the signed-in user matches the configured admin account
  if (!isVerifiedAdminEmail(data.user.email)) {
    await client.auth.signOut();
    return {
      success: false,
      error: 'Access denied: This account is not authorized as the portal admin.',
      mode: 'supabase',
    };
  }

  return { success: true, mode: 'supabase' };
}

export async function checkExistingAdminSession(): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  try {
    const { data } = await client.auth.getSession();
    const email = data.session?.user?.email;
    if (email && isVerifiedAdminEmail(email)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function signOutAdmin(): Promise<void> {
  const client = getSupabaseClient();
  if (client) {
    await client.auth.signOut();
  }
}

/**
 * Local Preview Persistence Helpers (active only when Supabase is not configured yet)
 */
function loadPreviewSettings(): SiteSettings {
  try {
    const raw = window.localStorage.getItem(PREVIEW_SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SITE_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_SITE_SETTINGS;
}

function savePreviewSettings(settings: SiteSettings): void {
  try {
    window.localStorage.setItem(PREVIEW_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

function loadPreviewApps(): ApkApp[] {
  try {
    const raw = window.localStorage.getItem(PREVIEW_APPS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ApkApp[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback
  }
  return DEFAULT_APPS;
}

function savePreviewApps(apps: ApkApp[]): void {
  try {
    window.localStorage.setItem(PREVIEW_APPS_KEY, JSON.stringify(apps));
  } catch {
    // Ignore
  }
}

/**
 * Fetch Site Settings
 */
export async function fetchSiteSettings(): Promise<{
  settings: SiteSettings;
  source: 'supabase' | 'preview';
  warning?: string;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return { settings: loadPreviewSettings(), source: 'preview' };
  }

  try {
    const { data, error } = await client
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (error) {
      return {
        settings: loadPreviewSettings(),
        source: 'preview',
        warning: `Supabase site_settings error: ${error.message}`,
      };
    }

    if (!data) {
      return { settings: DEFAULT_SITE_SETTINGS, source: 'supabase' };
    }

    return {
      settings: { ...DEFAULT_SITE_SETTINGS, ...data } as SiteSettings,
      source: 'supabase',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return {
      settings: loadPreviewSettings(),
      source: 'preview',
      warning: `Supabase site_settings error: ${msg}`,
    };
  }
}

/**
 * Update Site Settings (Admin Only via RLS)
 */
export async function saveSiteSettings(
  updates: Partial<SiteSettings>
): Promise<{ settings: SiteSettings; error?: string }> {
  const payload = {
    ...updates,
    id: 1,
    updated_at: new Date().toISOString(),
  };

  const client = getSupabaseClient();
  if (!client) {
    const merged = { ...loadPreviewSettings(), ...payload } as SiteSettings;
    savePreviewSettings(merged);
    return { settings: merged };
  }

  const { data, error } = await client
    .from('site_settings')
    .upsert(payload, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) {
    return { settings: payload as SiteSettings, error: error.message };
  }

  return { settings: { ...DEFAULT_SITE_SETTINGS, ...data } as SiteSettings };
}

/**
 * Fetch Apps Catalog
 */
export async function fetchApps(): Promise<{
  apps: ApkApp[];
  source: 'supabase' | 'preview';
  warning?: string;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return { apps: loadPreviewApps(), source: 'preview' };
  }

  try {
    const { data, error } = await client
      .from('apps')
      .select('*')
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      return {
        apps: loadPreviewApps(),
        source: 'preview',
        warning: `Supabase apps error: ${error.message}`,
      };
    }

    return {
      apps: (data || []).map((row) => ({
        ...row,
        file_size_mb: Number(row.file_size_mb) || 0,
        downloads: Number(row.downloads) || 0,
        screenshots: Array.isArray(row.screenshots) ? row.screenshots : [],
      })) as ApkApp[],
      source: 'supabase',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return {
      apps: loadPreviewApps(),
      source: 'preview',
      warning: `Supabase apps error: ${msg}`,
    };
  }
}

/**
 * Create a new APK entry
 */
export async function createApkApp(
  values: ApkFormValues
): Promise<{ app?: ApkApp; error?: string }> {
  const now = new Date().toISOString();
  const cleanPayload = {
    title: values.title.trim(),
    developer: values.developer.trim() || 'Independent',
    category: values.category,
    version: values.version.trim(),
    file_size_mb: Number(values.file_size_mb) || 0,
    android_req: values.android_req.trim() || 'Android 9+',
    icon_url: values.icon_url.trim(),
    icon_storage_path: values.icon_storage_path || null,
    screenshots: values.screenshots.filter((s) => s.trim().length > 0),
    short_description: values.short_description.trim(),
    description: values.description.trim(),
    changelog: values.changelog.trim(),
    apk_url: values.apk_url.trim() || null,
    apk_storage_path: values.apk_storage_path || null,
    mediafire_url: values.mediafire_url.trim() || null,
    is_featured: Boolean(values.is_featured),
    downloads: 0,
    created_at: now,
    updated_at: now,
  };

  const client = getSupabaseClient();
  if (!client) {
    const newApp: ApkApp = {
      id: `app-${Date.now()}`,
      ...cleanPayload,
    };
    const existing = loadPreviewApps();
    savePreviewApps([newApp, ...existing]);
    return { app: newApp };
  }

  const { data, error } = await client
    .from('apps')
    .insert(cleanPayload)
    .select('*')
    .single();

  if (error) {
    return { error: error.message };
  }

  return { app: data as ApkApp };
}

/**
 * Update an existing APK entry WITHOUT resetting the download counter.
 * Cleans up replaced Supabase Storage files if a new file replaced an old one.
 */
export async function updateApkApp(
  existingApp: ApkApp,
  values: ApkFormValues
): Promise<{ app?: ApkApp; error?: string }> {
  const now = new Date().toISOString();
  // Explicitly omit `downloads` so the live counter is never overwritten or reset
  const updatePayload = {
    title: values.title.trim(),
    developer: values.developer.trim() || 'Independent',
    category: values.category,
    version: values.version.trim(),
    file_size_mb: Number(values.file_size_mb) || 0,
    android_req: values.android_req.trim() || 'Android 9+',
    icon_url: values.icon_url.trim(),
    icon_storage_path: values.icon_storage_path || null,
    screenshots: values.screenshots.filter((s) => s.trim().length > 0),
    short_description: values.short_description.trim(),
    description: values.description.trim(),
    changelog: values.changelog.trim(),
    apk_url: values.apk_url.trim() || null,
    apk_storage_path: values.apk_storage_path || null,
    mediafire_url: values.mediafire_url.trim() || null,
    is_featured: Boolean(values.is_featured),
    updated_at: now,
  };

  const client = getSupabaseClient();
  if (!client) {
    const apps = loadPreviewApps();
    const updated: ApkApp = {
      ...existingApp,
      ...updatePayload,
      downloads: existingApp.downloads,
    };
    savePreviewApps(apps.map((a) => (a.id === existingApp.id ? updated : a)));
    return { app: updated };
  }

  const { data, error } = await client
    .from('apps')
    .update(updatePayload)
    .eq('id', existingApp.id)
    .select('*')
    .single();

  if (error) {
    return { error: error.message };
  }

  // Cleanly remove replaced old storage files after DB update succeeds
  if (
    existingApp.apk_storage_path &&
    existingApp.apk_storage_path !== values.apk_storage_path
  ) {
    await deleteStorageFile(STORAGE_BUCKETS.APKS, existingApp.apk_storage_path);
  }
  if (
    existingApp.icon_storage_path &&
    existingApp.icon_storage_path !== values.icon_storage_path
  ) {
    await deleteStorageFile(STORAGE_BUCKETS.ICONS, existingApp.icon_storage_path);
  }

  return { app: data as ApkApp };
}

/**
 * Delete an APK entry and remove its associated files from Supabase Storage.
 */
export async function deleteApkApp(app: ApkApp): Promise<{ error?: string }> {
  const client = getSupabaseClient();
  if (!client) {
    const remaining = loadPreviewApps().filter((a) => a.id !== app.id);
    savePreviewApps(remaining);
    return {};
  }

  const { error } = await client.from('apps').delete().eq('id', app.id);
  if (error) {
    return { error: error.message };
  }

  if (app.apk_storage_path) {
    await deleteStorageFile(STORAGE_BUCKETS.APKS, app.apk_storage_path);
  }
  if (app.icon_storage_path) {
    await deleteStorageFile(STORAGE_BUCKETS.ICONS, app.icon_storage_path);
  }

  return {};
}

/**
 * Increment download counter safely via RPC in Supabase (or local state in preview mode).
 */
export async function incrementDownloadCounter(appId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) {
    const apps = loadPreviewApps();
    savePreviewApps(
      apps.map((a) => (a.id === appId ? { ...a, downloads: a.downloads + 1 } : a))
    );
    return;
  }

  try {
    await client.rpc('increment_app_downloads', { target_app_id: appId });
  } catch (err) {
    console.error('Download counter RPC error:', err);
  }
}

/**
 * Delete a file from Supabase Storage cleanly.
 */
export async function deleteStorageFile(
  bucket: string,
  storagePath: string
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !storagePath) return;
  try {
    await client.storage.from(bucket).remove([storagePath]);
  } catch (err) {
    console.error(`Failed to remove old file from ${bucket}:`, err);
  }
}

/**
 * Upload an APK or Icon to Supabase Storage with live 0-100% progress tracking.
 * In Local Preview mode (no Supabase keys yet), simulates upload progress cleanly and creates a local preview URL.
 */
export async function uploadFileWithProgress(
  bucket: typeof STORAGE_BUCKETS.APKS | typeof STORAGE_BUCKETS.ICONS,
  file: File,
  onProgress: (percent: number) => void
): Promise<{ publicUrl?: string; storagePath?: string; error?: string }> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${Date.now()}_${safeName}`;
  const client = getSupabaseClient();

  // Preview mode fallback (before user connects Supabase)
  if (!client) {
    for (let pct = 15; pct <= 100; pct += 20) {
      onProgress(Math.min(pct, 100));
      await new Promise((r) => setTimeout(r, 90));
    }
    const objectUrl = URL.createObjectURL(file);
    return { publicUrl: objectUrl, storagePath: `preview/${storagePath}` };
  }

  const { data: sessionData } = await client.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    return { error: 'Admin session expired. Please sign in again before uploading.' };
  }

  const uploadUrl = `${SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/${bucket}/${storagePath}`;

  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', uploadUrl, true);
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    xhr.setRequestHeader('apikey', SUPABASE_ANON_KEY);
    xhr.setRequestHeader('x-upsert', 'true');
    if (file.type) {
      xhr.setRequestHeader('Content-Type', file.type);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.round((event.loaded / event.total) * 100);
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        const { data: publicData } = client.storage.from(bucket).getPublicUrl(storagePath);
        resolve({
          publicUrl: publicData.publicUrl,
          storagePath,
        });
      } else {
        let message = `Upload failed (HTTP ${xhr.status})`;
        try {
          const errJson = JSON.parse(xhr.responseText);
          if (errJson?.message || errJson?.error) {
            message = errJson.message || errJson.error;
          }
        } catch {
          // keep default message
        }
        resolve({ error: message });
      }
    };

    xhr.onerror = () => {
      resolve({ error: 'Network error during file upload. Please check your Supabase CORS and storage policies.' });
    };

    xhr.send(file);
  });
}
