"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  CopyPlus,
  ExternalLink,
  KeyRound,
  Lock,
  MapPin,
  Pencil,
  Plus,
  QrCode,
  Search,
  Trash2,
  Unlock,
  Users,
  BarChart2,
} from "lucide-react";
import type { AttendanceSummary } from "@/lib/attendance-utils";
import {
  buildAttendanceCodePreview,
  evaluateAttendanceAvailability,
  getAttendancePublicCode,
  sanitizeAgendaCodeSuffix,
  suggestNextAgendaCodes,
} from "@/lib/attendance-utils";
import { formatDateId, formatDateTimeId } from "@/lib/utils";
import type {
  AttendanceParticipantItem,
  AttendanceParticipantSource,
  AttendanceSession,
  AttendanceSessionStatus,
  Division,
} from "@/lib/types";
import {
  ActionToast,
  AdminModal,
  ConfirmDialog,
} from "@/components/admin/AdminDialog";
import { QrCodeModal } from "@/components/admin/QrCodeModal";
import { DateTimeWibField } from "@/components/ui/TimeInput24";

interface SessionDraft {
  agendaCode: string;
  title: string;
  description: string;
  eventDate: string;
  location: string;
  enableOpensAt: boolean;
  opensAt: string;
  enableClosesAt: boolean;
  closesAt: string;
  enableLateAfter: boolean;
  lateAfter: string;
  pin: string;
  clearPin: boolean;
  hasExistingPin: boolean;
  requireProof: boolean;
  allowEdit: boolean;
  participantSource: AttendanceParticipantSource;
  selectedDivisions: string[];
  manualParticipants: AttendanceParticipantItem[];
  status: AttendanceSessionStatus;
}

function emptySessionDraft(): SessionDraft {
  const todayWib = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
  return {
    agendaCode: "",
    title: "",
    description: "",
    eventDate: todayWib,
    location: "",
    enableOpensAt: false,
    opensAt: "",
    enableClosesAt: false,
    closesAt: "",
    enableLateAfter: false,
    lateAfter: "",
    pin: "",
    clearPin: false,
    hasExistingPin: false,
    requireProof: false,
    allowEdit: true,
    participantSource: "active_members",
    selectedDivisions: [],
    manualParticipants: [],
    status: "published",
  };
}

