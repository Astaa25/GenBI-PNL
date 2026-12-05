import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  createVerifiedEmailToken,
  GOOGLE_OAUTH_NONCE_COOKIE,
  VERIFIED_EMAIL_COOKIE,
  verifySignedOAuthState,
} from "@/lib/cms/form-email-auth";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const stateParam = searchParams.get("state");

  const cookieStore = await cookies();
  const expectedNonce = cookieStore.get(GOOGLE_OAUTH_NONCE_COOKIE)?.value;
  const verifiedState = stateParam
    ? verifySignedOAuthState(stateParam, expectedNonce)
    : null;
  const nextPath = verifiedState?.next || "/form";

  const redirectWithError = (errCode: string) => {
    const errUrl = new URL(`${origin}${nextPath}`);
    errUrl.searchParams.set("oauth_error", errCode);
    const res = NextResponse.redirect(errUrl.toString());
    res.cookies.delete(GOOGLE_OAUTH_NONCE_COOKIE);
    return res;
  };

  if (!verifiedState) {
    return redirectWithError("state_invalid");
  }

  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  if (!code || !clientId || !clientSecret) {
    return redirectWithError("1");
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/public/forms/google-callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return redirectWithError("1");
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return redirectWithError("1");
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!userRes.ok) {
      return redirectWithError("1");
    }

    const userInfo = (await userRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    if (!userInfo.email || !userInfo.email_verified) {
      return redirectWithError("unverified");
    }

    const signed = createVerifiedEmailToken(userInfo.email, userInfo.name);
    const res = NextResponse.redirect(`${origin}${nextPath}`);
    res.cookies.delete(GOOGLE_OAUTH_NONCE_COOKIE);
    res.cookies.set(VERIFIED_EMAIL_COOKIE, signed, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 2,
    });
    return res;
  } catch {
    return redirectWithError("1");
  }
}

