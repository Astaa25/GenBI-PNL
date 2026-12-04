import crypto from "node:crypto";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getPublicVoteByCode } from "@/lib/cms/vote-store";
import { PublicVoteView } from "@/components/public/PublicVoteView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ kode: string }>;
}): Promise<Metadata> {
  const { kode } = await params;
  const found = await getPublicVoteByCode(kode);
  return {
    title: found
      ? `${found.vote.title} — Voting GenBI PNL`
      : "Voting Tidak Ditemukan — GenBI PNL",
    description:
      found?.vote.description ||
      "Halaman pemungutan suara resmi GenBI Komisariat Politeknik Negeri Lhokseumawe.",
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function PublicVoteSlugPage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  const cookieStore = await cookies();
  const responderToken = cookieStore.get("genbi_vote_responder")?.value;

  const found = await getPublicVoteByCode(kode, responderToken);
  if (!found) notFound();

  const shuffleSeed = crypto.randomInt(1, 2147483647);

  return (
    <PublicVoteView
      vote={found.vote}
      availability={found.availability}
      memberSuggestions={found.memberSuggestions}
      shuffleSeed={shuffleSeed}
    />
  );
}

