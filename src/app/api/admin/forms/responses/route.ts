import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { readLocalDatabase } from "@/lib/cms/local-store";

// GET /api/admin/forms/responses?formId=...
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const formId = searchParams.get("formId");
    const db = await readLocalDatabase();
    const responses = (db.formResponses ?? []).filter(
      (r) => !formId || r.formId === formId
    );
    return NextResponse.json({ data: responses });
  } catch {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }
}

