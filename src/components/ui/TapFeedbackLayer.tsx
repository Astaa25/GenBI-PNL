"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

interface RipplePoint {
  id: number;
  x: number;
  y: number;
}

let rippleCounter = 0;

export function TapFeedbackLayer() {
  const prefersReduced = useReducedMotion();
  const [ripples, setRipples] = useState<RipplePoint[]>([]);

  useEffect(() => {
    if (prefersReduced) return;

    const handlePointerDown = (e: PointerEvent) => {
      const id = ++rippleCounter;
      setRipples((prev) => [...prev.slice(-5), { id, x: e.clientX, y: e.clientY }]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 520);
    };

    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, [prefersReduced]);

  if (prefersReduced) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[95] overflow-hidden"
      aria-hidden="true"
    >
      <AnimatePresence>
        {ripples.map((r) => (
          <div
            key={r.id}
            style={{ left: r.x, top: r.y }}
            className="absolute -translate-x-1/2 -translate-y-1/2"
          >
            {/* Outer glowing cyan ring */}
            <motion.span
              initial={{ opacity: 0.9, scale: 0.1 }}
              animate={{ opacity: 0, scale: 1.5 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              className="block h-16 w-16 rounded-full border-2 border-[#38BDF8] bg-[#38BDF8]/20 shadow-[0_0_20px_rgba(56,189,248,0.65)]"
            />
            {/* Inner gold accent burst */}
            <motion.span
              initial={{ opacity: 0.95, scale: 0.2 }}
              animate={{ opacity: 0, scale: 1.05 }}
              transition={{ duration: 0.36, ease: "easeOut" }}
              className="absolute inset-0 m-auto block h-8 w-8 rounded-full border-2 border-[#F5A800]"
            />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
