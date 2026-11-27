"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

export function FuturisticBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prefersReduced) return;

    // Skip heavy particle animation on narrow mobile viewports for Lighthouse performance
    const isCompact = window.innerWidth < 768;
    const count = isCompact ? 18 : 38;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 2 + 1,
      alpha: Math.random() * 0.45 + 0.2,
    }));

    const onResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };

    window.addEventListener("resize", onResize);
    let rafId = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(186, 230, 253, ${p.alpha})`;
        ctx.fill();

        if (!isCompact) {
          for (let j = i + 1; j < particles.length; j++) {
            const q = particles[j];
            const dx = p.x - q.x;
            const dy = p.y - q.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 130) {
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - dist / 130) * 0.18})`;
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }
        }
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, [prefersReduced]);

  useEffect(() => {
    if (prefersReduced) return;
    const el = spotlightRef.current;
    if (!el || window.innerWidth < 1024) return;

    const handleMove = (e: MouseEvent) => {
      const parent = el.parentElement?.getBoundingClientRect();
      if (!parent) return;
      const x = e.clientX - parent.left;
      const y = e.clientY - parent.top;
      el.style.background = `radial-gradient(420px circle at ${x}px ${y}px, rgba(56, 189, 248, 0.16), transparent 70%)`;
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMove);
  }, [prefersReduced]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-tech-grid opacity-55" />
      <div className="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-[#38BDF8]/25 blur-3xl" />
      <div className="absolute top-1/3 right-0 h-[28rem] w-[28rem] rounded-full bg-[#3B82F6]/30 blur-3xl" />
      <div ref={spotlightRef} className="absolute inset-0 transition-opacity duration-300" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}

