import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { exchangeInstagramOAuthCode, fetchInstagramProfile } from "@/lib/meta";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const errorParam = url.searchParams.get("error");
  const appBaseUrl =
    process.env.NEXT_PUBLIC_APP_URL || `${url.protocol}//${url.host}`;

  if (errorParam) {
    return NextResponse.redirect(
      `${appBaseUrl}/dashboard/settings?oauth_error=${encodeURIComponent(errorParam)}`
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(`${appBaseUrl}/login`);
  }

  if (!code) {
    return NextResponse.redirect(
      `${appBaseUrl}/dashboard/settings?oauth_error=missing_code`
    );
  }

  const clientId =
    user.metaAppId ||
    process.env.INSTAGRAM_APP_ID ||
    process.env.META_APP_ID ||
    "";
  const clientSecret =
    user.metaAppSecret ||
    process.env.INSTAGRAM_APP_SECRET ||
    process.env.META_APP_SECRET ||
    "";
  const redirectUri = `${appBaseUrl}/api/meta/oauth/callback`;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      `${appBaseUrl}/dashboard/settings?oauth_error=missing_app_credentials`
    );
  }

  const tokenRes = await exchangeInstagramOAuthCode({
    clientId,
    clientSecret,
    redirectUri,
    code,
  });

  if (!tokenRes.ok || !tokenRes.accessToken) {
    return NextResponse.redirect(
      `${appBaseUrl}/dashboard/settings?oauth_error=${encodeURIComponent(
        tokenRes.error || "token_exchange_failed"
      )}`
    );
  }

  const profileRes = await fetchInstagramProfile(tokenRes.accessToken);
  if (!profileRes.ok || !profileRes.profile) {
    return NextResponse.redirect(
      `${appBaseUrl}/dashboard/settings?oauth_error=${encodeURIComponent(
        profileRes.error || "profile_fetch_failed"
      )}`
    );
  }

  const expiresAt = new Date(
    Date.now() + (tokenRes.expiresIn || 5184000) * 1000
  );

  await prisma.instagramAccount.upsert({
    where: {
      userId_igUserId: {
        userId: user.id,
        igUserId: profileRes.profile.user_id,
      },
    },
    create: {
      userId: user.id,
      igUserId: profileRes.profile.user_id,
      username: profileRes.profile.username,
      accessToken: tokenRes.accessToken,
      tokenExpiresAt: expiresAt,
      accountType: profileRes.profile.account_type || "BUSINESS",
      isConnected: true,
      isDemo: false,
    },
    update: {
      username: profileRes.profile.username,
      accessToken: tokenRes.accessToken,
      tokenExpiresAt: expiresAt,
      accountType: profileRes.profile.account_type || "BUSINESS",
      isConnected: true,
      isDemo: false,
    },
  });

  return NextResponse.redirect(`${appBaseUrl}/dashboard/settings?connected=1`);
}
