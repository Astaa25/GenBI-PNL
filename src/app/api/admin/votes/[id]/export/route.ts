import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { handleApiError } from "@/lib/cms/api-helpers";
import {
  getAdminVoteResults,
  recordVoteExportAudit,
} from "@/lib/cms/vote-store";
import { generateVoteCsv, generateVoteExcelWorkbook } from "@/lib/vote-export";

// GET /api/admin/votes/[id]/export?format=xlsx|csv — HANYA super_admin
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(["super_admin"]);
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") === "csv" ? "csv" : "xlsx";

    const { vote, responses } = await getAdminVoteResults(id);
    if (!vote) {
      return NextResponse.json(
        { error: "Sesi voting tidak ditemukan." },
        { status: 404 }
      );
    }

    await recordVoteExportAudit(vote, format, admin);

    if (format === "csv") {
      const { csv, filename } = generateVoteCsv(vote, responses);
      const encoded = encodeURIComponent(filename);
      const asciiFallback = filename.replace(/[^\x20-\x7E]/g, "_");
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`,
          "Cache-Control": "no-store",
        },
      });
    }

    const { buffer, filename } = await generateVoteExcelWorkbook(vote, responses);
    const encoded = encodeURIComponent(filename);
    const asciiFallback = filename.replace(/[^\x20-\x7E]/g, "_");

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

