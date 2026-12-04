import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";
import {
  getAdminVoteResults,
  mutateAdminVoteResponses,
} from "@/lib/cms/vote-store";

// GET /api/admin/votes/responses?voteId=... — HANYA super_admin
export async function GET(request: Request) {
  try {
    await requireAdmin(["super_admin"]);
    const { searchParams } = new URL(request.url);
    const voteId = searchParams.get("voteId");
    if (!voteId) {
      return NextResponse.json(
        { error: "Parameter voteId wajib disertakan." },
        { status: 400 }
      );
    }

    const { vote, responses, results } = await getAdminVoteResults(voteId);
    if (!vote) {
      return NextResponse.json(
        { error: "Sesi voting tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ vote, responses, results });
  } catch (error) {
    return handleApiError(error);
  }
}

// PATCH /api/admin/votes/responses — hapus sementara (remove), pulihkan (restore), atau hapus permanen (satuan & massal)
export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin"]);
    const body = (await request.json()) as {
      voteId?: string;
      responseIds?: string[];
      action?: "remove" | "restore" | "permanent_delete";
    };

    if (
      !body.voteId ||
      !Array.isArray(body.responseIds) ||
      body.responseIds.length === 0 ||
      !body.action ||
      !["remove", "restore", "permanent_delete"].includes(body.action)
    ) {
      return NextResponse.json(
        { error: "Parameter voteId, responseIds, dan action tidak valid." },
        { status: 400 }
      );
    }

    await mutateAdminVoteResponses(
      {
        voteId: body.voteId,
        responseIds: body.responseIds,
        action: body.action,
      },
      admin
    );

    const updated = await getAdminVoteResults(body.voteId);
    revalidateSite([
      "/vote",
      "/admin/votes",
      `/admin/votes/${body.voteId}/results`,
    ]);

    return NextResponse.json({
      ok: true,
      responses: updated.responses,
      results: updated.results,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/admin/votes/responses?voteId=...&responseId=...&mode=remove|permanent_delete
export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin"]);
    const { searchParams } = new URL(request.url);
    const voteId = searchParams.get("voteId");
    const responseId = searchParams.get("responseId");
    const mode =
      searchParams.get("mode") === "permanent" ? "permanent_delete" : "remove";

    if (!voteId || !responseId) {
      return NextResponse.json(
        { error: "voteId dan responseId wajib disertakan." },
        { status: 400 }
      );
    }

    await mutateAdminVoteResponses(
      { voteId, responseIds: [responseId], action: mode },
      admin
    );
    const updated = await getAdminVoteResults(voteId);
    revalidateSite([
      "/vote",
      "/admin/votes",
      `/admin/votes/${voteId}/results`,
    ]);

    return NextResponse.json({
      ok: true,
      responses: updated.responses,
      results: updated.results,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

