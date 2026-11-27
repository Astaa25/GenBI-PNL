import { NextResponse } from "next/server";
import { contactMessageSchema } from "@/lib/validators";
import { createContactMessage } from "@/lib/cms/store";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, handleApiError, revalidateSite } from "@/lib/cms/api-helpers";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak pengiriman pesan. Coba lagi dalam ${limit.retryAfterSeconds} detik.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = contactMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data formulir tidak valid." },
        { status: 400 }
      );
    }

    const saved = await createContactMessage({
      senderName: parsed.data.senderName,
      senderEmail: parsed.data.senderEmail,
      senderAffiliation: parsed.data.senderAffiliation || "",
      category: parsed.data.category,
      subject: parsed.data.subject,
      message: parsed.data.message,
    });

    revalidateSite(["/admin/messages"]);
    return NextResponse.json({ ok: true, id: saved.id }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

