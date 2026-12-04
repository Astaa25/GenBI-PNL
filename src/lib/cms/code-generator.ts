import crypto from "node:crypto";
import {
  ATTENDANCE_CODE_PREFIX,
  sanitizeAgendaCodeSuffix,
} from "@/lib/attendance-utils";

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE_DIGITS = "23456789";
const CODE_ALL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const SUFFIX_FALLBACK_CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/**
 * Menghasilkan kode publik acak 10 karakter kombinasi huruf kapital & angka (cth. DNU16NFJU5).
 */
export function generateUniquePublicCode(existingCodes: Set<string>): string {
  for (let attempt = 0; attempt < 30; attempt++) {
    const chars: string[] = [
      CODE_LETTERS[crypto.randomInt(CODE_LETTERS.length)],
      CODE_LETTERS[crypto.randomInt(CODE_LETTERS.length)],
      CODE_DIGITS[crypto.randomInt(CODE_DIGITS.length)],
      CODE_DIGITS[crypto.randomInt(CODE_DIGITS.length)],
    ];
    while (chars.length < 10) {
      chars.push(CODE_ALL[crypto.randomInt(CODE_ALL.length)]);
    }
    for (let i = chars.length - 1; i > 0; i--) {
      const j = crypto.randomInt(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }
    const candidate = chars.join("");
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
  }
  return `GB${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

/**
 * Menghasilkan kode absensi otomatis berformat `GENBI26` + kode agenda (cth. `GENBI26U8`, `GENBI26D6`).
 * Jika kode agenda kosong atau terjadi tabrakan dengan sesi lain, tetap menjaga format `GENBI26__` yang unik
 * dan memenuhi batasan DB `^[A-Z0-9]{6,20}$`.
 */
export function generateAttendancePublicCode(
  existingCodes: Set<string>,
  agendaCode?: string | null
): string {
  const used = new Set(
    Array.from(existingCodes, (c) => c.trim().toUpperCase()).filter(Boolean)
  );
  const cleanSuffix = sanitizeAgendaCodeSuffix(agendaCode);

  if (cleanSuffix) {
    const primary = `${ATTENDANCE_CODE_PREFIX}${cleanSuffix}`;
    if (!used.has(primary)) {
      return primary;
    }

    const basePrefix = `${ATTENDANCE_CODE_PREFIX}${cleanSuffix.slice(0, 12)}`;
    for (const ch of SUFFIX_FALLBACK_CHARS) {
      const candidate = `${basePrefix}${ch}`;
      if (!used.has(candidate)) {
        return candidate;
      }
    }
  }

  for (let attempt = 0; attempt < 40; attempt++) {
    const c1 = CODE_LETTERS[crypto.randomInt(CODE_LETTERS.length)];
    const c2 = CODE_DIGITS[crypto.randomInt(CODE_DIGITS.length)];
    const candidate = `${ATTENDANCE_CODE_PREFIX}${c1}${c2}`;
    if (!used.has(candidate)) {
      return candidate;
    }
  }

  const fallbackPrefix = `${ATTENDANCE_CODE_PREFIX}${cleanSuffix.slice(0, 9)}`;
  return `${fallbackPrefix}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

