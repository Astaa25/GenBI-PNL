import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { readLocalDatabase, writeLocalDatabase } from "@/lib/cms/local-store";
import { slugify } from "@/lib/utils";
import type { FormItem } from "@/lib/types";

// GET /api/admin/forms
export async function GET() {
  try {
    await requireAdmin();
    const db = await readLocalDatabase();
    return NextResponse.json({ data: db.forms ?? [] });
  } catch {
    return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
  }
}

// POST /api/admin/forms
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = (await request.json()) as Partial<FormItem>;
    if (!body.title?.trim()) {
      return NextResponse.json({ error: "Judul formulir wajib diisi." }, { status: 400 });
    }
    const db = await readLocalDatabase();
    const now = new Date().toISOString();
    const newForm: FormItem = {
      id: `form-${crypto.randomUUID()}`,
      slug: slugify(body.title),
      title: body.title.trim(),
      description: body.description ?? "",
      fields: body.fields ?? [],
      isActive: body.isActive ?? true,
      acceptingResponses: body.acceptingResponses ?? true,
      confirmationMessage: body.confirmationMessage ?? "Terima kasih! Respons Anda telah tercatat.",
      limitOneResponsePerUser: body.limitOneResponsePerUser ?? false,
      showProgressBar: body.showProgressBar ?? false,
      shuffleQuestions: body.shuffleQuestions ?? false,
      spreadsheetUrl: body.spreadsheetUrl ?? "",
      enableDeadline: body.enableDeadline ?? false,
      closeAt: body.closeAt ?? "",
      enableResponseLimit: body.enableResponseLimit ?? false,
      maxResponses: typeof body.maxResponses === "number" ? body.maxResponses : undefined,
      closedMessage: body.closedMessage ?? "",
      emailCollectionMode: body.emailCollectionMode ?? "none",
      allowResponseCopy: body.allowResponseCopy ?? false,
      autoSendResponseCopy: body.autoSendResponseCopy ?? false,
      createdAt: now,
      updatedAt: now,
    };
    db.forms = [...(db.forms ?? []), newForm];
    await writeLocalDatabase(db);
    return NextResponse.json({ data: newForm }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal membuat formulir." }, { status: 500 });
  }
}

// PUT /api/admin/forms
export async function PUT(request: Request) {
  try {
    await requireAdmin();
    const body = (await request.json()) as Partial<FormItem> & { id: string };
    if (!body.id) {
      return NextResponse.json({ error: "ID formulir wajib disertakan." }, { status: 400 });
    }
    const db = await readLocalDatabase();
    const idx = (db.forms ?? []).findIndex((f) => f.id === body.id);
    if (idx === -1) {
      return NextResponse.json({ error: "Formulir tidak ditemukan." }, { status: 404 });
    }
    const existing = db.forms[idx];
    const updated: FormItem = {
      ...existing,
      ...body,
      slug: body.title ? slugify(body.title) : existing.slug,
      updatedAt: new Date().toISOString(),
    };
    db.forms[idx] = updated;
    await writeLocalDatabase(db);
    return NextResponse.json({ data: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal memperbarui formulir." }, { status: 500 });
  }
}

// DELETE /api/admin/forms?id=...
export async function DELETE(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID formulir wajib disertakan." }, { status: 400 });
    }
    const db = await readLocalDatabase();
    const before = (db.forms ?? []).length;
    db.forms = (db.forms ?? []).filter((f) => f.id !== id);
    db.formResponses = (db.formResponses ?? []).filter((r) => r.formId !== id);
    if (db.forms.length === before) {
      return NextResponse.json({ error: "Formulir tidak ditemukan." }, { status: 404 });
    }
    await writeLocalDatabase(db);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Tidak terautentikasi." }, { status: 401 });
    }
    return NextResponse.json({ error: "Gagal menghapus formulir." }, { status: 500 });
  }
}

