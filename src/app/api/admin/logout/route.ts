import { NextResponse } from "next/server";
import { isSupabaseSchemaReady } from "@/lib/supabase/health";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LOCAL_SESSION_COOKIE } from "@/lib/cms/auth";

export async function POST() {
  if (await isSupabaseSchemaReady()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // ignore signout error
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(LOCAL_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

