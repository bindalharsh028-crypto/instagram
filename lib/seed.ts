import { prisma } from "./prisma";
import type { FlowGraph } from "./types";

const commentFlow: FlowGraph = {
  nodes: [
    {
      id: "trigger-1",
      type: "trigger",
      position: { x: 250, y: 40 },
      data: {
        label: "Comment on Post / Reel",
        triggerType: "COMMENT",
        keywords: "GUIDE, PDF, LINK",
      },
    },
    {
      id: "condition-1",
      type: "condition",
      position: { x: 250, y: 190 },
      data: {
        label: "Keyword Check",
        matchMode: "contains",
        conditionKeyword: "GUIDE, PDF, LINK",
      },
    },
    {
      id: "send-1",
      type: "send_dm",
      position: { x: 250, y: 350 },
      data: {
        label: "Send Lead Magnet DM",
        messageText:
          "Hey @{username}! Thanks for commenting. Here is your free Creator Growth Guide link:",
        buttonLabel: "Download Free Guide",
        buttonUrl: "https://example.com/creator-guide",
      },
    },
    {
      id: "tag-1",
      type: "tag_contact",
      position: { x: 250, y: 530 },
      data: {
        label: "Tag Lead",
        tags: "lead-magnet, comment-funnel",
      },
    },
  ],
  edges: [
    { id: "e1-2", source: "trigger-1", target: "condition-1" },
    {
      id: "e2-3",
      source: "condition-1",
      sourceHandle: "true",
      target: "send-1",
      label: "Matched",
    },
    { id: "e3-4", source: "send-1", target: "tag-1" },
  ],
};

const dmKeywordFlow: FlowGraph = {
  nodes: [
    {
      id: "trigger-1",
      type: "trigger",
      position: { x: 250, y: 40 },
      data: {
        label: "Incoming DM Keyword",
        triggerType: "DM_KEYWORD",
        keywords: "PRICE, PRICING, COST",
      },
    },
    {
      id: "delay-1",
      type: "delay",
      position: { x: 250, y: 190 },
      data: {
        label: "Natural Typing Delay",
        delaySeconds: 1,
      },
    },
    {
      id: "send-1",
      type: "send_dm",
      position: { x: 250, y: 340 },
      data: {
        label: "Send Pricing Info",
        messageText:
          "Hi @{username}! FlowGram is 100% open-source and free to self-host. Check out our docs & setup guide below:",
        buttonLabel: "View Setup Guide",
        buttonUrl: "https://example.com/pricing",
      },
    },
    {
      id: "tag-1",
      type: "tag_contact",
      position: { x: 250, y: 520 },
      data: {
        label: "Tag Pricing Inquiry",
        tags: "pricing-inquiry, warm-lead",
      },
    },
  ],
  edges: [
    { id: "e1-2", source: "trigger-1", target: "delay-1" },
    { id: "e2-3", source: "delay-1", target: "send-1" },
    { id: "e3-4", source: "send-1", target: "tag-1" },
  ],
};

const storyReplyFlow: FlowGraph = {
  nodes: [
    {
      id: "trigger-1",
      type: "trigger",
      position: { x: 250, y: 40 },
      data: {
        label: "Story Reply Trigger",
        triggerType: "STORY_REPLY",
        keywords: "VIP, YES, ACCESS",
      },
    },
    {
      id: "send-1",
      type: "send_dm",
      position: { x: 250, y: 210 },
      data: {
        label: "Send VIP Invite",
        messageText:
          "You're on the list, @{username}! Welcome to the VIP early-access community.",
        buttonLabel: "Join VIP Community",
        buttonUrl: "https://example.com/vip",
      },
    },
    {
      id: "tag-1",
      type: "tag_contact",
      position: { x: 250, y: 390 },
      data: {
        label: "Tag VIP",
        tags: "vip-story, early-access",
      },
    },
  ],
  edges: [
    { id: "e1-2", source: "trigger-1", target: "send-1" },
    { id: "e2-3", source: "send-1", target: "tag-1" },
  ],
};

/**
 * Automatically seeds a Demo Instagram account, 3 pre-built automation flows,
 * sample contacts, conversations, and execution logs when a new user registers.
 */
