import { requireAdminPage } from "@/lib/cms/page-guard";
import { AdminShell } from "@/components/admin/AdminShell";
import { PostsManager } from "@/components/admin/PostsManager";

export const dynamic = "force-dynamic";

export default async function AdminPostsPage() {
  const { admin, data, isSupabase } = await requireAdminPage();

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Berita & Artikel"
      subtitle="Kelola artikel publikasi, jadwal terbit, dan pratinjau langsung oleh tim BPH & Pubsos."
    >
      <PostsManager
        initialPosts={data.posts}
        authorName={admin.fullName}
      />
    </AdminShell>
  );
}

