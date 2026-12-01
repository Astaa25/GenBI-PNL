import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";
import {
  deleteAdminForm,
  getAdminFormsWithCounts,
  saveAdminForm,
  updateAdminFormStatus,
} from "@/lib/cms/form-store";
import {
  adminFormSaveSchema,
  adminFormStatusPatchSchema,
} from "@/lib/validators";

// GET /api/admin/forms
export async function GET() {
  try {
    await requireAdmin(["super_admin", "editor"]);
    const result = await getAdminFormsWithCounts();
    return NextResponse.json({
      data: result.forms,
      responseCounts: result.responseCounts,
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
    const parsed = adminFormSaveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data formulir tidak valid." },
        { status: 400 }
      );
    }

    const saved = await saveAdminForm(parsed.data, admin);
    revalidateSite([
      "/form",
      "/admin",
      "/admin/forms",
      ...(saved.code ? [`/form/${saved.code}`] : []),
    ]);

    return NextResponse.json(
      { ok: true, data: saved },
      { status: parsed.data.id ? 200 : 201 }
    );
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("Tabel formulir di Supabase belum dibuat")
    ) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return handleApiError(error);
  }
}

export const POST = saveHandler;
export const PUT = saveHandler;

// PATCH /api/admin/forms — ubah status cepat (draft / published / closed)
export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const body = await request.json();
    const parsed = adminFormStatusPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Status tidak valid." },
        { status: 400 }
      );
    }

    const updated = await updateAdminFormStatus(
      parsed.data.id,
      parsed.data.status,
      admin
    );
    revalidateSite([
      "/form",
      "/admin",
      "/admin/forms",
      ...(updated.code ? [`/form/${updated.code}`] : []),
    ]);

    return NextResponse.json({ ok: true, data: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/admin/forms?id=...
export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { error: "ID formulir wajib disertakan." },
        { status: 400 }
      );
    }

    await deleteAdminForm(id, admin);
    revalidateSite(["/form", "/admin", "/admin/forms"]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
