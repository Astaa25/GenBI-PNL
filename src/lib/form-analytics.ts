import { formatDateId, formatDateTimeId } from "@/lib/utils";
import type { FormField, FormItem, FormResponse } from "@/lib/types";

export interface ChoiceOptionStat {
  id: string;
  label: string;
  count: number;
  percentageOfRespondents: number;
  percentageOfSelections: number;
}

export interface NumberBinStat {
  label: string;
  count: number;
  percentage: number;
}

export interface NumberSummaryStats {
  count: number;
  sum: number;
  mean: number;
  median: number;
  min: number;
  max: number;
}

export interface TextAnswerEntry {
  responseId: string;
  submittedAt: string;
  submitterName: string;
  submitterEmail?: string;
  value: string;
}

export type QuestionAnalytics =
  | {
      kind: "choice";
      field: FormField;
      totalResponses: number;
      answeredCount: number;
      skippedCount: number;
      multiSelect: boolean;
      options: ChoiceOptionStat[];
    }
  | {
      kind: "number";
      field: FormField;
      totalResponses: number;
      answeredCount: number;
      skippedCount: number;
      stats: NumberSummaryStats | null;
      bins: NumberBinStat[];
    }
  | {
      kind: "text";
      field: FormField;
      totalResponses: number;
      answeredCount: number;
      skippedCount: number;
      entries: TextAnswerEntry[];
    };

export interface FormAnalyticsSummary {
  totalResponses: number;
  totalQuestions: number;
  lastSubmittedAt: string | null;
  questions: QuestionAnalytics[];
}

export function formatAnswerForDisplay(
  field: FormField,
  rawValue: string | string[] | undefined
): string {
  if (rawValue === undefined || rawValue === null) return "";
  if (Array.isArray(rawValue)) {
    if (rawValue.length === 0) return "";
    return rawValue
      .map((val) => field.options?.find((opt) => opt.id === val)?.label ?? val)
      .join(", ");
  }

  const trimmed = String(rawValue).trim();
  if (!trimmed) return "";

  if (field.type === "multiple_choice" || field.type === "dropdown") {
    return field.options?.find((opt) => opt.id === trimmed)?.label ?? trimmed;
  }

  if (field.type === "date") {
    return formatDateId(trimmed);
  }

  if (field.type === "time") {
    return `${trimmed} WIB`;
  }

  return trimmed;
}

export function formatSubmittedAtWib(iso: string): string {
  return `${formatDateTimeId(iso)} WIB`;
}

function round1(num: number): number {
  return Math.round(num * 10) / 10;
}

function buildNumericBins(values: number[]): NumberBinStat[] {
  if (values.length === 0) return [];
  const total = values.length;
  const distinct = Array.from(new Set(values)).sort((a, b) => a - b);

  if (distinct.length <= 8) {
    return distinct.map((val) => {
      const count = values.filter((v) => v === val).length;
      return {
        label: String(val),
        count,
        percentage: round1((count / total) * 100),
      };
    });
  }

  const min = distinct[0];
  const max = distinct[distinct.length - 1];
  const binCount = 6;
  const span = max - min;
  const step = span / binCount || 1;

  const bins: NumberBinStat[] = [];
  for (let i = 0; i < binCount; i++) {
    const start = min + i * step;
    const end = i === binCount - 1 ? max : min + (i + 1) * step;
    const count = values.filter((v) =>
      i === binCount - 1 ? v >= start && v <= end : v >= start && v < end
    ).length;
    const fmt = (n: number) =>
      Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
    bins.push({
      label: `${fmt(start)}–${fmt(end)}`,
      count,
      percentage: round1((count / total) * 100),
    });
  }
  return bins;
}

