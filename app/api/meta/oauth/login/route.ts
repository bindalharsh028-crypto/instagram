import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

/**
 * Initiates Meta Instagram Login OAuth flow (GET /api/meta/oauth/login).
 * Uses workspace metaAppId or environment INSTAGRAM_APP_ID / META_APP_ID.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const appBaseUrl =
    process.env.NEXT_PUBLIC_APP_URL || `${url.protocol}//${url.host}`;

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(`${appBaseUrl}/login`);
  }

  const clientId =
    user.metaAppId ||
    process.env.INSTAGRAM_APP_ID ||
    process.env.META_APP_ID ||
    "";

  if (!clientId) {
    return NextResponse.redirect(
      `${appBaseUrl}/dashboard/settings?oauth_error=${encodeURIComponent(
        "Missing INSTAGRAM_APP_ID. Set it in .env or save it in Meta App Settings."
      )}`
    );
  }

  const redirectUri = `${appBaseUrl}/api/meta/oauth/callback`;
  const scopes = [
    "instagram_business_basic",
    "instagram_business_manage_messages",
    "instagram_business_manage_comments",
  ].join(",");

  const authorizeUrl = new URL("https://www.instagram.com/oauth/authorize");
  authorizeUrl.searchParams.set("enable_fb_login", "0");
  authorizeUrl.searchParams.set("force_authentication", "1");
  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("scope", scopes);
  authorizeUrl.searchParams.set("state", user.id);

  return NextResponse.redirect(authorizeUrl.toString());
}
