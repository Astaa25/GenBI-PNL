import Image from "next/image";
import Link from "next/link";
import { Building2, ExternalLink, Landmark } from "lucide-react";
import type { PartnerItem } from "@/lib/types";
import { sanitizeSafeUrl } from "@/lib/utils";

export function PartnerLogoSlot({
  partner,
  dark = false,
}: {
  partner: PartnerItem;
  dark?: boolean;
}) {
  const Icon = partner.id.includes("bi") ? Landmark : Building2;
  const hasLogo = Boolean(partner.logoUrl && partner.logoUrl.trim().length > 0);

  return (
    <div
      className={`rounded-2xl p-4 sm:p-5 transition-all ${
        dark
          ? "glass-dark text-white hover:border-[#38BDF8]/50"
          : "bg-white border border-slate-200/80 shadow-sm hover:shadow-md hover:border-[#3B82F6]/40 text-[#0A1F4D]"
      }`}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <div
          className={`flex h-12 w-12 sm:h-16 sm:w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border p-2 ${
            dark
              ? "bg-white border-white/20 text-[#0A1F4D]"
              : hasLogo
                ? "bg-white border-slate-200 text-[#0B4FA3]"
                : "bg-[#F1F5FB] border-dashed border-[#0B4FA3]/35 text-[#0B4FA3]"
          }`}
        >
          {hasLogo ? (
            <Image
              src={partner.logoUrl!}
              alt={`Logo ${partner.name}`}
              width={64}
              height={64}
              unoptimized
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-center px-1">
              <Icon className="h-6 w-6 text-[#0B4FA3]" />
              <span className="mt-0.5 text-[9px] font-bold uppercase tracking-tight text-[#1E3A78]">
                {partner.shortName}
              </span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-[11px] font-semibold uppercase tracking-wider ${
                dark ? "text-[#7DD3FC]" : "text-[#0B4FA3]"
              }`}
            >
              {partner.role}
            </span>
            {!hasLogo && partner.isPlaceholder && partner.placeholderBadgeText && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  dark
                    ? "bg-amber-400/20 text-amber-200"
                    : "bg-amber-50 text-amber-800 border border-amber-200"
                }`}
              >
                {partner.placeholderBadgeText}
              </span>
            )}
          </div>
          <h3 className="mt-1 font-heading text-base font-bold leading-snug">
            {partner.name}
          </h3>
          <p
            className={`mt-1 text-sm leading-relaxed ${
              dark ? "text-blue-100/80" : "text-slate-600"
            }`}
          >
            {partner.description}
          </p>
          {sanitizeSafeUrl(partner.websiteUrl) && (
            <Link
              href={sanitizeSafeUrl(partner.websiteUrl)!}
              target="_blank"
              rel="noopener noreferrer"
              className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold ${
                dark ? "text-[#38BDF8] hover:text-white" : "text-[#0B4FA3] hover:text-[#3B82F6]"
              }`}
            >
              Situs Resmi
              <ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
