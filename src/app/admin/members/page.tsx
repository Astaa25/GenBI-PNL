import { requireAdminPage } from "@/lib/cms/page-guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { MembersManager } from "@/components/admin/MembersManager";

export const dynamic = "force-dynamic";

export default async function AdminMembersPage() {
  const { admin, data, isSupabase } = await requireAdminPage(["super_admin", "editor"]);

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Struktur Pengurus & Periode"
      subtitle="Kelola foto pengurus, jabatan per divisi, periode aktif (2025-2026), Coming Soon, serta status Demisioner."
    >
      <MembersManager
        initialMembers={data.members}
        divisions={data.divisions}
        initialPages={data.settings.pages}
      />
    </AdminShell>
  );
}
