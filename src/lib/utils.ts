import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { EventStatus } from "@/lib/types";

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

export function formatDateId(
  dateInput: string | Date | undefined,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    year: "numeric",
  }
): string {
  if (!dateInput) return "-";
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", options).format(date);
}

export function formatDateTimeId(dateInput: string | Date | undefined): string {
  return formatDateId(dateInput, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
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
 * Sanitizes rich-text HTML authored via Tiptap before rendering in dangerouslySetInnerHTML.
 * Strips script/style/iframe/object/event-handlers and restricts href/src protocols.
 */
export function sanitizeRichHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<(script|style|iframe|object|embed|form|input|button)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|form|input|button)[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(['"])\s*(javascript:|data:text\/html|vbscript:)[^'"]*\2/gi, '$1="#"')
    .trim();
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

