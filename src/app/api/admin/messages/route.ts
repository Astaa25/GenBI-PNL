import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import {
  deleteEntityById,
  getAdminCmsData,
  updateMessageStatus,
} from "@/lib/cms/store";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";
import type { MessageStatus } from "@/lib/types";

function escapeCsvCell(value: string | undefined): string {
  const raw = (value ?? "").replace(/"/g, '""');
  // Prevent CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe}"`;
}

export async function GET(request: Request) {
  try {
    await requireAdmin(["super_admin", "editor"]);
    const { searchParams } = new URL(request.url);
    const db = await getAdminCmsData();

    if (searchParams.get("export") === "csv") {
      const header = ["ID", "Nama", "Email", "Afiliasi", "Kategori", "Subjek", "Pesan", "Status", "Tanggal"].join(",");
      const rows = db.messages.map((m) =>
        [
          escapeCsvCell(m.id),
          escapeCsvCell(m.senderName),
          escapeCsvCell(m.senderEmail),
          escapeCsvCell(m.senderAffiliation),
          escapeCsvCell(m.category),
          escapeCsvCell(m.subject),
          escapeCsvCell(m.message),
          escapeCsvCell(m.status),
          escapeCsvCell(m.createdAt),
        ].join(",")
      );
      const csv = [header, ...rows].join("\r\n");
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="aspirasi-genbi-pnl.csv"',
        },
      });
    }

    return NextResponse.json({ ok: true, data: db.messages });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const body = (await request.json()) as { id?: string; status?: MessageStatus };
    if (!body.id || !body.status || !["unread", "read", "archived"].includes(body.status)) {
      return NextResponse.json({ error: "Parameter status pesan tidak valid." }, { status: 400 });
    }
    await updateMessageStatus(body.id, body.status, admin);
    revalidateSite(["/admin/messages"]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID pesan wajib disertakan." }, { status: 400 });
    }
    await deleteEntityById("messages", id, admin);
    revalidateSite(["/admin/messages"]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

