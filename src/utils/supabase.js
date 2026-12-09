import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseKey =
  (
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    import.meta.env.VITE_SUPABASE_ANON_KEY
  )?.trim() || '';

let client = null;
let configError = '';

if (supabaseUrl && supabaseKey) {
  try {
    const parsedUrl = new URL(supabaseUrl);
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      configError = 'VITE_SUPABASE_URL harus diawali http:// atau https://.';
    } else {
      client = createClient(parsedUrl.origin, supabaseKey);
    }
  } catch (err) {
    configError = err?.message || 'Format VITE_SUPABASE_URL tidak valid.';
  }
}

export const supabaseConfigError = configError;
export const isSupabaseConfigured = Boolean(client);
export const supabase = client;
