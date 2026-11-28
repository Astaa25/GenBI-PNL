"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Download, Expand, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { GalleryPhoto } from "@/lib/types";

export function AlbumPhotoGrid({
  photos,
  albumTitle,
}: {
  photos: GalleryPhoto[];
  albumTitle: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const next = useCallback(() => {
    setActiveIndex((idx) => (idx === null ? null : (idx + 1) % photos.length));
  }, [photos.length]);

  const prev = useCallback(() => {
    setActiveIndex((idx) =>
      idx === null ? null : (idx - 1 + photos.length) % photos.length
    );
  }, [photos.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, next, prev]);

  const currentPhoto = activeIndex !== null ? photos[activeIndex] : null;

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-4">
        {photos.map((photo, idx) => (
          <motion.button
            key={photo.id}
            type="button"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04 }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setActiveIndex(idx)}
            className="group overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200/90 bg-white text-left shadow-sm hover:shadow-lg transition-shadow"
          >
            <div className="relative aspect-[4/3] sm:aspect-[16/10] bg-[#0A1F4D] overflow-hidden">
              <Image
                src={photo.url}
                alt={photo.caption || `${albumTitle} #${idx + 1}`}
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <span className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 rounded-full bg-[#0A1F4D]/80 px-1.5 sm:px-2.5 py-0.5 text-[9px] sm:text-[11px] font-bold text-white backdrop-blur">
                #{idx + 1}
              </span>
              <span className="hidden sm:inline-flex absolute bottom-2.5 right-2.5 rounded-full bg-white/90 p-1.5 text-[#0A1F4D] opacity-0 group-hover:opacity-100 transition-opacity">
                <Expand className="h-3.5 w-3.5" />
              </span>
            </div>
            {photo.caption && (
              <p className="hidden sm:block p-3 text-xs sm:text-sm text-slate-700 leading-relaxed line-clamp-2">
                {photo.caption}
              </p>
            )}
          </motion.button>
        ))}
      </div>

      {/* Carousel Lightbox */}
      <AnimatePresence>
        {currentPhoto && activeIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[70] flex flex-col justify-between bg-[#051029]/95 p-4 sm:p-6 backdrop-blur-md text-white"
            onClick={() => setActiveIndex(null)}
          >
            <div
              className="flex items-center justify-between gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-xs sm:text-sm font-semibold text-blue-100">
                {albumTitle} • Foto {activeIndex + 1} dari {photos.length}
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={currentPhoto.url}
                  download={`dokumentasi-genbi-pnl-${activeIndex + 1}`}
                  className="tap-scale inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-bold hover:bg-white/25"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh
                </a>
                <button
                  type="button"
                  onClick={() => setActiveIndex(null)}
                  aria-label="Tutup lightbox"
                  className="tap-scale rounded-full bg-white/15 p-2 hover:bg-white/25"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div
              className="relative my-4 flex-1 flex items-center justify-center min-h-0"
              onClick={(e) => e.stopPropagation()}
            >
              {photos.length > 1 && (
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Foto sebelumnya"
                  className="tap-scale absolute left-1 sm:left-4 z-10 rounded-full bg-[#0A1F4D]/80 border border-white/20 p-2.5 text-white hover:bg-[#0B4FA3]"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              )}

              <motion.div
                key={currentPhoto.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
                className="relative h-full max-h-[66vh] w-full max-w-5xl"
              >
                <Image
                  src={currentPhoto.url}
                  alt={currentPhoto.caption || albumTitle}
                  fill
                  className="object-contain"
                />
              </motion.div>

              {photos.length > 1 && (
                <button
                  type="button"
                  onClick={next}
                  aria-label="Foto berikutnya"
                  className="tap-scale absolute right-1 sm:right-4 z-10 rounded-full bg-[#0A1F4D]/80 border border-white/20 p-2.5 text-white hover:bg-[#0B4FA3]"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              )}
            </div>

            <div
              className="space-y-3 max-w-4xl mx-auto w-full"
              onClick={(e) => e.stopPropagation()}
            >
              {currentPhoto.caption && (
                <p className="text-center text-xs sm:text-sm text-blue-100">
                  {currentPhoto.caption}
                </p>
              )}
              {photos.length > 1 && (
                <div className="flex items-center justify-center gap-2 overflow-x-auto py-1">
                  {photos.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      className={`relative h-12 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                        idx === activeIndex
                          ? "border-[#38BDF8] scale-105"
                          : "border-transparent opacity-55 hover:opacity-90"
                      }`}
                    >
                      <Image src={p.url} alt="" fill className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

