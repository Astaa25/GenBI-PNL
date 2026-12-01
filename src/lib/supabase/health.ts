import {
  getSupabasePublicConfig,
  isSupabaseConfigured,
} from "@/lib/supabase/config";

let schemaCache: { ready: boolean; checkedAt: number } | null = null;
let formsSchemaCache: { ready: boolean; checkedAt: number } | null = null;
const SCHEMA_CACHE_TTL_MS = 30_000;
const FORMS_MISSING_CACHE_TTL_MS = 8_000;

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
    const { url, anonKey } = getSupabasePublicConfig();
    if (!url || !anonKey) return false;
    const res = await fetch(`${url}/rest/v1/site_settings?select=key&limit=1`, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    const ready = res.ok;
    schemaCache = { ready, checkedAt: now };
    return ready;
  } catch {
    schemaCache = { ready: false, checkedAt: now };
    return false;
  }
}

/**
 * Checks whether the relational forms tables from supabase/migrations/20261201_forms_system.sql
 * exist in Supabase.
 */
export async function isSupabaseFormsReady(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  const now = Date.now();
  if (formsSchemaCache) {
    const ttl = formsSchemaCache.ready ? SCHEMA_CACHE_TTL_MS : FORMS_MISSING_CACHE_TTL_MS;
    if (now - formsSchemaCache.checkedAt < ttl) {
      return formsSchemaCache.ready;
    }
  }

  try {
    const { url, anonKey } = getSupabasePublicConfig();
    if (!url || !anonKey) return false;
    const res = await fetch(`${url}/rest/v1/forms?select=id&limit=1`, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    const ready = res.ok;
    formsSchemaCache = { ready, checkedAt: now };
    return ready;
  } catch {
    formsSchemaCache = { ready: false, checkedAt: now };
    return false;
  }
}

export async function getFormsStorageMode(): Promise<
  "supabase" | "supabase_needs_migration" | "local"
> {
  if (await isSupabaseFormsReady()) return "supabase";
  if (await isSupabaseSchemaReady()) return "supabase_needs_migration";
  return "local";
}

export function resetSupabaseSchemaCache() {
  schemaCache = null;
  formsSchemaCache = null;
}

