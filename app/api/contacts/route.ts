import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contacts = await prisma.contact.findMany({
    where: { userId: user.id },
    orderBy: { lastInteractionAt: "desc" },
    include: {
      igAccount: { select: { username: true, isDemo: true } },
      _count: { select: { messages: true, executionLogs: true } },
    },
  });

  return NextResponse.json({ contacts });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const contactId = String(body.contactId || "");
    const tags = Array.isArray(body.tags)
      ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
      : [];

    const existing = await prisma.contact.findFirst({
      where: { id: contactId, userId: user.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Contact not found." }, { status: 404 });
    }

    const updated = await prisma.contact.update({
      where: { id: contactId },
      data: { tags: JSON.stringify(tags) },
    });

    return NextResponse.json({ contact: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update contact tags." },
      { status: 500 }
    );
  }
}
