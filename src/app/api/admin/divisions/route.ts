import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { deleteEntityById, upsertDivision } from "@/lib/cms/store";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";
import { slugify } from "@/lib/utils";

async function saveHandler(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const body = await request.json();
    if (!body?.name || !body?.shortLabel || !body?.description) {
      return NextResponse.json(
        { error: "Nama divisi, label singkat, dan deskripsi wajib diisi." },
        { status: 400 }
      );
    }
    const saved = await upsertDivision(
      {
        id: body.id || undefined,
        name: String(body.name).trim(),
        slug: slugify(String(body.slug || body.shortLabel || body.name)),
        shortLabel: String(body.shortLabel).trim(),
        description: String(body.description).trim(),
        headName: String(body.headName || "").trim(),
        iconName: String(body.iconName || "Users"),
        accentColor: String(body.accentColor || "#0B4FA3"),
        sortOrder: Number(body.sortOrder) || 99,
      },
      admin
    );
    revalidateSite(["/pengurus", "/tentang", "/program", "/admin/members", "/admin/programs", "/admin/settings"]);
    return NextResponse.json({ ok: true, data: saved });
  } catch (error) {
    return handleApiError(error);
  }
}

export const POST = saveHandler;
export const PUT = saveHandler;

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID divisi wajib disertakan." }, { status: 400 });
    }
    await deleteEntityById("divisions", id, admin);
    revalidateSite(["/pengurus", "/tentang", "/admin/members", "/admin/settings"]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

