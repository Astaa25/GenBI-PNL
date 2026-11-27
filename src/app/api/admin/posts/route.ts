import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { postSchema } from "@/lib/validators";
import { deleteEntityById, upsertPost } from "@/lib/cms/store";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";

async function saveHandler(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const body = await request.json();
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data artikel tidak valid." },
        { status: 400 }
      );
    }

    const saved = await upsertPost(
      {
        ...parsed.data,
        authorName: body.authorName || admin.fullName,
        publishedAt: body.publishedAt,
      },
      admin
    );
    revalidateSite(["/berita", `/berita/${saved.slug}`, "/admin/posts"]);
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
    if (!id) {
      return NextResponse.json({ error: "ID artikel wajib disertakan." }, { status: 400 });
    }
    await deleteEntityById("posts", id, admin);
    revalidateSite(["/berita", "/admin/posts"]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

