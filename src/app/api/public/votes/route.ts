import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getClientIp, revalidateSite } from "@/lib/cms/api-helpers";
import { hashDeviceFingerprint } from "@/lib/cms/crypto-hash";
import {
  getPublicVotesCatalog,
  submitPublicVoteAtomic,
} from "@/lib/cms/vote-store";
import { checkRateLimit } from "@/lib/rate-limit";
import { publicVoteSubmitSchema } from "@/lib/validators";

const VOTE_RESPONDER_COOKIE = "genbi_vote_responder";

// GET /api/public/votes — daftar voting aktif/terbuka (TANPA hasil suara)
export async function GET() {
  try {
    const items = await getPublicVotesCatalog();
    return NextResponse.json({ data: items });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat daftar voting." },
      { status: 500 }
    );
  }
}

// POST /api/public/votes — kirim suara secara atomik (validasi nama, opsi, kuota & anti-ganda)
export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const ua = request.headers.get("user-agent") || "";
    const body = await request.json();

    const parsed = publicVoteSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data voting tidak valid." },
        { status: 400 }
      );
    }

    const rate = checkRateLimit(
      `vote-submit:${ip}:${parsed.data.voteId}`,
      15,
      10 * 60 * 1000
    );
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan pengiriman suara. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        },
        { status: 429 }
      );
    }

    const cookieStore = await cookies();
    let responderToken = cookieStore.get(VOTE_RESPONDER_COOKIE)?.value?.trim();
    const isNewCookie = !responderToken;
    if (!responderToken) {
      responderToken = crypto.randomUUID();
    }

    const deviceHash = hashDeviceFingerprint(ip, ua);

    const result = await submitPublicVoteAtomic({
      voteId: parsed.data.voteId,
      voterName: parsed.data.voterName,
      optionIds: parsed.data.optionIds,
      memberId: parsed.data.memberId ?? null,
      responderToken,
      deviceHash,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    revalidateSite([
      "/vote",
      "/admin",
      "/admin/votes",
      `/admin/votes/${parsed.data.voteId}/results`,
    ]);

    const res = NextResponse.json({
      ok: true,
      message: "Terima kasih! Suara Anda berhasil dikirim dan tercatat dengan aman.",
      voteTitle: result.voteTitle,
      submittedAt: result.createdAt,
    });

    if (isNewCookie || responderToken) {
      res.cookies.set(VOTE_RESPONDER_COOKIE, responderToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    }

    return res;
  } catch {
    return NextResponse.json(
      { error: "Gagal mengirimkan suara." },
      { status: 500 }
    );
  }
}

