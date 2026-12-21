import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabasePublishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseUrlValid = Boolean(supabaseUrl && isValidHttpUrl(supabaseUrl));
export const isSupabaseConfigured = Boolean(isSupabaseUrlValid && supabasePublishableKey);

let browserClient: SupabaseClient | null = null;
let initError: string | null = null;

if (supabaseUrl && !isSupabaseUrlValid) {
  initError = 'VITE_SUPABASE_URL is not a valid http/https URL.';
}

export function getSupabaseInitError(): string | null {
  return initError;
}

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured || !supabaseUrl || !supabasePublishableKey) {
    return null;
  }
  if (!browserClient) {
    try {
      browserClient = createClient(supabaseUrl, supabasePublishableKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      });
      initError = null;
    } catch (err) {
      initError = err instanceof Error ? err.message : 'Failed to initialize Supabase client.';
      return null;
    }
  }
  return browserClient;
}
