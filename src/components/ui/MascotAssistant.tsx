"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { X, Sparkles, EyeOff, Eye } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { MascotSettings } from "@/lib/types";
import { SlideLink } from "@/components/ui/PageTransition";

const DEFAULT_TIPS = [
  { text: "Halo, Sobat GenBI! Yuk jelajahi informasi resmi GenBI PNL!", href: "/tentang" },
  { text: "Tertarik Beasiswa Bank Indonesia? Cek syarat & jadwalnya!", href: "/rekrutmen" },
  { text: "Sudah paham QRIS & Cinta Bangga Paham Rupiah? Cek Pojok Literasi!", href: "/literasi" },
  { text: "Kenalan lebih dekat dengan aku di halaman Maskot GenBI PNL!", href: "/maskot" },
];

const MASCOT_STORAGE_KEY = "genbi_mascot_muted";
const MASCOT_EVENT = "genbi-mascot-toggle";

function subscribeMascotPref(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(MASCOT_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(MASCOT_EVENT, callback);
  };
}

function getMascotMutedSnapshot() {
  return window.localStorage.getItem(MASCOT_STORAGE_KEY) === "1";
}

function getMascotMutedServer() {
  return false;
}

export function MascotAssistant({
  customGreeting,
  mascot,
}: {
  customGreeting?: string;
  mascot?: MascotSettings;
}) {
  const disabled = useSyncExternalStore(
    subscribeMascotPref,
    getMascotMutedSnapshot,
    getMascotMutedServer
  );
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    if (disabled) return;

    const timer = setTimeout(() => setBubbleOpen(true), 1800);
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 450) setTipIndex(0);
      else if (y < 1200) setTipIndex(1);
      else if (y < 2000) setTipIndex(2);
      else setTipIndex(3);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [disabled]);

  const toggleMute = () => {
    const next = !disabled;
    window.localStorage.setItem(MASCOT_STORAGE_KEY, next ? "1" : "0");
    window.dispatchEvent(new Event(MASCOT_EVENT));
    if (next) setBubbleOpen(false);
  };

  if (disabled) {
    return (
      <button
        type="button"
        style={{ viewTransitionName: "mascot-assistant" }}
        onClick={toggleMute}
        aria-label="Aktifkan pemandu maskot GenBI"
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-1.5 rounded-full bg-[#0A1F4D]/90 px-3 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md border border-white/15 hover:bg-[#0B4FA3] transition-colors"
      >
        <Eye className="h-3.5 w-3.5 text-[#38BDF8]" />
        <span className="hidden sm:inline">Maskot</span>
      </button>
    );
  }

  const tips = mascot?.assistantTips && mascot.assistantTips.length > 0 ? mascot.assistantTips : DEFAULT_TIPS;
  const activeIdx = tipIndex % tips.length;
  const currentTip =
    activeIdx === 0 && customGreeting
      ? { text: customGreeting, href: tips[0]?.href || "/tentang" }
      : tips[activeIdx];
  const assistantName = mascot?.assistantName || "Sobat GenBI";
  const avatarUrl = mascot?.assistantAvatarUrl || "/images/mascot-front.png";

  return (
    <div
      style={{ viewTransitionName: "mascot-assistant" }}
      className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2"
    >
      <AnimatePresence>
        {bubbleOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="max-w-[260px] rounded-2xl bg-white p-3.5 shadow-xl border border-[#0B4FA3]/15 text-[#0A1F4D]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B4FA3]">
                <Sparkles className="h-3.5 w-3.5 text-[#38BDF8]" />
                {assistantName}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleMute}
                  title="Matikan pemandu maskot"
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <EyeOff className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setBubbleOpen(false)}
                  aria-label="Tutup gelembung ucapan"
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              {currentTip.text}
            </p>
            <SlideLink
              href={currentTip.href}
              className="mt-2 inline-block text-xs font-semibold text-[#0B4FA3] hover:text-[#3B82F6]"
            >
              Lihat selengkapnya →
            </SlideLink>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setBubbleOpen((prev) => !prev)}
        aria-label="Pemandu interaktif maskot GenBI PNL"
        className="group relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#0A1F4D] to-[#0B4FA3] p-1.5 shadow-xl ring-2 ring-[#38BDF8]/60"
      >
        <Image
          src={avatarUrl}
          alt={assistantName}
          width={56}
          height={56}
          unoptimized
          className="h-12 w-12 sm:h-14 sm:w-14 object-contain drop-shadow"
        />
      </motion.button>
    </div>
  );
}
