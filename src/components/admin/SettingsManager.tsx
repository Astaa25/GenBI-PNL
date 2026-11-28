"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle } from "lucide-react";
import type { Division, SiteSettings } from "@/lib/types";
import { BrandPartnersTab } from "@/components/admin/settings/BrandPartnersTab";
import { HomeStatsTab } from "@/components/admin/settings/HomeStatsTab";
import { RecruitmentTab } from "@/components/admin/settings/RecruitmentTab";
import { AboutDivisionsTab } from "@/components/admin/settings/AboutDivisionsTab";
import { PagesShellTab } from "@/components/admin/settings/PagesShellTab";
import { MascotTab } from "@/components/admin/settings/MascotTab";
import { ContactTab } from "@/components/admin/settings/ContactTab";

type TabId = "logos" | "home" | "contact" | "mascot" | "recruitment" | "about" | "pages";

const TABS: Array<{ id: TabId; label: string; desc: string }> = [
  {
    id: "logos",
    label: "Logo Brand, PNL & BI",
    desc: "Mengatur logo emblem, logo lengkap navbar/footer, serta logo institusi mitra (Bank Indonesia & PNL).",
  },
  {
    id: "home",
    label: "Hero, Statistik & Beranda",
    desc: "Mengatur judul utama halaman depan (Beranda), tombol CTA, angka statistik capaian, dan teks per bagian beranda.",
  },
  {
    id: "contact",
    label: "Kontak, Footer & Medsos",
    desc: "Mengatur email resmi, nomor WhatsApp, alamat sekretariat, tautan media sosial, dan informasi di bagian Footer.",
  },
  {
    id: "mascot",
    label: "Maskot (Nama, Filosofi & Pemandu)",
    desc: "Mengatur nama maskot, filosofi, 3 pose gambar, serta teks asisten pemandu Sobat GenBI.",
  },
  {
    id: "recruitment",
    label: "Info Beasiswa BI",
    desc: "Mengatur status pendaftaran beasiswa, manfaat, persyaratan, linimasa seleksi, dan FAQ pada halaman Rekrutmen.",
  },
  {
    id: "about",
    label: "Tentang, Visi Misi & Divisi",
    desc: "Mengatur sejarah GenBI PNL, visi misi, makna logo, daftar pembina resmi, serta daftar divisi organisasi.",
  },
  {
    id: "pages",
    label: "Teks Semua Halaman & Navbar/Footer",
    desc: "Mengatur label menu navigasi, judul & subjudul hero di seluruh halaman publik, serta teks splash screen.",
  },
];

export function SettingsManager({
  initialSettings,
  initialDivisions,
  initialTab,
}: {
  initialSettings: SiteSettings;
  initialDivisions: Division[];
  initialTab?: string;
}) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [divisions, setDivisions] = useState(initialDivisions);
  const validTab = TABS.some((t) => t.id === initialTab) ? (initialTab as TabId) : "logos";
  const [tab, setTab] = useState<TabId>(validTab);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const saveSections = async (
    updates: Array<{ section: keyof SiteSettings; value: SiteSettings[keyof SiteSettings] }>,
    label: string
  ) => {
    setSaving(true);
    setStatus(null);
    try {
      for (const item of updates) {
        const res = await fetch("/api/admin/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item),
        });
        const json = await res.json();
        if (!res.ok) {
          setStatus({ type: "err", text: json.error || "Gagal menyimpan pengaturan." });
          return;
        }
      }
      setStatus({ type: "ok", text: `Pengaturan "${label}" berhasil disimpan dan langsung aktif!` });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const saveDivision = async (div: Omit<Division, "id"> & { id?: string }): Promise<Division | null> => {
    setStatus(null);
    const res = await fetch("/api/admin/divisions", {
      method: div.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(div),
    });
    const json = await res.json();
    if (!res.ok) {
      setStatus({ type: "err", text: json.error || "Gagal menyimpan divisi." });
      return null;
    }
    const saved = json.data as Division;
    setDivisions((prev) =>
      prev.some((d) => d.id === saved.id)
        ? prev.map((d) => (d.id === saved.id ? saved : d))
        : [...prev, saved]
    );
    setStatus({
      type: "ok",
      text: `Divisi "${saved.name}" berhasil ${div.id ? "diperbarui" : "ditambahkan"}.`,
    });
    router.refresh();
    return saved;
  };

  const deleteDivision = async (id: string, name: string): Promise<boolean> => {
    setStatus(null);
    const res = await fetch(`/api/admin/divisions?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setStatus({ type: "err", text: json.error || "Gagal menghapus divisi." });
      return false;
    }
    setDivisions((prev) => prev.filter((d) => d.id !== id));
    setStatus({ type: "ok", text: `Divisi "${name}" berhasil dihapus.` });
    router.refresh();
    return true;
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setStatus(null);
            }}
            className={`rounded-2xl px-3.5 py-2.5 text-xs font-semibold transition-all text-left leading-tight ${
              tab === t.id
                ? "bg-[#0B4FA3] text-white shadow"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-blue-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {(() => {
        const activeTab = TABS.find((t) => t.id === tab);
        if (!activeTab) return null;
        return (
          <div className="rounded-2xl bg-blue-50/80 border border-[#0B4FA3]/15 px-4 py-3 text-xs text-[#0A1F4D]">
            <span className="font-bold">{activeTab.label}:</span>{" "}
            <span className="text-slate-600">{activeTab.desc}</span>
          </div>
        );
      })()}

      {status && (
        <div
          className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold border ${
            status.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {status.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          )}
          {status.text}
        </div>
      )}

      {tab === "logos" && (
        <BrandPartnersTab
          settings={settings}
          setSettings={setSettings}
          saving={saving}
          onSaveSections={saveSections}
        />
      )}

      {tab === "home" && (
        <HomeStatsTab
          settings={settings}
          setSettings={setSettings}
          saving={saving}
          onSaveSections={saveSections}
        />
      )}

      {tab === "contact" && (
        <ContactTab
          settings={settings}
          setSettings={setSettings}
          saving={saving}
          onSaveSections={saveSections}
        />
      )}

      {tab === "recruitment" && (
        <RecruitmentTab
          settings={settings}
          setSettings={setSettings}
          saving={saving}
          onSaveSections={saveSections}
        />
      )}

      {tab === "about" && (
        <AboutDivisionsTab
          settings={settings}
          setSettings={setSettings}
          divisions={divisions}
          setDivisions={setDivisions}
          saving={saving}
          onSaveSections={saveSections}
          onSaveDivision={saveDivision}
          onDeleteDivision={deleteDivision}
        />
      )}

      {tab === "pages" && (
        <PagesShellTab
          settings={settings}
          setSettings={setSettings}
          saving={saving}
          onSaveSections={saveSections}
        />
      )}

      {tab === "mascot" && (
        <MascotTab
          settings={settings}
          setSettings={setSettings}
          saving={saving}
          onSaveSections={saveSections}
        />
      )}
    </div>
  );
}