export function buildFormAnalytics(
  form: FormItem,
  allResponses: FormResponse[]
): FormAnalyticsSummary {
  const responses = [...allResponses]
    .filter((r) => r.formId === form.id)
    .sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );

  const totalResponses = responses.length;
  const questionFields = [...form.fields]
    .filter((f) => f.type !== "section_header")
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const questions: QuestionAnalytics[] = questionFields.map((field) => {
    if (
      field.type === "multiple_choice" ||
      field.type === "dropdown" ||
      field.type === "checkbox"
    ) {
      const multiSelect = field.type === "checkbox";
      const counts = new Map<string, number>();
      const extraLabels = new Map<string, string>();

      for (const opt of field.options ?? []) {
        counts.set(opt.id, 0);
      }

      let answeredCount = 0;
      let totalSelections = 0;

      for (const resp of responses) {
        const raw = resp.answers[field.id];
        if (multiSelect) {
          const arr = Array.isArray(raw) ? raw.filter(Boolean) : [];
          if (arr.length > 0) answeredCount += 1;
          for (const item of arr) {
            counts.set(item, (counts.get(item) ?? 0) + 1);
            if (!field.options?.some((o) => o.id === item)) {
              extraLabels.set(item, item);
            }
            totalSelections += 1;
          }
        } else {
          const val = typeof raw === "string" ? raw.trim() : "";
          if (val) {
            answeredCount += 1;
            totalSelections += 1;
            counts.set(val, (counts.get(val) ?? 0) + 1);
            if (!field.options?.some((o) => o.id === val)) {
              extraLabels.set(val, val);
            }
          }
        }
      }

      const orderedOptions = [
        ...(field.options ?? []).map((opt) => ({
          id: opt.id,
          label: opt.label,
        })),
        ...Array.from(extraLabels.entries()).map(([id, label]) => ({
          id,
          label: `${label} (opsi lama)`,
        })),
      ];

      const options: ChoiceOptionStat[] = orderedOptions.map((opt) => {
        const count = counts.get(opt.id) ?? 0;
        const baseRespondents = answeredCount > 0 ? answeredCount : 1;
        const baseSelections = totalSelections > 0 ? totalSelections : 1;
        return {
          id: opt.id,
          label: opt.label,
          count,
          percentageOfRespondents:
            answeredCount > 0 ? round1((count / baseRespondents) * 100) : 0,
          percentageOfSelections:
            totalSelections > 0 ? round1((count / baseSelections) * 100) : 0,
        };
      });

      return {
        kind: "choice",
        field,
        totalResponses,
        answeredCount,
        skippedCount: Math.max(0, totalResponses - answeredCount),
        multiSelect,
        options,
      };
    }

    if (field.type === "number") {
      const nums: number[] = [];
      for (const resp of responses) {
        const raw = resp.answers[field.id];
        if (typeof raw === "string" && raw.trim() !== "") {
          const n = Number(raw.replace(/,/g, "."));
          if (Number.isFinite(n)) nums.push(n);
        }
      }

      const sortedNums = [...nums].sort((a, b) => a - b);
      let stats: NumberSummaryStats | null = null;
      if (sortedNums.length > 0) {
        const sum = sortedNums.reduce((acc, v) => acc + v, 0);
        const mid = Math.floor(sortedNums.length / 2);
        const median =
          sortedNums.length % 2 === 0
            ? (sortedNums[mid - 1] + sortedNums[mid]) / 2
            : sortedNums[mid];
        stats = {
          count: sortedNums.length,
          sum: Math.round(sum * 100) / 100,
          mean: Math.round((sum / sortedNums.length) * 100) / 100,
          median: Math.round(median * 100) / 100,
          min: sortedNums[0],
          max: sortedNums[sortedNums.length - 1],
        };
      }

      return {
        kind: "number",
        field,
        totalResponses,
        answeredCount: nums.length,
        skippedCount: Math.max(0, totalResponses - nums.length),
        stats,
        bins: buildNumericBins(nums),
      };
    }

    const entries: TextAnswerEntry[] = [];
    for (const resp of responses) {
      const formatted = formatAnswerForDisplay(field, resp.answers[field.id]);
      if (formatted) {
        entries.push({
          responseId: resp.id,
          submittedAt: resp.submittedAt,
          submitterName: resp.submitterName?.trim() || "Anonim",
          submitterEmail: resp.submitterEmail,
          value: formatted,
        });
      }
    }

    return {
      kind: "text",
      field,
      totalResponses,
      answeredCount: entries.length,
      skippedCount: Math.max(0, totalResponses - entries.length),
      entries,
    };
  });

  return {
    totalResponses,
    totalQuestions: questionFields.length,
    lastSubmittedAt: responses[0]?.submittedAt ?? null,
    questions,
  };
}

