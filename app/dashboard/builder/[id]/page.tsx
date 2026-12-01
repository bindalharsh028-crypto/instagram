"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  addEdge,
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from "@xyflow/react";
import {
  ArrowLeft,
  Bot,
  Check,
  Clock,
  GitFork,
  Loader2,
  MessageSquare,
  Pause,
  Play,
  Save,
  Tag,
  Trash2,
} from "lucide-react";
import { customNodeTypes } from "@/components/flow/CustomNodes";
import type { FlowNodeData, FlowNodeType, TriggerType } from "@/lib/types";

interface AutomationRecord {
  id: string;
  name: string;
  triggerType: TriggerType;
  triggerKeywords: string;
  isActive: boolean;
  flowData: string;
  igAccount: {
    id: string;
    username: string;
    isDemo: boolean;
  };
}

export default function FlowBuilderPage() {
  const params = useParams<{ id: string }>();
  const automationId = params.id;

  const [automation, setAutomation] = useState<AutomationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [name, setName] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/automations/${automationId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.automation) {
          const auto: AutomationRecord = data.automation;
          setAutomation(auto);
          setName(auto.name);
          setIsActive(auto.isActive);
          try {
            const parsed = JSON.parse(auto.flowData);
            setNodes(parsed.nodes || []);
            setEdges(parsed.edges || []);
            if (parsed.nodes?.[0]?.id) {
              setSelectedNodeId(parsed.nodes[0].id);
            }
          } catch {
            setNodes([]);
            setEdges([]);
          }
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [automationId, setEdges, setNodes]);

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) => addEdge({ ...connection, animated: true }, eds));
    },
    [setEdges]
  );

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId]
  );

  function updateSelectedNodeData(patch: Partial<FlowNodeData>) {
    if (!selectedNodeId) return;
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selectedNodeId ? { ...n, data: { ...n.data, ...patch } } : n
      )
    );
  }

  function addNode(type: FlowNodeType) {
    const id = `${type}-${Date.now().toString().slice(-5)}`;
    const defaults: Record<FlowNodeType, FlowNodeData> = {
      trigger: {
        label: "Trigger",
        triggerType: "COMMENT",
        keywords: "GUIDE",
      },
      condition: {
        label: "Keyword Check",
        matchMode: "contains",
        conditionKeyword: "GUIDE",
      },
      delay: {
        label: "Smart Delay",
        delaySeconds: 2,
      },
      send_dm: {
        label: "Send DM",
        messageText: "Hey @{username}! Here is your link:",
        buttonLabel: "Open Resource",
        buttonUrl: "https://example.com",
      },
      tag_contact: {
        label: "Tag Contact",
        tags: "lead",
      },
    };

    const lastNode = nodes[nodes.length - 1];
    const newNode: Node = {
      id,
      type,
      position: {
        x: lastNode ? lastNode.position.x + 40 : 250,
        y: lastNode ? lastNode.position.y + 160 : 100,
      },
      data: defaults[type],
    };

    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(id);
  }

  function deleteSelectedNode() {
    if (!selectedNodeId) return;
    setNodes((nds) => nds.filter((n) => n.id !== selectedNodeId));
    setEdges((eds) =>
      eds.filter(
        (e) => e.source !== selectedNodeId && e.target !== selectedNodeId
      )
    );
    setSelectedNodeId(null);
  }

  async function handleSave(nextActive?: boolean) {
    if (!automation) return;
    setSaving(true);
    const activeState = nextActive !== undefined ? nextActive : isActive;

    const triggerNode = nodes.find((n) => n.type === "trigger");
    const triggerData = (triggerNode?.data || {}) as FlowNodeData;
    const triggerType = triggerData.triggerType || automation.triggerType;
    const keywordsArray = String(triggerData.keywords || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch(`/api/automations/${automation.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        triggerType,
        triggerKeywords: keywordsArray,
        isActive: activeState,
        flowData: { nodes, edges },
      }),
    });

    setSaving(false);
    if (res.ok) {
      setIsActive(activeState);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
    }
  }

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-pink-600" />
      </div>
    );
  }

  if (!automation) {
    return (
      <div className="p-8">
        <p className="text-slate-600">Automation not found.</p>
        <Link href="/dashboard/automations" className="text-pink-600 underline">
          Back to Automations
        </Link>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-100">
      {/* Top Toolbar */}
      <header className="h-16 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/dashboard/automations"
            className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="font-bold text-slate-900 bg-transparent border-b border-transparent focus:border-pink-500 focus:outline-none text-base truncate max-w-xs"
          />
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium hidden sm:inline-block">
            @{automation.igAccount.username}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => addNode("condition")}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold"
          >
            <GitFork className="w-3.5 h-3.5" /> + Condition
          </button>
          <button
            onClick={() => addNode("delay")}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-semibold"
          >
            <Clock className="w-3.5 h-3.5" /> + Delay
          </button>
          <button
            onClick={() => addNode("send_dm")}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-800 border border-violet-200 text-xs font-semibold"
          >
            <MessageSquare className="w-3.5 h-3.5" /> + Send DM
          </button>
          <button
            onClick={() => addNode("tag_contact")}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold"
          >
            <Tag className="w-3.5 h-3.5" /> + Tag
          </button>

          <div className="h-6 w-px bg-slate-200 mx-1" />

          <button
            onClick={() => handleSave(!isActive)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
              isActive
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-slate-100 text-slate-600 border-slate-200"
            }`}
          >
            {isActive ? (
              <>
                <Play className="w-3.5 h-3.5" /> Active
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" /> Paused
              </>
            )}
          </button>

          <Link
            href="/dashboard/simulator"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
          >
            <Bot className="w-3.5 h-3.5 text-pink-600" />
            Simulate
          </Link>

          <button
            onClick={() => handleSave()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-gradient-to-r from-pink-600 to-violet-600 hover:from-pink-500 hover:to-violet-500 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
          >
            {savedToast ? (
              <>
                <Check className="w-3.5 h-3.5" /> Saved
              </>
            ) : saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" /> Save Flow
              </>
            )}
          </button>
        </div>
      </header>

      {/* Canvas + Right Inspector */}
      <div className="flex-1 flex min-h-0">
        <div className="flex-1 h-full">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={customNodeTypes}
            onNodeClick={(_evt, node) => setSelectedNodeId(node.id)}
            fitView
          >
            <Background gap={16} size={1} color="#cbd5e1" />
            <Controls />
            <MiniMap />
          </ReactFlow>
        </div>

        {/* Right-side Node Inspector */}
        <aside className="w-80 bg-white border-l border-slate-200 p-5 overflow-y-auto shrink-0">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
            Node Inspector
          </h2>

          {!selectedNode ? (
            <p className="text-sm text-slate-500">
              Click any node on the canvas to edit its properties.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 uppercase">
                  {selectedNode.type}
                </span>
                {selectedNode.type !== "trigger" && (
                  <button
                    onClick={deleteSelectedNode}
                    className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 font-medium"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Node Label
                </label>
                <input
                  type="text"
                  value={String((selectedNode.data as FlowNodeData).label || "")}
                  onChange={(e) =>
                    updateSelectedNodeData({ label: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                />
              </div>

              {selectedNode.type === "trigger" && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Instagram Event
                    </label>
                    <select
                      value={
                        (selectedNode.data as FlowNodeData).triggerType ||
                        "COMMENT"
                      }
                      onChange={(e) =>
                        updateSelectedNodeData({
                          triggerType: e.target.value as TriggerType,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                    >
                      <option value="COMMENT">Comment on Post / Reel</option>
                      <option value="DM_KEYWORD">Incoming DM Keyword</option>
                      <option value="STORY_REPLY">Story Reply</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Trigger Keywords (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={String(
                        (selectedNode.data as FlowNodeData).keywords || ""
                      )}
                      onChange={(e) =>
                        updateSelectedNodeData({ keywords: e.target.value })
                      }
                      placeholder="GUIDE, PDF, LINK"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Leave empty to trigger on all incoming events.
                    </p>
                  </div>
                </>
              )}

              {selectedNode.type === "condition" && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Match Mode
                    </label>
                    <select
                      value={
                        (selectedNode.data as FlowNodeData).matchMode ||
                        "contains"
                      }
                      onChange={(e) =>
                        updateSelectedNodeData({
                          matchMode: e.target.value as "contains" | "exact",
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                    >
                      <option value="contains">Contains Keyword</option>
                      <option value="exact">Exact Match</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Keywords to Match
                    </label>
                    <input
                      type="text"
                      value={String(
                        (selectedNode.data as FlowNodeData).conditionKeyword ||
                          ""
                      )}
                      onChange={(e) =>
                        updateSelectedNodeData({
                          conditionKeyword: e.target.value,
                        })
                      }
                      placeholder="GUIDE, LINK"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                    />
                  </div>
                </>
              )}

              {selectedNode.type === "delay" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Wait Duration (seconds)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={Number(
                      (selectedNode.data as FlowNodeData).delaySeconds ?? 1
                    )}
                    onChange={(e) =>
                      updateSelectedNodeData({
                        delaySeconds: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                  />
                </div>
              )}

              {selectedNode.type === "send_dm" && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      DM Message Text
                    </label>
                    <textarea
                      rows={4}
                      value={String(
                        (selectedNode.data as FlowNodeData).messageText || ""
                      )}
                      onChange={(e) =>
                        updateSelectedNodeData({ messageText: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Supports <code>{"{username}"}</code> dynamic variable.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Optional Button Label
                    </label>
                    <input
                      type="text"
                      value={String(
                        (selectedNode.data as FlowNodeData).buttonLabel || ""
                      )}
                      onChange={(e) =>
                        updateSelectedNodeData({ buttonLabel: e.target.value })
                      }
                      placeholder="Download Guide"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Optional Button URL
                    </label>
                    <input
                      type="url"
                      value={String(
                        (selectedNode.data as FlowNodeData).buttonUrl || ""
                      )}
                      onChange={(e) =>
                        updateSelectedNodeData({ buttonUrl: e.target.value })
                      }
                      placeholder="https://example.com/guide"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                    />
                  </div>
                </>
              )}

              {selectedNode.type === "tag_contact" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={String((selectedNode.data as FlowNodeData).tags || "")}
                    onChange={(e) =>
                      updateSelectedNodeData({ tags: e.target.value })
                    }
                    placeholder="lead-magnet, vip"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                  />
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
