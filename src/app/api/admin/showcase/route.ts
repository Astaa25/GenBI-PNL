import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { achievementSchema, testimonialSchema } from "@/lib/validators";
import {
  deleteEntityById,
  upsertAchievement,
  upsertTestimonial,
} from "@/lib/cms/store";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";

async function saveHandler(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const body = await request.json();

    if (body.kind === "achievement") {
      const parsed = achievementSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Data prestasi tidak valid." },
          { status: 400 }
        );
      }
      const saved = await upsertAchievement(parsed.data, admin);
      revalidateSite(["/prestasi", "/admin/showcase"]);
      return NextResponse.json({ ok: true, data: saved });
    }

    if (body.kind === "testimonial") {
      const parsed = testimonialSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Data testimoni tidak valid." },
          { status: 400 }
        );
      }
      const saved = await upsertTestimonial(parsed.data, admin);
      revalidateSite(["/prestasi", "/admin/showcase"]);
      return NextResponse.json({ ok: true, data: saved });
    }

    return NextResponse.json({ error: "Jenis item tidak dikenali." }, { status: 400 });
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
    const kind = searchParams.get("kind");
    if (!id || (kind !== "achievement" && kind !== "testimonial")) {
      return NextResponse.json({ error: "Parameter tidak valid." }, { status: 400 });
    }
    await deleteEntityById(
      kind === "achievement" ? "achievements" : "testimonials",
      id,
      admin
    );
    revalidateSite(["/prestasi", "/admin/showcase"]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

