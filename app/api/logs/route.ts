import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const logs = await prisma.executionLog.findMany({
    where: {
      automation: { userId: user.id },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      automation: {
        select: { id: true, name: true, triggerType: true },
      },
      contact: {
        select: { id: true, username: true, fullName: true },
      },
    },
  });

  return NextResponse.json({ logs });
}
