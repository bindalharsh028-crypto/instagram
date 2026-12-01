import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const automation = await prisma.automation.findFirst({
    where: { id, userId: user.id },
    include: {
      igAccount: {
        select: { id: true, username: true, isDemo: true, accountType: true },
      },
    },
  });

  if (!automation) {
    return NextResponse.json({ error: "Automation not found." }, { status: 404 });
  }

  return NextResponse.json({ automation });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.automation.findFirst({
    where: { id, userId: user.id },
  });

  if (!existing) {
    return NextResponse.json({ error: "Automation not found." }, { status: 404 });
  }

  try {
    const body = await req.json();
    const updateData: {
      name?: string;
      triggerType?: string;
      triggerKeywords?: string;
      isActive?: boolean;
      flowData?: string;
    } = {};

    if (typeof body.name === "string") updateData.name = body.name.trim();
    if (typeof body.triggerType === "string")
      updateData.triggerType = body.triggerType;
    if (body.triggerKeywords !== undefined) {
      updateData.triggerKeywords = Array.isArray(body.triggerKeywords)
        ? JSON.stringify(body.triggerKeywords)
        : typeof body.triggerKeywords === "string"
          ? body.triggerKeywords
          : JSON.stringify([]);
    }
    if (typeof body.isActive === "boolean") updateData.isActive = body.isActive;
    if (body.flowData !== undefined) {
      updateData.flowData =
        typeof body.flowData === "string"
          ? body.flowData
          : JSON.stringify(body.flowData);
    }

    const automation = await prisma.automation.update({
      where: { id },
      data: updateData,
      include: {
        igAccount: {
          select: { id: true, username: true, isDemo: true },
        },
      },
    });

    return NextResponse.json({ automation });
  } catch (err) {
    console.error("Update automation error:", err);
    return NextResponse.json(
      { error: "Failed to update automation." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.automation.findFirst({
    where: { id, userId: user.id },
  });

  if (!existing) {
    return NextResponse.json({ error: "Automation not found." }, { status: 404 });
  }

  await prisma.automation.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
