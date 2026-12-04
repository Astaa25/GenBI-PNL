import { formatDateId, formatDateTimeId } from "@/lib/utils";
import type {
  AttendanceParticipantItem,
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
} from "@/lib/types";

export interface AttendanceAvailability {
  open: boolean;
  reason?: "inactive" | "not_opened" | "closed_manual" | "deadline_passed";
  message?: string;
  opensAt?: string | null;
  closesAt?: string | null;
}

export function evaluateAttendanceAvailability(
  session: AttendanceSession,
  now: Date = new Date()
): AttendanceAvailability {
  const nowMs = now.getTime();

  if (session.status === "draft") {
    return {
      open: false,
      reason: "inactive",
      message: "Sesi absensi masih berstatus draf dan belum dibuka.",
      opensAt: session.opensAt || null,
      closesAt: session.closesAt || null,
    };
  }

  if (session.status === "closed") {
    return {
      open: false,
      reason: "closed_manual",
      message: "Sesi absensi telah ditutup oleh pengurus GenBI PNL.",
      opensAt: session.opensAt || null,
      closesAt: session.closesAt || null,
    };
  }

  if (session.opensAt) {
    const openMs = new Date(session.opensAt).getTime();
    if (!Number.isNaN(openMs) && nowMs < openMs) {
      return {
        open: false,
        reason: "not_opened",
        message: `Sesi absensi belum dibuka. Mulai pukul ${formatDateTimeId(session.opensAt)} WIB.`,
        opensAt: session.opensAt,
        closesAt: session.closesAt || null,
      };
    }
  }

  if (session.closesAt) {
    const closeMs = new Date(session.closesAt).getTime();
    if (!Number.isNaN(closeMs) && nowMs >= closeMs) {
      return {
        open: false,
        reason: "deadline_passed",
        message: "Waktu pengisian absensi untuk kegiatan ini telah berakhir.",
        opensAt: session.opensAt || null,
        closesAt: session.closesAt,
      };
    }
  }

  return {
    open: true,
    opensAt: session.opensAt || null,
    closesAt: session.closesAt || null,
  };
}

export interface AttendanceDivisionStat {
  divisionName: string;
  hadir: number;
  izin: number;
  sakit: number;
  belumAbsen: number;
  total: number;
  ratePercent: number;
}

export interface AttendanceSummary {
  totalParticipants: number;
  hadirCount: number;
  izinCount: number;
  sakitCount: number;
  belumAbsenCount: number;
  lateCount: number;
  recordedCount: number;
  attendanceRatePercent: number;
  hadirList: AttendanceRecord[];
  izinList: AttendanceRecord[];
  sakitList: AttendanceRecord[];
  belumAbsenList: AttendanceParticipantItem[];
  sharedDeviceWarnings: Map<string, number>;
  byDivision: AttendanceDivisionStat[];
}

