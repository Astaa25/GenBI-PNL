import type { MetadataRoute } from "next";
import { getPublicCmsData } from "@/lib/cms/store";
import { slugify } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const staticRoutes = [
    "",
    "/tentang",
    "/pengurus",
    "/program",
    "/agenda",
    "/berita",
    "/literasi",
    "/rekrutmen",
    "/galeri",
    "/prestasi",
    "/maskot",
    "/kontak",
    "/form",
    "/vote",
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));

  try {
    const data = await getPublicCmsData();
    for (const post of data.posts) {
      entries.push({
        url: `${baseUrl}/berita/${post.slug}`,
        lastModified: new Date(post.updatedAt || post.createdAt),
      });
    }
    for (const program of data.programs) {
      entries.push({
        url: `${baseUrl}/program/${program.slug}`,
        lastModified: new Date(),
      });
    }
    for (const album of data.galleryItems) {
      entries.push({
        url: `${baseUrl}/galeri/${album.slug || slugify(album.title)}`,
        lastModified: new Date(),
      });
    }
  } catch {
    // ignore dynamic entries during build without store
  }

  return entries;
}

