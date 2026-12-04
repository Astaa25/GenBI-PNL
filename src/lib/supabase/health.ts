import {
  getSupabasePublicConfig,
  isSupabaseConfigured,
} from "@/lib/supabase/config";

let schemaCache: { ready: boolean; checkedAt: number } | null = null;
let formsSchemaCache: { ready: boolean; checkedAt: number } | null = null;
let votesSchemaCache: { ready: boolean; checkedAt: number } | null = null;
let attendanceSchemaCache: { ready: boolean; checkedAt: number } | null = null;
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

async function checkRpcHealth(
  rpcName: string,
  cacheRef: { value: { ready: boolean; checkedAt: number } | null }
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;

  const now = Date.now();
  if (cacheRef.value) {
    const ttl = cacheRef.value.ready ? SCHEMA_CACHE_TTL_MS : FORMS_MISSING_CACHE_TTL_MS;
    if (now - cacheRef.value.checkedAt < ttl) {
      return cacheRef.value.ready;
    }
  }

  try {
    const { url, anonKey } = getSupabasePublicConfig();
    if (!url || !anonKey) return false;
    const res = await fetch(`${url}/rest/v1/rpc/${rpcName}`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_code: "__HEALTH__" }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    const ready = res.ok;
    cacheRef.value = { ready, checkedAt: now };
    return ready;
  } catch {
    cacheRef.value = { ready: false, checkedAt: now };
    return false;
  }
}

export async function isSupabaseVotesReady(): Promise<boolean> {
  const ref = { value: votesSchemaCache };
  const ok = await checkRpcHealth("get_public_vote_by_code", ref);
  votesSchemaCache = ref.value;
  return ok;
}

export async function getVotesStorageMode(): Promise<
  "supabase" | "supabase_needs_migration" | "local"
> {
  if (await isSupabaseVotesReady()) return "supabase";
  if (await isSupabaseSchemaReady()) return "supabase_needs_migration";
  return "local";
}

export async function isSupabaseAttendanceReady(): Promise<boolean> {
  const ref = { value: attendanceSchemaCache };
  const ok = await checkRpcHealth("get_public_attendance_by_code", ref);
  attendanceSchemaCache = ref.value;
  return ok;
}

export async function getAttendanceStorageMode(): Promise<
  "supabase" | "supabase_needs_migration" | "local"
> {
  if (await isSupabaseAttendanceReady()) return "supabase";
  if (await isSupabaseSchemaReady()) return "supabase_needs_migration";
  return "local";
}

export function resetSupabaseSchemaCache() {
  schemaCache = null;
  formsSchemaCache = null;
  votesSchemaCache = null;
  attendanceSchemaCache = null;
}

