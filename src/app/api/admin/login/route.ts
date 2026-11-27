import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/validators";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/cms/api-helpers";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  authenticateLocalAccount,
  createLocalSessionToken,
  LOCAL_SESSION_COOKIE,
} from "@/lib/cms/auth";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const limit = checkRateLimit(`login:${ip}`, 7, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan login. Silakan tunggu ${limit.retryAfterSeconds} detik.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Email atau kata sandi tidak valid." },
        { status: 400 }
      );
    }

    if (await isSupabaseSchemaReady()) {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error || !data.user) {
        return NextResponse.json(
          { error: "Email atau kata sandi tidak cocok." },
          { status: 401 }
        );
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role, is_active, full_name")
        .eq("id", data.user.id)
        .single();

      if (!profile || !profile.is_active) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { error: "Akun belum terdaftar sebagai admin aktif." },
          { status: 403 }
        );
      }

      return NextResponse.json({
        ok: true,
        user: {
          email: data.user.email,
          fullName: profile.full_name,
          role: profile.role,
        },
      });
    }

    const localAdmin = await authenticateLocalAccount(
      parsed.data.email,
      parsed.data.password
    );
    if (!localAdmin) {
      return NextResponse.json(
        { error: "Email atau kata sandi demo tidak cocok." },
        { status: 401 }
      );
    }

    const token = createLocalSessionToken(localAdmin.id, localAdmin.email);
    const response = NextResponse.json({
      ok: true,
      user: {
        email: localAdmin.email,
        fullName: localAdmin.fullName,
        role: localAdmin.role,
      },
    });
    response.cookies.set(LOCAL_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses login." },
      { status: 500 }
    );
  }
}

