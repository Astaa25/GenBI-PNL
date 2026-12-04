import ExcelJS from "exceljs";
import {
  ATTENDANCE_SPREADSHEET_COLORS,
  formatAttendanceTimeWib,
  formatPercentId,
  getAttendanceShortCode,
  type AttendanceSummary,
} from "@/lib/attendance-utils";
import type { CrossSessionMemberRecap } from "@/lib/cms/attendance-store";
import { formatDateId, formatDateTimeId } from "@/lib/utils";
import type { AttendanceRecord, AttendanceSession } from "@/lib/types";

function sanitizeFilenamePart(text: string): string {
  return (
    text
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\\/:*?"<>|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 70) || "Absensi-GenBI-PNL"
  );
}

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

const ATTENDANCE_HEADERS = [
  "No",
  "Nama",
  "Divisi",
  "Jabatan",
  "Status",
  "Jam Absen (WIB)",
  "Keterangan",
];

function styleHeaderRow(row: ExcelJS.Row) {
  row.height = 26;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10.5 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0A1F4D" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FF0A1F4D" } },
      bottom: { style: "thin", color: { argb: "FF0A1F4D" } },
    };
  });
}

function appendAttendanceRows(
  sheet: ExcelJS.Worksheet,
  rows: Array<Array<string | number>>,
  enableFilter = false
) {
  const header = sheet.addRow(ATTENDANCE_HEADERS);
  styleHeaderRow(header);

  rows.forEach((vals, idx) => {
    const row = sheet.addRow(vals);
    row.eachCell((cell, col) => {
      cell.alignment = {
        vertical: "top",
        horizontal: col === 1 ? "center" : "left",
        wrapText: true,
      };
      if (idx % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF8FAFC" },
        };
      }
      cell.border = {
        bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
    });
  });

  sheet.getColumn(1).width = 6;
  sheet.getColumn(2).width = 30;
  sheet.getColumn(3).width = 26;
  sheet.getColumn(4).width = 24;
  sheet.getColumn(5).width = 18;
  sheet.getColumn(6).width = 18;
  sheet.getColumn(7).width = 38;

  if (enableFilter) {
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: Math.max(1, rows.length + 1), column: ATTENDANCE_HEADERS.length },
    };
  }
}

function recordToRow(rec: AttendanceRecord, idx: number): Array<string | number> {
  const statusDisplay =
    rec.status === "hadir"
      ? rec.isLate
        ? "Hadir (Terlambat)"
        : "Hadir"
      : rec.status === "sakit"
        ? "Sakit"
        : rec.status === "izin"
          ? "Izin/Magang"
          : "Tanpa Keterangan/Alpa";

  const noteParts: string[] = [];
  if (rec.notes) noteParts.push(rec.notes);
  if (rec.editedByAdmin) noteParts.push("[Ditandai/Diubah Admin]");

  return [
    idx + 1,
    rec.participantName,
    rec.divisionName || "-",
    rec.roleTitle || "-",
    statusDisplay,
    formatAttendanceTimeWib(rec.createdAt),
    noteParts.join(" ") || "-",
  ];
}

function buildCombinedAttendanceRows(
  summary: AttendanceSummary
): Array<Array<string | number>> {
  const ordered = [
    ...summary.hadirList,
    ...summary.sakitList,
    ...summary.izinList,
    ...summary.alpaList,
  ];
  const baseRows = ordered.map((r, i) => recordToRow(r, i));
  const pendingRows = summary.belumAbsenList.map((p, i) => [
    ordered.length + i + 1,
    p.fullName,
    p.divisionName || "-",
    p.roleTitle || "-",
    "Belum Absen",
    "-",
    "-",
  ]);
  return [...baseRows, ...pendingRows];
}

