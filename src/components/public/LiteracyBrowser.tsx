"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { BookOpen, Clock } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { LiteracyArticle } from "@/lib/types";
import { RichHtmlContent } from "@/components/public/RichHtmlContent";
import { TapBox } from "@/components/ui/MotionPrimitives";

export function LiteracyBrowser({ articles }: { articles: LiteracyArticle[] }) {
  const topics = useMemo(
    () => ["Semua Topik", ...Array.from(new Set(articles.map((a) => a.topic)))],
    [articles]
  );

  const [activeTopic, setActiveTopic] = useState("Semua Topik");

  const filtered = useMemo(
    () =>
      activeTopic === "Semua Topik"
        ? articles
        : articles.filter((a) => a.topic === activeTopic),
    [articles, activeTopic]
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2">
        {topics.map((topic) => {
          const active = activeTopic === topic;
          return (
            <motion.button
              key={topic}
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => setActiveTopic(topic)}
              className={`relative rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${
                active ? "text-white" : "bg-[#F1F5FB] text-[#0B4FA3] hover:bg-blue-100"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="literacy-topic-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  className="absolute inset-0 rounded-full bg-[#0B4FA3] shadow"
                />
              )}
              <span className="relative z-10">{topic}</span>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence mode="popLayout" initial={false}>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-6">
          {filtered.map((article) => (
            <motion.div
              key={article.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25 }}
              className="h-full"
            >
              <TapBox className="h-full">
                <article
                  id={article.slug}
                  className="scroll-mt-24 h-full flex flex-col rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-sm hover:shadow-lg transition-shadow"
                >
                  {article.infographicUrl && (
                    <div className="relative aspect-[16/10] w-full bg-[#0A1F4D]">
                      <Image
                        src={article.infographicUrl}
                        alt={article.title}
                        fill
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="flex-1 flex flex-col p-3 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F5FB] px-2 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-bold text-[#0B4FA3] max-w-full truncate">
                        <BookOpen className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                        <span className="truncate">{article.topic}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs text-slate-500">
                        <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                        {article.readTimeMinutes} mnt
                      </span>
                    </div>
                    <h3 className="font-heading text-xs sm:text-xl font-extrabold text-[#0A1F4D] line-clamp-2">
                      {article.title}
                    </h3>
                    <p className="mt-1 sm:mt-2 text-[11px] sm:text-sm font-medium text-slate-600 line-clamp-3">
                      {article.summary}
                    </p>
                    <div className="mt-3 sm:mt-4 pt-3 border-t border-slate-100 text-[11px] sm:text-sm">
                      <RichHtmlContent html={article.content} />
                    </div>
                  </div>
                </article>
              </TapBox>
            </motion.div>
          ))}
        </div>
      </AnimatePresence>
    </div>
  );
}

