import { requireAdminPage } from "@/lib/cms/page-guard";
import { getAdminAttendanceSessionsWithStats } from "@/lib/cms/attendance-store";
import { AdminShell } from "@/components/admin/AdminShell";
import { AttendanceManager } from "@/components/admin/AttendanceManager";

export const dynamic = "force-dynamic";

export default async function AdminAttendancePage() {
  const { admin, data, isSupabase } = await requireAdminPage([
    "super_admin",
    "editor",
  ]);
  const attData = await getAdminAttendanceSessionsWithStats();

  const activePeriod =
    data.settings.pages.pengurus.memberPeriods.find((p) => p.status === "active")
      ?.period ?? "2025-2026";
  const activeMemberCount = data.members.filter(
    (m) => m.isPublished && m.cohortPeriod === activePeriod
  ).length;
  const nonBphDivisions = data.divisions;

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Absensi Cepat"
      subtitle="Buat sesi absensi rapat/kegiatan dengan QR proyektor, pantau kehadiran live, salin rekap WhatsApp, dan ekspor Excel."
    >
      <AttendanceManager
        initialSessions={attData.sessions}
        initialSummaries={attData.summaries}
        divisions={nonBphDivisions}
        activeMemberCount={activeMemberCount}
        storageMode={attData.storageMode}
      />
    </AdminShell>
  );
}

