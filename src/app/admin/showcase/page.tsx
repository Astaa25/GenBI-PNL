import { requireAdminPage } from "@/lib/cms/page-guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { ShowcaseManager } from "@/components/admin/ShowcaseManager";

export const dynamic = "force-dynamic";

export default async function AdminShowcasePage() {
  const { admin, data, isSupabase } = await requireAdminPage(["super_admin", "editor"]);

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Prestasi & Testimoni"
      subtitle="Kelola penghargaan komisariat serta kisah inspiratif anggota dan alumni GenBI PNL."
    >
      <ShowcaseManager
        initialAchievements={data.achievements}
        initialTestimonials={data.testimonials}
      />
    </AdminShell>
  );
}

