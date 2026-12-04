"use client";

import { useMemo, useState } from "react";
import { Plus, RotateCcw, Save, Search, UserPlus } from "lucide-react";
import { ATTENDANCE_SPREADSHEET_COLORS } from "@/lib/attendance-utils";
import type { AttendanceSessionCellState } from "@/lib/cms/attendance-store";
import type { AttendanceSession, AttendanceStatus } from "@/lib/types";
import { formatDateId } from "@/lib/utils";
import { AdminModal } from "@/components/admin/AdminDialog";

export type BatchActionValue = AttendanceStatus | "belum" | "tidak_ada";

export interface BatchRosterRow {
  participantKey: string;
  memberId?: string;
  fullName: string;
  divisionName: string;
  roleTitle: string;
  sortOrder: number;
  initialAction: BatchActionValue;
  initialNotes: string;
}

interface RowDraftState extends BatchRosterRow {
  action: BatchActionValue;
  notes: string;
}

function normalizeStartAction(
  st?: AttendanceSessionCellState
): BatchActionValue {
  if (!st || st === "non_batch" || st === "tidak_ada") return "tidak_ada";
  return st;
}

function isDraftDirty(r: RowDraftState): boolean {
  const cleanCurNotes =
    r.action === "hadir" || r.action === "belum" || r.action === "tidak_ada"
      ? ""
      : r.notes.trim();
  const cleanInitNotes =
    r.initialAction === "hadir" ||
    r.initialAction === "belum" ||
    r.initialAction === "tidak_ada"
      ? ""
      : r.initialNotes.trim();
  return r.action !== r.initialAction || cleanCurNotes !== cleanInitNotes;
}

