import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/cms/page-guard";
import { getAdminFormResponses } from "@/lib/cms/form-store";
import { AdminShell } from "@/components/admin/AdminShell";
import { FormResponsesAnalytics } from "@/components/admin/FormResponsesAnalytics";

export const dynamic = "force-dynamic";

export default async function AdminFormResponsesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { admin, isSupabase } = await requireAdminPage(["super_admin"]);
  const { id } = await params;
  const { form, responses } = await getAdminFormResponses(id);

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

