import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/cms/auth";
import { getAdminFormsWithCounts } from "@/lib/cms/form-store";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import { AdminShell } from "@/components/admin/AdminShell";
import { FormsManager } from "@/components/admin/FormsManager";

export const dynamic = "force-dynamic";

export default async function AdminFormsPage() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const [formsData, isSupabase] = await Promise.all([
    getAdminFormsWithCounts(),
    isSupabaseSchemaReady(),
  ]);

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
