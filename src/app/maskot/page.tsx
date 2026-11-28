import type { Metadata } from "next";
import { getPublicCmsData } from "@/lib/cms/store";
import { PublicShell } from "@/components/public/PublicShell";
import { PageHeroHeader } from "@/components/public/PageHeroHeader";
import { MascotShowcase } from "@/components/public/MascotShowcase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Maskot GenBI PNL",
  description:
    "Profil dan tiga pose resmi maskot burung hantu GenBI Komisariat Politeknik Negeri Lhokseumawe.",
};

export default async function MaskotPage() {
  const data = await getPublicCmsData();
  const pageText = data.settings.pages.maskot;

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
          <MascotShowcase mascot={data.settings.mascot} />
        </div>
      </section>
    </PublicShell>
  );
}
