import ExcelJS from "exceljs";
import {
  buildFormAnalytics,
  formatAnswerForDisplay,
  formatSubmittedAtWib,
} from "@/lib/form-analytics";
import { getFieldTypeLabel } from "@/lib/form-validation";
import type { FormItem, FormResponse } from "@/lib/types";

function sanitizeFilenamePart(text: string): string {
  return (
    text
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\\/:*?"<>|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 70) || "Formulir-GenBI-PNL"
  );
}

function buildResponsesWorksheet(
  workbook: ExcelJS.Workbook,
  form: FormItem,
  responses: FormResponse[]
) {
  const sheet = workbook.addWorksheet("Data Respons", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const questions = [...form.fields]
    .filter((f) => f.type !== "section_header")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const headers = [
    "No",
    "Waktu Pengiriman (WIB)",
    "Nama Responden",
    "Email Responden",
    ...questions.map((q) => q.label),
  ];

  const headerRow = sheet.addRow(headers);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0A1F4D" },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: "left",
      wrapText: true,
    };
    cell.border = {
      top: { style: "thin", color: { argb: "FF0A1F4D" } },
      bottom: { style: "thin", color: { argb: "FF0A1F4D" } },
      left: { style: "thin", color: { argb: "FF1E3A78" } },
      right: { style: "thin", color: { argb: "FF1E3A78" } },
    };
  });

  const sortedResponses = [...responses].sort(
    (a, b) =>
      new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
  );

  sortedResponses.forEach((resp, idx) => {
    const rowValues: Array<string | number> = [
      idx + 1,
      formatSubmittedAtWib(resp.submittedAt),
      resp.submitterName?.trim() || "Anonim",
      resp.submitterEmail?.trim() || "-",
      ...questions.map((q) => {
        const raw = resp.answers[q.id];
        if (q.type === "number" && typeof raw === "string" && raw.trim() !== "") {
          const parsed = Number(raw.replace(/,/g, "."));
          if (Number.isFinite(parsed)) return parsed;
        }
        const formatted = formatAnswerForDisplay(q, raw);
        return formatted || "-";
      }),
    ];

    const row = sheet.addRow(rowValues);
    const isEven = idx % 2 === 1;
    row.eachCell((cell, colNumber) => {
      cell.alignment = {
        vertical: "top",
        horizontal: colNumber === 1 ? "center" : "left",
        wrapText: true,
      };
      if (isEven) {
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

  // Atur lebar kolom otomatis berdasarkan header dan isi data
  sheet.columns.forEach((col, colIdx) => {
    const headerLen = headers[colIdx]?.length ?? 12;
    let maxLen = headerLen;
    col.eachCell?.({ includeEmpty: false }, (cell) => {
      const val = String(cell.value ?? "");
      if (val.length > maxLen) maxLen = val.length;
    });
    if (colIdx === 0) col.width = 6;
    else if (colIdx === 1) col.width = 28;
    else col.width = Math.min(48, Math.max(16, maxLen + 4));
  });

  if (headers.length > 0) {
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: Math.max(1, sortedResponses.length + 1), column: headers.length },
    };
  }
}

function buildSummaryWorksheet(
  workbook: ExcelJS.Workbook,
  form: FormItem,
  responses: FormResponse[]
) {
  const analytics = buildFormAnalytics(form, responses);
  const sheet = workbook.addWorksheet("Ringkasan Analisis");

  const titleRow = sheet.addRow([
    `RINGKASAN ANALISIS FORMULIR: ${form.title}`,
  ]);
  titleRow.font = { bold: true, size: 13, color: { argb: "FF0A1F4D" } };
  sheet.mergeCells(1, 1, 1, 5);

  sheet.addRow(["Kode Unik Formulir", form.code || form.slug || "-"]);
  sheet.addRow(["Total Respons", analytics.totalResponses]);
  sheet.addRow(["Jumlah Pertanyaan", analytics.totalQuestions]);
  sheet.addRow([
    "Respons Terakhir",
    analytics.lastSubmittedAt ? formatSubmittedAtWib(analytics.lastSubmittedAt) : "-",
  ]);
  sheet.addRow(["Waktu Ekspor", formatSubmittedAtWib(new Date().toISOString())]);
  sheet.addRow([]);

  analytics.questions.forEach((qAnalytics, idx) => {
    const qHeader = sheet.addRow([
      `${idx + 1}. ${qAnalytics.field.label}`,
      getFieldTypeLabel(qAnalytics.field.type),
      `Dijawab: ${qAnalytics.answeredCount}`,
      `Dilewati: ${qAnalytics.skippedCount}`,
      `Total Respons: ${qAnalytics.totalResponses}`,
    ]);
    qHeader.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF0B4FA3" },
      };
      cell.alignment = { vertical: "middle", wrapText: true };
    });

    if (qAnalytics.kind === "choice") {
      const subHeader = sheet.addRow([
        "Pilihan Jawaban",
        "Jumlah",
        "% dari Responden",
        "% dari Total Pilihan",
        "",
      ]);
      subHeader.font = { bold: true, size: 10, color: { argb: "FF0A1F4D" } };
      subHeader.eachCell((c) => {
        c.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF1F5FB" },
        };
      });

      for (const opt of qAnalytics.options) {
        sheet.addRow([
          opt.label,
          opt.count,
          `${opt.percentageOfRespondents}%`,
          `${opt.percentageOfSelections}%`,
          "",
        ]);
      }
    } else if (qAnalytics.kind === "number") {
      if (qAnalytics.stats) {
        const s = qAnalytics.stats;
        const statSub = sheet.addRow([
          "Rata-rata",
          "Median",
          "Minimum",
          "Maksimum",
          "Total Akumulasi",
        ]);
        statSub.font = { bold: true, size: 10, color: { argb: "FF0A1F4D" } };
        statSub.eachCell((c) => {
          c.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFF1F5FB" },
          };
        });
        sheet.addRow([s.mean, s.median, s.min, s.max, s.sum]);
      }
      if (qAnalytics.bins.length > 0) {
        const distSub = sheet.addRow(["Rentang / Nilai", "Jumlah", "Persentase", "", ""]);
        distSub.font = { bold: true, size: 10 };
        for (const bin of qAnalytics.bins) {
          sheet.addRow([bin.label, bin.count, `${bin.percentage}%`, "", ""]);
        }
      }
    } else {
      const textSub = sheet.addRow(["No", "Waktu Kirim (WIB)", "Responden", "Jawaban", ""]);
      textSub.font = { bold: true, size: 10, color: { argb: "FF0A1F4D" } };
      textSub.eachCell((c) => {
        c.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF1F5FB" },
        };
      });
      if (qAnalytics.entries.length === 0) {
        sheet.addRow(["-", "-", "-", "Belum ada jawaban", ""]);
      } else {
        qAnalytics.entries.forEach((entry, eIdx) => {
          sheet.addRow([
            eIdx + 1,
            formatSubmittedAtWib(entry.submittedAt),
            entry.submitterName,
            entry.value,
            "",
          ]);
        });
      }
    }

    sheet.addRow([]);
  });

  sheet.getColumn(1).width = 36;
  sheet.getColumn(2).width = 24;
  sheet.getColumn(3).width = 22;
  sheet.getColumn(4).width = 40;
  sheet.getColumn(5).width = 22;
}

export async function generateFormExcelWorkbook(
  form: FormItem,
  responses: FormResponse[],
  mode: "all" | "summary" = "all"
): Promise<{ buffer: Buffer; filename: string }> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "GenBI Komisariat Politeknik Negeri Lhokseumawe";
  workbook.created = new Date();

  if (mode === "all") {
    buildResponsesWorksheet(workbook, form, responses);
    buildSummaryWorksheet(workbook, form, responses);
  } else {
    buildSummaryWorksheet(workbook, form, responses);
  }

  const rawBuffer = await workbook.xlsx.writeBuffer();
  const buffer = Buffer.from(rawBuffer);
  const safeTitle = sanitizeFilenamePart(form.title);
  const prefix = mode === "summary" ? "Ringkasan Analisis" : "Respons";
  const filename = `${prefix} - ${safeTitle}.xlsx`;

  return { buffer, filename };
}