function getDisplaySessionStatus(session: AttendanceSession) {
  if (session.status === "draft") {
    return {
      kind: "draft" as const,
      label: "Draf",
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    };
  }
  const avail = evaluateAttendanceAvailability(session);
  if (avail.reason === "not_opened") {
    return {
      kind: "scheduled" as const,
      label: "Belum Dibuka",
      badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    };
  }
  if (avail.reason === "closed_manual") {
    return {
      kind: "closed" as const,
      label: "Ditutup",
      badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  if (avail.reason === "deadline_passed") {
    return {
      kind: "closed" as const,
      label: "Waktu Habis",
      badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  return {
    kind: "open" as const,
    label: "Dibuka",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
}

export function AttendanceManager({
  initialSessions,
  initialSummaries,
  divisions,
  activeMemberCount,
  storageMode = "local",
}: {
  initialSessions: AttendanceSession[];
  initialSummaries: Record<string, AttendanceSummary>;
  divisions: Division[];
  activeMemberCount: number;
  storageMode?: "supabase" | "supabase_needs_migration" | "local";
}) {
  const router = useRouter();
  const [sessions, setSessions] = useState<AttendanceSession[]>(initialSessions);
  const [summaries, setSummaries] =
    useState<Record<string, AttendanceSummary>>(initialSummaries);
  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [editingSession, setEditingSession] =
    useState<AttendanceSession | null>(null);
  const [draft, setDraft] = useState<SessionDraft>(emptySessionDraft());
  const [bulkManualText, setBulkManualText] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "open" | "draft" | "closed"
  >("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrTarget, setQrTarget] = useState<AttendanceSession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AttendanceSession | null>(
    null
  );
  const [statusConfirm, setStatusConfirm] = useState<{
    session: AttendanceSession;
    nextStatus: AttendanceSessionStatus;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );
  const closeToast = useCallback(() => setToast(null), []);

  const migrationMissing = storageMode === "supabase_needs_migration";

  const suggestedCodes = useMemo(
    () => suggestNextAgendaCodes(sessions),
    [sessions]
  );

  const cleanDraftAgenda = sanitizeAgendaCodeSuffix(draft.agendaCode);
  const previewAutoCode = buildAttendanceCodePreview(cleanDraftAgenda);
  const lockedSessionCode = editingSession?.code?.trim().toUpperCase() || "";
  const duplicateCodeOwner = useMemo(() => {
    if (lockedSessionCode || !cleanDraftAgenda) return null;
    return (
      sessions.find(
        (s) =>
          s.id !== editingSession?.id &&
          getAttendancePublicCode(s).toUpperCase() === previewAutoCode
      ) ?? null
    );
  }, [sessions, editingSession, lockedSessionCode, cleanDraftAgenda, previewAutoCode]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      const disp = getDisplaySessionStatus(s);
      if (
        statusFilter === "open" &&
        disp.kind !== "open" &&
        disp.kind !== "scheduled"
      ) {
        return false;
      }
      if (statusFilter === "draft" && disp.kind !== "draft") return false;
      if (statusFilter === "closed" && disp.kind !== "closed") return false;
      if (!q) return true;
      const code = getAttendancePublicCode(s).toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        (s.location ?? "").toLowerCase().includes(q) ||
        (s.agendaCode ?? "").toLowerCase().includes(q) ||
        code.includes(q)
      );
    });
  }, [sessions, statusFilter, searchQuery]);

  function getPublicUrl(code: string): string {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://genbipnl.my.id";
    return `${origin}/absen/${code}`;
  }

  async function copyLink(session: AttendanceSession) {
    const code = getAttendancePublicCode(session);
    if (!code) {
      setToast({
        type: "err",
        text: "Buka / publikasikan sesi absensi terlebih dahulu untuk memperoleh kode link unik.",
      });
      return;
    }
    const url = getPublicUrl(code);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(session.id);
      setToast({ type: "ok", text: `Link absensi tersalin: ${url}` });
      window.setTimeout(
        () => setCopiedId((prev) => (prev === session.id ? null : prev)),
        2200
      );
    } catch {
      setToast({ type: "err", text: `Gagal menyalin otomatis. Link: ${url}` });
    }
  }

  function openAdd() {
    setEditingSession(null);
    setDraft(emptySessionDraft());
    setBulkManualText("");
    setModalMode("add");
  }

  function openEdit(session: AttendanceSession) {
    setEditingSession(session);
    setDraft({
      agendaCode: session.agendaCode ?? "",
      title: session.title,
      description: session.description ?? "",
      eventDate: session.eventDate,
      location: session.location ?? "",
      enableOpensAt: Boolean(session.opensAt),
      opensAt: session.opensAt ?? "",
      enableClosesAt: Boolean(session.closesAt),
      closesAt: session.closesAt ?? "",
      enableLateAfter: Boolean(session.lateAfter),
      lateAfter: session.lateAfter ?? "",
      pin: "",
      clearPin: false,
      hasExistingPin: session.pinEnabled,
      requireProof: session.requireProof,
      allowEdit: session.allowEdit,
      participantSource: session.participantSource,
      selectedDivisions: session.selectedDivisions ?? [],
      manualParticipants: structuredClone(session.manualParticipants ?? []),
      status: session.status,
    });
    setBulkManualText("");
    setModalMode("edit");
  }

  function addManualParticipantRow() {
    setDraft((d) => ({
      ...d,
      manualParticipants: [
        ...d.manualParticipants,
        {
          participantKey: `manual-temp-${Date.now()}-${d.manualParticipants.length}`,
          fullName: "",
          divisionName: "Peserta Umum",
          roleTitle: "Peserta",
          sortOrder: d.manualParticipants.length,
        },
      ],
    }));
  }

  function parseBulkManualNames() {
    const lines = bulkManualText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    setDraft((d) => {
      const additions: AttendanceParticipantItem[] = lines.map((line, i) => {
        const [rawName, rawDiv] = line.split(/[|,;]/).map((s) => s.trim());
        return {
          participantKey: `manual-bulk-${Date.now()}-${i}`,
          fullName: rawName || line,
          divisionName: rawDiv || "Peserta Umum",
          roleTitle: "Peserta",
          sortOrder: d.manualParticipants.length + i,
        };
      });
      return {
        ...d,
        manualParticipants: [...d.manualParticipants, ...additions],
      };
    });
    setBulkManualText("");
    setToast({
      type: "ok",
      text: `${lines.length} peserta berhasil ditambahkan ke daftar manual.`,
    });
  }

  async function saveSession(e: React.FormEvent) {
    e.preventDefault();
    const cleanAgenda = sanitizeAgendaCodeSuffix(draft.agendaCode);
    if (!editingSession?.code && draft.status === "published" && cleanAgenda.length < 2) {
      setToast({
        type: "err",
        text: "Isi Kode Agenda minimal 2 karakter (cth. U8 / D6) untuk membentuk kode otomatis /GENBI26__.",
      });
      return;
    }
    if (!draft.title.trim()) {
      setToast({ type: "err", text: "Nama kegiatan wajib diisi." });
      return;
    }

    const cleanManual =
      draft.participantSource === "manual"
        ? draft.manualParticipants.filter((p) => p.fullName.trim() !== "")
        : [];
    if (draft.participantSource === "manual" && cleanManual.length === 0) {
      setToast({
        type: "err",
        text: "Tambahkan minimal 1 peserta untuk daftar manual.",
      });
      return;
    }
    if (
      draft.participantSource === "divisions" &&
      draft.selectedDivisions.length === 0
    ) {
      setToast({ type: "err", text: "Pilih minimal 1 divisi peserta." });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...(modalMode === "edit" && editingSession
          ? { id: editingSession.id }
          : {}),
        agendaCode: cleanAgenda,
        title: draft.title.trim(),
        description: draft.description.trim(),
        eventDate: draft.eventDate,
        location: draft.location.trim(),
        opensAt: draft.enableOpensAt ? draft.opensAt : "",
        closesAt: draft.enableClosesAt ? draft.closesAt : "",
        lateAfter: draft.enableLateAfter ? draft.lateAfter : "",
        pin: draft.pin.trim(),
        clearPin: draft.clearPin,
        requireProof: draft.requireProof,
        allowEdit: draft.allowEdit,
        participantSource: draft.participantSource,
        selectedDivisions: draft.selectedDivisions,
        manualParticipants: cleanManual,
        status: draft.status,
      };

      const res = await fetch("/api/admin/attendance", {
        method: modalMode === "edit" ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({
          type: "err",
          text: json.error || "Gagal menyimpan sesi absensi.",
        });
        return;
      }

      const saved = json.data as AttendanceSession;
      // Ambil ringkasan terbaru dari API agar jumlah peserta akurat
      const listRes = await fetch("/api/admin/attendance");
      if (listRes.ok) {
        const listJson = await listRes.json();
        setSessions(listJson.data as AttendanceSession[]);
        setSummaries(listJson.summaries as Record<string, AttendanceSummary>);
      } else {
        setSessions((prev) =>
          modalMode === "edit"
            ? prev.map((s) => (s.id === saved.id ? saved : s))
            : [saved, ...prev]
        );
      }

      setModalMode(null);
      setToast({
        type: "ok",
        text:
          modalMode === "edit"
            ? "Sesi absensi berhasil diperbarui."
            : "Sesi absensi cepat berhasil dibuat!",
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function duplicateSession(session: AttendanceSession) {
    setSaving(true);
    try {
      const todayWib = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
      }).format(new Date());
      const res = await fetch("/api/admin/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${session.title} (Salinan)`,
          description: session.description ?? "",
          eventDate: todayWib,
          location: session.location ?? "",
          requireProof: session.requireProof,
          allowEdit: session.allowEdit,
          participantSource: session.participantSource,
          selectedDivisions: session.selectedDivisions,
          manualParticipants: session.manualParticipants ?? [],
          status: "draft",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error || "Gagal menduplikat sesi." });
        return;
      }
      const listRes = await fetch("/api/admin/attendance");
      if (listRes.ok) {
        const listJson = await listRes.json();
        setSessions(listJson.data as AttendanceSession[]);
        setSummaries(listJson.summaries as Record<string, AttendanceSummary>);
      }
      setToast({ type: "ok", text: "Sesi berhasil diduplikat sebagai draf." });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function confirmStatusChange() {
    if (!statusConfirm) return;
    setMutating(true);
    try {
      const res = await fetch("/api/admin/attendance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: statusConfirm.session.id,
          status: statusConfirm.nextStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error || "Gagal mengubah status." });
        return;
      }
      const updated = json.data as AttendanceSession;
      setSessions((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s))
      );
      setStatusConfirm(null);
      setToast({
        type: "ok",
        text:
          statusConfirm.nextStatus === "published"
            ? `Sesi dibuka! Link: /absen/${getAttendancePublicCode(updated)}`
            : "Sesi absensi berhasil ditutup.",
      });
      router.refresh();
    } finally {
      setMutating(false);
    }
  }

  async function confirmDeleteSession() {
    if (!deleteTarget) return;
    setMutating(true);
    try {
      const res = await fetch(
        `/api/admin/attendance?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error || "Gagal menghapus sesi." });
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setDeleteTarget(null);
      setToast({ type: "ok", text: "Sesi absensi beserta seluruh catatannya dihapus." });
      router.refresh();
    } finally {
      setMutating(false);
    }
  }

  return (
    <div className="space-y-6">
      <ActionToast notice={toast} onClose={closeToast} />

      {migrationMissing && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-bold">Tabel Absensi Supabase Belum Dijalankan</p>
            <p className="mt-0.5">
              Jalankan migrasi{" "}
              <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">
                supabase/migrations/20261204_attendance_system.sql
              </code>{" "}
              di SQL Editor Supabase agar sesi absensi tersimpan ke cloud.
            </p>
          </div>
        </div>
      )}

      {/* Top Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kegiatan, lokasi, atau kode..."
              className="rounded-full border border-slate-200 bg-white pl-10 pr-4 py-2 text-xs sm:text-sm outline-none focus:border-[#3B82F6] w-64"
            />
          </div>
          <div className="inline-flex rounded-full bg-white border border-slate-200 p-1 gap-1">
            {(
              [
                { value: "all", label: "Semua" },
                { value: "open", label: "Dibuka" },
                { value: "draft", label: "Draf" },
                { value: "closed", label: "Ditutup" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${statusFilter === tab.value
                    ? "bg-[#0B4FA3] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/attendance/recap"
            className="inline-flex items-center gap-2 rounded-full bg-white border border-[#0B4FA3]/25 px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0B4FA3] hover:bg-blue-50 transition-colors"
          >
            <BarChart2 className="h-4 w-4" />
            Rekap Lintas Sesi
          </Link>
          <button
            type="button"
            onClick={openAdd}
            disabled={migrationMissing}
            className="tap-scale inline-flex items-center gap-2 rounded-full btn-genbi-glow px-5 py-2.5 text-xs sm:text-sm font-bold text-white disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Buat Sesi Absensi
          </button>
        </div>
      </div>

      {/* Daftar Sesi */}
      {filteredSessions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <ClipboardCheck className="h-10 w-10 mx-auto text-slate-300 mb-3" />
          <p className="font-heading text-base font-bold text-[#0A1F4D]">
            Belum ada sesi absensi
          </p>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Buat sesi rapat atau kegiatan baru untuk menampilkan QR Code &amp; link absensi cepat.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredSessions.map((session) => {
            const disp = getDisplaySessionStatus(session);
            const code = getAttendancePublicCode(session);
            const sum = summaries[session.id];

            return (
              <div
                key={session.id}
                className="rounded-3xl bg-white p-5 sm:p-6 border border-slate-200/90 shadow-sm flex flex-col justify-between gap-4 hover:shadow-md transition-shadow"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${disp.badgeClass}`}
                      >
                        {disp.kind === "open" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : null}
                        {disp.label}
                      </span>
                      {session.agendaCode && (
                        <span className="rounded-full bg-[#6D9EEB]/25 border border-[#6D9EEB]/50 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#0A1F4D]">
                          {session.agendaCode}
                        </span>
                      )}
                      {code && (
                        <span className="rounded-full bg-[#F1F5FB] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0B4FA3]">
                          /{code}
                        </span>
                      )}
                      {session.pinEnabled && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                          <KeyRound className="h-3 w-3" />
                          PIN Aktif
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {formatDateId(session.eventDate)}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-heading text-base sm:text-lg font-extrabold text-[#0A1F4D]">
                      {session.title}
                    </h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      {session.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#0B4FA3]" />
                          {session.location}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#0B4FA3]" />
                        {session.closesAt
                          ? `Batas ${formatDateTimeId(session.closesAt)} WIB`
                          : "Tanpa batas jam tutup"}
                      </span>
                    </div>
                  </div>

                  {sum && (
                    <div className="grid grid-cols-5 gap-1.5 pt-1">
                      <div className="rounded-2xl bg-[#93C47D]/30 border border-[#6AA84F]/40 px-2 py-2 text-center">
                        <p className="font-heading text-base font-extrabold text-[#0A1F4D]">
                          {sum.hadirCount}
                        </p>
                        <p className="text-[10px] font-bold text-[#14532D]">Hadir</p>
                      </div>
                      <div className="rounded-2xl bg-[#FFD966]/45 border border-[#F1C232]/50 px-2 py-2 text-center">
                        <p className="font-heading text-base font-extrabold text-[#713F12]">
                          {sum.sakitCount}
                        </p>
                        <p className="text-[10px] font-bold text-[#713F12]">Sakit</p>
                      </div>
                      <div className="rounded-2xl bg-[#CCCCCC]/55 border border-[#999999]/50 px-2 py-2 text-center">
                        <p className="font-heading text-base font-extrabold text-slate-800">
                          {sum.izinCount}
                        </p>
                        <p className="text-[10px] font-bold text-slate-700">Izin</p>
                      </div>
                      <div className="rounded-2xl bg-[#E06666]/25 border border-[#E06666]/50 px-2 py-2 text-center">
                        <p className="font-heading text-base font-extrabold text-[#991B1B]">
                          {sum.alpaCount}
                        </p>
                        <p className="text-[10px] font-bold text-[#991B1B]">Alpa</p>
                      </div>
                      <div className="rounded-2xl bg-slate-100 border border-slate-200 px-2 py-2 text-center">
                        <p className="font-heading text-base font-extrabold text-slate-700">
                          {sum.belumAbsenCount}
                        </p>
                        <p className="text-[10px] font-bold text-slate-600">Belum</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      href={`/admin/attendance/${session.id}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0A1F4D] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#0B4FA3] transition-colors"
                    >
                      <Users className="h-3.5 w-3.5" />
                      Rekap Live ({sum?.attendanceRatePercent ?? 0}%)
                    </Link>

                    {code && (
                      <>
                        <button
                          type="button"
                          onClick={() => copyLink(session)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3 py-1.5 text-xs font-bold text-[#0B4FA3] hover:bg-blue-100"
                        >
                          {copiedId === session.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              Tersalin
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Salin Link
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setQrTarget(session)}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          QR Proyektor
                        </button>
                        {session.status !== "draft" && (
                          <Link
                            href={`/absen/${code}`}
                            target="_blank"
                            aria-label="Buka halaman absen publik"
                            className="inline-flex items-center rounded-full bg-slate-100 p-1.5 text-slate-600 hover:text-[#0B4FA3]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {session.status === "published" ? (
                      <button
                        type="button"
                        onClick={() =>
                          setStatusConfirm({ session, nextStatus: "closed" })
                        }
                        title="Tutup sesi absensi"
                        className="rounded-lg p-1.5 text-amber-700 hover:bg-amber-50"
                      >
                        <Lock className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setStatusConfirm({ session, nextStatus: "published" })
                        }
                        title="Buka sesi absensi"
                        className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-50"
                      >
                        <Unlock className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => duplicateSession(session)}
                      disabled={saving}
                      title="Duplikat sesi"
                      className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                    >
                      <CopyPlus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(session)}
                      title="Edit sesi"
                      className="rounded-lg p-1.5 text-[#0B4FA3] hover:bg-blue-50"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(session)}
                      title="Hapus sesi"
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Sesi Absensi */}
      <AdminModal
        open={modalMode !== null}
        title={
          modalMode === "edit"
            ? "Edit Sesi Absensi Cepat"
            : "Buat Sesi Absensi Cepat Baru"
        }
        subtitle="Siapkan absensi rapat/kegiatan kurang dari 1 menit dengan QR proyektor & ekspor Excel otomatis."
        maxWidthClass="max-w-4xl"
        onClose={() => !saving && setModalMode(null)}
      >
        <form onSubmit={saveSession} className="space-y-6">
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-bold text-[#0A1F4D]">
                    Kode Agenda {!lockedSessionCode && draft.status === "published" && <span className="text-rose-500">*</span>}
                  </label>
                  <div className="flex items-center gap-1">
                    {[suggestedCodes.nextUmum, suggestedCodes.nextDivisi].map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({ ...d, agendaCode: sug }))
                        }
                        title={`Gunakan kode agenda ${sug}`}
                        className="rounded-md bg-[#F1F5FB] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0B4FA3] hover:bg-blue-100 transition-colors"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="text"
                  maxLength={13}
                  required={!lockedSessionCode && draft.status === "published"}
                  value={draft.agendaCode}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      agendaCode: e.target.value
                        .toUpperCase()
                        .replace(/[^A-Z0-9]/g, ""),
                    }))
                  }
                  placeholder={`cth. ${suggestedCodes.nextUmum} / ${suggestedCodes.nextDivisi}`}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm font-bold text-[#0A1F4D] outline-none focus:border-[#3B82F6]"
                />
              </div>
              <div className="sm:col-span-8">
                <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
                  Nama Kegiatan / Rapat <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, title: e.target.value }))
                  }
                  placeholder="cth. Rapat Evaluasi Program Kerja GenBI PNL"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B82F6]"
                />
              </div>
            </div>

            <div className="rounded-xl bg-[#F1F5FB] border border-[#0B4FA3]/15 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              {lockedSessionCode ? (
                <>
                  <div className="flex flex-wrap items-center gap-2 text-[#0A1F4D]">
                    <span className="font-semibold text-slate-600">Kode Link Aktif:</span>
                    <span className="rounded-full bg-white border border-[#0B4FA3]/20 px-2.5 py-0.5 font-mono font-extrabold text-[#0B4FA3]">
                      /{lockedSessionCode}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      (Terkunci agar QR &amp; tautan tidak berubah)
                    </span>
                  </div>
                  <code className="text-[11px] text-slate-500 font-mono">
                    /absen/{lockedSessionCode}
                  </code>
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2 text-[#0A1F4D]">
                    <span className="font-semibold text-slate-600">
                      Kode Otomatis:
                    </span>
                    <span className="rounded-full bg-white border border-[#0B4FA3]/20 px-2.5 py-0.5 font-mono font-extrabold text-[#0B4FA3]">
                      /{previewAutoCode}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      (2 digit akhir diambil dari Kode Agenda)
                    </span>
                  </div>
                  <code className="text-[11px] text-slate-500 font-mono">
                    /absen/{previewAutoCode}
                  </code>
                </>
              )}
            </div>

            {duplicateCodeOwner && (
              <p className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
                Kode <span className="font-mono font-bold">/{previewAutoCode}</span> sudah dipakai oleh &ldquo;{duplicateCodeOwner.title}&rdquo;. Saat disimpan, sistem otomatis menambahkan akhiran unik agar tidak bentrok.
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
                  Tanggal Kegiatan <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={draft.eventDate}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, eventDate: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B82F6]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
                  Lokasi Kegiatan
                </label>
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, location: e.target.value }))
                  }
                  placeholder="cth. Aula Gedung Utama Lt. 2 PNL"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B82F6]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
                Keterangan Tambahan (Opsional)
              </label>
              <textarea
                rows={2}
                value={draft.description}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, description: e.target.value }))
                }
                placeholder="Petunjuk singkat untuk peserta saat melakukan absensi..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#3B82F6]"
              />
            </div>
          </div>

          {/* Waktu & Keamanan */}
          <div className="rounded-2xl bg-[#F1F5FB] p-4 sm:p-5 border border-[#0B4FA3]/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Status, Jadwal (WIB) &amp; Keamanan
              </h3>
              <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 gap-1">
                {(
                  [
                    { value: "draft", label: "Draf" },
                    { value: "published", label: "Dibuka" },
                    { value: "closed", label: "Ditutup" },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({ ...d, status: s.value }))
                    }
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors ${draft.status === s.value
                        ? s.value === "published"
                          ? "bg-emerald-600 text-white"
                          : s.value === "closed"
                            ? "bg-amber-600 text-white"
                            : "bg-[#0A1F4D] text-white"
                        : "text-slate-600 hover:bg-slate-100"
                      }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl bg-white p-3.5 border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 text-xs font-bold text-[#0A1F4D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.enableOpensAt}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, enableOpensAt: e.target.checked }))
                    }
                    className="rounded accent-[#0B4FA3]"
                  />
                  Jam Buka Absen (WIB)
                </label>
                {draft.enableOpensAt && (
                  <DateTimeWibField
                    value={draft.opensAt}
                    onChange={(iso) =>
                      setDraft((d) => ({ ...d, opensAt: iso }))
                    }
                    defaultTime="08:00"
                  />
                )}
              </div>

              <div className="rounded-xl bg-white p-3.5 border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 text-xs font-bold text-[#0A1F4D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.enableClosesAt}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        enableClosesAt: e.target.checked,
                      }))
                    }
                    className="rounded accent-[#0B4FA3]"
                  />
                  Jam Tutup Absen (WIB)
                </label>
                {draft.enableClosesAt && (
                  <DateTimeWibField
                    value={draft.closesAt}
                    onChange={(iso) =>
                      setDraft((d) => ({ ...d, closesAt: iso }))
                    }
                    defaultTime="17:00"
                  />
                )}
              </div>

              <div className="rounded-xl bg-white p-3.5 border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 text-xs font-bold text-[#0A1F4D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.enableLateAfter}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        enableLateAfter: e.target.checked,
                      }))
                    }
                    className="rounded accent-[#0B4FA3]"
                  />
                  Batas &ldquo;Terlambat&rdquo; (WIB)
                </label>
                {draft.enableLateAfter && (
                  <DateTimeWibField
                    value={draft.lateAfter}
                    onChange={(iso) =>
                      setDraft((d) => ({ ...d, lateAfter: iso }))
                    }
                    defaultTime="08:30"
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl bg-white p-3.5 border border-slate-200 space-y-1.5">
                <label className="block text-xs font-bold text-[#0A1F4D]">
                  Kode PIN Sesi 4–6 Digit (Opsional)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={draft.pin}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      pin: e.target.value.replace(/\D/g, ""),
                      clearPin: false,
                    }))
                  }
                  placeholder={
                    draft.hasExistingPin && !draft.clearPin
                      ? "PIN aktif (isi jika ingin ganti)"
                      : "cth. 2026"
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-mono outline-none focus:border-[#3B82F6]"
                />
                {draft.hasExistingPin && !draft.clearPin && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({ ...d, clearPin: true, pin: "" }))
                    }
                    className="text-[11px] font-bold text-rose-600 hover:underline"
                  >
                    Nonaktifkan PIN sesi
                  </button>
                )}
              </div>

              <label className="rounded-xl bg-white p-3.5 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.requireProof}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, requireProof: e.target.checked }))
                  }
                  className="mt-0.5 rounded accent-[#0B4FA3]"
                />
                <span>
                  <span className="font-bold text-[#0A1F4D] block">
                    Aktifkan Upload Bukti Izin/Sakit
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Peserta dapat melampirkan foto surat keterangan (maks. 3 MB).
                  </span>
                </span>
              </label>

              <label className="rounded-xl bg-white p-3.5 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.allowEdit}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, allowEdit: e.target.checked }))
                  }
                  className="mt-0.5 rounded accent-[#0B4FA3]"
                />
                <span>
                  <span className="font-bold text-[#0A1F4D] block">
                    Izinkan Ubah Status Absen
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Peserta dapat memperbarui statusnya selama sesi masih dibuka.
                  </span>
                </span>
              </label>
            </div>
          </div>

          {/* Sumber Daftar Peserta */}
          <div className="rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <h3 className="font-heading text-sm font-extrabold text-[#0A1F4D]">
              Daftar Peserta Wajib Absen
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  {
                    value: "active_members",
                    title: "Seluruh Anggota Aktif",
                    sub: `${activeMemberCount} anggota periode berjalan`,
                  },
                  {
                    value: "divisions",
                    title: "Pilih Divisi Tertentu",
                    sub: "Cocok untuk rapat internal divisi",
                  },
                  {
                    value: "manual",
                    title: "Daftar Peserta Manual",
                    sub: "Untuk tamu, panitia, atau calon penerima",
                  },
                ] as const
              ).map((src) => (
                <button
                  key={src.value}
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({ ...d, participantSource: src.value }))
                  }
                  className={`rounded-2xl border p-3.5 text-left transition-all ${draft.participantSource === src.value
                      ? "bg-[#F1F5FB] border-[#0B4FA3] ring-2 ring-[#0B4FA3]/15"
                      : "bg-white border-slate-200 hover:bg-slate-50"
                    }`}
                >
                  <p className="text-xs font-extrabold text-[#0A1F4D]">
                    {src.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{src.sub}</p>
                </button>
              ))}
            </div>

            {draft.participantSource === "divisions" && (
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 space-y-2">
                <p className="text-xs font-bold text-[#0A1F4D]">
                  Pilih Divisi yang Mengikuti Kegiatan:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {divisions.map((div) => {
                    const checked = draft.selectedDivisions.includes(div.name);
                    return (
                      <label
                        key={div.id}
                        className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-semibold text-[#0A1F4D] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setDraft((d) => ({
                              ...d,
                              selectedDivisions: e.target.checked
                                ? [...d.selectedDivisions, div.name]
                                : d.selectedDivisions.filter(
                                  (x) => x !== div.name
                                ),
                            }))
                          }
                          className="rounded accent-[#0B4FA3]"
                        />
                        {div.name}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {draft.participantSource === "manual" && (
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#0A1F4D]">
                    Tambah Cepat Banyak Nama (1 nama per baris, opsional format{" "}
                    <code>Nama | Kelompok/Divisi</code>)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <textarea
                      rows={3}
                      value={bulkManualText}
                      onChange={(e) => setBulkManualText(e.target.value)}
                      placeholder={"Ahmad Fauzan | Teknik Informatika\nNadia Putri | Tata Niaga"}
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#3B82F6]"
                    />
                    <button
                      type="button"
                      onClick={parseBulkManualNames}
                      className="rounded-xl bg-[#0B4FA3] px-4 py-2 text-xs font-bold text-white hover:bg-[#0A1F4D] shrink-0"
                    >
                      + Tambah Baris
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs font-bold text-[#0A1F4D]">
                    Daftar Manual ({draft.manualParticipants.length})
                  </span>
                  <button
                    type="button"
                    onClick={addManualParticipantRow}
                    className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-bold text-[#0B4FA3]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah 1 Baris
                  </button>
                </div>

                <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                  {draft.manualParticipants.map((p, idx) => (
                    <div
                      key={p.participantKey || idx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white p-2 rounded-xl border border-slate-200"
                    >
                      <input
                        type="text"
                        value={p.fullName}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            manualParticipants: d.manualParticipants.map((x, i) =>
                              i === idx ? { ...x, fullName: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Nama lengkap"
                        className="sm:col-span-5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={p.divisionName}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            manualParticipants: d.manualParticipants.map((x, i) =>
                              i === idx
                                ? { ...x, divisionName: e.target.value }
                                : x
                            ),
                          }))
                        }
                        placeholder="Divisi / Instansi"
                        className="sm:col-span-4 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={p.roleTitle}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            manualParticipants: d.manualParticipants.map((x, i) =>
                              i === idx ? { ...x, roleTitle: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Jabatan"
                        className="sm:col-span-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((d) => ({
                            ...d,
                            manualParticipants: d.manualParticipants.filter(
                              (_, i) => i !== idx
                            ),
                          }))
                        }
                        className="sm:col-span-1 text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg justify-self-end"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={saving}
              onClick={() => setModalMode(null)}
              className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full btn-genbi-glow px-6 py-2.5 text-xs sm:text-sm font-bold text-white disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Sesi Absensi"}
            </button>
          </div>
        </form>
      </AdminModal>

      {qrTarget && (
        <QrCodeModal
          open={true}
          title={qrTarget.title}
          subtitle={
            qrTarget.location
              ? `${formatDateId(qrTarget.eventDate)} • ${qrTarget.location}`
              : formatDateId(qrTarget.eventDate)
          }
          code={getAttendancePublicCode(qrTarget)}
          url={getPublicUrl(getAttendancePublicCode(qrTarget))}
          onClose={() => setQrTarget(null)}
        />
      )}

      <ConfirmDialog
        open={statusConfirm !== null}
        danger={statusConfirm?.nextStatus === "closed"}
        title={
          statusConfirm?.nextStatus === "closed"
            ? "Tutup Sesi Absensi?"
            : "Buka Sesi Absensi?"
        }
        message={
          statusConfirm?.nextStatus === "closed"
            ? `Peserta tidak lagi bisa mengisi absen pada "${statusConfirm?.session.title}".`
            : `Tautan & QR Code absensi untuk "${statusConfirm?.session.title}" akan aktif.`
        }
        confirmLabel={
          statusConfirm?.nextStatus === "closed" ? "Ya, Tutup" : "Ya, Buka"
        }
        loading={mutating}
        onConfirm={confirmStatusChange}
        onCancel={() => !mutating && setStatusConfirm(null)}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus Sesi Absensi?"
        message={`Menghapus "${deleteTarget?.title}" akan menghapus seluruh rekaman kehadiran dan riwayat perubahan pada sesi ini.`}
        confirmLabel="Hapus Permanen"
        loading={mutating}
        onConfirm={confirmDeleteSession}
        onCancel={() => !mutating && setDeleteTarget(null)}
      />
    </div>
  );
}

