import { requireAdminPage } from "@/lib/cms/page-guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { SettingsManager } from "@/components/admin/SettingsManager";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ admin, data, isSupabase }, resolvedParams] = await Promise.all([
    requireAdminPage(["super_admin", "editor"]),
    searchParams,
  ]);

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Pengaturan Logo & Seluruh Teks Website"
      subtitle="Unggah/ubah logo resmi PNL, Bank Indonesia, GenBI PNL, maskot, kontak, footer, serta sunting seluruh teks halaman website secara langsung."
    >
      <SettingsManager
        initialSettings={data.settings}
        initialDivisions={data.divisions}
        initialTab={resolvedParams?.tab}
      />
    </AdminShell>
  );
}
