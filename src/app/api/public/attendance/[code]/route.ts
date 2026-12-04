import { NextResponse } from "next/server";
import { getPublicAttendanceByCode } from "@/lib/cms/attendance-store";

// GET /api/public/attendance/[code]
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const found = await getPublicAttendanceByCode(code);
    if (!found) {
      return NextResponse.json(
        { error: "Sesi absensi tidak ditemukan atau belum dibuka." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      session: found.session,
      availability: found.availability,
      participants: found.participants,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat data absensi." },
      { status: 500 }
    );
  }
}

