"use client";

import { Save } from "lucide-react";
import type { PagesSettings, SiteSettings } from "@/lib/types";

export function HomeStatsTab({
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
  const { hero, stats } = settings;
  const home = settings.pages.home;

  const updateHero = (patch: Partial<SiteSettings["hero"]>) =>
    setSettings((prev) => ({ ...prev, hero: { ...prev.hero, ...patch } }));

  const updateStats = (patch: Partial<SiteSettings["stats"]>) =>
    setSettings((prev) => ({ ...prev, stats: { ...prev.stats, ...patch } }));

  const updateHome = (patch: Partial<PagesSettings["home"]>) =>
    setSettings((prev) => ({
      ...prev,
      pages: { ...prev.pages, home: { ...prev.pages.home, ...patch } },
    }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSaveSections(
          [
            { section: "hero", value: settings.hero },
            { section: "stats", value: settings.stats },
            { section: "pages", value: settings.pages },
          ],
          "Hero, Statistik & Semua Teks Beranda"
        );
      }}
      className="space-y-6"
    >
      {/* Hero */}
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
          Hero Beranda &amp; Lencana Maskot
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Headline Utama
            </label>
            <input
              type="text"
              value={hero.headline}
              onChange={(e) => updateHero({ headline: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Teks Highlight Gradien
            </label>
            <input
              type="text"
              value={hero.highlightText}
              onChange={(e) => updateHero({ highlightText: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
            Subjudul Hero
          </label>
          <textarea
            rows={3}
            value={hero.subheadline}
            onChange={(e) => updateHero({ subheadline: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Tombol Utama Hero (Label)
            </label>
            <input
              type="text"
              value={hero.primaryCtaLabel}
              onChange={(e) => updateHero({ primaryCtaLabel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Tombol Utama Hero (Link Tujuan)
            </label>
            <input
              type="text"
              value={hero.primaryCtaHref}
              onChange={(e) => updateHero({ primaryCtaHref: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Tombol Kedua Hero (Label)
            </label>
            <input
              type="text"
              value={hero.secondaryCtaLabel}
              onChange={(e) => updateHero({ secondaryCtaLabel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Tombol Kedua Hero (Link Tujuan)
            </label>
            <input
              type="text"
              value={hero.secondaryCtaHref}
              onChange={(e) => updateHero({ secondaryCtaHref: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Tautan Visi &amp; Logo di Hero
            </label>
            <input
              type="text"
              value={hero.visionLinkLabel}
              onChange={(e) => updateHero({ visionLinkLabel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Ucapan Pembuka Pemandu Maskot
            </label>
            <input
              type="text"
              value={hero.mascotGreeting}
              onChange={(e) => updateHero({ mascotGreeting: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Tag Kartu Maskot Hero
            </label>
            <input
              type="text"
              value={hero.mascotBadgeTag}
              onChange={(e) => updateHero({ mascotBadgeTag: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Judul Kartu Maskot Hero &amp; Tombol Pose
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={hero.mascotBadgeTitle}
                onChange={(e) => updateHero({ mascotBadgeTitle: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={hero.mascotPoseBtnLabel}
                onChange={(e) => updateHero({ mascotPoseBtnLabel: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
          4 Kartu Statistik Dampak (Angka &amp; Teks)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              { valKey: "activeMembers", lblKey: "activeMembersLabel", subKey: "activeMembersSub", title: "Statistik 1" },
              { valKey: "totalPrograms", lblKey: "totalProgramsLabel", subKey: "totalProgramsSub", title: "Statistik 2" },
              { valKey: "partnerSchools", lblKey: "partnerSchoolsLabel", subKey: "partnerSchoolsSub", title: "Statistik 3" },
              { valKey: "beneficiariesCount", lblKey: "beneficiariesLabel", subKey: "beneficiariesSub", title: "Statistik 4" },
            ] as const
          ).map((item) => (
            <div key={item.valKey} className="rounded-2xl border border-slate-200 p-4 space-y-2.5 bg-[#F1F5FB]/40">
              <p className="text-xs font-extrabold uppercase text-[#0B4FA3]">{item.title}</p>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  value={stats[item.valKey]}
                  onChange={(e) => updateStats({ [item.valKey]: Number(e.target.value) })}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold"
                />
                <input
                  type="text"
                  value={stats[item.lblKey]}
                  onChange={(e) => updateStats({ [item.lblKey]: e.target.value })}
                  placeholder="Label utama"
                  className="col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                value={stats[item.subKey]}
                onChange={(e) => updateStats({ [item.subKey]: e.target.value })}
                placeholder="Keterangan singkat di bawah angka"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
              />
            </div>
          ))}
        </div>
      </div>

      {/* All Home Section Texts */}
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
          Teks Seluruh Seksi Halaman Beranda
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["countdownBadge", "Badge Countdown Agenda"],
              ["countdownBtnLabel", "Tombol Countdown Agenda"],
              ["programsBadge", "Badge Seksi Program"],
              ["programsTitle", "Judul Seksi Program"],
              ["programsHighlight", "Highlight Seksi Program"],
              ["programsCtaLabel", "Tombol Semua Program"],
              ["newsBadge", "Badge Seksi Berita"],
              ["newsTitle", "Judul Seksi Berita"],
              ["newsHighlight", "Highlight Seksi Berita"],
              ["newsCtaLabel", "Tombol Arsip Berita"],
              ["literacyBadge", "Badge Seksi Literasi"],
              ["literacyTitle", "Judul Seksi Literasi"],
              ["literacyHighlight", "Highlight Seksi Literasi"],
              ["literacyCtaLabel", "Tombol Buka Literasi"],
              ["showcaseBadge", "Badge Seksi Prestasi"],
              ["showcaseTitle", "Judul Seksi Prestasi"],
              ["showcaseCtaLabel", "Tombol Semua Prestasi"],
              ["instagramBannerBadge", "Badge Banner Instagram"],
              ["instagramBannerTitle", "Judul Banner Instagram"],
              ["instagramBannerCta", "Tombol Banner Instagram"],
              ["partnersBadge", "Badge Seksi Mitra"],
              ["partnersTitle", "Judul Seksi Mitra"],
              ["recruitmentPrimaryBtnLabel", "Tombol Utama Rekrutmen Beranda"],
              ["recruitmentSecondaryBtnLabel", "Tombol Kedua Rekrutmen Beranda"],
            ] as Array<[keyof PagesSettings["home"], string]>
          ).map(([key, label]) => (
            <div key={key}>
              <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                {label}
              </label>
              <input
                type="text"
                value={home[key]}
                onChange={(e) => updateHome({ [key]: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Subjudul Seksi Program
            </label>
            <textarea
              rows={2}
              value={home.programsSubtitle}
              onChange={(e) => updateHome({ programsSubtitle: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Subjudul Seksi Literasi
            </label>
            <textarea
              rows={2}
              value={home.literacySubtitle}
              onChange={(e) => updateHome({ literacySubtitle: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Subjudul Banner Instagram
            </label>
            <textarea
              rows={2}
              value={home.instagramBannerSubtitle}
              onChange={(e) => updateHome({ instagramBannerSubtitle: e.target.value })}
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
          Simpan Hero, Statistik &amp; Teks Beranda
        </button>
      </div>
    </form>
  );
}

