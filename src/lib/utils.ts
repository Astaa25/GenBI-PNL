import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { AdvisorItem, Division, EventStatus, Member } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function parseWibSafeDate(dateInput: string | Date | undefined): Date | null {
  if (!dateInput) return null;
  if (typeof dateInput === "string") {
    const trimmed = dateInput.trim();
    if (!trimmed) return null;
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
      ? `${trimmed}T00:00:00+07:00`
      : trimmed;
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return Number.isNaN(dateInput.getTime()) ? null : dateInput;
}

export function formatDateId(
  dateInput: string | Date | undefined,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    year: "numeric",
  }
): string {
  const date = parseWibSafeDate(dateInput);
  if (!date) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    ...options,
  }).format(date);
}

export function formatDateTimeId(dateInput: string | Date | undefined): string {
  const date = parseWibSafeDate(dateInput);
  if (!date) return "-";
  const datePart = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  const timeParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of timeParts) {
    if (p.type !== "literal") map[p.type] = p.value;
  }
  const hour = map.hour === "24" ? "00" : (map.hour ?? "00");
  return `${datePart}, ${hour}:${map.minute ?? "00"}`;
}

/**
 * Memformat tanggal agenda dalam zona waktu WIB (Asia/Jakarta).
 * Jika waktu belum ditentukan (tanggal saja atau 00:00 WIB), hanya menampilkan tanggal tanpa jam.
 */
export function formatEventDateTimeId(dateInput: string | Date | undefined): string {
  const date = parseWibSafeDate(dateInput);
  if (!date) return "-";
  const datePart = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    return datePart;
  }
  const timeParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of timeParts) {
    if (p.type !== "literal") map[p.type] = p.value;
  }
  const hour = map.hour === "24" ? "00" : (map.hour ?? "00");
  const minute = map.minute ?? "00";
  if (hour === "00" && minute === "00") {
    return datePart;
  }
  return `${datePart}, ${hour}:${minute} WIB`;
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * Escapes HTML special characters to prevent HTML injection in emails or raw markup.
 */
export function escapeHtml(text: string): string {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function decodeBasicHtmlEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);?/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&colon;/gi, ":");
}

function isDangerousUriValue(rawValue: string): boolean {
  const decoded = decodeBasicHtmlEntities(rawValue);
  const compact = decoded.replace(/[\u0000-\u0020\s]+/g, "").toLowerCase();
  return (
    compact.startsWith("javascript:") ||
    compact.startsWith("vbscript:") ||
    compact.startsWith("data:text/html") ||
    compact.startsWith("data:image/svg+xml") ||
    compact.startsWith("data:application/")
  );
}

/**
 * Validates that a redirect path is strictly internal to this origin (prevents open redirects like //evil.com).
 */
export function sanitizeInternalRedirectPath(
  raw?: string | null,
  fallback = "/admin"
): string {
  const trimmed = (raw ?? "").trim();
  if (
    !trimmed ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    /[\r\n\t\0]/.test(trimmed)
  ) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, "https://internal.local");
    if (parsed.origin !== "https://internal.local") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Validates a URL used in <a href> or similar links; permits relative paths and http/https/mailto/tel only.
 */
