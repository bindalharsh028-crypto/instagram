import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { FlowGraph, TriggerType } from "@/lib/types";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const automations = await prisma.automation.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    include: {
      igAccount: {
        select: { id: true, username: true, isDemo: true },
      },
    },
  });

  return NextResponse.json({ automations });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || "Untitled Automation").trim();
    const triggerType = (body.triggerType || "COMMENT") as TriggerType;
    const rawKeywords = Array.isArray(body.triggerKeywords)
      ? body.triggerKeywords
      : String(body.triggerKeywords || "INFO")
          .split(",")
          .map((s: string) => s.trim())
          .filter(Boolean);

    let igAccountId = body.igAccountId ? String(body.igAccountId) : "";
    if (!igAccountId) {
      const defaultAcc = await prisma.instagramAccount.findFirst({
        where: { userId: user.id },
        orderBy: { createdAt: "asc" },
      });
      if (!defaultAcc) {
        return NextResponse.json(
          { error: "No Instagram account connected. Connect one in Settings." },
          { status: 400 }
        );
      }
      igAccountId = defaultAcc.id;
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

    const defaultFlow: FlowGraph = {
      nodes: [
        {
          id: "trigger-1",
          type: "trigger",
          position: { x: 250, y: 50 },
          data: {
            label:
              triggerType === "COMMENT"
                ? "Comment on Post / Reel"
                : triggerType === "STORY_REPLY"
                  ? "Story Reply"
                  : "Incoming DM Keyword",
            triggerType,
            keywords: rawKeywords.join(", "),
          },
        },
        {
          id: "send-1",
          type: "send_dm",
          position: { x: 250, y: 230 },
          data: {
            label: "Send Instant DM",
            messageText:
              "Hey @{username}! Thanks for reaching out. Here is what you requested:",
            buttonLabel: "Open Link",
            buttonUrl: "https://example.com",
          },
        },
        {
          id: "tag-1",
          type: "tag_contact",
          position: { x: 250, y: 410 },
          data: {
            label: "Tag Lead",
            tags: "automated-lead",
          },
        },
      ],
      edges: [
        { id: "e1-2", source: "trigger-1", target: "send-1" },
        { id: "e2-3", source: "send-1", target: "tag-1" },
      ],
    };

    const automation = await prisma.automation.create({
      data: {
        userId: user.id,
        igAccountId,
        name,
        triggerType,
        triggerKeywords: JSON.stringify(rawKeywords),
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
        flowData: JSON.stringify(defaultFlow),
      },
      include: {
        igAccount: {
          select: { id: true, username: true, isDemo: true },
        },
      },
    });

    return NextResponse.json({ automation }, { status: 201 });
  } catch (err) {
    console.error("Create automation error:", err);
    return NextResponse.json(
      { error: "Failed to create automation." },
      { status: 500 }
    );
  }
}
