"use client";

import { useState } from "react";
import Image from "next/image";
import { Download, RotateCw } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { MascotSettings } from "@/lib/types";
import { TiltCard } from "@/components/ui/MotionPrimitives";

export function MascotShowcase({ mascot }: { mascot: MascotSettings }) {
  const poses = mascot.poses;
  const [activeId, setActiveId] = useState(poses[0]?.id || "front");
  const current = poses.find((p) => p.id === activeId) ?? poses[0];

  if (!current) return null;

  return (
    <div className="grid gap-8 sm:gap-10 lg:grid-cols-12 items-center">
      <div className="lg:col-span-6">
        <TiltCard>
          <div className="relative overflow-hidden rounded-3xl bg-hero-gradient p-6 sm:p-10 shadow-2xl border border-[#38BDF8]/30">
            <div className="pointer-events-none absolute inset-0 bg-tech-grid opacity-35" />
            <div className="relative mx-auto flex h-[270px] sm:h-[360px] lg:h-[400px] items-center justify-center">
              <div className="absolute h-52 w-52 sm:h-64 sm:w-64 rounded-full bg-[#38BDF8]/25 blur-2xl" />
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0, scale: 0.88, rotate: -4 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.9, rotate: 4 }}
                  transition={{ type: "spring", stiffness: 260, damping: 22 }}
                  className="relative z-10 flex items-center justify-center h-full"
                >
                  <Image
                    src={current.imageUrl}
                    alt={`Maskot GenBI PNL - ${current.label}`}
                    width={520}
                    height={520}
                    unoptimized
                    className="max-h-[240px] sm:max-h-[340px] w-auto object-contain drop-shadow-[0_22px_32px_rgba(10,31,77,0.55)]"
                  />
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-100">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <RotateCw className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span className="hidden sm:inline">Arahkan kursor untuk efek 3D tilt</span>
                <span className="sm:hidden">Pilih pose di bawah</span>
              </span>
              <a
                href={current.imageUrl}
                download={`maskot-genbi-pnl-${current.id}.png`}
                className="tap-scale inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 font-bold text-white hover:bg-white/25 transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                Unduh
              </a>
            </div>
          </div>
        </TiltCard>
      </div>

      <div className="lg:col-span-6 space-y-6">
        <div className="space-y-1.5">
          <span className="text-xs font-bold uppercase tracking-widest text-[#0B4FA3]">
            {mascot.exploreBadge}
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-[#0A1F4D]">
            {mascot.name}
          </h2>
          {mascot.subtitle && (
            <p className="text-sm font-semibold text-[#0B4FA3]">{mascot.subtitle}</p>
          )}
          {mascot.heroIntroText && (
            <p className="text-xs sm:text-sm text-slate-600">{mascot.heroIntroText}</p>
          )}
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 pt-1">
            {mascot.exploreTitle}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {poses.map((pose) => {
            const active = activeId === pose.id;
            return (
              <motion.button
                key={pose.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setActiveId(pose.id)}
                className={`relative rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                  active ? "text-white" : "bg-[#F1F5FB] text-slate-700 hover:bg-blue-100"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mascot-pose-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-[#0B4FA3] shadow"
                  />
                )}
                <span className="relative z-10">{pose.label}</span>
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="rounded-3xl bg-[#F1F5FB] p-6 border border-[#0B4FA3]/10 space-y-3"
          >
            <h3 className="font-heading text-xl font-bold text-[#0A1F4D]">
              {current.label}
            </h3>
            <p className="text-slate-700 leading-relaxed text-sm sm:text-base text-left sm:text-justify">
              {current.detail}
            </p>
          </motion.div>
        </AnimatePresence>

        <div className="grid gap-4 sm:grid-cols-2">
          <motion.div
            whileHover={{ y: -3 }}
            className="rounded-2xl border border-slate-200 p-4"
          >
            <span className="text-xs font-bold text-[#0B4FA3]">{mascot.philosophyTitle}</span>
            <p className="mt-1 text-sm text-slate-600 text-left sm:text-justify">{mascot.philosophyText}</p>
          </motion.div>
          <motion.div
            whileHover={{ y: -3 }}
            className="rounded-2xl border border-slate-200 p-4"
          >
            <span className="text-xs font-bold text-[#0B4FA3]">{mascot.uniformTitle}</span>
            <p className="mt-1 text-sm text-slate-600 text-left sm:text-justify">{mascot.uniformText}</p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