export function sanitizeSafeUrl(raw?: string | null): string | undefined {
  const trimmed = (raw ?? "").trim();
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) return undefined;
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return undefined;
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "mailto:" ||
      parsed.protocol === "tel:"
    ) {
      return trimmed;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

/**
 * Validates uploaded attendance proof URLs (relative local upload path or HTTPS URL).
 */
export function isSafeProofUrl(raw?: string | null): boolean {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return true;
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;
  if (trimmed.startsWith("/uploads/attendance-proofs/") && !trimmed.includes("..")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") return true;
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Verifies raster image magic bytes for PNG, JPEG, WebP, and AVIF uploads.
 */
export function matchesRasterImageSignature(
  bytes: Uint8Array,
  mime: string
): boolean {
  if (bytes.length < 12) return false;
  if (mime === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  if (mime === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mime === "image/webp") {
    const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    return riff === "RIFF" && webp === "WEBP";
  }
  if (mime === "image/avif") {
    const ftyp = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
    if (ftyp !== "ftyp") return false;
    const brandWindow = Array.from(bytes.subarray(8, Math.min(bytes.length, 32)))
      .map((b) => String.fromCharCode(b))
      .join("");
    return /avif|avis|mif1/i.test(brandWindow);
  }
  return false;
}

/**
 * Sanitizes rich-text HTML authored via Tiptap before rendering in dangerouslySetInnerHTML.
 * Strips dangerous elements, inline event handlers (including slash-separated), and unsafe URI schemes.
 */
export function sanitizeRichHtml(html: string): string {
  if (!html) return "";
  let cleaned = html
    .replace(
      /<(script|style|iframe|object|embed|form|input|button|textarea|select|svg|math|noscript)[^>]*>[\s\S]*?<\/\1>/gi,
      ""
    )
    .replace(
      /<(script|style|iframe|object|embed|form|input|button|textarea|select|svg|math|meta|base|link|noscript)[^>]*\/?>/gi,
      ""
    );

  // Strip event handlers repeatedly to prevent nested bypasses (e.g. <img/onerror=...>)
  let prev = "";
  while (prev !== cleaned) {
    prev = cleaned;
    cleaned = cleaned.replace(
      /([\s/]+)on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,
      " "
    );
  }

  // Strip dangerous schemes in quoted and unquoted URI attributes
  cleaned = cleaned.replace(
    /\b(href|src|xlink:href|poster|action|formaction)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (_full, attr: string, q1?: string, q2?: string, q3?: string) => {
      const val = q1 ?? q2 ?? q3 ?? "";
      if (isDangerousUriValue(val)) {
        return `${attr}="#"`;
      }
      return `${attr}="${val.replace(/"/g, "&quot;")}"`;
    }
  );

  return cleaned.trim();
}

export function getRoleLabel(role: string): string {
  switch (role) {
    case "super_admin":
      return "BPH (Super Admin)";
    case "editor":
      return "Pubsos (Editor)";
    default:
      return role;
  }
}

export function getStatusLabel(status: string): string {
  const map: Record<string, string> = {
    draft: "Draf",
    pending_review: "Menunggu Persetujuan",
    published: "Terbit",
    scheduled: "Terjadwal",
    upcoming: "Akan Datang",
    completed: "Selesai",
    cancelled: "Dibatalkan",
    unread: "Belum Dibaca",
    read: "Sudah Dibaca",
    archived: "Diarsipkan",
  };
  return map[status] ?? status;
}

const EVENT_STATUS_PRIORITY: Record<EventStatus, number> = {
  upcoming: 0,
  completed: 1,
  cancelled: 2,
};

/**
 * Sorts agenda events cleanly by status and proximity in time:
 * 1) Upcoming events first, sorted from nearest/earliest date ascending.
 * 2) Completed events next, sorted from closest/most recent date descending.
 * 3) Cancelled events last, newest first.
 */
export function sortEventsByProximity<
  T extends { status: EventStatus; eventDate: string },
>(events: T[]): T[] {
  const toTimestamp = (iso: string) => {
    const ms = new Date(iso).getTime();
    return Number.isNaN(ms) ? 0 : ms;
  };

  return [...events].sort((a, b) => {
    const statusDiff =
      (EVENT_STATUS_PRIORITY[a.status] ?? 99) -
      (EVENT_STATUS_PRIORITY[b.status] ?? 99);
    if (statusDiff !== 0) return statusDiff;

    const tA = toTimestamp(a.eventDate);
    const tB = toTimestamp(b.eventDate);

    // Upcoming: soonest first; Completed/Cancelled: most recent (closest to today) first
    return a.status === "upcoming" ? tA - tB : tB - tA;
  });
}

/**
 * Mengurutkan pembina agar Pembina GenBI Lhokseumawe (KPw Bank Indonesia)
 * selalu berada di posisi paling awal (lebih tinggi), diikuti Pembina Komisariat PNL.
 */
export function sortAdvisors(advisors: AdvisorItem[] = []): AdvisorItem[] {
  const getRank = (adv: AdvisorItem) => {
    const role = adv.roleLabel.toLowerCase();
    const inst = adv.institution.toLowerCase();
    if (role.includes("lhokseumawe") && !role.includes("komisariat") && !role.includes("pnl")) {
      return 0;
    }
    if (inst.includes("bank indonesia")) return 0;
    if (role.includes("komisariat") || role.includes("pnl") || inst.includes("politeknik")) {
      return 1;
    }
    return 2;
  };
  return [...advisors].sort((a, b) => getRank(a) - getRank(b));
}

function getMemberRoleRank(member: Member): number {
  const role = member.roleTitle.toLowerCase();
  if (member.isBph) {
    if (role.includes("ketua umum") || role === "ketua") return 0;
    if (role.includes("wakil ketua")) return 1;
    if (role.includes("sekretaris umum") || role.startsWith("sekretaris")) return 2;
    if (role.includes("wakil sekretaris")) return 3;
    if (role.includes("bendahara umum") || role.startsWith("bendahara")) return 4;
    if (role.includes("wakil bendahara")) return 5;
    return 6;
  }
  if (role.startsWith("ketua ") || role.includes("kadiv") || role.includes("koordinator")) return 0;
  if (role.startsWith("wakil ")) return 1;
  if (role.startsWith("sekretaris")) return 2;
  if (role.startsWith("bendahara")) return 3;
  return 4;
}

/**
 * Mengurutkan pengurus berdasarkan struktur organisasi:
 * BPH -> Kadiv Divisi 1 -> Anggota Divisi 1 -> Kadiv Divisi 2 -> Anggota Divisi 2 -> dst.
 */
export function sortMembersByHierarchy(
  members: Member[],
  divisions: Division[] = []
): Member[] {
  const divOrderMap = new Map<string, number>();
  [...divisions]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .forEach((d, idx) => {
      divOrderMap.set(d.name.toLowerCase(), d.slug === "bph" ? -1 : idx);
    });

  return [...members].sort((a, b) => {
    const divA = a.isBph ? -1 : (divOrderMap.get(a.divisionName.toLowerCase()) ?? 99);
    const divB = b.isBph ? -1 : (divOrderMap.get(b.divisionName.toLowerCase()) ?? 99);
    if (divA !== divB) return divA - divB;

    const rankA = getMemberRoleRank(a);
    const rankB = getMemberRoleRank(b);
    if (rankA !== rankB) return rankA - rankB;

    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.fullName.localeCompare(b.fullName, "id");
  });
}

