import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getPublicVoteByCode } from "@/lib/cms/vote-store";

// GET /api/public/votes/[code] — hanya metadata aman & daftar opsi (TANPA hasil suara)
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const cookieStore = await cookies();
    const responderToken = cookieStore.get("genbi_vote_responder")?.value;

    const found = await getPublicVoteByCode(code, responderToken);
    if (!found) {
      return NextResponse.json(
        { error: "Sesi voting tidak ditemukan atau belum dipublikasikan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      data: found.vote,
      availability: found.availability,
      memberSuggestions: found.memberSuggestions,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat sesi voting." },
      { status: 500 }
    );
  }
}

