"use client";

import { useCallback, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import type { Division, Member, MemberPeriodConfig, PagesSettings } from "@/lib/types";
import { getInitials, sortMembersByHierarchy } from "@/lib/utils";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { ActionToast, AdminModal, ConfirmDialog } from "@/components/admin/AdminDialog";

function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function MembersManager({
  initialMembers,
  divisions,
  initialPages,
}: {
  initialMembers: Member[];
  divisions: Division[];
  initialPages: PagesSettings;
}) {
  const router = useRouter();
  const [members, setMembers] = useState(initialMembers);
  const [periods, setPeriods] = useState<MemberPeriodConfig[]>(
    initialPages.pengurus.memberPeriods
  );
  const [editing, setEditing] = useState<Partial<Member> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);
  const [periodFilter, setPeriodFilter] = useState<string>("all");
  const [divisionFilter, setDivisionFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [savingPeriods, setSavingPeriods] = useState(false);
  const [periodSavedMsg, setPeriodSavedMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const activePeriod = useMemo(
    () => periods.find((p) => p.status === "active")?.period || "2025-2026",
    [periods]
  );

  const activeNames = useMemo(() => {
    const set = new Set<string>();
    for (const m of members) {
      if (m.cohortPeriod === activePeriod) set.add(normalizeName(m.fullName));
    }
    return set;
  }, [members, activePeriod]);

  const openNew = () => {
    setMemberError(null);
    setEditing({
      fullName: "",
      roleTitle: "",
      divisionName: divisions[0]?.name || "Badan Pengurus Harian",
      department: "Politeknik Negeri Lhokseumawe",
      cohortPeriod: activePeriod,
      photoUrl: "",
      instagramUrl: "",
      bio: "",
      isBph: divisions[0]?.slug === "bph",
      sortOrder: members.length + 1,
      isPublished: true,
    });
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setMemberError(null);
    try {
      const matchedDiv = divisions.find((d) => d.name === editing.divisionName);
      const res = await fetch("/api/admin/members", {
        method: editing.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editing,
          divisionId: matchedDiv?.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMemberError(json.error || "Gagal menyimpan data pengurus.");
        return;
      }
      const saved = json.data as Member;
      const isEdit = Boolean(editing.id);
      setMembers((prev) =>
        prev.some((m) => m.id === saved.id)
          ? prev.map((m) => (m.id === saved.id ? saved : m))
          : [...prev, saved]
      );
      setEditing(null);
      setToast({
        type: "ok",
        text: isEdit ? `Data pengurus "${saved.fullName}" berhasil diperbarui.` : `Pengurus "${saved.fullName}" berhasil ditambahkan.`,
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMember = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/members?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setMembers((prev) => prev.filter((m) => m.id !== deleteTarget.id));
        setToast({ type: "ok", text: `Data pengurus "${deleteTarget.fullName}" berhasil dihapus.` });
        setDeleteTarget(null);
        router.refresh();
      } else {
        setToast({ type: "err", text: "Gagal menghapus data pengurus." });
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleSavePeriods = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPeriods(true);
    setPeriodSavedMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "pages",
          value: {
            ...initialPages,
            pengurus: {
              ...initialPages.pengurus,
              memberPeriods: periods,
            },
          },
        }),
      });
      if (res.ok) {
        setPeriodSavedMsg("Status periode & pengaturan Coming Soon berhasil disimpan!");
        router.refresh();
      }
    } finally {
      setSavingPeriods(false);
    }
  };

  const visibleMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (periodFilter !== "all" && m.cohortPeriod !== periodFilter) return false;
      if (divisionFilter !== "all" && m.divisionName !== divisionFilter) return false;
      if (
        q &&
        !m.fullName.toLowerCase().includes(q) &&
        !m.roleTitle.toLowerCase().includes(q) &&
        !m.divisionName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [members, periodFilter, divisionFilter, searchQuery]);

  const getMemberStatusText = (m: Member) => {
    const cfg = periods.find((p) => p.period === m.cohortPeriod);
    if (cfg?.status === "coming_soon") return "Coming Soon";
    if (cfg?.status === "active" || m.cohortPeriod === activePeriod) return "Aktif";
    return activeNames.has(normalizeName(m.fullName))
      ? `Lanjut ${activePeriod}`
      : "Demisioner";
  };

  return (
    <div className="space-y-8">
      <ActionToast notice={toast} onClose={closeToast} />
      {/* Period Configuration Panel */}
      <form
        onSubmit={handleSavePeriods}
        className="rounded-3xl bg-white p-5 sm:p-6 border border-slate-200/80 shadow-sm space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="font-heading text-base sm:text-lg font-bold text-[#0A1F4D]">
              Pengaturan Periode Kepengurusan &amp; Coming Soon
            </h2>
            <p className="text-xs text-slate-600">
              Anggota di periode Arsip yang namanya tidak tercantum di periode Aktif ({activePeriod}) otomatis diberi label Demisioner.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setPeriods((prev) => [
                {
                  period: "2027-2028",
                  status: "coming_soon",
                  badgeLabel: "Coming Soon",
                  comingSoonTitle: "Kepengurusan Periode Baru Segera Hadir",
                  comingSoonDescription: "Struktur pengurus sedang dipersiapkan.",
                  comingSoonNote: "",
                },
                ...prev,
              ])
            }
            className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3.5 py-1.5 text-xs font-bold text-[#0B4FA3] shrink-0"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah Periode
          </button>
        </div>

        {periodSavedMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {periodSavedMsg}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {periods.map((p, idx) => (
            <div
              key={`${p.period}-${idx}`}
              className="min-w-0 rounded-2xl border border-slate-200 p-3.5 space-y-2.5 bg-[#F1F5FB]/40"
            >
              <div className="flex min-w-0 items-center gap-2">
                <input
                  type="text"
                  value={p.period}
                  onChange={(e) => {
                    const next = [...periods];
                    next[idx] = { ...p, period: e.target.value };
                    setPeriods(next);
                  }}
                  placeholder="2025-2026"
                  className="w-24 shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0A1F4D]"
                />
                <select
                  value={p.status}
                  onChange={(e) => {
                    const next = [...periods];
                    next[idx] = {
                      ...p,
                      status: e.target.value as MemberPeriodConfig["status"],
                    };
                    setPeriods(next);
                  }}
                  className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold"
                >
                  <option value="active">Aktif</option>
                  <option value="coming_soon">Coming Soon</option>
                  <option value="archived">Arsip (Cek Demisioner)</option>
                </select>
                {periods.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setPeriods(periods.filter((_, i) => i !== idx))}
                    className="shrink-0 rounded-lg bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                    title="Hapus periode"
                    aria-label="Hapus periode"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {p.status === "coming_soon" && (
                <div className="space-y-1.5 pt-1 border-t border-slate-200/70">
                  <input
                    type="text"
                    value={p.comingSoonTitle || ""}
                    onChange={(e) => {
                      const next = [...periods];
                      next[idx] = { ...p, comingSoonTitle: e.target.value };
                      setPeriods(next);
                    }}
                    placeholder="Judul Coming Soon"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold"
                  />
                  <textarea
                    rows={2}
                    value={p.comingSoonDescription || ""}
                    onChange={(e) => {
                      const next = [...periods];
                      next[idx] = { ...p, comingSoonDescription: e.target.value };
                      setPeriods(next);
                    }}
                    placeholder="Deskripsi Coming Soon..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px]"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={savingPeriods}
          className="inline-flex items-center gap-2 rounded-full bg-[#0B4FA3] px-5 py-2 text-xs font-bold text-white hover:bg-[#0A1F4D]"
        >
          {savingPeriods ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Simpan Status Periode
        </button>
      </form>

      {/* Members Action Bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPeriodFilter("all")}
              className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                periodFilter === "all"
                  ? "bg-[#0A1F4D] text-white"
                  : "bg-white border border-slate-200 text-slate-600"
              }`}
            >
              Semua Periode ({members.length})
            </button>
            {periods.map((p) => (
              <button
                key={p.period}
                type="button"
                onClick={() => setPeriodFilter(p.period)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                  periodFilter === p.period
                    ? "bg-[#0B4FA3] text-white"
                    : "bg-white border border-slate-200 text-slate-600"
                }`}
              >
                {p.period} ({members.filter((m) => m.cohortPeriod === p.period).length})
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-5 py-2.5 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Tambah Pengurus
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama pengurus atau jabatan..."
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm"
          />
          <select
            value={divisionFilter}
            onChange={(e) => setDivisionFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-[#0A1F4D]"
          >
            <option value="all">Semua Divisi ({visibleMembers.length} tampil)</option>
            {divisions.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <AdminModal
        open={Boolean(editing)}
        title={editing?.id ? `Sunting Pengurus: ${editing.fullName ?? ""}` : "Tambah Pengurus Baru"}
        subtitle="Lengkapi profil, jabatan, divisi, dan foto pengurus."
        onClose={() => setEditing(null)}
        maxWidthClass="max-w-2xl"
      >
        {editing && (
        <form onSubmit={handleSaveMember} className="space-y-4">
          {memberError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
              {memberError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Nama Lengkap"
              value={editing.fullName || ""}
              onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Jabatan (misal Ketua Divisi Pendidikan)"
              value={editing.roleTitle || ""}
              onChange={(e) => setEditing({ ...editing, roleTitle: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <select
              value={editing.divisionName || ""}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  divisionName: e.target.value,
                  isBph: e.target.value === "Badan Pengurus Harian",
                })
              }
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
            >
              {divisions.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Jurusan / Prodi PNL (opsional)"
              value={editing.department || ""}
              onChange={(e) => setEditing({ ...editing, department: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <div>
              <input
                type="text"
                required
                list="cohort-period-options"
                placeholder="Periode (misal 2025-2026)"
                value={editing.cohortPeriod || ""}
                onChange={(e) => setEditing({ ...editing, cohortPeriod: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <datalist id="cohort-period-options">
                {periods.map((p) => (
                  <option key={p.period} value={p.period} />
                ))}
              </datalist>
            </div>
            <input
              type="url"
              placeholder="URL Instagram (opsional)"
              value={editing.instagramUrl || ""}
              onChange={(e) => setEditing({ ...editing, instagramUrl: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <ImageUploadField
            label="Foto Pengurus (Unggah Foto Asli PNG/JPG/WebP)"
            value={editing.photoUrl || ""}
            onChange={(url) => setEditing({ ...editing, photoUrl: url })}
            placeholder="/images/members/portrait-1.svg"
            recommendedSize="800 × 1000 px atau 1080 × 1350 px (Potret 4:5) • Maks. 5 MB"
          />

          <textarea
            rows={2}
            placeholder="Bio singkat"
            value={editing.bio || ""}
            onChange={(e) => setEditing({ ...editing, bio: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A1F4D]">
              <input
                type="checkbox"
                checked={Boolean(editing.isPublished ?? true)}
                onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
              />
              Tampilkan di halaman publik
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-full border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-6 py-2.5 text-xs font-bold text-white"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {editing.id ? "Simpan Perubahan" : "Simpan Pengurus"}
              </button>
            </div>
          </div>
        </form>
        )}
      </AdminModal>

      <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F1F5FB] text-xs font-bold uppercase text-[#0A1F4D]">
              <tr>
                <th className="px-5 py-3">Foto &amp; Nama</th>
                <th className="px-5 py-3">Jabatan</th>
                <th className="px-5 py-3">Divisi</th>
                <th className="px-5 py-3">Periode &amp; Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortMembersByHierarchy(visibleMembers, divisions).map((m) => {
                const statusTxt = getMemberStatusText(m);
                return (
                  <tr key={m.id}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0A1F4D] text-xs font-bold text-white">
                          {m.photoUrl ? (
                            <Image
                              src={m.photoUrl}
                              alt={m.fullName}
                              fill
                              unoptimized
                              className="object-cover object-top"
                            />
                          ) : (
                            <span>{getInitials(m.fullName)}</span>
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-[#0A1F4D]">{m.fullName}</p>
                          <p className="text-xs text-slate-500">{m.department}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-[#0B4FA3]">
                      {m.roleTitle}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{m.divisionName}</td>
                    <td className="px-5 py-3.5">
                      <p className="text-xs font-bold text-[#0A1F4D]">{m.cohortPeriod}</p>
                      <span
                        className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          statusTxt === "Demisioner"
                            ? "bg-amber-100 text-amber-800"
                            : statusTxt === "Aktif"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-blue-100 text-[#0B4FA3]"
                        }`}
                      >
                        {statusTxt}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditing(m)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5FB] px-2.5 py-1.5 text-xs font-semibold text-[#0B4FA3] hover:bg-blue-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(m)}
                          aria-label={`Hapus ${m.fullName}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Data Pengurus"
        message={`Data pengurus "${deleteTarget?.fullName ?? ""}" (${deleteTarget?.roleTitle ?? ""}) akan dihapus secara permanen.`}
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
        onConfirm={() => void handleDeleteMember()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
