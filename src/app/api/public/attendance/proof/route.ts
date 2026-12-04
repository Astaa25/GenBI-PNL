import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/cms/api-helpers";
import { getPublicAttendanceByCode } from "@/lib/cms/attendance-store";
import { checkRateLimit } from "@/lib/rate-limit";
import { getAttendanceStorageMode } from "@/lib/supabase/health";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ALLOWED_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

const MAX_BYTES = 3 * 1024 * 1024; // 3 MB

function matchesImageSignature(bytes: Buffer, mime: string): boolean {
  if (bytes.length < 12) return false;
  if (mime === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  if (mime === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mime === "image/webp") {
    return (
      bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
      bytes.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

// POST /api/public/attendance/proof — unggah bukti izin/sakit (PNG/JPG/WebP maks. 3 MB)
export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`att-proof:${ip}`, 12, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Batas unggah bukti tercapai. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
        },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const sessionCode = String(formData.get("sessionCode") || "").trim();
    const file = formData.get("file");

    if (!sessionCode) {
      return NextResponse.json(
        { error: "Kode sesi absensi wajib disertakan." },
        { status: 400 }
      );
    }

    const found = await getPublicAttendanceByCode(sessionCode);
    if (!found || !found.availability.open || !found.session.requireProof) {
      return NextResponse.json(
        { error: "Unggah bukti tidak diaktifkan atau sesi sudah ditutup." },
        { status: 403 }
      );
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Pilih berkas foto bukti terlebih dahulu." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Format bukti harus PNG, JPG, atau WebP." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ukuran foto bukti maksimal 3 MB." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    if (!matchesImageSignature(bytes, file.type)) {
      return NextResponse.json(
        { error: "Berkas bukan gambar PNG, JPG, atau WebP yang valid." },
        { status: 400 }
      );
    }

    const fileName = `${Date.now()}-${crypto.randomBytes(5).toString("hex")}.${ext}`;
    const mode = await getAttendanceStorageMode();

    if (mode === "supabase") {
      const supabase = await createSupabaseServerClient();
      const storagePath = `attendance-proofs/${fileName}`;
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
      return NextResponse.json({ ok: true, fileUrl: urlData.publicUrl });
    }

    const dir = path.join(process.cwd(), "public", "uploads", "attendance-proofs");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, fileName), bytes);
    return NextResponse.json({
      ok: true,
      fileUrl: `/uploads/attendance-proofs/${fileName}`,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengunggah berkas bukti." },
      { status: 500 }
    );
  }
}

