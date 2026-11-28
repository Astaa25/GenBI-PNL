"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Loader2, Pencil, Plus, Quote, Trash2 } from "lucide-react";
import type { Achievement, Testimonial } from "@/lib/types";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { ActionToast, AdminModal, ConfirmDialog } from "@/components/admin/AdminDialog";

export function ShowcaseManager({
  initialAchievements,
  initialTestimonials,
}: {
  initialAchievements: Achievement[];
  initialTestimonials: Testimonial[];
}) {
  const router = useRouter();
  const [achievements, setAchievements] = useState(initialAchievements);
  const [testimonials, setTestimonials] = useState(initialTestimonials);
  const [editAch, setEditAch] = useState<Partial<Achievement> | null>(null);
  const [editTest, setEditTest] = useState<Partial<Testimonial> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: "achievement" | "testimonial";
    id: string;
    label: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const saveAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAch) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/showcase", {
        method: editAch.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...editAch, kind: "achievement" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan prestasi.");
        return;
      }
      const saved = json.data as Achievement;
      const isEdit = Boolean(editAch.id);
      setAchievements((prev) =>
        prev.some((a) => a.id === saved.id)
          ? prev.map((a) => (a.id === saved.id ? saved : a))
          : [saved, ...prev]
      );
      setEditAch(null);
      setToast({
        type: "ok",
        text: isEdit ? `Prestasi "${saved.title}" berhasil diperbarui.` : `Prestasi "${saved.title}" berhasil ditambahkan.`,
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const saveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTest) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/showcase", {
        method: editTest.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...editTest, kind: "testimonial" }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan testimoni.");
        return;
      }
      const saved = json.data as Testimonial;
      const isEdit = Boolean(editTest.id);
      setTestimonials((prev) =>
        prev.some((t) => t.id === saved.id)
          ? prev.map((t) => (t.id === saved.id ? saved : t))
          : [saved, ...prev]
      );
      setEditTest(null);
      setToast({
        type: "ok",
        text: isEdit ? `Testimoni "${saved.personName}" berhasil diperbarui.` : `Testimoni "${saved.personName}" berhasil ditambahkan.`,
      });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/showcase?kind=${deleteTarget.kind}&id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        if (deleteTarget.kind === "achievement") {
          setAchievements((prev) => prev.filter((a) => a.id !== deleteTarget.id));
        } else {
          setTestimonials((prev) => prev.filter((t) => t.id !== deleteTarget.id));
        }
        setToast({ type: "ok", text: `Data "${deleteTarget.label}" berhasil dihapus.` });
        setDeleteTarget(null);
        router.refresh();
      } else {
        setToast({ type: "err", text: "Gagal menghapus data." });
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-10">
      <ActionToast notice={toast} onClose={closeToast} />
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Prestasi */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#F5A800]" />
            <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
              Penghargaan &amp; Prestasi
            </h2>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditAch({
                title: "",
                recipient: "GenBI Komisariat Politeknik Negeri Lhokseumawe",
                year: "2026",
                level: "Regional Aceh",
                description: "",
                imageUrl: "",
                isPublished: true,
              })
            }
            className="tap-scale inline-flex items-center gap-1.5 rounded-full btn-genbi-glow px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Tambah Prestasi
          </button>
        </div>

        <AdminModal
          open={Boolean(editAch)}
          title={editAch?.id ? `Sunting Prestasi: ${editAch.title ?? ""}` : "Tambah Prestasi Baru"}
          subtitle="Catat penghargaan dan pencapaian GenBI Komisariat PNL."
          onClose={() => setEditAch(null)}
          maxWidthClass="max-w-2xl"
        >
          {editAch && (
          <form onSubmit={saveAchievement} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Judul Penghargaan"
                value={editAch.title || ""}
                onChange={(e) => setEditAch({ ...editAch, title: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Penerima"
                value={editAch.recipient || ""}
                onChange={(e) => setEditAch({ ...editAch, recipient: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Tahun (2026)"
                value={editAch.year || ""}
                onChange={(e) => setEditAch({ ...editAch, year: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Tingkat (Nasional / Regional Aceh)"
                value={editAch.level || ""}
                onChange={(e) => setEditAch({ ...editAch, level: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <textarea
              rows={2}
              required
              placeholder="Deskripsi prestasi"
              value={editAch.description || ""}
              onChange={(e) => setEditAch({ ...editAch, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <ImageUploadField
              label="Foto Piagam / Dokumentasi (Opsional)"
              value={editAch.imageUrl || ""}
              onChange={(url) => setEditAch({ ...editAch, imageUrl: url })}
              recommendedSize="1280 × 720 px (Lanskap 16:9) • Maks. 5 MB"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditAch(null)}
                className="rounded-full border border-slate-200 px-5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-5 py-2 text-xs font-bold text-white"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Simpan Prestasi
              </button>
            </div>
          </form>
          )}
        </AdminModal>

        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between gap-4"
            >
              <div>
                <span className="text-xs font-bold text-[#0B4FA3]">
                  {ach.level} • {ach.year}
                </span>
                <h3 className="mt-1 font-heading text-base font-bold text-[#0A1F4D]">
                  {ach.title}
                </h3>
                <p className="mt-1 text-xs text-slate-600">{ach.description}</p>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditAch(ach)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5FB] px-2.5 py-1.5 text-xs font-semibold text-[#0B4FA3] hover:bg-blue-100"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({ kind: "achievement", id: ach.id, label: ach.title })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Testimoni */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Quote className="h-5 w-5 text-[#38BDF8]" />
            <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
              Testimoni Anggota &amp; Alumni
            </h2>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditTest({
                personName: "",
                roleLabel: "",
                cohort: "Angkatan 2025/2026",
                quote: "",
                avatarUrl: "",
                isPublished: true,
              })
            }
            className="tap-scale inline-flex items-center gap-1.5 rounded-full btn-genbi-glow px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Tambah Testimoni
          </button>
        </div>

        <AdminModal
          open={Boolean(editTest)}
          title={editTest?.id ? `Sunting Testimoni: ${editTest.personName ?? ""}` : "Tambah Testimoni Baru"}
          subtitle="Tambahkan kutipan pengalaman anggota atau alumni GenBI PNL."
          onClose={() => setEditTest(null)}
          maxWidthClass="max-w-2xl"
        >
          {editTest && (
          <form onSubmit={saveTestimonial} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder="Nama Anggota / Alumni"
                value={editTest.personName || ""}
                onChange={(e) => setEditTest({ ...editTest, personName: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Jabatan / Profesi"
                value={editTest.roleLabel || ""}
                onChange={(e) => setEditTest({ ...editTest, roleLabel: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Angkatan (misal 2024/2025)"
                value={editTest.cohort || ""}
                onChange={(e) => setEditTest({ ...editTest, cohort: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <textarea
              rows={3}
              required
              placeholder="Kutipan testimoni..."
              value={editTest.quote || ""}
              onChange={(e) => setEditTest({ ...editTest, quote: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <ImageUploadField
              label="Foto Profil (Opsional)"
              value={editTest.avatarUrl || ""}
              onChange={(url) => setEditTest({ ...editTest, avatarUrl: url })}
              recommendedSize="512 × 512 px (Persegi 1:1) • Maks. 5 MB"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditTest(null)}
                className="rounded-full border border-slate-200 px-5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-5 py-2 text-xs font-bold text-white"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Simpan Testimoni
              </button>
            </div>
          </form>
          )}
        </AdminModal>

        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between gap-4"
            >
              <div>
                <p className="text-sm italic text-slate-700">&ldquo;{t.quote}&rdquo;</p>
                <p className="mt-2 font-heading text-sm font-bold text-[#0A1F4D]">
                  {t.personName}
                </p>
                <p className="text-xs text-[#0B4FA3]">
                  {t.roleLabel} • {t.cohort}
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditTest(t)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5FB] px-2.5 py-1.5 text-xs font-semibold text-[#0B4FA3] hover:bg-blue-100"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({ kind: "testimonial", id: t.id, label: t.personName })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.kind === "achievement" ? "Hapus Prestasi" : "Hapus Testimoni"}
        message={`Data "${deleteTarget?.label ?? ""}" akan dihapus secara permanen.`}
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