export async function seedUserWorkspace(userId: string, userName: string) {
  const cleanHandle =
    userName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 12) || "creator";

  const demoAccount = await prisma.instagramAccount.create({
    data: {
      userId,
      igUserId: `demo_${userId.slice(-8)}`,
      username: `${cleanHandle}_studio_demo`,
      accountType: "CREATOR",
      isConnected: true,
      isDemo: true,
      accessToken: "DEMO_SANDBOX_TOKEN",
    },
  });

  const autoComment = await prisma.automation.create({
    data: {
      userId,
      igAccountId: demoAccount.id,
      name: "Comment-to-DM Lead Magnet",
      triggerType: "COMMENT",
      triggerKeywords: JSON.stringify(["GUIDE", "PDF", "LINK"]),
      isActive: true,
      flowData: JSON.stringify(commentFlow),
      executionsCount: 1,
    },
  });

  const autoDm = await prisma.automation.create({
    data: {
      userId,
      igAccountId: demoAccount.id,
      name: "DM Keyword Auto-Responder",
      triggerType: "DM_KEYWORD",
      triggerKeywords: JSON.stringify(["PRICE", "PRICING", "COST"]),
      isActive: true,
      flowData: JSON.stringify(dmKeywordFlow),
      executionsCount: 1,
    },
  });

  await prisma.automation.create({
    data: {
      userId,
      igAccountId: demoAccount.id,
      name: "Story Reply VIP Funnel",
      triggerType: "STORY_REPLY",
      triggerKeywords: JSON.stringify(["VIP", "YES", "ACCESS"]),
      isActive: true,
      flowData: JSON.stringify(storyReplyFlow),
      executionsCount: 0,
    },
  });

  const contact1 = await prisma.contact.create({
    data: {
      userId,
      igAccountId: demoAccount.id,
      igScopedId: "ig_demo_user_101",
      username: "alex_creates",
      fullName: "Alex Rivera",
      tags: JSON.stringify(["lead-magnet", "comment-funnel"]),
    },
  });

  const contact2 = await prisma.contact.create({
    data: {
      userId,
      igAccountId: demoAccount.id,
      igScopedId: "ig_demo_user_102",
      username: "maya_design",
      fullName: "Maya Lin",
      tags: JSON.stringify(["pricing-inquiry", "warm-lead"]),
    },
  });

  const conv1 = await prisma.conversation.create({
    data: {
      userId,
      igAccountId: demoAccount.id,
      contactId: contact1.id,
    },
  });

  const conv2 = await prisma.conversation.create({
    data: {
      userId,
      igAccountId: demoAccount.id,
      contactId: contact2.id,
    },
  });

  await prisma.message.createMany({
    data: [
      {
        conversationId: conv1.id,
        contactId: contact1.id,
        direction: "INBOUND",
        text: "Can you send me the GUIDE please!",
        messageType: "COMMENT_REPLY",
        isSimulated: true,
      },
      {
        conversationId: conv1.id,
        contactId: contact1.id,
        direction: "OUTBOUND",
        text: "Hey @alex_creates! Thanks for commenting. Here is your free Creator Growth Guide link:",
        messageType: "BUTTON_TEMPLATE",
        isSimulated: true,
      },
      {
        conversationId: conv2.id,
        contactId: contact2.id,
        direction: "INBOUND",
        text: "Hey, what is the pricing for this?",
        messageType: "TEXT",
        isSimulated: true,
      },
      {
        conversationId: conv2.id,
        contactId: contact2.id,
        direction: "OUTBOUND",
        text: "Hi @maya_design! FlowGram is 100% open-source and free to self-host. Check out our docs & setup guide below:",
        messageType: "BUTTON_TEMPLATE",
        isSimulated: true,
      },
    ],
  });

  await prisma.executionLog.createMany({
    data: [
      {
        automationId: autoComment.id,
        contactId: contact1.id,
        triggerEvent: "COMMENT",
        status: "SUCCESS",
        details: JSON.stringify({
          summary: "Matched keyword GUIDE and sent Private Reply DM",
          simulated: true,
        }),
      },
      {
        automationId: autoDm.id,
        contactId: contact2.id,
        triggerEvent: "DM_KEYWORD",
        status: "SUCCESS",
        details: JSON.stringify({
          summary: "Matched keyword PRICING and replied with button template",
          simulated: true,
        }),
      },
    ],
  });

  return { demoAccount };
}
