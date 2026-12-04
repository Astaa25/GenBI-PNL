import { NextResponse } from "next/server";
import { getClientIp, revalidateSite } from "@/lib/cms/api-helpers";
import { hashDeviceFingerprint } from "@/lib/cms/crypto-hash";
import { submitPublicAttendanceAtomic } from "@/lib/cms/attendance-store";
import { checkRateLimit } from "@/lib/rate-limit";
import { publicAttendanceSubmitSchema } from "@/lib/validators";

// POST /api/public/attendance — kirim / ubah absensi cepat
export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const ua = request.headers.get("user-agent") || "";
    const body = await request.json();

    const parsed = publicAttendanceSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data absensi tidak valid." },
        { status: 400 }
      );
    }

    const rate = checkRateLimit(
      `att-submit:${ip}:${parsed.data.sessionId}`,
      30,
      10 * 60 * 1000
    );
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak pengiriman absensi. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        },
        { status: 429 }
      );
    }

    const deviceHash = hashDeviceFingerprint(ip, ua);
    const result = await submitPublicAttendanceAtomic({
      sessionId: parsed.data.sessionId,
      participantKey: parsed.data.participantKey,
      status: parsed.data.status,
      notes: parsed.data.notes,
      proofUrl: parsed.data.proofUrl,
      pin: parsed.data.pin,
      deviceHash,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    revalidateSite([
      "/admin",
      "/admin/attendance",
      `/admin/attendance/${parsed.data.sessionId}`,
    ]);

    return NextResponse.json({
      ok: true,
      updated: result.updated,
      participantName: result.participantName,
      status: result.status,
      isLate: result.isLate,
      recordedAt: result.recordedAt,
      sessionTitle: result.sessionTitle,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal mencatat absensi." },
      { status: 500 }
    );
  }
}

