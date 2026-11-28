"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import type { LiteracyArticle } from "@/lib/types";
import { slugify } from "@/lib/utils";
import { TiptapEditor } from "@/components/admin/TiptapEditor";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { ActionToast, AdminModal, ConfirmDialog } from "@/components/admin/AdminDialog";

export function LiteracyManager({ initialArticles }: { initialArticles: LiteracyArticle[] }) {
  const router = useRouter();
  const [articles, setArticles] = useState(initialArticles);
  const [editing, setEditing] = useState<Partial<LiteracyArticle> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LiteracyArticle | null>(null);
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
      topic: "QRIS",
      summary: "",
      content: "<p>Materi edukasi literasi keuangan...</p>",
      infographicUrl: "/images/covers/literasi-keuangan.svg",
      readTimeMinutes: 4,
      isPublished: true,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/literacy", {
        method: editing.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editing,
          slug: editing.slug || slugify(editing.title || "literasi"),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal menyimpan materi literasi.");
        return;
      }
      const saved = json.data as LiteracyArticle;
      const isEdit = Boolean(editing.id);
      setArticles((prev) =>
        prev.some((a) => a.id === saved.id)
          ? prev.map((a) => (a.id === saved.id ? saved : a))
          : [saved, ...prev]
      );
      setEditing(null);
      setToast({
        type: "ok",
        text: isEdit ? `Materi "${saved.title}" berhasil diperbarui.` : `Materi "${saved.title}" berhasil ditambahkan.`,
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
      const res = await fetch(`/api/admin/literacy?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setArticles((prev) => prev.filter((a) => a.id !== deleteTarget.id));
        setToast({ type: "ok", text: `Materi "${deleteTarget.title}" berhasil dihapus.` });
        setDeleteTarget(null);
        router.refresh();
      } else {
        const json = await res.json().catch(() => ({}));
        setToast({ type: "err", text: json.error || "Gagal menghapus materi." });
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
          Tambah Materi Literasi
        </button>
      </div>

      <AdminModal
        open={Boolean(editing)}
        title={editing?.id ? `Sunting Materi: ${editing.title ?? ""}` : "Materi Literasi Baru"}
        subtitle={editing?.id ? "Perbarui konten edukasi literasi keuangan." : "Tambahkan materi edukasi baru untuk Pojok Literasi."}
        onClose={() => setEditing(null)}
        maxWidthClass="max-w-3xl"
      >
        {editing && (
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
              {error}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="Judul Materi"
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
              list="literacy-topic-options"
              placeholder="Topik (pilih atau ketik baru)"
              value={editing.topic || ""}
              onChange={(e) => setEditing({ ...editing, topic: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
            <datalist id="literacy-topic-options">
              {Array.from(
                new Set([
                  "QRIS",
                  "Keaslian Uang",
                  "Rupiah Digital",
                  "Inflasi",
                  "Ekonomi Syariah",
                  ...articles.map((a) => a.topic).filter(Boolean),
                ])
              ).map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
            <input
              type="number"
              min={1}
              max={60}
              placeholder="Menit Baca"
              value={editing.readTimeMinutes ?? 4}
              onChange={(e) =>
                setEditing({ ...editing, readTimeMinutes: Number(e.target.value) })
              }
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm sm:col-span-2"
            />
          </div>
          <ImageUploadField
            label="Infografis / Sampul Materi"
            value={editing.infographicUrl || ""}
            onChange={(url) => setEditing({ ...editing, infographicUrl: url })}
            recommendedSize="1200 × 800 px atau 1080 × 1080 px (Infografis 3:2 / 1:1) • Maks. 5 MB"
          />
          <textarea
            rows={2}
            required
            placeholder="Ringkasan materi"
            value={editing.summary || ""}
            onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
          />
          <TiptapEditor
            value={editing.content || ""}
            onChange={(html) => setEditing({ ...editing, content: html })}
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A1F4D]">
              <input
                type="checkbox"
                checked={Boolean(editing.isPublished ?? true)}
                onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
              />
              Publikasikan di halaman Pojok Literasi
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
                {editing.id ? "Simpan Perubahan" : "Simpan Materi"}
              </button>
            </div>
          </div>
        </form>
        )}
      </AdminModal>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
        {articles.map((a) => (
          <div
            key={a.id}
            className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between gap-3"
          >
            <div>
              <span className="rounded-full bg-[#F1F5FB] px-2.5 py-0.5 text-xs font-bold text-[#0B4FA3]">
                {a.topic}
              </span>
              <h3 className="mt-2 font-heading text-base font-bold text-[#0A1F4D]">
                {a.title}
              </h3>
              <p className="mt-1 text-xs text-slate-600 line-clamp-2">{a.summary}</p>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setEditing(a);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5FB] px-2.5 py-1.5 text-xs font-semibold text-[#0B4FA3] hover:bg-blue-100"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(a)}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Materi Literasi"
        message={`Materi "${deleteTarget?.title ?? ""}" akan dihapus secara permanen dari Pojok Literasi.`}
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