export async function generateAttendanceExcelWorkbook(
  session: AttendanceSession,
  summary: AttendanceSummary
): Promise<{ buffer: Buffer; filename: string }> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "GenBI Komisariat Politeknik Negeri Lhokseumawe";
  workbook.created = new Date();

  // Sheet 1: Rekap
  const rekapSheet = workbook.addWorksheet("Rekap");
  const titleRow = rekapSheet.addRow([`REKAP ABSENSI: ${session.title}`]);
  titleRow.font = { bold: true, size: 13, color: { argb: "FF0A1F4D" } };
  rekapSheet.mergeCells(1, 1, 1, 7);

  rekapSheet.addRow(["Kode Sesi / Agenda", session.agendaCode || session.code || session.slug || "-"]);
  rekapSheet.addRow(["Tanggal Kegiatan", formatDateId(session.eventDate)]);
  rekapSheet.addRow(["Lokasi", session.location || "-"]);
  rekapSheet.addRow([
    "Jadwal Absen (WIB)",
    session.opensAt || session.closesAt
      ? `${session.opensAt ? formatDateTimeId(session.opensAt) : "Langsung"} s/d ${session.closesAt ? formatDateTimeId(session.closesAt) : "Tanpa batas"}`
      : "Fleksibel",
  ]);
  rekapSheet.addRow(["Total Peserta Terdaftar", summary.totalParticipants]);
  rekapSheet.addRow([
    "Hadir (100%)",
    `${summary.hadirCount} (${summary.attendanceRatePercent}%)${summary.lateCount > 0 ? ` — ${summary.lateCount} terlambat` : ""}`,
  ]);
  rekapSheet.addRow(["Sakit (50%)", summary.sakitCount]);
  rekapSheet.addRow(["Izin/Magang (30%)", summary.izinCount]);
  rekapSheet.addRow(["Tanpa Keterangan/Alpa (0%)", summary.alpaCount]);
  rekapSheet.addRow(["Belum Absen", summary.belumAbsenCount]);
  rekapSheet.addRow(["Waktu Ekspor (WIB)", `${formatDateTimeId(new Date().toISOString())} WIB`]);
  rekapSheet.addRow([]);

  const divHeader = rekapSheet.addRow([
    "Divisi",
    "Hadir (H)",
    "Sakit (S)",
    "Izin (I)",
    "Alpa (A)",
    "Belum Absen",
    "% Hadir",
  ]);
  styleHeaderRow(divHeader);

  for (const d of summary.byDivision) {
    rekapSheet.addRow([
      d.divisionName,
      d.hadir,
      d.sakit,
      d.izin,
      d.alpa,
      d.belumAbsen,
      `${d.ratePercent}%`,
    ]);
  }
  rekapSheet.getColumn(1).width = 30;
  rekapSheet.getColumn(2).width = 24;
  rekapSheet.getColumn(3).width = 14;
  rekapSheet.getColumn(4).width = 14;
  rekapSheet.getColumn(5).width = 14;
  rekapSheet.getColumn(6).width = 16;
  rekapSheet.getColumn(7).width = 16;

  // Sheet 2: Hadir
  const hadirSheet = workbook.addWorksheet("Hadir", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  appendAttendanceRows(
    hadirSheet,
    summary.hadirList.map((r, i) => recordToRow(r, i))
  );

  // Sheet 3: Sakit
  const sakitSheet = workbook.addWorksheet("Sakit", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  appendAttendanceRows(
    sakitSheet,
    summary.sakitList.map((r, i) => recordToRow(r, i))
  );

  // Sheet 4: Izin
  const izinSheet = workbook.addWorksheet("Izin", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  appendAttendanceRows(
    izinSheet,
    summary.izinList.map((r, i) => recordToRow(r, i))
  );

  // Sheet 5: Alpa
  const alpaSheet = workbook.addWorksheet("Alpa", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  appendAttendanceRows(
    alpaSheet,
    summary.alpaList.map((r, i) => recordToRow(r, i))
  );

  // Sheet 6: Belum Absen
  const belumSheet = workbook.addWorksheet("Belum Absen", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  appendAttendanceRows(
    belumSheet,
    summary.belumAbsenList.map((p, i) => [
      i + 1,
      p.fullName,
      p.divisionName || "-",
      p.roleTitle || "-",
      "Belum Absen",
      "-",
      "-",
    ])
  );

  // Sheet 7: Semua Data (autofilter)
  const allSheet = workbook.addWorksheet("Semua Data", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  appendAttendanceRows(allSheet, buildCombinedAttendanceRows(summary), true);

  const rawBuffer = await workbook.xlsx.writeBuffer();
  return {
    buffer: Buffer.from(rawBuffer),
    filename: `Absensi - ${sanitizeFilenamePart(session.title)}.xlsx`,
  };
}

export function generateAttendanceCsv(
  session: AttendanceSession,
  summary: AttendanceSummary
): { csv: string; filename: string } {
  const lines = [ATTENDANCE_HEADERS.map(escapeCsvCell).join(",")];
  for (const row of buildCombinedAttendanceRows(summary)) {
    lines.push(row.map(escapeCsvCell).join(","));
  }

  return {
    csv: "\uFEFF" + lines.join("\r\n"),
    filename: `Absensi - ${sanitizeFilenamePart(session.title)}.csv`,
  };
}

export async function generateCrossSessionRecapExcel(
  sessions: AttendanceSession[],
  membersRecap: CrossSessionMemberRecap[]
): Promise<{ buffer: Buffer; filename: string }> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "GenBI Komisariat Politeknik Negeri Lhokseumawe";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Rekap Absensi Kehadiran", {
    views: [{ state: "frozen", xSplit: 2, ySplit: 3 }],
  });

  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: "FF334155" } },
    bottom: { style: "thin", color: { argb: "FF334155" } },
    left: { style: "thin", color: { argb: "FF334155" } },
    right: { style: "thin", color: { argb: "FF334155" } },
  };

  const sessCount = sessions.length;
  const firstSessCol = 3;
  const lastSessCol = firstSessCol + Math.max(0, sessCount - 1);
  const hCol = firstSessCol + sessCount;
  const sCol = hCol + 1;
  const iCol = hCol + 2;
  const aCol = hCol + 3;
  const totalCol = hCol + 4;
  const nilaiCol = hCol + 5;
  const warnCol = hCol + 6;
  const pctCol = hCol + 7;

  // Row 1: Group Headers
  const r1: Array<string | number> = [
    "No",
    "Nama Lengkap",
    ...sessions.map((_, idx) => (idx === 0 ? "Rekap Absensi Kehadiran" : "")),
    "Keterangan",
    "",
    "",
    "",
    "Total",
    "Nilai",
    "Warning",
    "Persentase",
  ];
  // Row 2: Dates
  const r2: Array<string | number> = [
    "",
    "",
    ...sessions.map((s) => formatDateId(s.eventDate).replace(/\s20\d{2}$/, "")),
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
  ];
  // Row 3: Agenda Codes & H/S/I/A
  const r3: Array<string | number> = [
    "",
    "",
    ...sessions.map((s, idx) => s.agendaCode || s.code || `S${idx + 1}`),
    "H",
    "S",
    "I",
    "A",
    "",
    "",
    "",
    "",
  ];

  const row1 = sheet.addRow(r1);
  const row2 = sheet.addRow(r2);
  const row3 = sheet.addRow(r3);
  row1.height = 24;
  row2.height = 20;
  row3.height = 20;

  sheet.mergeCells(1, 1, 3, 1);
  sheet.mergeCells(1, 2, 3, 2);
  if (sessCount > 1) {
    sheet.mergeCells(1, firstSessCol, 1, lastSessCol);
  }
  sheet.mergeCells(1, hCol, 2, aCol);
  sheet.mergeCells(1, totalCol, 3, totalCol);
  sheet.mergeCells(1, nilaiCol, 3, nilaiCol);
  sheet.mergeCells(1, warnCol, 3, warnCol);
  sheet.mergeCells(1, pctCol, 3, pctCol);

  for (let rr = 1; rr <= 3; rr++) {
    const excelRow = sheet.getRow(rr);
    for (let cc = 1; cc <= pctCol; cc++) {
      const cell = excelRow.getCell(cc);
      cell.font = { bold: true, size: 10, color: { argb: "FF0A1F4D" } };
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      cell.border = thinBorder;
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: {
          argb:
            rr === 2 && cc >= firstSessCol && cc <= lastSessCol
              ? ATTENDANCE_SPREADSHEET_COLORS.headerSecondary.argb
              : ATTENDANCE_SPREADSHEET_COLORS.headerPrimary.argb,
        },
      };
    }
  }

  // Warna legend header pada H / S / I / A di baris 3
  sheet.getRow(3).getCell(hCol).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: ATTENDANCE_SPREADSHEET_COLORS.hadir.argb },
  };
  sheet.getRow(3).getCell(sCol).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: ATTENDANCE_SPREADSHEET_COLORS.sakit.argb },
  };
  sheet.getRow(3).getCell(iCol).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: ATTENDANCE_SPREADSHEET_COLORS.izin.argb },
  };
  sheet.getRow(3).getCell(aCol).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: ATTENDANCE_SPREADSHEET_COLORS.alpa.argb },
  };
  sheet.getRow(3).getCell(aCol).font = {
    bold: true,
    size: 10,
    color: { argb: "FFFFFFFF" },
  };

  membersRecap.forEach((m, idx) => {
    const sessionCodes = sessions.map((s) =>
      getAttendanceShortCode(m.sessionStatuses[s.id] ?? "tidak_ada")
    );
    const row = sheet.addRow([
      idx + 1,
      m.fullName,
      ...sessionCodes,
      m.hadirCount,
      m.sakitCount,
      m.izinCount,
      m.alpaCount,
      m.totalSessions,
      m.weightedScore,
      m.warningLevel,
      formatPercentId(m.attendanceRatePercent),
    ]);
    row.height = 20;

    for (let cc = 1; cc <= pctCol; cc++) {
      const cell = row.getCell(cc);
      cell.border = thinBorder;
      cell.alignment = {
        vertical: "middle",
        horizontal: cc === 2 ? "left" : "center",
      };
      cell.font = { size: 10, color: { argb: "FF0A1F4D" } };
    }

    // Persentase < 70% -> tandai Nama pakai Kuning Stabilo (#FFFF00)
    if (m.isLowAttendance) {
      const nameCell = row.getCell(2);
      nameCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: ATTENDANCE_SPREADSHEET_COLORS.nameStabilo.argb },
      };
      nameCell.font = { bold: true, size: 10, color: { argb: "FF0A1F4D" } };
    } else if (m.roleTitle.toLowerCase().includes("ketua") || m.roleTitle.toLowerCase().includes("sekretaris") || m.roleTitle.toLowerCase().includes("bendahara")) {
      row.getCell(2).font = { bold: true, size: 10, color: { argb: "FF0A1F4D" } };
    }

    // Warna setiap sel sesi (H / S / I / A / Tidak ada) mengikuti PDF/Excel
    sessions.forEach((s, sIdx) => {
      const st = m.sessionStatuses[s.id] ?? "tidak_ada";
      const token = ATTENDANCE_SPREADSHEET_COLORS[st];
      const cell = row.getCell(firstSessCol + sIdx);
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: token.argb },
      };
      cell.font = {
        bold: st === "alpa",
        size: 10,
        color: { argb: st === "alpa" ? "FFFFFFFF" : "FF0A1F4D" },
      };
    });

    // Kolom Keterangan H/S/I/A mengikuti warna PDF
    row.getCell(hCol).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: ATTENDANCE_SPREADSHEET_COLORS.hadir.argb },
    };
    row.getCell(sCol).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: ATTENDANCE_SPREADSHEET_COLORS.sakit.argb },
    };
    row.getCell(iCol).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: ATTENDANCE_SPREADSHEET_COLORS.izin.argb },
    };
    row.getCell(aCol).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: ATTENDANCE_SPREADSHEET_COLORS.alpa.argb },
    };
    row.getCell(aCol).font = { bold: true, size: 10, color: { argb: "FFFFFFFF" } };

    // Warning badge color
    if (m.warningLevel !== "Aman") {
      const wCell = row.getCell(warnCol);
      wCell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: {
          argb:
            m.warningLevel === "SP 3"
              ? "FFDC2626"
              : m.warningLevel === "SP 2"
                ? "FFE06666"
                : "FFFFD966",
        },
      };
      wCell.font = {
        bold: true,
        size: 10,
        color: { argb: m.warningLevel === "SP 1" ? "FF713F12" : "FFFFFFFF" },
      };
    }

    // Persentase >= 70% hijau pastel / < 70% oranye persik
    const pctCell = row.getCell(pctCol);
    pctCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb: m.isLowAttendance
          ? ATTENDANCE_SPREADSHEET_COLORS.pctLow.argb
          : ATTENDANCE_SPREADSHEET_COLORS.pctPass.argb,
      },
    };
    pctCell.font = { bold: true, size: 10, color: { argb: "FF0A1F4D" } };
  });

  sheet.getColumn(1).width = 5;
  sheet.getColumn(2).width = 36;
  for (let c = firstSessCol; c <= lastSessCol; c++) sheet.getColumn(c).width = 9;
  for (let c = hCol; c <= aCol; c++) sheet.getColumn(c).width = 6;
  sheet.getColumn(totalCol).width = 8;
  sheet.getColumn(nilaiCol).width = 8;
  sheet.getColumn(warnCol).width = 11;
  sheet.getColumn(pctCol).width = 13;

  // Sheet 2: Daftar Agenda, Warna & Aturan Penilaian
  const sessionsSheet = workbook.addWorksheet("Agenda & Ketentuan", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  const sHeader = sessionsSheet.addRow(["Kode", "Tanggal", "Agenda / Judul", "Status"]);
  styleHeaderRow(sHeader);
  sessions.forEach((s) => {
    sessionsSheet.addRow([
      s.agendaCode || s.code || s.slug || "-",
      formatDateId(s.eventDate),
      s.title,
      s.status === "closed" ? "Selesai" : s.status === "published" ? "Dibuka" : "Draf",
    ]);
  });
  sessionsSheet.addRow([]);
  sessionsSheet.addRow(["Aturan Penilaian", "Bobot"]);
  sessionsSheet.addRow(["Hadir (H)", "100% (1,0)"]);
  sessionsSheet.addRow(["Sakit (S)", "50% (0,5)"]);
  sessionsSheet.addRow(["Izin/Magang (I)", "30% (0,3)"]);
  sessionsSheet.addRow(["Tanpa Keterangan/Alpa (A)", "0% (0,0)"]);
  sessionsSheet.addRow(["Warning SP", "2 Alpa = SP 1 | 4 Alpa = SP 2 | 6 Alpa = SP 3"]);
  sessionsSheet.addRow(["Sorotan Nama", "Persentase < 70% ditandai Kuning Stabilo (#FFFF00)"]);
  sessionsSheet.addRow([
    "Hitam Gelap (#434343)",
    "Tidak aktif pada batch tersebut (Batch 1 saja / Masuk mulai Batch 2)",
  ]);

  sessionsSheet.getColumn(1).width = 24;
  sessionsSheet.getColumn(2).width = 22;
  sessionsSheet.getColumn(3).width = 68;
  sessionsSheet.getColumn(4).width = 14;

  const rawBuffer = await workbook.xlsx.writeBuffer();
  return {
    buffer: Buffer.from(rawBuffer),
    filename: `Rekap Absensi Kehadiran - GenBI PNL.xlsx`,
  };
}

