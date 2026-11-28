import type { Metadata } from "next";
import { getPublicCmsData } from "@/lib/cms/store";
import { PublicShell } from "@/components/public/PublicShell";
import { PageHeroHeader } from "@/components/public/PageHeroHeader";
import { AgendaCalendarView } from "@/components/public/AgendaCalendarView";
import { CountdownTimer } from "@/components/ui/CountdownTimer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Agenda Kegiatan",
  description:
    "Kalender dan daftar agenda kegiatan mendatang maupun lampau GenBI Komisariat PNL.",
};

export default async function AgendaPage() {
  const data = await getPublicCmsData();
  const nextUpcoming = data.events.find((e) => e.status === "upcoming");
  const pageText = data.settings.pages.agenda;
  const homeText = data.settings.pages.home;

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
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          {nextUpcoming && (
            <CountdownTimer
              event={nextUpcoming}
              badgeLabel={homeText.countdownBadge}
              buttonLabel={homeText.countdownBtnLabel}
            />
          )}
          <AgendaCalendarView events={data.events} />
        </div>
      </section>
    </PublicShell>
  );
}

