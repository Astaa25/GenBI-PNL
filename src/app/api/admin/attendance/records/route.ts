import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";
import {
  deleteAdminAttendanceRecord,
  getAdminAttendanceSessionDetail,
  markRemainingBelumAsAlpa,
  upsertAdminAttendanceRecord,
} from "@/lib/cms/attendance-store";
import {
  adminAttendanceBulkAlpaSchema,
  adminAttendanceManualRecordSchema,
} from "@/lib/validators";

async function upsertHandler(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const body = await request.json();
    const parsed = adminAttendanceManualRecordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data absensi manual tidak valid." },
        { status: 400 }
      );
    }

    await upsertAdminAttendanceRecord(parsed.data, admin);
    const detail = await getAdminAttendanceSessionDetail(parsed.data.sessionId);

    revalidateSite([
      "/admin/attendance",
      `/admin/attendance/${parsed.data.sessionId}`,
      "/admin/attendance/recap",
    ]);

    return NextResponse.json({
      ok: true,
      records: detail.records,
      summary: detail.summary
        ? {
            ...detail.summary,
            sharedDeviceWarnings: Object.fromEntries(
              detail.summary.sharedDeviceWarnings
            ),
          }
        : null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export const POST = upsertHandler;
export const PUT = upsertHandler;

// PATCH /api/admin/attendance/records — tandai semua peserta Belum Absen sebagai Alpa
export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const body = await request.json();
    const parsed = adminAttendanceBulkAlpaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "ID sesi tidak valid." },
        { status: 400 }
      );
    }

    const count = await markRemainingBelumAsAlpa(parsed.data.sessionId, admin);
    const detail = await getAdminAttendanceSessionDetail(parsed.data.sessionId);

    revalidateSite([
      "/admin/attendance",
      `/admin/attendance/${parsed.data.sessionId}`,
      "/admin/attendance/recap",
    ]);

    return NextResponse.json({
      ok: true,
      markedCount: count,
      records: detail.records,
      summary: detail.summary
        ? {
            ...detail.summary,
            sharedDeviceWarnings: Object.fromEntries(
              detail.summary.sharedDeviceWarnings
            ),
          }
        : null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/admin/attendance/records?sessionId=...&recordId=...
export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("sessionId");
    const recordId = searchParams.get("recordId");
    if (!sessionId || !recordId) {
      return NextResponse.json(
        { error: "sessionId dan recordId wajib disertakan." },
        { status: 400 }
      );
    }

    await deleteAdminAttendanceRecord(sessionId, recordId, admin);
    const detail = await getAdminAttendanceSessionDetail(sessionId);

    revalidateSite([
      "/admin/attendance",
      `/admin/attendance/${sessionId}`,
      "/admin/attendance/recap",
    ]);

    return NextResponse.json({
      ok: true,
      records: detail.records,
      summary: detail.summary
        ? {
            ...detail.summary,
            sharedDeviceWarnings: Object.fromEntries(
              detail.summary.sharedDeviceWarnings
            ),
          }
        : null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

