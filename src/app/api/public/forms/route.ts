import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getPublicFormsWithCounts,
  sendResponseCopyEmail,
  submitFormResponseAtomic,
} from "@/lib/cms/form-store";
import { getServerVerifiedGoogleEmail } from "@/lib/cms/form-email-auth";
import { revalidateSite } from "@/lib/cms/api-helpers";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/cms/api-helpers";

const RESPONDER_COOKIE = "genbi_form_responder";

// GET /api/public/forms — daftar formulir aktif (dipublikasikan & masih tersedia)
export async function GET() {
  try {
    const items = await getPublicFormsWithCounts();
    return NextResponse.json({ data: items });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat daftar formulir." },
      { status: 500 }
    );
  }
}

// POST /api/public/forms — kirim respons formulir (validasi & batasan atomik di backend)
export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const body = (await request.json()) as {
      formId?: string;
      answers?: Record<string, unknown>;
      submitterName?: string;
      submitterEmail?: string;
      copyRequested?: boolean;
    };

    if (!body.formId || !body.answers || typeof body.answers !== "object") {
      return NextResponse.json(
        { error: "Data formulir tidak lengkap." },
        { status: 400 }
      );
    }

    const rate = checkRateLimit(`form-submit:${ip}:${body.formId}`, 25, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan pengiriman. Silakan coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        },
        { status: 429 }
      );
    }

    const cookieStore = await cookies();
    let responderKey = cookieStore.get(RESPONDER_COOKIE)?.value?.trim();
    const isNewCookie = !responderKey;
    if (!responderKey) {
      responderKey = crypto.randomUUID();
    }

    // Verifikasi email Google hanya di server jika mode tersebut diaktifkan
    let verifiedEmail: string | undefined;
    let verifiedName: string | undefined;
    const serverGoogle = await getServerVerifiedGoogleEmail();
    if (serverGoogle) {
      verifiedEmail = serverGoogle.email;
      verifiedName = serverGoogle.name;
    }

    const result = await submitFormResponseAtomic({
      formId: body.formId,
      answers: body.answers,
      submitterName: body.submitterName || verifiedName,
      submitterEmail: verifiedEmail ?? body.submitterEmail,
      responderKey,
      emailVerified: Boolean(verifiedEmail),
      copyRequested: body.copyRequested,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    // Kirim salinan jawaban ke email jika diaktifkan & RESEND tersedia
    let copySent = false;
    const shouldSendCopy =
      result.form.autoSendResponseCopy ||
      (result.form.allowResponseCopy && body.copyRequested);
    if (shouldSendCopy && result.response.submitterEmail) {
      copySent = await sendResponseCopyEmail(result.form, result.response);
    }

    revalidateSite([
      "/form",
      ...(result.form.code ? [`/form/${result.form.code}`] : []),
      "/admin/forms",
      `/admin/forms/${result.form.id}/responses`,
    ]);

    const res = NextResponse.json({
      ok: true,
      message:
        result.form.confirmationMessage ||
        "Terima kasih! Respons Anda telah tercatat.",
      copySent,
      availability: result.availability,
    });

    if (isNewCookie || result.form.limitOneResponsePerUser) {
      res.cookies.set(RESPONDER_COOKIE, responderKey, {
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
      { error: "Gagal mengirim respons formulir." },
      { status: 500 }
    );
  }
}
