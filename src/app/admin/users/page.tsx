import { requireAdminPage } from "@/lib/cms/page-guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { UsersManager } from "@/components/admin/UsersManager";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const { admin, data, isSupabase } = await requireAdminPage(["super_admin"]);
  const safeProfiles = data.profiles.map((p) => {
    const clean = { ...p };
    delete clean.localPasswordHash;
    return clean;
  });

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Pengguna Admin & Hak Akses"
      subtitle="Kelola dan tambahkan akun pengurus BPH (Super Admin) maupun Divisi Pubsos (Editor)."
    >
      <UsersManager
        initialProfiles={safeProfiles}
        currentAdminId={admin.id}
        isSupabase={isSupabase}
      />
    </AdminShell>
  );
}

