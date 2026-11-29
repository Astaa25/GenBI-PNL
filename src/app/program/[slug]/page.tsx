import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, MapPin, Users } from "lucide-react";
import { getPublicCmsData } from "@/lib/cms/store";
import { getProgramCoverImage } from "@/lib/time";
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
  const program = data.programs.find((p) => p.slug === slug);
  if (!program) return { title: "Program Tidak Ditemukan" };
  const coverImage = getProgramCoverImage(program);
  return {
    title: program.title,
    description: program.summary,
    openGraph: {
      title: program.title,
      description: program.summary,
      images: coverImage ? [{ url: coverImage }] : undefined,
    },
  };
}

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPublicCmsData();
  const program = data.programs.find((p) => p.slug === slug);
  if (!program) notFound();

  return (
    <PublicShell settings={data.settings}>
      <section className="bg-hero-gradient pt-28 pb-16 text-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/program"
            transitionTypes={["nav-back"]}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-100 hover:text-white mb-5"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Daftar Program
          </Link>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-[#BAE6FD]">
              {program.category}
            </span>
            <span className="rounded-full bg-[#38BDF8]/20 px-3 py-1 text-xs font-semibold text-white">
              {program.divisionName}
            </span>
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight">
            {program.title}
          </h1>
          <div className="mt-5 flex flex-wrap gap-5 text-sm text-blue-100/90">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#38BDF8]" />
              {program.location}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-[#38BDF8]" />
              {formatDateId(program.eventDate)}
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <Users className="h-4 w-4 text-[#F5A800]" />
              {program.impactMetric}
            </span>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="relative aspect-[16/9] overflow-hidden rounded-3xl shadow-xl bg-[#0A1F4D]">
            <Image
              src={getProgramCoverImage(program)}
              alt={program.title}
              fill
              unoptimized
              className="object-cover"
              priority
            />
          </div>

          <div className="rounded-2xl bg-[#F1F5FB] p-6 border border-[#0B4FA3]/10">
            <p className="text-base sm:text-lg font-medium text-[#0A1F4D] text-left sm:text-justify">
              {program.summary}
            </p>
          </div>

          <RichHtmlContent html={program.description} />

          {program.galleryUrls && program.galleryUrls.length > 0 && (
            <div className="space-y-4 pt-4 border-t border-slate-200/80">
              <h2 className="font-heading text-lg sm:text-xl font-bold text-[#0A1F4D]">
                Dokumentasi Program
              </h2>
              <div className="grid grid-cols-4 gap-2 sm:gap-4">
                {program.galleryUrls.map((photoUrl, idx) => (
                  <div
                    key={`${photoUrl}-${idx}`}
                    className="relative aspect-[4/3] sm:aspect-[16/10] overflow-hidden rounded-xl sm:rounded-2xl border border-slate-200 bg-[#0A1F4D] shadow-sm"
                  >
                    <Image
                      src={photoUrl}
                      alt={`${program.title} dokumentasi ${idx + 1}`}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <ShareButtons title={program.title} path={`/program/${program.slug}`} />
            <Link
              href="/kontak"
              className="inline-flex items-center justify-center rounded-full btn-genbi-glow px-6 py-2.5 text-sm font-semibold text-white"
            >
              Ajukan Kolaborasi Program
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

