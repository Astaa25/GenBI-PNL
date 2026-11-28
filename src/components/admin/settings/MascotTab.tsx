"use client";

import { Plus, Save, Trash2 } from "lucide-react";
import type { SiteSettings } from "@/lib/types";
import { ImageUploadField } from "@/components/admin/ImageUploadField";

export function MascotTab({
  settings,
  setSettings,
  saving,
  onSaveSections,
}: {
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
  saving: boolean;
  onSaveSections: (
    updates: Array<{ section: keyof SiteSettings; value: SiteSettings[keyof SiteSettings] }>,
    label: string
  ) => Promise<void>;
}) {
  const m = settings.mascot;
  const hero = settings.hero;
  const updateMascot = (patch: Partial<SiteSettings["mascot"]>) =>
    setSettings((prev) => ({ ...prev, mascot: { ...prev.mascot, ...patch } }));
  const updateHero = (patch: Partial<SiteSettings["hero"]>) =>
    setSettings((prev) => ({ ...prev, hero: { ...prev.hero, ...patch } }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSaveSections(
          [
            { section: "mascot", value: settings.mascot },
            { section: "hero", value: settings.hero },
          ],
          "Nama, Filosofi, Pose & Pemandu Maskot"
        );
      }}
      className="space-y-6"
    >
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
            Nama, Perkenalan Beranda &amp; Filosofi Maskot GenBI PNL
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Nama maskot otomatis tampil pada kartu perkenalan di Beranda (tampilan awal) dan di halaman Profil Maskot (/maskot).
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Nama Maskot (Tampil di Beranda &amp; /maskot)
            </label>
            <input
              type="text"
              value={m.name ?? "Sobat GenBI"}
              onChange={(e) => updateMascot({ name: e.target.value })}
              placeholder="Contoh: Sobat GenBI"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-[#0A1F4D]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Subjudul / Julukan Maskot
            </label>
            <input
              type="text"
              value={m.subtitle ?? ""}
              onChange={(e) => updateMascot({ subtitle: e.target.value })}
              placeholder="Maskot Resmi GenBI Komisariat PNL"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Teks Perkenalan Singkat Maskot
            </label>
            <input
              type="text"
              value={m.heroIntroText ?? ""}
              onChange={(e) => updateMascot({ heroIntroText: e.target.value })}
              placeholder="Burung hantu cerdas berseragam GenBI PNL..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 p-4 bg-[#F1F5FB]/40 space-y-3">
          <h3 className="text-xs font-bold uppercase text-[#0B4FA3]">
            Kartu Perkenalan Maskot di Tampilan Awal (Beranda)
          </h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Tag Atas Kartu
              </label>
              <input
                type="text"
                value={hero.mascotBadgeTag}
                onChange={(e) => updateHero({ mascotBadgeTag: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Keterangan Bawah Nama
              </label>
              <input
                type="text"
                value={hero.mascotBadgeTitle}
                onChange={(e) => updateHero({ mascotBadgeTitle: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Tombol Lihat Pose
              </label>
              <input
                type="text"
                value={hero.mascotPoseBtnLabel}
                onChange={(e) => updateHero({ mascotPoseBtnLabel: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
            </div>
          </div>
          <ImageUploadField
            label="Gambar Utama Maskot di Hero Beranda"
            value={hero.mascotImageUrl}
            onChange={(url) =>
              updateHero({ mascotImageUrl: url || "/images/mascot-front.png" })
            }
            recommendedSize="800 × 800 px – 1200 × 1200 px (PNG transparan) • Maks. 5 MB"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Badge Eksplorasi Pose (/maskot)
            </label>
            <input
              type="text"
              value={m.exploreBadge}
              onChange={(e) => updateMascot({ exploreBadge: e.target.value })}
              placeholder="Badge Eksplorasi Pose"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Judul Seksi Pose (/maskot)
            </label>
            <input
              type="text"
              value={m.exploreTitle}
              onChange={(e) => updateMascot({ exploreTitle: e.target.value })}
              placeholder="Judul Eksplorasi Pose"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Judul Kartu Filosofi Maskot
            </label>
            <input
              type="text"
              value={m.philosophyTitle}
              onChange={(e) => updateMascot({ philosophyTitle: e.target.value })}
              placeholder="Judul Filosofi"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Judul Kartu Identitas Seragam
            </label>
            <input
              type="text"
              value={m.uniformTitle}
              onChange={(e) => updateMascot({ uniformTitle: e.target.value })}
              placeholder="Judul Seragam"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Isi Filosofi Maskot
            </label>
            <textarea
              rows={3}
              value={m.philosophyText}
              onChange={(e) => updateMascot({ philosophyText: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Isi Makna Seragam Maskot
            </label>
            <textarea
              rows={3}
              value={m.uniformText}
              onChange={(e) => updateMascot({ uniformText: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>

        {/* Poses */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-sm font-bold text-[#0B4FA3]">
              Daftar Pose Maskot ({m.poses.length})
            </h3>
            <button
              type="button"
              onClick={() =>
                updateMascot({
                  poses: [
                    ...m.poses,
                    {
                      id: `pose-${Date.now()}`,
                      label: "Pose Baru",
                      imageUrl: "/images/mascot-front.png",
                      detail: "Deskripsi pose...",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3 py-1.5 text-xs font-bold text-[#0B4FA3]"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Pose
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {m.poses.map((pose, idx) => (
              <div key={pose.id} className="rounded-2xl border border-slate-200 p-4 space-y-2.5 bg-[#F1F5FB]/40">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={pose.label}
                    onChange={(e) => {
                      const next = [...m.poses];
                      next[idx] = { ...pose, label: e.target.value };
                      updateMascot({ poses: next });
                    }}
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold"
                  />
                  {m.poses.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateMascot({ poses: m.poses.filter((_, i) => i !== idx) })
                      }
                      className="rounded-lg bg-rose-50 p-1.5 text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <ImageUploadField
                  label="Gambar Pose"
                  value={pose.imageUrl}
                  onChange={(url) => {
                    const next = [...m.poses];
                    next[idx] = { ...pose, imageUrl: url || "/images/mascot-front.png" };
                    updateMascot({ poses: next });
                  }}
                  recommendedSize="800 × 800 px – 1200 × 1200 px (PNG transparan) • Maks. 5 MB"
                />
                <textarea
                  rows={2}
                  value={pose.detail}
                  onChange={(e) => {
                    const next = [...m.poses];
                    next[idx] = { ...pose, detail: e.target.value };
                    updateMascot({ poses: next });
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Mascot Assistant */}
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <h3 className="font-heading text-sm font-bold text-[#0B4FA3]">
            Pemandu Maskot Mengambang (Pojok Kanan Bawah)
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                Nama Asisten Maskot
              </label>
              <input
                type="text"
                value={m.assistantName}
                onChange={(e) => updateMascot({ assistantName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <ImageUploadField
              label="Ikon Avatar Pemandu"
              value={m.assistantAvatarUrl}
              onChange={(url) =>
                updateMascot({ assistantAvatarUrl: url || "/images/mascot-front.png" })
              }
              recommendedSize="512 × 512 px (Persegi 1:1, PNG transparan) • Maks. 5 MB"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-[#0A1F4D]">
                Balon Pesan Mengikuti Scroll ({m.assistantTips.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  updateMascot({
                    assistantTips: [
                      ...m.assistantTips,
                      { text: "Tips baru...", href: "/tentang" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-bold text-[#0B4FA3]"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Tips
              </button>
            </div>
            {m.assistantTips.map((tip, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-12 items-center">
                <input
                  type="text"
                  value={tip.text}
                  onChange={(e) => {
                    const next = [...m.assistantTips];
                    next[idx] = { ...tip, text: e.target.value };
                    updateMascot({ assistantTips: next });
                  }}
                  className="sm:col-span-8 rounded-xl border border-slate-200 px-3 py-1.5 text-sm"
                />
                <input
                  type="text"
                  value={tip.href}
                  onChange={(e) => {
                    const next = [...m.assistantTips];
                    next[idx] = { ...tip, href: e.target.value };
                    updateMascot({ assistantTips: next });
                  }}
                  placeholder="/rekrutmen"
                  className="sm:col-span-3 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateMascot({
                      assistantTips: m.assistantTips.filter((_, i) => i !== idx),
                    })
                  }
                  className="sm:col-span-1 rounded-xl bg-rose-50 p-2 text-rose-700 flex justify-center"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-6 py-2.5 text-xs font-bold text-white"
        >
          <Save className="h-4 w-4" />
          Simpan Maskot &amp; Pemandu
        </button>
      </div>
    </form>
  );
}

