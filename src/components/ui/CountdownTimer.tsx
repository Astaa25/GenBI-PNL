"use client";

import { useEffect, useState } from "react";
import { CalendarClock, MapPin, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import type { EventItem } from "@/lib/types";
import { formatDateId, sanitizeSafeUrl } from "@/lib/utils";
import { SlideLink } from "@/components/ui/PageTransition";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function calcTimeLeft(targetIso: string): TimeLeft {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    expired: false,
  };
}

export function CountdownTimer({
  event,
  badgeLabel = "Agenda Terdekat",
  buttonLabel = "Detail Agenda",
}: {
  event: EventItem;
  badgeLabel?: string;
  buttonLabel?: string;
}) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      setTimeLeft(calcTimeLeft(event.eventDate));
    });
    const timer = setInterval(() => {
      setTimeLeft(calcTimeLeft(event.eventDate));
    }, 1000);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(timer);
    };
  }, [event.eventDate]);

  const boxes = [
    { label: "Hari", value: timeLeft?.days },
    { label: "Jam", value: timeLeft?.hours },
    { label: "Menit", value: timeLeft?.minutes },
    { label: "Detik", value: timeLeft?.seconds },
  ];

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.25 }}
      className="relative overflow-hidden rounded-3xl border border-[#38BDF8]/30 bg-night-gradient p-4 sm:p-8 text-white shadow-2xl"
    >
      <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#38BDF8]/20 blur-3xl" />
      <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-6">
        <div className="space-y-1.5 sm:space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-[#7DD3FC]">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" />
            {badgeLabel}
          </div>
          <h3 className="text-base sm:text-2xl font-bold leading-snug text-white">
            {event.title}
          </h3>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs sm:text-sm text-blue-100/90">
            <span>{formatDateId(event.eventDate)}</span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
              <span>{event.location}</span>
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 w-full lg:w-auto">
          <div className="grid grid-cols-4 gap-1.5 sm:gap-3 w-full sm:w-auto">
            {boxes.map((b) => (
              <div
                key={b.label}
                className="flex flex-col items-center justify-center rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 px-1.5 sm:px-3 py-2 sm:py-2.5 min-w-0 sm:min-w-[66px]"
              >
                <span className="font-heading text-xl sm:text-3xl font-bold tabular-nums text-white">
                  {b.value !== undefined ? String(b.value).padStart(2, "0") : "--"}
                </span>
                <span className="text-[10px] sm:text-[11px] uppercase tracking-wider text-blue-200">
                  {b.label}
                </span>
              </div>
            ))}
          </div>

          <SlideLink
            href={sanitizeSafeUrl(event.registrationUrl) || "/agenda"}
            className="tap-scale inline-flex items-center justify-center gap-2 rounded-2xl bg-white text-[#0A1F4D] font-semibold px-4 sm:px-5 py-2.5 sm:py-3.5 text-xs sm:text-sm hover:bg-[#BAE6FD] transition-colors shrink-0"
          >
            {buttonLabel}
            <ArrowRight className="h-4 w-4" />
          </SlideLink>
        </div>
      </div>
    </motion.div>
  );
}
