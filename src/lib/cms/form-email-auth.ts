import crypto from "node:crypto";
import { cookies } from "next/headers";
import { sanitizeInternalRedirectPath } from "@/lib/utils";

export const VERIFIED_EMAIL_COOKIE = "genbi_form_verified_email";
export const GOOGLE_OAUTH_NONCE_COOKIE = "genbi_oauth_nonce";

function getSecret(): string {
  return (
    process.env.LOCAL_ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "genbi-pnl-local-cms-secret-2026"
  );
}

function sign(dataB64: string): string {
  return crypto.createHmac("sha256", getSecret()).update(dataB64).digest("base64url");
}

function safeEqualStrings(aStr: string, bStr: string): boolean {
  const a = Buffer.from(aStr);
  const b = Buffer.from(bStr);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function createVerifiedEmailToken(email: string, name?: string): string {
  const payload = {
    email: email.trim().toLowerCase(),
    name: name?.trim() || undefined,
    exp: Date.now() + 2 * 60 * 60 * 1000, // 2 jam
  };
  const b64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${b64}.${sign(b64)}`;
}

export function verifyEmailToken(
  token: string
): { email: string; name?: string } | null {
  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return null;
  if (!safeEqualStrings(sig, sign(b64))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(b64, "base64url").toString("utf-8")) as {
      email: string;
      name?: string;
      exp: number;
    };
    if (Date.now() > parsed.exp || !parsed.email) return null;
    return { email: parsed.email, name: parsed.name };
  } catch {
    return null;
  }
}

export function createSignedOAuthState(nextPath: string, nonce: string): string {
  const payload = {
    next: sanitizeInternalRedirectPath(nextPath, "/form"),
    nonce,
    exp: Date.now() + 10 * 60 * 1000, // 10 menit
  };
  const b64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${b64}.${sign(b64)}`;
}

export function verifySignedOAuthState(
  stateToken: string,
  expectedNonce?: string
): { next: string } | null {
  const [b64, sig] = stateToken.split(".");
  if (!b64 || !sig || !expectedNonce) return null;
  if (!safeEqualStrings(sig, sign(b64))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(b64, "base64url").toString("utf-8")) as {
      next?: string;
      nonce?: string;
      exp?: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp || !parsed.nonce) return null;
    if (!safeEqualStrings(parsed.nonce, expectedNonce)) return null;
    return {
      next: sanitizeInternalRedirectPath(parsed.next, "/form"),
    };
  } catch {
    return null;
  }
}

export async function getServerVerifiedGoogleEmail(): Promise<{
  email: string;
  name?: string;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(VERIFIED_EMAIL_COOKIE)?.value;
  if (!token) return null;
  return verifyEmailToken(token);
}

