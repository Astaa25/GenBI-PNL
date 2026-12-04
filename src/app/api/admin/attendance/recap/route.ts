import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";
import {
  applySuperAdminRecapSessionUpdates,
  getCrossSessionAttendanceRecap,
} from "@/lib/cms/attendance-store";
import { adminAttendanceRecapBatchSchema } from "@/lib/validators";

function parseRecapFilters(searchParams: URLSearchParams) {
  const fromDate = searchParams.get("from") || undefined;
  const toDate = searchParams.get("to") || undefined;
  const sessionIdsParam = searchParams.get("sessionIds");
  const sessionIds = sessionIdsParam
    ? sessionIdsParam.split(",").map((s) => s.trim()).filter(Boolean)
    : undefined;
  return { fromDate, toDate, sessionIds };
}

// GET /api/admin/attendance/recap?from=...&to=...&sessionIds=...
export async function GET(request: Request) {
  try {
    await requireAdmin(["super_admin", "editor"]);
    const { searchParams } = new URL(request.url);
    const data = await getCrossSessionAttendanceRecap(
      parseRecapFilters(searchParams)
    );
    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error);
  }
}

// POST / PATCH /api/admin/attendance/recap — khusus Super Admin (BPH) isi manual daftar anggota & keterangan
async function saveRecapHandler(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin"]);
    const body = await request.json();
    const parsed = adminAttendanceRecapBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Data pembaruan rekap absensi tidak valid.",
        },
        { status: 400 }
      );
    }

    const updatedCount = await applySuperAdminRecapSessionUpdates(
      parsed.data,
      admin
    );

    revalidateSite([
      "/admin",
      "/admin/attendance",
      `/admin/attendance/${parsed.data.sessionId}`,
      "/admin/attendance/recap",
    ]);

    const { searchParams } = new URL(request.url);
    const nextRecap = await getCrossSessionAttendanceRecap(
      parseRecapFilters(searchParams)
    );

    return NextResponse.json({
      ok: true,
      updatedCount,
      ...nextRecap,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export const POST = saveRecapHandler;
export const PATCH = saveRecapHandler;

