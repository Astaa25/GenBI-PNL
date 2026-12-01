import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { handleApiError } from "@/lib/cms/api-helpers";
import { getAdminFormResponses } from "@/lib/cms/form-store";
import { generateFormExcelWorkbook } from "@/lib/excel-export";

// GET /api/admin/forms/[id]/export?mode=all|summary
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(["super_admin", "editor"]);
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode") === "summary" ? "summary" : "all";

    const { form, responses } = await getAdminFormResponses(id);
    if (!form) {
      return NextResponse.json(
        { error: "Formulir tidak ditemukan." },
        { status: 404 }
      );
    }

    const { buffer, filename } = await generateFormExcelWorkbook(
      form,
      responses,
      mode
    );

    const encodedFilename = encodeURIComponent(filename);
    const asciiFallback = filename.replace(/[^\x20-\x7E]/g, "_");

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedFilename}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

