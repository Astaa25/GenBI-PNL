import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { handleApiError } from "@/lib/cms/api-helpers";
import {
  getAdminAttendanceSessionDetail,
  recordAttendanceExportAudit,
} from "@/lib/cms/attendance-store";
import {
  generateAttendanceCsv,
  generateAttendanceExcelWorkbook,
} from "@/lib/attendance-export";

// GET /api/admin/attendance/[id]/export?format=xlsx|csv
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") === "csv" ? "csv" : "xlsx";

    const detail = await getAdminAttendanceSessionDetail(id);
    if (!detail.session || !detail.summary) {
      return NextResponse.json(
        { error: "Sesi absensi tidak ditemukan." },
        { status: 404 }
      );
    }

    await recordAttendanceExportAudit(detail.session.title, id, format, admin);

    if (format === "csv") {
      const { csv, filename } = generateAttendanceCsv(
        detail.session,
        detail.summary
      );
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

    const { buffer, filename } = await generateAttendanceExcelWorkbook(
      detail.session,
      detail.summary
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

