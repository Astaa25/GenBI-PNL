import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { saveSiteSettingsSection } from "@/lib/cms/store";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";
import type { SiteSettings } from "@/lib/types";

const ALLOWED_SECTIONS = new Set<keyof SiteSettings>([
  "general",
  "hero",
  "about",
  "stats",
  "recruitment",
  "partners",
  "pages",
  "mascot",
]);

export async function PUT(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const body = (await request.json()) as {
      section: keyof SiteSettings;
      value: SiteSettings[keyof SiteSettings];
    };

    if (
      !body?.section ||
      !ALLOWED_SECTIONS.has(body.section) ||
      typeof body.value !== "object" ||
      body.value === null ||
      Array.isArray(body.value)
    ) {
      return NextResponse.json({ error: "Bagian pengaturan tidak valid." }, { status: 400 });
    }

    const saved = await saveSiteSettingsSection(body.section, body.value, admin);
    revalidateSite();
    return NextResponse.json({ ok: true, data: saved });
  } catch (error) {
    return handleApiError(error);
  }
}

