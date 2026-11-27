import { requireAdminPage } from "@/lib/cms/page-guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { GalleryManager } from "@/components/admin/GalleryManager";

export const dynamic = "force-dynamic";

export default async function AdminGalleryPage() {
  const { admin, data, isSupabase } = await requireAdminPage(["super_admin", "editor"]);

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Galeri Dokumentasi"
      subtitle="Unggah dan kelompokkan foto kegiatan GenBI PNL."
    >
      <GalleryManager initialItems={data.galleryItems} />
    </AdminShell>
  );
}

