import { requireAdminPage } from "@/lib/cms/page-guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { MessagesManager } from "@/components/admin/MessagesManager";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  const { admin, data, isSupabase } = await requireAdminPage(["super_admin", "editor"]);

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Pesan Masuk & Aspirasi"
      subtitle="Tinjau aspirasi mahasiswa, pertanyaan beasiswa, ajakan kolaborasi, dan ekspor ke CSV."
    >
      <MessagesManager initialMessages={data.messages} />
    </AdminShell>
  );
}

