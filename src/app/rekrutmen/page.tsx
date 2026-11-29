import type { Metadata } from "next";
import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { getPublicCmsData } from "@/lib/cms/store";
import { PublicShell } from "@/components/public/PublicShell";
import { PageHeroHeader } from "@/components/public/PageHeroHeader";
import { RecruitmentFaq } from "@/components/public/RecruitmentFaq";
import { Reveal, TapBox } from "@/components/ui/MotionPrimitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Informasi Beasiswa Bank Indonesia & GenBI PNL",
  description:
    "Syarat resmi Beasiswa Bank Indonesia jenjang D3/D4, estimasi jadwal seleksi KPwBI Lhokseumawe, manfaat GenBI, dan FAQ bagi mahasiswa PNL.",
};

export default async function RekrutmenPage() {
  const { settings } = await getPublicCmsData();
  const { recruitment, pages } = settings;
  const pageText = pages.rekrutmen;

  return (
    <PublicShell settings={settings}>
      <PageHeroHeader
        badge={`${pageText.badge} • ${recruitment.periodLabel}`}
        title={pageText.title}
        highlight={pageText.highlight}
        subtitle={recruitment.description}
        breadcrumbLabel={pageText.breadcrumbLabel}
      />

      <section className="py-12 sm:py-20 bg-white bg-tech-grid-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-16">
          {/* Status Banner -> Directs to IG KPwBI Lhokseumawe */}
          <Reveal>
            <div
              className={`rounded-3xl p-6 sm:p-9 border flex flex-col lg:flex-row lg:items-center justify-between gap-6 ${
                recruitment.isOpen
                  ? "bg-night-gradient text-white border-[#38BDF8]/30 shadow-xl"
                  : "bg-slate-100 text-[#0A1F4D] border-slate-200"
              }`}
            >
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      recruitment.isOpen ? "bg-emerald-400 animate-pulse" : "bg-amber-500"
                    }`}
                  />
                  <span>{recruitment.statusLabel}</span>
                </div>
                <h2 className="font-heading text-2xl sm:text-3xl font-extrabold">
                  {recruitment.headline}
                </h2>
                <p
                  className={`text-sm sm:text-base ${
                    recruitment.isOpen ? "text-blue-100/90" : "text-slate-600"
                  }`}
                >
                  {recruitment.bannerNotice}
                </p>
              </div>

              <a
                href={recruitment.formUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tap-scale inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 sm:px-7 py-4 text-sm sm:text-base font-bold text-[#0A1F4D] shadow-lg hover:bg-[#BAE6FD] transition-colors shrink-0"
              >
                <Sparkles className="h-4 w-4 text-[#0B4FA3]" />
                {recruitment.ctaLabel}
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </Reveal>

          {/* Benefits & Requirements */}
          <div className="grid gap-8 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <div className="h-full rounded-3xl bg-[#F1F5FB] p-6 sm:p-7 border border-[#0B4FA3]/10 space-y-5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0B4FA3]">
                  {recruitment.benefitsBadge}
                </span>
                <h3 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0A1F4D]">
                  {recruitment.benefitsTitle}
                </h3>
                <ul className="space-y-4">
                  {recruitment.scholarshipBenefits.map((benefit, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0B4FA3] mt-0.5" />
                      <span className="text-sm sm:text-base text-slate-700 leading-relaxed">
                        {benefit}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={0.08} className="lg:col-span-7">
              <div className="h-full rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-7 shadow-sm space-y-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B4FA3]">
                  <ClipboardCheck className="h-4 w-4" />
                  {recruitment.requirementsBadge}
                </div>
                <h3 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0A1F4D]">
                  {recruitment.requirementsTitle}
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {recruitment.requirements.map((req, idx) => (
                    <TapBox key={req.id}>
                      <div className="h-full rounded-2xl bg-[#F1F5FB]/60 p-4 border border-slate-200/70">
                        <span className="text-xs font-bold text-[#3B82F6]">
                          Syarat #{idx + 1}
                        </span>
                        <h4 className="mt-1 font-heading text-base font-bold text-[#0A1F4D]">
                          {req.title}
                        </h4>
                        <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed text-left sm:text-justify">
                          {req.detail}
                        </p>
                      </div>
                    </TapBox>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>

          {/* Selection Timeline */}
          <div className="space-y-6">
            <Reveal>
              <span className="text-xs font-bold uppercase tracking-widest text-[#0B4FA3]">
                {recruitment.timelineBadge}
              </span>
              <h3 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
                {recruitment.timelineTitle}
              </h3>
            </Reveal>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              {recruitment.timeline.map((step, idx) => (
                <Reveal key={step.id} delay={idx * 0.06}>
                  <TapBox className="h-full">
                    <div
                      className={`h-full rounded-3xl p-6 border transition-all ${
                        step.isCurrent
                          ? "bg-gradient-to-br from-[#0A1F4D] to-[#0B4FA3] text-white border-[#38BDF8] shadow-lg"
                          : "bg-[#F1F5FB]/70 text-[#0A1F4D] border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                            step.isCurrent
                              ? "bg-[#38BDF8] text-[#0A1F4D]"
                              : "bg-[#0B4FA3] text-white"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        {step.isCurrent && (
                          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                            {recruitment.timelineActiveBadge || "Tahap Aktif"}
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-4 text-xs font-semibold ${
                          step.isCurrent ? "text-[#BAE6FD]" : "text-[#0B4FA3]"
                        }`}
                      >
                        {step.dateRange}
                      </p>
                      <h4 className="mt-1 font-heading text-lg font-bold">
                        {step.phase}
                      </h4>
                      <p
                        className={`mt-2 text-xs sm:text-sm leading-relaxed text-left sm:text-justify ${
                          step.isCurrent ? "text-blue-100/90" : "text-slate-600"
                        }`}
                      >
                        {step.description}
                      </p>
                    </div>
                  </TapBox>
                </Reveal>
              ))}
            </div>
          </div>

          {/* FAQ */}
          <Reveal>
            <div className="max-w-4xl space-y-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B4FA3]">
                <HelpCircle className="h-4 w-4" />
                {recruitment.faqBadge}
              </div>
              <h3 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
                {recruitment.faqTitle}
              </h3>
              <RecruitmentFaq faqs={recruitment.faqs} />
            </div>
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}
