import crypto from "node:crypto";
import { cookies } from "next/headers";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { readLocalDatabase } from "@/lib/cms/local-store";
import type { AdminProfile, AdminRole } from "@/lib/types";

export const LOCAL_SESSION_COOKIE = "genbi_local_session";
const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
const MAX_SESSION_MS = 8 * 60 * 60 * 1000; // 8 hours

export interface DemoAccountCredential {
  email: string;
  password: string;
  role: AdminRole;
  label: string;
}

export const LOCAL_DEMO_CREDENTIALS: DemoAccountCredential[] = [
  {
    email: "bph@genbi-pnl.org",
    password: "BphPNL#2026",
    role: "super_admin",
    label: "BPH — Badan Pengurus Harian (Super Admin)",
  },
  {
    email: "pubsos@genbi-pnl.org",
    password: "PubsosPNL#2026",
    role: "editor",
    label: "Pubsos — Publikasi & Sosialisasi (Editor)",
  },
];

interface LocalSessionPayload {
  userId: string;
  email: string;
  lastActiveAt: number;
  exp: number;
}

function getSessionSecret(): string {
  return process.env.LOCAL_ADMIN_SESSION_SECRET || "genbi-pnl-local-cms-secret-2026";
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function createLocalSessionToken(userId: string, email: string): string {
  const now = Date.now();
  const payload: LocalSessionPayload = {
    userId,
    email,
    lastActiveAt: now,
    exp: now + MAX_SESSION_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifyLocalSessionToken(token: string): LocalSessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8")
    ) as LocalSessionPayload;
    const now = Date.now();
    if (now > parsed.exp) return null;
    if (now - parsed.lastActiveAt > IDLE_TIMEOUT_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function hashLocalPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyLocalPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(":");
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export async function authenticateLocalAccount(
  email: string,
  password: string
): Promise<AdminProfile | null> {
  const normalized = email.trim().toLowerCase();
  const db = await readLocalDatabase();
  const profile = db.profiles.find(
    (p) => p.email.toLowerCase() === normalized && p.isActive
  );

  if (profile?.localPasswordHash && verifyLocalPassword(password, profile.localPasswordHash)) {
    return profile;
  }

  const matchedCred = LOCAL_DEMO_CREDENTIALS.find(
    (c) => c.email.toLowerCase() === normalized && c.password === password
  );
  if (!matchedCred) return null;

  if (profile) return profile;

  return {
    id: `local-${matchedCred.role}`,
    email: matchedCred.email,
    fullName: matchedCred.label,
    role: matchedCred.role,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function getCurrentAdmin(): Promise<AdminProfile | null> {
  if (await isSupabaseSchemaReady()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .eq("is_active", true)
        .single();

      if (!profile) return null;

      return {
        id: profile.id,
        email: profile.email,
        fullName: profile.full_name,
        role: profile.role as AdminRole,
        avatarUrl: profile.avatar_url ?? undefined,
        divisionLabel: profile.division_label ?? undefined,
        isActive: profile.is_active,
        createdAt: profile.created_at,
        updatedAt: profile.updated_at,
      };
    } catch {
      return null;
    }
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(LOCAL_SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = verifyLocalSessionToken(token);
  if (!payload) return null;

  const db = await readLocalDatabase();
  const profile = db.profiles.find(
    (p) =>
      (p.id === payload.userId || p.email.toLowerCase() === payload.email.toLowerCase()) &&
      p.isActive
  );

  return profile ?? null;
}

export async function requireAdmin(
  allowedRoles?: AdminRole[]
): Promise<AdminProfile> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    throw new Error("UNAUTHORIZED");
  }
  if (allowedRoles && !allowedRoles.includes(admin.role)) {
    throw new Error("FORBIDDEN");
  }
  return admin;
}

