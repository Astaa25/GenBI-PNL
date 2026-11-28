import type { Metadata } from "next";
import { getPublicCmsData } from "@/lib/cms/store";
import { PublicShell } from "@/components/public/PublicShell";
import { PageHeroHeader } from "@/components/public/PageHeroHeader";
import { NewsBrowser } from "@/components/public/NewsBrowser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Berita dan Artikel",
  description:
    "Berita kegiatan terbaru, pengumuman resmi, dan artikel edukasi dari GenBI Komisariat PNL.",
};

export default async function BeritaPage() {
  const data = await getPublicCmsData();
  const pageText = data.settings.pages.berita;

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
          <NewsBrowser posts={data.posts} />
        </div>
      </section>
    </PublicShell>
  );
}

