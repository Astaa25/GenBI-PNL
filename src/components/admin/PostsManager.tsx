"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import type { Post, PostStatus } from "@/lib/types";
import { formatDateId, getStatusLabel, slugify } from "@/lib/utils";
import { TiptapEditor } from "@/components/admin/TiptapEditor";
import { RichHtmlContent } from "@/components/public/RichHtmlContent";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { ActionToast, AdminModal, ConfirmDialog } from "@/components/admin/AdminDialog";

const COVER_PRESETS = [
  "/images/covers/genbi-mengajar.svg",
  "/images/covers/qris-umkm.svg",
  "/images/covers/capacity-building.svg",
  "/images/covers/hijau-pesisir.svg",
  "/images/covers/eduplay.svg",
  "/images/covers/literasi-keuangan.svg",
];

export function PostsManager({
  initialPosts,
  authorName,
}: {
  initialPosts: Post[];
  authorName: string;
}) {
  const router = useRouter();
  const [posts, setPosts] = useState(initialPosts);
  const [editing, setEditing] = useState<Partial<Post> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const openNew = () => {
    setFeedback(null);
    setEditing({
      title: "",
      slug: "",
      excerpt: "",
      content: "<p>Tulis isi berita kegiatan GenBI PNL di sini...</p>",
      category: "Berita Kegiatan",
      tags: ["GenBI PNL"],
      coverImage: COVER_PRESETS[0],
      status: "published",
      scheduledFor: "",
      authorName,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/posts", {
        method: editing.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editing,
          slug: editing.slug || slugify(editing.title || "artikel"),
          tags: Array.isArray(editing.tags) ? editing.tags : [],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || "Gagal menyimpan artikel.");
        return;
      }

      const saved = json.data as Post;
      const isEdit = Boolean(editing.id);
      setPosts((prev) => {
        const exists = prev.some((p) => p.id === saved.id);
        return exists
          ? prev.map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...prev];
      });
      setEditing(null);
      setToast({
        type: "ok",
        text: isEdit ? `Artikel "${saved.title}" berhasil diperbarui.` : `Artikel "${saved.title}" berhasil disimpan.`,
      });
      router.refresh();
    } catch {
      setFeedback("Gagal terhubung ke server.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/posts?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
        setToast({ type: "ok", text: `Artikel "${deleteTarget.title}" berhasil dihapus.` });
        setDeleteTarget(null);
        router.refresh();
      } else {
        setToast({ type: "err", text: "Gagal menghapus artikel." });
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
          Buat, sunting, jadwalkan, pratinjau, dan terbitkan berita atau artikel oleh tim BPH &amp; Pubsos.
        </p>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-5 py-2.5 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" />
          Tulis Artikel Baru
        </button>
      </div>

      <AdminModal
        open={Boolean(editing)}
        title={editing?.id ? `Sunting Artikel: ${editing.title ?? ""}` : "Tulis Artikel Baru"}
        subtitle="Gunakan editor di bawah untuk menyusun artikel berita atau publikasi."
        onClose={() => setEditing(null)}
        maxWidthClass="max-w-4xl"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-5">
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] px-3.5 py-1.5 text-xs font-bold text-[#0B4FA3] hover:bg-blue-100"
              >
                <Eye className="h-3.5 w-3.5" />
                Pratinjau Artikel
              </button>
            </div>

            {feedback && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                {feedback}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase text-[#0A1F4D] mb-1">
                  Judul Artikel *
                </label>
                <input
                  type="text"
                  required
                  value={editing.title || ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      title: e.target.value,
                      slug: editing.id ? editing.slug : slugify(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B82F6]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#0A1F4D] mb-1">
                  Slug URL *
                </label>
                <input
                  type="text"
                  required
                  value={editing.slug || ""}
                  onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono outline-none focus:border-[#3B82F6]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase text-[#0A1F4D] mb-1">
                  Kategori (Pilih atau Ketik Baru)
                </label>
                <input
                  type="text"
                  required
                  list="post-category-options"
                  placeholder="Misal: Berita Kegiatan, Pengumuman, Opini..."
                  value={editing.category || ""}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
                />
                <datalist id="post-category-options">
                  {Array.from(
                    new Set([
                      "Berita Kegiatan",
                      "Pengumuman",
                      "Program Unggulan",
                      "Artikel Edukasi",
                      "Lingkungan",
                      ...posts.map((p) => p.category).filter(Boolean),
                    ])
                  ).map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#0A1F4D] mb-1">
                  Status Publikasi
                </label>
                <select
                  value={editing.status || "draft"}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as PostStatus })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
                >
                  <option value="draft">Draf</option>
                  <option value="pending_review">Ajukan Tinjauan</option>
                  <option value="published">Terbitkan Sekarang</option>
                  <option value="scheduled">Jadwalkan Terbit</option>
                </select>
              </div>
            </div>

            <ImageUploadField
              label="Gambar Sampul Artikel *"
              value={editing.coverImage || ""}
              onChange={(url) => setEditing({ ...editing, coverImage: url })}
              recommendedSize="1280 × 720 px atau 1600 × 900 px (Lanskap 16:9) • Maks. 5 MB"
            />

            {editing.status === "scheduled" && (
              <div>
                <label className="block text-xs font-bold uppercase text-[#0A1F4D] mb-1">
                  Jadwal Terbit
                </label>
                <input
                  type="datetime-local"
                  value={editing.scheduledFor ? editing.scheduledFor.slice(0, 16) : ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      scheduledFor: e.target.value ? new Date(e.target.value).toISOString() : "",
                    })
                  }
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase text-[#0A1F4D] mb-1">
                Ringkasan Singkat *
              </label>
              <textarea
                rows={2}
                required
                value={editing.excerpt || ""}
                onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#0A1F4D] mb-1">
                Tag (pisahkan dengan koma)
              </label>
              <input
                type="text"
                value={(editing.tags || []).join(", ")}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    tags: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#0A1F4D] mb-1.5">
                Konten Artikel (Rich Text Editor) *
              </label>
              <TiptapEditor
                value={editing.content || ""}
                onChange={(html) => setEditing({ ...editing, content: html })}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-full border border-slate-200 px-5 py-2 text-xs font-semibold text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-6 py-2.5 text-xs font-bold text-white disabled:opacity-60"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {editing.id ? "Simpan Perubahan" : "Simpan Artikel"}
              </button>
            </div>
          </form>
        )}
      </AdminModal>

      {/* Table List */}
      <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F1F5FB] text-xs font-bold uppercase text-[#0A1F4D]">
              <tr>
                <th className="px-5 py-3.5">Judul</th>
                <th className="px-5 py-3.5">Kategori</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Tanggal</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {posts.map((post) => (
                <tr key={post.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <p className="font-bold text-[#0A1F4D]">{post.title}</p>
                    <p className="text-xs text-slate-500">Oleh {post.authorName}</p>
                  </td>
                  <td className="px-5 py-4 text-xs font-semibold text-[#0B4FA3]">
                    {post.category}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${post.status === "published"
                        ? "bg-emerald-50 text-emerald-700"
                        : post.status === "pending_review"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-slate-100 text-slate-600"
                        }`}
                    >
                      {getStatusLabel(post.status)}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-500">
                    {formatDateId(post.publishedAt ?? post.createdAt)}
                  </td>
                  <td className="px-5 py-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditing(post)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5FB] px-2.5 py-1.5 text-xs font-semibold text-[#0B4FA3] hover:bg-blue-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(post)}
                        aria-label={`Hapus ${post.title}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preview Modal */}
      {previewOpen && editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="max-w-3xl w-full max-h-[90vh] overflow-y-auto no-scrollbar rounded-3xl bg-white p-6 sm:p-8 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0B4FA3]">
                Pratinjau Artikel Sebelum Terbit
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-full p-1 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
              {editing.title || "Tanpa Judul"}
            </h2>
            <p className="rounded-xl bg-[#F1F5FB] p-4 text-sm text-[#0A1F4D]">
              {editing.excerpt}
            </p>
            <RichHtmlContent html={editing.content || ""} />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Artikel"
        message={`Artikel "${deleteTarget?.title ?? ""}" akan dihapus secara permanen.`}
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

