import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/cms/page-guard";
import {
  getActivePeriodParticipants,
  getAdminAttendanceSessionDetail,
} from "@/lib/cms/attendance-store";
import { AdminShell } from "@/components/admin/AdminShell";
import { AttendanceLiveDetail } from "@/components/admin/AttendanceLiveDetail";

export const dynamic = "force-dynamic";

export default async function AdminAttendanceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { admin, isSupabase } = await requireAdminPage(["super_admin", "editor"]);
  const { id } = await params;

  const [detail, activeMembers] = await Promise.all([
    getAdminAttendanceSessionDetail(id),
    getActivePeriodParticipants(),
  ]);
  if (!detail.session) notFound();

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title={`Rekap Live: ${detail.session.title}`}
      subtitle="Pantau daftar Hadir, Izin, Sakit, Belum Absen secara real-time, edit manual, dan ekspor laporan."
    >
      <AttendanceLiveDetail
        initialSession={detail.session}
        initialParticipants={detail.participants}
        initialRecords={detail.records}
        activeMembers={activeMembers}
        isSuperAdmin={admin.role === "super_admin"}
        isSupabase={isSupabase}
      />
    </AdminShell>
  );
}

