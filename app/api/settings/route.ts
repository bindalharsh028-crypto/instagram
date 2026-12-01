import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fetchInstagramProfile } from "@/lib/meta";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const accounts = await prisma.instagramAccount.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      igUserId: true,
      username: true,
      accountType: true,
      isConnected: true,
      isDemo: true,
      tokenExpiresAt: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    settings: {
      metaAppId:
        user.metaAppId ||
        process.env.INSTAGRAM_APP_ID ||
        process.env.META_APP_ID ||
        "",
      hasMetaAppSecret: Boolean(
        user.metaAppSecret ||
          process.env.INSTAGRAM_APP_SECRET ||
          process.env.META_APP_SECRET
      ),
      webhookVerifyToken:
        user.webhookVerifyToken ||
        process.env.WEBHOOK_VERIFY_TOKEN ||
        process.env.META_WEBHOOK_VERIFY_TOKEN ||
        "flowgram_verify_token_2026",
      oauthReady: Boolean(
        (user.metaAppId ||
          process.env.INSTAGRAM_APP_ID ||
          process.env.META_APP_ID) &&
          (user.metaAppSecret ||
            process.env.INSTAGRAM_APP_SECRET ||
            process.env.META_APP_SECRET)
      ),
    },
    accounts,
  });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data: {
      metaAppId?: string | null;
      metaAppSecret?: string | null;
      webhookVerifyToken?: string;
    } = {};

    if (typeof body.metaAppId === "string") {
      data.metaAppId = body.metaAppId.trim() || null;
    }
    if (typeof body.metaAppSecret === "string" && body.metaAppSecret.trim()) {
      data.metaAppSecret = body.metaAppSecret.trim();
    }
    if (typeof body.webhookVerifyToken === "string") {
      data.webhookVerifyToken =
        body.webhookVerifyToken.trim() || "flowgram_verify_token_2026";
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
      select: {
        metaAppId: true,
        metaAppSecret: true,
        webhookVerifyToken: true,
      },
    });

    return NextResponse.json({
      settings: {
        metaAppId: updated.metaAppId || "",
        hasMetaAppSecret: Boolean(updated.metaAppSecret),
        webhookVerifyToken: updated.webhookVerifyToken || "",
      },
    });
  } catch (err) {
    console.error("Save Meta settings error:", err);
    return NextResponse.json(
      { error: "Failed to update settings." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const action = String(body.action || "connect_token");

    if (action === "disconnect") {
      const accountId = String(body.accountId || "");
      const existing = await prisma.instagramAccount.findFirst({
        where: { id: accountId, userId: user.id },
      });
      if (!existing) {
        return NextResponse.json(
          { error: "Account not found." },
          { status: 404 }
        );
      }
      if (existing.isDemo) {
        return NextResponse.json(
          { error: "The built-in Demo account cannot be deleted." },
          { status: 400 }
        );
      }
      await prisma.instagramAccount.delete({ where: { id: accountId } });
      return NextResponse.json({ ok: true });
    }

    const accessToken = String(body.accessToken || "").trim();
    if (!accessToken) {
      return NextResponse.json(
        { error: "Instagram Long-Lived Access Token is required." },
        { status: 400 }
      );
    }

    const profileRes = await fetchInstagramProfile(accessToken);
    if (!profileRes.ok || !profileRes.profile) {
      return NextResponse.json(
        {
          error:
            profileRes.error ||
            "Could not verify token with graph.instagram.com/v25.0/me",
        },
        { status: 400 }
      );
    }

    const expiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    const account = await prisma.instagramAccount.upsert({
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
        accessToken,
        tokenExpiresAt: expiresAt,
        accountType: profileRes.profile.account_type || "BUSINESS",
        isConnected: true,
        isDemo: false,
      },
      update: {
        username: profileRes.profile.username,
        accessToken,
        tokenExpiresAt: expiresAt,
        accountType: profileRes.profile.account_type || "BUSINESS",
        isConnected: true,
        isDemo: false,
      },
      select: {
        id: true,
        igUserId: true,
        username: true,
        accountType: true,
        isConnected: true,
        isDemo: true,
        tokenExpiresAt: true,
      },
    });

    return NextResponse.json({ account }, { status: 201 });
  } catch (err) {
    console.error("Connect Instagram token error:", err);
    return NextResponse.json(
      { error: "Failed to connect Instagram account." },
      { status: 500 }
    );
  }
}
