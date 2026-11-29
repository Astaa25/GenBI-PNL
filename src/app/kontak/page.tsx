import type { Metadata } from "next";
import { ExternalLink, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import {
  InstagramIcon,
  LinkedinIcon,
  TikTokIcon,
  YoutubeIcon,
} from "@/components/ui/BrandIcons";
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

      <section className="py-12 sm:py-20 bg-[#F1F5FB] bg-tech-grid-light">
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
                      <div className="space-y-1">
                        <span>{general.address}</span>
                        {general.mapsUrl && (
                          <a
                            href={general.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#7DD3FC] hover:text-white underline underline-offset-4 block"
                          >
                            {pageText.mapsLabel || "Buka Peta Lokasi"}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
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
                    {general.whatsappUrl && (
                      <div className="flex items-center gap-3">
                        <MessageCircle className="h-5 w-5 shrink-0 text-[#38BDF8]" />
                        <a
                          href={general.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tap-scale hover:text-white underline underline-offset-4"
                        >
                          {pageText.whatsappLabel || "Chat WhatsApp Resmi"}
                        </a>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2.5 pt-2">
                      {general.instagramUrl && (
                        <a
                          href={general.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="tap-scale inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-[#38BDF8] hover:text-[#0A1F4D] transition-colors"
                        >
                          <InstagramIcon className="h-4 w-4" />
                          {general.instagramHandle}
                        </a>
                      )}
                      {general.youtubeUrl && (
                        <a
                          href={general.youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="YouTube"
                          className="tap-scale inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-[#38BDF8] hover:text-[#0A1F4D] transition-colors"
                        >
                          <YoutubeIcon className="h-4 w-4" />
                        </a>
                      )}
                      {general.tiktokUrl && (
                        <a
                          href={general.tiktokUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="TikTok"
                          className="tap-scale inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-[#38BDF8] hover:text-[#0A1F4D] transition-colors"
                        >
                          <TikTokIcon className="h-4 w-4" />
                        </a>
                      )}
                      {general.linkedinUrl && (
                        <a
                          href={general.linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="LinkedIn"
                          className="tap-scale inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-[#38BDF8] hover:text-[#0A1F4D] transition-colors"
                        >
                          <LinkedinIcon className="h-4 w-4" />
                        </a>
                      )}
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
                <p className="text-sm text-slate-600 text-left sm:text-justify">{pageText.hoursDescription}</p>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.1} className="lg:col-span-7">
            <ContactForm
              formTitle={pageText.formTitle}
              formSubtitle={pageText.formSubtitle}
              successTitle={pageText.successTitle}
              successMessage={pageText.successMessage}
              submitLabel={pageText.submitLabel}
            />
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}
