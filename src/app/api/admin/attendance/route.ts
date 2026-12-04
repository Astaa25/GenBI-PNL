import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";
import {
  deleteAdminAttendanceSession,
  getAdminAttendanceSessionsWithStats,
  saveAdminAttendanceSession,
  updateAdminAttendanceStatus,
} from "@/lib/cms/attendance-store";
import {
  adminAttendanceSaveSchema,
  adminAttendanceStatusPatchSchema,
} from "@/lib/validators";

// GET /api/admin/attendance
export async function GET() {
  try {
    await requireAdmin(["super_admin", "editor"]);
    const result = await getAdminAttendanceSessionsWithStats();
    return NextResponse.json({
      data: result.sessions,
      summaries: result.summaries,
      storageMode: result.storageMode,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

async function saveHandler(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const body = await request.json();
    const parsed = adminAttendanceSaveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data sesi absensi tidak valid." },
        { status: 400 }
      );
    }

    const saved = await saveAdminAttendanceSession(parsed.data, admin);
    revalidateSite([
      "/admin",
      "/admin/attendance",
      "/admin/attendance/recap",
      ...(saved.code ? [`/absen/${saved.code}`] : []),
    ]);

    return NextResponse.json(
      { ok: true, data: saved },
      { status: parsed.data.id ? 200 : 201 }
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("Tabel absensi di Supabase belum dibuat")
    ) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return handleApiError(error);
  }
}

export const POST = saveHandler;
export const PUT = saveHandler;

// PATCH /api/admin/attendance — ubah status cepat (draft / published / closed)
export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const body = await request.json();
    const parsed = adminAttendanceStatusPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Status sesi tidak valid." },
        { status: 400 }
      );
    }

    const updated = await updateAdminAttendanceStatus(
      parsed.data.id,
      parsed.data.status,
      admin
    );
    revalidateSite([
      "/admin",
      "/admin/attendance",
      ...(updated.code ? [`/absen/${updated.code}`] : []),
    ]);

    return NextResponse.json({ ok: true, data: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/admin/attendance?id=...
export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "ID sesi absensi wajib disertakan." },
        { status: 400 }
      );
    }

    await deleteAdminAttendanceSession(id, admin);
    revalidateSite(["/admin", "/admin/attendance", "/admin/attendance/recap"]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

