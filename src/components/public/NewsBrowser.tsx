"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowRight, Calendar, Search, Tag } from "lucide-react";
import { motion } from "framer-motion";
import type { Post } from "@/lib/types";
import { formatDateId } from "@/lib/utils";
import { SlideLink } from "@/components/ui/PageTransition";

export function NewsBrowser({ posts }: { posts: Post[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua");

  const categories = useMemo(
    () => ["Semua", ...Array.from(new Set(posts.map((p) => p.category)))],
    [posts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      const catMatch = category === "Semua" || p.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [posts, query, category]);

  return (
    <div className="space-y-8">
      {/* Search + Category Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-3xl bg-[#F1F5FB] p-4 sm:p-5 border border-[#0B4FA3]/10">
        <div className="relative w-full md:max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari berita, topik, atau tag..."
            className="w-full rounded-full border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-[#0A1F4D] outline-none focus:border-[#3B82F6] focus:ring-2 focus:ring-[#3B82F6]/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {categories.map((cat) => {
            const active = category === cat;
            return (
              <motion.button
                key={cat}
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => setCategory(cat)}
                className={`relative rounded-full px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                  active ? "text-white" : "bg-white text-slate-700 hover:bg-blue-50"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="news-category-pill"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[#0B4FA3] shadow"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 p-12 text-center text-slate-500">
          Tidak ditemukan berita yang sesuai dengan kata kunci &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-6">
          {filtered.map((post) => (
            <motion.div
              key={post.id}
              initial={false}
              whileHover={{ y: -5 }}
              whileTap={{ scale: 0.975 }}
              className="h-full"
            >
              <SlideLink
                href={`/berita/${post.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white shadow-sm hover:shadow-xl hover:border-[#3B82F6]/40 transition-all"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-[#0A1F4D]">
                  <Image
                    src={post.coverImage}
                    alt={post.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="flex flex-1 flex-col p-3 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] sm:text-xs text-slate-500">
                    <span className="max-w-full truncate rounded-full bg-[#F1F5FB] px-2 sm:px-2.5 py-0.5 sm:py-1 font-bold text-[#0B4FA3]">
                      {post.category}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      {formatDateId(post.publishedAt ?? post.createdAt)}
                    </span>
                  </div>
                  <h2 className="mt-2 sm:mt-3 font-heading text-xs sm:text-lg font-bold text-[#0A1F4D] group-hover:text-[#0B4FA3] line-clamp-2">
                    {post.title}
                  </h2>
                  <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm text-slate-600 line-clamp-2 sm:line-clamp-3 flex-1">
                    {post.excerpt}
                  </p>
                  {post.tags.length > 0 && (
                    <div className="mt-2.5 sm:mt-4 hidden sm:flex flex-wrap gap-1.5">
                      {post.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-600"
                        >
                          <Tag className="h-2.5 w-2.5" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] sm:text-xs font-bold text-[#0B4FA3]">
                    <span className="truncate">Oleh {post.authorName}</span>
                    <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </SlideLink>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
