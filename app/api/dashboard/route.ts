import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [
    totalDmsSent,
    activeFlows,
    totalFlows,
    capturedLeads,
    totalExecutions,
    successfulExecutions,
    accounts,
    recentLogs,
    topAutomations,
  ] = await Promise.all([
    prisma.message.count({
      where: {
        direction: "OUTBOUND",
        contact: { userId: user.id },
      },
    }),
    prisma.automation.count({
      where: { userId: user.id, isActive: true },
    }),
    prisma.automation.count({
      where: { userId: user.id },
    }),
    prisma.contact.count({
      where: { userId: user.id },
    }),
    prisma.executionLog.count({
      where: { automation: { userId: user.id } },
    }),
    prisma.executionLog.count({
      where: { automation: { userId: user.id }, status: "SUCCESS" },
    }),
    prisma.instagramAccount.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        igUserId: true,
        username: true,
        accountType: true,
        isConnected: true,
        isDemo: true,
      },
    }),
    prisma.executionLog.findMany({
      where: { automation: { userId: user.id } },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        automation: { select: { id: true, name: true, triggerType: true } },
        contact: { select: { id: true, username: true } },
      },
    }),
    prisma.automation.findMany({
      where: { userId: user.id },
      orderBy: { executionsCount: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        triggerType: true,
        isActive: true,
        executionsCount: true,
        updatedAt: true,
      },
    }),
  ]);

  const conversionRate =
    totalExecutions > 0
      ? Math.round((successfulExecutions / totalExecutions) * 100)
      : 0;

  return NextResponse.json({
    kpis: {
      totalDmsSent,
      activeFlows,
      totalFlows,
      capturedLeads,
      conversionRate,
      totalExecutions,
    },
    accounts,
    recentLogs,
    topAutomations,
  });
}
