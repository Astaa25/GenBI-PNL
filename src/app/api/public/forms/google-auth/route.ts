import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  createSignedOAuthState,
  getServerVerifiedGoogleEmail,
  GOOGLE_OAUTH_NONCE_COOKIE,
  VERIFIED_EMAIL_COOKIE,
} from "@/lib/cms/form-email-auth";
import { sanitizeInternalRedirectPath } from "@/lib/utils";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const safeNext = sanitizeInternalRedirectPath(searchParams.get("next"), "/form");

  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
  if (!clientId) {
    return NextResponse.json(
      {
        error:
          "Google OAuth belum dikonfigurasi (GOOGLE_OAUTH_CLIENT_ID & GOOGLE_OAUTH_CLIENT_SECRET diperlukan di server).",
        needsSetup: true,
      },
      { status: 501 }
    );
  }

  const nonce = crypto.randomBytes(16).toString("hex");
  const redirectUri = `${origin}/api/public/forms/google-callback`;
  const state = createSignedOAuthState(safeNext, nonce);

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("prompt", "consent");
  authUrl.searchParams.set("state", state);

  const res = NextResponse.redirect(authUrl.toString());
  res.cookies.set(GOOGLE_OAUTH_NONCE_COOKIE, nonce, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 10,
  });
  return res;
}

// POST /api/public/forms/google-auth?action=status|logout
export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action") || "status";
  if (action === "logout") {
    const res = NextResponse.json({ ok: true, email: null });
    res.cookies.delete(VERIFIED_EMAIL_COOKIE);
    return res;
  }
  const verified = await getServerVerifiedGoogleEmail();
  return NextResponse.json({
    verified: Boolean(verified),
    email: verified?.email ?? null,
    name: verified?.name ?? null,
  });
}

