import { NextResponse } from "next/server";
import { readLocalDatabase } from "@/lib/cms/local-store";

// GET /api/public/forms/[slug]
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const db = await readLocalDatabase();
    const form = (db.forms ?? []).find((f) => f.slug === slug && f.isActive);
    if (!form) {
      return NextResponse.json({ error: "Formulir tidak ditemukan." }, { status: 404 });
    }
    // Strip spreadsheet url from public response
    const { spreadsheetUrl: _s, ...publicForm } = form;
    void _s;
    return NextResponse.json({ data: publicForm });
  } catch {
    return NextResponse.json({ error: "Gagal memuat formulir." }, { status: 500 });
  }
}

