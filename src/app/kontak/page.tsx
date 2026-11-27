import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import { InstagramIcon } from "@/components/ui/BrandIcons";
import { getPublicCmsData } from "@/lib/cms/store";
import { PublicShell } from "@/components/public/PublicShell";
import { PageHeroHeader } from "@/components/public/PageHeroHeader";
import { ContactForm } from "@/components/public/ContactForm";
import { Reveal, TapBox } from "@/components/ui/MotionPrimitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kontak & Aspirasi",
  description:
    "Hubungi pengurus GenBI Komisariat Politeknik Negeri Lhokseumawe atau kirimkan aspirasi, kolaborasi, dan pertanyaan beasiswa.",
};

export default async function KontakPage() {
  const { settings } = await getPublicCmsData();
  const { general, pages } = settings;
  const pageText = pages.kontak;

  return (
    <PublicShell settings={settings}>
      <PageHeroHeader
        badge={pageText.badge}
        title={pageText.title}
        highlight={pageText.highlight}
        subtitle={pageText.subtitle}
        breadcrumbLabel={pageText.breadcrumbLabel}
      />

      <section className="py-12 sm:py-20 bg-[#F1F5FB]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid gap-8 lg:gap-10 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <Reveal>
              <TapBox>
                <div className="rounded-3xl bg-night-gradient p-6 sm:p-7 text-white shadow-xl space-y-5">
                  <h2 className="font-heading text-xl sm:text-2xl font-extrabold">
                    {pageText.officeTitle}
                  </h2>
                  <div className="space-y-4 text-sm text-blue-100/90 break-words">
                    <div className="flex items-start gap-3">
                      <MapPin className="h-5 w-5 shrink-0 text-[#38BDF8] mt-0.5" />
                      <span>{general.address}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Mail className="h-5 w-5 shrink-0 text-[#38BDF8]" />
                      <a href={`mailto:${general.email}`} className="tap-scale hover:text-white break-all">
                        {general.email}
                      </a>
                    </div>
                    <div className="flex items-center gap-3">
                      <Phone className="h-5 w-5 shrink-0 text-[#38BDF8]" />
                      <span>{general.phone}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <InstagramIcon className="h-5 w-5 shrink-0 text-[#38BDF8]" />
                      <a
                        href={general.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tap-scale hover:text-white underline underline-offset-4"
                      >
                        {general.instagramHandle}
                      </a>
                    </div>
                  </div>
                </div>
              </TapBox>
            </Reveal>

            <Reveal delay={0.08}>
              <div className="rounded-3xl bg-white p-6 border border-slate-200/80 shadow-sm space-y-2">
                <h3 className="font-heading text-base font-bold text-[#0A1F4D]">
                  {pageText.hoursTitle}
                </h3>
                <p className="text-sm text-slate-600">{pageText.hoursDescription}</p>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.1} className="lg:col-span-7">
            <ContactForm
              formTitle={pageText.formTitle}
              formSubtitle={pageText.formSubtitle}
            />
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}
