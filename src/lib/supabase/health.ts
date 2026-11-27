import { isSupabaseConfigured } from "@/lib/supabase/config";

let schemaCache: { ready: boolean; checkedAt: number } | null = null;
const SCHEMA_CACHE_TTL_MS = 30_000;

/**
 * Checks whether Supabase env vars are configured AND the database tables
 * from supabase/schema.sql have been initialized.
 */
export async function isSupabaseSchemaReady(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  const now = Date.now();
  if (schemaCache && now - schemaCache.checkedAt < SCHEMA_CACHE_TTL_MS) {
    return schemaCache.ready;
  }

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const res = await fetch(`${url}/rest/v1/site_settings?select=key&limit=1`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });

    const ready = res.ok;
    schemaCache = { ready, checkedAt: now };
    return ready;
  } catch {
    schemaCache = { ready: false, checkedAt: now };
    return false;
  }
}

export function resetSupabaseSchemaCache() {
  schemaCache = null;
}

