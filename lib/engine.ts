import { prisma } from "./prisma";
import { sendInstagramDM, sendInstagramPrivateReply } from "./meta";
import type {
  ExecutionTraceStep,
  FlowEdge,
  FlowGraph,
  FlowNode,
  TriggerType,
} from "./types";

export interface AutomationEventInput {
  igAccountId?: string;
  igUserId?: string;
  triggerType: TriggerType;
  senderIgId: string;
  senderUsername: string;
  senderFullName?: string;
  text: string;
  commentId?: string;
  mediaId?: string;
  isSimulated: boolean;
  targetAutomationId?: string;
}

export interface OutboundReplyPreview {
  text: string;
  buttonLabel?: string;
  buttonUrl?: string;
  messageType: string;
  deliveredViaMetaApi: boolean;
  metaError?: string;
}

export interface AutomationExecutionResult {
  ok: boolean;
  accountUsername?: string;
  matchedCount: number;
  traceSteps: ExecutionTraceStep[];
  outboundReplies: OutboundReplyPreview[];
  contactId?: string;
  appliedTags: string[];
  error?: string;
}

function parseKeywords(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((k) => String(k).trim()).filter(Boolean);
    }
  } catch {
    // fallback comma split
  }
  return raw
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
}

function matchesKeywords(
  text: string,
  keywords: string[],
  mode: "contains" | "exact" = "contains"
): boolean {
  if (keywords.length === 0) return true;
  const normalizedText = text.trim().toLowerCase();
  return keywords.some((kw) => {
    const normalizedKw = kw.trim().toLowerCase();
    if (!normalizedKw) return false;
    if (mode === "exact") {
      return normalizedText === normalizedKw;
    }
    return normalizedText.includes(normalizedKw);
  });
}

function interpolateVariables(template: string, username: string): string {
  return template
    .replace(/\{username\}/gi, username)
    .replace(/\{\{username\}\}/gi, username);
}

/**
 * Core Backend Automation Execution Engine.
 * Handles both live Meta Webhook events and Live Simulator events.
 */
