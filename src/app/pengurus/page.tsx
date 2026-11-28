import type { Metadata } from "next";
import { getPublicCmsData } from "@/lib/cms/store";
import { PublicShell } from "@/components/public/PublicShell";
import { PageHeroHeader } from "@/components/public/PageHeroHeader";
import { MembersBrowser } from "@/components/public/MembersBrowser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Struktur Pengurus",
  description:
    "Susunan Badan Pengurus Harian (BPH) dan lima divisi GenBI Komisariat Politeknik Negeri Lhokseumawe.",
};

export default async function PengurusPage() {
  const data = await getPublicCmsData();
  const pageText = data.settings.pages.pengurus;

  return (
    <PublicShell settings={data.settings}>
      <PageHeroHeader
        badge={pageText.badge}
        title={pageText.title}
        highlight={pageText.highlight}
        subtitle={pageText.subtitle}
        breadcrumbLabel={pageText.breadcrumbLabel}
      />

      <section className="py-14 sm:py-20 bg-white bg-tech-grid-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <MembersBrowser
            divisions={data.divisions}
            members={data.members}
            periodConfigs={pageText.memberPeriods}
            mascotImageUrl={data.settings.hero.mascotImageUrl}
            advisors={data.settings.about.advisors}
            orgChartConfig={{
              badge: pageText.orgChartBadge,
              title: pageText.orgChartTitle,
              subtitle: pageText.orgChartSubtitle,
              patronTitle: pageText.orgChartPatronTitle,
              patronSub: pageText.orgChartPatronSub,
            }}
          />
        </div>
      </section>
    </PublicShell>
  );
}
