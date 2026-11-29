/**
 * Utilitas normalisasi, parsing, dan formatting waktu 24 jam (HH:mm)
 * dengan zona waktu konsisten Asia/Jakarta (WIB / UTC+07:00).
 */

export const WIB_TIMEZONE = "Asia/Jakarta";

/**
 * Menormalisasi input waktu seperti "07.30", "07:30", "7.30", "0800" menjadi "HH:mm".
 * Mengembalikan "" jika input kosong, atau null jika format/rentang jam-menit tidak valid.
 */
export function normalizeTimeInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const replaced = trimmed.replace(/\./g, ":");

  let hoursStr: string;
  let minutesStr: string;

  const colonMatch = replaced.match(/^(\d{1,2}):(\d{1,2})$/);
  if (colonMatch) {
    hoursStr = colonMatch[1];
    minutesStr = colonMatch[2];
  } else {
    const digitsOnly = replaced.replace(/\D/g, "");
    if (digitsOnly.length === 4) {
      hoursStr = digitsOnly.slice(0, 2);
      minutesStr = digitsOnly.slice(2, 4);
    } else if (digitsOnly.length === 3) {
      hoursStr = digitsOnly.slice(0, 1);
      minutesStr = digitsOnly.slice(1, 3);
    } else {
      return null;
    }
  }

  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/**
 * Mengekstrak tanggal (YYYY-MM-DD) dan waktu (HH:mm) dalam zona waktu WIB (Asia/Jakarta)
 * dari string ISO atau tanggal apapun tanpa pergeseran timezone.
 */
export function extractWibDateAndTime(isoInput?: string): {
  date: string;
  time: string;
} {
  if (!isoInput) return { date: "", time: "" };
  const trimmed = isoInput.trim();
  if (!trimmed) return { date: "", time: "" };

  // Jika sudah dalam format YYYY-MM-DDTHH:mm... tanpa Z dan dengan +07:00, atau tanggal saja
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return { date: trimmed, time: "00:00" };
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return { date: "", time: "" };
  }

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: WIB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(parsed);

  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = p.value;
  }

  const hour = map.hour === "24" ? "00" : (map.hour ?? "00");
  const date = `${map.year}-${map.month}-${map.day}`;
  const time = `${hour}:${map.minute ?? "00"}`;
  return { date, time };
}

/**
 * Menggabungkan tanggal (YYYY-MM-DD) dan waktu (HH:mm / HH.mm) menjadi string ISO WIB (+07:00)
 * agar tidak mengalami pergeseran jam saat disimpan atau dimuat ulang.
 */
export function combineWibDateAndTime(date: string, time: string): string {
  const cleanDate = date.trim();
  if (!cleanDate) return "";
  const normalizedTime = normalizeTimeInput(time);
  const safeTime = normalizedTime && normalizedTime !== "" ? normalizedTime : "00:00";
  return `${cleanDate}T${safeTime}:00+07:00`;
}

