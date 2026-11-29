import { ChevronRight } from "lucide-react";
import { Starburst } from "@/components/ui/MotionPrimitives";
import { SlideLink } from "@/components/ui/PageTransition";

export function PageHeroHeader({
  badge,
  title,
  highlight,
  subtitle,
  breadcrumbLabel,
}: {
  badge: string;
  title: string;
  highlight?: string;
  subtitle: string;
  breadcrumbLabel: string;
}) {
  return (
    <section className="relative overflow-hidden bg-hero-gradient pt-24 pb-12 sm:pt-32 sm:pb-20 text-white">
      <div className="pointer-events-none absolute inset-0 bg-tech-grid opacity-45" />
      <div className="pointer-events-none absolute -top-24 right-10 h-72 w-72 rounded-full bg-[#38BDF8]/30 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-56 w-56 rounded-full bg-[#0A1F4D]/50 blur-3xl" />
      <Starburst
        className="pointer-events-none absolute right-10 top-24 h-12 w-12 opacity-25 hidden sm:block"
        color="#FFFFFF"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex items-center gap-1.5 text-xs font-medium text-blue-100/80"
        >
          <SlideLink href="/" className="hover:text-white transition-colors">
            Beranda
          </SlideLink>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-white font-semibold">{breadcrumbLabel}</span>
        </nav>

        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full glass-dark px-3 sm:px-3.5 py-1 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-[#BAE6FD]">
            {badge}
          </span>
          <h1 className="mt-3 sm:mt-4 font-heading text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
            {title}{" "}
            {highlight && <span className="text-gradient-cyan">{highlight}</span>}
          </h1>
          <p className="mt-3 sm:mt-4 text-sm sm:text-lg leading-relaxed text-blue-100/90 text-left sm:text-justify">
            {subtitle}
          </p>
        </div>
      </div>
    </section>
  );
}

