const RUNTIME_URL_ENV_KEY = ["NEXT", "PUBLIC", "SUPABASE", "URL"].join("_");
const RUNTIME_ANON_ENV_KEY = ["NEXT", "PUBLIC", "SUPABASE", "ANON", "KEY"].join("_");
const RUNTIME_SERVICE_ENV_KEY = ["SUPABASE", "SERVICE", "ROLE", "KEY"].join("_");

export function getSupabasePublicConfig(): {
  url: string | undefined;
  anonKey: string | undefined;
} {
  const env = process.env;
  const rawUrl = env[RUNTIME_URL_ENV_KEY]?.trim();
  const rawAnon = env[RUNTIME_ANON_ENV_KEY]?.trim();
  const validUrl = rawUrl && /^https?:\/\//i.test(rawUrl) ? rawUrl : undefined;
  const validAnon = rawAnon && rawAnon !== "local" ? rawAnon : undefined;
  return {
    url: validUrl,
    anonKey: validAnon,
  };
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey } = getSupabasePublicConfig();
  return Boolean(url && anonKey);
}

export function hasServiceRoleKey(): boolean {
  const { url } = getSupabasePublicConfig();
  const env = process.env;
  return Boolean(url && env[RUNTIME_SERVICE_ENV_KEY]);
}

