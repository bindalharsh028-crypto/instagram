import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyMetaSignature } from "@/lib/meta";
import { executeAutomationEvent, type AutomationEventInput } from "@/lib/engine";

/**
 * Meta Webhook Verification Endpoint (GET /api/webhooks/instagram)
 * Handles hub.mode=subscribe & hub.verify_token verification.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode !== "subscribe" || !token || !challenge) {
    return NextResponse.json(
      { error: "Invalid webhook verification parameters." },
      { status: 400 }
    );
  }

  const envToken =
    process.env.WEBHOOK_VERIFY_TOKEN || process.env.META_WEBHOOK_VERIFY_TOKEN;
  let isValid = Boolean(envToken && token === envToken);

  if (!isValid) {
    const matchingUser = await prisma.user.findFirst({
      where: { webhookVerifyToken: token },
      select: { id: true },
    });
    isValid = Boolean(matchingUser);
  }

  if (!isValid) {
    return NextResponse.json({ error: "Forbidden: invalid verify token" }, { status: 403 });
  }

  return new NextResponse(challenge, {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}

interface MetaWebhookPayload {
  object?: string;
  entry?: Array<{
    id?: string;
    time?: number;
    messaging?: Array<{
      sender?: { id?: string; username?: string };
      recipient?: { id?: string };
      message?: {
        mid?: string;
        text?: string;
        is_echo?: boolean;
        reply_to?: {
          story?: { id?: string; url?: string };
        };
      };
    }>;
    changes?: Array<{
      field?: string;
      value?: {
        id?: string;
        text?: string;
        from?: { id?: string; username?: string };
        media?: { id?: string };
      };
    }>;
  }>;
}

/**
 * Meta Webhook Event Receiver (POST /api/webhooks/instagram)
 * Verifies X-Hub-Signature-256 HMAC SHA-256 and dispatches async flow execution.
 */
export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-hub-signature-256");

  let payload: MetaWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as MetaWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const entryIds = (payload.entry || [])
    .map((e) => e.id)
    .filter((id): id is string => Boolean(id));

  // Resolve App Secret from environment or matching account owner
  let appSecret =
    process.env.INSTAGRAM_APP_SECRET || process.env.META_APP_SECRET || "";
  if (!appSecret && entryIds.length > 0) {
    const account = await prisma.instagramAccount.findFirst({
      where: { igUserId: { in: entryIds } },
      include: { user: { select: { metaAppSecret: true } } },
    });
    appSecret = account?.user?.metaAppSecret || "";
  }

  if (appSecret) {
    const signatureOk = verifyMetaSignature(rawBody, signature, appSecret);
    if (!signatureOk) {
      return NextResponse.json(
        { error: "Invalid X-Hub-Signature-256" },
        { status: 401 }
      );
    }
  }

  const events: AutomationEventInput[] = [];

  for (const entry of payload.entry || []) {
    const igUserId = entry.id;
    if (!igUserId) continue;

    // 1. Comment webhooks (entry[].changes[] where field === "comments")
    for (const change of entry.changes || []) {
      if (change.field === "comments" && change.value?.text) {
        const senderId = change.value.from?.id || "unknown_commenter";
        const senderUsername =
          change.value.from?.username || `user_${senderId.slice(-6)}`;

        events.push({
          igUserId,
          triggerType: "COMMENT",
          senderIgId: senderId,
          senderUsername,
          text: change.value.text,
          commentId: change.value.id,
          mediaId: change.value.media?.id,
          isSimulated: false,
        });
      }
    }

    // 2. Direct Message & Story Reply webhooks (entry[].messaging[])
    for (const msgEvent of entry.messaging || []) {
      if (!msgEvent.message || msgEvent.message.is_echo) continue;
      const text = msgEvent.message.text || "";
      const senderId = msgEvent.sender?.id;
      if (!senderId || !text) continue;

      const isStoryReply = Boolean(msgEvent.message.reply_to?.story);
      events.push({
        igUserId,
        triggerType: isStoryReply ? "STORY_REPLY" : "DM_KEYWORD",
        senderIgId: senderId,
        senderUsername:
          msgEvent.sender?.username || `ig_user_${senderId.slice(-6)}`,
        text,
        isSimulated: false,
      });
    }
  }

  // Execute matched automation flows and persist contacts, messages, and logs
  let executedCount = 0;
  if (events.length > 0) {
    const results = await Promise.allSettled(
      events.map((evt) => executeAutomationEvent(evt))
    );
    executedCount = results.filter((r) => r.status === "fulfilled").length;
  }

  return NextResponse.json(
    { received: true, queued: events.length, executed: executedCount },
    { status: 200 }
  );
}
