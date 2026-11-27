"use client";

import { Plus, Save, Trash2 } from "lucide-react";
import type { PartnerItem, SiteSettings } from "@/lib/types";
import { ImageUploadField } from "@/components/admin/ImageUploadField";

export function BrandPartnersTab({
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
  const addPartner = () => {
    const newPartner: PartnerItem = {
      id: `partner-${Date.now()}`,
      name: "Nama Institusi / Mitra Baru",
      shortName: "Mitra",
      role: "Mitra Kolaborasi",
      description: "Deskripsi peran kerja sama bersama GenBI Komisariat PNL.",
      logoUrl: "",
      isPlaceholder: false,
      placeholderBadgeText: "",
      websiteUrl: "https://",
    };
    setSettings((prev) => ({ ...prev, partners: [...prev.partners, newPartner] }));
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSaveSections(
          [
            { section: "general", value: settings.general },
            { section: "hero", value: settings.hero },
            { section: "partners", value: settings.partners },
          ],
          "Logo Brand, PNL & Bank Indonesia"
        );
      }}
      className="space-y-6"
    >
      {/* Brand Logos */}
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
        <div>
          <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
            Logo Utama &amp; Identitas Visual GenBI PNL
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Unggah gambar PNG/SVG/JPG/WebP atau tempel URL logo untuk Navbar, Splash Screen, Footer, dan Hero Maskot.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-4 bg-[#F1F5FB]/40">
            <ImageUploadField
              label="Logo Emblem (Navbar & Splash Screen)"
              value={settings.general.logoEmblemUrl}
              onChange={(url) =>
                setSettings((prev) => ({
                  ...prev,
                  general: { ...prev.general, logoEmblemUrl: url || "/images/logo-emblem.png" },
                }))
              }
              placeholder="/images/logo-emblem.png"
              recommendedSize="512 × 512 px (Persegi 1:1, PNG/SVG transparan) • Maks. 5 MB"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 p-4 bg-[#F1F5FB]/40">
            <ImageUploadField
              label="Logo Lengkap (Footer & Halaman Tentang)"
              value={settings.general.logoFullUrl}
              onChange={(url) =>
                setSettings((prev) => ({
                  ...prev,
                  general: { ...prev.general, logoFullUrl: url || "/images/logo-genbi-pnl.png" },
                }))
              }
              placeholder="/images/logo-genbi-pnl.png"
              recommendedSize="800 × 800 px atau 1024 × 1024 px (Persegi 1:1, PNG/SVG) • Maks. 5 MB"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 p-4 bg-[#F1F5FB]/40">
          <ImageUploadField
            label="Foto Maskot Utama (Hero Beranda & Splash Screen)"
            value={settings.hero.mascotImageUrl}
            onChange={(url) =>
              setSettings((prev) => ({
                ...prev,
                hero: { ...prev.hero, mascotImageUrl: url || "/images/mascot-front.png" },
              }))
            }
            placeholder="/images/mascot-front.png"
            recommendedSize="800 × 800 px – 1200 × 1200 px (PNG transparan) • Maks. 5 MB"
          />
        </div>
      </div>

      {/* Partner Logos (PNL & Bank Indonesia + Others) */}
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
              Logo &amp; Teks Institusi Mitra (PNL &amp; Bank Indonesia)
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Unggah logo resmi Politeknik Negeri Lhokseumawe &amp; Bank Indonesia, ubah nama/peran/deskripsi, atau tambahkan mitra baru.
            </p>
          </div>
          <button
            type="button"
            onClick={addPartner}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] border border-[#0B4FA3]/20 px-4 py-2 text-xs font-bold text-[#0B4FA3] hover:bg-blue-100 shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Institusi / Mitra
          </button>
        </div>

        <div className="space-y-4">
          {settings.partners.map((partner, idx) => {
            const updatePartner = (patch: Partial<PartnerItem>) => {
              const next = [...settings.partners];
              next[idx] = { ...partner, ...patch };
              setSettings((prev) => ({ ...prev, partners: next }));
            };

            return (
              <div
                key={partner.id}
                className="rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 bg-[#F1F5FB]/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#0B4FA3]">
                    Institusi #{idx + 1} • {partner.shortName || partner.name}
                  </span>
                  {settings.partners.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((prev) => ({
                          ...prev,
                          partners: prev.partners.filter((_, i) => i !== idx),
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  )}
                </div>

                <ImageUploadField
                  label={`Logo Resmi — ${partner.name}`}
                  value={partner.logoUrl || ""}
                  onChange={(url) =>
                    updatePartner({
                      logoUrl: url,
                      isPlaceholder: url ? false : partner.isPlaceholder,
                    })
                  }
                  placeholder="Upload file PNG/SVG atau tempel URL logo resmi"
                  recommendedSize="512 × 512 px (Persegi 1:1, PNG/SVG latar transparan) • Maks. 5 MB"
                />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                      Nama Resmi Institusi
                    </label>
                    <input
                      type="text"
                      value={partner.name}
                      onChange={(e) => updatePartner({ name: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                      Singkatan (Tampil Jika Belum Ada Logo)
                    </label>
                    <input
                      type="text"
                      value={partner.shortName}
                      onChange={(e) => updatePartner({ shortName: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                      Label Peran
                    </label>
                    <input
                      type="text"
                      value={partner.role}
                      onChange={(e) => updatePartner({ role: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                      Website Resmi
                    </label>
                    <input
                      type="url"
                      value={partner.websiteUrl || ""}
                      onChange={(e) => updatePartner({ websiteUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                    Deskripsi Singkat
                  </label>
                  <textarea
                    rows={2}
                    value={partner.description}
                    onChange={(e) => updatePartner({ description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={partner.isPlaceholder}
                      onChange={(e) => updatePartner({ isPlaceholder: e.target.checked })}
                    />
                    Tampilkan lencana status bila logo kosong
                  </label>
                  {partner.isPlaceholder && (
                    <input
                      type="text"
                      value={partner.placeholderBadgeText || ""}
                      onChange={(e) => updatePartner({ placeholderBadgeText: e.target.value })}
                      placeholder="Teks lencana (opsional)"
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-6 py-2.5 text-xs font-bold text-white"
        >
          <Save className="h-4 w-4" />
          Simpan Semua Logo Brand &amp; Mitra
        </button>
      </div>
    </form>
  );
}

