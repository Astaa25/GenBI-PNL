"use client";

import { Save } from "lucide-react";
import type { PagesSettings, SiteSettings } from "@/lib/types";

export function ContactTab({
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
  const kontak = pages.kontak;

  const updateGeneral = (patch: Partial<SiteSettings["general"]>) =>
    setSettings((prev) => ({ ...prev, general: { ...prev.general, ...patch } }));

  const updateKontak = (patch: Partial<PagesSettings["kontak"]>) =>
    setSettings((prev) => ({
      ...prev,
      pages: { ...prev.pages, kontak: { ...prev.pages.kontak, ...patch } },
    }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSaveSections(
          [
            { section: "general", value: settings.general },
            { section: "pages", value: settings.pages },
          ],
          "Kontak, Sekretariat, Media Sosial & Formulir Aspirasi"
        );
      }}
      className="space-y-6"
    >
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
            Info Kontak Resmi, Lokasi &amp; Media Sosial
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Seluruh kontak ini tampil di halaman Kontak &amp; Aspirasi (/kontak) serta Footer website.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["email", "Email Resmi Sekretariat"],
              ["phone", "Nomor Telepon / HP Pengurus"],
              ["whatsappUrl", "URL WhatsApp Resmi (Opsional)"],
              ["mapsUrl", "Link Google Maps Sekretariat (Opsional)"],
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
                value={general[k] ?? ""}
                onChange={(e) => updateGeneral({ [k]: e.target.value })}
                placeholder={k.includes("Url") ? "https://..." : ""}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
            Alamat Lengkap Sekretariat
          </label>
          <textarea
            rows={2}
            value={general.address}
            onChange={(e) => updateGeneral({ address: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
            Pengaturan Footer Website
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Atur deskripsi organisasi, judul kolom navigasi Footer, teks hak cipta, dan catatan bagian bawah Footer.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["footerExploreTitle", "Judul Kolom Footer 1 (Jelajahi)"],
              ["footerServicesTitle", "Judul Kolom Footer 2 (Layanan)"],
              ["footerContactTitle", "Judul Kolom Footer 3 (Kontak)"],
              ["footerCopyrightText", "Teks Copyright Kustom (Kosong = Otomatis)"],
              ["footerBottomNote", "Catatan Kanan Bawah Footer"],
            ] as const
          ).map(([k, lbl]) => (
            <div key={k}>
              <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                {lbl}
              </label>
              <input
                type="text"
                value={(general[k] as string | undefined) ?? ""}
                onChange={(e) => updateGeneral({ [k]: e.target.value })}
                placeholder={k === "footerCopyrightText" ? "© 2026 GenBI Komisariat PNL..." : ""}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
            Deskripsi Singkat di Footer (Bawah Logo)
          </label>
          <textarea
            rows={2}
            value={general.description}
            onChange={(e) => updateGeneral({ description: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5 bg-[#F1F5FB]/40">
          <p className="text-[11px] font-bold uppercase text-[#0B4FA3]">
            Label Daftar Link Footer &amp; Navbar
          </p>
          <div className="grid gap-2 grid-cols-2 sm:grid-cols-4 lg:grid-cols-6">
            {(
              [
                ["about", "Tentang"],
                ["members", "Pengurus"],
                ["programs", "Program"],
                ["events", "Agenda"],
                ["news", "Berita"],
                ["literacy", "Literasi"],
                ["recruitment", "Beasiswa BI"],
                ["gallery", "Galeri"],
                ["achievements", "Prestasi"],
                ["mascot", "Maskot"],
                ["contact", "Kontak"],
              ] as const
            ).map(([navKey, lbl]) => (
              <div key={navKey}>
                <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-0.5">
                  {lbl}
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
      </div>

      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
        <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
          Teks Halaman Kontak &amp; Formulir Aspirasi (/kontak)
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
                value={kontak[k]}
                onChange={(e) => updateKontak({ [k]: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          ))}
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
            Subjudul Header Halaman Kontak
          </label>
          <textarea
            rows={2}
            value={kontak.subtitle}
            onChange={(e) => updateKontak({ subtitle: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Judul Kartu Sekretariat
            </label>
            <input
              type="text"
              value={kontak.officeTitle}
              onChange={(e) => updateKontak({ officeTitle: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Judul Jam Layanan
            </label>
            <input
              type="text"
              value={kontak.hoursTitle}
              onChange={(e) => updateKontak({ hoursTitle: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Label Link Peta Lokasi
            </label>
            <input
              type="text"
              value={kontak.mapsLabel ?? "Buka Peta Lokasi"}
              onChange={(e) => updateKontak({ mapsLabel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Label Link Chat WhatsApp
            </label>
            <input
              type="text"
              value={kontak.whatsappLabel ?? "Chat WhatsApp Resmi"}
              onChange={(e) => updateKontak({ whatsappLabel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Keterangan Jam Layanan Pengurus
            </label>
            <textarea
              rows={2}
              value={kontak.hoursDescription}
              onChange={(e) => updateKontak({ hoursDescription: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Judul Formulir Aspirasi
            </label>
            <input
              type="text"
              value={kontak.formTitle}
              onChange={(e) => updateKontak({ formTitle: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Teks Tombol Kirim Pesan
            </label>
            <input
              type="text"
              value={kontak.submitLabel ?? "Kirim Pesan"}
              onChange={(e) => updateKontak({ submitLabel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Subjudul Formulir
            </label>
            <input
              type="text"
              value={kontak.formSubtitle}
              onChange={(e) => updateKontak({ formSubtitle: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Judul Pesan Terkirim
            </label>
            <input
              type="text"
              value={kontak.successTitle ?? "Terima kasih! Pesan Anda telah kami terima."}
              onChange={(e) => updateKontak({ successTitle: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Keterangan Lanjutan Setelah Terkirim
            </label>
            <input
              type="text"
              value={
                kontak.successMessage ??
                "Tim Publikasi & BPH GenBI PNL akan meninjau dan merespons melalui email Anda."
              }
              onChange={(e) => updateKontak({ successMessage: e.target.value })}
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
          Simpan Kontak, Footer, Medsos &amp; Halaman Aspirasi
        </button>
      </div>
    </form>
  );
}

