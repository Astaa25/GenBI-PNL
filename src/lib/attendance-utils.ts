import { formatDateId, formatDateTimeId } from "@/lib/utils";
import type {
  AttendanceParticipantItem,
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  AttendanceWarningLevel,
} from "@/lib/types";

export const ATTENDANCE_STATUS_WEIGHTS: Record<AttendanceStatus, number> = {
  hadir: 1,
  sakit: 0.5,
  izin: 0.3,
  alpa: 0,
};

export const ATTENDANCE_LOW_PERCENT_THRESHOLD = 70;

export const ATTENDANCE_SPREADSHEET_COLORS = {
  hadir: {
    bg: "#93C47D",
    argb: "FF93C47D",
    text: "#0A1F4D",
    label: "Hadir",
    shortCode: "H",
    weightLabel: "100%",
  },
  sakit: {
    bg: "#FFD966",
    argb: "FFFFD966",
    text: "#713F12",
    label: "Sakit",
    shortCode: "S",
    weightLabel: "50%",
  },
  izin: {
    bg: "#CCCCCC",
    argb: "FFCCCCCC",
    text: "#1E293B",
    label: "Izin/Magang",
    shortCode: "I",
    weightLabel: "30%",
  },
  alpa: {
    bg: "#E06666",
    argb: "FFE06666",
    text: "#FFFFFF",
    label: "Tanpa Keterangan/Alpa",
    shortCode: "A",
    weightLabel: "0%",
  },
  tidak_ada: {
    bg: "#999999",
    argb: "FF999999",
    text: "#FFFFFF",
    label: "Tidak ada",
    shortCode: "",
    weightLabel: "-",
  },
  non_batch: {
    bg: "#434343",
    argb: "FF434343",
    text: "#FFFFFF",
    label: "Tidak di Batch 1 / Tidak lanjut Batch 2",
    shortCode: "",
    weightLabel: "-",
  },
  belum: {
    bg: "#F1F5F9",
    argb: "FFF1F5F9",
    text: "#475569",
    label: "Belum Absen",
    shortCode: "•",
    weightLabel: "-",
  },
  nameStabilo: { bg: "#FFFF00", argb: "FFFFFF00", text: "#0A1F4D" },
  pctPass: { bg: "#B6D7A8", argb: "FFB6D7A8", text: "#0A1F4D" },
  pctLow: { bg: "#F9CB9C", argb: "FFF9CB9C", text: "#0A1F4D" },
  headerPrimary: { bg: "#6D9EEB", argb: "FF6D9EEB", text: "#0A1F4D" },
  headerSecondary: { bg: "#A4C2F4", argb: "FFA4C2F4", text: "#0A1F4D" },
} as const;

export function evaluateAttendanceWarning(alpaCount: number): AttendanceWarningLevel {
  if (alpaCount >= 6) return "SP 3";
  if (alpaCount >= 4) return "SP 2";
  if (alpaCount >= 2) return "SP 1";
  return "Aman";
}

export function calculateWeightedAttendanceMetrics(counts: {
  hadirCount: number;
  sakitCount: number;
  izinCount: number;
  alpaCount: number;
}): {
  total: number;
  nilai: number;
  persentase: number;
  warning: AttendanceWarningLevel;
  isLowAttendance: boolean;
} {
  const total =
    counts.hadirCount + counts.sakitCount + counts.izinCount + counts.alpaCount;
  const nilaiRaw =
    counts.hadirCount * ATTENDANCE_STATUS_WEIGHTS.hadir +
    counts.sakitCount * ATTENDANCE_STATUS_WEIGHTS.sakit +
    counts.izinCount * ATTENDANCE_STATUS_WEIGHTS.izin +
    counts.alpaCount * ATTENDANCE_STATUS_WEIGHTS.alpa;
  const nilai = Math.round(nilaiRaw * 100) / 100;
  const persentase = total > 0 ? Math.round((nilaiRaw / total) * 10000) / 100 : 0;
  const warning = evaluateAttendanceWarning(counts.alpaCount);
  const isLowAttendance = total > 0 && persentase < ATTENDANCE_LOW_PERCENT_THRESHOLD;
  return { total, nilai, persentase, warning, isLowAttendance };
}

