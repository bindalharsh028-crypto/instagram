"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import {
  Clock,
  GitFork,
  MessageSquare,
  Tag,
  Zap,
} from "lucide-react";
import type { FlowNodeData } from "@/lib/types";

export function TriggerNode({ data, selected }: NodeProps) {
  const d = data as FlowNodeData;
  return (
    <div
      className={`w-64 rounded-xl bg-white border-2 shadow-md overflow-hidden transition ${
        selected ? "border-pink-500 ring-2 ring-pink-200" : "border-pink-200"
      }`}
    >
      <div className="px-3 py-2 bg-gradient-to-r from-pink-600 to-rose-500 text-white flex items-center gap-2">
        <Zap className="w-4 h-4" />
        <span className="text-xs font-bold uppercase tracking-wider">
          Trigger
        </span>
      </div>
      <div className="p-3">
        <p className="text-sm font-semibold text-slate-900">
          {d.label || "Instagram Trigger"}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Event:{" "}
          <span className="font-mono text-pink-600">
            {d.triggerType || "COMMENT"}
          </span>
        </p>
        {d.keywords && (
          <p className="text-xs text-slate-500 mt-1 truncate">
            Keywords: <span className="font-medium">{d.keywords}</span>
          </p>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-pink-600"
      />
    </div>
  );
}

export function ConditionNode({ data, selected }: NodeProps) {
  const d = data as FlowNodeData;
  return (
    <div
      className={`w-64 rounded-xl bg-white border-2 shadow-md overflow-hidden transition ${
        selected ? "border-amber-500 ring-2 ring-amber-200" : "border-amber-200"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-amber-500"
      />
      <div className="px-3 py-2 bg-amber-500 text-white flex items-center gap-2">
        <GitFork className="w-4 h-4" />
        <span className="text-xs font-bold uppercase tracking-wider">
          Condition
        </span>
      </div>
      <div className="p-3">
        <p className="text-sm font-semibold text-slate-900">
          {d.label || "Keyword Check"}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          {d.matchMode === "exact" ? "Exact match" : "Contains"}:{" "}
          <span className="font-mono text-amber-700">
            {d.conditionKeyword || "any"}
          </span>
        </p>
        <div className="flex justify-between text-[10px] font-bold mt-2 pt-1.5 border-t border-slate-100">
          <span className="text-emerald-600">TRUE</span>
          <span className="text-rose-500">FALSE</span>
        </div>
      </div>
      <Handle
        type="source"
        id="true"
        position={Position.Bottom}
        style={{ left: "30%" }}
        className="!bg-emerald-500"
      />
      <Handle
        type="source"
        id="false"
        position={Position.Bottom}
        style={{ left: "70%" }}
        className="!bg-rose-500"
      />
    </div>
  );
}

export function DelayNode({ data, selected }: NodeProps) {
  const d = data as FlowNodeData;
  return (
    <div
      className={`w-64 rounded-xl bg-white border-2 shadow-md overflow-hidden transition ${
        selected ? "border-sky-500 ring-2 ring-sky-200" : "border-sky-200"
      }`}
    >
      <Handle type="target" position={Position.Top} className="!bg-sky-500" />
      <div className="px-3 py-2 bg-sky-500 text-white flex items-center gap-2">
        <Clock className="w-4 h-4" />
        <span className="text-xs font-bold uppercase tracking-wider">Delay</span>
      </div>
      <div className="p-3">
        <p className="text-sm font-semibold text-slate-900">
          {d.label || "Smart Delay"}
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Wait{" "}
          <span className="font-semibold text-sky-700">
            {d.delaySeconds ?? 1}s
          </span>{" "}
          before next step
        </p>
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-sky-500"
      />
    </div>
  );
}

export function SendDmNode({ data, selected }: NodeProps) {
  const d = data as FlowNodeData;
  return (
    <div
      className={`w-64 rounded-xl bg-white border-2 shadow-md overflow-hidden transition ${
        selected
          ? "border-violet-500 ring-2 ring-violet-200"
          : "border-violet-200"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-violet-600"
      />
      <div className="px-3 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white flex items-center gap-2">
        <MessageSquare className="w-4 h-4" />
        <span className="text-xs font-bold uppercase tracking-wider">
          Send DM
        </span>
      </div>
      <div className="p-3">
        <p className="text-sm font-semibold text-slate-900">
          {d.label || "Send Instagram DM"}
        </p>
        <p className="text-xs text-slate-600 mt-1 line-clamp-2">
          {d.messageText || "Hey @{username}!"}
        </p>
        {d.buttonLabel && (
          <div className="mt-2 px-2 py-1 rounded bg-violet-50 border border-violet-200 text-[11px] font-semibold text-violet-700 text-center truncate">
            {d.buttonLabel}
          </div>
        )}
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-violet-600"
      />
    </div>
  );
}

export function TagContactNode({ data, selected }: NodeProps) {
  const d = data as FlowNodeData;
  return (
    <div
      className={`w-64 rounded-xl bg-white border-2 shadow-md overflow-hidden transition ${
        selected
          ? "border-emerald-500 ring-2 ring-emerald-200"
          : "border-emerald-200"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-emerald-600"
      />
      <div className="px-3 py-2 bg-emerald-600 text-white flex items-center gap-2">
        <Tag className="w-4 h-4" />
        <span className="text-xs font-bold uppercase tracking-wider">
          Tag Contact
        </span>
      </div>
      <div className="p-3">
        <p className="text-sm font-semibold text-slate-900">
          {d.label || "Apply Lead Tags"}
        </p>
        <p className="text-xs text-slate-500 mt-1 truncate">
          Tags: <span className="font-mono text-emerald-700">{d.tags || "lead"}</span>
        </p>
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-emerald-600"
      />
    </div>
  );
}

export const customNodeTypes = {
  trigger: TriggerNode,
  condition: ConditionNode,
  delay: DelayNode,
  send_dm: SendDmNode,
  tag_contact: TagContactNode,
};
