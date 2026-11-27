import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/cms/auth";
import { getAdminCmsData } from "@/lib/cms/store";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import type { AdminRole } from "@/lib/types";

export async function requireAdminPage(allowedRoles?: AdminRole[]) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  if (allowedRoles && !allowedRoles.includes(admin.role)) {
    redirect("/admin");
  }
  const [data, isSupabase] = await Promise.all([
    getAdminCmsData(),
    isSupabaseSchemaReady(),
  ]);
  return {
    admin,
    data,
    isSupabase,
  };
}

