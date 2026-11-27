"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import type { LiteracyArticle } from "@/lib/types";
import { slugify } from "@/lib/utils";
import { TiptapEditor } from "@/components/admin/TiptapEditor";
import { ImageUploadField } from "@/components/admin/ImageUploadField";

export function LiteracyManager({ initialArticles }: { initialArticles: LiteracyArticle[] }) {
  const router = useRouter();
  const [articles, setArticles] = useState(initialArticles);
  const [editing, setEditing] = useState<Partial<LiteracyArticle> | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      setArticles((prev) =>
        prev.some((a) => a.id === saved.id)
          ? prev.map((a) => (a.id === saved.id ? saved : a))
          : [saved, ...prev]
      );
      setEditing(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Hapus materi literasi ini?")) return;
    const res = await fetch(`/api/admin/literacy?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setArticles((prev) => prev.filter((a) => a.id !== id));
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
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

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-3xl bg-white p-6 border border-[#0B4FA3]/20 shadow-lg space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
              {editing.id ? "Sunting Materi Literasi" : "Materi Literasi Baru"}
            </h2>
            <button type="button" onClick={() => setEditing(null)}>
              <X className="h-5 w-5 text-slate-400" />
            </button>
          </div>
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
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-6 py-2.5 text-xs font-bold text-white"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan Materi
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2">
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
                onClick={() => setEditing(a)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5FB] px-2.5 py-1.5 text-xs font-semibold text-[#0B4FA3]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(a.id)}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

