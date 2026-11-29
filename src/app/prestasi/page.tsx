import Image from "next/image";
import type { Metadata } from "next";
import { Award, Quote } from "lucide-react";
import { getPublicCmsData } from "@/lib/cms/store";
import { getInitials } from "@/lib/utils";
import { PublicShell } from "@/components/public/PublicShell";
import { PageHeroHeader } from "@/components/public/PageHeroHeader";
import { Reveal, TapBox } from "@/components/ui/MotionPrimitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Prestasi & Testimoni",
  description:
    "Penghargaan dan kisah inspiratif anggota serta alumni GenBI Komisariat Politeknik Negeri Lhokseumawe.",
};

export default async function PrestasiPage() {
  const data = await getPublicCmsData();
  const pageText = data.settings.pages.prestasi;

  return (
    <PublicShell settings={data.settings}>
      <PageHeroHeader
        badge={pageText.badge}
        title={pageText.title}
        highlight={pageText.highlight}
        subtitle={pageText.subtitle}
        breadcrumbLabel={pageText.breadcrumbLabel}
      />

      <section className="py-12 sm:py-20 bg-white bg-tech-grid-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Achievements */}
          <div className="space-y-6">
            <Reveal>
              <span className="text-xs font-bold uppercase tracking-widest text-[#0B4FA3]">
                {pageText.achievementsBadge}
              </span>
              <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
                {pageText.achievementsTitle}
              </h2>
            </Reveal>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-6">
              {data.achievements.map((ach, idx) => (
                <Reveal key={ach.id} delay={idx * 0.06}>
                  <TapBox className="h-full">
                    <div className="h-full rounded-3xl border border-slate-200/80 bg-[#F1F5FB]/60 p-6 sm:p-7 flex flex-col justify-between gap-4 hover:bg-white hover:shadow-lg transition-all">
                      {ach.imageUrl && (
                        <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-[#0A1F4D]">
                          <Image
                            src={ach.imageUrl}
                            alt={ach.title}
                            fill
                            className="object-cover"
                          />
                        </div>
                      )}
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#0B4FA3]">
                          <span className="inline-flex items-center gap-1.5">
                            <Award className="h-4 w-4 text-[#F5A800]" />
                            {ach.level}
                          </span>
                          <span className="rounded-full bg-white px-3 py-0.5 shadow-sm">
                            {ach.year}
                          </span>
                        </div>
                        <h3 className="mt-3 font-heading text-xl font-bold text-[#0A1F4D]">
                          {ach.title}
                        </h3>
                        <p className="mt-1 text-xs font-semibold text-[#3B82F6]">
                          {ach.recipient}
                        </p>
                        <p className="mt-2 text-sm text-slate-600 leading-relaxed text-left sm:text-justify">
                          {ach.description}
                        </p>
                      </div>
                    </div>
                  </TapBox>
                </Reveal>
              ))}
            </div>
          </div>

          {/* Testimonials */}
          <div className="space-y-6">
            <Reveal>
              <span className="text-xs font-bold uppercase tracking-widest text-[#0B4FA3]">
                {pageText.testimonialsBadge}
              </span>
              <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
                {pageText.testimonialsTitle}
              </h2>
            </Reveal>

            <div className="grid grid-cols-2 gap-2.5 sm:gap-6">
              {data.testimonials.map((t, idx) => (
                <Reveal key={t.id} delay={idx * 0.06}>
                  <TapBox className="h-full">
                    <div className="h-full rounded-3xl border border-[#0B4FA3]/15 bg-white p-6 sm:p-7 shadow-sm flex flex-col justify-between gap-5">
                      <div>
                        <Quote className="h-7 w-7 text-[#38BDF8]" />
                        <p className="mt-3 text-base leading-relaxed text-slate-700 italic text-left sm:text-justify">
                          &ldquo;{t.quote}&rdquo;
                        </p>
                      </div>
                      <div className="flex items-center gap-4 pt-4 border-t border-slate-100">
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#0A1F4D] text-white font-heading text-sm font-bold">
                          {t.avatarUrl ? (
                            <Image
                              src={t.avatarUrl}
                              alt={t.personName}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <span>{getInitials(t.personName)}</span>
                          )}
                        </div>
                        <div>
                          <p className="font-heading text-sm font-bold text-[#0A1F4D]">
                            {t.personName}
                          </p>
                          <p className="text-xs text-[#0B4FA3]">{t.roleLabel}</p>
                          <p className="text-[11px] text-slate-500">{t.cohort}</p>
                        </div>
                      </div>
                    </div>
                  </TapBox>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

