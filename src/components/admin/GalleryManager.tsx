"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Images, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import type { GalleryItem } from "@/lib/types";
import { slugify } from "@/lib/utils";
import { ImageUploadField, MultiImageUploadField } from "@/components/admin/ImageUploadField";
import { ActionToast, AdminModal, ConfirmDialog } from "@/components/admin/AdminDialog";

export function GalleryManager({ initialItems }: { initialItems: GalleryItem[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [editing, setEditing] = useState<Partial<GalleryItem> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GalleryItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const openNew = () => {
    setError(null);
    setEditing({
      title: "",
      slug: "",
      activityName: "GenBI Mengajar",
      location: "Politeknik Negeri Lhokseumawe",
      mediaType: "image",
      mediaUrl: "/images/covers/genbi-mengajar.svg",
      caption: "",
      capturedDate: new Date().toISOString().slice(0, 10),
      photos: [],
      isPublished: true,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/gallery", {
        method: editing.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editing,
          slug: editing.slug || slugify(editing.title || "album"),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan album dokumentasi.");
        return;
      }
      const saved = json.data as GalleryItem;
      const isEdit = Boolean(editing.id);
      setItems((prev) =>
        prev.some((i) => i.id === saved.id)
          ? prev.map((i) => (i.id === saved.id ? saved : i))
          : [saved, ...prev]
      );
      setEditing(null);
      setToast({
        type: "ok",
        text: isEdit ? `Album "${saved.title}" berhasil diperbarui.` : `Album "${saved.title}" berhasil dibuat.`,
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
      const res = await fetch(`/api/admin/gallery?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setItems((prev) => prev.filter((i) => i.id !== deleteTarget.id));
        setToast({ type: "ok", text: `Album "${deleteTarget.title}" berhasil dihapus.` });
        setDeleteTarget(null);
        router.refresh();
      } else {
        setToast({ type: "err", text: "Gagal menghapus album dokumentasi." });
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <ActionToast notice={toast} onClose={closeToast} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-600">
          Setiap kartu galeri adalah 1 album kegiatan yang dapat berisi banyak foto dokumentasi.
        </p>
        <button
          type="button"
          onClick={openNew}
          className="tap-scale inline-flex items-center gap-2 rounded-full btn-genbi-glow px-5 py-2.5 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" />
          Buat Album Dokumentasi
        </button>
      </div>

      <AdminModal
        open={Boolean(editing)}
        title={editing?.id ? `Sunting Album: ${editing.title ?? ""}` : "Buat Album Dokumentasi Baru"}
        subtitle={editing?.id ? "Kelola foto dan informasi album kegiatan." : "Tambahkan album kegiatan baru beserta foto dokumentasinya."}
        onClose={() => setEditing(null)}
        maxWidthClass="max-w-3xl"
      >
        {editing && (
        <form onSubmit={handleSave} className="space-y-5">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-[#0A1F4D] mb-1">
                Judul Album Kegiatan *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: GenBI Mengajar 2026"
                value={editing.title || ""}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    title: e.target.value,
                    slug: editing.id ? editing.slug : slugify(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#0A1F4D] mb-1">
                Kategori / Nama Kegiatan *
              </label>
              <input
                type="text"
                required
                placeholder="Misal: GenBI Mengajar, UMKM Connect, EduPlay"
                value={editing.activityName || ""}
                onChange={(e) => setEditing({ ...editing, activityName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#0A1F4D] mb-1">
                Lokasi Kegiatan
              </label>
              <input
                type="text"
                placeholder="Politeknik Negeri Lhokseumawe / Sekolah Binaan"
                value={editing.location || ""}
                onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#0A1F4D] mb-1">
                Tanggal Kegiatan *
              </label>
              <input
                type="date"
                required
                value={editing.capturedDate || ""}
                onChange={(e) => setEditing({ ...editing, capturedDate: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-[#0A1F4D] mb-1">
              Ringkasan Album *
            </label>
            <textarea
              rows={2}
              required
              placeholder="Deskripsi singkat kegiatan yang terdokumentasi..."
              value={editing.caption || ""}
              onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>

          <ImageUploadField
            label="Foto Sampul Album *"
            value={editing.mediaUrl || ""}
            onChange={(url) => setEditing({ ...editing, mediaUrl: url })}
            recommendedSize="1280 × 800 px (Lanskap 16:10) • Maks. 5 MB"
          />

          <MultiImageUploadField
            photos={editing.photos || []}
            coverUrl={editing.mediaUrl || ""}
            onChange={(nextPhotos) => setEditing({ ...editing, photos: nextPhotos })}
            onSetCover={(url) => setEditing({ ...editing, mediaUrl: url })}
            recommendedSize="1280 × 800 px (Lanskap 16:10, min. lebar 1000 px) • Maks. 5 MB/foto"
          />

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A1F4D]">
              <input
                type="checkbox"
                checked={Boolean(editing.isPublished ?? true)}
                onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
              />
              Publikasikan di halaman Galeri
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
                className="tap-scale inline-flex items-center gap-2 rounded-full btn-genbi-glow px-6 py-2.5 text-xs font-bold text-white"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {editing.id ? "Simpan Perubahan" : "Simpan Album Dokumentasi"}
              </button>
            </div>
          </div>
        </form>
        )}
      </AdminModal>

      <div className="grid gap-5 grid-cols-1 sm:grid-cols-2">
        {items.map((item) => {
          const photoCount = item.photos?.length || 1;
          return (
            <div
              key={item.id}
              className="overflow-hidden rounded-3xl bg-white border border-slate-200/80 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[16/10] bg-[#0A1F4D]">
                  <Image src={item.mediaUrl} alt={item.title} fill className="object-cover" />
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#0A1F4D]/85 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
                    <Images className="h-3 w-3 text-[#38BDF8]" />
                    {photoCount} Foto
                  </span>
                </div>
                <div className="p-4">
                  <span className="text-[11px] font-bold text-[#0B4FA3]">
                    {item.activityName}
                  </span>
                  <h3 className="font-heading text-base font-bold text-[#0A1F4D]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 line-clamp-2">{item.caption}</p>
                </div>
              </div>
              <div className="px-4 pb-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setEditing(item);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5FB] px-3 py-1.5 text-xs font-semibold text-[#0B4FA3] hover:bg-blue-100"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Kelola Foto
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Album Dokumentasi"
        message={`Album "${deleteTarget?.title ?? ""}" beserta seluruh fotonya akan dihapus secara permanen dari galeri website.`}
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
