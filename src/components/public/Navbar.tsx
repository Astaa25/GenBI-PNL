"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X, Sparkles, Loader2, GraduationCap } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { GeneralSettings } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  getTransitionDirection,
  useNavTransition,
} from "@/components/ui/PageTransition";

export function Navbar({ general }: { general: GeneralSettings }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const mobileOpen = openForPath === pathname;
  const { isNavigating, pendingPath } = useNavTransition();
  const targetPath = pendingPath ?? pathname;

  const navLinks = [
    { href: "/", label: general.navLabels.home },
    { href: "/tentang", label: general.navLabels.about },
    { href: "/pengurus", label: general.navLabels.members },
    { href: "/program", label: general.navLabels.programs },
    { href: "/agenda", label: general.navLabels.events },
    { href: "/berita", label: general.navLabels.news },
    { href: "/literasi", label: general.navLabels.literacy },
    { href: "/galeri", label: general.navLabels.gallery },
    { href: "/kontak", label: general.navLabels.contact },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isHomeTop = pathname === "/" && !scrolled;

  return (
    <header
      style={{ viewTransitionName: "site-header" }}
      className={cn(
        "fixed top-0 inset-x-0 z-50 transition-all duration-300",
        isHomeTop
          ? "bg-transparent py-3"
          : "bg-white/90 backdrop-blur-xl border-b border-[#0B4FA3]/10 shadow-sm py-2"
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 gap-2">
        <Link
          href="/"
          transitionTypes={[getTransitionDirection(pathname, "/")]}
          className="tap-scale flex items-center gap-2.5 sm:gap-3 group min-w-0"
        >
          <motion.div
            whileHover={{ rotate: 6, scale: 1.05 }}
            whileTap={{ scale: 0.92 }}
            className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white p-1.5 shadow-md ring-1 ring-[#0B4FA3]/15"
          >
            <Image
              src={general.logoEmblemUrl || "/images/logo-emblem.png"}
              alt={`Logo ${general.shortName}`}
              width={44}
              height={44}
              unoptimized
              data-brand-emblem="true"
              className="h-full w-full object-contain"
              priority
            />
          </motion.div>
          <div className="leading-tight min-w-0 max-w-[175px] sm:max-w-none">
            <span
              className={cn(
                "block font-heading text-sm sm:text-base font-bold tracking-tight truncate transition-colors",
                isHomeTop ? "text-white" : "text-[#0A1F4D]"
              )}
            >
              {general.shortName}
            </span>
            <span
              className={cn(
                "block text-[10px] sm:text-[11px] font-medium truncate transition-colors",
                isHomeTop ? "text-[#BAE6FD]" : "text-[#0B4FA3]"
              )}
            >
              {general.navbarSubtitle}
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1">
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? targetPath === "/"
                : targetPath.startsWith(item.href);
            const isLoadingTarget =
              isNavigating &&
              (item.href === "/"
                ? pendingPath === "/"
                : Boolean(pendingPath?.startsWith(item.href)));
            return (
              <Link
                key={item.href}
                href={item.href}
                transitionTypes={[getTransitionDirection(pathname, item.href)]}
                className={cn(
                  "tap-scale relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 xl:px-3 py-1.5 text-[13px] xl:text-sm font-medium transition-colors",
                  active
                    ? isHomeTop
                      ? "text-white font-semibold"
                      : "text-[#0B4FA3] font-semibold"
                    : isHomeTop
                      ? "text-blue-100 hover:text-white"
                      : "text-slate-600 hover:text-[#0A1F4D]"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className={cn(
                      "absolute inset-0 rounded-full -z-10",
                      isHomeTop ? "bg-white/20" : "bg-[#F1F5FB]"
                    )}
                  />
                )}
                {item.label}
                {isLoadingTarget && (
                  <Loader2 className="h-3 w-3 animate-spin text-[#38BDF8]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Link
            href="/rekrutmen"
            transitionTypes={[getTransitionDirection(pathname, "/rekrutmen")]}
            aria-label={general.registrationButtonLabel}
            title={general.registrationButtonLabel}
            className="tap-scale inline-flex sm:hidden h-9 w-9 items-center justify-center rounded-full btn-genbi-glow text-white shadow-md"
          >
            {isNavigating && pendingPath === "/rekrutmen" ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#F5A800]" />
            ) : (
              <GraduationCap className="h-4 w-4 text-[#F5A800]" />
            )}
          </Link>

          <Link
            href="/rekrutmen"
            transitionTypes={[getTransitionDirection(pathname, "/rekrutmen")]}
            className="tap-scale hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap rounded-full btn-genbi-glow px-3.5 xl:px-4 py-2 text-xs xl:text-sm font-semibold text-white"
          >
            {isNavigating && pendingPath === "/rekrutmen" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F5A800]" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-[#F5A800]" />
            )}
            {general.registrationButtonLabel}
          </Link>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={() => setOpenForPath((prev) => (prev === pathname ? null : pathname))}
            aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className={cn(
              "inline-flex lg:hidden items-center justify-center rounded-xl p-2 transition-colors",
              isHomeTop
                ? "text-white hover:bg-white/15"
                : "text-[#0A1F4D] hover:bg-[#F1F5FB]"
            )}
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden overflow-hidden border-t border-slate-200/70 bg-white/95 backdrop-blur-xl shadow-xl"
          >
            <div className="mx-auto max-w-7xl px-4 py-4 space-y-1 max-h-[80vh] overflow-y-auto no-scrollbar">
              {navLinks.map((item, idx) => {
                const active =
                  item.href === "/"
                    ? targetPath === "/"
                    : targetPath.startsWith(item.href);
                const isLoadingTarget =
                  isNavigating &&
                  (item.href === "/"
                    ? pendingPath === "/"
                    : Boolean(pendingPath?.startsWith(item.href)));
                return (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.025 }}
                  >
                    <Link
                      href={item.href}
                      transitionTypes={[getTransitionDirection(pathname, item.href)]}
                      onClick={() => setOpenForPath(null)}
                      className={cn(
                        "tap-scale flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium",
                        active
                          ? "bg-[#F1F5FB] text-[#0B4FA3] font-bold"
                          : "text-slate-700 hover:bg-slate-50"
                      )}
                    >
                      <span>{item.label}</span>
                      {isLoadingTarget && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0B4FA3]" />
                      )}
                    </Link>
                  </motion.div>
                );
              })}
              <Link
                href="/rekrutmen"
                transitionTypes={[getTransitionDirection(pathname, "/rekrutmen")]}
                onClick={() => setOpenForPath(null)}
                className="tap-scale mt-3 flex w-full items-center justify-center gap-2 rounded-xl btn-genbi-glow px-4 py-3 text-sm font-semibold text-white"
              >
                <Sparkles className="h-4 w-4 text-[#F5A800]" />
                {general.registrationButtonLabel}
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
