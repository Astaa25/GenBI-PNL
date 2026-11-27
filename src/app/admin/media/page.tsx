import { requireAdminPage } from "@/lib/cms/page-guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { MediaManager } from "@/components/admin/MediaManager";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const { admin, data, isSupabase } = await requireAdminPage();

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Pustaka Media"
      subtitle="Unggah dan kelola gambar untuk berita, program, galeri, serta logo mitra resmi."
    >
      <MediaManager initialAssets={data.mediaAssets} />
    </AdminShell>
  );
}

