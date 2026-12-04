import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { handleApiError } from "@/lib/cms/api-helpers";
import {
  getCrossSessionAttendanceRecap,
  recordAttendanceExportAudit,
} from "@/lib/cms/attendance-store";
import { generateCrossSessionRecapExcel } from "@/lib/attendance-export";

// GET /api/admin/attendance/recap/export?from=...&to=...&sessionIds=a,b
export async function GET(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const { searchParams } = new URL(request.url);
    const fromDate = searchParams.get("from") || undefined;
    const toDate = searchParams.get("to") || undefined;
    const sessionIdsParam = searchParams.get("sessionIds");
    const sessionIds = sessionIdsParam
      ? sessionIdsParam.split(",").map((s) => s.trim()).filter(Boolean)
      : undefined;

    const { sessions, membersRecap } = await getCrossSessionAttendanceRecap({
      fromDate,
      toDate,
      sessionIds,
    });

    await recordAttendanceExportAudit(
      `Rekap Lintas Sesi (${sessions.length} sesi)`,
      "recap",
      "xlsx",
      admin
    );

    const { buffer, filename } = await generateCrossSessionRecapExcel(
      sessions,
      membersRecap
    );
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

