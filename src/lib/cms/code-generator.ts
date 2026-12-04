import crypto from "node:crypto";

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const CODE_DIGITS = "23456789";
const CODE_ALL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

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

