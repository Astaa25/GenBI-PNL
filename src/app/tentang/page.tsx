import Image from "next/image";
import type { Metadata } from "next";
import { CheckCircle2, Compass, Sparkles, Target } from "lucide-react";
import { getPublicCmsData } from "@/lib/cms/store";
import { PublicShell } from "@/components/public/PublicShell";
import { PageHeroHeader } from "@/components/public/PageHeroHeader";
import { PartnerLogoSlot } from "@/components/ui/PartnerLogoSlot";
import { Reveal, TapBox } from "@/components/ui/MotionPrimitives";
import { SlideLink } from "@/components/ui/PageTransition";
import { sortAdvisors } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tentang GenBI PNL",
  description:
    "Sejarah, visi, misi, serta makna filosofis logo Generasi Baru Indonesia Komisariat Politeknik Negeri Lhokseumawe.",
};

export default async function TentangPage() {
  const { settings } = await getPublicCmsData();
  const { about, partners, general, pages } = settings;
  const pageText = pages.tentang;

  return (
    <PublicShell settings={settings}>
      <PageHeroHeader
        badge={pageText.badge}
        title={pageText.title}
        highlight={pageText.highlight}
        subtitle={pageText.subtitle}
        breadcrumbLabel={pageText.breadcrumbLabel}
      />

      {/* Sejarah & Identitas */}
      <section className="py-14 sm:py-20 bg-white bg-tech-grid-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:gap-12 lg:grid-cols-12 items-center">
            <Reveal className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#F1F5FB] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#0B4FA3]">
                <Compass className="h-3.5 w-3.5" />
                {pageText.historyBadge}
              </span>
              <h2 className="font-heading text-2xl sm:text-4xl font-extrabold text-[#0A1F4D]">
                {about.historyTitle}
              </h2>
              <div className="space-y-4 text-slate-700 leading-relaxed text-sm sm:text-base">
                {about.historyParagraphs.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </Reveal>

            <div className="lg:col-span-5">
              <Reveal delay={0.08}>
                <TapBox>
                  <div className="relative rounded-3xl border border-[#0B4FA3]/15 bg-[#F1F5FB] p-6 sm:p-8 text-center shadow-lg">
                    <div className="mx-auto flex h-56 w-56 sm:h-68 sm:w-68 items-center justify-center overflow-hidden rounded-full bg-white p-5 sm:p-6 shadow-md">
                      <Image
                        src={general.logoFullUrl || "/images/logo-genbi-pnl.png"}
                        alt={pageText.logoCardTitle}
                        width={260}
                        height={260}
                        unoptimized
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <p className="mt-5 font-heading text-base font-bold text-[#0A1F4D]">
                      {pageText.logoCardTitle}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      {pageText.logoCardCaption}
                    </p>
                  </div>
                </TapBox>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* Visi & Misi */}
      <section className="py-14 sm:py-20 bg-[#F1F5FB] bg-tech-grid-light">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-2 gap-2.5 sm:gap-8">
          <Reveal className="h-full">
            <TapBox className="h-full">
              <div className="h-full rounded-2xl sm:rounded-3xl bg-night-gradient p-3.5 sm:p-8 text-white shadow-xl flex flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-white/10 px-2.5 sm:px-3.5 py-1 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#7DD3FC]">
                    <Target className="h-3 w-3 sm:h-4 sm:w-4 shrink-0" />
                    <span className="truncate">{pageText.visionBadge}</span>
                  </div>
                  <p className="mt-3 sm:mt-5 font-heading text-xs sm:text-2xl font-bold leading-relaxed text-white">
                    &ldquo;{about.vision}&rdquo;
                  </p>
                </div>
                <div className="mt-4 sm:mt-8 pt-3 sm:pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-1 text-[10px] sm:text-xs text-blue-100">
                  <span className="truncate">{pageText.visionFooterTag}</span>
                  <SlideLink
                    href="/pengurus"
                    className="tap-scale font-bold text-[#38BDF8] hover:text-white"
                  >
                    {pageText.visionFooterLinkLabel}
                  </SlideLink>
                </div>
              </div>
            </TapBox>
          </Reveal>

          <Reveal delay={0.08} className="h-full">
            <div className="h-full rounded-2xl sm:rounded-3xl bg-white p-3.5 sm:p-8 border border-slate-200/80 shadow-sm">
              <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#F1F5FB] px-2.5 sm:px-3.5 py-1 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#0B4FA3]">
                <Sparkles className="h-3 w-3 sm:h-4 sm:w-4 shrink-0" />
                <span className="truncate">{pageText.missionBadge}</span>
              </div>
              <h3 className="mt-2 sm:mt-3 font-heading text-sm sm:text-2xl font-extrabold text-[#0A1F4D]">
                {pageText.missionHeading}
              </h3>
              <ul className="mt-3 sm:mt-6 space-y-2.5 sm:space-y-4">
                {about.missions.map((mission, idx) => (
                  <li key={idx} className="flex items-start gap-2 sm:gap-3.5">
                    <span className="flex h-5 w-5 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full bg-[#0B4FA3] text-[10px] sm:text-xs font-bold text-white mt-0.5">
                      {idx + 1}
                    </span>
                    <p className="text-[11px] sm:text-base text-slate-700 leading-relaxed">{mission}</p>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Makna Logo */}
      <section className="py-14 sm:py-20 bg-white bg-tech-grid-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="max-w-2xl mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-[#0B4FA3]">
              {pageText.logoMeaningsBadge}
            </span>
            <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
              {pageText.logoMeaningsTitle}{" "}
              <span className="text-gradient-blue">{pageText.logoMeaningsHighlight}</span>
            </h2>
          </Reveal>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
            {about.logoMeanings.map((item, idx) => (
              <Reveal key={item.id} delay={idx * 0.06}>
                <TapBox className="h-full">
                  <div className="h-full rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-[#F1F5FB]/60 p-3.5 sm:p-6 hover:bg-white hover:shadow-lg transition-all">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <span
                        className="h-3 w-3 sm:h-3.5 sm:w-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.accentColor }}
                      />
                      <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-[#0B4FA3] truncate">
                        {item.symbol}
                      </span>
                    </div>
                    <h3 className="mt-2 sm:mt-3 font-heading text-xs sm:text-lg font-bold text-[#0A1F4D]">
                      {item.title}
                    </h3>
                    <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                </TapBox>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Mitra PNL & BI */}
      <section className="py-14 sm:py-20 bg-[#F1F5FB] bg-tech-grid-light">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
                {pageText.partnersTitle}
              </h2>
              <p className="mt-1 text-sm sm:text-base text-slate-600">
                {pageText.partnersSubtitle}
              </p>
            </div>
            <SlideLink
              href="/rekrutmen"
              className="tap-scale inline-flex items-center gap-2 text-sm font-bold text-[#0B4FA3] hover:underline"
            >
              <CheckCircle2 className="h-4 w-4" />
              {pageText.partnersCtaLabel}
            </SlideLink>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
            {partners.map((partner) => (
              <TapBox key={partner.id}>
                <PartnerLogoSlot partner={partner} />
              </TapBox>
            ))}
          </div>

          {about.advisors && about.advisors.length > 0 && (
            <div className="mt-8 sm:mt-10 pt-8 border-t border-slate-200/80 space-y-5">
              <div className="text-center">
                <span className="text-xs font-bold uppercase tracking-widest text-[#0B4FA3]">
                  Pembina Resmi
                </span>
                <h3 className="mt-0.5 font-heading text-xl sm:text-2xl font-extrabold text-[#0A1F4D]">
                  Pembina GenBI Lhokseumawe &amp; Komisariat PNL
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                {sortAdvisors(about.advisors).map((adv) => (
                  <TapBox key={adv.id}>
                    <div className="h-full rounded-2xl border border-[#0B4FA3]/15 bg-white p-3.5 sm:p-6 shadow-xs text-center flex flex-col items-center justify-center space-y-1 sm:space-y-1.5">
                      <span className="inline-block max-w-full truncate rounded-full bg-[#F1F5FB] px-2 sm:px-3 py-0.5 text-[10px] sm:text-[11px] font-bold text-[#0B4FA3]">
                        {adv.institution}
                      </span>
                      <h4 className="font-heading text-xs sm:text-lg font-extrabold text-[#0A1F4D]">
                        {adv.name}
                      </h4>
                      <p className="text-[11px] sm:text-sm font-medium text-slate-600">
                        {adv.roleLabel}
                      </p>
                    </div>
                  </TapBox>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </PublicShell>
  );
}
