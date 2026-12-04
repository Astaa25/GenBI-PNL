import ExcelJS from "exceljs";
import {
  formatAttendanceTimeWib,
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
      : rec.status === "izin"
        ? "Izin"
        : "Sakit";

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
  rekapSheet.mergeCells(1, 1, 1, 6);

  rekapSheet.addRow(["Kode Unik Sesi", session.code || session.slug || "-"]);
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
    "Hadir",
    `${summary.hadirCount} (${summary.attendanceRatePercent}%)${summary.lateCount > 0 ? ` — ${summary.lateCount} terlambat` : ""}`,
  ]);
  rekapSheet.addRow(["Izin", summary.izinCount]);
  rekapSheet.addRow(["Sakit", summary.sakitCount]);
  rekapSheet.addRow(["Belum Absen", summary.belumAbsenCount]);
  rekapSheet.addRow(["Waktu Ekspor (WIB)", `${formatDateTimeId(new Date().toISOString())} WIB`]);
  rekapSheet.addRow([]);

  const divHeader = rekapSheet.addRow([
    "Divisi",
    "Hadir",
    "Izin",
    "Sakit",
    "Belum Absen",
    "% Hadir",
  ]);
  styleHeaderRow(divHeader);

  for (const d of summary.byDivision) {
    rekapSheet.addRow([
      d.divisionName,
      d.hadir,
      d.izin,
      d.sakit,
      d.belumAbsen,
      `${d.ratePercent}%`,
    ]);
  }
  rekapSheet.getColumn(1).width = 30;
  rekapSheet.getColumn(2).width = 24;
  rekapSheet.getColumn(3).width = 14;
  rekapSheet.getColumn(4).width = 14;
  rekapSheet.getColumn(5).width = 16;
  rekapSheet.getColumn(6).width = 16;

  // Sheet 2: Hadir
  const hadirSheet = workbook.addWorksheet("Hadir", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  appendAttendanceRows(
    hadirSheet,
    summary.hadirList.map((r, i) => recordToRow(r, i))
  );

  // Sheet 3: Izin
  const izinSheet = workbook.addWorksheet("Izin", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  appendAttendanceRows(
    izinSheet,
    summary.izinList.map((r, i) => recordToRow(r, i))
  );

  // Sheet 4: Sakit
  const sakitSheet = workbook.addWorksheet("Sakit", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  appendAttendanceRows(
    sakitSheet,
    summary.sakitList.map((r, i) => recordToRow(r, i))
  );

  // Sheet 5: Belum Absen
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

  // Sheet 6: Semua Data (autofilter)
  const allSheet = workbook.addWorksheet("Semua Data", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  const combinedRows: Array<Array<string | number>> = [
    ...summary.hadirList.map((r, i) => recordToRow(r, i)),
    ...summary.izinList.map((r, i) => recordToRow(r, summary.hadirList.length + i)),
    ...summary.sakitList.map((r, i) =>
      recordToRow(r, summary.hadirList.length + summary.izinList.length + i)
    ),
    ...summary.belumAbsenList.map((p, i) => [
      summary.hadirList.length + summary.izinList.length + summary.sakitList.length + i + 1,
      p.fullName,
      p.divisionName || "-",
      p.roleTitle || "-",
      "Belum Absen",
      "-",
      "-",
    ]),
  ];
  appendAttendanceRows(allSheet, combinedRows, true);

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
  const combined: Array<Array<string | number>> = [
    ...summary.hadirList.map((r, i) => recordToRow(r, i)),
    ...summary.izinList.map((r, i) => recordToRow(r, summary.hadirList.length + i)),
    ...summary.sakitList.map((r, i) =>
      recordToRow(r, summary.hadirList.length + summary.izinList.length + i)
    ),
    ...summary.belumAbsenList.map((p, i) => [
      summary.hadirList.length + summary.izinList.length + summary.sakitList.length + i + 1,
      p.fullName,
      p.divisionName || "-",
      p.roleTitle || "-",
      "Belum Absen",
      "-",
      "-",
    ]),
  ];

  for (const row of combined) {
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

  const sheet = workbook.addWorksheet("Rekap Lintas Sesi", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const headers = [
    "No",
    "Nama",
    "Divisi",
    "Jabatan",
    "Total Sesi",
    "Hadir",
    "Terlambat",
    "Izin",
    "Sakit",
    "Belum Absen",
    "% Kehadiran",
  ];
  const headerRow = sheet.addRow(headers);
  styleHeaderRow(headerRow);

  membersRecap.forEach((m, idx) => {
    const row = sheet.addRow([
      idx + 1,
      m.fullName,
      m.divisionName,
      m.roleTitle,
      m.totalSessions,
      m.hadirCount,
      m.lateCount,
      m.izinCount,
      m.sakitCount,
      m.belumCount,
      `${m.attendanceRatePercent}%`,
    ]);
    row.eachCell((cell, col) => {
      cell.alignment = {
        vertical: "middle",
        horizontal: col >= 5 || col === 1 ? "center" : "left",
      };
      if (idx % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF8FAFC" },
        };
      }
    });
  });

  sheet.getColumn(1).width = 6;
  sheet.getColumn(2).width = 30;
  sheet.getColumn(3).width = 26;
  sheet.getColumn(4).width = 24;
  for (let c = 5; c <= 11; c++) sheet.getColumn(c).width = 14;
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, membersRecap.length + 1), column: headers.length },
  };

  const sessionsSheet = workbook.addWorksheet("Daftar Sesi", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  const sHeader = sessionsSheet.addRow(["Kode", "Nama Kegiatan", "Tanggal", "Lokasi", "Status"]);
  styleHeaderRow(sHeader);
  sessions.forEach((s) => {
    sessionsSheet.addRow([
      s.code || s.slug || "-",
      s.title,
      formatDateId(s.eventDate),
      s.location || "-",
      s.status,
    ]);
  });
  sessionsSheet.getColumn(1).width = 16;
  sessionsSheet.getColumn(2).width = 42;
  sessionsSheet.getColumn(3).width = 20;
  sessionsSheet.getColumn(4).width = 32;
  sessionsSheet.getColumn(5).width = 14;

  const rawBuffer = await workbook.xlsx.writeBuffer();
  return {
    buffer: Buffer.from(rawBuffer),
    filename: `Rekap Kehadiran Lintas Sesi - GenBI PNL.xlsx`,
  };
}

