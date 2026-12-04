import { requireAdminPage } from "@/lib/cms/page-guard";
import { getAdminVotesWithCounts } from "@/lib/cms/vote-store";
import { AdminShell } from "@/components/admin/AdminShell";
import { VotesManager } from "@/components/admin/VotesManager";

export const dynamic = "force-dynamic";

export default async function AdminVotesPage() {
  // HANYA Super Admin (BPH) yang berhak mengelola & melihat sistem voting
  const { admin, isSupabase } = await requireAdminPage(["super_admin"]);
  const votesData = await getAdminVotesWithCounts();

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title="Voting Rahasia"
      subtitle="Buat pemilihan ketua, program, atau jajak pendapat dengan kode unik. Hasil hanya terlihat oleh Super Admin (BPH)."
    >
      <VotesManager
        initialVotes={votesData.votes}
        validCounts={votesData.validCounts}
        flaggedCounts={votesData.flaggedCounts}
        storageMode={votesData.storageMode}
      />
    </AdminShell>
  );
}

