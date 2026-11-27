import { NextResponse } from "next/server";
import { getPublicSettingsCookieFree } from "@/lib/cms/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getPublicSettingsCookieFree();
  return NextResponse.json({ ok: true, data: settings });
}

