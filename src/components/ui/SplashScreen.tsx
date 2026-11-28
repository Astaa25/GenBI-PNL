"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { INITIAL_CMS_DATA } from "@/lib/seed-data";

const SPLASH_DURATION_MS = 2500;

interface SplashBranding {
  badgeText: string;
  title: string;
  highlight: string;
  subtitle: string;
  loadingText: string;
  skipText: string;
  emblemUrl: string;
}

const DEFAULT_BRANDING: SplashBranding = {
  badgeText: INITIAL_CMS_DATA.settings.general.splashBadgeText,
  title: INITIAL_CMS_DATA.settings.general.splashTitle,
  highlight: INITIAL_CMS_DATA.settings.general.splashHighlight,
  subtitle: INITIAL_CMS_DATA.settings.general.splashSubtitle,
  loadingText: INITIAL_CMS_DATA.settings.general.splashLoadingText,
  skipText: INITIAL_CMS_DATA.settings.general.splashSkipText,
  emblemUrl: INITIAL_CMS_DATA.settings.general.logoEmblemUrl,
};

export function SplashScreen() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [branding, setBranding] = useState<SplashBranding>(DEFAULT_BRANDING);

  useEffect(() => {
    let active = true;
    fetch("/api/public/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.data?.general) return;
        const g = json.data.general;
        setBranding({
          badgeText: g.splashBadgeText || DEFAULT_BRANDING.badgeText,
          title: g.splashTitle || DEFAULT_BRANDING.title,
          highlight: g.splashHighlight || DEFAULT_BRANDING.highlight,
          subtitle: g.splashSubtitle || DEFAULT_BRANDING.subtitle,
          loadingText: g.splashLoadingText || DEFAULT_BRANDING.loadingText,
          skipText: g.splashSkipText || DEFAULT_BRANDING.skipText,
          emblemUrl: g.logoEmblemUrl || DEFAULT_BRANDING.emblemUrl,
        });
      })
      .catch(() => {});

    const duration = prefersReduced ? 450 : SPLASH_DURATION_MS;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / (duration - 250)) * 100));
      setProgress(pct);
      if (elapsed < duration) {
        rafId = requestAnimationFrame(tick);
      } else {
        setVisible(false);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
    };
  }, [prefersReduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="genbi-splash"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.04,
            filter: "blur(8px)",
            transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
          }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-night-gradient text-white px-6"
          aria-label="Memuat Website Resmi GenBI Komisariat PNL"
        >
          <div className="pointer-events-none absolute inset-0 bg-tech-grid opacity-40" />
          <motion.div
            animate={
              prefersReduced
                ? undefined
                : { scale: [1, 1.18, 1], opacity: [0.35, 0.65, 0.35] }
            }
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute h-80 w-80 sm:h-[26rem] sm:w-[26rem] rounded-full bg-[#38BDF8]/25 blur-3xl"
          />

          <div className="relative flex flex-col items-center text-center max-w-md w-full">
            <div className="relative flex h-48 w-48 sm:h-56 sm:w-56 items-center justify-center">
              {/* Outer rotating gradient arc spinner */}
              <motion.svg
                viewBox="0 0 120 120"
                animate={prefersReduced ? undefined : { rotate: 360 }}
                transition={{ duration: 1.05, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 h-full w-full"
              >
                <defs>
                  <linearGradient id="genbi-splash-arc" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="55%" stopColor="#BAE6FD" />
                    <stop offset="100%" stopColor="#F5A800" />
                  </linearGradient>
                </defs>
                <circle
                  cx="60"
                  cy="60"
                  r="55"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.14)"
                  strokeWidth="3.5"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="55"
                  fill="none"
                  stroke="url(#genbi-splash-arc)"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeDasharray="120 345"
                />
              </motion.svg>

              {/* Counter-rotating orbit ring */}
              <motion.div
                animate={prefersReduced ? undefined : { rotate: -360 }}
                transition={{ duration: 5.5, repeat: Infinity, ease: "linear" }}
                className="absolute inset-3.5 rounded-full border border-dashed border-[#38BDF8]/50"
              >
                <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[#38BDF8] shadow-[0_0_8px_rgba(56,189,248,0.95)]" />
              </motion.div>

              {/* Round circular logo medallion (without mascot badge) */}
              <motion.div
                initial={prefersReduced ? false : { scale: 0.55, opacity: 0, rotate: -10 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex h-34 w-34 sm:h-38 sm:w-38 items-center justify-center overflow-hidden rounded-full bg-white p-4 shadow-[0_0_45px_rgba(56,189,248,0.5)] ring-2 ring-white/40"
              >
                <Image
                  src={branding.emblemUrl}
                  alt="Emblem GenBI PNL"
                  width={128}
                  height={128}
                  priority
                  unoptimized
                  className="h-full w-full object-contain"
                />
              </motion.div>
            </div>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="mt-7 space-y-2"
            >
              <div className="inline-flex items-center gap-1.5 rounded-full glass-dark px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-[#BAE6FD]">
                <Sparkles className="h-3.5 w-3.5 text-[#F5A800]" />
                {branding.badgeText}
              </div>
              <h2 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight">
                {branding.title}{" "}
                <span className="text-gradient-cyan">{branding.highlight}</span>
              </h2>
              <p className="text-xs sm:text-sm text-blue-100/80">
                {branding.subtitle}
              </p>
            </motion.div>

            <motion.div
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.45 }}
              className="mt-6 inline-flex items-center gap-2.5 rounded-full glass-dark px-4 py-1.5 text-xs font-mono text-blue-100/90"
            >
              <span className="h-3.5 w-3.5 rounded-full border-2 border-[#38BDF8] border-t-transparent animate-spin" />
              <span>{branding.loadingText}</span>
              <span className="font-bold text-[#7DD3FC]">{progress}%</span>
            </motion.div>
          </div>

          <button
            type="button"
            onClick={() => setVisible(false)}
            className="tap-scale absolute bottom-6 right-6 rounded-full glass-dark px-4 py-1.5 text-xs font-semibold text-blue-100 hover:bg-white/20 hover:text-white transition-colors"
          >
            {branding.skipText}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
