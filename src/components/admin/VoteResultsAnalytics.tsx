"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Download,
  FileSpreadsheet,
  Lock,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
  Unlock,
  UserCheck,
  Users,
} from "lucide-react";
import type { VoteResultsSummary } from "@/lib/vote-utils";
import { getVotePublicCode } from "@/lib/vote-utils";
import { formatDateTimeId } from "@/lib/utils";
import type { VoteItem, VoteResponseItem } from "@/lib/types";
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
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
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

function recalculateSummary(
  vote: VoteItem,
  responses: VoteResponseItem[]
): VoteResultsSummary {
  const validResponses = responses.filter((r) => r.status === "valid");
  const removedResponses = responses.filter((r) => r.status === "removed");

  const optionCounts = new Map<string, number>();
  for (const opt of vote.options) optionCounts.set(opt.id, 0);

  let totalOptionSelections = 0;
  for (const resp of validResponses) {
    const seen = new Set<string>();
    for (const optId of resp.optionIds) {
      if (!seen.has(optId) && optionCounts.has(optId)) {
        seen.add(optId);
        optionCounts.set(optId, (optionCounts.get(optId) ?? 0) + 1);
        totalOptionSelections += 1;
      }
    }
  }

  let topCount = 0;
  for (const c of optionCounts.values()) {
    if (c > topCount) topCount = c;
  }

  const totalValidVotes = validResponses.length;
  const round1 = (v: number) => Math.round(v * 10) / 10;

  const stats = [...vote.options]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((option) => {
      const count = optionCounts.get(option.id) ?? 0;
      const isWinner = topCount > 0 && count === topCount;
      return {
        option,
        count,
        percentageOfVoters:
          totalValidVotes > 0 ? round1((count / totalValidVotes) * 100) : 0,
        percentageOfChoices:
          totalOptionSelections > 0
            ? round1((count / totalOptionSelections) * 100)
            : 0,
        isWinner,
      };
    });

  const winners = stats.filter((s) => s.isWinner);
  const lastVotedAt =
    validResponses.length > 0
      ? [...validResponses].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )[0]?.createdAt ?? null
      : null;

  return {
    totalValidVotes,
    totalRemovedVotes: removedResponses.length,
    flaggedValidCount: validResponses.filter((r) => r.flagged).length,
    nonMemberMatchCount: validResponses.filter((r) => !r.isMemberMatch).length,
    totalOptionSelections,
    lastVotedAt,
    topCount,
    winnerOptionIds: winners.map((w) => w.option.id),
    winnerLabels: winners.map((w) => w.option.label),
    isTie: winners.length > 1,
    options: stats,
  };
}

