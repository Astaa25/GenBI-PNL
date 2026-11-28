"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRight, Calendar, Images, MapPin, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { GalleryItem, GalleryPhoto } from "@/lib/types";
import { formatDateId, slugify } from "@/lib/utils";
import { AlbumPhotoGrid } from "@/components/public/GalleryAlbumDetail";
import { SlideLink } from "@/components/ui/PageTransition";

function getAlbumPhotos(item: GalleryItem): GalleryPhoto[] {
  if (item.photos && item.photos.length > 0) return item.photos;
  return [
    {
      id: `${item.id}-cover`,
      url: item.mediaUrl,
      caption: item.caption,
      mediaType: item.mediaType,
    },
  ];
}

export function GalleryBrowser({ items }: { items: GalleryItem[] }) {
  const activities = useMemo(
    () => ["Semua", ...Array.from(new Set(items.map((i) => i.activityName)))],
    [items]
  );

  const [activeActivity, setActiveActivity] = useState("Semua");
  const [query, setQuery] = useState("");
  const [openedAlbum, setOpenedAlbum] = useState<GalleryItem | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (activeActivity !== "Semua" && item.activityName !== activeActivity) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.activityName.toLowerCase().includes(q) ||
        (item.location ?? "").toLowerCase().includes(q) ||
        item.caption.toLowerCase().includes(q)
      );
    });
  }, [items, activeActivity, query]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-3xl bg-[#F1F5FB] p-4 sm:p-5 border border-[#0B4FA3]/10">
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari album kegiatan..."
            className="w-full rounded-full border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm outline-none focus:border-[#3B82F6]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {activities.map((act) => {
            const active = activeActivity === act;
            return (
              <motion.button
                key={act}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setActiveActivity(act)}
                className={`relative rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                  active ? "text-white" : "bg-white text-slate-700 hover:bg-blue-50"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="gallery-filter-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-[#0B4FA3] shadow"
                  />
                )}
                <span className="relative z-10">{act}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Album Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
        {filtered.map((item) => {
          const photos = getAlbumPhotos(item);
          return (
            <motion.button
              key={item.id}
              type="button"
              initial={false}
              whileHover={{ y: -5 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setOpenedAlbum(item)}
              className="group relative text-left flex flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white shadow-sm hover:shadow-xl hover:border-[#3B82F6]/40 transition-all"
            >
              <div className="relative aspect-[16/10] w-full bg-[#0A1F4D] overflow-hidden">
                <Image
                  src={item.mediaUrl}
                  alt={item.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1F4D]/80 via-transparent to-transparent" />
                <span className="absolute top-2 right-2 sm:top-3 sm:right-3 inline-flex items-center gap-1 sm:gap-1.5 rounded-full bg-[#0A1F4D]/85 px-2 sm:px-3 py-0.5 sm:py-1 text-[9px] sm:text-xs font-bold text-white backdrop-blur-md border border-white/20">
                  <Images className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 text-[#38BDF8]" />
                  {photos.length} <span className="hidden sm:inline">Dokumentasi</span>
                </span>
                <div className="absolute bottom-2 left-2 right-2 sm:bottom-3 sm:left-3 sm:right-3 flex items-center justify-between gap-1 text-[9px] sm:text-xs text-white">
                  <span className="max-w-full truncate rounded-full bg-white/95 px-2 sm:px-3 py-0.5 sm:py-1 font-bold text-[#0B4FA3]">
                    {item.activityName}
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 font-semibold opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    Buka Album
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-3 sm:p-5">
                <h2 className="font-heading text-xs sm:text-lg font-bold leading-snug text-[#0A1F4D] group-hover:text-[#0B4FA3] transition-colors line-clamp-2">
                  {item.title}
                </h2>
                <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-sm text-slate-600 line-clamp-2 flex-1">
                  {item.caption}
                </p>
                <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5 text-[10px] sm:text-xs text-slate-500">
                  {item.location && (
                    <span className="inline-flex items-center gap-1 truncate max-w-[60%]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0B4FA3]" />
                      <span className="truncate">{item.location}</span>
                    </span>
                  )}
                  {item.capturedDate && (
                    <span className="inline-flex items-center gap-1 ml-auto">
                      <Calendar className="h-3.5 w-3.5 text-[#0B4FA3]" />
                      {formatDateId(item.capturedDate)}
                    </span>
                  )}
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
          Belum ada album dokumentasi yang sesuai dengan pencarian Anda.
        </div>
      )}

      {/* Multi-photo Album Drawer / Modal */}
      <AnimatePresence>
        {openedAlbum && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A1F4D]/85 p-3 sm:p-6 backdrop-blur-md"
            onClick={() => setOpenedAlbum(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 14 }}
              transition={{ type: "spring", stiffness: 310, damping: 26 }}
              className="relative max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden rounded-3xl bg-[#F1F5FB] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-night-gradient p-5 sm:p-7 text-white flex items-start justify-between gap-4 shrink-0">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-[#38BDF8]/25 px-3 py-0.5 font-bold text-[#BAE6FD]">
                      {openedAlbum.activityName}
                    </span>
                    <span className="text-blue-100/80">
                      {getAlbumPhotos(openedAlbum).length} Foto Dokumentasi
                    </span>
                  </div>
                  <h3 className="font-heading text-xl sm:text-2xl font-extrabold">
                    {openedAlbum.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-blue-100/90 max-w-2xl">
                    {openedAlbum.caption}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setOpenedAlbum(null)}
                  aria-label="Tutup album"
                  className="tap-scale rounded-full bg-white/15 p-2 text-white hover:bg-white/25 shrink-0"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto no-scrollbar p-5 sm:p-7 space-y-6">
                <AlbumPhotoGrid
                  photos={getAlbumPhotos(openedAlbum)}
                  albumTitle={openedAlbum.title}
                />
              </div>

              <div className="bg-white border-t border-slate-200 px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <span className="text-xs text-slate-500">
                  Klik foto mana saja untuk memperbesar &amp; geser antar dokumentasi.
                </span>
                <SlideLink
                  href={`/galeri/${openedAlbum.slug || slugify(openedAlbum.title)}`}
                  className="tap-scale inline-flex items-center gap-1.5 rounded-full btn-genbi-glow px-5 py-2 text-xs font-bold text-white"
                >
                  Buka Halaman Album
                  <ArrowRight className="h-3.5 w-3.5" />
                </SlideLink>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
