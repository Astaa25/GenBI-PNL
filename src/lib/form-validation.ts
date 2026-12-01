import { normalizeTimeInput } from "@/lib/time";
import type { FormField, FormFieldType, FormItem, FormStatus } from "@/lib/types";

export const OPTION_BASED_FIELD_TYPES: FormFieldType[] = [
  "multiple_choice",
  "checkbox",
  "dropdown",
];

export const FIELD_TYPE_META: Array<{
  type: FormFieldType;
  label: string;
  description: string;
}> = [
  { type: "short_text", label: "Jawaban Singkat", description: "Teks satu baris (nama, NIM, dll.)" },
  { type: "paragraph", label: "Paragraf", description: "Teks panjang / esai / alasan" },
  { type: "multiple_choice", label: "Pilihan Ganda", description: "Pilih satu jawaban (radio)" },
  { type: "checkbox", label: "Checkbox", description: "Bisa memilih lebih dari satu" },
  { type: "dropdown", label: "Dropdown", description: "Pilih satu dari daftar dropdown" },
  { type: "date", label: "Tanggal", description: "Pemilih tanggal kalender" },
  { type: "time", label: "Waktu (24 Jam WIB)", description: "Jam format 24 jam (07:30)" },
  { type: "number", label: "Angka", description: "Nilai numerik (IPK, usia, jumlah)" },
  { type: "section_header", label: "Judul Bagian", description: "Pemisah / pengelompokan seksi" },
];

export function getFieldTypeLabel(type: FormFieldType): string {
  const found = FIELD_TYPE_META.find((item) => item.type === type);
  if (found) return found.label;
  if (type === "file") return "Upload File";
  return type;
}

export function isOptionFieldType(type: FormFieldType): boolean {
  return OPTION_BASED_FIELD_TYPES.includes(type);
}

export function deriveFormStatus(
  form: Pick<Partial<FormItem>, "status" | "isActive" | "acceptingResponses">
): FormStatus {
  if (form.status === "draft" || form.status === "published" || form.status === "closed") {
    return form.status;
  }
  if (!form.isActive) return "draft";
  if (form.acceptingResponses === false) return "closed";
  return "published";
}

export function isValidEmailAddress(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidIsoDateOnly(dateStr: string): boolean {
  const trimmed = dateStr.trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() + 1 === month &&
    dt.getUTCDate() === day
  );
}

export interface SubmissionValidationResult {
  ok: true;
  sanitizedAnswers: Record<string, string | string[]>;
}

export interface SubmissionValidationError {
  ok: false;
  error: string;
  fieldId?: string;
}

export function validateFormSubmission(
  fields: FormField[],
  rawAnswers: Record<string, unknown>
): SubmissionValidationResult | SubmissionValidationError {
  const sorted = [...fields].sort((a, b) => a.sortOrder - b.sortOrder);
  const sanitizedAnswers: Record<string, string | string[]> = {};

  for (const field of sorted) {
    if (field.type === "section_header") continue;

    const raw = rawAnswers[field.id];
    const label = field.label || "Pertanyaan";

    if (field.type === "checkbox") {
      const arr = Array.isArray(raw)
        ? raw.map((item) => String(item ?? "").trim()).filter(Boolean)
        : [];
      const uniqueArr = Array.from(new Set(arr));

      if (field.required && uniqueArr.length === 0) {
        return {
          ok: false,
          fieldId: field.id,
          error: `Pertanyaan "${label}" wajib dipilih minimal satu jawaban.`,
        };
      }

      if (field.options && field.options.length > 0 && uniqueArr.length > 0) {
        const validIds = new Set(field.options.map((o) => o.id));
        const invalid = uniqueArr.find((id) => !validIds.has(id));
        if (invalid) {
          return {
            ok: false,
            fieldId: field.id,
            error: `Pilihan pada pertanyaan "${label}" tidak valid.`,
          };
        }
      }

      sanitizedAnswers[field.id] = uniqueArr;
      continue;
    }

    const strVal =
      typeof raw === "string"
        ? raw.trim()
        : typeof raw === "number"
          ? String(raw)
          : "";

    if (field.required && strVal === "") {
      return {
        ok: false,
        fieldId: field.id,
        error: `Pertanyaan "${label}" wajib diisi.`,
      };
    }

    if (strVal !== "") {
      if (field.type === "short_text" && strVal.length > 1000) {
        return {
          ok: false,
          fieldId: field.id,
          error: `Jawaban pada "${label}" maksimal 1.000 karakter.`,
        };
      }

      if (field.type === "paragraph" && strVal.length > 10000) {
        return {
          ok: false,
          fieldId: field.id,
          error: `Jawaban pada "${label}" maksimal 10.000 karakter.`,
        };
      }

      if (field.type === "number") {
        const normalizedNumberStr = strVal.replace(/,/g, ".");
        const parsed = Number(normalizedNumberStr);
        if (!Number.isFinite(parsed)) {
          return {
            ok: false,
            fieldId: field.id,
            error: `Jawaban pada "${label}" harus berupa angka yang valid.`,
          };
        }
        sanitizedAnswers[field.id] = normalizedNumberStr;
        continue;
      }

      if (field.type === "date" && !isValidIsoDateOnly(strVal)) {
        return {
          ok: false,
          fieldId: field.id,
          error: `Format tanggal pada "${label}" tidak valid.`,
        };
      }

      if (field.type === "time") {
        const normalizedTime = normalizeTimeInput(strVal);
        if (!normalizedTime) {
          return {
            ok: false,
            fieldId: field.id,
            error: `Waktu pada "${label}" harus berformat 24 jam (contoh: 07:30).`,
          };
        }
        sanitizedAnswers[field.id] = normalizedTime;
        continue;
      }

      if (
        (field.type === "multiple_choice" || field.type === "dropdown") &&
        field.options &&
        field.options.length > 0
      ) {
        const validIds = new Set(field.options.map((o) => o.id));
        if (!validIds.has(strVal)) {
          return {
            ok: false,
            fieldId: field.id,
            error: `Pilihan pada pertanyaan "${label}" tidak valid.`,
          };
        }
      }
    }

    sanitizedAnswers[field.id] = strVal;
  }

  return { ok: true, sanitizedAnswers };
}

export function getFormPublicCode(form: Pick<FormItem, "code" | "slug">): string {
  return form.code?.trim() || form.slug?.trim() || "";
}
