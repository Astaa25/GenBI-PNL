import { requireAdminPage } from "@/lib/cms/page-guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatDateTimeId, getRoleLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";

const RESTRICTED_ENTITY_TYPES = new Set(["vote", "form", "attendance"]);

export default async function AdminAuditLogsPage() {
  const { admin, data, isSupabase } = await requireAdminPage();
  const visibleLogs =
    admin.role === "super_admin"
      ? data.auditLogs
      : data.auditLogs.filter((l) => !RESTRICTED_ENTITY_TYPES.has(l.entityType));

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Riwayat Perubahan (Audit Log)"
      subtitle="Catatan transparan siapa mengubah apa dan kapan di dalam panel admin."
    >
      <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F1F5FB] text-xs font-bold uppercase text-[#0A1F4D]">
              <tr>
                <th className="px-5 py-3.5">Waktu</th>
                <th className="px-5 py-3.5">Pengurus</th>
                <th className="px-5 py-3.5">Aksi</th>
                <th className="px-5 py-3.5">Ringkasan Perubahan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                    {formatDateTimeId(log.createdAt)}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#0A1F4D] text-xs">{log.actorName}</p>
                    <p className="text-[11px] text-slate-500">{getRoleLabel(log.actorRole)}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="rounded-full bg-[#F1F5FB] px-2.5 py-0.5 text-[11px] font-bold text-[#0B4FA3]">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs sm:text-sm text-slate-700">
                    {log.summary}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}

