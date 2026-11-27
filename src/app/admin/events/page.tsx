import { requireAdminPage } from "@/lib/cms/page-guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { EventsManager } from "@/components/admin/EventsManager";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const { admin, data, isSupabase } = await requireAdminPage(["super_admin", "editor"]);

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Manajemen Agenda"
      subtitle="Atur jadwal kegiatan mendatang, status selesai, dan sorotan countdown beranda."
    >
      <EventsManager initialEvents={data.events} />
    </AdminShell>
  );
}

