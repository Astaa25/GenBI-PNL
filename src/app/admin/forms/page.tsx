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

  const responseCounts: Record<string, number> = {};
  for (const r of db.formResponses ?? []) {
    responseCounts[r.formId] = (responseCounts[r.formId] ?? 0) + 1;
  }

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Formulir"
      subtitle="Buat dan kelola formulir online untuk pendataan, pendaftaran, atau survei pengunjung website."
    >
      <FormsManager initialForms={db.forms ?? []} responseCounts={responseCounts} />
    </AdminShell>
  );
}

