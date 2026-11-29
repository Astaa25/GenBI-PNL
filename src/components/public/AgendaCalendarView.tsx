"use client";

import { useMemo, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import type { EventItem } from "@/lib/types";
import { extractWibDateAndTime } from "@/lib/time";
import { formatEventDateTimeId, getStatusLabel, sortEventsByProximity } from "@/lib/utils";

const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function getWibYearMonthDay(iso: string): { year: number; month: number; day: number } | null {
  const { date } = extractWibDateAndTime(iso);
  if (!date) return null;
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return null;
  return { year: y, month: m - 1, day: d };
}

export function AgendaCalendarView({ events }: { events: EventItem[] }) {
  const orderedEvents = useMemo(() => sortEventsByProximity(events), [events]);

  const initialDate = useMemo(() => {
    const upcoming = orderedEvents.find((e) => e.status === "upcoming") ?? orderedEvents[0];
    const parts = upcoming ? getWibYearMonthDay(upcoming.eventDate) : null;
    return parts ? new Date(parts.year, parts.month, 1) : new Date(2026, 11, 1);
  }, [orderedEvents]);

  const [cursor, setCursor] = useState(
    () => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
  );
  const [filter, setFilter] = useState<"all" | "upcoming" | "completed">("all");
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const eventsInMonth = useMemo(() => {
    const targetYear = cursor.getFullYear();
    const targetMonth = cursor.getMonth();
    const byDay = new Map<number, EventItem[]>();
    for (const ev of orderedEvents) {
      const parts = getWibYearMonthDay(ev.eventDate);
      if (parts && parts.year === targetYear && parts.month === targetMonth) {
        byDay.set(parts.day, [...(byDay.get(parts.day) ?? []), ev]);
      }
    }
    return byDay;
  }, [orderedEvents, cursor]);

  const filteredList = orderedEvents.filter((e) => {
    if (filter !== "all" && e.status !== filter) return false;
    if (selectedDay !== null) {
      const parts = getWibYearMonthDay(e.eventDate);
      return parts !== null && parts.year === year && parts.month === month && parts.day === selectedDay;
    }
    return true;
  });

  const changeMonth = (delta: number) => {
    setSelectedDay(null);
    setCursor(new Date(year, month + delta, 1));
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12 items-start">
      {/* Monthly Calendar */}
      <div className="lg:col-span-5 rounded-3xl border border-[#0B4FA3]/15 bg-[#F1F5FB] p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-heading text-base sm:text-lg font-bold text-[#0A1F4D]">
            {MONTH_NAMES[month]} {year}
          </h2>
          <div className="flex items-center gap-1.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => changeMonth(-1)}
              aria-label="Bulan sebelumnya"
              className="rounded-xl bg-white p-2 text-[#0A1F4D] hover:bg-[#0B4FA3] hover:text-white transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => changeMonth(1)}
              aria-label="Bulan berikutnya"
              className="rounded-xl bg-white p-2 text-[#0A1F4D] hover:bg-[#0B4FA3] hover:text-white transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </motion.button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center text-[11px] sm:text-xs font-bold text-slate-500 mb-2">
          {["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map((d) => (
            <div key={d} className="py-1">{d}</div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${year}-${month}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center text-xs sm:text-sm"
          >
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="h-9 sm:h-10" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const dayEvents = eventsInMonth.get(day) ?? [];
              const hasEvent = dayEvents.length > 0;
              const isSelected = selectedDay === day;
              return (
                <motion.button
                  key={day}
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={() => setSelectedDay(isSelected ? null : day)}
                  title={dayEvents.map((e) => e.title).join(", ")}
                  className={`relative flex h-9 sm:h-10 flex-col items-center justify-center rounded-xl font-medium transition-all ${
                    isSelected
                      ? "bg-[#38BDF8] text-[#0A1F4D] font-extrabold ring-2 ring-[#0A1F4D]"
                      : hasEvent
                        ? "bg-[#0B4FA3] text-white font-bold shadow-sm hover:bg-[#1E3A78]"
                        : "bg-white text-slate-700 hover:bg-blue-50"
                  }`}
                >
                  <span>{day}</span>
                  {hasEvent && (
                    <span
                      className={`h-1 w-1 rounded-full mt-0.5 ${
                        isSelected ? "bg-[#0A1F4D]" : "bg-[#38BDF8]"
                      }`}
                    />
                  )}
                </motion.button>
              );
            })}
          </motion.div>
        </AnimatePresence>

        <div className="mt-4 flex items-center justify-between gap-2 text-xs text-slate-600">
          <span>Ketuk tanggal biru untuk menyaring agenda hari tersebut.</span>
          {selectedDay !== null && (
            <button
              type="button"
              onClick={() => setSelectedDay(null)}
              className="font-bold text-[#0B4FA3] hover:underline shrink-0"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Event List */}
      <div className="lg:col-span-7 space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "all", label: "Semua Agenda" },
            { id: "upcoming", label: "Akan Datang" },
            { id: "completed", label: "Telah Selesai" },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <motion.button
                key={tab.id}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setFilter(tab.id as "all" | "upcoming" | "completed")}
                className={`relative rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                  active ? "text-white" : "bg-[#F1F5FB] text-slate-700 hover:bg-blue-100"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="agenda-filter-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-[#0B4FA3] shadow"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </motion.button>
            );
          })}
        </div>

        {filteredList.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            Tidak ada agenda pada tanggal atau filter yang dipilih.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            {filteredList.map((ev) => (
              <motion.div
                key={ev.id}
                initial={false}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.985 }}
                className="flex flex-col justify-between rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white p-3.5 sm:p-5 shadow-sm hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="max-w-full truncate rounded-full bg-[#F1F5FB] px-2 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-bold text-[#0B4FA3]">
                      {ev.category}
                    </span>
                    <span
                      className={`rounded-full px-2 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-bold ${
                        ev.status === "upcoming"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {getStatusLabel(ev.status)}
                    </span>
                  </div>
                  <h3 className="mt-2 sm:mt-3 font-heading text-xs sm:text-lg font-bold text-[#0A1F4D] line-clamp-2">
                    {ev.title}
                  </h3>
                  <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm leading-relaxed text-slate-600 line-clamp-3">
                    {ev.description}
                  </p>
                </div>
                <div className="mt-3 sm:mt-4 flex flex-col gap-2 pt-3 border-t border-slate-100 text-[10px] sm:text-xs text-slate-600">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 font-medium text-[#0A1F4D]">
                      <Calendar className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-[#0B4FA3]" />
                      <span className="truncate">{formatEventDateTimeId(ev.eventDate)}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-[#0B4FA3]" />
                      <span className="truncate">{ev.location}</span>
                    </div>
                  </div>
                  {ev.registrationUrl && ev.status === "upcoming" && (
                    <Link
                      href={ev.registrationUrl}
                      className="tap-scale inline-flex w-fit rounded-full btn-genbi-glow px-3 sm:px-4 py-1.5 sm:py-2 text-[10px] sm:text-xs font-semibold text-white"
                    >
                      Info Pendaftaran
                    </Link>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
