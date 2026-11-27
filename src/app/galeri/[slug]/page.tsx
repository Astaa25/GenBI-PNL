import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Images, MapPin } from "lucide-react";
import { getPublicCmsData } from "@/lib/cms/store";
import { formatDateId, slugify } from "@/lib/utils";
import { PublicShell } from "@/components/public/PublicShell";
import { AlbumPhotoGrid } from "@/components/public/GalleryAlbumDetail";
import { ShareButtons } from "@/components/ui/ShareButtons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicCmsData();
  const album = data.galleryItems.find(
    (g) => (g.slug || slugify(g.title)) === slug
  );
  if (!album) return { title: "Album Tidak Ditemukan" };
  return {
    title: album.title,
    description: album.caption,
    openGraph: {
      title: album.title,
      description: album.caption,
      images: [{ url: album.mediaUrl }],
    },
  };
}

export default async function GaleriAlbumPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPublicCmsData();
  const album = data.galleryItems.find(
    (g) => (g.slug || slugify(g.title)) === slug
  );
  if (!album) notFound();

  const photos =
    album.photos && album.photos.length > 0
      ? album.photos
      : [
          {
            id: `${album.id}-cover`,
            url: album.mediaUrl,
            caption: album.caption,
            mediaType: album.mediaType,
          },
        ];

  return (
    <PublicShell settings={data.settings}>
      <section className="bg-hero-gradient pt-28 pb-16 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/galeri"
            transitionTypes={["nav-back"]}
            className="tap-scale inline-flex items-center gap-1.5 text-xs font-semibold text-blue-100 hover:text-white mb-5"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Semua Album Galeri
          </Link>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-[#BAE6FD]">
              {album.activityName}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8]/20 px-3 py-1 text-xs font-semibold text-white">
              <Images className="h-3.5 w-3.5" />
              {photos.length} Dokumentasi
            </span>
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight">
            {album.title}
          </h1>
          <p className="mt-3 max-w-3xl text-sm sm:text-base text-blue-100/90 leading-relaxed">
            {album.caption}
          </p>
          <div className="mt-5 flex flex-wrap gap-5 text-xs sm:text-sm text-blue-100/90">
            {album.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#38BDF8]" />
                {album.location}
              </span>
            )}
            {album.capturedDate && (
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[#38BDF8]" />
                {formatDateId(album.capturedDate)}
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-16 bg-[#F1F5FB]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
          <AlbumPhotoGrid photos={photos} albumTitle={album.title} />

          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <ShareButtons
              title={album.title}
              path={`/galeri/${album.slug || slugify(album.title)}`}
            />
            <Link
              href="/galeri"
              className="tap-scale inline-flex items-center justify-center rounded-full border border-[#0B4FA3]/25 bg-white px-6 py-2.5 text-sm font-semibold text-[#0B4FA3] hover:bg-[#0B4FA3] hover:text-white transition-colors"
            >
              Lihat Album Lainnya
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