export async function executeAutomationEvent(
  input: AutomationEventInput
): Promise<AutomationExecutionResult> {
  const igAccount = input.igAccountId
    ? await prisma.instagramAccount.findUnique({
        where: { id: input.igAccountId },
      })
    : input.igUserId
      ? await prisma.instagramAccount.findFirst({
          where: { igUserId: input.igUserId },
        })
      : null;

  if (!igAccount) {
    return {
      ok: false,
      matchedCount: 0,
      traceSteps: [],
      outboundReplies: [],
      appliedTags: [],
      error: "Connected Instagram account not found.",
    };
  }

  // Upsert Contact & Conversation
  const existingContact = await prisma.contact.findUnique({
    where: {
      igAccountId_igScopedId: {
        igAccountId: igAccount.id,
        igScopedId: input.senderIgId,
      },
    },
  });

  // Check Meta 24-hour messaging window if this wasn't an inbound message
  // Note: Inbound COMMENT triggers Private Reply; Inbound DM/STORY_REPLY opens a fresh 24h window.
  const now = new Date();
  const contact = existingContact
    ? await prisma.contact.update({
        where: { id: existingContact.id },
        data: {
          username: input.senderUsername || existingContact.username,
          fullName: input.senderFullName || existingContact.fullName,
          lastInteractionAt: now,
        },
      })
    : await prisma.contact.create({
        data: {
          userId: igAccount.userId,
          igAccountId: igAccount.id,
          igScopedId: input.senderIgId,
          username: input.senderUsername,
          fullName: input.senderFullName || input.senderUsername,
          tags: "[]",
          lastInteractionAt: now,
        },
      });

  const conversation = await prisma.conversation.upsert({
    where: {
      igAccountId_contactId: {
        igAccountId: igAccount.id,
        contactId: contact.id,
      },
    },
    create: {
      userId: igAccount.userId,
      igAccountId: igAccount.id,
      contactId: contact.id,
      lastMessageAt: now,
    },
    update: {
      lastMessageAt: now,
    },
  });

  const inboundType =
    input.triggerType === "COMMENT"
      ? "COMMENT_REPLY"
      : input.triggerType === "STORY_REPLY"
        ? "STORY_REPLY"
        : "TEXT";

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      contactId: contact.id,
      direction: "INBOUND",
      text: input.text,
      messageType: inboundType,
      isSimulated: input.isSimulated,
    },
  });

  // Find candidate automations
  const automations = await prisma.automation.findMany({
    where: {
      igAccountId: igAccount.id,
      triggerType: input.triggerType,
      ...(input.targetAutomationId
        ? { id: input.targetAutomationId }
        : { isActive: true }),
    },
    orderBy: { createdAt: "asc" },
  });

  const traceSteps: ExecutionTraceStep[] = [];
  const outboundReplies: OutboundReplyPreview[] = [];
  let matchedCount = 0;
  let currentTags: string[] = parseKeywords(contact.tags);

  for (const automation of automations) {
    const triggerKeywords = parseKeywords(automation.triggerKeywords);
    const isKeywordMatch = matchesKeywords(input.text, triggerKeywords, "contains");

    if (!isKeywordMatch) {
      await prisma.executionLog.create({
        data: {
          automationId: automation.id,
          contactId: contact.id,
          triggerEvent: input.triggerType,
          status: "SKIPPED",
          details: JSON.stringify({
            summary: `Keyword mismatch. Expected one of [${triggerKeywords.join(
              ", "
            )}], received "${input.text}"`,
            simulated: input.isSimulated,
          }),
        },
      });
      continue;
    }

    matchedCount++;

    let graph: FlowGraph = { nodes: [], edges: [] };
    try {
      graph = JSON.parse(automation.flowData) as FlowGraph;
    } catch {
      graph = { nodes: [], edges: [] };
    }

    const nodeMap = new Map<string, FlowNode>();
    for (const n of graph.nodes || []) {
      nodeMap.set(n.id, n);
    }

    const triggerNode =
      (graph.nodes || []).find((n) => n.type === "trigger") || graph.nodes?.[0];

    if (!triggerNode) {
      await prisma.executionLog.create({
        data: {
          automationId: automation.id,
          contactId: contact.id,
          triggerEvent: input.triggerType,
          status: "FAILED",
          details: JSON.stringify({
            summary: "Flow has no trigger node configured.",
            simulated: input.isSimulated,
          }),
        },
      });
      continue;
    }

    const flowTrace: ExecutionTraceStep[] = [];
    const visited = new Set<string>();
    const queue: string[] = [triggerNode.id];
    let hasError = false;
    let isFirstReplyForComment = input.triggerType === "COMMENT";

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      if (visited.has(currentId)) continue;
      visited.add(currentId);

      const node = nodeMap.get(currentId);
      if (!node) continue;

      const outgoingEdges: FlowEdge[] = (graph.edges || []).filter(
        (e) => e.source === node.id
      );

      if (node.type === "trigger") {
        flowTrace.push({
          nodeId: node.id,
          nodeType: "trigger",
          label: node.data.label || "Trigger",
          status: "SUCCESS",
          detail: `Triggered by ${input.triggerType} from @${input.senderUsername}`,
          timestamp: new Date().toISOString(),
        });
        for (const edge of outgoingEdges) queue.push(edge.target);
      } else if (node.type === "condition") {
        const condRaw = String(
          node.data.conditionKeyword || node.data.keywords || ""
        );
        const condList = condRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const mode = node.data.matchMode === "exact" ? "exact" : "contains";
        const passed = matchesKeywords(input.text, condList, mode);

        flowTrace.push({
          nodeId: node.id,
          nodeType: "condition",
          label: node.data.label || "Condition",
          status: "SUCCESS",
          detail: passed
            ? `Condition TRUE (${mode}: "${condRaw || "any"}")`
            : `Condition FALSE (${mode}: "${condRaw}")`,
          timestamp: new Date().toISOString(),
        });

        const matchingEdges = outgoingEdges.filter((e) =>
          passed
            ? e.sourceHandle === "true" || !e.sourceHandle
            : e.sourceHandle === "false"
        );
        for (const edge of matchingEdges) queue.push(edge.target);
      } else if (node.type === "delay") {
        const rawSec = Number(node.data.delaySeconds ?? 1);
        const clampedSec = Math.min(Math.max(0, rawSec), 3);
        if (clampedSec > 0) {
          await new Promise((resolve) => setTimeout(resolve, clampedSec * 1000));
        }
        flowTrace.push({
          nodeId: node.id,
          nodeType: "delay",
          label: node.data.label || "Delay",
          status: "SUCCESS",
          detail: `Waited ${rawSec}s${rawSec > 3 ? " (capped to 3s in live run)" : ""}`,
          timestamp: new Date().toISOString(),
        });
        for (const edge of outgoingEdges) queue.push(edge.target);
      } else if (node.type === "send_dm") {
        const rawText = String(
          node.data.messageText || "Thanks for reaching out, @{username}!"
        );
        const finalText = interpolateVariables(rawText, input.senderUsername);
        const buttonLabel = node.data.buttonLabel
          ? String(node.data.buttonLabel).trim()
          : undefined;
        const buttonUrl = node.data.buttonUrl
          ? String(node.data.buttonUrl).trim()
          : undefined;

        let deliveredViaMetaApi = false;
        let metaError: string | undefined;

        // Only call Meta Graph API for real, non-simulated, non-demo accounts
        if (!input.isSimulated && !igAccount.isDemo && igAccount.accessToken) {
          if (isFirstReplyForComment && input.commentId) {
            const replyText =
              buttonLabel && buttonUrl
                ? `${finalText}\n\n${buttonLabel}: ${buttonUrl}`
                : finalText;
            const res = await sendInstagramPrivateReply({
              accessToken: igAccount.accessToken,
              commentId: input.commentId,
              text: replyText,
            });
            deliveredViaMetaApi = res.ok;
            metaError = res.error;
            isFirstReplyForComment = false;
          } else {
            const res = await sendInstagramDM({
              accessToken: igAccount.accessToken,
              recipientId: input.senderIgId,
              text: finalText,
              buttonLabel,
              buttonUrl,
            });
            deliveredViaMetaApi = res.ok;
            metaError = res.error;
          }
          if (!deliveredViaMetaApi) hasError = true;
        }

        const messageType =
          buttonLabel && buttonUrl ? "BUTTON_TEMPLATE" : "TEXT";

        await prisma.message.create({
          data: {
            conversationId: conversation.id,
            contactId: contact.id,
            direction: "OUTBOUND",
            text:
              buttonLabel && buttonUrl
                ? `${finalText}\n[${buttonLabel} -> ${buttonUrl}]`
                : finalText,
            messageType,
            isSimulated: input.isSimulated || igAccount.isDemo,
          },
        });

        outboundReplies.push({
          text: finalText,
          buttonLabel,
          buttonUrl,
          messageType,
          deliveredViaMetaApi,
          metaError,
        });

        flowTrace.push({
          nodeId: node.id,
          nodeType: "send_dm",
          label: node.data.label || "Send DM",
          status: metaError ? "FAILED" : "SUCCESS",
          detail: metaError
            ? `Meta API error: ${metaError}`
            : `Sent DM to @${input.senderUsername}${
                input.isSimulated || igAccount.isDemo
                  ? " (Simulated)"
                  : " (Meta Graph API)"
              }`,
          timestamp: new Date().toISOString(),
        });

        for (const edge of outgoingEdges) queue.push(edge.target);
      } else if (node.type === "tag_contact") {
        const newTags = String(node.data.tags || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);

        const merged = Array.from(new Set([...currentTags, ...newTags]));
        currentTags = merged;

        await prisma.contact.update({
          where: { id: contact.id },
          data: { tags: JSON.stringify(merged) },
        });

        flowTrace.push({
          nodeId: node.id,
          nodeType: "tag_contact",
          label: node.data.label || "Tag Contact",
          status: "SUCCESS",
          detail: `Applied tags: ${newTags.join(", ") || "none"}`,
          timestamp: new Date().toISOString(),
        });

        for (const edge of outgoingEdges) queue.push(edge.target);
      }
    }

    traceSteps.push(...flowTrace);

    await prisma.automation.update({
      where: { id: automation.id },
      data: { executionsCount: { increment: 1 } },
    });

    await prisma.executionLog.create({
      data: {
        automationId: automation.id,
        contactId: contact.id,
        triggerEvent: input.triggerType,
        status: hasError ? "FAILED" : "SUCCESS",
        details: JSON.stringify({
          summary: `Executed "${automation.name}" (${flowTrace.length} steps)`,
          simulated: input.isSimulated,
          steps: flowTrace,
        }),
      },
    });
  }

  return {
    ok: true,
    accountUsername: igAccount.username,
    matchedCount,
    traceSteps,
    outboundReplies,
    contactId: contact.id,
    appliedTags: currentTags,
  };
}
