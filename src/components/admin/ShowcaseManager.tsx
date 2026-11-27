"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Loader2, Pencil, Plus, Quote, Trash2, X } from "lucide-react";
import type { Achievement, Testimonial } from "@/lib/types";
import { ImageUploadField } from "@/components/admin/ImageUploadField";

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
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      setAchievements((prev) =>
        prev.some((a) => a.id === saved.id)
          ? prev.map((a) => (a.id === saved.id ? saved : a))
          : [saved, ...prev]
      );
      setEditAch(null);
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
      setTestimonials((prev) =>
        prev.some((t) => t.id === saved.id)
          ? prev.map((t) => (t.id === saved.id ? saved : t))
          : [saved, ...prev]
      );
      setEditTest(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (kind: "achievement" | "testimonial", id: string) => {
    if (!window.confirm("Hapus data ini?")) return;
    const res = await fetch(
      `/api/admin/showcase?kind=${kind}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      if (kind === "achievement") {
        setAchievements((prev) => prev.filter((a) => a.id !== id));
      } else {
        setTestimonials((prev) => prev.filter((t) => t.id !== id));
      }
      router.refresh();
    }
  };

  return (
    <div className="space-y-10">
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

        {editAch && (
          <form
            onSubmit={saveAchievement}
            className="rounded-3xl bg-white p-6 border border-[#0B4FA3]/20 shadow-lg space-y-4"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-heading font-bold">Form Prestasi</h3>
              <button type="button" onClick={() => setEditAch(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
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
            <div className="flex justify-end">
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

        <div className="grid gap-4 md:grid-cols-2">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-sm flex justify-between gap-4"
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
              <div className="flex flex-col gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditAch(ach)}
                  className="rounded-lg bg-[#F1F5FB] p-1.5 text-[#0B4FA3]"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete("achievement", ach.id)}
                  className="rounded-lg bg-rose-50 p-1.5 text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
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

        {editTest && (
          <form
            onSubmit={saveTestimonial}
            className="rounded-3xl bg-white p-6 border border-[#0B4FA3]/20 shadow-lg space-y-4"
          >
            <div className="flex justify-between items-center">
              <h3 className="font-heading font-bold">Form Testimoni</h3>
              <button type="button" onClick={() => setEditTest(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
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
            <div className="flex justify-end">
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

        <div className="grid gap-4 md:grid-cols-2">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="rounded-2xl bg-white p-5 border border-slate-200/80 shadow-sm flex justify-between gap-4"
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
              <div className="flex flex-col gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditTest(t)}
                  className="rounded-lg bg-[#F1F5FB] p-1.5 text-[#0B4FA3]"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete("testimonial", t.id)}
                  className="rounded-lg bg-rose-50 p-1.5 text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

