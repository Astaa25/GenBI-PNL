import { requireAdminPage } from "@/lib/cms/page-guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { LiteracyManager } from "@/components/admin/LiteracyManager";

export const dynamic = "force-dynamic";

export default async function AdminLiteracyPage() {
  const { admin, data, isSupabase } = await requireAdminPage(["super_admin", "editor"]);

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Pojok Literasi Keuangan"
      subtitle="Kelola artikel edukasi QRIS, Rupiah Digital, Cinta Bangga Paham Rupiah, inflasi, dan ekonomi syariah."
    >
      <LiteracyManager initialArticles={data.literacyArticles} />
    </AdminShell>
  );
}