export function aggregateAttendanceStats(
  participants: AttendanceParticipantItem[],
  records: AttendanceRecord[]
): AttendanceSummary {
  const byKey = new Map<string, AttendanceRecord>();
  const deviceCounter = new Map<string, number>();

  for (const r of records) {
    byKey.set(r.participantKey, r);
    if (r.deviceHash) {
      deviceCounter.set(r.deviceHash, (deviceCounter.get(r.deviceHash) ?? 0) + 1);
    }
  }

  const sharedDeviceWarnings = new Map<string, number>();
  for (const [hash, count] of deviceCounter.entries()) {
    if (count >= 2) {
      sharedDeviceWarnings.set(hash, count);
    }
  }

  const hadirList: AttendanceRecord[] = [];
  const izinList: AttendanceRecord[] = [];
  const sakitList: AttendanceRecord[] = [];
  const belumAbsenList: AttendanceParticipantItem[] = [];

  const divMap = new Map<
    string,
    { hadir: number; izin: number; sakit: number; belumAbsen: number }
  >();
  const ensureDiv = (name: string) => {
    const key = name || "Umum";
    let entry = divMap.get(key);
    if (!entry) {
      entry = { hadir: 0, izin: 0, sakit: 0, belumAbsen: 0 };
      divMap.set(key, entry);
    }
    return entry;
  };

  // Hitung peserta yang ada di daftar sesi
  const seenKeys = new Set<string>();
  for (const p of participants) {
    seenKeys.add(p.participantKey);
    const rec = byKey.get(p.participantKey);
    const divStat = ensureDiv(p.divisionName);
    if (!rec) {
      belumAbsenList.push(p);
      divStat.belumAbsen += 1;
    } else if (rec.status === "hadir") {
      hadirList.push(rec);
      divStat.hadir += 1;
    } else if (rec.status === "izin") {
      izinList.push(rec);
      divStat.izin += 1;
    } else {
      sakitList.push(rec);
      divStat.sakit += 1;
    }
  }

  // Sertakan juga record lama/yatim bila peserta sudah tidak di daftar aktif
  for (const r of records) {
    if (seenKeys.has(r.participantKey)) continue;
    const divStat = ensureDiv(r.divisionName);
    if (r.status === "hadir") {
      hadirList.push(r);
      divStat.hadir += 1;
    } else if (r.status === "izin") {
      izinList.push(r);
      divStat.izin += 1;
    } else {
      sakitList.push(r);
      divStat.sakit += 1;
    }
  }

  const sortRecs = (list: AttendanceRecord[]) =>
    [...list].sort((a, b) => a.participantName.localeCompare(b.participantName, "id"));

  const totalParticipants =
    hadirList.length + izinList.length + sakitList.length + belumAbsenList.length;
  const round1 = (n: number) => Math.round(n * 10) / 10;

  const byDivision: AttendanceDivisionStat[] = Array.from(divMap.entries())
    .map(([divisionName, counts]) => {
      const total =
        counts.hadir + counts.izin + counts.sakit + counts.belumAbsen;
      return {
        divisionName,
        ...counts,
        total,
        ratePercent: total > 0 ? round1((counts.hadir / total) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total || a.divisionName.localeCompare(b.divisionName, "id"));

  return {
    totalParticipants,
    hadirCount: hadirList.length,
    izinCount: izinList.length,
    sakitCount: sakitList.length,
    belumAbsenCount: belumAbsenList.length,
    lateCount: hadirList.filter((r) => r.isLate).length,
    recordedCount: hadirList.length + izinList.length + sakitList.length,
    attendanceRatePercent:
      totalParticipants > 0 ? round1((hadirList.length / totalParticipants) * 100) : 0,
    hadirList: sortRecs(hadirList),
    izinList: sortRecs(izinList),
    sakitList: sortRecs(sakitList),
    belumAbsenList: [...belumAbsenList].sort((a, b) =>
      a.fullName.localeCompare(b.fullName, "id")
    ),
    sharedDeviceWarnings,
    byDivision,
  };
}

export function formatAttendanceTimeWib(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = p.value;
  }
  const hour = map.hour === "24" ? "00" : (map.hour ?? "00");
  return `${hour}:${map.minute ?? "00"} WIB`;
}

export function getAttendanceStatusLabel(status: AttendanceStatus | "belum"): string {
  switch (status) {
    case "hadir":
      return "Hadir";
    case "izin":
      return "Izin";
    case "sakit":
      return "Sakit";
    case "belum":
      return "Belum Absen";
  }
}

export function formatWhatsappAttendanceSummary(
  session: AttendanceSession,
  summary: AttendanceSummary,
  targetFilter: "all" | AttendanceStatus | "belum" = "all"
): string {
  const lines: string[] = [];
  lines.push(`*REKAP ABSENSI: ${session.title}*`);
  lines.push(`Tanggal: ${formatDateId(session.eventDate)}`);
  if (session.location) {
    lines.push(`Lokasi: ${session.location}`);
  }
  lines.push(
    `Ringkasan: Hadir (${summary.hadirCount}) | Izin (${summary.izinCount}) | Sakit (${summary.sakitCount}) | Belum Absen (${summary.belumAbsenCount})`
  );
  lines.push("");

  const pushGroup = (
    heading: string,
    items: string[]
  ) => {
    lines.push(`*${heading} (${items.length}):*`);
    if (items.length === 0) {
      lines.push("- Tidak ada");
    } else {
      items.forEach((line, idx) => lines.push(`${idx + 1}. ${line}`));
    }
    lines.push("");
  };

  if (targetFilter === "all" || targetFilter === "hadir") {
    pushGroup(
      "Hadir",
      summary.hadirList.map(
        (r) =>
          `${r.participantName}${r.divisionName ? ` (${r.divisionName})` : ""} — ${formatAttendanceTimeWib(r.createdAt)}${r.isLate ? " [Terlambat]" : ""}`
      )
    );
  }

  if (targetFilter === "all" || targetFilter === "izin") {
    pushGroup(
      "Izin",
      summary.izinList.map(
        (r) =>
          `${r.participantName}${r.divisionName ? ` (${r.divisionName})` : ""}${r.notes ? ` — ${r.notes}` : ""}`
      )
    );
  }

  if (targetFilter === "all" || targetFilter === "sakit") {
    pushGroup(
      "Sakit",
      summary.sakitList.map(
        (r) =>
          `${r.participantName}${r.divisionName ? ` (${r.divisionName})` : ""}${r.notes ? ` — ${r.notes}` : ""}`
      )
    );
  }

  if (targetFilter === "all" || targetFilter === "belum") {
    pushGroup(
      "Belum Absen",
      summary.belumAbsenList.map(
        (p) => `${p.fullName}${p.divisionName ? ` (${p.divisionName})` : ""}`
      )
    );
  }

  return lines.join("\n").trim();
}

export function getAttendancePublicCode(
  session: Pick<AttendanceSession, "code" | "slug">
): string {
  return session.code?.trim() || session.slug?.trim() || "";
}

