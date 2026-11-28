import Image from "next/image";
import type { Metadata } from "next";
import { getPublicCmsData } from "@/lib/cms/store";
import { PublicShell } from "@/components/public/PublicShell";
import { PageHeroHeader } from "@/components/public/PageHeroHeader";
import { LiteracyBrowser } from "@/components/public/LiteracyBrowser";
import { Reveal } from "@/components/ui/MotionPrimitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pojok Literasi Keuangan",
  description:
    "Artikel dan infografis literasi keuangan seputar QRIS, Rupiah Digital, ciri keaslian uang, inflasi, dan ekonomi syariah.",
};

export default async function LiterasiPage() {
  const data = await getPublicCmsData();
  const pageText = data.settings.pages.literasi;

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
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <Reveal>
            <div className="flex flex-col sm:flex-row items-center gap-5 rounded-3xl bg-[#F1F5FB] p-5 sm:p-6 border border-[#0B4FA3]/15">
              <Image
                src={data.settings.mascot.assistantAvatarUrl || "/images/mascot-front.png"}
                alt="Penanda Maskot Pojok Literasi"
                width={88}
                height={88}
                unoptimized
                className="h-20 w-20 object-contain shrink-0 animate-float-slow"
              />
              <div className="text-center sm:text-left">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0B4FA3]">
                  {pageText.bannerBadge}
                </span>
                <h2 className="font-heading text-lg sm:text-xl font-bold text-[#0A1F4D]">
                  {pageText.bannerTitle}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{pageText.bannerSubtitle}</p>
              </div>
            </div>
          </Reveal>

          <LiteracyBrowser articles={data.literacyArticles} />
        </div>
      </section>
    </PublicShell>
  );
}
