import { requireAdminPage } from "@/lib/cms/page-guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { ProgramsManager } from "@/components/admin/ProgramsManager";

export const dynamic = "force-dynamic";

export default async function AdminProgramsPage() {
  const { admin, data, isSupabase } = await requireAdminPage(["super_admin", "editor"]);

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Program & Kegiatan"
      subtitle="Kelola daftar program kerja, lokasi, jumlah peserta, dan indikator dampak."
    >
      <ProgramsManager
        initialPrograms={data.programs}
        divisions={data.divisions.map((d) => d.name)}
      />
    </AdminShell>
  );
}

