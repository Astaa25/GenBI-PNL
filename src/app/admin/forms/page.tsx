import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/cms/auth";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import { readLocalDatabase } from "@/lib/cms/local-store";
import { AdminShell } from "@/components/admin/AdminShell";
import { FormsManager } from "@/components/admin/FormsManager";

export const dynamic = "force-dynamic";

export default async function AdminFormsPage() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const [db, isSupabase] = await Promise.all([
    readLocalDatabase(),
    isSupabaseSchemaReady(),
  ]);

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Formulir Dinamis"
      subtitle="Kelola formulir yang dapat diisi oleh pengunjung website, mirip Google Forms."
    >
      <FormsManager initialForms={db.forms ?? []} />
    </AdminShell>
  );
}

