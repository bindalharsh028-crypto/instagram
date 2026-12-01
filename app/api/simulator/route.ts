import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { executeAutomationEvent } from "@/lib/engine";
import type { TriggerType } from "@/lib/types";

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const triggerType = (body.triggerType || "COMMENT") as TriggerType;
    const senderUsername =
      String(body.senderUsername || "demo_visitor")
        .replace(/^@/, "")
        .trim() || "demo_visitor";
    const text = String(body.text || "").trim();
    const targetAutomationId = body.targetAutomationId
      ? String(body.targetAutomationId)
      : undefined;

    if (!text) {
      return NextResponse.json(
        { error: "Please enter a message or comment text to simulate." },
        { status: 400 }
      );
    }

    let igAccountId = body.igAccountId ? String(body.igAccountId) : "";
    if (!igAccountId) {
      const firstAccount = await prisma.instagramAccount.findFirst({
        where: { userId: user.id },
        orderBy: { createdAt: "asc" },
      });
      if (!firstAccount) {
        return NextResponse.json(
          { error: "No Instagram account found in workspace." },
          { status: 400 }
        );
      }
      igAccountId = firstAccount.id;
    } else {
      const owned = await prisma.instagramAccount.findFirst({
        where: { id: igAccountId, userId: user.id },
      });
      if (!owned) {
        return NextResponse.json(
          { error: "Instagram account not found." },
          { status: 404 }
        );
      }
    }

    const result = await executeAutomationEvent({
      igAccountId,
      triggerType,
      senderIgId: `sim_${senderUsername.toLowerCase()}`,
      senderUsername,
      senderFullName: senderUsername,
      text,
      commentId: triggerType === "COMMENT" ? `sim_comment_${Date.now()}` : undefined,
      isSimulated: true,
      targetAutomationId,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error("Simulator error:", err);
    return NextResponse.json(
      { error: "Failed to run simulation." },
      { status: 500 }
    );
  }
}
