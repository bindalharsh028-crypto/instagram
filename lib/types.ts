export type TriggerType = "COMMENT" | "DM_KEYWORD" | "STORY_REPLY";

export type FlowNodeType =
  | "trigger"
  | "condition"
  | "delay"
  | "send_dm"
  | "tag_contact";

export interface FlowNodeData extends Record<string, unknown> {
  label?: string;
  triggerType?: TriggerType;
  keywords?: string;
  matchMode?: "contains" | "exact";
  conditionKeyword?: string;
  delaySeconds?: number;
  messageText?: string;
  buttonLabel?: string;
  buttonUrl?: string;
  tags?: string;
}

export interface FlowNode {
  id: string;
  type: FlowNodeType;
  position: { x: number; y: number };
  data: FlowNodeData;
}

export interface FlowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  label?: string;
}

export interface FlowGraph {
  nodes: FlowNode[];
  edges: FlowEdge[];
}

export interface ExecutionTraceStep {
  nodeId: string;
  nodeType: string;
  label: string;
  status: "SUCCESS" | "SKIPPED" | "FAILED";
  detail: string;
  timestamp: string;
}
