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
        <div className="space-y-8">
          {filtered.map((article) => (
            <motion.div
              key={article.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25 }}
            >
              <TapBox>
                <article
                  id={article.slug}
                  className="scroll-mt-24 rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-sm hover:shadow-lg transition-shadow"
                >
                  <div className="grid lg:grid-cols-12">
                    {article.infographicUrl && (
                      <div className="lg:col-span-4 relative min-h-[200px] sm:min-h-[240px] bg-[#0A1F4D]">
                        <Image
                          src={article.infographicUrl}
                          alt={article.title}
                          fill
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div
                      className={
                        article.infographicUrl
                          ? "lg:col-span-8 p-5 sm:p-8"
                          : "lg:col-span-12 p-5 sm:p-8"
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-bold text-[#0B4FA3]">
                          <BookOpen className="h-3.5 w-3.5" />
                          {article.topic}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="h-3.5 w-3.5" />
                          {article.readTimeMinutes} menit baca
                        </span>
                      </div>
                      <h3 className="font-heading text-xl sm:text-2xl font-extrabold text-[#0A1F4D]">
                        {article.title}
                      </h3>
                      <p className="mt-2 text-sm sm:text-base font-medium text-slate-600">
                        {article.summary}
                      </p>
                      <div className="mt-5 pt-5 border-t border-slate-100">
                        <RichHtmlContent html={article.content} />
                      </div>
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

