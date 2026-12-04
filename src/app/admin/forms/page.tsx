import { requireAdminPage } from "@/lib/cms/page-guard";
import { getAdminFormsWithCounts } from "@/lib/cms/form-store";
import { AdminShell } from "@/components/admin/AdminShell";
import { FormsManager } from "@/components/admin/FormsManager";

export const dynamic = "force-dynamic";

export default async function AdminFormsPage() {
  const { admin, isSupabase } = await requireAdminPage(["super_admin"]);
  const formsData = await getAdminFormsWithCounts();

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Formulir"
      subtitle="Buat formulir mandiri dengan kode unik, kelola respons, lihat grafik analisis, dan ekspor ke Excel."
    >
      <FormsManager
        initialForms={formsData.forms}
        responseCounts={formsData.responseCounts}
        storageMode={formsData.storageMode}
      />
    </AdminShell>
  );
}
