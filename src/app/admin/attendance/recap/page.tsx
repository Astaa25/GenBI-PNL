import { requireAdminPage } from "@/lib/cms/page-guard";
import { getCrossSessionAttendanceRecap } from "@/lib/cms/attendance-store";
import { AdminShell } from "@/components/admin/AdminShell";
import { AttendanceRecapView } from "@/components/admin/AttendanceRecapView";

export const dynamic = "force-dynamic";

export default async function AdminAttendanceRecapPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; sessionIds?: string }>;
}) {
  const { admin, isSupabase } = await requireAdminPage(["super_admin", "editor"]);
  const { from, to, sessionIds } = await searchParams;
  const parsedSessionIds = sessionIds
    ? sessionIds
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;

  const { sessions, membersRecap, activeMembers } =
    await getCrossSessionAttendanceRecap({
      fromDate: from || undefined,
      toDate: to || undefined,
      sessionIds: parsedSessionIds,
    });

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Rekap Kehadiran Lintas Sesi"
      subtitle="Akumulasi persentase kehadiran seluruh anggota lintas rapat dan kegiatan GenBI PNL."
    >
      <AttendanceRecapView
        initialSessions={sessions}
        initialRecap={membersRecap}
        activeMembers={activeMembers}
        isSuperAdmin={admin.role === "super_admin"}
        initialFrom={from}
        initialTo={to}
        initialSessionIds={parsedSessionIds}
      />
    </AdminShell>
  );
}

