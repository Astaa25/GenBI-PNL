import type { Metadata } from "next";
import { getPublicCmsData } from "@/lib/cms/store";
import { PublicShell } from "@/components/public/PublicShell";
import { PageHeroHeader } from "@/components/public/PageHeroHeader";
import { GalleryBrowser } from "@/components/public/GalleryBrowser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Galeri Dokumentasi",
  description:
    "Galeri foto dan dokumentasi kegiatan GenBI Komisariat Politeknik Negeri Lhokseumawe.",
};

export default async function GaleriPage() {
  const data = await getPublicCmsData();
  const pageText = data.settings.pages.galeri;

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
          <GalleryBrowser items={data.galleryItems} />
        </div>
      </section>
    </PublicShell>
  );
}