export function VoteResultsAnalytics({
  initialVote,
  initialResponses,
}: {
  initialVote: VoteItem;
  initialResponses: VoteResponseItem[];
}) {
  const router = useRouter();
  const [vote, setVote] = useState<VoteItem>(initialVote);
  const [responses, setResponses] = useState<VoteResponseItem[]>(initialResponses);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [optionFilter, setOptionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<
    "valid" | "flagged" | "non_member" | "removed" | "all"
  >("valid");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name" | "flagged">(
    "newest"
  );
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmMutation, setConfirmMutation] = useState<{
    action: "remove" | "restore" | "permanent_delete";
    targets: VoteResponseItem[];
  } | null>(null);
  const [statusConfirm, setStatusConfirm] = useState<"closed" | "published" | null>(
    null
  );
  const [mutating, setMutating] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const closeToast = useCallback(() => setToast(null), []);

  const results = useMemo(
    () => recalculateSummary(vote, responses),
    [vote, responses]
  );

  const optionMap = useMemo(
    () => new Map(vote.options.map((o) => [o.id, o])),
    [vote.options]
  );

  const filteredResponses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = responses.filter((r) => {
      if (statusFilter === "valid" && r.status !== "valid") return false;
      if (statusFilter === "removed" && r.status !== "removed") return false;
      if (statusFilter === "flagged" && !(r.status === "valid" && r.flagged))
        return false;
      if (
        statusFilter === "non_member" &&
        !(r.status === "valid" && !r.isMemberMatch)
      ) {
        return false;
      }
      if (optionFilter !== "all" && !r.optionIds.includes(optionFilter))
        return false;
      if (q) {
        const optNames = r.optionIds
          .map((id) => optionMap.get(id)?.label ?? "")
          .join(" ")
          .toLowerCase();
        if (
          !r.voterName.toLowerCase().includes(q) &&
          !optNames.includes(q) &&
          !(r.flagReason ?? "").toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === "name") {
        return a.voterName.localeCompare(b.voterName, "id");
      }
      if (sortBy === "flagged") {
        if (a.flagged !== b.flagged) return a.flagged ? -1 : 1;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [responses, statusFilter, optionFilter, searchQuery, sortBy, optionMap]);

  const totalSelections = results.totalOptionSelections;
  const donutSlices = useMemo(() => {
    const items: Array<{
      id: string;
      label: string;
      count: number;
      pct: number;
      color: string;
      startDeg: number;
      endDeg: number;
      idx: number;
    }> = [];
    let currentDeg = 0;
    results.options.forEach((opt, idx) => {
      if (opt.count <= 0 || totalSelections <= 0) return;
      const sweep = (opt.count / totalSelections) * 360;
      items.push({
        id: opt.option.id,
        label: opt.option.label,
        count: opt.count,
        pct: opt.percentageOfChoices,
        color: CHART_COLORS[idx % CHART_COLORS.length],
        startDeg: currentDeg,
        endDeg: currentDeg + sweep,
        idx,
      });
      currentDeg += sweep;
    });
    return items;
  }, [results, totalSelections]);

  const activeSlice =
    hoveredIdx !== null
      ? donutSlices.find((s) => s.idx === hoveredIdx) ?? null
      : null;

  const publicCode = getVotePublicCode(vote);

  async function copyLink() {
    if (!publicCode) return;
    const url = `${window.location.origin}/vote/${publicCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setToast({ type: "ok", text: `Link disalin: ${url}` });
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setToast({ type: "err", text: `Link: ${url}` });
    }
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSelectAllVisible() {
    if (
      filteredResponses.length > 0 &&
      filteredResponses.every((r) => selectedIds.has(r.id))
    ) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredResponses.map((r) => r.id)));
    }
  }

  async function runResponseMutation() {
    if (!confirmMutation) return;
    setMutating(true);
    try {
      const res = await fetch("/api/admin/votes/responses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          voteId: vote.id,
          responseIds: confirmMutation.targets.map((t) => t.id),
          action: confirmMutation.action,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({
          type: "err",
          text: json.error || "Gagal memproses suara terpilih.",
        });
        return;
      }
      setResponses(json.responses as VoteResponseItem[]);
      setSelectedIds(new Set());
      setConfirmMutation(null);
      setToast({
        type: "ok",
        text:
          confirmMutation.action === "remove"
            ? `${confirmMutation.targets.length} suara dihapus dari hitungan (dapat dipulihkan).`
            : confirmMutation.action === "restore"
              ? `${confirmMutation.targets.length} suara berhasil dipulihkan.`
              : `${confirmMutation.targets.length} suara dihapus secara permanen.`,
      });
      router.refresh();
    } finally {
      setMutating(false);
    }
  }

  async function runStatusUpdate() {
    if (!statusConfirm) return;
    setMutating(true);
    try {
      const res = await fetch("/api/admin/votes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: vote.id, status: statusConfirm }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error || "Gagal memperbarui status." });
        return;
      }
      setVote(json.data as VoteItem);
      setStatusConfirm(null);
      setToast({
        type: "ok",
        text:
          statusConfirm === "closed"
            ? "Sesi voting berhasil ditutup."
            : "Sesi voting berhasil dibuka kembali.",
      });
      router.refresh();
    } finally {
      setMutating(false);
    }
  }

  const selectedTargets = responses.filter((r) => selectedIds.has(r.id));

  return (
    <div className="space-y-6">
      <ActionToast notice={toast} onClose={closeToast} />

      {/* Header Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/votes"
          className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-bold text-[#0A1F4D] hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Semua Sesi Voting
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {publicCode && (
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-bold text-[#0B4FA3] hover:bg-blue-50"
            >
              {copiedLink ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              Salin Link
            </button>
          )}
          {vote.status === "published" ? (
            <button
              type="button"
              onClick={() => setStatusConfirm("closed")}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-4 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
            >
              <Lock className="h-3.5 w-3.5" />
              Tutup Voting
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStatusConfirm("published")}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
            >
              <Unlock className="h-3.5 w-3.5" />
              Buka Kembali
            </button>
          )}
          <a
            href={`/api/admin/votes/${vote.id}/export?format=xlsx`}
            className="inline-flex items-center gap-1.5 rounded-full btn-genbi-glow px-4 py-2 text-xs font-bold text-white"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export Excel (.xlsx)
          </a>
          <a
            href={`/api/admin/votes/${vote.id}/export?format=csv`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0A1F4D] px-4 py-2 text-xs font-bold text-white hover:bg-[#0B4FA3]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
        </div>
      </div>

      {/* Ringkasan Angka */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-3xl bg-white p-5 border border-slate-200/90 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Total Suara Sah</span>
            <Users className="h-4 w-4 text-[#0B4FA3]" />
          </div>
          <p className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
            {results.totalValidVotes}
            {vote.maxRespondents ? (
              <span className="text-sm font-bold text-slate-400">
                {" "}
                / {vote.maxRespondents}
              </span>
            ) : null}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {results.totalRemovedVotes} suara disembunyikan / dihapus
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-slate-200/90 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Peringkat Teratas</span>
            <Crown className="h-4 w-4 text-[#F5A800]" />
          </div>
          <p className="mt-2 font-heading text-base sm:text-lg font-extrabold text-[#0A1F4D] line-clamp-2">
            {results.winnerLabels.length > 0
              ? results.winnerLabels.join(" & ")
              : "Belum ada suara"}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-[#0B4FA3]">
            {results.isTie
              ? `Seri (${results.topCount} suara masing-masing)`
              : results.topCount > 0
                ? `${results.topCount} suara`
                : "Menunggu pemilih"}
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-slate-200/90 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Perlu Tinjauan</span>
            <ShieldAlert className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
            {results.flaggedValidCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {results.nonMemberMatchCount} tidak cocok daftar anggota
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-slate-200/90 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Suara Terakhir</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-xs sm:text-sm font-bold text-[#0A1F4D]">
            {results.lastVotedAt ? `${formatDateTimeId(results.lastVotedAt)} WIB` : "-"}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Status: {vote.status === "published" ? "Dibuka" : vote.status === "closed" ? "Ditutup" : "Draf"}
          </p>
        </div>
      </div>

      {/* Visualisasi Chart (Donut + Horizontal Bar) */}
      <div className="rounded-3xl bg-white p-6 border border-slate-200/90 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-lg font-extrabold text-[#0A1F4D]">
              Distribusi Perolehan Suara
            </h2>
            <p className="text-xs text-slate-500">
              Dihitung khusus dari suara berstatus <strong>Sah</strong> secara real-time.
            </p>
          </div>
          {results.isTie && results.topCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5" />
              Kedudukan Seri pada Peringkat #1
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* SVG Donut Chart */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div className="relative w-56 h-56">
              <svg viewBox="0 0 220 220" className="w-full h-full">
                {donutSlices.length === 0 ? (
                  <circle
                    cx="110"
                    cy="110"
                    r="74"
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="34"
                  />
                ) : donutSlices.length === 1 ? (
                  <circle
                    cx="110"
                    cy="110"
                    r="74"
                    fill="none"
                    stroke={donutSlices[0].color}
                    strokeWidth="34"
                    onMouseEnter={() => setHoveredIdx(donutSlices[0].idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="cursor-pointer"
                  />
                ) : (
                  donutSlices.map((s) => (
                    <path
                      key={s.id}
                      d={describeDonutSector(110, 110, 94, 56, s.startDeg, s.endDeg)}
                      fill={s.color}
                      stroke="#FFFFFF"
                      strokeWidth={2.5}
                      opacity={hoveredIdx === null || hoveredIdx === s.idx ? 1 : 0.45}
                      onMouseEnter={() => setHoveredIdx(s.idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className="cursor-pointer transition-opacity"
                    />
                  ))
                )}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                {activeSlice ? (
                  <>
                    <span className="text-xl font-heading font-extrabold text-[#0A1F4D]">
                      {activeSlice.pct}%
                    </span>
                    <span className="text-[11px] font-bold text-[#0B4FA3] line-clamp-2 leading-tight">
                      {activeSlice.label}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {activeSlice.count} suara
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-2xl font-heading font-extrabold text-[#0A1F4D]">
                      {results.totalValidVotes}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Suara Sah
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Horizontal Bar Chart */}
          <div className="lg:col-span-7 space-y-3">
            {results.options.map((item, idx) => {
              const color = CHART_COLORS[idx % CHART_COLORS.length];
              return (
                <div
                  key={item.option.id}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className={`rounded-2xl p-3 border transition-colors ${
                    item.isWinner
                      ? "bg-[#F1F5FB] border-[#0B4FA3]/30"
                      : "bg-slate-50/60 border-slate-100"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <span className="font-bold text-[#0A1F4D] truncate">
                        {item.option.label}
                      </span>
                      {item.isWinner && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5A800]/20 px-2 py-0.5 text-[10px] font-extrabold text-[#0A1F4D] shrink-0">
                          <Crown className="h-3 w-3 text-[#F5A800]" />
                          {results.isTie ? "Seri #1" : "Teratas"}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 font-extrabold text-[#0A1F4D] tabular-nums">
                      {item.count} suara{" "}
                      <span className="text-[#0B4FA3]">
                        ({item.percentageOfVoters}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-white overflow-hidden border border-slate-200/70">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${item.percentageOfVoters}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Daftar Seluruh Suara + Filter + Hapus Satuan/Massal */}
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-extrabold text-[#0A1F4D]">
                Daftar Suara Masuk ({filteredResponses.length})
              </h2>
              <p className="text-xs text-slate-500">
                Tinjau kecocokan daftar anggota, penanda otomatis, serta hapus/pulihkan suara mencurigakan.
              </p>
            </div>

            {selectedIds.size > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-[#0A1F4D]">
                  {selectedIds.size} dipilih:
                </span>
                {statusFilter !== "removed" && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmMutation({
                        action: "remove",
                        targets: selectedTargets,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus dari Hitungan
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setConfirmMutation({
                      action: "restore",
                      targets: selectedTargets,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Pulihkan
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmMutation({
                      action: "permanent_delete",
                      targets: selectedTargets,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus Permanen
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau alasan..."
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs sm:text-sm outline-none focus:border-[#3B82F6]"
              />
            </div>

            <select
              value={optionFilter}
              onChange={(e) => setOptionFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#0A1F4D]"
            >
              <option value="all">Semua Opsi Pilihan</option>
              {vote.options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setSelectedIds(new Set());
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#0A1F4D]"
            >
              <option value="valid">Suara Sah ({results.totalValidVotes})</option>
              <option value="flagged">
                Mencurigakan ({results.flaggedValidCount})
              </option>
              <option value="non_member">
                Tidak Cocok Anggota ({results.nonMemberMatchCount})
              </option>
              <option value="removed">
                Dihapus / Disembunyikan ({results.totalRemovedVotes})
              </option>
              <option value="all">Semua Catatan ({responses.length})</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#0A1F4D]"
            >
              <option value="newest">Urut: Terbaru Masuk</option>
              <option value="oldest">Urut: Terlama Masuk</option>
              <option value="name">Urut: Nama A–Z</option>
              <option value="flagged">Urut: Mencurigakan Dulu</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F1F5FB] text-[11px] font-bold uppercase text-[#0A1F4D]">
              <tr>
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    aria-label="Pilih semua baris yang tampil"
                    checked={
                      filteredResponses.length > 0 &&
                      filteredResponses.every((r) => selectedIds.has(r.id))
                    }
                    onChange={toggleSelectAllVisible}
                    className="rounded accent-[#0B4FA3]"
                  />
                </th>
                <th className="px-4 py-3">Pemilih</th>
                <th className="px-4 py-3">Pilihan Suara</th>
                <th className="px-4 py-3">Status &amp; Verifikasi</th>
                <th className="px-4 py-3">Waktu (WIB)</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredResponses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                    Tidak ada suara pada filter ini.
                  </td>
                </tr>
              ) : (
                filteredResponses.map((r) => {
                  const chosenLabels = r.optionIds.map(
                    (id) => optionMap.get(id)?.label ?? id
                  );
                  return (
                    <tr
                      key={r.id}
                      className={
                        r.status === "removed"
                          ? "bg-rose-50/40 opacity-75"
                          : r.flagged
                            ? "bg-amber-50/35"
                            : "hover:bg-slate-50/70"
                      }
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(r.id)}
                          onChange={() => toggleSelect(r.id)}
                          aria-label={`Pilih ${r.voterName}`}
                          className="rounded accent-[#0B4FA3]"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#0A1F4D]">{r.voterName}</p>
                        {r.flagReason && (
                          <p className="mt-0.5 text-[11px] font-medium text-amber-800">
                            Catatan: {r.flagReason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {chosenLabels.map((lbl, idx) => (
                            <span
                              key={idx}
                              className="rounded-full bg-[#F1F5FB] px-2.5 py-0.5 text-xs font-semibold text-[#0B4FA3]"
                            >
                              {lbl}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {r.status === "removed" ? (
                            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                              Dihapus
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                              Sah
                            </span>
                          )}
                          {r.isMemberMatch ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B4FA3]">
                              <UserCheck className="h-3 w-3" />
                              Anggota
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                              Non-anggota
                            </span>
                          )}
                          {r.flagged && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                              <AlertTriangle className="h-3 w-3" />
                              Mencurigakan
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {formatDateTimeId(r.createdAt)} WIB
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {r.status === "valid" ? (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmMutation({ action: "remove", targets: [r] })
                            }
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus
                          </button>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmMutation({ action: "restore", targets: [r] })
                              }
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Pulihkan
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmMutation({
                                  action: "permanent_delete",
                                  targets: [r],
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dialog Konfirmasi Hapus/Pulihkan Suara (menampilkan nama & pilihan!) */}
      <ConfirmDialog
        open={confirmMutation !== null}
        danger={confirmMutation?.action !== "restore"}
        title={
          confirmMutation?.action === "restore"
            ? "Pulihkan Suara Terpilih?"
            : confirmMutation?.action === "permanent_delete"
              ? "Hapus Suara Secara Permanen?"
              : "Hapus Suara dari Perhitungan?"
        }
        message={
          confirmMutation
            ? confirmMutation.targets.length === 1
              ? `${
                  confirmMutation.action === "restore"
                    ? "Pulihkan"
                    : confirmMutation.action === "permanent_delete"
                      ? "Hapus permanen"
                      : "Singkirkan"
                } suara atas nama "${confirmMutation.targets[0].voterName}" yang memilih "${confirmMutation.targets[0].optionIds
                  .map((id) => optionMap.get(id)?.label ?? id)
                  .join(", ")}"? Grafik dan peringkat langsung dihitung ulang.`
              : `Akan memproses ${confirmMutation.targets.length} suara terpilih (${confirmMutation.targets
                  .slice(0, 3)
                  .map((t) => t.voterName)
                  .join(", ")}${confirmMutation.targets.length > 3 ? ", ..." : ""}). Grafik hasil akan otomatis diperbarui.`
            : ""
        }
        confirmLabel={
          confirmMutation?.action === "restore"
            ? "Ya, Pulihkan"
            : confirmMutation?.action === "permanent_delete"
              ? "Hapus Permanen"
              : "Ya, Singkirkan"
        }
        loading={mutating}
        onConfirm={runResponseMutation}
        onCancel={() => !mutating && setConfirmMutation(null)}
      />

      <ConfirmDialog
        open={statusConfirm !== null}
        danger={statusConfirm === "closed"}
        title={
          statusConfirm === "closed"
            ? "Tutup Sesi Voting Sekarang?"
            : "Buka Kembali Sesi Voting?"
        }
        message={
          statusConfirm === "closed"
            ? `Peserta tidak lagi bisa mengisi "${vote.title}" setelah sesi ini ditutup.`
            : `Sesi "${vote.title}" akan kembali menerima suara dari peserta.`
        }
        confirmLabel={
          statusConfirm === "closed" ? "Ya, Tutup" : "Ya, Buka Kembali"
        }
        loading={mutating}
        onConfirm={runStatusUpdate}
        onCancel={() => !mutating && setStatusConfirm(null)}
      />
    </div>
  );
}

