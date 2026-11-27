"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  GraduationCap,
  HeartHandshake,
  History,
  Leaf,
  Megaphone,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { InstagramIcon } from "@/components/ui/BrandIcons";
import { SlideLink } from "@/components/ui/PageTransition";
import type { Division, Member, MemberPeriodConfig } from "@/lib/types";
import { getInitials } from "@/lib/utils";

const ICON_MAP = {
  ShieldCheck,
  GraduationCap,
  HeartHandshake,
  Leaf,
  Rocket,
  Megaphone,
  Users,
};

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
}: {
  divisions: Division[];
  members: Member[];
  periodConfigs: MemberPeriodConfig[];
  mascotImageUrl?: string;
}) {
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

  const periodMembers = useMemo(
    () => members.filter((m) => m.cohortPeriod === selectedPeriod),
    [members, selectedPeriod]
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

  const bphMembers = filteredMembers.filter((m) => m.isBph);
  const divisionGroups = divisions
    .filter((d) => d.slug !== "bph")
    .filter((d) => selectedDivision === "all" || d.name === selectedDivision);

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
                className={`relative inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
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
                  className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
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

          {/* BPH Section */}
          {bphMembers.length > 0 && (
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0A1F4D] text-white shadow">
                    <ShieldCheck className="h-5 w-5 text-[#38BDF8]" />
                  </div>
                  <div>
                    <span className="font-script-accent text-lg font-bold text-[#0B4FA3]">
                      Pimpinan Komisariat
                    </span>
                    <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0A1F4D]">
                      Badan Pengurus Harian (BPH)
                    </h2>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] border border-[#0B4FA3]/15 px-3.5 py-1 text-xs font-bold text-[#0B4FA3]">
                  <Users className="h-3.5 w-3.5" />
                  {bphMembers.length} Pengurus Inti
                </span>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {bphMembers.map((member, idx) => (
                  <MemberCard
                    key={member.id}
                    member={member}
                    highlight
                    index={idx}
                    statusBadge={
                      isArchivedPeriod
                        ? activeMemberNames.has(normalizeMemberName(member.fullName))
                          ? { type: "continuing", label: `Lanjut ${activeConfig?.period}` }
                          : { type: "demisioner", label: "Demisioner" }
                        : { type: "active", label: `Aktif ${selectedPeriod}` }
                    }
                  />
                ))}
              </div>
            </section>
          )}

          {/* 5 Divisions */}
          <div className="space-y-8 sm:space-y-12">
            {divisionGroups.map((division) => {
              const IconComponent =
                ICON_MAP[division.iconName as keyof typeof ICON_MAP] ?? Users;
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
                  className="rounded-3xl border border-slate-200/80 bg-[#F1F5FB]/55 p-5 sm:p-8 space-y-6"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
                    <div className="flex items-start gap-4">
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow"
                        style={{ backgroundColor: division.accentColor }}
                      >
                        <IconComponent className="h-6 w-6" />
                      </div>
                      <div>
                        <span className="font-script-accent text-lg font-bold text-[#0B4FA3] block leading-none">
                          Divisi
                        </span>
                        <h3 className="font-heading text-xl sm:text-2xl font-bold text-[#0A1F4D]">
                          {division.name}
                        </h3>
                        <p className="mt-1 text-sm text-slate-600 max-w-2xl">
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
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                      {divMembers.map((member, idx) => (
                        <MemberCard
                          key={member.id}
                          member={member}
                          highlight={member.roleTitle.startsWith("Ketua ")}
                          index={idx}
                          statusBadge={
                            isArchivedPeriod
                              ? activeMemberNames.has(normalizeMemberName(member.fullName))
                                ? { type: "continuing", label: `Lanjut ${activeConfig?.period}` }
                                : { type: "demisioner", label: "Demisioner" }
                              : { type: "active", label: `Aktif ${selectedPeriod}` }
                          }
                        />
                      ))}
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
    </div>
  );
}

function MemberCard({
  member,
  highlight = false,
  statusBadge,
}: {
  member: Member;
  highlight?: boolean;
  index?: number;
  statusBadge: { type: "active" | "continuing" | "demisioner"; label: string };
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
      className={`group overflow-hidden rounded-3xl flex flex-col transition-shadow ${
        highlight
          ? "bg-gradient-to-b from-white to-[#F1F5FB] border border-[#0B4FA3]/20 shadow-md hover:shadow-xl"
          : "bg-white border border-slate-200/80 shadow-sm hover:shadow-md hover:border-[#3B82F6]/40"
      }`}
    >
      {/* Prominent 4:5 Portrait Photo Frame — unobstructed cleanly */}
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
          <div className="relative flex h-full w-full flex-col items-center justify-center p-4 text-center">
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#38BDF8]/20 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-white/25 bg-white/12 shadow-lg backdrop-blur-sm font-heading text-3xl font-extrabold tracking-tight text-white">
              {getInitials(member.fullName)}
            </div>
            <span className="mt-3 rounded-full bg-white/10 border border-white/15 px-3 py-0.5 text-[10px] font-semibold tracking-wider text-blue-100/85 uppercase">
              Foto Segera Hadir
            </span>
          </div>
        )}
      </div>

      {/* Member Info */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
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
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${pillStyle}`}
          >
            {statusBadge.label}
          </span>
        </div>

        <h4 className="font-heading text-base sm:text-lg font-bold text-[#0A1F4D]">
          {member.fullName}
        </h4>
        <p className="text-xs font-medium text-slate-500 mt-0.5">{member.department}</p>

        {member.bio && (
          <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3 flex-1">
            {member.bio}
          </p>
        )}

        {member.instagramUrl && (
          <a
            href={member.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tap-scale mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4FA3] hover:underline"
          >
            <InstagramIcon className="h-3.5 w-3.5" />
            Instagram
          </a>
        )}
      </div>
    </motion.div>
  );
}
