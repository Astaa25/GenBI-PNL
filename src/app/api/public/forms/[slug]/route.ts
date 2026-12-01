import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getPublicFormByCode } from "@/lib/cms/form-store";

// GET /api/public/forms/[slug]
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const cookieStore = await cookies();
    const responderKey = cookieStore.get("genbi_form_responder")?.value;
    const found = await getPublicFormByCode(slug, responderKey);
    if (!found) {
      return NextResponse.json(
        { error: "Formulir tidak ditemukan atau belum dipublikasikan." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      data: found.form,
      availability: found.availability,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat formulir." },
      { status: 500 }
    );
  }
}
