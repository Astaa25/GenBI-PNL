"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ClipboardEdit,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  History,
  MessageCircle,
  QrCode,
  Radio,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import {
  ATTENDANCE_SPREADSHEET_COLORS,
  aggregateAttendanceStats,
  formatAttendanceTimeWib,
  formatPercentId,
  formatWhatsappAttendanceSummary,
  getAttendancePublicCode,
  getAttendanceStatusLabel,
} from "@/lib/attendance-utils";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { formatDateId, formatDateTimeId, sanitizeSafeUrl } from "@/lib/utils";
import type {
  AttendanceParticipantItem,
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
} from "@/lib/types";
import {
  ActionToast,
  AdminModal,
  ConfirmDialog,
} from "@/components/admin/AdminDialog";
import { QrCodeModal } from "@/components/admin/QrCodeModal";
import {
  type BatchRosterRow,
  SuperAdminBatchRosterModal,
  normalizeStartAction,
} from "@/components/admin/SuperAdminBatchRosterModal";

type StatusTab = "hadir" | "sakit" | "izin" | "alpa" | "belum";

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

export function AttendanceLiveDetail({
  initialSession,
  initialParticipants,
  initialRecords,
  activeMembers = [],
  isSuperAdmin = false,
  isSupabase = false,
}: {
  initialSession: AttendanceSession;
  initialParticipants: AttendanceParticipantItem[];
  initialRecords: AttendanceRecord[];
  activeMembers?: AttendanceParticipantItem[];
  isSuperAdmin?: boolean;
  isSupabase?: boolean;
}) {
  const router = useRouter();
  const [session, setSession] = useState<AttendanceSession>(initialSession);
  const [participants, setParticipants] =
    useState<AttendanceParticipantItem[]>(initialParticipants);
  const [records, setRecords] = useState<AttendanceRecord[]>(initialRecords);
  const [livePolling, setLivePolling] = useState(
    initialSession.status === "published"
  );
  const [refreshing, setRefreshing] = useState(false);

  const [activeTab, setActiveTab] = useState<StatusTab>("hadir");
  const [searchQuery, setSearchQuery] = useState("");
  const [divisionFilter, setDivisionFilter] = useState("all");
  const [qrOpen, setQrOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [manualModal, setManualModal] = useState<{
    participant: AttendanceParticipantItem;
    currentStatus?: AttendanceStatus;
    currentNotes?: string;
    currentLate?: boolean;
  } | null>(null);
  const [manualStatus, setManualStatus] = useState<AttendanceStatus>("hadir");
  const [manualNotes, setManualNotes] = useState("");
  const [manualLate, setManualLate] = useState(false);
  const [savingManual, setSavingManual] = useState(false);

  const [historyModal, setHistoryModal] = useState<AttendanceRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AttendanceRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [bulkAlpaConfirmOpen, setBulkAlpaConfirmOpen] = useState(false);
  const [markingBulkAlpa, setMarkingBulkAlpa] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const closeToast = useCallback(() => setToast(null), []);

  const summary = useMemo(
    () => aggregateAttendanceStats(participants, records),
    [participants, records]
  );

  const getBatchRowsForCurrentSession = useCallback((): BatchRosterRow[] => {
    const recByKey = new Map(records.map((r) => [r.participantKey, r]));
    const merged = new Map<string, BatchRosterRow>();

    participants.forEach((p, idx) => {
      const rec = recByKey.get(p.participantKey);
      merged.set(p.participantKey, {
        participantKey: p.participantKey,
        memberId: p.memberId,
        fullName: p.fullName,
        divisionName: p.divisionName,
        roleTitle: p.roleTitle,
        sortOrder: p.sortOrder ?? idx + 1,
        initialAction: rec ? rec.status : "belum",
        initialNotes: rec?.notes ?? "",
      });
    });

    activeMembers.forEach((m, idx) => {
      if (merged.has(m.participantKey)) return;
      const rec = recByKey.get(m.participantKey);
      merged.set(m.participantKey, {
        participantKey: m.participantKey,
        memberId: m.memberId,
        fullName: m.fullName,
        divisionName: m.divisionName,
        roleTitle: m.roleTitle,
        sortOrder: m.sortOrder ?? participants.length + idx + 1,
        initialAction: rec ? normalizeStartAction(rec.status) : "tidak_ada",
        initialNotes: rec?.notes ?? "",
      });
    });

    return Array.from(merged.values()).sort(
      (a, b) =>
        a.sortOrder - b.sortOrder || a.fullName.localeCompare(b.fullName, "id")
    );
  }, [participants, records, activeMembers]);

  const fetchLive = useCallback(async (silent = true) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await fetch(`/api/admin/attendance/${session.id}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json();
      if (json.session) setSession(json.session as AttendanceSession);
      if (json.participants) {
        setParticipants(json.participants as AttendanceParticipantItem[]);
      }
      if (json.records) setRecords(json.records as AttendanceRecord[]);
    } finally {
      if (!silent) setRefreshing(false);
    }
  }, [session.id]);

  // Polling ringan tiap 5 detik + Supabase Realtime jika tersedia
  useEffect(() => {
    if (!livePolling) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchLive(true);
      }
    }, 5000);

    let cleanupRealtime: (() => void) | undefined;
    if (isSupabase && isSupabaseConfigured()) {
      try {
        const supabase = createSupabaseBrowserClient();
        const channel = supabase
          .channel(`att-live-${session.id}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "attendance_records",
              filter: `session_id=eq.${session.id}`,
            },
            () => {
              void fetchLive(true);
            }
          )
          .subscribe();
        cleanupRealtime = () => {
          void supabase.removeChannel(channel);
        };
      } catch {
        // Fallback ke polling aman
      }
    }

    return () => {
      window.clearInterval(interval);
      if (cleanupRealtime) cleanupRealtime();
    };
  }, [livePolling, isSupabase, session.id, fetchLive]);

  const divisionNames = useMemo(
    () =>
      Array.from(
        new Set(participants.map((p) => p.divisionName).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, "id")),
    [participants]
  );

  const filteredRecordsForTab = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const source =
      activeTab === "hadir"
        ? summary.hadirList
        : activeTab === "sakit"
          ? summary.sakitList
          : activeTab === "izin"
            ? summary.izinList
            : summary.alpaList;
    return source.filter((r) => {
      if (divisionFilter !== "all" && r.divisionName !== divisionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.participantName.toLowerCase().includes(q) ||
        r.divisionName.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q)
      );
    });
  }, [activeTab, summary, divisionFilter, searchQuery]);

  const filteredBelumAbsen = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return summary.belumAbsenList.filter((p) => {
      if (divisionFilter !== "all" && p.divisionName !== divisionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.divisionName.toLowerCase().includes(q)
      );
    });
  }, [summary.belumAbsenList, divisionFilter, searchQuery]);

  const donutSegments = useMemo(() => {
    const items = [
      { label: "Hadir (100%)", count: summary.hadirCount, color: ATTENDANCE_SPREADSHEET_COLORS.hadir.bg },
      { label: "Sakit (50%)", count: summary.sakitCount, color: ATTENDANCE_SPREADSHEET_COLORS.sakit.bg },
      { label: "Izin (30%)", count: summary.izinCount, color: ATTENDANCE_SPREADSHEET_COLORS.izin.bg },
      { label: "Alpa (0%)", count: summary.alpaCount, color: ATTENDANCE_SPREADSHEET_COLORS.alpa.bg },
      { label: "Belum Absen", count: summary.belumAbsenCount, color: "#CBD5E1" },
    ];
    const total = Math.max(1, summary.totalParticipants);
    let deg = 0;
    const active = items.filter((i) => i.count > 0);
    return {
      items,
      slices: active.map((i) => {
        const sweep = (i.count / total) * 360;
        const out = {
          ...i,
          startDeg: deg,
          endDeg: deg + sweep,
        };
        deg += sweep;
        return out;
      }),
    };
  }, [summary]);

  const code = getAttendancePublicCode(session);
  const publicUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/absen/${code}`
      : `https://genbipnl.my.id/absen/${code}`;

  async function copyWhatsappList(
    mode: "all" | AttendanceStatus | "belum",
    label: string
  ) {
    const text = formatWhatsappAttendanceSummary(session, summary, mode);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(mode);
      setToast({
        type: "ok",
        text: `Daftar "${label}" siap ditempel ke WhatsApp!`,
      });
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setToast({ type: "err", text: "Gagal menyalin ke clipboard." });
    }
  }

  function openManualEdit(
    participant: AttendanceParticipantItem,
    existing?: AttendanceRecord
  ) {
    setManualModal({
      participant,
      currentStatus: existing?.status,
      currentNotes: existing?.notes,
      currentLate: existing?.isLate,
    });
    setManualStatus(existing?.status ?? "hadir");
    setManualNotes(existing?.notes ?? "");
    setManualLate(existing?.isLate ?? false);
  }

  async function quickMarkStatus(
    participant: AttendanceParticipantItem,
    targetStatus: "hadir" | "alpa"
  ) {
    setSavingManual(true);
    try {
      const res = await fetch("/api/admin/attendance/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          participantKey: participant.participantKey,
          status: targetStatus,
          notes: targetStatus === "alpa" ? "Tanpa keterangan" : "",
          isLate: false,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({
          type: "err",
          text: json.error || `Gagal menandai ${getAttendanceStatusLabel(targetStatus)}.`,
        });
        return;
      }
      setRecords(json.records as AttendanceRecord[]);
      setToast({
        type: "ok",
        text: `${participant.fullName} ditandai ${getAttendanceStatusLabel(targetStatus)} oleh Admin.`,
      });
      router.refresh();
    } finally {
      setSavingManual(false);
    }
  }

  async function confirmBulkMarkAlpa() {
    setMarkingBulkAlpa(true);
    try {
      const res = await fetch("/api/admin/attendance/records", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: session.id }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({
          type: "err",
          text: json.error || "Gagal menandai peserta Belum Absen sebagai Alpa.",
        });
        return;
      }
      setRecords(json.records as AttendanceRecord[]);
      setBulkAlpaConfirmOpen(false);
      setToast({
        type: "ok",
        text: `${json.markedCount ?? 0} peserta Belum Absen berhasil ditandai sebagai Alpa (0%).`,
      });
      router.refresh();
    } finally {
      setMarkingBulkAlpa(false);
    }
  }

  async function saveManualModal(e: React.FormEvent) {
    e.preventDefault();
    if (!manualModal) return;
    if (
      (manualStatus === "izin" || manualStatus === "sakit") &&
      !manualNotes.trim()
    ) {
      setToast({
        type: "err",
        text: "Keterangan wajib diisi untuk status Izin atau Sakit.",
      });
      return;
    }

    setSavingManual(true);
    try {
      const res = await fetch("/api/admin/attendance/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          participantKey: manualModal.participant.participantKey,
          status: manualStatus,
          notes: manualStatus === "hadir" ? "" : manualNotes.trim(),
          isLate: manualStatus === "hadir" ? manualLate : false,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error || "Gagal menyimpan perubahan." });
        return;
      }
      setRecords(json.records as AttendanceRecord[]);
      setManualModal(null);
      setToast({
        type: "ok",
        text: `Status ${manualModal.participant.fullName} diperbarui menjadi ${getAttendanceStatusLabel(manualStatus)}.`,
      });
      router.refresh();
    } finally {
      setSavingManual(false);
    }
  }

  async function confirmDeleteRecord() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/attendance/records?sessionId=${encodeURIComponent(
          session.id
        )}&recordId=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error || "Gagal menghapus catatan." });
        return;
      }
      setRecords(json.records as AttendanceRecord[]);
      setDeleteTarget(null);
      setToast({
        type: "ok",
        text: "Catatan absensi dihapus. Peserta kembali ke daftar Belum Absen.",
      });
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <ActionToast notice={toast} onClose={closeToast} />

      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/attendance"
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-bold text-[#0A1F4D] hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Daftar Sesi
          </Link>

          <button
            type="button"
            onClick={() => setLivePolling((p) => !p)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors ${
              livePolling
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-white border-slate-200 text-slate-600"
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${livePolling ? "animate-pulse" : ""}`} />
            {livePolling ? "Live Aktif" : "Live Jeda"}
          </button>

          <button
            type="button"
            onClick={() => void fetchLive(false)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3.5 py-2 text-xs font-bold text-[#0A1F4D] hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Segarkan
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setBatchModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0A1F4D] px-4 py-2 text-xs font-bold text-white hover:bg-[#0B4FA3]"
            >
              <ClipboardEdit className="h-3.5 w-3.5 text-[#38BDF8]" />
              Isi Manual Semua Anggota &amp; Keterangan
            </button>
          )}
          {code && (
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-4 py-2 text-xs font-bold text-[#0B4FA3] hover:bg-blue-50"
            >
              <QrCode className="h-3.5 w-3.5" />
              QR Proyektor
            </button>
          )}
          <a
            href={`/api/admin/attendance/${session.id}/export?format=xlsx`}
            className="inline-flex items-center gap-1.5 rounded-full btn-genbi-glow px-4 py-2 text-xs font-bold text-white"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export Excel (.xlsx)
          </a>
          <a
            href={`/api/admin/attendance/${session.id}/export?format=csv`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0A1F4D] px-4 py-2 text-xs font-bold text-white hover:bg-[#0B4FA3]"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </a>
        </div>
      </div>

      {/* Warning Anti-Titip Absen (Shared Device) */}
      {summary.sharedDeviceWarnings.size > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-bold">
              Peringatan Perangkat Ganda Terdeteksi ({summary.sharedDeviceWarnings.size} perangkat)
            </p>
            <p className="mt-0.5 text-xs">
              Terdapat perangkat/browser yang digunakan oleh lebih dari satu nama pada sesi ini. Periksa badge &ldquo;Perangkat Sama&rdquo; pada daftar nama untuk verifikasi di lokasi.
            </p>
          </div>
        </div>
      )}

      {/* 5 Kartu Ringkasan Live (4 Keterangan + Belum Absen, warna mengikuti PDF/Excel) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="rounded-3xl bg-white p-5 border border-[#6AA84F]/45 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#14532D]">Hadir (H)</p>
            <span className="rounded-full bg-[#93C47D] px-2 py-0.5 text-[10px] font-extrabold text-[#0A1F4D]">
              100%
            </span>
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-[#14532D]">
            {summary.hadirCount}
            <span className="text-sm font-bold text-slate-400">
              {" "}
              / {summary.totalParticipants}
            </span>
          </p>
          <p className="mt-1 text-[11px] font-semibold text-slate-500">
            Skor berbobot: {formatPercentId(summary.weightedRatePercent)}
            {summary.lateCount > 0 ? ` (${summary.lateCount} telat)` : ""}
          </p>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-[#F1C232]/60 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#713F12]">Sakit (S)</p>
            <span className="rounded-full bg-[#FFD966] px-2 py-0.5 text-[10px] font-extrabold text-[#713F12]">
              50%
            </span>
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-[#B45309]">
            {summary.sakitCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Berhalangan karena sakit</p>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-[#999999]/50 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-slate-700">Izin/Magang (I)</p>
            <span className="rounded-full bg-[#CCCCCC] px-2 py-0.5 text-[10px] font-extrabold text-slate-800">
              30%
            </span>
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-slate-700">
            {summary.izinCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Disertai keterangan izin</p>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-[#E06666]/55 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#991B1B]">Alpa (A)</p>
            <span className="rounded-full bg-[#E06666] px-2 py-0.5 text-[10px] font-extrabold text-white">
              0%
            </span>
          </div>
          <p className="mt-2 font-heading text-3xl font-extrabold text-[#B91C1C]">
            {summary.alpaCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Tanpa keterangan</p>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-slate-200 shadow-sm col-span-2 sm:col-span-1">
          <p className="text-xs font-bold text-slate-500">Belum Absen</p>
          <p className="mt-2 font-heading text-3xl font-extrabold text-[#0A1F4D]">
            {summary.belumAbsenCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Menunggu / belum diisi</p>
        </div>
      </div>

      {/* Salin Cepat WhatsApp + Grafik */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Donut Kehadiran + WA Copy */}
        <div className="lg:col-span-5 rounded-3xl bg-white p-6 border border-slate-200/90 shadow-sm space-y-5">
          <div>
            <h2 className="font-heading text-base font-extrabold text-[#0A1F4D]">
              Komposisi Kehadiran
            </h2>
            <p className="text-xs text-slate-500">
              {formatDateId(session.eventDate)}
              {session.location ? ` • ${session.location}` : ""}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="relative w-44 h-44 shrink-0">
              <svg viewBox="0 0 220 220" className="w-full h-full">
                {donutSegments.slices.length === 0 ? (
                  <circle
                    cx="110"
                    cy="110"
                    r="72"
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="32"
                  />
                ) : donutSegments.slices.length === 1 ? (
                  <circle
                    cx="110"
                    cy="110"
                    r="72"
                    fill="none"
                    stroke={donutSegments.slices[0].color}
                    strokeWidth="32"
                  />
                ) : (
                  donutSegments.slices.map((s) => (
                    <path
                      key={s.label}
                      d={describeDonutSector(110, 110, 92, 56, s.startDeg, s.endDeg)}
                      fill={s.color}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  ))
                )}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-heading text-2xl font-extrabold text-[#0A1F4D]">
                  {summary.attendanceRatePercent}%
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  Hadir
                </span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2">
              {donutSegments.items.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="inline-flex items-center gap-2 font-semibold text-[#0A1F4D]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.label}
                  </span>
                  <span className="font-bold text-slate-700 tabular-nums">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <p className="text-xs font-bold text-[#0A1F4D] inline-flex items-center gap-1.5">
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
              Salin Daftar Nama Siap Tempel WhatsApp:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { mode: "all", label: "Semua Status" },
                  { mode: "hadir", label: "Hadir" },
                  { mode: "sakit", label: "Sakit" },
                  { mode: "izin", label: "Izin" },
                  { mode: "alpa", label: "Alpa" },
                  { mode: "belum", label: "Belum Absen" },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.mode}
                  type="button"
                  onClick={() => copyWhatsappList(btn.mode, btn.label)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3 py-1.5 text-[11px] font-bold text-[#0B4FA3] hover:bg-blue-100 transition-colors"
                >
                  {copiedKey === btn.mode ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bar Chart Kehadiran per Divisi */}
        <div className="lg:col-span-7 rounded-3xl bg-white p-6 border border-slate-200/90 shadow-sm space-y-4">
          <div>
            <h2 className="font-heading text-base font-extrabold text-[#0A1F4D]">
              Kehadiran per Divisi
            </h2>
            <p className="text-xs text-slate-500">
              Proporsi Hadir, Izin, Sakit, dan Belum Absen pada setiap divisi/kelompok.
            </p>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {summary.byDivision.map((d) => {
              const t = Math.max(1, d.total);
              return (
                <div key={d.divisionName} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0A1F4D] truncate">
                      {d.divisionName}
                    </span>
                    <span className="shrink-0 font-semibold text-slate-600 tabular-nums">
                      {d.hadir}/{d.total} Hadir ({d.ratePercent}%)
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden flex">
                    {d.hadir > 0 && (
                      <div
                        style={{
                          width: `${(d.hadir / t) * 100}%`,
                          backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.hadir.bg,
                        }}
                        className="h-full"
                        title={`Hadir: ${d.hadir}`}
                      />
                    )}
                    {d.sakit > 0 && (
                      <div
                        style={{
                          width: `${(d.sakit / t) * 100}%`,
                          backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.sakit.bg,
                        }}
                        className="h-full"
                        title={`Sakit: ${d.sakit}`}
                      />
                    )}
                    {d.izin > 0 && (
                      <div
                        style={{
                          width: `${(d.izin / t) * 100}%`,
                          backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.izin.bg,
                        }}
                        className="h-full"
                        title={`Izin: ${d.izin}`}
                      />
                    )}
                    {d.alpa > 0 && (
                      <div
                        style={{
                          width: `${(d.alpa / t) * 100}%`,
                          backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.alpa.bg,
                        }}
                        className="h-full"
                        title={`Alpa: ${d.alpa}`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tab Daftar Peserta + Pencarian + Edit Manual */}
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap rounded-2xl bg-[#F1F5FB] p-1 gap-1">
              {(
                [
                  { id: "hadir", label: `Hadir (${summary.hadirCount})` },
                  { id: "sakit", label: `Sakit (${summary.sakitCount})` },
                  { id: "izin", label: `Izin (${summary.izinCount})` },
                  { id: "alpa", label: `Alpa (${summary.alpaCount})` },
                  { id: "belum", label: `Belum Absen (${summary.belumAbsenCount})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                    activeTab === t.id
                      ? "bg-[#0A1F4D] text-white shadow-sm"
                      : "text-slate-600 hover:text-[#0A1F4D]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama peserta..."
                  className="rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs sm:text-sm outline-none focus:border-[#3B82F6] w-52"
                />
              </div>
              <select
                value={divisionFilter}
                onChange={(e) => setDivisionFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#0A1F4D]"
              >
                <option value="all">Semua Divisi</option>
                {divisionNames.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          {activeTab === "belum" ? (
            <>
              {summary.belumAbsenCount > 0 && (
                <div className="px-5 py-3 bg-rose-50/70 border-b border-rose-100 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-rose-900">
                    Sesi selesai atau peserta tidak hadir tanpa keterangan? Tandai sisa peserta sebagai Alpa (0%) sekaligus.
                  </p>
                  <button
                    type="button"
                    disabled={markingBulkAlpa}
                    onClick={() => setBulkAlpaConfirmOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#E06666] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-600 disabled:opacity-50"
                  >
                    <UserX className="h-3.5 w-3.5" />
                    Tandai Semua Belum Absen sebagai Alpa ({summary.belumAbsenCount})
                  </button>
                </div>
              )}
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#F1F5FB] text-[11px] font-bold uppercase text-[#0A1F4D]">
                  <tr>
                    <th className="px-5 py-3">Nama Peserta</th>
                    <th className="px-5 py-3">Divisi / Kelompok</th>
                    <th className="px-5 py-3">Jabatan</th>
                    <th className="px-5 py-3 text-right">Tandai Manual Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBelumAbsen.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-10 text-center text-slate-500">
                        Seluruh peserta pada filter ini sudah tercatat absen!
                      </td>
                    </tr>
                  ) : (
                    filteredBelumAbsen.map((p) => (
                      <tr key={p.participantKey} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-bold text-[#0A1F4D]">
                          {p.fullName}
                        </td>
                        <td className="px-5 py-3 text-slate-600">{p.divisionName}</td>
                        <td className="px-5 py-3 text-slate-500">{p.roleTitle}</td>
                        <td className="px-5 py-3 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            disabled={savingManual}
                            onClick={() => quickMarkStatus(p, "hadir")}
                            className="inline-flex items-center gap-1 rounded-full bg-[#93C47D] px-3 py-1.5 text-xs font-bold text-[#0A1F4D] hover:brightness-95 disabled:opacity-50"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            Hadir
                          </button>
                          <button
                            type="button"
                            onClick={() => openManualEdit(p)}
                            className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3 py-1.5 text-xs font-bold text-[#0B4FA3] hover:bg-blue-100"
                          >
                            <UserPlus className="h-3.5 w-3.5" />
                            Sakit / Izin
                          </button>
                          <button
                            type="button"
                            disabled={savingManual}
                            onClick={() => quickMarkStatus(p, "alpa")}
                            className="inline-flex items-center gap-1 rounded-full bg-[#E06666] px-3 py-1.5 text-xs font-bold text-white hover:bg-red-600 disabled:opacity-50"
                          >
                            <UserX className="h-3.5 w-3.5" />
                            Alpa
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </>
          ) : (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F1F5FB] text-[11px] font-bold uppercase text-[#0A1F4D]">
                <tr>
                  <th className="px-5 py-3">Peserta</th>
                  <th className="px-5 py-3">Divisi</th>
                  <th className="px-5 py-3">Waktu Absen (WIB)</th>
                  <th className="px-5 py-3">Keterangan &amp; Penanda</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRecordsForTab.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                      Belum ada peserta pada status ini.
                    </td>
                  </tr>
                ) : (
                  filteredRecordsForTab.map((r) => {
                    const deviceCount = r.deviceHash
                      ? summary.sharedDeviceWarnings.get(r.deviceHash) ?? 0
                      : 0;
                    const participantObj: AttendanceParticipantItem = {
                      participantKey: r.participantKey,
                      memberId: r.memberId,
                      participantId: r.participantId,
                      fullName: r.participantName,
                      divisionName: r.divisionName,
                      roleTitle: r.roleTitle,
                    };
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3">
                          <p className="font-bold text-[#0A1F4D]">
                            {r.participantName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {r.roleTitle}
                          </p>
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {r.divisionName}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0A1F4D]">
                            <Clock className="h-3.5 w-3.5 text-[#0B4FA3]" />
                            {formatAttendanceTimeWib(r.createdAt)}
                          </span>
                          {r.isLate && (
                            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              Terlambat
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3 space-y-1">
                          {r.notes && (
                            <p className="text-xs text-slate-700">{r.notes}</p>
                          )}
                          <div className="flex flex-wrap gap-1">
                            {r.editedByAdmin && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#0B4FA3]">
                                <ShieldCheck className="h-3 w-3" />
                                Diubah Admin
                              </span>
                            )}
                            {deviceCount >= 2 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                <AlertTriangle className="h-3 w-3" />
                                1 Perangkat ({deviceCount} nama)
                              </span>
                            )}
                            {sanitizeSafeUrl(r.proofUrl) && (
                              <a
                                href={sanitizeSafeUrl(r.proofUrl)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100"
                              >
                                Lihat Bukti
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap space-x-1">
                          {r.history && r.history.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setHistoryModal(r)}
                              title="Riwayat perubahan status"
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                            >
                              <History className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openManualEdit(participantObj, r)}
                            className="rounded-lg px-2.5 py-1 text-xs font-bold text-[#0B4FA3] hover:bg-blue-50"
                          >
                            Ubah Status
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(r)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal Ubah / Tandai Status Manual */}
      <AdminModal
        open={manualModal !== null}
        title={
          manualModal?.currentStatus
            ? `Ubah Status: ${manualModal.participant.fullName}`
            : `Tandai Kehadiran: ${manualModal?.participant.fullName ?? ""}`
        }
        subtitle="Perubahan manual oleh pengurus tercatat otomatis ke riwayat dan audit log."
        maxWidthClass="max-w-lg"
        onClose={() => !savingManual && setManualModal(null)}
      >
        <form onSubmit={saveManualModal} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(
              [
                { value: "hadir", label: "Hadir (100%)", cls: "border-[#6AA84F] bg-[#93C47D]/35 text-[#0A1F4D]" },
                { value: "sakit", label: "Sakit (50%)", cls: "border-[#F1C232] bg-[#FFD966]/45 text-[#713F12]" },
                { value: "izin", label: "Izin (30%)", cls: "border-[#999999] bg-[#CCCCCC]/60 text-[#0A1F4D]" },
                { value: "alpa", label: "Alpa (0%)", cls: "border-[#CC0000] bg-[#E06666]/25 text-[#991B1B]" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setManualStatus(opt.value)}
                className={`rounded-2xl border-2 py-3 px-2 text-xs sm:text-sm font-extrabold transition-all ${
                  manualStatus === opt.value
                    ? opt.cls
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {manualStatus === "hadir" ? (
            <label className="flex items-center gap-2 text-xs font-bold text-[#0A1F4D] cursor-pointer">
              <input
                type="checkbox"
                checked={manualLate}
                onChange={(e) => setManualLate(e.target.checked)}
                className="rounded accent-[#0B4FA3]"
              />
              Tandai sebagai Hadir (Terlambat)
            </label>
          ) : (
            <div>
              <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
                Keterangan / Alasan{" "}
                {manualStatus !== "alpa" ? (
                  <span className="text-rose-500">*</span>
                ) : (
                  <span className="text-slate-400 font-normal">(Opsional)</span>
                )}
              </label>
              <textarea
                rows={3}
                maxLength={200}
                required={manualStatus === "izin" || manualStatus === "sakit"}
                value={manualNotes}
                onChange={(e) => setManualNotes(e.target.value)}
                placeholder={
                  manualStatus === "alpa"
                    ? "Opsional: catatan tanpa keterangan..."
                    : "Alasan izin / keterangan sakit (maks. 200 karakter)..."
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#3B82F6]"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={savingManual}
              onClick={() => setManualModal(null)}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingManual}
              className="rounded-full btn-genbi-glow px-5 py-2 text-xs font-bold text-white disabled:opacity-60"
            >
              {savingManual ? "Menyimpan..." : "Simpan Status"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Modal Riwayat Perubahan */}
      <AdminModal
        open={historyModal !== null}
        title={`Riwayat Status: ${historyModal?.participantName ?? ""}`}
        maxWidthClass="max-w-lg"
        onClose={() => setHistoryModal(null)}
      >
        <div className="space-y-3">
          {(historyModal?.history ?? []).map((h) => (
            <div
              key={h.id}
              className="rounded-2xl bg-[#F1F5FB] p-3.5 text-xs space-y-1"
            >
              <div className="flex items-center justify-between font-bold text-[#0A1F4D]">
                <span>
                  {h.previousStatus
                    ? `${getAttendanceStatusLabel(h.previousStatus)} -> ${getAttendanceStatusLabel(h.nextStatus)}`
                    : `Dicatat sebagai ${getAttendanceStatusLabel(h.nextStatus)}`}
                </span>
                <span className="text-slate-500">
                  {formatDateTimeId(h.changedAt)} WIB
                </span>
              </div>
              {h.nextNotes && <p className="text-slate-600">Catatan: {h.nextNotes}</p>}
              <p className="text-[11px] text-slate-500">
                Oleh: {h.actorName || (h.changedByAdmin ? "Admin" : "Peserta")}
                {h.changedByAdmin ? " (Perubahan Admin)" : ""}
              </p>
            </div>
          ))}
        </div>
      </AdminModal>

      <QrCodeModal
        open={qrOpen}
        title={session.title}
        subtitle={
          session.location
            ? `${formatDateId(session.eventDate)} • ${session.location}`
            : formatDateId(session.eventDate)
        }
        code={code}
        url={publicUrl}
        onClose={() => setQrOpen(false)}
      />

      <ConfirmDialog
        open={bulkAlpaConfirmOpen}
        title="Tandai Semua Belum Absen sebagai Alpa?"
        message={`Sebanyak ${summary.belumAbsenCount} peserta yang belum mengisi absensi pada sesi "${session.title}" akan ditandai sebagai Tanpa Keterangan / Alpa (bobot 0%). Aksi ini akan mempengaruhi perhitungan SP dan persentase kehadiran.`}
        confirmLabel="Ya, Tandai Alpa Semua"
        loading={markingBulkAlpa}
        onConfirm={confirmBulkMarkAlpa}
        onCancel={() => !markingBulkAlpa && setBulkAlpaConfirmOpen(false)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus Catatan Kehadiran?"
        message={`Hapus catatan absensi milik "${deleteTarget?.participantName}" (${deleteTarget ? getAttendanceStatusLabel(deleteTarget.status) : ""})? Nama tersebut akan kembali masuk ke daftar Belum Absen.`}
        confirmLabel="Ya, Hapus Catatan"
        loading={deleting}
        onConfirm={confirmDeleteRecord}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />

      {isSuperAdmin && (
        <SuperAdminBatchRosterModal
          open={batchModalOpen}
          sessions={[session]}
          selectedSessionId={session.id}
          getInitialRows={getBatchRowsForCurrentSession}
          onSaved={(payload) => {
            setBatchModalOpen(false);
            setToast({
              type: "ok",
              text: `${payload.updatedCount} perubahan anggota & keterangan berhasil disimpan!`,
            });
            void fetchLive(false);
            router.refresh();
          }}
          onError={(err) => setToast({ type: "err", text: err })}
          onClose={() => setBatchModalOpen(false)}
        />
      )}
    </div>
  );
}

