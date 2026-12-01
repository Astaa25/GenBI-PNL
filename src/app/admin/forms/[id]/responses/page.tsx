import { notFound, redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/cms/auth";
import { getAdminFormResponses } from "@/lib/cms/form-store";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import { AdminShell } from "@/components/admin/AdminShell";
import { FormResponsesAnalytics } from "@/components/admin/FormResponsesAnalytics";

export const dynamic = "force-dynamic";

export default async function AdminFormResponsesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  const { id } = await params;
  const [{ form, responses }, isSupabase] = await Promise.all([
    getAdminFormResponses(id),
    isSupabaseSchemaReady(),
  ]);

  if (!form) notFound();

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title={`Hasil Formulir: ${form.title}`}
      subtitle="Analisis statistik jawaban, grafik distribusi, detail responden, dan ekspor file Excel (.xlsx)."
    >
      <FormResponsesAnalytics form={form} initialResponses={responses} />
    </AdminShell>
  );
}

