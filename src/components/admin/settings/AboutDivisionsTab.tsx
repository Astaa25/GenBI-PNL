"use client";

import { useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import type { Division, PagesSettings, SiteSettings } from "@/lib/types";
import { DIVISION_ICON_OPTIONS } from "@/components/ui/BrandIcons";

export function AboutDivisionsTab({
  settings,
  setSettings,
  divisions,
  setDivisions,
  saving,
  onSaveSections,
  onSaveDivision,
  onDeleteDivision,
}: {
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
  divisions: Division[];
  setDivisions: React.Dispatch<React.SetStateAction<Division[]>>;
  saving: boolean;
  onSaveSections: (
    updates: Array<{ section: keyof SiteSettings; value: SiteSettings[keyof SiteSettings] }>,
    label: string
  ) => Promise<void>;
  onSaveDivision: (div: Omit<Division, "id"> & { id?: string }) => Promise<Division | null>;
  onDeleteDivision: (id: string, name: string) => Promise<boolean>;
}) {
  const { about } = settings;
  const pageText = settings.pages.tentang;
  const [savingDivId, setSavingDivId] = useState<string | null>(null);
  const [newDiv, setNewDiv] = useState<(Omit<Division, "id"> & { id?: string }) | null>(null);

  const updateAbout = (patch: Partial<SiteSettings["about"]>) =>
    setSettings((prev) => ({ ...prev, about: { ...prev.about, ...patch } }));

  const updateTentang = (patch: Partial<PagesSettings["tentang"]>) =>
    setSettings((prev) => ({
      ...prev,
      pages: { ...prev.pages, tentang: { ...prev.pages.tentang, ...patch } },
    }));

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSaveSections(
            [
              { section: "about", value: settings.about },
              { section: "pages", value: settings.pages },
            ],
            "Tentang, Sejarah, Visi Misi & Filosofi Logo"
          );
        }}
        className="space-y-6"
      >
        {/* Header & Sejarah */}
        <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
            Header Halaman &amp; Sejarah GenBI PNL
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["badge", "Badge Header"],
                ["title", "Judul Header"],
                ["highlight", "Highlight Header"],
                ["breadcrumbLabel", "Breadcrumb"],
              ] as const
            ).map(([k, lbl]) => (
              <div key={k}>
                <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                  {lbl}
                </label>
                <input
                  type="text"
                  value={pageText[k]}
                  onChange={(e) => updateTentang({ [k]: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Subjudul Header Halaman Tentang
            </label>
            <textarea
              rows={2}
              value={pageText.subtitle}
              onChange={(e) => updateTentang({ subtitle: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                Badge Seksi Sejarah
              </label>
              <input
                type="text"
                value={pageText.historyBadge}
                onChange={(e) => updateTentang({ historyBadge: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                Judul Seksi Sejarah
              </label>
              <input
                type="text"
                value={about.historyTitle}
                onChange={(e) => updateAbout({ historyTitle: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase text-[#0A1F4D]">
                Paragraf Sejarah ({about.historyParagraphs.length})
              </label>
              <button
                type="button"
                onClick={() =>
                  updateAbout({ historyParagraphs: [...about.historyParagraphs, "Paragraf baru..."] })
                }
                className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-bold text-[#0B4FA3]"
              >
                <Plus className="h-3.5 w-3.5" /> Paragraf
              </button>
            </div>
            {about.historyParagraphs.map((p, idx) => (
              <div key={idx} className="flex gap-2">
                <textarea
                  rows={2}
                  value={p}
                  onChange={(e) => {
                    const next = [...about.historyParagraphs];
                    next[idx] = e.target.value;
                    updateAbout({ historyParagraphs: next });
                  }}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                {about.historyParagraphs.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateAbout({
                        historyParagraphs: about.historyParagraphs.filter((_, i) => i !== idx),
                      })
                    }
                    className="rounded-xl bg-rose-50 px-3 text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                Judul Kartu Logo di Tentang
              </label>
              <input
                type="text"
                value={pageText.logoCardTitle}
                onChange={(e) => updateTentang({ logoCardTitle: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                Keterangan Kartu Logo di Tentang
              </label>
              <input
                type="text"
                value={pageText.logoCardCaption}
                onChange={(e) => updateTentang({ logoCardCaption: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Visi & Misi */}
        <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">Visi &amp; Misi</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={pageText.visionBadge}
              onChange={(e) => updateTentang({ visionBadge: e.target.value })}
              placeholder="Badge Visi"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={pageText.visionFooterTag}
              onChange={(e) => updateTentang({ visionFooterTag: e.target.value })}
              placeholder="Tag Bawah Kartu Visi"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={pageText.visionFooterLinkLabel}
              onChange={(e) => updateTentang({ visionFooterLinkLabel: e.target.value })}
              placeholder="Tautan Kartu Visi"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Teks Visi Komisariat
            </label>
            <textarea
              rows={2}
              value={about.vision}
              onChange={(e) => updateAbout({ vision: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={pageText.missionBadge}
              onChange={(e) => updateTentang({ missionBadge: e.target.value })}
              placeholder="Badge Misi"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={pageText.missionHeading}
              onChange={(e) => updateTentang({ missionHeading: e.target.value })}
              placeholder="Judul Misi"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase text-[#0A1F4D]">Poin Misi</label>
              <button
                type="button"
                onClick={() => updateAbout({ missions: [...about.missions, "Misi baru..."] })}
                className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-bold text-[#0B4FA3]"
              >
                <Plus className="h-3.5 w-3.5" /> Poin Misi
              </button>
            </div>
            {about.missions.map((m, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  value={m}
                  onChange={(e) => {
                    const next = [...about.missions];
                    next[idx] = e.target.value;
                    updateAbout({ missions: next });
                  }}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateAbout({ missions: about.missions.filter((_, i) => i !== idx) })
                  }
                  className="rounded-xl bg-rose-50 px-3 text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Filosofi Makna Logo */}
        <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
              Filosofi Elemen Logo GenBI PNL
            </h2>
            <button
              type="button"
              onClick={() =>
                updateAbout({
                  logoMeanings: [
                    ...about.logoMeanings,
                    {
                      id: `lm-${Date.now()}`,
                      symbol: "Elemen Baru",
                      title: "Makna Simbol",
                      description: "Penjelasan makna...",
                      accentColor: "#0B4FA3",
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3.5 py-1.5 text-xs font-bold text-[#0B4FA3]"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Elemen
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={pageText.logoMeaningsBadge}
              onChange={(e) => updateTentang({ logoMeaningsBadge: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={pageText.logoMeaningsTitle}
              onChange={(e) => updateTentang({ logoMeaningsTitle: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={pageText.logoMeaningsHighlight}
              onChange={(e) => updateTentang({ logoMeaningsHighlight: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {about.logoMeanings.map((lm, idx) => (
              <div key={lm.id} className="rounded-2xl border border-slate-200 p-3.5 space-y-2 bg-[#F1F5FB]/40">
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={lm.accentColor}
                    onChange={(e) => {
                      const next = [...about.logoMeanings];
                      next[idx] = { ...lm, accentColor: e.target.value };
                      updateAbout({ logoMeanings: next });
                    }}
                    className="h-8 w-10 rounded border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    value={lm.symbol}
                    onChange={(e) => {
                      const next = [...about.logoMeanings];
                      next[idx] = { ...lm, symbol: e.target.value };
                      updateAbout({ logoMeanings: next });
                    }}
                    placeholder="Nama Simbol"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateAbout({
                        logoMeanings: about.logoMeanings.filter((_, i) => i !== idx),
                      })
                    }
                    className="rounded-lg bg-rose-50 p-1.5 text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={lm.title}
                  onChange={(e) => {
                    const next = [...about.logoMeanings];
                    next[idx] = { ...lm, title: e.target.value };
                    updateAbout({ logoMeanings: next });
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-bold"
                />
                <textarea
                  rows={2}
                  value={lm.description}
                  onChange={(e) => {
                    const next = [...about.logoMeanings];
                    next[idx] = { ...lm, description: e.target.value };
                    updateAbout({ logoMeanings: next });
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-3 pt-2 border-t border-slate-100">
            <input
              type="text"
              value={pageText.partnersTitle}
              onChange={(e) => updateTentang({ partnersTitle: e.target.value })}
              placeholder="Judul Mitra di Tentang"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={pageText.partnersSubtitle}
              onChange={(e) => updateTentang({ partnersSubtitle: e.target.value })}
              placeholder="Subjudul Mitra di Tentang"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={pageText.partnersCtaLabel}
              onChange={(e) => updateTentang({ partnersCtaLabel: e.target.value })}
              placeholder="Tautan Mitra di Tentang"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          {/* Advisors / Pembina Editor */}
          <div className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-sm font-bold text-[#0A1F4D]">
                  Detail Pembina Resmi (Kampus &amp; Bank Indonesia)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Tampil pada bagian atas Bagan Struktur Organisasi (/pengurus) dan halaman Tentang (/tentang).
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateAbout({
                    advisors: [
                      ...(about.advisors ?? []),
                      {
                        id: `adv-${Date.now()}`,
                        name: "",
                        roleLabel: "",
                        institution: "",
                        nip: "",
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-bold text-[#0B4FA3]"
              >
                <Plus className="h-3.5 w-3.5" /> Pembina
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {(about.advisors ?? []).map((adv, idx) => (
                <div
                  key={adv.id}
                  className="rounded-2xl border border-slate-200 p-3.5 space-y-2 bg-[#F1F5FB]/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase text-[#0B4FA3]">
                      Pembina #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateAbout({
                          advisors: (about.advisors ?? []).filter((_, i) => i !== idx),
                        })
                      }
                      className="rounded-lg bg-rose-50 p-1.5 text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={adv.name}
                    onChange={(e) => {
                      const next = [...(about.advisors ?? [])];
                      next[idx] = { ...adv, name: e.target.value };
                      updateAbout({ advisors: next });
                    }}
                    placeholder="Nama Lengkap & Gelar"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-bold"
                  />
                  <input
                    type="text"
                    value={adv.roleLabel}
                    onChange={(e) => {
                      const next = [...(about.advisors ?? [])];
                      next[idx] = { ...adv, roleLabel: e.target.value };
                      updateAbout({ advisors: next });
                    }}
                    placeholder="Jabatan Pembina"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={adv.institution}
                    onChange={(e) => {
                      const next = [...(about.advisors ?? [])];
                      next[idx] = { ...adv, institution: e.target.value };
                      updateAbout({ advisors: next });
                    }}
                    placeholder="Instansi / Lembaga"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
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
            Simpan Halaman Tentang &amp; Visi Misi
          </button>
        </div>
      </form>

      {/* Divisions Editor */}
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
              Struktur BPH &amp; Divisi (Tambah, Edit &amp; Hapus)
            </h2>
            <p className="text-xs text-slate-600">
              Kelola atau tambahkan divisi baru yang tampil pada halaman Struktur Pengurus &amp; pilihan Program Kerja.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setNewDiv({
                name: "",
                slug: "",
                shortLabel: "",
                description: "",
                headName: "",
                iconName: "Users",
                accentColor: "#0B4FA3",
                sortOrder: divisions.length + 1,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-full btn-genbi-glow px-4 py-2 text-xs font-bold text-white shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Divisi Baru
          </button>
        </div>

        {newDiv && (
          <div className="rounded-2xl border border-[#0B4FA3]/30 bg-blue-50/40 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0B4FA3]">
                Divisi Baru
              </span>
              <button
                type="button"
                onClick={() => setNewDiv(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Batal
              </button>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="text"
                placeholder="Nama Lengkap Divisi *"
                value={newDiv.name}
                onChange={(e) => setNewDiv({ ...newDiv, name: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold"
              />
              <input
                type="text"
                placeholder="Label Singkat (misal Humas) *"
                value={newDiv.shortLabel}
                onChange={(e) => setNewDiv({ ...newDiv, shortLabel: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
              />
              <input
                type="text"
                placeholder="Ketua / Penanggung Jawab"
                value={newDiv.headName}
                onChange={(e) => setNewDiv({ ...newDiv, headName: e.target.value })}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <div className="flex items-center gap-2">
                <select
                  value={newDiv.iconName}
                  onChange={(e) => setNewDiv({ ...newDiv, iconName: e.target.value })}
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium"
                >
                  {DIVISION_ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <input
                  type="color"
                  value={newDiv.accentColor}
                  onChange={(e) => setNewDiv({ ...newDiv, accentColor: e.target.value })}
                  className="h-8 w-10 rounded border border-slate-200 bg-white"
                  title="Warna aksen divisi"
                />
                <input
                  type="number"
                  min={1}
                  value={newDiv.sortOrder}
                  onChange={(e) => setNewDiv({ ...newDiv, sortOrder: Number(e.target.value) || 1 })}
                  className="w-14 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs text-center"
                  title="Urutan tampil"
                />
              </div>
            </div>
            <textarea
              rows={2}
              placeholder="Deskripsi peran & program divisi *"
              value={newDiv.description}
              onChange={(e) => setNewDiv({ ...newDiv, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              disabled={savingDivId === "new"}
              onClick={async () => {
                setSavingDivId("new");
                try {
                  const saved = await onSaveDivision(newDiv);
                  if (saved) setNewDiv(null);
                } finally {
                  setSavingDivId(null);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0B4FA3] px-5 py-2 text-xs font-bold text-white hover:bg-[#0A1F4D]"
            >
              <Save className="h-3.5 w-3.5" />
              {savingDivId === "new" ? "Menambahkan..." : "Simpan Divisi Baru"}
            </button>
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {divisions.map((div, idx) => (
            <div key={div.id} className="rounded-2xl border border-slate-200 p-4 space-y-2.5 bg-[#F1F5FB]/40">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={div.name}
                  onChange={(e) => {
                    const next = [...divisions];
                    next[idx] = { ...div, name: e.target.value };
                    setDivisions(next);
                  }}
                  placeholder="Nama Divisi"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold"
                />
                <input
                  type="text"
                  value={div.shortLabel}
                  onChange={(e) => {
                    const next = [...divisions];
                    next[idx] = { ...div, shortLabel: e.target.value };
                    setDivisions(next);
                  }}
                  placeholder="Label Singkat"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={div.headName}
                  onChange={(e) => {
                    const next = [...divisions];
                    next[idx] = { ...div, headName: e.target.value };
                    setDivisions(next);
                  }}
                  placeholder="Nama Ketua / Penanggung Jawab"
                  className="flex-1 min-w-[140px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
                <select
                  value={div.iconName}
                  onChange={(e) => {
                    const next = [...divisions];
                    next[idx] = { ...div, iconName: e.target.value };
                    setDivisions(next);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                >
                  {DIVISION_ICON_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <input
                  type="color"
                  value={div.accentColor}
                  onChange={(e) => {
                    const next = [...divisions];
                    next[idx] = { ...div, accentColor: e.target.value };
                    setDivisions(next);
                  }}
                  className="h-8 w-9 rounded border border-slate-200 bg-white"
                  title="Warna aksen divisi"
                />
                <input
                  type="number"
                  min={1}
                  value={div.sortOrder}
                  onChange={(e) => {
                    const next = [...divisions];
                    next[idx] = { ...div, sortOrder: Number(e.target.value) || 1 };
                    setDivisions(next);
                  }}
                  className="w-14 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs text-center"
                  title="Urutan tampil"
                />
              </div>
              <textarea
                rows={2}
                value={div.description}
                onChange={(e) => {
                  const next = [...divisions];
                  next[idx] = { ...div, description: e.target.value };
                  setDivisions(next);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={savingDivId === div.id}
                  onClick={async () => {
                    setSavingDivId(div.id);
                    try {
                      await onSaveDivision(div);
                    } finally {
                      setSavingDivId(null);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0B4FA3] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#0A1F4D]"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingDivId === div.id ? "Menyimpan..." : `Simpan ${div.shortLabel}`}
                </button>
                {divisions.length > 1 && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!window.confirm(`Hapus divisi "${div.name}"?`)) return;
                      await onDeleteDivision(div.id, div.name);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bagan & Garis Struktur Organisasi Config (/pengurus) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSaveSections(
            [{ section: "pages", value: settings.pages }],
            "Teks Bagan Garis Struktur Pengurus"
          );
        }}
        className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4"
      >
        <div>
          <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
            Teks Bagan &amp; Garis Struktur Organisasi (/pengurus)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Atur judul diagram hirarki pembina, BPH, dan lima divisi pada halaman Struktur Pengurus.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Badge Atas Bagan Struktur
            </label>
            <input
              type="text"
              value={settings.pages.pengurus.orgChartBadge ?? "Bagan Hirarki Komisariat"}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  pages: {
                    ...prev.pages,
                    pengurus: { ...prev.pages.pengurus, orgChartBadge: e.target.value },
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Judul Bagan Struktur
            </label>
            <input
              type="text"
              value={settings.pages.pengurus.orgChartTitle ?? "Garis Struktur Organisasi Keseluruhan"}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  pages: {
                    ...prev.pages,
                    pengurus: { ...prev.pages.pengurus, orgChartTitle: e.target.value },
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Label Pembina Paling Atas
            </label>
            <input
              type="text"
              value={
                settings.pages.pengurus.orgChartPatronTitle ??
                "KPw Bank Indonesia Lhokseumawe & Politeknik Negeri Lhokseumawe"
              }
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  pages: {
                    ...prev.pages,
                    pengurus: { ...prev.pages.pengurus, orgChartPatronTitle: e.target.value },
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Subjudul Pembina
            </label>
            <input
              type="text"
              value={
                settings.pages.pengurus.orgChartPatronSub ?? "Pembina Resmi & Kampus Komisariat"
              }
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  pages: {
                    ...prev.pages,
                    pengurus: { ...prev.pages.pengurus, orgChartPatronSub: e.target.value },
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Deskripsi Singkat Bagan
            </label>
            <textarea
              rows={2}
              value={settings.pages.pengurus.orgChartSubtitle ?? ""}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  pages: {
                    ...prev.pages,
                    pengurus: { ...prev.pages.pengurus, orgChartSubtitle: e.target.value },
                  },
                }))
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-6 py-2.5 text-xs font-bold text-white"
        >
          <Save className="h-4 w-4" />
          Simpan Teks Bagan Struktur Pengurus
        </button>
      </form>
    </div>
  );
}

