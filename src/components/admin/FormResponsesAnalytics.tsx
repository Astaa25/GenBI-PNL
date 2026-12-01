"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Hash,
  Inbox,
  ListChecks,
  PieChart,
  Search,
  Table2,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import {
  buildFormAnalytics,
  formatAnswerForDisplay,
  formatSubmittedAtWib,
  type ChoiceOptionStat,
} from "@/lib/form-analytics";
import {
  deriveFormStatus,
  getFieldTypeLabel,
  getFormPublicCode,
} from "@/lib/form-validation";
import type { FormItem, FormResponse } from "@/lib/types";
import { ActionToast, ConfirmDialog } from "@/components/admin/AdminDialog";

const CHART_COLORS = [
  "#0B4FA3",
  "#38BDF8",
  "#F5A800",
  "#10B981",
  "#8B5CF6",
  "#F43F5E",
  "#14B8A6",
  "#F97316",
  "#6366F1",
  "#64748B",
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeDonutSector(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startDeg: number,
  endDeg: number
) {
  const p1 = polarToCartesian(cx, cy, outerR, endDeg);
  const p2 = polarToCartesian(cx, cy, outerR, startDeg);
  const p3 = polarToCartesian(cx, cy, innerR, startDeg);
  const p4 = polarToCartesian(cx, cy, innerR, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;

  return [
    `M ${p1.x} ${p1.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 0 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 1 ${p4.x} ${p4.y}`,
    "Z",
  ].join(" ");
}

function ChoiceDonutChart({
  options,
  answeredCount,
}: {
  options: ChoiceOptionStat[];
  answeredCount: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const totalSelections = options.reduce((acc, o) => acc + o.count, 0);
  const slices = useMemo(() => {
    const items: Array<
      ChoiceOptionStat & {
        color: string;
        startDeg: number;
        endDeg: number;
        idx: number;
      }
    > = [];
    let currentDeg = 0;
    options.forEach((opt, idx) => {
      if (opt.count <= 0 || totalSelections <= 0) return;
      const sweep = (opt.count / totalSelections) * 360;
      items.push({
        ...opt,
        idx,
        color: CHART_COLORS[idx % CHART_COLORS.length],
        startDeg: currentDeg,
        endDeg: currentDeg + sweep,
      });
      currentDeg += sweep;
    });
    return items;
  }, [options, totalSelections]);

  const activeSlice =
    hoveredIdx !== null ? slices.find((s) => s.idx === hoveredIdx) ?? null : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
      {/* SVG Donut */}
      <div className="md:col-span-5 flex flex-col items-center justify-center">
        <div className="relative w-52 h-52">
          <svg viewBox="0 0 220 220" className="w-full h-full">
            {slices.length === 0 ? (
              <circle
                cx="110"
                cy="110"
                r="74"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="34"
              />
            ) : slices.length === 1 ? (
              <circle
                cx="110"
                cy="110"
                r="74"
                fill="none"
                stroke={slices[0].color}
                strokeWidth="34"
                onMouseEnter={() => setHoveredIdx(slices[0].idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer transition-opacity"
              />
            ) : (
              slices.map((s) => (
                <path
                  key={s.id}
                  d={describeDonutSector(110, 110, 92, 56, s.startDeg, s.endDeg)}
                  fill={s.color}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  opacity={hoveredIdx === null || hoveredIdx === s.idx ? 1 : 0.45}
                  onMouseEnter={() => setHoveredIdx(s.idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer transition-opacity duration-150"
                />
              ))
            )}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
            {activeSlice ? (
              <>
                <span className="text-xl font-heading font-extrabold text-[#0A1F4D]">
                  {activeSlice.percentageOfSelections}%
                </span>
                <span className="text-[11px] font-bold text-[#0B4FA3] line-clamp-2 leading-tight">
                  {activeSlice.label}
                </span>
                <span className="text-[10px] text-slate-500">
                  {activeSlice.count} jawaban
                </span>
              </>
            ) : (
              <>
                <span className="text-2xl font-heading font-extrabold text-[#0A1F4D]">
                  {answeredCount}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  Jawaban Masuk
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Legend + Proportional Bars */}
      <div className="md:col-span-7 space-y-2.5">
        {options.map((opt, idx) => {
          const color = CHART_COLORS[idx % CHART_COLORS.length];
          return (
            <div
              key={opt.id}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="space-y-1 rounded-xl px-2.5 py-1.5 hover:bg-[#F1F5FB]/80 transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-[#0A1F4D] min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <span className="truncate">{opt.label}</span>
                </span>
                <span className="shrink-0 font-bold text-slate-600 tabular-nums">
                  {opt.count}{" "}
                  <span className="text-[#0B4FA3]">
                    ({opt.percentageOfSelections}%)
                  </span>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${opt.percentageOfSelections}%`,
                    backgroundColor: color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

type ViewTab = "analytics" | "table" | "individual";

export function FormResponsesAnalytics({
  form,
  initialResponses,
}: {
  form: FormItem;
  initialResponses: FormResponse[];
}) {
  const router = useRouter();
  const [responses, setResponses] = useState<FormResponse[]>(initialResponses);
  const [activeTab, setActiveTab] = useState<ViewTab>("analytics");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [tableSearch, setTableSearch] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadingMode, setDownloadingMode] = useState<"all" | "summary" | null>(
    null
  );
  const [deleteTarget, setDeleteTarget] = useState<FormResponse | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const closeToast = useCallback(() => setToast(null), []);

  const analytics = useMemo(
    () => buildFormAnalytics(form, responses),
    [form, responses]
  );

  const orderedQuestions = useMemo(
    () =>
      [...form.fields]
        .filter((f) => f.type !== "section_header")
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [form.fields]
  );

  const sortedResponses = useMemo(
    () =>
      [...responses].sort(
        (a, b) =>
          new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      ),
    [responses]
  );

  const filteredResponses = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    if (!q) return sortedResponses;
    return sortedResponses.filter((r) => {
      if ((r.submitterName ?? "").toLowerCase().includes(q)) return true;
      if ((r.submitterEmail ?? "").toLowerCase().includes(q)) return true;
      return orderedQuestions.some((field) =>
        formatAnswerForDisplay(field, r.answers[field.id])
          .toLowerCase()
          .includes(q)
      );
    });
  }, [sortedResponses, orderedQuestions, tableSearch]);

  const safeIndividualIdx = Math.min(
    selectedIndex,
    Math.max(0, sortedResponses.length - 1)
  );
  const activeResponse = sortedResponses[safeIndividualIdx] ?? null;

  const publicCode = getFormPublicCode(form);
  const formStatus = deriveFormStatus(form);

  async function copyPublicLink() {
    if (!publicCode) return;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://genbipnl.my.id";
    const fullUrl = `${origin}/form/${publicCode}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      setToast({ type: "ok", text: `Link formulir tersalin: ${fullUrl}` });
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setToast({ type: "err", text: `Link: ${fullUrl}` });
    }
  }

  async function downloadExcel(mode: "all" | "summary") {
    setDownloadingMode(mode);
    try {
      const res = await fetch(
        `/api/admin/forms/${encodeURIComponent(form.id)}/export?mode=${mode}`
      );
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setToast({
          type: "err",
          text: j.error ?? "Gagal mengekspor data Excel (.xlsx).",
        });
        return;
      }

      const blob = await res.blob();
      const cd = res.headers.get("content-disposition") ?? "";
      const utfMatch = cd.match(/filename\*=UTF-8''([^;]+)/i);
      const asciiMatch = cd.match(/filename="([^"]+)"/i);
      const filename = utfMatch
        ? decodeURIComponent(utfMatch[1])
        : asciiMatch?.[1] || `formulir-${form.slug || form.id}.xlsx`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setToast({
        type: "ok",
        text:
          mode === "summary"
            ? "Ringkasan analisis berhasil diunduh (.xlsx)."
            : "Seluruh data respons berhasil diekspor ke Excel (.xlsx).",
      });
    } catch {
      setToast({
        type: "err",
        text: "Terjadi kesalahan saat mengunduh file Excel.",
      });
    } finally {
      setDownloadingMode(null);
    }
  }

  async function handleDeleteSingleResponse() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/forms/responses?formId=${encodeURIComponent(form.id)}&responseId=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setToast({ type: "err", text: j.error ?? "Gagal menghapus respons." });
        return;
      }
      setResponses((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setSelectedIndex((idx) => Math.max(0, idx - 1));
      setDeleteTarget(null);
      setToast({ type: "ok", text: "Respons berhasil dihapus." });
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {toast && <ActionToast notice={toast} onClose={closeToast} />}

      {/* Top Navigation & Export Actions */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 rounded-3xl bg-white p-5 sm:p-6 border border-slate-200/80 shadow-sm">
        <div className="space-y-2 min-w-0">
          <Link
            href="/admin/forms"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B4FA3] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Manajemen Formulir
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0A1F4D]">
              {form.title}
            </h2>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                formStatus === "published"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : formStatus === "closed"
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : "bg-slate-100 text-slate-600 border-slate-200"
              }`}
            >
              {formStatus === "published"
                ? "Dipublikasikan"
                : formStatus === "closed"
                  ? "Ditutup"
                  : "Draf"}
            </span>
            {form.code && (
              <span className="rounded-full bg-[#F1F5FB] px-3 py-0.5 font-mono text-[11px] font-bold text-[#0B4FA3]">
                {form.code}
              </span>
            )}
          </div>
          {form.description && (
            <p className="text-xs sm:text-sm text-slate-500 max-w-3xl">
              {form.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {form.code && (
            <>
              <button
                type="button"
                onClick={() => void copyPublicLink()}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0A1F4D] hover:bg-[#F1F5FB] transition-colors cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#0B4FA3]" />
                    Salin Link
                  </>
                )}
              </button>
              {formStatus !== "draft" && (
                <a
                  href={`/form/${publicCode}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0A1F4D] hover:bg-[#F1F5FB] transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[#0B4FA3]" />
                  Buka Form
                </a>
              )}
            </>
          )}

          <button
            type="button"
            disabled={downloadingMode !== null}
            onClick={() => void downloadExcel("summary")}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/30 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            {downloadingMode === "summary"
              ? "Menyiapkan..."
              : "Export Ringkasan (.xlsx)"}
          </button>

          <button
            type="button"
            disabled={downloadingMode !== null}
            onClick={() => void downloadExcel("all")}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {downloadingMode === "all"
              ? "Mengekspor..."
              : "Export Excel Respons (.xlsx)"}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0B4FA3]">
            <Users className="h-4 w-4" />
            Total Respons
          </div>
          <p className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
            {analytics.totalResponses}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {form.enableResponseLimit && form.maxResponses
              ? `Dari kuota ${form.maxResponses} responden`
              : "Tanpa batas kuota"}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0B4FA3]">
            <ListChecks className="h-4 w-4" />
            Jumlah Pertanyaan
          </div>
          <p className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
            {analytics.totalQuestions}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {form.fields.filter((f) => f.required).length} wajib diisi
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0B4FA3]">
            <UserCheck className="h-4 w-4" />
            Identitas Terkumpul
          </div>
          <p className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
            {responses.filter((r) => r.submitterName || r.submitterEmail).length}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Mode email:{" "}
            {form.emailCollectionMode === "input" ? "Wajib Email" : "Opsional"}
          </p>
        </div>

        <div className="rounded-2xl bg-white p-4 border border-slate-200/80 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0B4FA3]">
            <Clock className="h-4 w-4" />
            Respons Terakhir
          </div>
          <p className="mt-2 text-xs sm:text-sm font-bold text-[#0A1F4D] leading-snug">
            {analytics.lastSubmittedAt
              ? formatSubmittedAtWib(analytics.lastSubmittedAt)
              : "Belum ada respons"}
          </p>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        {(
          [
            { key: "analytics", label: "Ringkasan & Grafik", icon: PieChart },
            { key: "table", label: `Tabel Respons (${responses.length})`, icon: Table2 },
            {
              key: "individual",
              label: "Detail Individual",
              icon: BarChart3,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? "bg-[#0A1F4D] text-white shadow-sm"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-[#F1F5FB]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {responses.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white p-12 text-center space-y-3">
          <Inbox className="h-12 w-12 mx-auto text-slate-300" />
          <h3 className="font-heading text-lg font-bold text-[#0A1F4D]">
            Belum Ada Respons Masuk
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            Bagikan tautan kode unik formulir kepada peserta untuk mulai mengumpulkan
            respons. Grafik analisis dan tabel jawaban akan muncul otomatis di sini.
          </p>
          {form.code && (
            <button
              type="button"
              onClick={() => void copyPublicLink()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0B4FA3] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0A1F4D] transition-colors"
            >
              <Copy className="h-3.5 w-3.5" />
              Salin Link Formulir
            </button>
          )}
        </div>
      ) : activeTab === "analytics" ? (
        <div className="space-y-5">
          {analytics.questions.map((qa, qIdx) => (
            <div
              key={qa.field.id}
              className="rounded-3xl bg-white p-5 sm:p-7 border border-slate-200/80 shadow-sm space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] px-2.5 py-0.5 text-[11px] font-bold text-[#0B4FA3]">
                    Pertanyaan {qIdx + 1} &bull; {getFieldTypeLabel(qa.field.type)}
                  </span>
                  <h3 className="mt-1.5 font-heading text-base sm:text-lg font-bold text-[#0A1F4D]">
                    {qa.field.label}
                  </h3>
                </div>
                <span className="text-xs font-semibold text-slate-500 shrink-0">
                  {qa.answeredCount} dijawab{" "}
                  {qa.skippedCount > 0 && `• ${qa.skippedCount} dilewati`}
                </span>
              </div>

              {qa.kind === "choice" && !qa.multiSelect && (
                <ChoiceDonutChart
                  options={qa.options}
                  answeredCount={qa.answeredCount}
                />
              )}

              {qa.kind === "choice" && qa.multiSelect && (
                <div className="space-y-3">
                  <p className="text-[11px] text-slate-500">
                    Bar chart menampilkan jumlah responden yang memilih masing-masing
                    opsi (responden dapat memilih lebih dari satu jawaban).
                  </p>
                  <div className="space-y-3">
                    {qa.options.map((opt, idx) => {
                      const color = CHART_COLORS[idx % CHART_COLORS.length];
                      return (
                        <div key={opt.id} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                            <span className="font-semibold text-[#0A1F4D]">
                              {opt.label}
                            </span>
                            <span className="font-bold text-slate-700 tabular-nums shrink-0">
                              {opt.count} responden ({opt.percentageOfRespondents}%)
                            </span>
                          </div>
                          <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${opt.percentageOfRespondents}%`,
                                backgroundColor: color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {qa.kind === "number" && (
                <div className="space-y-5">
                  {qa.stats ? (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                        {[
                          { label: "Jumlah Data", value: qa.stats.count },
                          { label: "Rata-rata", value: qa.stats.mean },
                          { label: "Median", value: qa.stats.median },
                          { label: "Minimum", value: qa.stats.min },
                          { label: "Maksimum", value: qa.stats.max },
                          { label: "Total", value: qa.stats.sum },
                        ].map((stat) => (
                          <div
                            key={stat.label}
                            className="rounded-2xl bg-[#F1F5FB] p-3 text-center border border-[#0B4FA3]/10"
                          >
                            <p className="text-[11px] font-semibold text-slate-500">
                              {stat.label}
                            </p>
                            <p className="mt-0.5 font-heading text-base sm:text-lg font-extrabold text-[#0A1F4D] tabular-nums">
                              {stat.value}
                            </p>
                          </div>
                        ))}
                      </div>

                      {qa.bins.length > 0 && (
                        <div className="space-y-2.5 pt-2">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A1F4D]">
                            <Hash className="h-3.5 w-3.5 text-[#0B4FA3]" />
                            Distribusi Nilai
                          </div>
                          <div className="space-y-2">
                            {qa.bins.map((bin, bIdx) => (
                              <div key={bin.label} className="space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-semibold text-slate-700">
                                    {bin.label}
                                  </span>
                                  <span className="font-bold text-[#0B4FA3] tabular-nums">
                                    {bin.count} ({bin.percentage}%)
                                  </span>
                                </div>
                                <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${bin.percentage}%`,
                                      backgroundColor:
                                        CHART_COLORS[bIdx % CHART_COLORS.length],
                                    }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-slate-400">
                      Belum ada jawaban angka untuk dianalisis.
                    </p>
                  )}
                </div>
              )}

              {qa.kind === "text" && (
                <div className="max-h-72 overflow-y-auto rounded-2xl border border-slate-200 divide-y divide-slate-100">
                  {qa.entries.length === 0 ? (
                    <p className="p-4 text-xs text-slate-400 text-center">
                      Belum ada jawaban masuk untuk pertanyaan ini.
                    </p>
                  ) : (
                    qa.entries.map((entry) => (
                      <div
                        key={entry.responseId}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2 hover:bg-[#F1F5FB]/40"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs sm:text-sm text-[#0A1F4D] whitespace-pre-wrap break-words">
                            {entry.value}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {entry.submitterName}
                            {entry.submitterEmail ? ` • ${entry.submitterEmail}` : ""}
                          </p>
                        </div>
                        <span className="text-[10px] font-medium text-slate-400 shrink-0">
                          {formatSubmittedAtWib(entry.submittedAt)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : activeTab === "table" ? (
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs font-bold text-[#0A1F4D]">
              Menampilkan {filteredResponses.length} dari {responses.length} respons
            </span>
            <div className="relative w-full sm:w-72">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Cari nama, email, atau jawaban..."
                className="w-full rounded-full border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[#3B82F6] focus:bg-white"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F1F5FB] font-bold text-[#0A1F4D]">
                <tr>
                  <th className="px-3.5 py-3 w-12 text-center">#</th>
                  <th className="px-3.5 py-3 whitespace-nowrap">
                    Waktu Kirim (WIB)
                  </th>
                  <th className="px-3.5 py-3 whitespace-nowrap">Responden</th>
                  {orderedQuestions.map((f) => (
                    <th key={f.id} className="px-3.5 py-3 min-w-[160px]">
                      {f.label}
                    </th>
                  ))}
                  <th className="px-3.5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredResponses.map((r, idx) => (
                  <tr
                    key={r.id}
                    className="hover:bg-[#F1F5FB]/40 transition-colors"
                  >
                    <td className="px-3.5 py-3 text-center text-slate-400 font-semibold">
                      {idx + 1}
                    </td>
                    <td className="px-3.5 py-3 whitespace-nowrap text-slate-600">
                      {formatSubmittedAtWib(r.submittedAt)}
                    </td>
                    <td className="px-3.5 py-3">
                      <p className="font-bold text-[#0A1F4D]">
                        {r.submitterName || "Anonim"}
                      </p>
                      {r.submitterEmail && (
                        <p className="text-[11px] text-slate-400">
                          {r.submitterEmail}
                        </p>
                      )}
                    </td>
                    {orderedQuestions.map((f) => {
                      const val = formatAnswerForDisplay(f, r.answers[f.id]);
                      return (
                        <td
                          key={f.id}
                          className="px-3.5 py-3 text-slate-700 max-w-xs break-words"
                        >
                          {val || <span className="text-slate-300">-</span>}
                        </td>
                      );
                    })}
                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          const realIdx = sortedResponses.findIndex(
                            (sr) => sr.id === r.id
                          );
                          setSelectedIndex(realIdx >= 0 ? realIdx : 0);
                          setActiveTab("individual");
                        }}
                        className="text-[#0B4FA3] font-bold hover:underline mr-2.5"
                      >
                        Detail
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(r)}
                        title="Hapus respons"
                        className="text-slate-400 hover:text-rose-600 align-middle"
                      >
                        <Trash2 className="h-3.5 w-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Detail Individual */
        activeResponse && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeIndividualIdx <= 0}
                  onClick={() => setSelectedIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#0A1F4D] hover:bg-[#F1F5FB] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </button>
                <span className="text-xs font-bold text-[#0A1F4D] px-2">
                  Responden {safeIndividualIdx + 1} dari {sortedResponses.length}
                </span>
                <button
                  type="button"
                  disabled={safeIndividualIdx >= sortedResponses.length - 1}
                  onClick={() =>
                    setSelectedIndex((i) =>
                      Math.min(sortedResponses.length - 1, i + 1)
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#0A1F4D] hover:bg-[#F1F5FB] disabled:opacity-40"
                >
                  Berikutnya
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={safeIndividualIdx}
                  onChange={(e) => setSelectedIndex(Number(e.target.value))}
                  aria-label="Pilih responden"
                  className="rounded-xl border border-slate-200 bg-[#F1F5FB] px-3 py-1.5 text-xs font-semibold text-[#0A1F4D] outline-none"
                >
                  {sortedResponses.map((r, i) => (
                    <option key={r.id} value={i}>
                      #{i + 1} • {r.submitterName || "Anonim"} (
                      {formatSubmittedAtWib(r.submittedAt)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(activeResponse)}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl bg-[#F1F5FB] p-4 border border-[#0B4FA3]/10 text-xs">
                <div>
                  <span className="text-slate-400 font-semibold block">Nama</span>
                  <span className="font-bold text-[#0A1F4D] text-sm">
                    {activeResponse.submitterName || "Anonim"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block">Email</span>
                  <span className="font-semibold text-[#0A1F4D]">
                    {activeResponse.submitterEmail || "-"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block">
                    Waktu Pengiriman
                  </span>
                  <span className="font-semibold text-[#0A1F4D]">
                    {formatSubmittedAtWib(activeResponse.submittedAt)}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {orderedQuestions.map((q, idx) => {
                  const formatted = formatAnswerForDisplay(
                    q,
                    activeResponse.answers[q.id]
                  );
                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-slate-200/80 p-4 space-y-1.5"
                    >
                      <p className="text-xs font-bold text-[#0B4FA3]">
                        {idx + 1}. {q.label}{" "}
                        <span className="text-slate-400 font-normal">
                          ({getFieldTypeLabel(q.type)})
                        </span>
                      </p>
                      <p className="text-sm text-[#0A1F4D] whitespace-pre-wrap break-words">
                        {formatted || (
                          <span className="italic text-slate-400">
                            Tidak dijawab
                          </span>
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )
      )}

      {/* Delete Single Response Confirm */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus Respons"
        message={`Respons dari "${deleteTarget?.submitterName || "Anonim"}" akan dihapus permanen. Lanjutkan?`}
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
        onConfirm={() => void handleDeleteSingleResponse()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

