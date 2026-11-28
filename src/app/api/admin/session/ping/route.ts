import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  createLocalSessionToken,
  getCurrentAdmin,
  LOCAL_SESSION_COOKIE,
  verifyLocalSessionToken,
} from "@/lib/cms/auth";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";

export async function POST() {
  try {
    const admin = await getCurrentAdmin();
    if (!admin) {
      const res = NextResponse.json({ ok: false, error: "Sesi berakhir." }, { status: 401 });
      res.cookies.delete(LOCAL_SESSION_COOKIE);
      return res;
    }

    if (!(await isSupabaseSchemaReady())) {
      const cookieStore = await cookies();
      const currentToken = cookieStore.get(LOCAL_SESSION_COOKIE)?.value;
      const payload = currentToken ? verifyLocalSessionToken(currentToken) : null;
      if (!payload) {
        const res = NextResponse.json({ ok: false, error: "Sesi kedaluwarsa." }, { status: 401 });
        res.cookies.delete(LOCAL_SESSION_COOKIE);
        return res;
      }

      const refreshedToken = createLocalSessionToken(admin.id, admin.email);
      const res = NextResponse.json({ ok: true, refreshedAt: Date.now() });
      res.cookies.set(LOCAL_SESSION_COOKIE, refreshedToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 8,
      });
      return res;
    }

    return NextResponse.json({ ok: true, refreshedAt: Date.now() });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

