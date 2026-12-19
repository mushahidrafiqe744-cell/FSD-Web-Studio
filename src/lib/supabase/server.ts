import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let serverClient: SupabaseClient | null = null;
let serverAdminClient: SupabaseClient | null = null;

function getSupabaseUrl(): string {
  return (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
}

function getSupabasePublishableKey(): string {
  return (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
}

function getSupabaseServiceRoleKey(): string {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
}

export function isSupabaseServerConfigured(): boolean {
  const url = getSupabaseUrl();
  return Boolean(url && (getSupabaseServiceRoleKey() || getSupabasePublishableKey()));
}

export function hasSupabaseAdminKey(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseServiceRoleKey());
}

/**
 * Returns a server-side Supabase client. Uses the service role key when set
 * (recommended for protected backend writes), otherwise falls back to the
 * publishable key respecting Row Level Security policies.
 */
export function getSupabaseServerClient(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const serviceKey = getSupabaseServiceRoleKey();
  const publishableKey = getSupabasePublishableKey();

  if (!url) return null;

  if (serviceKey) {
    if (!serverAdminClient) {
      serverAdminClient = createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    }
    return serverAdminClient;
  }

  if (!publishableKey) return null;

  if (!serverClient) {
    serverClient = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return serverClient;
}
