import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { readLocalDatabase, writeLocalDatabase } from "@/lib/cms/local-store";
import type { FormResponse } from "@/lib/types";

// POST /api/public/forms/submit — submit form response from public
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      formId: string;
      answers: Record<string, string | string[]>;
      submitterName?: string;
      submitterEmail?: string;
    };
    if (!body.formId || !body.answers) {
      return NextResponse.json({ error: "Data tidak lengkap." }, { status: 400 });
    }
    const db = await readLocalDatabase();
    const form = (db.forms ?? []).find((f) => f.id === body.formId);
    if (!form) {
      return NextResponse.json({ error: "Formulir tidak ditemukan." }, { status: 404 });
    }
    if (!form.isActive || !form.acceptingResponses) {
      return NextResponse.json({ error: "Formulir tidak aktif atau tidak menerima respons." }, { status: 403 });
    }

    const response: FormResponse = {
      id: `resp-${crypto.randomUUID()}`,
      formId: body.formId,
      answers: body.answers,
      submitterName: body.submitterName,
      submitterEmail: body.submitterEmail,
      submittedAt: new Date().toISOString(),
    };
    db.formResponses = [...(db.formResponses ?? []), response];
    await writeLocalDatabase(db);
    return NextResponse.json({
      ok: true,
      message: form.confirmationMessage || "Terima kasih! Respons Anda telah tercatat.",
    });
  } catch {
    return NextResponse.json({ error: "Gagal mengirim respons." }, { status: 500 });
  }
}

// GET /api/public/forms — get all active forms list
export async function GET() {
  try {
    const db = await readLocalDatabase();
    const publicForms = (db.forms ?? [])
      .filter((f) => f.isActive)
      .map(({ id, slug, title, description, acceptingResponses }) => ({
        id, slug, title, description, acceptingResponses,
      }));
    return NextResponse.json({ data: publicForms });
  } catch {
    return NextResponse.json({ error: "Gagal memuat formulir." }, { status: 500 });
  }
}

