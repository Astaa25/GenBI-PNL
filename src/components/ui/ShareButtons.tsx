"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { motion } from "framer-motion";

export function ShareButtons({ title, path }: { title: string; path: string }) {
  const [copied, setCopied] = useState(false);

  const getFullUrl = () => {
    if (typeof window === "undefined") return path;
    return `${window.location.origin}${path}`;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getFullUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const shareWhatsApp = () => {
    const url = encodeURIComponent(`${title}\n${getFullUrl()}`);
    window.open(`https://wa.me/?text=${url}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 mr-1">
        <Share2 className="h-3.5 w-3.5" />
        Bagikan:
      </span>
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        whileHover={{ y: -1 }}
        onClick={shareWhatsApp}
        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors"
      >
        WhatsApp
      </motion.button>
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        whileHover={{ y: -1 }}
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0A1F4D] hover:bg-[#F1F5FB] transition-colors"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            Tautan Disalin
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            Salin Tautan
          </>
        )}
      </motion.button>
    </div>
  );
}
