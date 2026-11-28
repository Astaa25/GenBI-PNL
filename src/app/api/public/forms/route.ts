import { NextResponse } from "next/server";
import {
  getPublicFormsWithCounts,
  sendResponseCopyEmail,
  submitFormResponseAtomic,
} from "@/lib/cms/form-store";
import { getServerVerifiedGoogleEmail } from "@/lib/cms/form-email-auth";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// GET /api/public/forms — daftar formulir aktif & status ketersediaan
export async function GET() {
  try {
    const items = await getPublicFormsWithCounts();
    return NextResponse.json({ data: items });
  } catch {
    return NextResponse.json({ error: "Gagal memuat formulir." }, { status: 500 });
  }
}

// POST /api/public/forms — kirim respons formulir (validasi & batasan atomik di backend)
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      formId?: string;
      answers?: Record<string, string | string[]>;
      submitterName?: string;
      submitterEmail?: string;
      copyRequested?: boolean;
    };

    if (!body.formId || !body.answers) {
      return NextResponse.json({ error: "Data tidak lengkap." }, { status: 400 });
    }

    // Verifikasi email Google hanya di server
    let verifiedEmail: string | undefined;
    let verifiedName: string | undefined;
    const serverGoogle = await getServerVerifiedGoogleEmail();
    if (serverGoogle) {
      verifiedEmail = serverGoogle.email;
      verifiedName = serverGoogle.name;
    } else if (await isSupabaseSchemaReady()) {
      try {
        const supabase = await createSupabaseServerClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user?.email && user.email_confirmed_at) {
          verifiedEmail = user.email;
        }
      } catch {
        // abaikan jika tidak ada sesi supabase
      }
    }

    const result = await submitFormResponseAtomic({
      formId: body.formId,
      answers: body.answers,
      submitterName: body.submitterName || verifiedName,
      submitterEmail: verifiedEmail ?? body.submitterEmail,
      emailVerified: Boolean(verifiedEmail),
      copyRequested: body.copyRequested,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    // Kirim salinan jawaban hanya setelah respons berhasil disimpan
    let copySent = false;
    const shouldSendCopy =
      result.form.autoSendResponseCopy ||
      (result.form.allowResponseCopy && body.copyRequested);
    if (shouldSendCopy && result.response.submitterEmail) {
      copySent = await sendResponseCopyEmail(result.form, result.response);
    }

    return NextResponse.json({
      ok: true,
      message:
        result.form.confirmationMessage ||
        "Terima kasih! Respons Anda telah tercatat.",
      copySent,
      availability: result.availability,
    });
  } catch {
    return NextResponse.json({ error: "Gagal mengirim respons." }, { status: 500 });
  }
}
