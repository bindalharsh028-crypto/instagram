import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendInstagramDM } from "@/lib/meta";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conversations = await prisma.conversation.findMany({
    where: { userId: user.id },
    orderBy: { lastMessageAt: "desc" },
    include: {
      contact: true,
      igAccount: {
        select: { id: true, username: true, isDemo: true },
      },
      messages: {
        orderBy: { createdAt: "asc" },
      },
    },
  });

  return NextResponse.json({ conversations });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const conversationId = String(body.conversationId || "");
    const text = String(body.text || "").trim();

    if (!conversationId || !text) {
      return NextResponse.json(
        { error: "conversationId and text are required." },
        { status: 400 }
      );
    }

    const conversation = await prisma.conversation.findFirst({
      where: { id: conversationId, userId: user.id },
      include: { contact: true, igAccount: true },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found." },
        { status: 404 }
      );
    }

    // Respect Meta 24-hour messaging window for non-demo accounts
    const hoursSinceLast =
      (Date.now() - new Date(conversation.contact.lastInteractionAt).getTime()) /
      (1000 * 60 * 60);

    if (!conversation.igAccount.isDemo && hoursSinceLast > 24) {
      return NextResponse.json(
        {
          error:
            "24-hour Instagram messaging window has expired for this contact. Wait for a new inbound message.",
        },
        { status: 400 }
      );
    }

    let isSimulated = conversation.igAccount.isDemo;
    if (!isSimulated && conversation.igAccount.accessToken) {
      const apiRes = await sendInstagramDM({
        accessToken: conversation.igAccount.accessToken,
        recipientId: conversation.contact.igScopedId,
        text,
      });
      if (!apiRes.ok) {
        return NextResponse.json(
          { error: apiRes.error || "Meta API rejected message." },
          { status: 502 }
        );
      }
    } else {
      isSimulated = true;
    }

    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        contactId: conversation.contact.id,
        direction: "OUTBOUND",
        text,
        messageType: "TEXT",
        isSimulated,
      },
    });

    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: new Date() },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    console.error("Send conversation message error:", err);
    return NextResponse.json(
      { error: "Failed to send message." },
      { status: 500 }
    );
  }
}
