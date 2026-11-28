"use client";

import { Plus, Save, Trash2 } from "lucide-react";
import type { SiteSettings } from "@/lib/types";

export function RecruitmentTab({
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
  const r = settings.recruitment;

  const updateRecruitment = (patch: Partial<SiteSettings["recruitment"]>) =>
    setSettings((prev) => ({
      ...prev,
      recruitment: { ...prev.recruitment, ...patch },
    }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSaveSections(
          [
            { section: "recruitment", value: settings.recruitment },
            { section: "pages", value: settings.pages },
          ],
          "Info Beasiswa BI, Syarat, Alur & FAQ"
        );
      }}
      className="space-y-6"
    >
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-heading text-lg font-bold text-[#0A1F4D]">
            Info Beasiswa BI &amp; Tautan IG KPwBI Lhokseumawe
          </h2>
          <label className="inline-flex items-center gap-2 text-sm font-bold text-[#0B4FA3]">
            <input
              type="checkbox"
              checked={r.isOpen}
              onChange={(e) => updateRecruitment({ isOpen: e.target.checked })}
            />
            Periode Seleksi Aktif
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Badge Status Seleksi
            </label>
            <input
              type="text"
              value={r.statusLabel}
              onChange={(e) => updateRecruitment({ statusLabel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Label Periode
            </label>
            <input
              type="text"
              value={r.periodLabel}
              onChange={(e) => updateRecruitment({ periodLabel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              URL Feed Instagram BI Lhokseumawe
            </label>
            <input
              type="url"
              value={r.formUrl}
              onChange={(e) => updateRecruitment({ formUrl: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
              Teks Tombol Menuju IG BI
            </label>
            <input
              type="text"
              value={r.ctaLabel}
              onChange={(e) => updateRecruitment({ ctaLabel: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
            Judul Banner Ajakan
          </label>
          <input
            type="text"
            value={r.headline}
            onChange={(e) => updateRecruitment({ headline: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
            Subjudul Halaman Rekrutmen &amp; CTA Beranda
          </label>
          <textarea
            rows={2}
            value={r.description}
            onChange={(e) => updateRecruitment({ description: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
            Penjelasan Penyelenggara Resmi (KPwBI &amp; Kemahasiswaan PNL)
          </label>
          <textarea
            rows={2}
            value={r.bannerNotice}
            onChange={(e) => updateRecruitment({ bannerNotice: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 pt-2 border-t border-slate-100">
          {(
            [
              ["badge", "Badge Header"],
              ["title", "Judul Header"],
              ["highlight", "Highlight Header"],
              ["breadcrumbLabel", "Breadcrumb"],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label className="block text-[11px] font-bold uppercase text-[#0A1F4D] mb-1">
                {label} Halaman
              </label>
              <input
                type="text"
                value={settings.pages.rekrutmen[key]}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    pages: {
                      ...prev.pages,
                      rekrutmen: { ...prev.pages.rekrutmen, [key]: e.target.value },
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Benefits */}
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="grid sm:grid-cols-2 gap-3 flex-1">
            <input
              type="text"
              value={r.benefitsBadge}
              onChange={(e) => updateRecruitment({ benefitsBadge: e.target.value })}
              placeholder="Badge Manfaat"
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#0B4FA3]"
            />
            <input
              type="text"
              value={r.benefitsTitle}
              onChange={(e) => updateRecruitment({ benefitsTitle: e.target.value })}
              placeholder="Judul Manfaat"
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-bold"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              updateRecruitment({
                scholarshipBenefits: [...r.scholarshipBenefits, "Manfaat baru..."],
              })
            }
            className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3.5 py-2 text-xs font-bold text-[#0B4FA3] shrink-0"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah
          </button>
        </div>

        <div className="space-y-2">
          {r.scholarshipBenefits.map((b, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="text"
                value={b}
                onChange={(e) => {
                  const next = [...r.scholarshipBenefits];
                  next[idx] = e.target.value;
                  updateRecruitment({ scholarshipBenefits: next });
                }}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() =>
                  updateRecruitment({
                    scholarshipBenefits: r.scholarshipBenefits.filter((_, i) => i !== idx),
                  })
                }
                className="rounded-xl bg-rose-50 px-3 text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Requirements */}
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="grid sm:grid-cols-2 gap-3 flex-1">
            <input
              type="text"
              value={r.requirementsBadge}
              onChange={(e) => updateRecruitment({ requirementsBadge: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#0B4FA3]"
            />
            <input
              type="text"
              value={r.requirementsTitle}
              onChange={(e) => updateRecruitment({ requirementsTitle: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-bold"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              updateRecruitment({
                requirements: [
                  ...r.requirements,
                  { id: `req-${Date.now()}`, title: "Syarat Baru", detail: "Rincian syarat..." },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3.5 py-2 text-xs font-bold text-[#0B4FA3] shrink-0"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah Syarat
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {r.requirements.map((req, idx) => (
            <div key={req.id} className="rounded-2xl border border-slate-200 p-3.5 space-y-2 bg-[#F1F5FB]/40">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={req.title}
                  onChange={(e) => {
                    const next = [...r.requirements];
                    next[idx] = { ...req, title: e.target.value };
                    updateRecruitment({ requirements: next });
                  }}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-bold"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateRecruitment({
                      requirements: r.requirements.filter((_, i) => i !== idx),
                    })
                  }
                  className="rounded-lg bg-rose-50 p-1.5 text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                value={req.detail}
                onChange={(e) => {
                  const next = [...r.requirements];
                  next[idx] = { ...req, detail: e.target.value };
                  updateRecruitment({ requirements: next });
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Timeline & FAQ */}
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="grid sm:grid-cols-3 gap-3 flex-1">
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#0A1F4D] mb-1">
                Badge Alur Seleksi
              </label>
              <input
                type="text"
                value={r.timelineBadge}
                onChange={(e) => updateRecruitment({ timelineBadge: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#0B4FA3]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#0A1F4D] mb-1">
                Judul Alur Seleksi
              </label>
              <input
                type="text"
                value={r.timelineTitle}
                onChange={(e) => updateRecruitment({ timelineTitle: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#0A1F4D] mb-1">
                Label Tahap Aktif
              </label>
              <input
                type="text"
                value={r.timelineActiveBadge ?? "Tahap Aktif"}
                onChange={(e) => updateRecruitment({ timelineActiveBadge: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              updateRecruitment({
                timeline: [
                  ...r.timeline,
                  {
                    id: `tl-${Date.now()}`,
                    phase: "Tahap Baru",
                    dateRange: "Jadwal Tentatif",
                    description: "Keterangan tahapan...",
                    isCurrent: false,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3.5 py-2 text-xs font-bold text-[#0B4FA3] shrink-0"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah Tahap
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {r.timeline.map((step, idx) => (
            <div key={step.id} className="rounded-2xl border border-slate-200 p-3.5 space-y-2 bg-[#F1F5FB]/40">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={step.dateRange}
                  onChange={(e) => {
                    const next = [...r.timeline];
                    next[idx] = { ...step, dateRange: e.target.value };
                    updateRecruitment({ timeline: next });
                  }}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#0B4FA3]"
                />
                <label className="inline-flex items-center gap-1 text-[11px] font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(step.isCurrent)}
                    onChange={(e) => {
                      const next = [...r.timeline];
                      next[idx] = { ...step, isCurrent: e.target.checked };
                      updateRecruitment({ timeline: next });
                    }}
                  />
                  Aktif
                </label>
                <button
                  type="button"
                  onClick={() =>
                    updateRecruitment({ timeline: r.timeline.filter((_, i) => i !== idx) })
                  }
                  className="rounded-lg bg-rose-50 p-1.5 text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={step.phase}
                onChange={(e) => {
                  const next = [...r.timeline];
                  next[idx] = { ...step, phase: e.target.value };
                  updateRecruitment({ timeline: next });
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-bold"
              />
              <textarea
                rows={2}
                value={step.description}
                onChange={(e) => {
                  const next = [...r.timeline];
                  next[idx] = { ...step, description: e.target.value };
                  updateRecruitment({ timeline: next });
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>

        <hr className="border-slate-100" />

        <div className="flex items-center justify-between gap-2">
          <div className="grid sm:grid-cols-2 gap-3 flex-1">
            <input
              type="text"
              value={r.faqBadge}
              onChange={(e) => updateRecruitment({ faqBadge: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#0B4FA3]"
            />
            <input
              type="text"
              value={r.faqTitle}
              onChange={(e) => updateRecruitment({ faqTitle: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-bold"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              updateRecruitment({
                faqs: [
                  ...r.faqs,
                  { id: `faq-${Date.now()}`, question: "Pertanyaan baru?", answer: "Jawaban..." },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-3.5 py-2 text-xs font-bold text-[#0B4FA3] shrink-0"
          >
            <Plus className="h-3.5 w-3.5" /> Tambah FAQ
          </button>
        </div>

        <div className="space-y-3">
          {r.faqs.map((faq, idx) => (
            <div key={faq.id} className="rounded-2xl border border-slate-200 p-3.5 space-y-2 bg-[#F1F5FB]/40">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={faq.question}
                  onChange={(e) => {
                    const next = [...r.faqs];
                    next[idx] = { ...faq, question: e.target.value };
                    updateRecruitment({ faqs: next });
                  }}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-bold"
                />
                <button
                  type="button"
                  onClick={() => updateRecruitment({ faqs: r.faqs.filter((_, i) => i !== idx) })}
                  className="rounded-lg bg-rose-50 p-1.5 text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <textarea
                rows={2}
                value={faq.answer}
                onChange={(e) => {
                  const next = [...r.faqs];
                  next[idx] = { ...faq, answer: e.target.value };
                  updateRecruitment({ faqs: next });
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full btn-genbi-glow px-6 py-2.5 text-xs font-bold text-white"
        >
          <Save className="h-4 w-4" />
          Simpan Semua Pengaturan Beasiswa BI
        </button>
      </div>
    </form>
  );
}

