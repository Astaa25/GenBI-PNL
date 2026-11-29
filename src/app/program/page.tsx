import type { Metadata } from "next";
import { getPublicCmsData } from "@/lib/cms/store";
import { PublicShell } from "@/components/public/PublicShell";
import { PageHeroHeader } from "@/components/public/PageHeroHeader";
import { ProgramsBrowser } from "@/components/public/ProgramsBrowser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Program dan Kegiatan",
  description:
    "Daftar program kerja dan aksi nyata GenBI Komisariat Politeknik Negeri Lhokseumawe.",
};

export default async function ProgramPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string }>;
}) {
  const { kategori } = await searchParams;
  const data = await getPublicCmsData();
  const pageText = data.settings.pages.program;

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
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ProgramsBrowser
            programs={data.programs}
            initialCategory={kategori || "Semua"}
            nowIso={new Date().toISOString()}
          />
        </div>
      </section>
    </PublicShell>
  );
}
