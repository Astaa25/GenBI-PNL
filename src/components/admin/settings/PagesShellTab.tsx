"use client";

import { Save } from "lucide-react";
import type { PageHeroText, PagesSettings, SiteSettings } from "@/lib/types";

type SimplePageKey = "pengurus" | "program" | "agenda" | "berita" | "galeri" | "maskot";

const SIMPLE_PAGES: Array<{ key: SimplePageKey; label: string }> = [
  { key: "pengurus", label: "Halaman Struktur Pengurus (/pengurus)" },
  { key: "program", label: "Halaman Program & Kegiatan (/program)" },
  { key: "agenda", label: "Halaman Agenda (/agenda)" },
  { key: "berita", label: "Halaman Berita & Artikel (/berita)" },
  { key: "galeri", label: "Halaman Galeri Album (/galeri)" },
  { key: "maskot", label: "Halaman Profil Maskot (/maskot)" },
];

export function PagesShellTab({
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
  const { general, pages } = settings;

  const updateGeneral = (patch: Partial<SiteSettings["general"]>) =>
    setSettings((prev) => ({ ...prev, general: { ...prev.general, ...patch } }));

  const updatePageHero = <K extends keyof Omit<PagesSettings, "home">>(
    pageKey: K,
    patch: Partial<PagesSettings[K]>
  ) =>
    setSettings((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        [pageKey]: { ...prev.pages[pageKey], ...patch },
      },
    }));

  const renderHeroInputs = (pageKey: keyof Omit<PagesSettings, "home">, label: string) => {
    const val = pages[pageKey] as PageHeroText;
    return (
      <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-[#F1F5FB]/40">
        <h3 className="font-heading text-sm font-bold text-[#0B4FA3]">{label}</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={val.badge}
            onChange={(e) => updatePageHero(pageKey, { badge: e.target.value } as Partial<PagesSettings[typeof pageKey]>)}
            placeholder="Badge Atas"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
          />
          <input
            type="text"
            value={val.title}
            onChange={(e) => updatePageHero(pageKey, { title: e.target.value } as Partial<PagesSettings[typeof pageKey]>)}
            placeholder="Judul"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold"
          />
          <input
            type="text"
            value={val.highlight}
            onChange={(e) => updatePageHero(pageKey, { highlight: e.target.value } as Partial<PagesSettings[typeof pageKey]>)}
            placeholder="Highlight Cyan"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
          />
          <input
            type="text"
            value={val.breadcrumbLabel}
            onChange={(e) => updatePageHero(pageKey, { breadcrumbLabel: e.target.value } as Partial<PagesSettings[typeof pageKey]>)}
            placeholder="Breadcrumb"
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
          />
        </div>
        <textarea
          rows={2}
          value={val.subtitle}
          onChange={(e) => updatePageHero(pageKey, { subtitle: e.target.value } as Partial<PagesSettings[typeof pageKey]>)}
          placeholder="Subjudul"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
        />
      </div>
    );
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSaveSections(
          [
            { section: "pages", value: settings.pages },
            { section: "general", value: settings.general },
          ],
          "Semua Teks Halaman, Navbar, Splash & Footer"
        );
      }}
      className="space-y-6"
    >
      {/* Page Hero Texts */}
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
          Header &amp; Teks Halaman Publik Lainnya
        </h2>

        {SIMPLE_PAGES.map((p) => (
          <div key={p.key}>{renderHeroInputs(p.key, p.label)}</div>
        ))}

        {/* Literasi extras */}
        <div className="space-y-3">
          {renderHeroInputs("literasi", "Halaman Pojok Literasi (/literasi)")}
          <div className="grid gap-3 sm:grid-cols-3 rounded-2xl border border-slate-200 p-4 bg-[#F1F5FB]/40">
            <input
              type="text"
              value={pages.literasi.bannerBadge}
              onChange={(e) => updatePageHero("literasi", { bannerBadge: e.target.value })}
              placeholder="Badge Banner Maskot Literasi"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
            <input
              type="text"
              value={pages.literasi.bannerTitle}
              onChange={(e) => updatePageHero("literasi", { bannerTitle: e.target.value })}
              placeholder="Judul Banner Literasi"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold"
            />
            <input
              type="text"
              value={pages.literasi.bannerSubtitle}
              onChange={(e) => updatePageHero("literasi", { bannerSubtitle: e.target.value })}
              placeholder="Keterangan Banner Literasi"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
          </div>
        </div>

        {/* Prestasi extras */}
        <div className="space-y-3">
          {renderHeroInputs("prestasi", "Halaman Prestasi & Testimoni (/prestasi)")}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 rounded-2xl border border-slate-200 p-4 bg-[#F1F5FB]/40">
            <input
              type="text"
              value={pages.prestasi.achievementsBadge}
              onChange={(e) => updatePageHero("prestasi", { achievementsBadge: e.target.value })}
              placeholder="Badge Daftar Prestasi"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
            <input
              type="text"
              value={pages.prestasi.achievementsTitle}
              onChange={(e) => updatePageHero("prestasi", { achievementsTitle: e.target.value })}
              placeholder="Judul Daftar Prestasi"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold"
            />
            <input
              type="text"
              value={pages.prestasi.testimonialsBadge}
              onChange={(e) => updatePageHero("prestasi", { testimonialsBadge: e.target.value })}
              placeholder="Badge Testimoni"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
            <input
              type="text"
              value={pages.prestasi.testimonialsTitle}
              onChange={(e) => updatePageHero("prestasi", { testimonialsTitle: e.target.value })}
              placeholder="Judul Testimoni"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-bold"
            />
          </div>
        </div>

        {/* Kontak extras */}
        <div className="space-y-3">
          {renderHeroInputs("kontak", "Halaman Kontak & Aspirasi (/kontak)")}
          <div className="grid gap-3 sm:grid-cols-2 rounded-2xl border border-slate-200 p-4 bg-[#F1F5FB]/40">
            <input
              type="text"
              value={pages.kontak.officeTitle}
              onChange={(e) => updatePageHero("kontak", { officeTitle: e.target.value })}
              placeholder="Judul Kartu Sekretariat"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
            />
            <input
              type="text"
              value={pages.kontak.hoursTitle}
              onChange={(e) => updatePageHero("kontak", { hoursTitle: e.target.value })}
              placeholder="Judul Jam Layanan"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
            />
            <input
              type="text"
              value={pages.kontak.formTitle}
              onChange={(e) => updatePageHero("kontak", { formTitle: e.target.value })}
              placeholder="Judul Formulir Aspirasi"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm"
            />
            <input
              type="text"
              value={pages.kontak.formSubtitle}
              onChange={(e) => updatePageHero("kontak", { formSubtitle: e.target.value })}
              placeholder="Subjudul Formulir Aspirasi"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
            <textarea
              rows={2}
              value={pages.kontak.hoursDescription}
              onChange={(e) => updatePageHero("kontak", { hoursDescription: e.target.value })}
              placeholder="Keterangan Jam Layanan"
              className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
            />
          </div>
        </div>
      </div>

      {/* General, Navbar, Splash & Footer */}
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
        <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
          Info Umum, Navigasi, Splash Screen &amp; Footer
        </h2>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["siteName", "Nama Resmi Lengkap"],
              ["shortName", "Nama Singkat Navbar"],
              ["navbarSubtitle", "Subjudul Bawah Logo Navbar"],
              ["tagline", "Tagline Organisasi"],
              ["registrationButtonLabel", "Tombol CTA Navbar"],
              ["email", "Email Resmi"],
              ["phone", "Nomor Telepon / WA"],
              ["instagramHandle", "Handle Instagram"],
              ["instagramUrl", "URL Instagram"],
              ["youtubeUrl", "URL YouTube"],
              ["tiktokUrl", "URL TikTok"],
              ["linkedinUrl", "URL LinkedIn"],
            ] as const
          ).map(([k, lbl]) => (
            <div key={k}>
              <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                {lbl}
              </label>
              <input
                type="text"
                value={general[k]}
                onChange={(e) => updateGeneral({ [k]: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Deskripsi Organisasi (Footer)
            </label>
            <textarea
              rows={2}
              value={general.description}
              onChange={(e) => updateGeneral({ description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Alamat Sekretariat
            </label>
            <textarea
              rows={2}
              value={general.address}
              onChange={(e) => updateGeneral({ address: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Navigation labels */}
        <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-[#F1F5FB]/40">
          <h3 className="text-xs font-bold uppercase text-[#0B4FA3]">
            Label Menu Navigasi &amp; Footer
          </h3>
          <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-4 lg:grid-cols-6">
            {(Object.keys(general.navLabels) as Array<keyof typeof general.navLabels>).map((navKey) => (
              <div key={navKey}>
                <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-0.5">
                  {navKey}
                </label>
                <input
                  type="text"
                  value={general.navLabels[navKey]}
                  onChange={(e) =>
                    updateGeneral({
                      navLabels: { ...general.navLabels, [navKey]: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Splash & Footer titles */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5 bg-[#F1F5FB]/40">
            <h3 className="text-xs font-bold uppercase text-[#0B4FA3]">Teks Splash Screen</h3>
            {(
              [
                ["splashBadgeText", "Badge"],
                ["splashTitle", "Judul"],
                ["splashHighlight", "Highlight"],
                ["splashSubtitle", "Subjudul"],
                ["splashLoadingText", "Teks Loading"],
                ["splashSkipText", "Tombol Lewati"],
              ] as const
            ).map(([k, lbl]) => (
              <input
                key={k}
                type="text"
                value={general[k]}
                onChange={(e) => updateGeneral({ [k]: e.target.value })}
                placeholder={lbl}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5 bg-[#F1F5FB]/40">
            <h3 className="text-xs font-bold uppercase text-[#0B4FA3]">Teks Kolom Footer</h3>
            {(
              [
                ["footerExploreTitle", "Judul Kolom 1"],
                ["footerServicesTitle", "Judul Kolom 2"],
                ["footerContactTitle", "Judul Kolom 3"],
                ["footerCopyrightText", "Teks Copyright Kustom"],
                ["footerBottomNote", "Catatan Bawah"],
              ] as const
            ).map(([k, lbl]) => (
              <input
                key={k}
                type="text"
                value={(general[k] as string | undefined) ?? ""}
                onChange={(e) => updateGeneral({ [k]: e.target.value })}
                placeholder={lbl}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-6 py-2.5 text-xs font-bold text-white"
        >
          <Save className="h-4 w-4" />
          Simpan Semua Teks Halaman &amp; Navigasi
        </button>
      </div>
    </form>
  );
}

