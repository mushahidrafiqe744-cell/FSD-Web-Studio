import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let serverClient: SupabaseClient | null = null;
let serverAdminClient: SupabaseClient | null = null;
let lastInitError: string | null = null;

const REQUIRED_TABLES = [
  'projects',
  'team_members',
  'team_accounts',
  'team_applications',
  'biometric_devices',
  'inquiries',
  'studio_settings',
] as const;

export interface SupabaseDiagnostics {
  configured: boolean;
  urlValid: boolean;
  hasPublishableKey: boolean;
  hasServiceRoleKey: boolean;
  reachable: boolean;
  missingTables: string[];
  initError?: string;
  checkedAt: string;
}

let cachedDiagnostics: { expiresAt: number; data: SupabaseDiagnostics } | null = null;

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getSupabaseUrl(): string {
  return (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
}

function getSupabasePublishableKey(): string {
  return (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
}

function getSupabaseServiceRoleKey(): string {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
}

export function isSupabaseServerConfigured(): boolean {
  const url = getSupabaseUrl();
  return Boolean(url && isValidHttpUrl(url) && (getSupabaseServiceRoleKey() || getSupabasePublishableKey()));
}

export function hasSupabaseAdminKey(): boolean {
  const url = getSupabaseUrl();
  return Boolean(url && isValidHttpUrl(url) && getSupabaseServiceRoleKey());
}

export function getSupabaseServerInitError(): string | null {
  return lastInitError;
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
  if (!isValidHttpUrl(url)) {
    lastInitError = 'SUPABASE_URL is not a valid http/https URL.';
    return null;
  }

  try {
    if (serviceKey) {
      if (!serverAdminClient) {
        serverAdminClient = createClient(url, serviceKey, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
      }
      lastInitError = null;
      return serverAdminClient;
    }

    if (!publishableKey) return null;

    if (!serverClient) {
      serverClient = createClient(url, publishableKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    }
    lastInitError = null;
    return serverClient;
  } catch (err) {
    lastInitError = err instanceof Error ? err.message : 'Failed to initialize Supabase server client.';
    return null;
  }
}

export async function checkSupabaseDiagnostics(force = false): Promise<SupabaseDiagnostics> {
  const now = Date.now();
  if (!force && cachedDiagnostics && cachedDiagnostics.expiresAt > now) {
    return cachedDiagnostics.data;
  }

  const url = getSupabaseUrl();
  const urlValid = Boolean(url && isValidHttpUrl(url));
  const hasPublishableKey = Boolean(getSupabasePublishableKey());
  const hasServiceRoleKey = Boolean(getSupabaseServiceRoleKey());
  const activeKey = getSupabaseServiceRoleKey() || getSupabasePublishableKey();
  const configured = Boolean(urlValid && activeKey);

  if (!configured) {
    const data: SupabaseDiagnostics = {
      configured: false,
      urlValid,
      hasPublishableKey,
      hasServiceRoleKey,
      reachable: false,
      missingTables: [],
      initError: url && !urlValid ? 'SUPABASE_URL is invalid.' : undefined,
      checkedAt: new Date(now).toISOString(),
    };
    cachedDiagnostics = { expiresAt: now + 30_000, data };
    return data;
  }

  const missingTables: string[] = [];
  let reachable = false;
  let initError: string | undefined = lastInitError || undefined;

  try {
    const results = await Promise.all(
      REQUIRED_TABLES.map(async (table) => {
        const res = await fetch(`${url}/rest/v1/${table}?select=*&limit=0`, {
          headers: {
            apikey: activeKey,
            Authorization: `Bearer ${activeKey}`,
          },
          signal: AbortSignal.timeout(4000),
        });
        return { table, status: res.status };
      })
    );

    reachable = true;
    for (const item of results) {
      if (item.status === 404) {
        missingTables.push(item.table);
      }
    }
  } catch (err) {
    reachable = false;
    initError = err instanceof Error ? err.message : 'Could not reach Supabase endpoint.';
  }

  const data: SupabaseDiagnostics = {
    configured,
    urlValid,
    hasPublishableKey,
    hasServiceRoleKey,
    reachable,
    missingTables,
    initError,
    checkedAt: new Date(now).toISOString(),
  };
  cachedDiagnostics = { expiresAt: now + 30_000, data };
  return data;
}
