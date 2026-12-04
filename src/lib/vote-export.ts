import ExcelJS from "exceljs";
import { aggregateVoteResults } from "@/lib/vote-utils";
import { formatDateTimeId } from "@/lib/utils";
import type { VoteItem, VoteResponseItem } from "@/lib/types";

function sanitizeFilenamePart(text: string): string {
  return (
    text
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\\/:*?"<>|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 70) || "Voting-GenBI-PNL"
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

function formatWib(iso: string): string {
  return `${formatDateTimeId(iso)} WIB`;
}

export async function generateVoteExcelWorkbook(
  vote: VoteItem,
  responses: VoteResponseItem[]
): Promise<{ buffer: Buffer; filename: string }> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "GenBI Komisariat Politeknik Negeri Lhokseumawe";
  workbook.created = new Date();

  const optionLabelMap = new Map(vote.options.map((o) => [o.id, o.label]));
  const results = aggregateVoteResults(vote, responses);

  // Sheet 1: Data Respons
  const dataSheet = workbook.addWorksheet("Data Respons", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const headers = [
    "No",
    "Waktu Pengiriman (WIB)",
    "Nama Pemilih",
    "Cocok Daftar Anggota",
    "Pilihan Suara",
    "Status Suara",
    "Penanda Mencurigakan",
    "Catatan Deteksi",
  ];
  const headerRow = dataSheet.addRow(headers);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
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

  const sorted = [...responses].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  sorted.forEach((r, idx) => {
    const choiceText = r.optionIds
      .map((id) => optionLabelMap.get(id) ?? id)
      .join(", ");

    const row = dataSheet.addRow([
      idx + 1,
      formatWib(r.createdAt),
      r.voterName,
      r.isMemberMatch ? "Ya" : "Tidak",
      choiceText || "-",
      r.status === "valid" ? "Sah" : "Dihapus",
      r.flagged ? "Ya" : "Tidak",
      r.flagReason || "-",
    ]);

    row.eachCell((cell, colNumber) => {
      cell.alignment = {
        vertical: "top",
        horizontal: colNumber === 1 ? "center" : "left",
        wrapText: true,
      };
      if (r.status === "removed") {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFFFF1F2" },
        };
      } else if (r.flagged) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFFFFBEB" },
        };
      } else if (idx % 2 === 1) {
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

  dataSheet.columns.forEach((col, idx) => {
    if (idx === 0) col.width = 6;
    else if (idx === 1) col.width = 28;
    else if (idx === 2) col.width = 28;
    else if (idx === 3) col.width = 18;
    else if (idx === 4) col.width = 36;
    else if (idx === 5 || idx === 6) col.width = 16;
    else col.width = 34;
  });

  dataSheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(1, sorted.length + 1), column: headers.length },
  };

  // Sheet 2: Ringkasan Hasil
  const summarySheet = workbook.addWorksheet("Ringkasan Hasil");
  const titleRow = summarySheet.addRow([
    `RINGKASAN HASIL VOTING: ${vote.title}`,
  ]);
  titleRow.font = { bold: true, size: 13, color: { argb: "FF0A1F4D" } };
  summarySheet.mergeCells(1, 1, 1, 5);

  summarySheet.addRow(["Kode Unik", vote.code || vote.slug || "-"]);
  summarySheet.addRow(["Total Suara Sah", results.totalValidVotes]);
  summarySheet.addRow(["Suara Dihapus (Removed)", results.totalRemovedVotes]);
  summarySheet.addRow(["Suara Terindikasi Mencurigakan", results.flaggedValidCount]);
  summarySheet.addRow([
    "Pemenang Saat Ini",
    results.winnerLabels.length > 0
      ? `${results.winnerLabels.join(", ")}${results.isTie ? " (Seri)" : ""}`
      : "Belum ada suara",
  ]);
  summarySheet.addRow([
    "Suara Terakhir Masuk",
    results.lastVotedAt ? formatWib(results.lastVotedAt) : "-",
  ]);
  summarySheet.addRow(["Waktu Ekspor (WIB)", formatWib(new Date().toISOString())]);
  summarySheet.addRow([]);

  const tableHeader = summarySheet.addRow([
    "No",
    "Opsi / Kandidat",
    "Jumlah Suara",
    "% Pemilih",
    "Status Peringkat",
  ]);
  tableHeader.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B4FA3" } };
  });

  results.options.forEach((opt, idx) => {
    const row = summarySheet.addRow([
      idx + 1,
      opt.option.label,
      opt.count,
      `${opt.percentageOfVoters}%`,
      opt.isWinner
        ? results.isTie
          ? "Peringkat Teratas (Seri)"
          : "Pemenang Sementara / Teratas"
        : "-",
    ]);
    if (opt.isWinner) {
      row.eachCell((c) => {
        c.font = { bold: true, color: { argb: "FF0A1F4D" } };
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5FB" } };
      });
    }
  });

  summarySheet.getColumn(1).width = 24;
  summarySheet.getColumn(2).width = 40;
  summarySheet.getColumn(3).width = 16;
  summarySheet.getColumn(4).width = 16;
  summarySheet.getColumn(5).width = 30;

  const rawBuffer = await workbook.xlsx.writeBuffer();
  return {
    buffer: Buffer.from(rawBuffer),
    filename: `Hasil Voting - ${sanitizeFilenamePart(vote.title)}.xlsx`,
  };
}

export function generateVoteCsv(
  vote: VoteItem,
  responses: VoteResponseItem[]
): { csv: string; filename: string } {
  const optionLabelMap = new Map(vote.options.map((o) => [o.id, o.label]));
  const headers = [
    "No",
    "Waktu Pengiriman (WIB)",
    "Nama Pemilih",
    "Cocok Daftar Anggota",
    "Pilihan Suara",
    "Status Suara",
    "Penanda Mencurigakan",
    "Catatan Deteksi",
  ];

  const sorted = [...responses].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  const lines = [headers.map(escapeCsvCell).join(",")];
  sorted.forEach((r, idx) => {
    const choiceText = r.optionIds
      .map((id) => optionLabelMap.get(id) ?? id)
      .join("; ");
    lines.push(
      [
        idx + 1,
        formatWib(r.createdAt),
        r.voterName,
        r.isMemberMatch ? "Ya" : "Tidak",
        choiceText || "-",
        r.status === "valid" ? "Sah" : "Dihapus",
        r.flagged ? "Ya" : "Tidak",
        r.flagReason || "-",
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  });

  return {
    csv: "\uFEFF" + lines.join("\r\n"),
    filename: `Hasil Voting - ${sanitizeFilenamePart(vote.title)}.csv`,
  };
}

