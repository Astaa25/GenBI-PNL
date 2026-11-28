import { INITIAL_CMS_DATA } from "@/lib/seed-data";
import type { SiteSettings } from "@/lib/types";

export function mergeSiteSettings(
  partial?: Partial<Record<keyof SiteSettings, unknown>> | null
): SiteSettings {
  const base = structuredClone(INITIAL_CMS_DATA.settings);
  if (!partial) return base;

  const p = partial as Partial<SiteSettings>;
  if (p.general) {
    base.general = {
      ...base.general,
      ...p.general,
      navLabels: {
        ...base.general.navLabels,
        ...(p.general.navLabels ?? {}),
      },
    };
  }
  if (p.hero) base.hero = { ...base.hero, ...p.hero };
  if (p.about) {
    base.about = {
      ...base.about,
      ...p.about,
      advisors:
        Array.isArray(p.about.advisors) && p.about.advisors.length > 0
          ? p.about.advisors
          : base.about.advisors,
    };
  }
  if (p.stats) base.stats = { ...base.stats, ...p.stats };
  if (p.recruitment) base.recruitment = { ...base.recruitment, ...p.recruitment };
  if (Array.isArray(p.partners)) base.partners = p.partners;
  if (p.mascot) base.mascot = { ...base.mascot, ...p.mascot };
  if (p.pages) {
    const pages = p.pages as Partial<SiteSettings["pages"]>;
    base.pages = {
      home: { ...base.pages.home, ...(pages.home ?? {}) },
      tentang: { ...base.pages.tentang, ...(pages.tentang ?? {}) },
      pengurus: {
        ...base.pages.pengurus,
        ...(pages.pengurus ?? {}),
        memberPeriods:
          Array.isArray(pages.pengurus?.memberPeriods) &&
          pages.pengurus.memberPeriods.length > 0
            ? pages.pengurus.memberPeriods
            : base.pages.pengurus.memberPeriods,
      },
      program: { ...base.pages.program, ...(pages.program ?? {}) },
      agenda: { ...base.pages.agenda, ...(pages.agenda ?? {}) },
      berita: { ...base.pages.berita, ...(pages.berita ?? {}) },
      literasi: { ...base.pages.literasi, ...(pages.literasi ?? {}) },
      rekrutmen: { ...base.pages.rekrutmen, ...(pages.rekrutmen ?? {}) },
      galeri: { ...base.pages.galeri, ...(pages.galeri ?? {}) },
      prestasi: { ...base.pages.prestasi, ...(pages.prestasi ?? {}) },
      maskot: { ...base.pages.maskot, ...(pages.maskot ?? {}) },
      kontak: { ...base.pages.kontak, ...(pages.kontak ?? {}) },
    };
  }
  return base;
}

