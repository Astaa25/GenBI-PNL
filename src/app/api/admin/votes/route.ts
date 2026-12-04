import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";
import {
  deleteAdminVote,
  getAdminVotesWithCounts,
  saveAdminVote,
  updateAdminVoteStatus,
} from "@/lib/cms/vote-store";
import {
  adminVoteSaveSchema,
  adminVoteStatusPatchSchema,
} from "@/lib/validators";

// GET /api/admin/votes — HANYA super_admin (BPH)
export async function GET() {
  try {
    await requireAdmin(["super_admin"]);
    const result = await getAdminVotesWithCounts();
    return NextResponse.json({
      data: result.votes,
      validCounts: result.validCounts,
      flaggedCounts: result.flaggedCounts,
      storageMode: result.storageMode,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

async function saveHandler(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin"]);
    const body = await request.json();
    const parsed = adminVoteSaveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data voting tidak valid." },
        { status: 400 }
      );
    }

    const saved = await saveAdminVote(parsed.data, admin);
    revalidateSite([
      "/vote",
      "/admin",
      "/admin/votes",
      ...(saved.code ? [`/vote/${saved.code}`] : []),
    ]);

    return NextResponse.json(
      { ok: true, data: saved },
      { status: parsed.data.id ? 200 : 201 }
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("Tabel voting di Supabase belum dibuat")
    ) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return handleApiError(error);
  }
}

export const POST = saveHandler;
export const PUT = saveHandler;

// PATCH /api/admin/votes — ubah status cepat (draft / published / closed)
export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin"]);
    const body = await request.json();
    const parsed = adminVoteStatusPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Status voting tidak valid." },
        { status: 400 }
      );
    }

    const updated = await updateAdminVoteStatus(
      parsed.data.id,
      parsed.data.status,
      admin
    );
    revalidateSite([
      "/vote",
      "/admin",
      "/admin/votes",
      ...(updated.code ? [`/vote/${updated.code}`] : []),
    ]);

    return NextResponse.json({ ok: true, data: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/admin/votes?id=...
export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "ID sesi voting wajib disertakan." },
        { status: 400 }
      );
    }

    await deleteAdminVote(id, admin);
    revalidateSite(["/vote", "/admin", "/admin/votes"]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

