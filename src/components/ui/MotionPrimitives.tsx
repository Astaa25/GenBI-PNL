"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export function Reveal({ children, className, delay = 0, y = 14 }: RevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={false}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-20px" }}
      transition={{ duration: 0.38, delay: Math.min(delay, 0.12), ease: [0.22, 1, 0.36, 1] }}
      style={{ transformOrigin: "center" }}
      data-reveal-offset={y}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function TapBox({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;

  return (
    <motion.div
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 360, damping: 24 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  className?: string;
}

export function AnimatedCounter({ value, suffix = "", className }: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!isInView || prefersReduced) return;

    let rafId = 0;
    const duration = 1100;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isInView, value, prefersReduced]);

  const shownValue = prefersReduced ? value : display;

  return (
    <span ref={ref} className={className}>
      {new Intl.NumberFormat("id-ID").format(shownValue)}
      {suffix}
    </span>
  );
}

export function TiltCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const [rotate, setRotate] = useState({ x: 0, y: 0 });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setRotate({ x: -py * 7, y: px * 7 });
  };

  return (
    <motion.div
      whileTap={prefersReduced ? undefined : { scale: 0.975 }}
      onMouseMove={onMove}
      onMouseLeave={() => setRotate({ x: 0, y: 0 })}
      style={{
        transform: prefersReduced
          ? undefined
          : `perspective(900px) rotateX(${rotate.x}deg) rotateY(${rotate.y}deg)`,
        transition: "transform 180ms ease-out",
      }}
      className={cn("will-change-transform", className)}
    >
      {children}
    </motion.div>
  );
}

export function Starburst({
  className,
  color = "currentColor",
}: {
  className?: string;
  color?: string;
}) {
  return (
    <motion.svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      animate={{ rotate: [0, 12, 0], scale: [1, 1.08, 1] }}
      transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
      className={cn("w-8 h-8", className)}
    >
      <path
        d="M32 2L38.2 25.8L62 32L38.2 38.2L32 62L25.8 38.2L2 32L25.8 25.8L32 2Z"
        fill={color}
      />
    </motion.svg>
  );
}
