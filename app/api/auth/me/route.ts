import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
    },
  });

  return NextResponse.json({ user, accounts });
}
