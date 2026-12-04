import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { handleApiError } from "@/lib/cms/api-helpers";
import { getAdminAttendanceSessionDetail } from "@/lib/cms/attendance-store";

// GET /api/admin/attendance/[id] — polling live rekap kehadiran
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(["super_admin", "editor"]);
    const { id } = await params;
    const detail = await getAdminAttendanceSessionDetail(id);
    if (!detail.session || !detail.summary) {
      return NextResponse.json(
        { error: "Sesi absensi tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      session: detail.session,
      participants: detail.participants,
      records: detail.records,
      summary: {
        ...detail.summary,
        sharedDeviceWarnings: Object.fromEntries(detail.summary.sharedDeviceWarnings),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

