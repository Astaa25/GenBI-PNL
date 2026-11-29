"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRight, Calendar, MapPin, Users } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { Program } from "@/lib/types";
import { getProgramCoverImage } from "@/lib/time";
import { formatDateId } from "@/lib/utils";
import { TiltCard } from "@/components/ui/MotionPrimitives";
import { SlideLink } from "@/components/ui/PageTransition";

export function ProgramsBrowser({
  programs,
  initialCategory = "Semua",
  nowIso,
}: {
  programs: Program[];
  initialCategory?: string;
  nowIso?: string;
}) {
  const referenceNow = useMemo(() => (nowIso ? new Date(nowIso) : new Date()), [nowIso]);
  const categories = useMemo(
    () => ["Semua", ...Array.from(new Set(programs.map((p) => p.category)))],
    [programs]
  );

  const [activeCategory, setActiveCategory] = useState(
    categories.includes(initialCategory) ? initialCategory : "Semua"
  );

  const filtered = useMemo(
    () =>
      activeCategory === "Semua"
        ? programs
        : programs.filter((p) => p.category === activeCategory),
    [programs, activeCategory]
  );

  return (
    <div className="space-y-8 sm:space-y-10">
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => {
          const active = activeCategory === cat;
          return (
            <motion.button
              key={cat}
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => setActiveCategory(cat)}
              className={`relative rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                active ? "text-white" : "bg-[#F1F5FB] text-slate-700 hover:bg-blue-100"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="program-category-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  className="absolute inset-0 rounded-full bg-[#0B4FA3] shadow"
                />
              )}
              <span className="relative z-10">{cat}</span>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence mode="popLayout" initial={false}>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-6">
          {filtered.map((program) => (
            <motion.div
              key={program.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.24 }}
            >
              <TiltCard className="h-full">
                <SlideLink
                  href={`/program/${program.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white shadow-sm hover:shadow-xl hover:border-[#3B82F6]/40 transition-all"
                >
                  <div className="relative aspect-[16/10] bg-[#0A1F4D] overflow-hidden">
                    <Image
                      src={getProgramCoverImage(program, referenceNow)}
                      alt={program.title}
                      fill
                      unoptimized
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-2 left-2 sm:top-3 sm:left-3 max-w-[calc(100%-1rem)] truncate rounded-full bg-white/95 px-2 sm:px-3 py-0.5 sm:py-1 text-[9px] sm:text-xs font-bold text-[#0B4FA3]">
                      {program.category}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-2.5 sm:p-6">
                    <span className="text-[10px] sm:text-xs font-semibold text-[#3B82F6] truncate">
                      {program.divisionName}
                    </span>
                    <h2 className="mt-1 sm:mt-1.5 font-heading text-xs sm:text-lg lg:text-xl font-bold leading-snug text-[#0A1F4D] group-hover:text-[#0B4FA3] line-clamp-2">
                      {program.title}
                    </h2>
                    <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-slate-600 line-clamp-2 sm:line-clamp-3 flex-1">
                      {program.summary}
                    </p>
                    <div className="hidden sm:block mt-4 space-y-1.5 text-xs text-slate-500">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0B4FA3]" />
                        <span className="truncate">{program.location}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-[#0B4FA3]" />
                        {formatDateId(program.eventDate)}
                      </div>
                    </div>
                    <div className="mt-2.5 sm:mt-5 pt-2 sm:pt-4 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] sm:text-xs font-bold text-[#0B4FA3]">
                      <span className="inline-flex items-center gap-1 sm:gap-1.5 min-w-0">
                        <Users className="h-3 w-3 sm:h-4 sm:w-4 shrink-0" />
                        <span className="truncate">{program.impactMetric}</span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </SlideLink>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </AnimatePresence>
    </div>
  );
}

