import Image from "next/image";
import { ExternalLink, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import {
  InstagramIcon,
  LinkedinIcon,
  TikTokIcon,
  YoutubeIcon,
} from "@/components/ui/BrandIcons";
import type { GeneralSettings, PartnerItem } from "@/lib/types";
import { PartnerLogoSlot } from "@/components/ui/PartnerLogoSlot";
import { SlideLink } from "@/components/ui/PageTransition";

export function Footer({
  general,
  partners,
  mapsLabel = "Buka Peta Lokasi",
  whatsappLabel = "Chat WhatsApp Resmi",
}: {
  general: GeneralSettings;
  partners: PartnerItem[];
  mapsLabel?: string;
  whatsappLabel?: string;
}) {
  const copyrightText =
    general.footerCopyrightText?.trim() ||
    `© ${new Date().getFullYear()} ${general.siteName} — ${general.tagline}.`;

  return (
    <footer className="relative bg-night-gradient text-white overflow-hidden">
      <div className="h-2 w-full aceh-motif-divider" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {/* Partner Logos Row */}
        <div className="mb-8 sm:mb-12 grid gap-3 sm:gap-4 md:grid-cols-2">
          {partners.map((partner) => (
            <PartnerLogoSlot key={partner.id} partner={partner} dark />
          ))}
        </div>

        <div className="grid gap-8 sm:gap-10 lg:grid-cols-12 border-t border-white/10 pt-8 sm:pt-12">
          {/* Brand Logo & Description */}
          <div className="lg:col-span-3 space-y-3 sm:space-y-4">
            <div className="inline-flex h-22 w-22 sm:h-28 sm:w-28 items-center justify-center overflow-hidden rounded-full bg-white p-2 sm:p-3 shadow-lg">
              <Image
                src={general.logoFullUrl || "/images/logo-genbi-pnl.png"}
                alt={`Logo ${general.siteName}`}
                width={150}
                height={150}
                unoptimized
                className="h-full w-full object-contain"
              />
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-blue-100/85">
              {general.description}
            </p>
          </div>

          {/* Jelajahi + Edukasi & Layanan: selalu 2 kolom berdampingan termasuk pada mobile */}
          <div className="grid grid-cols-2 gap-6 sm:gap-8 lg:col-span-5">
            <div className="min-w-0">
              <h3 className="font-heading text-xs sm:text-sm font-bold uppercase tracking-wider text-[#7DD3FC]">
                {general.footerExploreTitle}
              </h3>
              <ul className="mt-3 sm:mt-4 space-y-2 sm:space-y-2.5 text-xs sm:text-sm text-blue-100/85">
                <li><SlideLink href="/tentang" className="hover:text-white transition-colors block truncate">{general.navLabels.about}</SlideLink></li>
                <li><SlideLink href="/pengurus" className="hover:text-white transition-colors block truncate">{general.navLabels.members}</SlideLink></li>
                <li><SlideLink href="/program" className="hover:text-white transition-colors block truncate">{general.navLabels.programs}</SlideLink></li>
                <li><SlideLink href="/agenda" className="hover:text-white transition-colors block truncate">{general.navLabels.events}</SlideLink></li>
                <li><SlideLink href="/berita" className="hover:text-white transition-colors block truncate">{general.navLabels.news}</SlideLink></li>
              </ul>
            </div>

            <div className="min-w-0">
              <h3 className="font-heading text-xs sm:text-sm font-bold uppercase tracking-wider text-[#7DD3FC]">
                {general.footerServicesTitle}
              </h3>
              <ul className="mt-3 sm:mt-4 space-y-2 sm:space-y-2.5 text-xs sm:text-sm text-blue-100/85">
                <li><SlideLink href="/literasi" className="hover:text-white transition-colors block truncate">{general.navLabels.literacy}</SlideLink></li>
                <li><SlideLink href="/rekrutmen" className="hover:text-white transition-colors block truncate">{general.navLabels.recruitment}</SlideLink></li>
                <li><SlideLink href="/galeri" className="hover:text-white transition-colors block truncate">{general.navLabels.gallery}</SlideLink></li>
                <li><SlideLink href="/prestasi" className="hover:text-white transition-colors block truncate">{general.navLabels.achievements}</SlideLink></li>
                <li><SlideLink href="/maskot" className="hover:text-white transition-colors block truncate">{general.navLabels.mascot}</SlideLink></li>
                <li><SlideLink href="/kontak" className="hover:text-white transition-colors block truncate">{general.navLabels.contact}</SlideLink></li>
              </ul>
            </div>
          </div>

          {/* Kontak Resmi */}
          <div className="lg:col-span-4">
            <h3 className="font-heading text-xs sm:text-sm font-bold uppercase tracking-wider text-[#7DD3FC]">
              {general.footerContactTitle}
            </h3>
            <ul className="mt-3 sm:mt-4 space-y-2.5 sm:space-y-3 text-xs sm:text-sm text-blue-100/85 break-words">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-[#38BDF8] mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <span className="block leading-relaxed">{general.address}</span>
                  {general.mapsUrl && (
                    <a
                      href={general.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7DD3FC] hover:text-white underline underline-offset-4"
                    >
                      {mapsLabel}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#38BDF8]" />
                <a href={`mailto:${general.email}`} className="tap-scale hover:text-white break-all">
                  {general.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#38BDF8]" />
                <span>{general.phone}</span>
              </li>
              {general.whatsappUrl && (
                <li className="flex items-center gap-2.5">
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <a
                    href={general.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tap-scale hover:text-white underline underline-offset-4"
                  >
                    {whatsappLabel}
                  </a>
                </li>
              )}
            </ul>

            <div className="mt-4 sm:mt-5 flex flex-wrap items-center gap-2">
              {general.instagramUrl && (
                <a
                  href={general.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram GenBI PNL"
                  className="tap-scale inline-flex items-center gap-2 rounded-full bg-white/10 px-3 sm:px-3.5 py-2 text-xs font-semibold hover:bg-[#38BDF8] hover:text-[#0A1F4D] transition-colors max-w-full"
                >
                  <InstagramIcon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{general.instagramHandle}</span>
                </a>
              )}
              {general.youtubeUrl && (
                <a
                  href={general.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube GenBI PNL"
                  className="tap-scale inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-[#38BDF8] hover:text-[#0A1F4D] transition-colors"
                >
                  <YoutubeIcon className="h-4 w-4" />
                </a>
              )}
              {general.tiktokUrl && (
                <a
                  href={general.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok GenBI PNL"
                  className="tap-scale inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-[#38BDF8] hover:text-[#0A1F4D] transition-colors"
                >
                  <TikTokIcon className="h-4 w-4" />
                </a>
              )}
              {general.linkedinUrl && (
                <a
                  href={general.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn GenBI PNL"
                  className="tap-scale inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-[#38BDF8] hover:text-[#0A1F4D] transition-colors"
                >
                  <LinkedinIcon className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8 sm:mt-12 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4 border-t border-white/10 pt-5 sm:pt-6 text-[11px] sm:text-xs text-blue-200/75 text-center sm:text-left">
          <p>{copyrightText}</p>
          <p>{general.footerBottomNote}</p>
        </div>
      </div>
    </footer>
  );
}
