"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import type { GalleryPhoto, Program } from "@/lib/types";
import { slugify } from "@/lib/utils";
import { TiptapEditor } from "@/components/admin/TiptapEditor";
import { ImageUploadField, MultiImageUploadField } from "@/components/admin/ImageUploadField";
import { ActionToast, AdminModal, ConfirmDialog } from "@/components/admin/AdminDialog";

const DEFAULT_PROGRAM_CATEGORIES = [
  "Pendidikan",
  "Pengabdian Masyarakat",
  "Lingkungan Hidup",
  "Kewirausahaan",
  "Pengembangan SDM",
  "Publikasi & Sosialisasi",
];

export function ProgramsManager({
  initialPrograms,
  divisions = [],
}: {
  initialPrograms: Program[];
  divisions?: string[];
}) {
  const router = useRouter();
  const [programs, setPrograms] = useState(initialPrograms);
  const [editing, setEditing] = useState<Partial<Program> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Program | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set([
          ...DEFAULT_PROGRAM_CATEGORIES,
          ...programs.map((p) => p.category).filter(Boolean),
        ])
      ),
    [programs]
  );

  const divisionOptions = useMemo(
    () =>
      Array.from(
        new Set([...divisions, ...programs.map((p) => p.divisionName).filter(Boolean)])
      ),
    [divisions, programs]
  );

  const openNew = () => {
    setError(null);
    setEditing({
      title: "",
      slug: "",
      category: categoryOptions[0] || "Pendidikan",
      divisionName: divisionOptions[0] || "Divisi Pendidikan",
      summary: "",
      description: "<p>Deskripsi lengkap program GenBI PNL...</p>",
      location: "Politeknik Negeri Lhokseumawe",
      eventDate: new Date().toISOString().slice(0, 10),
      participantCount: 50,
      impactMetric: "50+ Peserta Terlibat",
      coverImage: "/images/covers/genbi-mengajar.svg",
      galleryUrls: [],
      isFeatured: true,
      isPublished: true,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/programs", {
        method: editing.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editing,
          slug: editing.slug || slugify(editing.title || "program"),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan program.");
        return;
      }
      const saved = json.data as Program;
      const isEdit = Boolean(editing.id);
      setPrograms((prev) =>
        prev.some((p) => p.id === saved.id)
          ? prev.map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...prev]
      );
      setEditing(null);
      setToast({
        type: "ok",
        text: isEdit ? `Program "${saved.title}" berhasil diperbarui.` : `Program "${saved.title}" berhasil ditambahkan.`,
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
      const res = await fetch(`/api/admin/programs?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setPrograms((prev) => prev.filter((p) => p.id !== deleteTarget.id));
        setToast({ type: "ok", text: `Program "${deleteTarget.title}" berhasil dihapus.` });
        setDeleteTarget(null);
        router.refresh();
      } else {
        setToast({ type: "err", text: "Gagal menghapus program." });
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <ActionToast notice={toast} onClose={closeToast} />
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-5 py-2.5 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" />
          Tambah Program
        </button>
      </div>

      <AdminModal
        open={Boolean(editing)}
        title={editing?.id ? `Sunting Program: ${editing.title ?? ""}` : "Tambah Program Kerja Baru"}
        subtitle={editing?.id ? "Perbarui detail, foto, dan deskripsi program kerja." : "Tambahkan program kerja baru GenBI Komisariat PNL."}
        onClose={() => setEditing(null)}
        maxWidthClass="max-w-3xl"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            {error && <p className="text-xs text-rose-600">{error}</p>}

            <div className="grid gap-4 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Judul Program"
                value={editing.title || ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    title: e.target.value,
                    slug: editing.id ? editing.slug : slugify(e.target.value),
                  })
                }
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Slug URL"
                value={editing.slug || ""}
                onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono"
              />
              <input
                type="text"
                required
                list="program-category-options"
                placeholder="Kategori (Pendidikan, Lingkungan, dll)"
                value={editing.category || ""}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <datalist id="program-category-options">
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              <input
                type="text"
                required
                list="program-division-options"
                placeholder="Divisi Pelaksana"
                value={editing.divisionName || ""}
                onChange={(e) => setEditing({ ...editing, divisionName: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <datalist id="program-division-options">
                {divisionOptions.map((div) => (
                  <option key={div} value={div} />
                ))}
              </datalist>
              <input
                type="text"
                required
                placeholder="Lokasi"
                value={editing.location || ""}
                onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                type="date"
                required
                value={editing.eventDate || ""}
                onChange={(e) => setEditing({ ...editing, eventDate: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                type="number"
                min={0}
                required
                placeholder="Jumlah Peserta"
                value={editing.participantCount ?? 0}
                onChange={(e) =>
                  setEditing({ ...editing, participantCount: Number(e.target.value) || 0 })
                }
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Indikator Dampak (misal 340+ Siswa Teredukasi)"
                value={editing.impactMetric || ""}
                onChange={(e) => setEditing({ ...editing, impactMetric: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <ImageUploadField
              label="Foto Sampul Program *"
              value={editing.coverImage || ""}
              onChange={(url) => setEditing({ ...editing, coverImage: url })}
              recommendedSize="1280 × 800 px (Lanskap 16:10 / 16:9) • Maks. 5 MB"
            />

            <MultiImageUploadField
              photos={(editing.galleryUrls || []).map((url, idx) => ({
                id: `prog-img-${idx}`,
                url,
                caption: `Dokumentasi ${idx + 1}`,
                mediaType: "image",
              }))}
              coverUrl={editing.coverImage || ""}
              onChange={(nextPhotos: GalleryPhoto[]) =>
                setEditing({ ...editing, galleryUrls: nextPhotos.map((p) => p.url) })
              }
              onSetCover={(url) => setEditing({ ...editing, coverImage: url })}
              recommendedSize="1280 × 800 px (Lanskap 16:10) • Foto dokumentasi tambahan program"
            />

            <textarea
              rows={2}
              required
              placeholder="Ringkasan program"
              value={editing.summary || ""}
              onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />

            <TiptapEditor
              value={editing.description || ""}
              onChange={(html) => setEditing({ ...editing, description: html })}
            />

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4 text-xs font-semibold text-[#0A1F4D]">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.isFeatured)}
                    onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
                  />
                  Tampilkan di Beranda (Unggulan)
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.isPublished)}
                    onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
                  />
                  Publikasikan
                </label>
              </div>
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
                  {editing.id ? "Simpan Perubahan" : "Simpan Program"}
                </button>
              </div>
            </div>
          </form>
        )}
      </AdminModal>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        {programs.map((p) => (
          <div
            key={p.id}
            className="rounded-3xl bg-white p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="rounded-full bg-[#F1F5FB] px-2.5 py-1 font-bold text-[#0B4FA3]">
                  {p.category}
                </span>
                <span className="text-slate-500">{p.divisionName}</span>
              </div>
              <h3 className="mt-2 font-heading text-lg font-bold text-[#0A1F4D]">
                {p.title}
              </h3>
              <p className="mt-1 text-xs text-slate-600 line-clamp-2">{p.summary}</p>
            </div>
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
              <span className="font-semibold text-[#0B4FA3] truncate">{p.impactMetric}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setEditing(p);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5FB] px-2.5 py-1.5 font-semibold text-[#0B4FA3] hover:bg-blue-100"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(p)}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Program Kerja"
        message={`Program "${deleteTarget?.title ?? ""}" akan dihapus secara permanen dari daftar program kerja.`}
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

