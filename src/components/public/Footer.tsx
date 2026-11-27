import Image from "next/image";
import { Mail, MapPin, Phone } from "lucide-react";
import { InstagramIcon, YoutubeIcon } from "@/components/ui/BrandIcons";
import type { GeneralSettings, PartnerItem } from "@/lib/types";
import { PartnerLogoSlot } from "@/components/ui/PartnerLogoSlot";
import { SlideLink } from "@/components/ui/PageTransition";

export function Footer({
  general,
  partners,
}: {
  general: GeneralSettings;
  partners: PartnerItem[];
}) {
  return (
    <footer className="relative bg-night-gradient text-white overflow-hidden">
      <div className="h-2 w-full aceh-motif-divider" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        {/* Partner Logos Row */}
        <div className="mb-12 grid gap-4 md:grid-cols-2">
          {partners.map((partner) => (
            <PartnerLogoSlot key={partner.id} partner={partner} dark />
          ))}
        </div>

        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4 border-t border-white/10 pt-12">
          <div className="lg:col-span-1 space-y-4">
            <div className="inline-flex items-center gap-3 rounded-2xl bg-white p-2.5 shadow-lg">
              <Image
                src={general.logoFullUrl || "/images/logo-genbi-pnl.png"}
                alt={`Logo ${general.siteName}`}
                width={150}
                height={150}
                unoptimized
                className="h-14 w-auto object-contain"
              />
            </div>
            <p className="text-sm leading-relaxed text-blue-100/85">
              {general.description}
            </p>
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-[#7DD3FC]">
              {general.footerExploreTitle}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-blue-100/85">
              <li><SlideLink href="/tentang" className="hover:text-white transition-colors">{general.navLabels.about}</SlideLink></li>
              <li><SlideLink href="/pengurus" className="hover:text-white transition-colors">{general.navLabels.members}</SlideLink></li>
              <li><SlideLink href="/program" className="hover:text-white transition-colors">{general.navLabels.programs}</SlideLink></li>
              <li><SlideLink href="/agenda" className="hover:text-white transition-colors">{general.navLabels.events}</SlideLink></li>
              <li><SlideLink href="/berita" className="hover:text-white transition-colors">{general.navLabels.news}</SlideLink></li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-[#7DD3FC]">
              {general.footerServicesTitle}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-blue-100/85">
              <li><SlideLink href="/literasi" className="hover:text-white transition-colors">{general.navLabels.literacy}</SlideLink></li>
              <li><SlideLink href="/rekrutmen" className="hover:text-white transition-colors">{general.navLabels.recruitment}</SlideLink></li>
              <li><SlideLink href="/galeri" className="hover:text-white transition-colors">{general.navLabels.gallery}</SlideLink></li>
              <li><SlideLink href="/prestasi" className="hover:text-white transition-colors">{general.navLabels.achievements}</SlideLink></li>
              <li><SlideLink href="/maskot" className="hover:text-white transition-colors">{general.navLabels.mascot}</SlideLink></li>
              <li><SlideLink href="/kontak" className="hover:text-white transition-colors">{general.navLabels.contact}</SlideLink></li>
            </ul>
          </div>

          <div>
            <h3 className="font-heading text-sm font-bold uppercase tracking-wider text-[#7DD3FC]">
              {general.footerContactTitle}
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-blue-100/85 break-words">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-[#38BDF8] mt-1" />
                <span>{general.address}</span>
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
            </ul>
            <div className="mt-5 flex items-center gap-3">
              <a
                href={general.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram GenBI PNL"
                className="tap-scale inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-2 text-xs font-semibold hover:bg-[#38BDF8] hover:text-[#0A1F4D] transition-colors"
              >
                <InstagramIcon className="h-4 w-4" />
                {general.instagramHandle}
              </a>
              <a
                href={general.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube GenBI PNL"
                className="tap-scale inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-[#38BDF8] hover:text-[#0A1F4D] transition-colors"
              >
                <YoutubeIcon className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-blue-200/75">
          <p>
            © {new Date().getFullYear()} {general.siteName} — {general.tagline}.
          </p>
          <p>{general.footerBottomNote}</p>
        </div>
      </div>
    </footer>
  );
}
