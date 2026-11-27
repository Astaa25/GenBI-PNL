import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/cms/auth";
import { deleteEntityById, recordMediaAsset } from "@/lib/cms/store";
import { handleApiError, revalidateSite } from "@/lib/cms/api-helpers";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ALLOWED_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5MB

function sanitizeSvgBuffer(input: Buffer): Buffer {
  const cleaned = input
    .toString("utf8")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
  return Buffer.from(cleaned, "utf8");
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const formData = await request.formData();
    const file = formData.get("file");
    const altText = String(formData.get("altText") || "");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Pilih berkas gambar terlebih dahulu." }, { status: 400 });
    }

    const ext = ALLOWED_MIME[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Format gambar harus PNG, JPG, WebP, AVIF, atau SVG." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 5 MB." },
        { status: 400 }
      );
    }

    const safeBase = file.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-")
      .slice(0, 48);
    const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeBase || "media"}.${ext}`;
    const rawBytes = Buffer.from(await file.arrayBuffer());
    const bytes = ext === "svg" ? sanitizeSvgBuffer(rawBytes) : rawBytes;

    let publicUrl = "";
    if (await isSupabaseSchemaReady()) {
      const supabase = await createSupabaseServerClient();
      const storagePath = `uploads/${uniqueName}`;
      const { error } = await supabase.storage
        .from("genbi-media")
        .upload(storagePath, bytes, {
          contentType: file.type,
          upsert: false,
        });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      const { data: urlData } = supabase.storage
        .from("genbi-media")
        .getPublicUrl(storagePath);
      publicUrl = urlData.publicUrl;
    } else {
      const uploadDir = path.join(process.cwd(), "public", "uploads");
      await fs.mkdir(uploadDir, { recursive: true });
      await fs.writeFile(path.join(uploadDir, uniqueName), bytes);
      publicUrl = `/uploads/${uniqueName}`;
    }

    const saved = await recordMediaAsset(
      {
        fileName: uniqueName,
        fileUrl: publicUrl,
        mimeType: file.type,
        sizeBytes: file.size,
        altText: altText || file.name,
      },
      admin
    );

    revalidateSite(["/admin/media"]);
    return NextResponse.json({ ok: true, data: saved }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdmin(["super_admin", "editor"]);
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID media wajib disertakan." }, { status: 400 });
    }
    await deleteEntityById("mediaAssets", id, admin);
    revalidateSite(["/admin/media"]);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

