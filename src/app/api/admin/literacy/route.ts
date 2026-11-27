import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { literacySchema } from "@/lib/validators";
import { deleteEntityById, upsertLiteracyArticle } from "@/lib/cms/store";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";

async function saveHandler(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const body = await request.json();
    const parsed = literacySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data literasi tidak valid." },
        { status: 400 }
      );
    }
    const saved = await upsertLiteracyArticle(parsed.data, admin);
    revalidateSite(["/literasi", "/admin/literacy"]);
    return NextResponse.json({ ok: true, data: saved });
  } catch (error) {
    return handleApiError(error);
  }
}

export const POST = saveHandler;
export const PUT = saveHandler;

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID materi wajib disertakan." }, { status: 400 });
    await deleteEntityById("literacyArticles", id, admin);
    revalidateSite(["/literasi", "/admin/literacy"]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

