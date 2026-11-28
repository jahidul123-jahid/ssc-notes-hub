import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Local storage key for dynamic dashboard configuration
export const SUPABASE_STORAGE_KEYS = {
  URL: 'ssc_hub_supabase_url',
  ANON_KEY: 'ssc_hub_supabase_anon_key'
};

// Default project credentials (configured for live SSC Note Box)
const DEFAULT_SUPABASE_URL = 'https://dwgbjgetvzbplmqesnzd.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_KBJuwv05q761VfOhjWHj8w_DOq2b-nb';

// Retrieve configuration from Vite environment variables, localStorage, or defaults
export function getSupabaseCredentials(): { url: string; anonKey: string } {
  const envUrl = import.meta.env.VITE_SUPABASE_URL || '';
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

  const localUrl = typeof window !== 'undefined' ? localStorage.getItem(SUPABASE_STORAGE_KEYS.URL) || '' : '';
  const localKey = typeof window !== 'undefined' ? localStorage.getItem(SUPABASE_STORAGE_KEYS.ANON_KEY) || '' : '';

  const url = localUrl.trim() || envUrl.trim() || DEFAULT_SUPABASE_URL;
  const anonKey = localKey.trim() || envKey.trim() || DEFAULT_SUPABASE_ANON_KEY;

  return { url, anonKey };
}

let cachedClient: SupabaseClient | null = null;
let lastUsedUrl = '';
let lastUsedKey = '';

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey } = getSupabaseCredentials();

  if (!url || !anonKey || url === 'your_supabase_url_here') {
    return null;
  }

  // Reuse existing instance if credentials haven't changed
  if (cachedClient && lastUsedUrl === url && lastUsedKey === anonKey) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    });
    lastUsedUrl = url;
    lastUsedKey = anonKey;
    return cachedClient;
  } catch (err) {
    console.error("Supabase client initialization error:", err);
    return null;
  }
}

export const isSupabaseConfigured = (): boolean => {
  return getSupabaseClient() !== null;
};

// Export direct client helper
export const supabase = getSupabaseClient();

// Ready-to-use SQL Schema for 1-click database setup in Supabase SQL Editor
export const SUPABASE_SQL_SETUP = `-- The database setup now lives in the project repository:
--   supabase/01_security_and_schema.sql  (security rules, reports, exam system)
--   supabase/02_seed_questions.sql       (verified MCQ question bank)
-- Run both in Supabase Dashboard -> SQL Editor.
-- Do NOT run older "unlock" scripts: they make every note editable by anyone.`;
