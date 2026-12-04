import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/cms/page-guard";
import { getAdminVoteResults } from "@/lib/cms/vote-store";
import { AdminShell } from "@/components/admin/AdminShell";
import { VoteResultsAnalytics } from "@/components/admin/VoteResultsAnalytics";

export const dynamic = "force-dynamic";

export default async function AdminVoteResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // HANYA Super Admin (BPH) yang dapat melihat hasil voting
  const { admin, isSupabase } = await requireAdminPage(["super_admin"]);
  const { id } = await params;

  const { vote, responses } = await getAdminVoteResults(id);
  if (!vote) notFound();

  return (
    <AdminShell
      admin={admin}
      isSupabase={isSupabase}
      title={`Hasil Voting: ${vote.title}`}
      subtitle="Rekapitulasi suara rahasia, visualisasi grafik, deteksi anomali, moderasi suara palsu, dan ekspor Excel/CSV."
    >
      <VoteResultsAnalytics initialVote={vote} initialResponses={responses} />
    </AdminShell>
  );
}

