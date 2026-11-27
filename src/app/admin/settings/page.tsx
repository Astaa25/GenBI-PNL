import { requireAdminPage } from "@/lib/cms/page-guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { SettingsManager } from "@/components/admin/SettingsManager";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const { admin, data, isSupabase } = await requireAdminPage(["super_admin", "editor"]);

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Pengaturan Logo & Seluruh Teks Website"
      subtitle="Unggah/ubah logo resmi PNL, Bank Indonesia, GenBI PNL, maskot, serta sunting seluruh teks halaman website secara langsung."
    >
      <SettingsManager
        initialSettings={data.settings}
        initialDivisions={data.divisions}
      />
    </AdminShell>
  );
}