export function getAttendanceShortCode(
  status: AttendanceStatus | "belum" | "tidak_ada" | "non_batch"
): string {
  return ATTENDANCE_SPREADSHEET_COLORS[status].shortCode;
}

export function formatPercentId(value: number): string {
  return `${value.toFixed(2).replace(".", ",")}%`;
}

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
  sakit: number;
  izin: number;
  alpa: number;
  belumAbsen: number;
  total: number;
  ratePercent: number;
}

export interface AttendanceSummary {
  totalParticipants: number;
  hadirCount: number;
  sakitCount: number;
  izinCount: number;
  alpaCount: number;
  belumAbsenCount: number;
  lateCount: number;
  recordedCount: number;
  weightedScore: number;
  weightedRatePercent: number;
  attendanceRatePercent: number;
  hadirList: AttendanceRecord[];
  sakitList: AttendanceRecord[];
  izinList: AttendanceRecord[];
  alpaList: AttendanceRecord[];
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
  const sakitList: AttendanceRecord[] = [];
  const izinList: AttendanceRecord[] = [];
  const alpaList: AttendanceRecord[] = [];
  const belumAbsenList: AttendanceParticipantItem[] = [];

  const divMap = new Map<
    string,
    { hadir: number; sakit: number; izin: number; alpa: number; belumAbsen: number }
  >();
  const ensureDiv = (name: string) => {
    const key = name || "Umum";
    let entry = divMap.get(key);
    if (!entry) {
      entry = { hadir: 0, sakit: 0, izin: 0, alpa: 0, belumAbsen: 0 };
      divMap.set(key, entry);
    }
    return entry;
  };

