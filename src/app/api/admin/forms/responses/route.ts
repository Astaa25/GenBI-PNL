import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";
import {
  deleteAdminFormResponse,
  getAdminFormResponses,
} from "@/lib/cms/form-store";

// GET /api/admin/forms/responses?formId=...
export async function GET(request: Request) {
  try {
    await requireAdmin(["super_admin", "editor"]);
    const { searchParams } = new URL(request.url);
    const formId = searchParams.get("formId");
    if (!formId) {
      return NextResponse.json(
        { error: "Parameter formId wajib disertakan." },
        { status: 400 }
      );
    }

    const { form, responses } = await getAdminFormResponses(formId);
    if (!form) {
      return NextResponse.json(
        { error: "Formulir tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: responses, form });
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/admin/forms/responses?formId=...&responseId=...
export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const { searchParams } = new URL(request.url);
    const formId = searchParams.get("formId");
    const responseId = searchParams.get("responseId");
    if (!formId || !responseId) {
      return NextResponse.json(
        { error: "formId dan responseId wajib disertakan." },
        { status: 400 }
      );
    }

    await deleteAdminFormResponse(formId, responseId, admin);
    revalidateSite(["/admin/forms", `/admin/forms/${formId}/responses`]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
