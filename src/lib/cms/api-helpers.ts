import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return request.headers.get("x-real-ip") || "local";
}

export function handleApiError(error: unknown) {
  if (error instanceof Error) {
    if (error.message === "UNAUTHORIZED") {
      return NextResponse.json(
        { error: "Sesi berakhir atau Anda belum login." },
        { status: 401 }
      );
    }
    if (error.message === "FORBIDDEN") {
      return NextResponse.json(
        { error: "Anda tidak memiliki hak akses untuk tindakan ini." },
        { status: 403 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ error: "Terjadi kesalahan server." }, { status: 500 });
}

export function revalidateSite(paths: string[] = []) {
  const targets = new Set([
    "/",
    "/tentang",
    "/pengurus",
    "/program",
    "/agenda",
    "/berita",
    "/literasi",
    "/rekrutmen",
    "/galeri",
    "/kontak",
    "/admin",
    ...paths,
  ]);
  for (const p of targets) {
    revalidatePath(p);
  }
}

