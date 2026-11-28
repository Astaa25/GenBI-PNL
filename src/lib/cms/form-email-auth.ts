import crypto from "node:crypto";
import { cookies } from "next/headers";

export const VERIFIED_EMAIL_COOKIE = "genbi_form_verified_email";

function getSecret(): string {
  return process.env.LOCAL_ADMIN_SESSION_SECRET || "genbi-pnl-local-cms-secret-2026";
}

function sign(dataB64: string): string {
  return crypto.createHmac("sha256", getSecret()).update(dataB64).digest("base64url");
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
  const expected = sign(b64);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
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

export async function getServerVerifiedGoogleEmail(): Promise<{
  email: string;
  name?: string;
} | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(VERIFIED_EMAIL_COOKIE)?.value;
  if (!token) return null;
  return verifyEmailToken(token);
}

