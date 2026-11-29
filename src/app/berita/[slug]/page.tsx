import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Tag, User } from "lucide-react";
import { getPublicCmsData } from "@/lib/cms/store";
import { formatDateId } from "@/lib/utils";
import { PublicShell } from "@/components/public/PublicShell";
import { RichHtmlContent } from "@/components/public/RichHtmlContent";
import { ShareButtons } from "@/components/ui/ShareButtons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicCmsData();
  const post = data.posts.find((p) => p.slug === slug);
  if (!post) return { title: "Berita Tidak Ditemukan" };
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      images: post.coverImage ? [{ url: post.coverImage }] : undefined,
    },
  };
}

export default async function BeritaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPublicCmsData();
  const post = data.posts.find((p) => p.slug === slug);
  if (!post) notFound();

  const related = data.posts.filter((p) => p.id !== post.id).slice(0, 2);

  return (
    <PublicShell settings={data.settings}>
      <article>
        <section className="bg-hero-gradient pt-28 pb-16 text-white">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <Link
              href="/berita"
              transitionTypes={["nav-back"]}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-100 hover:text-white mb-5"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Berita & Artikel
            </Link>
            <span className="inline-block rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-[#BAE6FD]">
              {post.category}
            </span>
            <h1 className="mt-4 font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight">
              {post.title}
            </h1>
            <div className="mt-5 flex flex-wrap items-center gap-5 text-sm text-blue-100/90">
              <span className="inline-flex items-center gap-1.5">
                <User className="h-4 w-4 text-[#38BDF8]" />
                {post.authorName}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#38BDF8]" />
                {formatDateId(post.publishedAt ?? post.createdAt)}
              </span>
            </div>
          </div>
        </section>

        <section className="py-12 sm:py-16 bg-white">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="relative aspect-[16/9] overflow-hidden rounded-3xl shadow-xl bg-[#0A1F4D]">
              <Image
                src={post.coverImage}
                alt={post.title}
                fill
                className="object-cover"
                priority
              />
            </div>

            <p className="rounded-2xl bg-[#F1F5FB] p-6 text-base sm:text-lg font-medium text-[#0A1F4D] border border-[#0B4FA3]/10 text-left sm:text-justify">
              {post.excerpt}
            </p>

            <RichHtmlContent html={post.content} />

            {post.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-4">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5FB] px-3 py-1 text-xs font-semibold text-[#0B4FA3]"
                  >
                    <Tag className="h-3 w-3" />
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <ShareButtons title={post.title} path={`/berita/${post.slug}`} />
              <Link
                href="/rekrutmen"
                className="tap-scale inline-flex items-center justify-center rounded-full btn-genbi-glow px-6 py-2.5 text-sm font-semibold text-white"
              >
                Info Beasiswa BI
              </Link>
            </div>

            {related.length > 0 && (
              <div className="pt-10 border-t border-slate-200">
                <h2 className="font-heading text-xl font-bold text-[#0A1F4D] mb-5">
                  Baca Juga
                </h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  {related.map((item) => (
                    <Link
                      key={item.id}
                      href={`/berita/${item.slug}`}
                      className="rounded-2xl border border-slate-200 p-4 hover:border-[#3B82F6] hover:bg-[#F1F5FB]/40 transition-all"
                    >
                      <span className="text-xs font-bold text-[#0B4FA3]">
                        {item.category}
                      </span>
                      <h3 className="mt-1 font-heading text-base font-bold text-[#0A1F4D]">
                        {item.title}
                      </h3>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </article>
    </PublicShell>
  );
}

