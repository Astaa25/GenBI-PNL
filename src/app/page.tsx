import { Suspense } from "react";
import Image from "next/image";
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  GraduationCap,
  MapPin,
  Quote,
  Users,
  Wallet,
} from "lucide-react";
import { InstagramIcon } from "@/components/ui/BrandIcons";
import { getPublicCmsData } from "@/lib/cms/store";
import { getProgramCoverImage } from "@/lib/time";
import { formatDateId } from "@/lib/utils";
import { PublicShell } from "@/components/public/PublicShell";
import { FuturisticBackdrop } from "@/components/ui/FuturisticBackdrop";
import { SlideLink } from "@/components/ui/PageTransition";
import {
  AnimatedCounter,
  Reveal,
  Starburst,
  TapBox,
  TiltCard,
} from "@/components/ui/MotionPrimitives";
import { CountdownTimer } from "@/components/ui/CountdownTimer";
import { PartnerLogoSlot } from "@/components/ui/PartnerLogoSlot";
import { HomeFormRedirectGuard } from "@/components/public/HomeFormRedirectGuard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getPublicCmsData();
  const { settings, programs, events, posts, literacyArticles, achievements, testimonials } = data;
  const { hero, stats, recruitment, partners, general, pages, mascot } = settings;
  const homeText = pages.home;

  const upcomingEvents = events.filter((e) => e.status === "upcoming");
  const nextEvent =
    upcomingEvents.find((e) => e.isHighlight) ?? upcomingEvents[0];
  const featuredPrograms = programs.filter((p) => p.isFeatured).slice(0, 3);
  const latestPosts = posts.slice(0, 3);
  const literacyPreview = literacyArticles.slice(0, 4);

  return (
    <PublicShell settings={settings}>
      <Suspense fallback={null}>
        <HomeFormRedirectGuard />
      </Suspense>
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[88vh] flex items-center overflow-hidden bg-hero-gradient pt-24 pb-16 sm:pt-28 sm:pb-24 text-white">
        <FuturisticBackdrop />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 w-full">
          <div className="grid items-center gap-10 lg:gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-5 sm:space-y-6">
              <Reveal delay={0.08} y={18}>
                <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.12]">
                  {hero.headline}{" "}
                  <span className="text-gradient-cyan">{hero.highlightText}</span>
                </h1>
              </Reveal>

              <Reveal delay={0.14} y={18}>
                <p className="max-w-2xl text-sm sm:text-lg leading-relaxed text-blue-100/90">
                  {hero.subheadline}
                </p>
              </Reveal>

              <Reveal delay={0.2} y={16}>
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-4 pt-2">
                  <SlideLink
                    href={hero.primaryCtaHref}
                    className="tap-scale inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-white text-[#0A1F4D] font-bold px-3.5 sm:px-7 py-3 sm:py-3.5 text-xs sm:text-base shadow-xl hover:bg-[#BAE6FD] transition-all hover:-translate-y-0.5 text-center"
                  >
                    <GraduationCap className="h-4 w-4 shrink-0 text-[#0B4FA3]" />
                    <span className="truncate">{hero.primaryCtaLabel}</span>
                  </SlideLink>
                  <SlideLink
                    href={hero.secondaryCtaHref}
                    className="tap-scale inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full glass-dark px-3.5 sm:px-7 py-3 sm:py-3.5 text-xs sm:text-base font-semibold text-white hover:bg-white/20 transition-all text-center"
                  >
                    <span className="truncate">{hero.secondaryCtaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  </SlideLink>
                </div>
              </Reveal>

              <Reveal delay={0.3} y={12}>
                <div className="pt-2 sm:pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-blue-100/85">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>{recruitment.statusLabel}</span>
                  </div>
                  <SlideLink
                    href="/tentang"
                    className="tap-scale inline-block underline decoration-[#38BDF8]/60 underline-offset-4 hover:text-white"
                  >
                    {hero.visionLinkLabel}
                  </SlideLink>
                </div>
              </Reveal>
            </div>

            {/* Mascot Visual Showcase */}
            <div className="lg:col-span-5 relative flex items-center justify-center pt-2 lg:pt-0">
              <Reveal delay={0.15} y={20} className="w-full flex justify-center">
                <div className="relative flex items-center justify-center w-full max-w-[280px] sm:max-w-[350px] lg:max-w-[380px] aspect-square">
                  <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-[#38BDF8]/40 via-[#3B82F6]/30 to-white/25 blur-2xl" />
                  <div className="absolute inset-6 rounded-full border border-white/25 bg-white/10 backdrop-blur-md shadow-2xl" />
                  <div className="absolute inset-0 rounded-full border border-dashed border-[#7DD3FC]/35 animate-[spin_28s_linear_infinite]" />

                  <Starburst
                    className="absolute -top-1 right-4 sm:right-8 h-7 w-7 sm:h-9 sm:w-9 text-[#F5A800] opacity-90"
                    color="#F5A800"
                  />
                  <Starburst
                    className="absolute bottom-6 left-0 sm:-left-2 h-6 w-6 sm:h-7 sm:w-7 text-[#38BDF8] opacity-90"
                    color="#38BDF8"
                  />

                  <div className="relative z-10 animate-float-slow px-6 pt-2">
                    <Image
                      src={hero.mascotImageUrl || "/images/mascot-front.png"}
                      alt={hero.mascotBadgeTitle}
                      width={360}
                      height={360}
                      priority
                      unoptimized
                      className="h-auto w-full max-w-[230px] sm:max-w-[300px] object-contain drop-shadow-[0_24px_38px_rgba(10,31,77,0.55)]"
                    />
                  </div>

                  <SlideLink
                    href="/maskot"
                    className="tap-scale group absolute -bottom-2 left-2 right-2 sm:left-4 sm:right-auto sm:max-w-[260px] z-20 rounded-2xl glass-dark px-3.5 py-2 text-xs shadow-lg hover:bg-white/20 transition-colors"
                  >
                    <span className="font-script-accent text-sm text-[#7DD3FC] block leading-none">
                      {hero.mascotBadgeTag}
                    </span>
                    <span className="font-heading font-extrabold text-white text-sm sm:text-base block mt-0.5 group-hover:text-[#BAE6FD]">
                      {mascot.name}
                    </span>
                    <span className="block text-[10px] sm:text-[11px] text-blue-100/85 leading-snug line-clamp-1">
                      {hero.mascotBadgeTitle}
                    </span>
                    {mascot.heroIntroText && (
                      <span className="hidden sm:block mt-0.5 text-[10px] text-[#BAE6FD]/90 leading-snug line-clamp-1">
                        {mascot.heroIntroText}
                      </span>
                    )}
                  </SlideLink>

                  <SlideLink
                    href="/maskot"
                    className="tap-scale absolute top-4 left-0 sm:top-8 sm:-left-2 z-20 rounded-full bg-white/95 px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold text-[#0A1F4D] shadow-lg hover:bg-[#BAE6FD] transition-colors"
                  >
                    {hero.mascotPoseBtnLabel}
                  </SlideLink>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* 2. COUNTDOWN AGENDA TERDEKAT */}
      {nextEvent && (
        <section className="relative z-10 -mt-8 sm:-mt-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <CountdownTimer
              event={nextEvent}
              badgeLabel={homeText.countdownBadge}
              buttonLabel={homeText.countdownBtnLabel}
            />
          </Reveal>
        </section>
      )}

      {/* 3. STATISTIK DAMPAK */}
      <section className="py-14 sm:py-20 bg-white bg-tech-grid-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
            {[
              {
                label: stats.activeMembersLabel,
                value: stats.activeMembers,
                suffix: "+",
                sub: stats.activeMembersSub,
              },
              {
                label: stats.totalProgramsLabel,
                value: stats.totalPrograms,
                suffix: "+",
                sub: stats.totalProgramsSub,
              },
              {
                label: stats.partnerSchoolsLabel,
                value: stats.partnerSchools,
                suffix: "+",
                sub: stats.partnerSchoolsSub,
              },
              {
                label: stats.beneficiariesLabel,
                value: stats.beneficiariesCount,
                suffix: "+",
                sub: stats.beneficiariesSub,
              },
            ].map((item, idx) => (
              <Reveal key={item.label} delay={idx * 0.06}>
                <TapBox className="h-full">
                  <div className="h-full rounded-3xl border border-[#0B4FA3]/10 bg-[#F1F5FB] p-4 sm:p-6 text-center hover:border-[#3B82F6]/40 hover:shadow-lg transition-all">
                    <div className="font-heading text-2xl sm:text-4xl font-extrabold text-gradient-blue">
                      <AnimatedCounter value={item.value} suffix={item.suffix} />
                    </div>
                    <p className="mt-1.5 sm:mt-2 font-heading text-xs sm:text-base font-bold text-[#0A1F4D]">
                      {item.label}
                    </p>
                    <p className="mt-1 text-[11px] sm:text-xs text-slate-600">{item.sub}</p>
                  </div>
                </TapBox>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. PROGRAM UNGGULAN */}
      <section className="py-12 sm:py-24 bg-[#F1F5FB] bg-tech-grid-light">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7 sm:mb-10">
            <Reveal>
              <span className="font-script-accent text-lg sm:text-xl text-[#0B4FA3] font-bold">
                {homeText.programsBadge}
              </span>
              <h2 className="mt-1 font-heading text-2xl sm:text-4xl font-extrabold text-[#0A1F4D]">
                {homeText.programsTitle}{" "}
                <span className="text-gradient-blue">{homeText.programsHighlight}</span>
              </h2>
              <p className="mt-2 max-w-2xl text-xs sm:text-base text-slate-600">
                {homeText.programsSubtitle}
              </p>
            </Reveal>
            <SlideLink
              href="/program"
              className="tap-scale inline-flex items-center gap-2 rounded-full border border-[#0B4FA3]/25 bg-white px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-semibold text-[#0B4FA3] hover:bg-[#0B4FA3] hover:text-white transition-colors self-start md:self-auto whitespace-nowrap"
            >
              {homeText.programsCtaLabel}
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </SlideLink>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-6">
            {featuredPrograms.map((program, idx) => (
              <Reveal key={program.id} delay={idx * 0.08}>
                <TiltCard className="h-full">
                  <SlideLink
                    href={`/program/${program.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl sm:rounded-3xl bg-white border border-slate-200/80 shadow-sm hover:shadow-xl hover:border-[#3B82F6]/40 transition-all"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0A1F4D]">
                      <Image
                        src={getProgramCoverImage(program)}
                        alt={program.title}
                        fill
                        unoptimized
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-2 left-2 sm:top-3 sm:left-3 max-w-[calc(100%-1rem)] truncate rounded-full bg-white/95 px-2 sm:px-3 py-0.5 sm:py-1 text-[9px] sm:text-xs font-bold text-[#0B4FA3] shadow">
                        {program.category}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-2.5 sm:p-6">
                      <span className="text-[10px] sm:text-xs font-semibold text-[#3B82F6] truncate">
                        {program.divisionName}
                      </span>
                      <h3 className="mt-1 sm:mt-1.5 font-heading text-xs sm:text-lg lg:text-xl font-bold leading-snug text-[#0A1F4D] group-hover:text-[#0B4FA3] transition-colors line-clamp-2">
                        {program.title}
                      </h3>
                      <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-slate-600 line-clamp-2 sm:line-clamp-3 flex-1">
                        {program.summary}
                      </p>
                      <div className="mt-2.5 sm:mt-5 pt-2 sm:pt-4 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] sm:text-xs font-semibold text-[#0A1F4D]">
                        <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[#0B4FA3] min-w-0">
                          <Users className="h-3 w-3 sm:h-4 sm:w-4 shrink-0" />
                          <span className="truncate">{program.impactMetric}</span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-slate-400 group-hover:translate-x-1 group-hover:text-[#0B4FA3] transition-all" />
                      </div>
                    </div>
                  </SlideLink>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. BERITA TERBARU */}
      <section className="py-16 sm:py-24 bg-white bg-tech-grid-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <Reveal>
              <span className="text-xs font-bold uppercase tracking-widest text-[#3B82F6]">
                {homeText.newsBadge}
              </span>
              <h2 className="mt-1 font-heading text-2xl sm:text-4xl font-extrabold text-[#0A1F4D]">
                {homeText.newsTitle}{" "}
                <span className="text-gradient-blue">{homeText.newsHighlight}</span>
              </h2>
            </Reveal>
            <SlideLink
              href="/berita"
              className="tap-scale inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-semibold text-[#0A1F4D] hover:bg-[#F1F5FB] transition-colors self-start md:self-auto whitespace-nowrap"
            >
              {homeText.newsCtaLabel}
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </SlideLink>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-6">
            {latestPosts.map((post, idx) => (
              <Reveal key={post.id} delay={idx * 0.08}>
                <TapBox className="h-full">
                  <SlideLink
                    href={`/berita/${post.slug}`}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-sm hover:shadow-xl hover:border-[#3B82F6]/40 transition-all"
                  >
                    <div className="relative aspect-[16/9] overflow-hidden bg-[#0A1F4D]">
                      <Image
                        src={post.coverImage}
                        alt={post.title}
                        fill
                        unoptimized
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-3 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] sm:text-xs text-slate-500">
                        <span className="max-w-full truncate rounded-full bg-[#F1F5FB] px-2 sm:px-2.5 py-0.5 sm:py-1 font-semibold text-[#0B4FA3]">
                          {post.category}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                          {formatDateId(post.publishedAt ?? post.createdAt)}
                        </span>
                      </div>
                      <h3 className="mt-2 sm:mt-3 font-heading text-xs sm:text-lg font-bold text-[#0A1F4D] group-hover:text-[#0B4FA3] transition-colors line-clamp-2">
                        {post.title}
                      </h3>
                      <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-slate-600 line-clamp-2 sm:line-clamp-3 flex-1">
                        {post.excerpt}
                      </p>
                      <span className="mt-2.5 sm:mt-4 inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#0B4FA3]">
                        Baca Selengkapnya
                        <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 group-hover:translate-x-1 transition-transform" />
                      </span>
                    </div>
                  </SlideLink>
                </TapBox>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 6. POJOK LITERASI KEUANGAN */}
      <section className="relative py-12 sm:py-24 bg-night-gradient text-white overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-tech-grid opacity-35" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7 sm:mb-10">
            <Reveal>
              <div className="inline-flex items-center gap-2 rounded-full glass-dark px-3 sm:px-3.5 py-1 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-[#7DD3FC]">
                <Wallet className="h-3.5 w-3.5 shrink-0" />
                {homeText.literacyBadge}
              </div>
              <h2 className="mt-3 font-heading text-2xl sm:text-4xl font-extrabold">
                {homeText.literacyTitle}{" "}
                <span className="text-gradient-cyan">{homeText.literacyHighlight}</span>
              </h2>
              <p className="mt-2 max-w-2xl text-xs sm:text-base text-blue-100/85">
                {homeText.literacySubtitle}
              </p>
            </Reveal>
            <SlideLink
              href="/literasi"
              className="tap-scale inline-flex items-center gap-2 rounded-full bg-white text-[#0A1F4D] px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-bold hover:bg-[#BAE6FD] transition-colors self-start md:self-auto whitespace-nowrap"
            >
              {homeText.literacyCtaLabel}
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </SlideLink>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
            {literacyPreview.map((item, idx) => (
              <Reveal key={item.id} delay={idx * 0.06}>
                <TapBox className="h-full">
                  <SlideLink
                    href={`/literasi#${item.slug}`}
                    className="group flex h-full flex-col rounded-2xl sm:rounded-3xl glass-dark p-3 sm:p-6 hover:bg-white/15 hover:border-[#38BDF8]/50 transition-all"
                  >
                    <span className="inline-flex w-fit max-w-full items-center gap-1 sm:gap-1.5 rounded-full bg-[#38BDF8]/20 px-2 sm:px-3 py-0.5 sm:py-1 text-[9px] sm:text-xs font-bold text-[#7DD3FC]">
                      <BookOpen className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 shrink-0" />
                      <span className="truncate">{item.topic}</span>
                    </span>
                    <h3 className="mt-2.5 sm:mt-4 font-heading text-xs sm:text-lg font-bold leading-snug text-white group-hover:text-[#BAE6FD] transition-colors line-clamp-2">
                      {item.title}
                    </h3>
                    <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-blue-100/80 line-clamp-2 sm:line-clamp-3 flex-1">
                      {item.summary}
                    </p>
                    <div className="mt-2.5 sm:mt-4 text-[10px] sm:text-xs font-semibold text-[#38BDF8]">
                      {item.readTimeMinutes} menit baca →
                    </div>
                  </SlideLink>
                </TapBox>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. PRESTASI, TESTIMONI & SOROTAN INSTAGRAM */}
      <section className="py-16 sm:py-24 bg-[#F1F5FB]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          <Reveal>
            <span className="text-xs font-bold uppercase tracking-widest text-[#0B4FA3]">
              {homeText.showcaseBadge}
            </span>
            <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
              {homeText.showcaseTitle}
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Kolom Kiri – Prestasi (1 Card Utama) */}
            {achievements[0] && (
              <Reveal delay={0.05} className="h-full">
                <TapBox className="h-full">
                  <div className="h-full rounded-3xl bg-white p-6 sm:p-8 border border-[#0B4FA3]/10 shadow-sm flex flex-col justify-between gap-6">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#0B4FA3]">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200/70 px-3 py-1 text-[#0A1F4D]">
                          <Award className="h-4 w-4 text-[#F5A800] shrink-0" />
                          <span>{achievements[0].level}</span>
                        </span>
                        <span className="rounded-full bg-[#F1F5FB] px-3 py-1 text-[#0B4FA3]">
                          {achievements[0].year}
                        </span>
                      </div>
                      <h3 className="mt-4 font-heading text-lg sm:text-xl font-bold text-[#0A1F4D] leading-snug">
                        {achievements[0].title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                        {achievements[0].description}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-slate-100">
                      <SlideLink
                        href="/prestasi"
                        className="tap-scale inline-flex items-center gap-2 rounded-full bg-[#F1F5FB] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#0B4FA3] border border-[#0B4FA3]/15 hover:bg-[#0B4FA3] hover:text-white transition-colors"
                      >
                        {homeText.showcaseCtaLabel}
                        <ArrowRight className="h-4 w-4" />
                      </SlideLink>
                    </div>
                  </div>
                </TapBox>
              </Reveal>
            )}

            {/* Kolom Kanan – Testimoni (1 Card Utama) */}
            {testimonials[0] && (
              <Reveal delay={0.1} className="h-full">
                <TapBox className="h-full">
                  <div className="h-full rounded-3xl bg-white p-6 sm:p-8 border border-[#0B4FA3]/10 shadow-sm flex flex-col justify-between gap-6">
                    <div>
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F1F5FB] text-[#38BDF8]">
                        <Quote className="h-5 w-5" />
                      </div>
                      <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-700 italic">
                        &ldquo;{testimonials[0].quote}&rdquo;
                      </p>
                    </div>
                    <div className="pt-4 border-t border-slate-100">
                      <p className="font-heading text-sm sm:text-base font-bold text-[#0A1F4D]">
                        {testimonials[0].personName}
                      </p>
                      <p className="text-xs sm:text-sm font-medium text-[#0B4FA3]">
                        {testimonials[0].roleLabel}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{testimonials[0].cohort}</p>
                    </div>
                  </div>
                </TapBox>
              </Reveal>
            )}
          </div>

          {/* Feed Resmi Instagram – 1 Card Horizontal Lebar Penuh */}
          <Reveal delay={0.14}>
            <div className="relative overflow-hidden w-full rounded-3xl bg-gradient-to-r from-[#0A1F4D] via-[#2563EB] to-[#6D28D9] p-6 sm:p-8 text-white shadow-lg">
              <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
              <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start sm:items-center gap-4">
                  <div className="hidden sm:flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 text-white shadow-inner">
                    <InstagramIcon className="h-7 w-7" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#BAE6FD]">
                      <InstagramIcon className="h-4 w-4 sm:hidden" />
                      <span>
                        {homeText.instagramBannerBadge} {general.instagramHandle}
                      </span>
                    </div>
                    <h3 className="font-heading text-lg sm:text-2xl font-bold text-white">
                      {homeText.instagramBannerTitle}
                    </h3>
                    <p className="text-xs sm:text-sm text-blue-100/90 max-w-2xl">
                      {homeText.instagramBannerSubtitle}
                    </p>
                  </div>
                </div>
                <a
                  href={general.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap-scale inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#0A1F4D] shadow-md hover:bg-[#BAE6FD] transition-colors shrink-0 w-full md:w-auto"
                >
                  <InstagramIcon className="h-4 w-4" />
                  {homeText.instagramBannerCta}
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 8. MITRA & CTA REKRUTMEN */}
      <section className="py-16 sm:py-24 bg-white bg-tech-grid-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div>
            <Reveal className="text-center max-w-2xl mx-auto mb-8">
              <span className="text-xs font-bold uppercase tracking-widest text-[#0B4FA3]">
                {homeText.partnersBadge}
              </span>
              <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
                {homeText.partnersTitle}
              </h2>
            </Reveal>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-5">
              {partners.map((partner) => (
                <TapBox key={partner.id}>
                  <PartnerLogoSlot partner={partner} />
                </TapBox>
              ))}
            </div>
          </div>

          <Reveal>
            <div className="relative overflow-hidden rounded-3xl bg-hero-gradient p-6 sm:p-12 text-white shadow-2xl">
              <div className="pointer-events-none absolute -right-12 -bottom-12 h-64 w-64 rounded-full bg-[#38BDF8]/30 blur-3xl" />
              <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
                <div className="max-w-2xl space-y-3">
                  <span className="inline-flex items-center gap-2 rounded-full glass-dark px-3.5 py-1 text-xs font-bold text-[#BAE6FD]">
                    <MapPin className="h-3.5 w-3.5 text-[#38BDF8]" />
                    {recruitment.periodLabel}
                  </span>
                  <h2 className="font-heading text-2xl sm:text-4xl font-extrabold leading-tight">
                    {recruitment.headline}
                  </h2>
                  <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed">
                    {recruitment.description}
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 sm:gap-3 shrink-0">
                  <a
                    href={recruitment.formUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tap-scale inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-white px-3.5 sm:px-7 py-3 sm:py-3.5 text-xs sm:text-base font-bold text-[#0A1F4D] shadow-lg hover:bg-[#BAE6FD] transition-colors text-center"
                  >
                    <span className="truncate">{homeText.recruitmentPrimaryBtnLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  </a>
                  <SlideLink
                    href="/rekrutmen"
                    className="tap-scale inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full glass-dark px-3.5 sm:px-6 py-3 sm:py-3.5 text-xs sm:text-base font-semibold text-white hover:bg-white/20 transition-colors text-center"
                  >
                    <span className="truncate">{homeText.recruitmentSecondaryBtnLabel}</span>
                  </SlideLink>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </PublicShell>
  );
}
