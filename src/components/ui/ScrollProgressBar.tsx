"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

function getWindowScrollProgress(): number {
  if (typeof window === "undefined") return 0;
  const doc = document.scrollingElement ?? document.documentElement;
  const maxY = doc.scrollHeight - window.innerHeight;
  if (maxY <= 1) return 0;
  return Math.min(1, Math.max(0, window.scrollY / maxY));
}

function getElementScrollProgress(el: HTMLElement): number | null {
  const maxY = el.scrollHeight - el.clientHeight;
  if (maxY > 2) {
    return Math.min(1, Math.max(0, el.scrollTop / maxY));
  }
  const maxX = el.scrollWidth - el.clientWidth;
  if (maxX > 2) {
    return Math.min(1, Math.max(0, el.scrollLeft / maxX));
  }
  return null;
}

export function ScrollProgressBar() {
  const prefersReduced = useReducedMotion();
  const pathname = usePathname();
  const rawProgress = useMotionValue(0);
  const scaleX = useSpring(rawProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  const activeContainerRef = useRef<HTMLElement | null>(null);
  const observerRef = useRef<MutationObserver | null>(null);

  useEffect(() => {
    if (prefersReduced) return;

    const disconnectObserver = () => {
      observerRef.current?.disconnect();
      observerRef.current = null;
    };

    const resetToWindowProgress = () => {
      activeContainerRef.current = null;
      disconnectObserver();
      rawProgress.set(getWindowScrollProgress());
    };

    const ensureDetachObserver = () => {
      if (observerRef.current || typeof MutationObserver === "undefined") return;
      const observer = new MutationObserver(() => {
        const active = activeContainerRef.current;
        if (!active) {
          disconnectObserver();
          return;
        }
        if (!active.isConnected) {
          resetToWindowProgress();
        }
      });
      observer.observe(document.body, {
        childList: true,
        subtree: true,
      });
      observerRef.current = observer;
    };

    const handleScrollCapture = (event: Event) => {
      const target = event.target;
      if (
        !target ||
        target === document ||
        target === document.documentElement ||
        target === document.body
      ) {
        resetToWindowProgress();
        return;
      }

      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (target instanceof HTMLElement) {
        const containerProgress = getElementScrollProgress(target);
        if (containerProgress === null) return;
        activeContainerRef.current = target;
        ensureDetachObserver();
        rawProgress.set(containerProgress);
      }
    };

    const handleResize = () => {
      const active = activeContainerRef.current;
      if (active && active.isConnected && active.getClientRects().length > 0) {
        const containerProgress = getElementScrollProgress(active);
        if (containerProgress !== null) {
          rawProgress.set(containerProgress);
          return;
        }
      }
      resetToWindowProgress();
    };

    const rafId = window.requestAnimationFrame(resetToWindowProgress);
    document.addEventListener("scroll", handleScrollCapture, {
      capture: true,
      passive: true,
    });
    window.addEventListener("scroll", resetToWindowProgress, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("scroll", handleScrollCapture, true);
      window.removeEventListener("scroll", resetToWindowProgress);
      window.removeEventListener("resize", handleResize);
      disconnectObserver();
    };
  }, [pathname, prefersReduced, rawProgress]);

  if (prefersReduced) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 right-0 z-[80] h-[4px] bg-[#0A1F4D]/15"
    >
      <motion.div
        style={{ scaleX }}
        className="h-full origin-left bg-gradient-to-r from-[#0B4FA3] via-[#38BDF8] to-[#F5A800] shadow-[0_0_14px_rgba(56,189,248,0.9)]"
      />
    </div>
  );
}
