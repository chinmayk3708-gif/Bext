/**
 * Supabase & Admin Portal Configuration
 * -------------------------------------------------------------------------
 * Configure your Supabase credentials in `.env` (recommended):
 *   VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
 *   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
 *   VITE_ADMIN_USERNAME=hackerx_admin
 *
 * Or replace the fallback values below directly.
 * Note: Your admin user in Supabase Auth should be created with the email:
 *   `${ADMIN_USERNAME}@admin.local`
 */

export const SUPABASE_URL: string =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ||
  'https://xywswzuxygeqzftjccye.supabase.co';

export const SUPABASE_ANON_KEY: string =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  'sb_publishable_0a_EpvaSEjlLv5az5659JA_8dxEOvmi';

export const ADMIN_USERNAME: string =
  (import.meta.env.VITE_ADMIN_USERNAME as string | undefined)?.trim() ||
  'hackerx_admin';

export const ADMIN_EMAIL = `${ADMIN_USERNAME.toLowerCase()}@admin.local`;

export const STORAGE_BUCKETS = {
  APKS: 'apks',
  ICONS: 'icons',
} as const;

export function isSupabaseConfigured(): boolean {
  return (
    Boolean(SUPABASE_URL) &&
    Boolean(SUPABASE_ANON_KEY) &&
    !SUPABASE_URL.includes('YOUR_PROJECT_ID') &&
    !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY') &&
    SUPABASE_URL.startsWith('https://') &&
    !SUPABASE_ANON_KEY.startsWith('http://') &&
    !SUPABASE_ANON_KEY.startsWith('https://')
  );
}
