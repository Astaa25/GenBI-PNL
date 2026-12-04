"use client";

import {
  ViewTransition,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const ROUTE_ORDER: Array<{ prefix: string; rank: number }> = [
  { prefix: "/", rank: 0 },
  { prefix: "/tentang", rank: 1 },
  { prefix: "/pengurus", rank: 2 },
  { prefix: "/program", rank: 3 },
  { prefix: "/agenda", rank: 4 },
  { prefix: "/berita", rank: 5 },
  { prefix: "/literasi", rank: 6 },
  { prefix: "/galeri", rank: 7 },
  { prefix: "/prestasi", rank: 8 },
  { prefix: "/maskot", rank: 9 },
  { prefix: "/rekrutmen", rank: 10 },
  { prefix: "/kontak", rank: 11 },
  { prefix: "/form", rank: 12 },
  { prefix: "/vote", rank: 13 },
  { prefix: "/absen", rank: 14 },
  { prefix: "/admin", rank: 15 },
];

function getRouteRank(path: string): number {
  if (path === "/") return 0;
  for (const item of ROUTE_ORDER) {
    if (item.prefix === "/") continue;
    if (path === item.prefix) return item.rank;
    if (path.startsWith(`${item.prefix}/`)) return item.rank + 0.5;
  }
  return 10;
}

export function getTransitionDirection(
  fromPath: string,
  toPath: string
): "nav-forward" | "nav-back" {
  const cleanTo = toPath.split("#")[0].split("?")[0] || "/";
  return getRouteRank(cleanTo) >= getRouteRank(fromPath)
    ? "nav-forward"
    : "nav-back";
}

interface PendingNav {
  fromPath: string;
  targetPath: string;
  startedAt: number;
  emblemUrl: string;
}

interface NavTransitionContextValue {
  isNavigating: boolean;
  pendingPath: string | null;
}

const NavTransitionContext = createContext<NavTransitionContextValue>({
  isNavigating: false,
  pendingPath: null,
});

export function useNavTransition() {
  return useContext(NavTransitionContext);
}

/**
 * Global click loading overlay: centered GenBI circular spinner with subtle ornaments
 * while Next.js streams the next route. Keeps current page solid until ViewTransition commits.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();
  const [pending, setPending] = useState<PendingNav | null>(null);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isNavigating =
    pending !== null &&
    pending.fromPath === pathname &&
    pending.targetPath !== pathname;

  useEffect(() => {
    if (!pending) return;
    if (pending.fromPath === pathname) return;

    const elapsed = Date.now() - pending.startedAt;
    const minVisibleMs = prefersReduced ? 0 : 280;
    const remaining = Math.max(0, minVisibleMs - elapsed);

    const timer = setTimeout(() => {
      setPending(null);
    }, remaining);
    return () => clearTimeout(timer);
  }, [pathname, pending, prefersReduced]);

  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const targetEl = e.target as HTMLElement | null;
      const anchor = targetEl?.closest("a");
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:")
      ) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;
      if (url.pathname === pathname) return;

      const emblemEl = document.querySelector<HTMLImageElement>("[data-brand-emblem]");
      const emblemUrl = emblemEl?.getAttribute("src") || "/images/logo-emblem.png";

      setPending({
        fromPath: pathname,
        targetPath: url.pathname,
        startedAt: Date.now(),
        emblemUrl,
      });

      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = setTimeout(() => {
        setPending(null);
      }, 6000);
    };

    document.addEventListener("click", onDocumentClick, true);
    return () => {
      document.removeEventListener("click", onDocumentClick, true);
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
  }, [pathname]);

  const showLoader = pending !== null && (isNavigating || !prefersReduced);

  return (
    <NavTransitionContext.Provider
      value={{
        isNavigating,
        pendingPath: isNavigating && pending ? pending.targetPath : null,
      }}
    >
      <div
        style={{ viewTransitionName: "route-loader" }}
        className="pointer-events-none fixed inset-0 z-[120]"
        aria-hidden="true"
      >
        <AnimatePresence>
          {showLoader && (
            <motion.div
              key="center-route-loader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.14, ease: "easeOut" } }}
              exit={{ opacity: 0, transition: { duration: 0.2, ease: "easeIn" } }}
              className="flex h-full w-full items-center justify-center bg-[#F1F5FB]/45 backdrop-blur-[3px]"
            >
              <motion.div
                initial={prefersReduced ? { opacity: 1 } : { scale: 0.86, opacity: 0 }}
                animate={prefersReduced ? { opacity: 1 } : { scale: 1, opacity: 1 }}
                exit={prefersReduced ? { opacity: 0 } : { scale: 0.9, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex h-32 w-32 items-center justify-center"
              >
                {/* Soft ambient halo */}
                <motion.div
                  animate={
                    prefersReduced
                      ? undefined
                      : { scale: [0.94, 1.14, 0.94], opacity: [0.45, 0.8, 0.45] }
                  }
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute inset-2 rounded-full bg-gradient-to-tr from-[#0B4FA3]/25 via-[#38BDF8]/35 to-[#F5A800]/25 blur-xl"
                />

                {/* Top-right golden star sparkle ornament */}
                <motion.svg
                  viewBox="0 0 24 24"
                  animate={
                    prefersReduced
                      ? undefined
                      : { scale: [0.85, 1.2, 0.85], rotate: [0, 20, 0] }
                  }
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -top-0.5 right-2 h-4 w-4 text-[#F5A800] drop-shadow-[0_0_6px_rgba(245,168,0,0.75)]"
                  fill="currentColor"
                >
                  <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" />
                </motion.svg>

                {/* Bottom-left cyan star sparkle ornament */}
                <motion.svg
                  viewBox="0 0 24 24"
                  animate={
                    prefersReduced
                      ? undefined
                      : { scale: [1.1, 0.8, 1.1], rotate: [0, -25, 0] }
                  }
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute bottom-1 left-2 h-3.5 w-3.5 text-[#38BDF8] drop-shadow-[0_0_6px_rgba(56,189,248,0.85)]"
                  fill="currentColor"
                >
                  <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" />
                </motion.svg>

                {/* Center circular medallion */}
                <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-white/95 shadow-[0_16px_42px_-8px_rgba(10,31,77,0.24)] ring-1 ring-[#0B4FA3]/15">
                  {/* Outer rotating smooth gradient ring */}
                  <motion.svg
                    viewBox="0 0 100 100"
                    animate={prefersReduced ? undefined : { rotate: 360 }}
                    transition={{ duration: 0.95, repeat: Infinity, ease: "linear" }}
                    className="absolute inset-0 h-full w-full p-1"
                  >
                    <defs>
                      <linearGradient id="genbi-loader-arc" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#0A1F4D" />
                        <stop offset="55%" stopColor="#0B4FA3" />
                        <stop offset="100%" stopColor="#38BDF8" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="50"
                      cy="50"
                      r="44"
                      fill="none"
                      stroke="rgba(11, 79, 163, 0.1)"
                      strokeWidth="5"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="44"
                      fill="none"
                      stroke="url(#genbi-loader-arc)"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                      strokeDasharray="158 276"
                    />
                  </motion.svg>

                  {/* Inner counter-rotating dashed orbit with gold satellite dot */}
                  <motion.div
                    animate={prefersReduced ? undefined : { rotate: -360 }}
                    transition={{ duration: 3.4, repeat: Infinity, ease: "linear" }}
                    className="absolute inset-2.5 rounded-full border border-dashed border-[#38BDF8]/65"
                  >
                    <span className="absolute -top-[3px] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#F5A800] shadow-[0_0_6px_rgba(245,168,0,0.9)]" />
                  </motion.div>

                  {/* Core emblem badge */}
                  <motion.div
                    animate={prefersReduced ? undefined : { scale: [1, 1.06, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                    className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-white ring-1 ring-[#0B4FA3]/15 shadow-inner p-2.5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={pending.emblemUrl}
                      alt=""
                      className="h-full w-full object-contain"
                    />
                  </motion.div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {children}
    </NavTransitionContext.Provider>
  );
}

/**
 * Full-bleed hardware-accelerated ViewTransition container for page content.
 * Simultaneous overlap sliding prevents white side gaps and flickering.
 */
export function PageSlide({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <ViewTransition
      enter={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "none",
      }}
      exit={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "none",
      }}
      default="none"
    >
      <div className={`flex flex-1 flex-col ${className}`}>{children}</div>
    </ViewTransition>
  );
}

/**
 * Drop-in Link wrapper that automatically supplies nav-forward / nav-back
 * transitionTypes based on the page hierarchy.
 */
export function SlideLink({
  href,
  transitionTypes,
  ...props
}: ComponentProps<typeof Link>) {
  const pathname = usePathname();
  const hrefStr = typeof href === "string" ? href : href.pathname || "/";
  const isInternal = hrefStr.startsWith("/");
  const computedTypes =
    transitionTypes ??
    (isInternal ? [getTransitionDirection(pathname, hrefStr)] : undefined);

  return <Link href={href} transitionTypes={computedTypes} {...props} />;
}