function BatchRosterContent({
  sessions,
  sessionId,
  onSelectSession,
  initialRows,
  queryParamsString,
  onSaved,
  onError,
  onClose,
}: {
  sessions: AttendanceSession[];
  sessionId: string;
  onSelectSession?: (nextSessionId: string) => void;
  initialRows: BatchRosterRow[];
  queryParamsString?: string;
  onSaved: (payload: {
    sessionId: string;
    updatedCount: number;
    sessions?: AttendanceSession[];
    membersRecap?: unknown[];
    activeMembers?: unknown[];
  }) => void;
  onError: (message: string) => void;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<RowDraftState[]>(() =>
    initialRows.map((r) => ({
      ...r,
      action: r.initialAction,
      notes: r.initialNotes,
    }))
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [divisionFilter, setDivisionFilter] = useState("all");
  const [saving, setSaving] = useState(false);

  // Tambah nama manual baru di luar daftar anggota
  const [customName, setCustomName] = useState("");
  const [customDiv, setCustomDiv] = useState("Peserta Umum");

  const divisions = useMemo(
    () =>
      Array.from(
        new Set(rows.map((r) => r.divisionName).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, "id")),
    [rows]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      if (divisionFilter !== "all" && r.divisionName !== divisionFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.fullName.toLowerCase().includes(q) ||
        r.divisionName.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q)
      );
    });
  }, [rows, searchQuery, divisionFilter]);

  const dirtyRows = useMemo(
    () => rows.filter(isDraftDirty),
    [rows]
  );

  function setRowAction(key: string, action: BatchActionValue) {
    setRows((prev) =>
      prev.map((r) => (r.participantKey === key ? { ...r, action } : r))
    );
  }

  function setRowNotes(key: string, notes: string) {
    setRows((prev) =>
      prev.map((r) => (r.participantKey === key ? { ...r, notes } : r))
    );
  }

  function applyBulkToFiltered(mode: "all_hadir" | "blank_to_alpa" | "reset") {
    if (mode === "reset") {
      setRows((prev) =>
        prev.map((r) => ({
          ...r,
          action: r.initialAction,
          notes: r.initialNotes,
        }))
      );
      return;
    }

    const visibleKeys = new Set(filteredRows.map((r) => r.participantKey));
    setRows((prev) =>
      prev.map((r) => {
        if (!visibleKeys.has(r.participantKey)) return r;
        if (mode === "all_hadir") {
          return { ...r, action: "hadir" };
        }
        if (r.action === "belum" || r.action === "tidak_ada") {
          return {
            ...r,
            action: "alpa",
            notes: r.notes || "Tanpa keterangan",
          };
        }
        return r;
      })
    );
  }

  function addCustomParticipant() {
    const clean = customName.trim();
    if (clean.length < 2) {
      onError("Nama peserta minimal 2 karakter.");
      return;
    }
    const norm = clean.toLowerCase().replace(/\s+/g, " ");
    if (rows.some((r) => r.fullName.trim().toLowerCase() === norm)) {
      onError(`Nama "${clean}" sudah ada di dalam daftar.`);
      return;
    }
    const newKey = `manual:${norm}-${Date.now().toString(36)}`;
    const nextOrder = rows.length + 1;
    setRows((prev) => [
      ...prev,
      {
        participantKey: newKey,
        fullName: clean,
        divisionName: customDiv.trim() || "Peserta Umum",
        roleTitle: "Peserta",
        sortOrder: nextOrder,
        initialAction: "tidak_ada",
        initialNotes: "",
        action: "hadir",
        notes: "",
      },
    ]);
    setCustomName("");
  }

  async function handleSubmit() {
    if (dirtyRows.length === 0) {
      onClose();
      return;
    }

    setSaving(true);
    try {
      const qs = queryParamsString ? `?${queryParamsString}` : "";
      const res = await fetch(`/api/admin/attendance/recap${qs}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          updates: dirtyRows.map((r) => ({
            participantKey: r.participantKey,
            memberId: r.memberId,
            fullName: r.fullName,
            divisionName: r.divisionName,
            roleTitle: r.roleTitle,
            sortOrder: r.sortOrder,
            action: r.action,
            notes:
              r.action === "hadir" || r.action === "belum" || r.action === "tidak_ada"
                ? ""
                : r.notes.trim(),
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onError(json.error || "Gagal menyimpan pengisian absensi manual.");
        return;
      }

      onSaved({
        sessionId,
        updatedCount: json.updatedCount ?? dirtyRows.length,
        sessions: json.sessions,
        membersRecap: json.membersRecap,
        activeMembers: json.activeMembers,
      });
    } catch {
      onError("Terjadi gangguan koneksi saat menyimpan data absensi.");
    } finally {
      setSaving(false);
    }
  }

  const actionButtons: Array<{
    value: BatchActionValue;
    short: string;
    bg: string;
    text: string;
  }> = [
    {
      value: "hadir",
      short: "H",
      bg: ATTENDANCE_SPREADSHEET_COLORS.hadir.bg,
      text: ATTENDANCE_SPREADSHEET_COLORS.hadir.text,
    },
    {
      value: "sakit",
      short: "S",
      bg: ATTENDANCE_SPREADSHEET_COLORS.sakit.bg,
      text: ATTENDANCE_SPREADSHEET_COLORS.sakit.text,
    },
    {
      value: "izin",
      short: "I",
      bg: ATTENDANCE_SPREADSHEET_COLORS.izin.bg,
      text: ATTENDANCE_SPREADSHEET_COLORS.izin.text,
    },
    {
      value: "alpa",
      short: "A",
      bg: ATTENDANCE_SPREADSHEET_COLORS.alpa.bg,
      text: ATTENDANCE_SPREADSHEET_COLORS.alpa.text,
    },
    {
      value: "tidak_ada",
      short: "-",
      bg: ATTENDANCE_SPREADSHEET_COLORS.tidak_ada.bg,
      text: ATTENDANCE_SPREADSHEET_COLORS.tidak_ada.text,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Pilih Sesi & Filter */}
      <div className="rounded-2xl bg-[#F1F5FB] p-3.5 border border-[#0B4FA3]/10 space-y-3">
        {sessions.length > 1 && onSelectSession && (
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#0A1F4D] mb-1">
              Pilih Kolom Agenda / Sesi yang Diisi
            </label>
            <select
              value={sessionId}
              disabled={saving}
              onChange={(e) => onSelectSession(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-[#0A1F4D]"
            >
              {sessions.map((s, idx) => (
                <option key={s.id} value={s.id}>
                  {s.agendaCode || s.code || `S${idx + 1}`} •{" "}
                  {formatDateId(s.eventDate)} — {s.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama anggota..."
                className="rounded-xl border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[#3B82F6] w-44 sm:w-56"
              />
            </div>

            <select
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0A1F4D]"
            >
              <option value="all">Semua Divisi</option>
              {divisions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyBulkToFiltered("all_hadir")}
              className="rounded-full px-3 py-1 text-[11px] font-extrabold border border-[#6AA84F]/50 hover:brightness-95"
              style={{
                backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.hadir.bg,
                color: ATTENDANCE_SPREADSHEET_COLORS.hadir.text,
              }}
            >
              Semua Hadir (H)
            </button>
            <button
              type="button"
              onClick={() => applyBulkToFiltered("blank_to_alpa")}
              className="rounded-full px-3 py-1 text-[11px] font-extrabold hover:brightness-95"
              style={{
                backgroundColor: ATTENDANCE_SPREADSHEET_COLORS.alpa.bg,
                color: ATTENDANCE_SPREADSHEET_COLORS.alpa.text,
              }}
            >
              Yang Kosong → Alpa (A)
            </button>
            {dirtyRows.length > 0 && (
              <button
                type="button"
                onClick={() => applyBulkToFiltered("reset")}
                className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 px-3 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabel Pengisian Daftar Semua Anggota & Keterangan */}
      <div className="max-h-[50vh] overflow-y-auto rounded-2xl border border-slate-200">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="sticky top-0 z-10 bg-[#0A1F4D] text-white text-[11px] uppercase">
            <tr>
              <th className="px-3 py-2.5 w-10 text-center">No</th>
              <th className="px-3 py-2.5 min-w-[190px]">Daftar Nama Anggota</th>
              <th className="px-3 py-2.5 text-center w-[210px]">
                Pilih (H / S / I / A / Tidak ada)
              </th>
              <th className="px-3 py-2.5 min-w-[180px]">Keterangan / Catatan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRows.map((row, idx) => {
              const isChanged = isDraftDirty(row);
              const notesEnabled =
                row.action === "sakit" ||
                row.action === "izin" ||
                row.action === "alpa";

              return (
                <tr
                  key={row.participantKey}
                  className={isChanged ? "bg-sky-50/70" : "bg-white hover:bg-slate-50/60"}
                >
                  <td className="px-3 py-2 text-center font-semibold text-slate-500 tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="px-3 py-2">
                    <p className="font-bold text-[#0A1F4D] leading-tight">
                      {row.fullName}
                    </p>
                    <p className="text-[10px] text-slate-500">{row.divisionName}</p>
                  </td>
                  <td className="px-2 py-2">
                    <div className="flex items-center justify-center gap-1">
                      {actionButtons.map((btn) => {
                        const active = row.action === btn.value;
                        return (
                          <button
                            key={btn.value}
                            type="button"
                            onClick={() => setRowAction(row.participantKey, btn.value)}
                            title={
                              btn.value === "tidak_ada"
                                ? "Tidak ada / Tidak ikut sesi"
                                : btn.value
                            }
                            className={`h-7 w-8 rounded-lg font-extrabold text-[11px] transition-all border ${
                              active
                                ? "ring-2 ring-[#0A1F4D] border-[#0A1F4D] scale-105 shadow-sm"
                                : "border-slate-200 opacity-55 hover:opacity-100"
                            }`}
                            style={{
                              backgroundColor: btn.bg,
                              color: btn.text,
                            }}
                          >
                            {btn.short}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      maxLength={200}
                      disabled={!notesEnabled}
                      value={notesEnabled ? row.notes : ""}
                      onChange={(e) => setRowNotes(row.participantKey, e.target.value)}
                      placeholder={
                        row.action === "hadir"
                          ? "Hadir (100%)"
                          : row.action === "tidak_ada"
                            ? "Tidak ada (-)"
                            : "Isi keterangan (opsional)..."
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#3B82F6] disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Tambah Peserta Baru di Luar Daftar Anggota */}
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-3 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0A1F4D]">
          <UserPlus className="h-3.5 w-3.5 text-[#0B4FA3]" />
          Tambah Nama Manual:
        </span>
        <input
          type="text"
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
          placeholder="Nama lengkap peserta tambahan..."
          className="flex-1 min-w-[180px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#3B82F6]"
        />
        <input
          type="text"
          value={customDiv}
          onChange={(e) => setCustomDiv(e.target.value)}
          placeholder="Divisi / Keterangan"
          className="w-40 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#3B82F6]"
        />
        <button
          type="button"
          onClick={addCustomParticipant}
          className="inline-flex items-center gap-1 rounded-xl bg-[#0B4FA3] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0A1F4D]"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambahkan
        </button>
      </div>

      {/* Footer Save */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <p className="text-xs text-slate-600">
          <span className="font-bold text-[#0A1F4D]">{dirtyRows.length}</span>{" "}
          baris berubah siap disimpan (audit log &amp; skor otomatis diperbarui).
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 rounded-full btn-genbi-glow px-5 py-2 text-xs font-bold text-white disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving
              ? "Menyimpan..."
              : dirtyRows.length > 0
                ? `Simpan Semua Perubahan (${dirtyRows.length})`
                : "Selesai"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SuperAdminBatchRosterModal({
  open,
  sessions,
  selectedSessionId,
  onSelectSession,
  getInitialRows,
  queryParamsString,
  onSaved,
  onError,
  onClose,
}: {
  open: boolean;
  sessions: AttendanceSession[];
  selectedSessionId: string;
  onSelectSession?: (nextSessionId: string) => void;
  getInitialRows: (sessionId: string) => BatchRosterRow[];
  queryParamsString?: string;
  onSaved: (payload: {
    sessionId: string;
    updatedCount: number;
    sessions?: AttendanceSession[];
    membersRecap?: unknown[];
    activeMembers?: unknown[];
  }) => void;
  onError: (message: string) => void;
  onClose: () => void;
}) {
  const activeSession = sessions.find((s) => s.id === selectedSessionId) ?? sessions[0];
  const activeId = activeSession?.id ?? selectedSessionId;
  const rows = open && activeId ? getInitialRows(activeId) : [];

  return (
    <AdminModal
      open={open && Boolean(activeId)}
      title={`Isi Manual Daftar Anggota & Keterangan${
        activeSession
          ? ` — ${activeSession.agendaCode || activeSession.code || ""}`
          : ""
      }`}
      subtitle={
        activeSession
          ? `${activeSession.title} (${formatDateId(activeSession.eventDate)})`
          : "Khusus Super Admin (BPH)"
      }
      maxWidthClass="max-w-5xl"
      onClose={onClose}
    >
      {open && activeId && (
        <BatchRosterContent
          key={activeId}
          sessions={sessions}
          sessionId={activeId}
          onSelectSession={onSelectSession}
          initialRows={rows}
          queryParamsString={queryParamsString}
          onSaved={onSaved}
          onError={onError}
          onClose={onClose}
        />
      )}
    </AdminModal>
  );
}

export { normalizeStartAction };
