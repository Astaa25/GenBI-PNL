"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  CopyPlus,
  ExternalLink,
  Lock,
  Pencil,
  Plus,
  QrCode,
  Search,
  Shuffle,
  Trash2,
  Unlock,
  Users,
  Vote,
} from "lucide-react";
import type {
  VoteItem,
  VoteNameInputMode,
  VoteOption,
  VoteSelectionMode,
  VoteStatus,
} from "@/lib/types";
import { evaluateVoteAvailability, getVotePublicCode } from "@/lib/vote-utils";
import { formatDateTimeId } from "@/lib/utils";
import {
  ActionToast,
  AdminModal,
  ConfirmDialog,
} from "@/components/admin/AdminDialog";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { QrCodeModal } from "@/components/admin/QrCodeModal";
import { DateTimeWibField } from "@/components/ui/TimeInput24";

function createUniqueId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

interface VoteDraft {
  title: string;
  description: string;
  coverImage: string;
  status: VoteStatus;
  selectionMode: VoteSelectionMode;
  maxSelections: number;
  nameInputMode: VoteNameInputMode;
  shuffleOptions: boolean;
  announceWinner: boolean;
  enableOpensAt: boolean;
  opensAt: string;
  enableClosesAt: boolean;
  closesAt: string;
  enableMaxRespondents: boolean;
  maxRespondents: number;
  options: VoteOption[];
}

function emptyVoteDraft(): VoteDraft {
  return {
    title: "",
    description: "",
    coverImage: "",
    status: "draft",
    selectionMode: "single",
    maxSelections: 2,
    nameInputMode: "free_flag_non_member",
    shuffleOptions: false,
    announceWinner: false,
    enableOpensAt: false,
    opensAt: "",
    enableClosesAt: false,
    closesAt: "",
    enableMaxRespondents: false,
    maxRespondents: 100,
    options: [
      { id: createUniqueId("vopt"), label: "", photoUrl: "", description: "", sortOrder: 0 },
      { id: createUniqueId("vopt"), label: "", photoUrl: "", description: "", sortOrder: 1 },
    ],
  };
}