  const pushRecord = (
    r: AttendanceRecord,
    divStat: { hadir: number; sakit: number; izin: number; alpa: number; belumAbsen: number }
  ) => {
    if (r.status === "hadir") {
      hadirList.push(r);
      divStat.hadir += 1;
    } else if (r.status === "sakit") {
      sakitList.push(r);
      divStat.sakit += 1;
    } else if (r.status === "izin") {
      izinList.push(r);
      divStat.izin += 1;
    } else {
      alpaList.push(r);
      divStat.alpa += 1;
    }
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
    } else {
      pushRecord(rec, divStat);
    }
  }

  // Sertakan juga record lama/yatim bila peserta sudah tidak di daftar aktif
  for (const r of records) {
    if (seenKeys.has(r.participantKey)) continue;
    pushRecord(r, ensureDiv(r.divisionName));
  }

  const sortRecs = (list: AttendanceRecord[]) =>
    [...list].sort((a, b) => a.participantName.localeCompare(b.participantName, "id"));

  const totalParticipants =
    hadirList.length +
    sakitList.length +
    izinList.length +
    alpaList.length +
    belumAbsenList.length;
  const round1 = (n: number) => Math.round(n * 10) / 10;
  const weightedMetrics = calculateWeightedAttendanceMetrics({
    hadirCount: hadirList.length,
    sakitCount: sakitList.length,
    izinCount: izinList.length,
    alpaCount: alpaList.length,
  });

  const byDivision: AttendanceDivisionStat[] = Array.from(divMap.entries())
    .map(([divisionName, counts]) => {
      const total =
        counts.hadir + counts.sakit + counts.izin + counts.alpa + counts.belumAbsen;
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
    sakitCount: sakitList.length,
    izinCount: izinList.length,
    alpaCount: alpaList.length,
    belumAbsenCount: belumAbsenList.length,
    lateCount: hadirList.filter((r) => r.isLate).length,
    recordedCount:
      hadirList.length + sakitList.length + izinList.length + alpaList.length,
    weightedScore: weightedMetrics.nilai,
    weightedRatePercent: weightedMetrics.persentase,
    attendanceRatePercent:
      totalParticipants > 0 ? round1((hadirList.length / totalParticipants) * 100) : 0,
    hadirList: sortRecs(hadirList),
    sakitList: sortRecs(sakitList),
    izinList: sortRecs(izinList),
    alpaList: sortRecs(alpaList),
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

export function getAttendanceStatusLabel(
  status: AttendanceStatus | "belum" | "tidak_ada" | "non_batch"
): string {
  switch (status) {
    case "hadir":
      return "Hadir";
    case "sakit":
      return "Sakit";
    case "izin":
      return "Izin/Magang";
    case "alpa":
      return "Tanpa Keterangan/Alpa";
    case "belum":
      return "Belum Absen";
    case "tidak_ada":
      return "Tidak ada";
    case "non_batch":
      return "Tidak di Batch 1 / Tidak lanjut Batch 2";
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
    `Ringkasan: Hadir (${summary.hadirCount}) | Sakit (${summary.sakitCount}) | Izin (${summary.izinCount}) | Alpa (${summary.alpaCount}) | Belum Absen (${summary.belumAbsenCount})`
  );
  lines.push("");

  const pushGroup = (heading: string, items: string[]) => {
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

  if (targetFilter === "all" || targetFilter === "sakit") {
    pushGroup(
      "Sakit",
      summary.sakitList.map(
        (r) =>
          `${r.participantName}${r.divisionName ? ` (${r.divisionName})` : ""}${r.notes ? ` — ${r.notes}` : ""}`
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

  if (targetFilter === "all" || targetFilter === "alpa") {
    pushGroup(
      "Tanpa Keterangan/Alpa",
      summary.alpaList.map(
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

export const ATTENDANCE_CODE_PREFIX = "GENBI26";

export function sanitizeAgendaCodeSuffix(agendaCode?: string | null): string {
  return (agendaCode ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 13);
}

export function buildAttendanceCodePreview(agendaCode?: string | null): string {
  const suffix = sanitizeAgendaCodeSuffix(agendaCode);
  return `${ATTENDANCE_CODE_PREFIX}${suffix || "__"}`;
}

export function suggestNextAgendaCodes(
  sessions: ReadonlyArray<Pick<AttendanceSession, "code" | "slug" | "agendaCode">>
): { nextUmum: string; nextDivisi: string } {
  const usedCodes = new Set<string>();
  let maxU = 0;
  let maxD = 0;

  const inspectTag = (raw?: string | null) => {
    const clean = (raw ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (!clean) return;
    const match = clean.match(/^(?:GENBI\d{2})?([UD])(\d{1,3})$/);
    if (!match) return;
    const num = Number.parseInt(match[2], 10);
    if (match[1] === "U" && num > maxU) maxU = num;
    if (match[1] === "D" && num > maxD) maxD = num;
  };

  for (const s of sessions) {
    const pub = (s.code || s.slug || "").trim().toUpperCase();
    if (pub) usedCodes.add(pub);
    inspectTag(s.agendaCode);
    inspectTag(s.code);
  }

  let uNum = maxU + 1;
  while (usedCodes.has(`${ATTENDANCE_CODE_PREFIX}U${uNum}`) && uNum < 999) {
    uNum += 1;
  }

  let dNum = maxD + 1;
  while (usedCodes.has(`${ATTENDANCE_CODE_PREFIX}D${dNum}`) && dNum < 999) {
    dNum += 1;
  }

  return {
    nextUmum: `U${uNum}`,
    nextDivisi: `D${dNum}`,
  };
}

export function getAttendancePublicCode(
  session: Pick<AttendanceSession, "code" | "slug">
): string {
  return session.code?.trim() || session.slug?.trim() || "";
}

