import crypto from "node:crypto";

function getHashSalt(): string {
  return (
    process.env.LOCAL_ADMIN_SESSION_SECRET ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "genbi-pnl-hash-salt-2026"
  );
}

/**
 * Menghasilkan hash SHA-256 searah dari IP + User-Agent (tanpa pernah menyimpan IP mentah).
 */
export function hashDeviceFingerprint(ip: string, userAgent: string): string {
  const normalizedUa = (userAgent || "unknown").trim().toLowerCase().slice(0, 180);
  const raw = `${ip.trim()}::${normalizedUa}`;
  return crypto
    .createHmac("sha256", getHashSalt())
    .update(raw)
    .digest("hex")
    .slice(0, 32);
}

/**
 * Menghasilkan hash SHA-256 deterministik untuk kode PIN sesi absensi 4-6 digit.
 */
export function hashAttendancePin(pin: string): string {
  const cleanPin = pin.trim();
  if (!cleanPin) return "";
  return crypto
    .createHash("sha256")
    .update(`genbi-att-pin::${cleanPin}`)
    .digest("hex");
}