function getDisplayVoteStatus(vote: VoteItem, validCount: number) {
  if (vote.status === "draft") {
    return {
      kind: "draft" as const,
      label: "Draf",
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
    };
  }
  const avail = evaluateVoteAvailability(vote, validCount);
  if (avail.reason === "not_opened") {
    return {
      kind: "scheduled" as const,
      label: "Terjadwal Buka",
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
  if (avail.reason === "limit_reached") {
    return {
      kind: "closed" as const,
      label: "Kuota Penuh",
      badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  return {
    kind: "open" as const,
    label: "Dipublikasikan • Dibuka",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
}

export function VotesManager({
  initialVotes,
  validCounts = {},
  flaggedCounts = {},
  storageMode = "local",
}: {
  initialVotes: VoteItem[];
  validCounts?: Record<string, number>;
  flaggedCounts?: Record<string, number>;
  storageMode?: "supabase" | "supabase_needs_migration" | "local";
}) {
  const router = useRouter();
  const [votes, setVotes] = useState<VoteItem[]>(initialVotes);
  const [counts, setCounts] = useState<Record<string, number>>(validCounts);
  const [flaggedMap] = useState<Record<string, number>>(flaggedCounts);
  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [editingVote, setEditingVote] = useState<VoteItem | null>(null);
  const [draft, setDraft] = useState<VoteDraft>(emptyVoteDraft());
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "draft" | "closed">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrTarget, setQrTarget] = useState<VoteItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VoteItem | null>(null);
  const [statusConfirm, setStatusConfirm] = useState<{
    vote: VoteItem;
    nextStatus: VoteStatus;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [mutatingStatus, setMutatingStatus] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const migrationMissing = storageMode === "supabase_needs_migration";

  const filteredVotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return votes.filter((v) => {
      const disp = getDisplayVoteStatus(v, counts[v.id] ?? 0);
      if (statusFilter === "open" && disp.kind !== "open" && disp.kind !== "scheduled") return false;
      if (statusFilter === "draft" && disp.kind !== "draft") return false;
      if (statusFilter === "closed" && disp.kind !== "closed") return false;
      if (!q) return true;
      const code = getVotePublicCode(v).toLowerCase();
      return (
        v.title.toLowerCase().includes(q) ||
        (v.description ?? "").toLowerCase().includes(q) ||
        code.includes(q)
      );
    });
  }, [votes, counts, statusFilter, searchQuery]);

  function getPublicUrl(code: string): string {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://genbipnl.my.id";
    return `${origin}/vote/${code}`;
  }

  async function copyVoteLink(vote: VoteItem) {
    const code = getVotePublicCode(vote);
    if (!code) {
      setToast({
        type: "err",
        text: "Publikasikan sesi voting terlebih dahulu untuk membuat kode tautan unik.",
      });
      return;
    }
    const url = getPublicUrl(code);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(vote.id);
      setToast({ type: "ok", text: `Link voting tersalin: ${url}` });
      window.setTimeout(() => setCopiedId((prev) => (prev === vote.id ? null : prev)), 2200);
    } catch {
      setToast({ type: "err", text: `Gagal menyalin. Link: ${url}` });
    }
  }

  function openAdd() {
    setEditingVote(null);
    setDraft(emptyVoteDraft());
    setModalMode("add");
  }

  function openEdit(vote: VoteItem) {
    setEditingVote(vote);
    setDraft({
      title: vote.title,
      description: vote.description ?? "",
      coverImage: vote.coverImage ?? "",
      status: vote.status,
      selectionMode: vote.selectionMode,
      maxSelections: Math.max(2, vote.maxSelections || 2),
      nameInputMode: vote.nameInputMode,
      shuffleOptions: vote.shuffleOptions,
      announceWinner: vote.announceWinner,
      enableOpensAt: Boolean(vote.opensAt),
      opensAt: vote.opensAt ?? "",
      enableClosesAt: Boolean(vote.closesAt),
      closesAt: vote.closesAt ?? "",
      enableMaxRespondents: Boolean(vote.maxRespondents),
      maxRespondents: vote.maxRespondents ?? 100,
      options: structuredClone(vote.options),
    });
    setModalMode("edit");
  }

  function addOption() {
    setDraft((d) => ({
      ...d,
      options: [
        ...d.options,
        {
          id: createUniqueId("vopt"),
          label: "",
          photoUrl: "",
          description: "",
          sortOrder: d.options.length,
        },
      ],
    }));
  }

  function removeOption(id: string) {
    if (draft.options.length <= 2) {
      setToast({ type: "err", text: "Minimal harus ada 2 opsi pilihan." });
      return;
    }
    setDraft((d) => ({
      ...d,
      options: d.options
        .filter((o) => o.id !== id)
        .map((o, idx) => ({ ...o, sortOrder: idx })),
    }));
  }

  function moveOption(idx: number, dir: -1 | 1) {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= draft.options.length) return;
    setDraft((d) => {
      const next = [...d.options];
      [next[idx], next[nextIdx]] = [next[nextIdx], next[idx]];
      return {
        ...d,
        options: next.map((o, i) => ({ ...o, sortOrder: i })),
      };
    });
  }

  function updateOption(id: string, updates: Partial<VoteOption>) {
    setDraft((d) => ({
      ...d,
      options: d.options.map((o) => (o.id === id ? { ...o, ...updates } : o)),
    }));
  }

  async function saveVote(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.title.trim()) {
      setToast({ type: "err", text: "Judul sesi voting wajib diisi." });
      return;
    }
    const nonEmptyOptions = draft.options.filter((o) => o.label.trim() !== "");
    if (nonEmptyOptions.length < 2) {
      setToast({
        type: "err",
        text: "Isi minimal 2 nama opsi pilihan sebelum menyimpan.",
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...(modalMode === "edit" && editingVote ? { id: editingVote.id } : {}),
        title: draft.title.trim(),
        description: draft.description.trim(),
        coverImage: draft.coverImage.trim(),
        status: draft.status,
        selectionMode: draft.selectionMode,
        maxSelections:
          draft.selectionMode === "single" ? 1 : draft.maxSelections,
        nameInputMode: draft.nameInputMode,
        shuffleOptions: draft.shuffleOptions,
        announceWinner: draft.announceWinner,
        opensAt: draft.enableOpensAt ? draft.opensAt : "",
        closesAt: draft.enableClosesAt ? draft.closesAt : "",
        maxRespondents: draft.enableMaxRespondents ? draft.maxRespondents : null,
        options: nonEmptyOptions.map((o, idx) => ({
          ...o,
          label: o.label.trim(),
          photoUrl: o.photoUrl?.trim() ?? "",
          description: o.description?.trim() ?? "",
          sortOrder: idx,
        })),
      };

      const res = await fetch("/api/admin/votes", {
        method: modalMode === "edit" ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error || "Gagal menyimpan voting." });
        return;
      }

      const saved = json.data as VoteItem;
      setVotes((prev) =>
        modalMode === "edit"
          ? prev.map((v) => (v.id === saved.id ? saved : v))
          : [saved, ...prev]
      );
      setModalMode(null);
      setToast({
        type: "ok",
        text:
          modalMode === "edit"
            ? "Perubahan sesi voting berhasil disimpan."
            : "Sesi voting baru berhasil dibuat!",
      });
      router.refresh();
    } catch {
      setToast({ type: "err", text: "Gagal terhubung ke server." });
    } finally {
      setSaving(false);
    }
  }

  async function duplicateVote(vote: VoteItem) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `${vote.title} (Salinan)`,
          description: vote.description ?? "",
          coverImage: vote.coverImage ?? "",
          status: "draft",
          selectionMode: vote.selectionMode,
          maxSelections: vote.maxSelections,
          nameInputMode: vote.nameInputMode,
          shuffleOptions: vote.shuffleOptions,
          announceWinner: vote.announceWinner,
          opensAt: vote.opensAt ?? "",
          closesAt: vote.closesAt ?? "",
          maxRespondents: vote.maxRespondents ?? null,
          options: vote.options.map((o, idx) => ({
            ...o,
            id: createUniqueId("vopt"),
            sortOrder: idx,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error || "Gagal menduplikat voting." });
        return;
      }
      const created = json.data as VoteItem;
      setVotes((prev) => [created, ...prev]);
      setToast({ type: "ok", text: `Voting diduplikat sebagai draf: "${created.title}".` });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function confirmStatusChange() {
    if (!statusConfirm) return;
    setMutatingStatus(true);
    try {
      const res = await fetch("/api/admin/votes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: statusConfirm.vote.id,
          status: statusConfirm.nextStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error || "Gagal mengubah status voting." });
        return;
      }
      const updated = json.data as VoteItem;
      setVotes((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
      setStatusConfirm(null);
      setToast({
        type: "ok",
        text:
          statusConfirm.nextStatus === "published"
            ? `Voting dibuka! Link unik: /vote/${getVotePublicCode(updated)}`
            : "Sesi voting berhasil ditutup.",
      });
      router.refresh();
    } finally {
      setMutatingStatus(false);
    }
  }

  async function confirmDeleteVote() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/votes?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        setToast({ type: "err", text: json.error || "Gagal menghapus voting." });
        return;
      }
      setVotes((prev) => prev.filter((v) => v.id !== deleteTarget.id));
      setCounts((prev) => {
        const next = { ...prev };
        delete next[deleteTarget.id];
        return next;
      });
      setDeleteTarget(null);
      setToast({ type: "ok", text: "Sesi voting dan seluruh suaranya berhasil dihapus." });
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <ActionToast notice={toast} onClose={closeToast} />

      {migrationMissing && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-bold">Tabel Voting Supabase Belum Dijalankan</p>
            <p className="mt-0.5">
              Jalankan migrasi{" "}
              <code className="font-mono bg-amber-100 px-1.5 py-0.5 rounded">
                supabase/migrations/20261204_votes_system.sql
              </code>{" "}
              di SQL Editor Supabase agar data voting tersimpan ke database cloud.
            </p>
          </div>
        </div>
      )}

      {/* Header Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul atau kode voting..."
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
                className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                  statusFilter === tab.value
                    ? "bg-[#0B4FA3] text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openAdd}
          disabled={migrationMissing}
          className="tap-scale inline-flex items-center justify-center gap-2 rounded-full btn-genbi-glow px-5 py-2.5 text-xs sm:text-sm font-bold text-white disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Buat Sesi Voting
        </button>
      </div>

      {/* Daftar Sesi Voting */}
      {filteredVotes.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Vote className="h-10 w-10 mx-auto text-slate-300 mb-3" />
          <p className="font-heading text-base font-bold text-[#0A1F4D]">
            Belum ada sesi voting yang cocok
          </p>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Klik &ldquo;Buat Sesi Voting&rdquo; untuk memulai pemilihan ketua, program, atau jajak pendapat baru.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredVotes.map((vote) => {
            const validCount = counts[vote.id] ?? 0;
            const flaggedCount = flaggedMap[vote.id] ?? 0;
            const disp = getDisplayVoteStatus(vote, validCount);
            const code = getVotePublicCode(vote);

            return (
              <div
                key={vote.id}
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
                      {code && (
                        <span className="rounded-full bg-[#F1F5FB] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0B4FA3]">
                          /{code}
                        </span>
                      )}
                      {flaggedCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                          <AlertTriangle className="h-3 w-3" />
                          {flaggedCount} perlu ditinjau
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {vote.options.length} Opsi &bull;{" "}
                      {vote.selectionMode === "multiple"
                        ? `Maks ${vote.maxSelections} pilih`
                        : "Pilih 1"}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-heading text-base sm:text-lg font-extrabold text-[#0A1F4D]">
                      {vote.title}
                    </h3>
                    {vote.description && (
                      <p className="mt-1 text-xs sm:text-sm text-slate-600 line-clamp-2">
                        {vote.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-bold text-[#0A1F4D]">
                      <Users className="h-3.5 w-3.5 text-[#0B4FA3]" />
                      {validCount}
                      {vote.maxRespondents ? ` / ${vote.maxRespondents}` : ""} suara sah
                    </span>
                    {vote.closesAt && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
                        <CalendarClock className="h-3.5 w-3.5" />
                        Tutup: {formatDateTimeId(vote.closesAt)} WIB
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      href={`/admin/votes/${vote.id}/results`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0A1F4D] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#0B4FA3] transition-colors"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      Hasil ({validCount})
                    </Link>

                    {code && (
                      <>
                        <button
                          type="button"
                          onClick={() => copyVoteLink(vote)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3 py-1.5 text-xs font-bold text-[#0B4FA3] hover:bg-blue-100 transition-colors"
                        >
                          {copiedId === vote.id ? (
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
                          onClick={() => setQrTarget(vote)}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          QR Code
                        </button>
                        {vote.status !== "draft" && (
                          <Link
                            href={`/vote/${code}`}
                            target="_blank"
                            aria-label="Buka halaman publik voting"
                            className="inline-flex items-center rounded-full bg-slate-100 p-1.5 text-slate-600 hover:text-[#0B4FA3]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {vote.status === "published" ? (
                      <button
                        type="button"
                        onClick={() =>
                          setStatusConfirm({ vote, nextStatus: "closed" })
                        }
                        title="Tutup voting sekarang"
                        className="rounded-lg p-1.5 text-amber-700 hover:bg-amber-50"
                      >
                        <Lock className="h-4 w-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setStatusConfirm({ vote, nextStatus: "published" })
                        }
                        title="Buka / publikasikan voting"
                        className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-50"
                      >
                        <Unlock className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => duplicateVote(vote)}
                      disabled={saving}
                      title="Duplikat sebagai draf"
                      className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                    >
                      <CopyPlus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(vote)}
                      title="Edit sesi voting"
                      className="rounded-lg p-1.5 text-[#0B4FA3] hover:bg-blue-50"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(vote)}
                      title="Hapus voting"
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

      {/* Modal Tambah / Edit Voting */}
      <AdminModal
        open={modalMode !== null}
        title={
          modalMode === "edit" ? "Edit Sesi Voting" : "Buat Sesi Voting Baru"
        }
        subtitle="Hasil suara bersifat rahasia dan hanya dapat diakses oleh Super Admin (BPH)."
        maxWidthClass="max-w-4xl"
        onClose={() => !saving && setModalMode(null)}
      >
        <form onSubmit={saveVote} className="space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
                Judul Sesi Voting <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={draft.title}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, title: e.target.value }))
                }
                placeholder="cth. Pemilihan Ketua Umum GenBI PNL Periode 2026/2027"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B82F6]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A1F4D] mb-1">
                Deskripsi &amp; Panduan Singkat
              </label>
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, description: e.target.value }))
                }
                placeholder="Jelaskan mekanisme atau informasi penting sebelum memilih..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B82F6] resize-y"
              />
            </div>

            <ImageUploadField
              label="Gambar Sampul (Opsional)"
              value={draft.coverImage}
              onChange={(url) => setDraft((d) => ({ ...d, coverImage: url }))}
            />
          </div>

          {/* Aturan & Jadwal */}
          <div className="rounded-2xl bg-[#F1F5FB] p-4 sm:p-5 border border-[#0B4FA3]/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Status &amp; Aturan Voting
              </h3>
              <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 gap-1">
                {(
                  [
                    { value: "draft", label: "Draf" },
                    { value: "published", label: "Dipublikasikan" },
                    { value: "closed", label: "Ditutup" },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({ ...d, status: s.value }))
                    }
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors ${
                      draft.status === s.value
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-white p-3.5 border border-slate-200 space-y-2">
                <label className="block text-xs font-bold text-[#0A1F4D]">
                  Mode Pilihan
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({ ...d, selectionMode: "single" }))
                    }
                    className={`flex-1 rounded-lg py-2 text-xs font-bold border transition-colors ${
                      draft.selectionMode === "single"
                        ? "bg-[#0B4FA3] text-white border-[#0B4FA3]"
                        : "bg-slate-50 text-slate-600 border-slate-200"
                    }`}
                  >
                    Pilih 1 Opsi
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({ ...d, selectionMode: "multiple" }))
                    }
                    className={`flex-1 rounded-lg py-2 text-xs font-bold border transition-colors ${
                      draft.selectionMode === "multiple"
                        ? "bg-[#0B4FA3] text-white border-[#0B4FA3]"
                        : "bg-slate-50 text-slate-600 border-slate-200"
                    }`}
                  >
                    Pilih Banyak
                  </button>
                </div>
                {draft.selectionMode === "multiple" && (
                  <div className="pt-1">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Maksimal Pilihan per Peserta
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={Math.max(2, draft.options.length)}
                      value={draft.maxSelections}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          maxSelections: Number(e.target.value) || 2,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                    />
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-white p-3.5 border border-slate-200 space-y-2">
                <label className="block text-xs font-bold text-[#0A1F4D]">
                  Validasi Nama Pemilih (Daftar Anggota Aktif)
                </label>
                <select
                  value={draft.nameInputMode}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      nameInputMode: e.target.value as VoteNameInputMode,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-[#0A1F4D] bg-white"
                >
                  <option value="free">
                    Input bebas (tanpa penanda non-anggota)
                  </option>
                  <option value="free_flag_non_member">
                    Bebas + saran anggota (beri penanda jika bukan anggota)
                  </option>
                  <option value="member_required">
                    Wajib pilih dari daftar anggota aktif GenBI PNL
                  </option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  Jadwal Waktu Buka (WIB)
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
                      setDraft((d) => ({ ...d, enableClosesAt: e.target.checked }))
                    }
                    className="rounded accent-[#0B4FA3]"
                  />
                  Jadwal Waktu Tutup (WIB)
                </label>
                {draft.enableClosesAt && (
                  <DateTimeWibField
                    value={draft.closesAt}
                    onChange={(iso) =>
                      setDraft((d) => ({ ...d, closesAt: iso }))
                    }
                    defaultTime="23:59"
                  />
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-white p-3 border border-slate-200 space-y-2">
                <label className="flex items-center gap-2 text-xs font-bold text-[#0A1F4D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.enableMaxRespondents}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        enableMaxRespondents: e.target.checked,
                      }))
                    }
                    className="rounded accent-[#0B4FA3]"
                  />
                  Batasi Kuota Responden
                </label>
                {draft.enableMaxRespondents && (
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    value={draft.maxRespondents}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        maxRespondents: Number(e.target.value) || 50,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                )}
              </div>

              <label className="rounded-xl bg-white p-3 border border-slate-200 flex items-start gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.shuffleOptions}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, shuffleOptions: e.target.checked }))
                  }
                  className="mt-0.5 rounded accent-[#0B4FA3]"
                />
                <span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#0A1F4D]">
                    <Shuffle className="h-3.5 w-3.5 text-[#0B4FA3]" />
                    Acak Urutan Opsi
                  </span>
                  <span className="block text-[11px] font-normal text-slate-500">
                    Mengurangi bias urutan kandidat tiap pengunjung.
                  </span>
                </span>
              </label>

              <label className="rounded-xl bg-white p-3 border border-slate-200 flex items-start gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.announceWinner}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, announceWinner: e.target.checked }))
                  }
                  className="mt-0.5 rounded accent-[#0B4FA3]"
                />
                <span>
                  <span className="font-bold text-[#0A1F4D]">
                    Umumkan Pemenang
                  </span>
                  <span className="block text-[11px] font-normal text-slate-500">
                    Tampilkan nama pemenang saja setelah voting ditutup (tanpa angka suara).
                  </span>
                </span>
              </label>
            </div>
          </div>

          {/* Daftar Opsi Kandidat */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm font-extrabold text-[#0A1F4D]">
                Daftar Kandidat / Opsi Pilihan ({draft.options.length})
              </h3>
              <button
                type="button"
                onClick={addOption}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] px-3.5 py-1.5 text-xs font-bold text-[#0B4FA3] hover:bg-blue-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Opsi
              </button>
            </div>

            <div className="space-y-3">
              {draft.options.map((opt, idx) => (
                <div
                  key={opt.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full bg-[#0A1F4D] px-2.5 py-0.5 text-[11px] font-bold text-white">
                      Opsi #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveOption(idx, -1)}
                        className="rounded-lg p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === draft.options.length - 1}
                        onClick={() => moveOption(idx, 1)}
                        className="rounded-lg p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeOption(opt.id)}
                        className="rounded-lg p-1 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#0A1F4D] mb-1">
                        Nama / Label Pilihan <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={opt.label}
                        onChange={(e) =>
                          updateOption(opt.id, { label: e.target.value })
                        }
                        placeholder="cth. Kandidat 01 — Nama Ketua / Nama Opsi"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#3B82F6]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#0A1F4D] mb-1">
                        Deskripsi Singkat (Opsional)
                      </label>
                      <input
                        type="text"
                        value={opt.description ?? ""}
                        onChange={(e) =>
                          updateOption(opt.id, { description: e.target.value })
                        }
                        placeholder="Visi singkat / keterangan opsi..."
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#3B82F6]"
                      />
                    </div>
                  </div>

                  <ImageUploadField
                    label="Foto Opsi / Kandidat (Opsional)"
                    value={opt.photoUrl ?? ""}
                    recommendedSize="800 × 800 px (Persegi) • Opsional"
                    onChange={(url) => updateOption(opt.id, { photoUrl: url })}
                  />
                </div>
              ))}
            </div>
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
              {saving ? "Menyimpan..." : "Simpan Sesi Voting"}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* QR Code Modal */}
      {qrTarget && (
        <QrCodeModal
          open={true}
          title={qrTarget.title}
          subtitle="Pindai QR ini untuk membuka halaman pemungutan suara GenBI PNL."
          code={getVotePublicCode(qrTarget)}
          url={getPublicUrl(getVotePublicCode(qrTarget))}
          onClose={() => setQrTarget(null)}
        />
      )}

      {/* Konfirmasi Tutup / Buka Kembali */}
      <ConfirmDialog
        open={statusConfirm !== null}
        danger={statusConfirm?.nextStatus === "closed"}
        title={
          statusConfirm?.nextStatus === "closed"
            ? "Tutup Sesi Voting Sekarang?"
            : "Buka / Publikasikan Voting?"
        }
        message={
          statusConfirm?.nextStatus === "closed"
            ? `Peserta tidak akan dapat mengirim suara baru ke "${statusConfirm?.vote.title}" setelah ditutup.`
            : `Tautan unik untuk "${statusConfirm?.vote.title}" akan aktif dan dapat menerima suara peserta.`
        }
        confirmLabel={
          statusConfirm?.nextStatus === "closed"
            ? "Ya, Tutup Voting"
            : "Ya, Publikasikan"
        }
        loading={mutatingStatus}
        onConfirm={confirmStatusChange}
        onCancel={() => !mutatingStatus && setStatusConfirm(null)}
      />

      {/* Konfirmasi Hapus Permanen Voting */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Hapus Sesi Voting?"
        message={`Menghapus "${deleteTarget?.title}" akan menghapus seluruh data kandidat dan suara yang tercatat secara permanen.`}
        confirmLabel="Hapus Permanen"
        loading={deleting}
        onConfirm={confirmDeleteVote}
        onCancel={() => !deleting && setDeleteTarget(null)}
      />
    </div>
  );
}

