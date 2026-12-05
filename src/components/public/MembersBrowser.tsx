"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  History,
  Landmark,
  Network,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { DivisionIcon, InstagramIcon } from "@/components/ui/BrandIcons";
import { SlideLink } from "@/components/ui/PageTransition";
import type { AdvisorItem, Division, Member, MemberPeriodConfig } from "@/lib/types";
import {
  getInitials,
  sanitizeSafeUrl,
  sortAdvisors,
  sortMembersByHierarchy,
} from "@/lib/utils";

interface OrgChartConfig {
  badge?: string;
  title?: string;
  subtitle?: string;
  patronTitle?: string;
  patronSub?: string;
}

function normalizeMemberName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function getPeriodStatusChip(status: MemberPeriodConfig["status"]) {
  if (status === "active") {
    return {
      text: "Aktif",
      dotClass: "bg-emerald-400 animate-pulse",
      badgeClass: "bg-emerald-500/15 text-emerald-700 border-emerald-200",
    };
  }
  if (status === "coming_soon") {
    return {
      text: "Coming Soon",
      dotClass: "bg-amber-400",
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    };
  }
  return {
    text: "Arsip",
    dotClass: "bg-slate-400",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
  };
}

export function MembersBrowser({
  divisions,
  members,
  periodConfigs,
  mascotImageUrl = "/images/mascot-front.png",
  advisors = [],
  orgChartConfig,
}: {
  divisions: Division[];
  members: Member[];
  periodConfigs: MemberPeriodConfig[];
  mascotImageUrl?: string;
  advisors?: AdvisorItem[];
  orgChartConfig?: OrgChartConfig;
}) {
  const [selectedMember, setSelectedMember] = useState<{
    member: Member;
    statusBadge: { type: "active" | "continuing" | "demisioner"; label: string };
  } | null>(null);
  const orderedPeriods = useMemo<MemberPeriodConfig[]>(() => {
    const map = new Map<string, MemberPeriodConfig>();
    for (const cfg of periodConfigs) {
      map.set(cfg.period, cfg);
    }
    for (const m of members) {
      if (!map.has(m.cohortPeriod)) {
        map.set(m.cohortPeriod, {
          period: m.cohortPeriod,
          status: "archived",
          badgeLabel: "Arsip Periode",
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.period.localeCompare(a.period));
  }, [periodConfigs, members]);

  const activeConfig = useMemo(
    () =>
      orderedPeriods.find((p) => p.status === "active") ??
      orderedPeriods.find((p) =>
        members.some((m) => m.cohortPeriod === p.period)
      ) ??
      orderedPeriods[0],
    [orderedPeriods, members]
  );

  const [selectedPeriod, setSelectedPeriod] = useState(
    activeConfig?.period || "2025-2026"
  );
  const [selectedDivision, setSelectedDivision] = useState<string>("all");

  const currentPeriodCfg =
    orderedPeriods.find((p) => p.period === selectedPeriod) ?? {
      period: selectedPeriod,
      status: "archived" as const,
      badgeLabel: "Arsip Periode",
    };

  // Normalized names of members in the active period to auto-detect Demisioner vs Continuing
  const activeMemberNames = useMemo(() => {
    const activePeriod = activeConfig?.period;
    const set = new Set<string>();
    if (!activePeriod) return set;
    for (const m of members) {
      if (m.cohortPeriod === activePeriod) {
        set.add(normalizeMemberName(m.fullName));
      }
    }
    return set;
  }, [members, activeConfig]);

  const orderedAdvisors = useMemo(() => sortAdvisors(advisors), [advisors]);

  const periodMembers = useMemo(
    () =>
      sortMembersByHierarchy(
        members.filter((m) => m.cohortPeriod === selectedPeriod),
        divisions
      ),
    [members, selectedPeriod, divisions]
  );

  const filteredMembers = useMemo(
    () =>
      periodMembers.filter(
        (m) => selectedDivision === "all" || m.divisionName === selectedDivision
      ),
    [periodMembers, selectedDivision]
  );

  const isComingSoonView =
    currentPeriodCfg.status === "coming_soon" && periodMembers.length === 0
      ? true
      : currentPeriodCfg.status === "coming_soon";

  const isArchivedPeriod = currentPeriodCfg.status === "archived";

  const archivedCounts = useMemo(() => {
    if (!isArchivedPeriod) return { demisioner: 0, continuing: 0 };
    let demisioner = 0;
    let continuing = 0;
    for (const m of periodMembers) {
      if (activeMemberNames.has(normalizeMemberName(m.fullName))) continuing++;
      else demisioner++;
    }
    return { demisioner, continuing };
  }, [isArchivedPeriod, periodMembers, activeMemberNames]);

  const bphDivision = useMemo(
    () =>
      divisions.find(
        (d) =>
          d.slug === "bph" ||
          d.name.toLowerCase().includes("badan pengurus harian")
      ),
    [divisions]
  );

  const periodBphAll = useMemo(
    () =>
      [...periodMembers.filter((m) => m.isBph)].sort(
        (a, b) => a.sortOrder - b.sortOrder
      ),
    [periodMembers]
  );

  const allDivisionGroups = useMemo(
    () =>
      [...divisions.filter((d) => d.slug !== "bph")].sort(
        (a, b) => a.sortOrder - b.sortOrder
      ),
    [divisions]
  );

  const bphMembers = filteredMembers.filter((m) => m.isBph);
  const divisionGroups = allDivisionGroups.filter(
    (d) => selectedDivision === "all" || d.name === selectedDivision
  );

  const scrollToSection = (sectionId: string, divisionName?: string) => {
    if (divisionName && selectedDivision !== "all" && selectedDivision !== divisionName) {
      setSelectedDivision("all");
    }
    setTimeout(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 60);
  };

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Period & Division Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-3xl bg-[#F1F5FB] p-4 sm:p-5 border border-[#0B4FA3]/10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#0A1F4D] mr-1">
            Periode:
          </span>
          {orderedPeriods.map((cfg) => {
            const active = selectedPeriod === cfg.period;
            const chip = getPeriodStatusChip(cfg.status);
            return (
              <motion.button
                key={cfg.period}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setSelectedPeriod(cfg.period)}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3 sm:px-4 py-1 sm:py-1.5 text-[11px] sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                  active ? "text-white" : "bg-white text-slate-700 hover:bg-blue-50"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="period-active-pill"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#0B4FA3] shadow"
                  />
                )}
                <span className={`relative z-10 h-2 w-2 rounded-full ${chip.dotClass}`} />
                <span className="relative z-10">{cfg.period}</span>
                <span
                  className={`relative z-10 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {chip.text}
                </span>
              </motion.button>
            );
          })}
        </div>

        {!isComingSoonView && (
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {[
              { key: "all", label: "Semua Divisi" },
              ...divisions.map((div) => ({ key: div.name, label: div.shortLabel })),
            ].map((item) => {
              const active = selectedDivision === item.key;
              return (
                <motion.button
                  key={item.key}
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setSelectedDivision(item.key)}
                  className={`relative rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors ${
                    active ? "text-white" : "bg-white text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="division-active-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-[#0A1F4D]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      {/* Coming Soon View (e.g. 2026-2027) */}
      {isComingSoonView ? (
        <motion.div
          key={`coming-soon-${selectedPeriod}`}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="relative overflow-hidden rounded-3xl bg-night-gradient p-8 sm:p-12 text-white shadow-2xl border border-[#38BDF8]/30"
        >
          <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-[#38BDF8]/25 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/20 border border-amber-300/35 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-200">
                <Clock className="h-3.5 w-3.5" />
                Coming Soon • Periode {currentPeriodCfg.period}
              </div>
              <h2 className="font-heading text-2xl sm:text-4xl font-extrabold leading-tight">
                {currentPeriodCfg.comingSoonTitle ||
                  `Kepengurusan Periode ${currentPeriodCfg.period} Segera Hadir`}
              </h2>
              <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed max-w-2xl">
                {currentPeriodCfg.comingSoonDescription ||
                  `Susunan struktur kepengurusan GenBI Komisariat Politeknik Negeri Lhokseumawe periode ${currentPeriodCfg.period} sedang dalam tahap persiapan.`}
              </p>
              {currentPeriodCfg.comingSoonNote && (
                <p className="text-xs sm:text-sm text-[#BAE6FD]">
                  {currentPeriodCfg.comingSoonNote}
                </p>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <SlideLink
                  href="/rekrutmen"
                  className="tap-scale inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#0A1F4D] shadow-lg hover:bg-[#BAE6FD] transition-colors"
                >
                  <Sparkles className="h-4 w-4 text-[#0B4FA3]" />
                  Info Seleksi Beasiswa BI
                  <ArrowRight className="h-4 w-4" />
                </SlideLink>
                {activeConfig && activeConfig.period !== selectedPeriod && (
                  <button
                    type="button"
                    onClick={() => setSelectedPeriod(activeConfig.period)}
                    className="tap-scale inline-flex items-center gap-2 rounded-full glass-dark px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
                  >
                    Lihat Pengurus Aktif ({activeConfig.period})
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-4 flex justify-center">
              <div className="relative flex h-48 w-48 sm:h-56 sm:w-56 items-center justify-center rounded-full bg-white/10 border border-white/20 backdrop-blur-md p-4">
                <Image
                  src={mascotImageUrl}
                  alt="Maskot GenBI Komisariat PNL"
                  width={200}
                  height={200}
                  unoptimized
                  className="h-full w-full object-contain animate-float-slow drop-shadow-2xl"
                />
              </div>
            </div>
          </div>
        </motion.div>
      ) : (
        <>
          {/* Archived / Demisioner Summary Banner */}
          {isArchivedPeriod && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-amber-50/80 border border-amber-200/80 px-5 py-4 text-xs sm:text-sm text-amber-950">
              <div className="flex items-start sm:items-center gap-2.5">
                <History className="h-4 w-4 shrink-0 text-amber-700 mt-0.5 sm:mt-0" />
                <span>
                  Arsip Kepengurusan <strong>{selectedPeriod}</strong>: anggota yang tidak tercantum di periode aktif{" "}
                  <strong>{activeConfig?.period}</strong> otomatis berstatus{" "}
                  <strong>Demisioner</strong>.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-[11px] font-bold">
                <span className="rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-amber-900">
                  {archivedCounts.demisioner} Demisioner
                </span>
                <span className="rounded-full bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 text-emerald-900">
                  {archivedCounts.continuing} Lanjut {activeConfig?.period}
                </span>
              </div>
            </div>
          )}

          {/* Bagan & Garis Struktur Organisasi Keseluruhan */}
          {periodMembers.length > 0 && (
            <OrganizationChartDiagram
              period={selectedPeriod}
              bphDivision={bphDivision}
              bphMembers={periodBphAll}
              divisions={allDivisionGroups}
              periodMembers={periodMembers}
              advisors={orderedAdvisors}
              config={orgChartConfig}
              onJumpToBph={() => scrollToSection("section-bph", bphDivision?.name)}
              onJumpToDivision={(div) =>
                scrollToSection(`section-div-${div.slug}`, div.name)
              }
            />
          )}

          {/* BPH Section */}
          {bphMembers.length > 0 && (
            <section id="section-bph" className="scroll-mt-24 space-y-5 sm:space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-white shadow"
                    style={{ backgroundColor: bphDivision?.accentColor || "#0A1F4D" }}
                  >
                    <DivisionIcon
                      iconName={bphDivision?.iconName || "BphHand"}
                      className="h-5 w-5 text-[#38BDF8]"
                    />
                  </div>
                  <div>
                    <span className="font-script-accent text-lg font-bold text-[#0B4FA3]">
                      Pimpinan Komisariat
                    </span>
                    <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0A1F4D]">
                      {bphDivision?.name || "Badan Pengurus Harian"} (BPH)
                    </h2>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] border border-[#0B4FA3]/15 px-3.5 py-1 text-xs font-bold text-[#0B4FA3]">
                  <Users className="h-3.5 w-3.5" />
                  {bphMembers.length} Pengurus Inti
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 sm:gap-4 lg:gap-5">
                {bphMembers.map((member, idx) => {
                  const statusBadge: {
                    type: "active" | "continuing" | "demisioner";
                    label: string;
                  } = isArchivedPeriod
                    ? activeMemberNames.has(normalizeMemberName(member.fullName))
                      ? { type: "continuing", label: `Lanjut ${activeConfig?.period}` }
                      : { type: "demisioner", label: "Demisioner" }
                    : { type: "active", label: `Aktif ${selectedPeriod}` };

                  return (
                    <MemberCard
                      key={member.id}
                      member={member}
                      highlight
                      index={idx}
                      statusBadge={statusBadge}
                      onOpenDetail={() => setSelectedMember({ member, statusBadge })}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {/* 5 Divisions */}
          <div className="space-y-8 sm:space-y-12">
            {divisionGroups.map((division) => {
              const divMembers = filteredMembers
                .filter((m) => !m.isBph && m.divisionName === division.name)
                .sort((a, b) => {
                  const aHead = a.roleTitle.startsWith("Ketua ") ? 0 : 1;
                  const bHead = b.roleTitle.startsWith("Ketua ") ? 0 : 1;
                  if (aHead !== bHead) return aHead - bHead;
                  return a.sortOrder - b.sortOrder;
                });

              if (divMembers.length === 0 && (selectedDivision !== "all" || isArchivedPeriod)) {
                return null;
              }

              return (
                <section
                  key={division.id}
                  id={`section-div-${division.slug}`}
                  className="scroll-mt-24 rounded-3xl border border-slate-200/80 bg-[#F1F5FB]/55 p-3 sm:p-7 lg:p-8 space-y-5 sm:space-y-6"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80 pb-4 sm:pb-5">
                    <div className="flex items-start gap-3.5 sm:gap-4">
                      <div
                        className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow"
                        style={{ backgroundColor: division.accentColor }}
                      >
                        <DivisionIcon iconName={division.iconName} className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div>
                        <span className="font-script-accent text-lg font-bold text-[#0B4FA3] block leading-none">
                          Divisi
                        </span>
                        <h3 className="font-heading text-xl sm:text-2xl font-bold text-[#0A1F4D]">
                          {division.name}
                        </h3>
                        <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-2xl">
                          {division.description}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 self-start md:self-center items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-[#0A1F4D] shadow-xs">
                      <Users className="h-3.5 w-3.5 text-[#0B4FA3]" />
                      {divMembers.length} Pengurus
                    </span>
                  </div>

                  {divMembers.length > 0 && (
                    <div className="grid grid-cols-4 gap-1.5 sm:gap-4 lg:gap-5">
                      {divMembers.map((member, idx) => {
                        const statusBadge: {
                          type: "active" | "continuing" | "demisioner";
                          label: string;
                        } = isArchivedPeriod
                          ? activeMemberNames.has(normalizeMemberName(member.fullName))
                            ? { type: "continuing", label: `Lanjut ${activeConfig?.period}` }
                            : { type: "demisioner", label: "Demisioner" }
                          : { type: "active", label: `Aktif ${selectedPeriod}` };

                        return (
                          <MemberCard
                            key={member.id}
                            member={member}
                            highlight={member.roleTitle.startsWith("Ketua ")}
                            index={idx}
                            statusBadge={statusBadge}
                            onOpenDetail={() => setSelectedMember({ member, statusBadge })}
                          />
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {filteredMembers.length === 0 && (
            <div className="rounded-3xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
              Belum ada data pengurus untuk filter periode/divisi ini. Pengurus dapat menambahkannya melalui Panel Admin.
            </div>
          )}
        </>
      )}

      {/* Member Detail Modal (helps read full bio/jurusan cleanly from compact 4-col mobile cards) */}
      <AnimatePresence>
        {selectedMember && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            onClick={() => setSelectedMember(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1F4D]/80 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                aria-label="Tutup profil pengurus"
                className="absolute right-3 top-3 z-20 rounded-full bg-white/90 p-2 text-[#0A1F4D] shadow hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="relative flex w-full items-center justify-center bg-gradient-to-br from-[#0A1F4D] via-[#0B4FA3] to-[#2563EB] p-3">
                {selectedMember.member.photoUrl ? (
                  <img
                    src={selectedMember.member.photoUrl}
                    alt={selectedMember.member.fullName}
                    className="max-h-[60vh] w-auto max-w-full rounded-2xl object-contain shadow-lg"
                  />
                ) : (
                  <div className="flex h-48 w-full flex-col items-center justify-center p-6 text-white">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full border border-white/25 bg-white/15 font-heading text-3xl font-extrabold">
                      {getInitials(selectedMember.member.fullName)}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-[#0B4FA3] px-3 py-0.5 text-xs font-bold text-white">
                    {selectedMember.member.roleTitle}
                  </span>
                  <span className="rounded-full bg-[#F1F5FB] border border-[#0B4FA3]/15 px-3 py-0.5 text-[11px] font-bold text-[#0A1F4D]">
                    {selectedMember.statusBadge.label}
                  </span>
                </div>
                <div>
                  <h3 className="font-heading text-xl font-extrabold text-[#0A1F4D]">
                    {selectedMember.member.fullName}
                  </h3>
                  <p className="text-xs font-semibold text-[#0B4FA3]">
                    {selectedMember.member.divisionName} • {selectedMember.member.department}
                  </p>
                </div>
                {selectedMember.member.bio && (
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {selectedMember.member.bio}
                  </p>
                )}
                {sanitizeSafeUrl(selectedMember.member.instagramUrl) && (
                  <a
                    href={sanitizeSafeUrl(selectedMember.member.instagramUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] px-4 py-2 text-xs font-bold text-[#0B4FA3] hover:bg-blue-100"
                  >
                    <InstagramIcon className="h-4 w-4" />
                    Lihat Instagram
                  </a>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function OrganizationChartDiagram({
  period,
  bphDivision,
  bphMembers,
  divisions,
  periodMembers,
  advisors = [],
  config,
  onJumpToBph,
  onJumpToDivision,
}: {
  period: string;
  bphDivision?: Division;
  bphMembers: Member[];
  divisions: Division[];
  periodMembers: Member[];
  advisors?: AdvisorItem[];
  config?: OrgChartConfig;
  onJumpToBph: () => void;
  onJumpToDivision: (div: Division) => void;
}) {
  const badge = config?.badge || "Bagan Hirarki Komisariat";
  const title = config?.title || "Garis Struktur Organisasi Keseluruhan";
  const subtitle =
    config?.subtitle ||
    "Keterhubungan pembina resmi, Badan Pengurus Harian (BPH), serta lima divisi strategis GenBI Komisariat PNL.";
  const patronTitle =
    config?.patronTitle || "KPw Bank Indonesia Lhokseumawe & Politeknik Negeri Lhokseumawe";
  const patronSub = config?.patronSub || "Pembina Resmi & Kampus Komisariat";

  const topBph = bphMembers.filter(
    (m) =>
      m.roleTitle.toLowerCase().includes("ketua umum") ||
      m.roleTitle.toLowerCase().includes("ketua komisariat")
  );
  const secondaryBph = bphMembers.filter((m) => !topBph.some((t) => t.id === m.id));
  const primaryDisplay = topBph.length > 0 ? topBph : bphMembers.slice(0, 2);
  const secondaryDisplay = topBph.length > 0 ? secondaryBph : bphMembers.slice(2);

  return (
    <section className="rounded-3xl border border-[#0B4FA3]/15 bg-gradient-to-b from-[#F1F5FB]/90 to-white p-4 sm:p-7 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#0B4FA3]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0B4FA3]">
            <Network className="h-3.5 w-3.5" />
            {badge} • {period}
          </span>
          <h2 className="mt-2 font-heading text-lg sm:text-2xl font-extrabold text-[#0A1F4D]">
            {title}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-3xl">{subtitle}</p>
        </div>
        <span className="text-[11px] font-semibold text-[#0B4FA3]">
          Klik kotak BPH / Divisi untuk langsung menuju daftar foto ↓
        </span>
      </div>

      {/* Desktop Org Chart Tree with full connector lines */}
      <div className="hidden lg:flex flex-col items-center pt-2">
        {/* Level 0: Pembina */}
        <div className="w-full max-w-3xl rounded-2xl bg-[#0A1F4D] px-6 py-4 text-center text-white shadow-md border border-[#38BDF8]/30 space-y-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#7DD3FC]">
              <Landmark className="h-3.5 w-3.5" />
              {patronSub}
            </div>
            <p className="mt-0.5 font-heading text-sm font-bold">{patronTitle}</p>
          </div>
          {advisors.length > 0 && (
            <div className="grid gap-2.5 sm:grid-cols-2 border-t border-white/15 pt-3 text-center">
              {advisors.map((adv) => (
                <div
                  key={adv.id}
                  className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-center"
                >
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7DD3FC]">
                    {adv.institution}
                  </span>
                  <span className="block font-heading text-xs font-extrabold text-white mt-0.5">
                    {adv.name}
                  </span>
                  <span className="block text-[11px] text-blue-100/85 leading-snug">
                    {adv.roleLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Connector down to BPH */}
        <div className="h-6 w-0.5 bg-[#0B4FA3]/35" />

        {/* Level 1 & 2: Badan Pengurus Harian */}
        <div className="relative w-full max-w-3xl rounded-3xl border-2 border-[#0B4FA3]/25 bg-white p-5 shadow-md">
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
            <button
              type="button"
              onClick={onJumpToBph}
              className="tap-scale inline-flex items-center gap-2.5 text-left group"
            >
              <span
                className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-xs"
                style={{ backgroundColor: bphDivision?.accentColor || "#0A1F4D" }}
              >
                <DivisionIcon
                  iconName={bphDivision?.iconName || "BphHand"}
                  className="h-4.5 w-4.5 text-[#38BDF8]"
                />
              </span>
              <div>
                <span className="block font-heading text-sm font-extrabold text-[#0A1F4D] group-hover:text-[#0B4FA3]">
                  {bphDivision?.name || "Badan Pengurus Harian"} (BPH)
                </span>
                <span className="block text-[11px] text-slate-500">
                  Garis komando koordinasi lintas divisi
                </span>
              </div>
            </button>
            <span className="rounded-full bg-[#F1F5FB] px-3 py-1 text-[11px] font-bold text-[#0B4FA3]">
              {bphMembers.length} Pengurus Inti
            </span>
          </div>

          {primaryDisplay.length > 0 && (
            <div className="flex flex-col items-center">
              <div className="flex items-center justify-center gap-3 flex-wrap">
                {primaryDisplay.map((m, i) => (
                  <div key={m.id} className="flex items-center gap-3">
                    {i > 0 && <div className="h-0.5 w-5 bg-[#0B4FA3]/35" />}
                    <div className="rounded-2xl border border-[#0B4FA3]/25 bg-[#F1F5FB] px-4 py-2 text-center min-w-[180px]">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#0B4FA3]">
                        {m.roleTitle}
                      </span>
                      <span className="block font-heading text-xs font-extrabold text-[#0A1F4D] mt-0.5">
                        {m.fullName}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {secondaryDisplay.length > 0 && (
                <>
                  <div className="h-4 w-0.5 bg-[#0B4FA3]/35" />
                  <div
                    className="grid w-full gap-0"
                    style={{
                      gridTemplateColumns: `repeat(${secondaryDisplay.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {secondaryDisplay.map((m, idx) => (
                      <div key={m.id} className="flex flex-col items-center px-1.5">
                        <div className="flex w-full items-start">
                          <div
                            className={`h-0.5 flex-1 ${
                              idx === 0 ? "bg-transparent" : "bg-[#0B4FA3]/30"
                            }`}
                          />
                          <div className="h-3.5 w-0.5 bg-[#0B4FA3]/30" />
                          <div
                            className={`h-0.5 flex-1 ${
                              idx === secondaryDisplay.length - 1
                                ? "bg-transparent"
                                : "bg-[#0B4FA3]/30"
                            }`}
                          />
                        </div>
                        <div className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-center shadow-2xs">
                          <span className="block text-[10px] font-bold text-[#0B4FA3]">
                            {m.roleTitle}
                          </span>
                          <span className="block font-heading text-xs font-bold text-[#0A1F4D] mt-0.5">
                            {m.fullName}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Main vertical stem dropping from BPH down to all Divisions */}
        {divisions.length > 0 && (
          <>
            <div className="h-7 w-0.5 bg-[#0B4FA3]/35" />
            <div
              className="grid w-full gap-0"
              style={{
                gridTemplateColumns: `repeat(${divisions.length}, minmax(0, 1fr))`,
              }}
            >
              {divisions.map((div, idx) => {
                const divList = periodMembers.filter(
                  (m) => !m.isBph && m.divisionName === div.name
                );
                const head =
                  divList.find((m) => m.roleTitle.startsWith("Ketua "))?.fullName ||
                  div.headName ||
                  "-";
                return (
                  <div key={div.id} className="flex flex-col items-center px-1.5">
                    {/* T-branch connector line */}
                    <div className="flex w-full items-start">
                      <div
                        className={`h-0.5 flex-1 ${
                          idx === 0 ? "bg-transparent" : "bg-[#0B4FA3]/35"
                        }`}
                      />
                      <div className="h-5 w-0.5 bg-[#0B4FA3]/35" />
                      <div
                        className={`h-0.5 flex-1 ${
                          idx === divisions.length - 1 ? "bg-transparent" : "bg-[#0B4FA3]/35"
                        }`}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => onJumpToDivision(div)}
                      className="tap-scale group flex w-full flex-1 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-3.5 text-left shadow-xs hover:border-[#3B82F6] hover:shadow-md transition-all"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
                            style={{ backgroundColor: div.accentColor }}
                          >
                            <DivisionIcon iconName={div.iconName} className="h-4 w-4" />
                          </span>
                          <span className="rounded-full bg-[#F1F5FB] px-2 py-0.5 text-[10px] font-bold text-[#0B4FA3]">
                            {divList.length} org
                          </span>
                        </div>
                        <p className="mt-2.5 font-heading text-xs font-extrabold text-[#0A1F4D] group-hover:text-[#0B4FA3] leading-snug">
                          {div.name}
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-slate-100">
                        <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Ketua Divisi
                        </span>
                        <span className="block text-[11px] font-semibold text-[#0B4FA3] line-clamp-1">
                          {head}
                        </span>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Mobile & Tablet Hierarchical Org Chart Tree (Compact Centered 2-Col Tree) */}
      <div className="lg:hidden flex flex-col items-center pt-1">
        {/* Level 0: Pembina */}
        <div className="w-full rounded-2xl bg-[#0A1F4D] px-3.5 py-3 text-center text-white shadow-md border border-[#38BDF8]/30 space-y-2.5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#7DD3FC]">
              <Landmark className="h-3.5 w-3.5 shrink-0" />
              <span>{patronSub}</span>
            </div>
            <p className="mt-0.5 font-heading text-xs sm:text-sm font-bold leading-snug">
              {patronTitle}
            </p>
          </div>
          {advisors.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-white/15 pt-2.5 text-center">
              {advisors.map((adv) => (
                <div
                  key={adv.id}
                  className="rounded-xl bg-white/10 border border-white/15 px-3 py-2 text-center"
                >
                  <span className="block text-[9px] font-bold uppercase tracking-wider text-[#7DD3FC] truncate">
                    {adv.institution}
                  </span>
                  <span className="block font-heading text-[11px] sm:text-xs font-extrabold text-white mt-0.5">
                    {adv.name}
                  </span>
                  <span className="block text-[10px] text-blue-100/85 leading-snug">
                    {adv.roleLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Center vertical stem to BPH */}
        <div className="h-4 w-0.5 bg-[#0B4FA3]/40" />

        {/* Level 1 & 2: Badan Pengurus Harian */}
        <div className="w-full rounded-2xl border-2 border-[#0B4FA3]/25 bg-white p-3 sm:p-4 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <button
              type="button"
              onClick={onJumpToBph}
              className="tap-scale inline-flex items-center gap-2 text-left min-w-0"
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: bphDivision?.accentColor || "#0A1F4D" }}
              >
                <DivisionIcon
                  iconName={bphDivision?.iconName || "BphHand"}
                  className="h-4 w-4 text-[#38BDF8]"
                />
              </span>
              <div className="min-w-0">
                <span className="block font-heading text-xs sm:text-sm font-extrabold text-[#0A1F4D] truncate">
                  {bphDivision?.name || "Badan Pengurus Harian"} (BPH)
                </span>
                <span className="block text-[10px] text-slate-500 truncate">
                  Pimpinan &amp; Pengurus Inti
                </span>
              </div>
            </button>
            <span className="rounded-full bg-[#F1F5FB] px-2.5 py-0.5 text-[10px] font-bold text-[#0B4FA3] shrink-0">
              {bphMembers.length} org
            </span>
          </div>

          {primaryDisplay.length > 0 && (
            <div className="flex flex-col items-center">
              <div className="grid w-full grid-cols-2 gap-1.5 sm:gap-2">
                {primaryDisplay.slice(0, 2).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={onJumpToBph}
                    className="rounded-xl border border-[#0B4FA3]/25 bg-[#F1F5FB] px-2 py-1.5 text-center min-w-0"
                  >
                    <span className="block text-[9px] font-bold uppercase tracking-wide text-[#0B4FA3] truncate">
                      {m.roleTitle.replace(" GenBI PNL", "")}
                    </span>
                    <span className="block font-heading text-[11px] font-extrabold text-[#0A1F4D] truncate mt-0.5">
                      {m.fullName}
                    </span>
                  </button>
                ))}
              </div>

              {secondaryDisplay.length > 0 && (
                <>
                  <div className="h-2.5 w-0.5 bg-[#0B4FA3]/30" />
                  <div className="h-0.5 w-1/2 bg-[#0B4FA3]/30" />
                  <div className="grid w-full grid-cols-2 gap-1.5 sm:gap-2">
                    {secondaryDisplay.map((m) => (
                      <div key={m.id} className="flex flex-col items-center">
                        <div className="h-2 w-0.5 bg-[#0B4FA3]/30" />
                        <button
                          type="button"
                          onClick={onJumpToBph}
                          className="w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-center shadow-2xs min-w-0"
                        >
                          <span className="block text-[9px] font-bold text-[#0B4FA3] truncate">
                            {m.roleTitle.replace(" GenBI PNL", "")}
                          </span>
                          <span className="block font-heading text-[11px] font-bold text-[#0A1F4D] truncate mt-0.5">
                            {m.fullName}
                          </span>
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Trunk drop + Symmetric 2-Column Tree Branches for Divisions */}
        {divisions.length > 0 && (
          <div className="w-full flex flex-col items-center">
            <div className="h-4 w-0.5 bg-[#0B4FA3]/40" />
            <div className="h-0.5 w-1/2 bg-[#0B4FA3]/35" />
            <div className="grid w-full grid-cols-2 gap-x-2 gap-y-0">
              {divisions.map((div, idx) => {
                const divList = periodMembers.filter(
                  (m) => !m.isBph && m.divisionName === div.name
                );
                const head =
                  divList.find((m) => m.roleTitle.startsWith("Ketua "))?.fullName ||
                  div.headName ||
                  "-";
                const isLastOdd =
                  idx === divisions.length - 1 && divisions.length % 2 === 1;
                return (
                  <div
                    key={div.id}
                    className={`flex flex-col items-center ${
                      isLastOdd ? "col-span-2" : ""
                    }`}
                  >
                    <div className={`${isLastOdd ? "h-3" : "h-3.5"} w-0.5 bg-[#0B4FA3]/35`} />
                    <button
                      type="button"
                      onClick={() => onJumpToDivision(div)}
                      className={`tap-scale group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-2.5 sm:p-3 text-left shadow-xs hover:border-[#3B82F6] transition-colors ${
                        isLastOdd ? "w-[calc(50%-0.25rem)] min-w-[155px]" : "w-full flex-1"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                            style={{ backgroundColor: div.accentColor }}
                          >
                            <DivisionIcon iconName={div.iconName} className="h-3.5 w-3.5" />
                          </span>
                          <span className="rounded-full bg-[#F1F5FB] px-2 py-0.5 text-[10px] font-bold text-[#0B4FA3] shrink-0">
                            {divList.length} org
                          </span>
                        </div>
                        <p className="mt-2 font-heading text-[11px] sm:text-xs font-extrabold text-[#0A1F4D] leading-snug line-clamp-2">
                          {div.name}
                        </p>
                      </div>
                      <div className="mt-2 pt-1.5 border-t border-slate-100">
                        <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Ketua Divisi
                        </span>
                        <span className="block text-[10px] sm:text-[11px] font-semibold text-[#0B4FA3] truncate">
                          {head}
                        </span>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function MemberCard({
  member,
  highlight = false,
  statusBadge,
  onOpenDetail,
}: {
  member: Member;
  highlight?: boolean;
  index?: number;
  statusBadge: { type: "active" | "continuing" | "demisioner"; label: string };
  onOpenDetail?: () => void;
}) {
  const pillStyle =
    statusBadge.type === "demisioner"
      ? "bg-amber-100 text-amber-800 border border-amber-200"
      : statusBadge.type === "continuing"
        ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
        : "bg-[#0A1F4D] text-[#BAE6FD]";

  return (
    <motion.div
      initial={false}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      onClick={onOpenDetail}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpenDetail?.();
        }
      }}
      className={`group cursor-pointer overflow-hidden rounded-xl sm:rounded-3xl flex flex-col transition-shadow ${
        highlight
          ? "bg-gradient-to-b from-white to-[#F1F5FB] border border-[#0B4FA3]/20 shadow-sm sm:shadow-md hover:shadow-xl"
          : "bg-white border border-slate-200/80 shadow-xs sm:shadow-sm hover:shadow-md hover:border-[#3B82F6]/40"
      }`}
    >
      {/* Prominent 4:5 Portrait Photo Frame — cleanly scales across 4 columns */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-gradient-to-br from-[#0A1F4D] via-[#0B4FA3] to-[#2563EB]">
        {member.photoUrl ? (
          <Image
            src={member.photoUrl}
            alt={member.fullName}
            fill
            unoptimized
            className="object-cover object-top group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="relative flex h-full w-full flex-col items-center justify-center p-1.5 sm:p-4 text-center">
            <div className="pointer-events-none absolute -right-10 -top-10 h-24 w-24 sm:h-32 sm:w-32 rounded-full bg-[#38BDF8]/20 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-10 -left-10 h-24 w-24 sm:h-32 sm:w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex h-10 w-10 sm:h-20 sm:w-20 lg:h-24 lg:w-24 items-center justify-center rounded-full border border-white/25 bg-white/12 shadow-lg backdrop-blur-sm font-heading text-xs sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-white">
              {getInitials(member.fullName)}
            </div>
            <span className="hidden sm:inline-block mt-3 rounded-full bg-white/10 border border-white/15 px-3 py-0.5 text-[10px] font-semibold tracking-wider text-blue-100/85 uppercase">
              Foto Segera Hadir
            </span>
          </div>
        )}
      </div>

      {/* Member Info */}
      <div className="flex flex-1 flex-col p-1.5 sm:p-4 lg:p-5">
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 mb-1 sm:mb-2.5">
          <span
            className={`max-w-full truncate rounded-full px-1.5 sm:px-2.5 py-0.5 text-[8px] sm:text-[11px] font-bold leading-tight ${
              member.roleTitle.startsWith("Ketua ") ||
              member.roleTitle.startsWith("Wakil ") ||
              member.roleTitle.startsWith("Sekretaris ") ||
              member.roleTitle.startsWith("Bendahara ")
                ? "bg-[#0B4FA3] text-white"
                : "bg-[#F1F5FB] border border-[#0B4FA3]/15 text-[#0B4FA3]"
            }`}
          >
            {member.roleTitle}
          </span>
          <span
            className={`hidden sm:inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${pillStyle}`}
          >
            {statusBadge.label}
          </span>
        </div>

        <h4 className="font-heading text-[10px] sm:text-sm lg:text-lg font-bold leading-snug text-[#0A1F4D] line-clamp-2">
          {member.fullName}
        </h4>
        <p className="hidden sm:block text-xs font-medium text-slate-500 mt-0.5 truncate">
          {member.department}
        </p>

        {member.bio && (
          <p className="hidden lg:block mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3 flex-1">
            {member.bio}
          </p>
        )}

        {sanitizeSafeUrl(member.instagramUrl) && (
          <a
            href={sanitizeSafeUrl(member.instagramUrl)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="tap-scale mt-1.5 sm:mt-3 inline-flex items-center gap-1 sm:gap-1.5 text-[9px] sm:text-xs font-semibold text-[#0B4FA3] hover:underline"
          >
            <InstagramIcon className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 shrink-0" />
            <span className="truncate">Instagram</span>
          </a>
        )}
      </div>
    </motion.div>
  );
}
