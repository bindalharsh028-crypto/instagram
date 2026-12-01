"use client";

import { useEffect, useState } from "react";
import {
  Bot,
  CheckCircle2,
  ExternalLink,
  Instagram,
  Loader2,
  MessageCircle,
  Send,
  Sparkles,
  Tag,
  Terminal,
} from "lucide-react";
import type { ExecutionTraceStep, TriggerType } from "@/lib/types";

interface AccountOption {
  id: string;
  username: string;
  isDemo: boolean;
}

interface SimulatorResponse {
  ok: boolean;
  accountUsername?: string;
  matchedCount: number;
  traceSteps: ExecutionTraceStep[];
  outboundReplies: Array<{
    text: string;
    buttonLabel?: string;
    buttonUrl?: string;
    messageType: string;
  }>;
  appliedTags: string[];
  error?: string;
}

export default function SimulatorPage() {
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [triggerType, setTriggerType] = useState<TriggerType>("COMMENT");
  const [senderUsername, setSenderUsername] = useState("sarah_creator");
  const [text, setText] = useState("Can you send me the GUIDE please?");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SimulatorResponse | null>(null);
  const [lastInboundText, setLastInboundText] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        const accs: AccountOption[] = data.accounts || [];
        setAccounts(accs);
        if (accs[0]) setSelectedAccountId(accs[0].id);
      });
  }, []);

  async function runSimulation(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!text.trim()) return;
    setRunning(true);
    setLastInboundText(text);
    try {
      const res = await fetch("/api/simulator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          igAccountId: selectedAccountId,
          triggerType,
          senderUsername,
          text,
        }),
      });
      const data = await res.json();
      setResult(data);
    } finally {
      setRunning(false);
    }
  }

  function applyPreset(type: TriggerType, presetText: string) {
    setTriggerType(type);
    setText(presetText);
  }

  const activeAccount = accounts.find((a) => a.id === selectedAccountId);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
          <Bot className="w-6 h-6 text-pink-600" />
          Live Demo &amp; Webhook Simulator
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Test Comment-to-DM, Keyword DM, and Story Reply flows in real time
          against your SQLite database before connecting a Meta Developer App.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Event Composer & Execution Trace */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="font-semibold text-slate-900">
                1. Simulate Incoming Instagram Event
              </h2>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    applyPreset("COMMENT", "Love this! Send me the GUIDE")
                  }
                  className="text-[11px] px-2.5 py-1 rounded-full bg-pink-50 text-pink-700 border border-pink-200 hover:bg-pink-100 font-medium"
                >
                  Preset: Comment &quot;GUIDE&quot;
                </button>
                <button
                  type="button"
                  onClick={() =>
                    applyPreset("DM_KEYWORD", "Hey, what is the PRICING?")
                  }
                  className="text-[11px] px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 font-medium"
                >
                  Preset: DM &quot;PRICING&quot;
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("STORY_REPLY", "VIP access please!")}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 font-medium"
                >
                  Preset: Story &quot;VIP&quot;
                </button>
              </div>
            </div>

            <form onSubmit={runSimulation} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Instagram Account
                  </label>
                  <select
                    value={selectedAccountId}
                    onChange={(e) => setSelectedAccountId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        @{acc.username} {acc.isDemo ? "(Demo)" : "(Live)"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Event Type
                  </label>
                  <select
                    value={triggerType}
                    onChange={(e) =>
                      setTriggerType(e.target.value as TriggerType)
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                  >
                    <option value="COMMENT">Comment on Post / Reel</option>
                    <option value="DM_KEYWORD">Incoming Direct Message</option>
                    <option value="STORY_REPLY">Story Reply</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Simulated Instagram Visitor Handle
                </label>
                <input
                  type="text"
                  value={senderUsername}
                  onChange={(e) => setSenderUsername(e.target.value)}
                  placeholder="sarah_creator"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {triggerType === "COMMENT"
                    ? "Comment Text"
                    : triggerType === "STORY_REPLY"
                      ? "Story Reply Message"
                      : "Direct Message Text"}
                </label>
                <textarea
                  rows={3}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Type a message containing your trigger keyword..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                />
              </div>

              <button
                type="submit"
                disabled={running}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-violet-600 hover:from-pink-500 hover:to-violet-500 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
              >
                {running ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Executing Automation Engine...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Trigger Simulated Webhook
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Execution Trace */}
          <div className="bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-sm flex items-center gap-2">
                <Terminal className="w-4 h-4 text-emerald-400" />
                Real-Time Engine Execution Trace
              </h2>
              {result && (
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">
                  {result.matchedCount} flow(s) matched
                </span>
              )}
            </div>

            {!result ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                Click &quot;Trigger Simulated Webhook&quot; above to inspect the
                node-by-node execution trace.
              </p>
            ) : result.error ? (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {result.error}
              </div>
            ) : result.traceSteps.length === 0 ? (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
                No active automation matched the keywords for{" "}
                <strong>{triggerType}</strong>. Check your trigger keywords in
                the Flow Builder!
              </div>
            ) : (
              <div className="space-y-3">
                {result.traceSteps.map((step, idx) => (
                  <div
                    key={`${step.nodeId}-${idx}`}
                    className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-start gap-3"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">
                          {step.label}{" "}
                          <span className="text-slate-400 font-normal">
                            ({step.nodeType})
                          </span>
                        </span>
                        <span className="text-[10px] font-mono text-emerald-400">
                          {step.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{step.detail}</p>
                    </div>
                  </div>
                ))}

                {result.appliedTags.length > 0 && (
                  <div className="pt-2 flex flex-wrap items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-xs text-slate-400">Contact Tags:</span>
                    {result.appliedTags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Instagram DM Phone Preview */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="w-full max-w-[360px] bg-slate-950 rounded-[40px] p-3 shadow-2xl border-4 border-slate-800 h-[640px] flex flex-col">
            <div className="bg-white rounded-[30px] flex-1 flex flex-col overflow-hidden">
              {/* Phone Header */}
              <div className="px-4 py-3.5 border-b border-slate-100 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 via-pink-600 to-violet-600 flex items-center justify-center text-white">
                  <Instagram className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    @{activeAccount?.username || "creator_studio_demo"}
                  </p>
                  <p className="text-[11px] text-emerald-600 font-medium">
                    Automated Inbox Preview
                  </p>
                </div>
              </div>

              {/* Chat Thread */}
              <div className="flex-1 p-4 space-y-3 overflow-y-auto bg-slate-50">
                {!result ? (
                  <div className="h-full flex flex-col items-center justify-center text-center px-4">
                    <MessageCircle className="w-10 h-10 text-slate-300 mb-2" />
                    <p className="text-xs text-slate-500">
                      Simulated Instagram DM replies will appear here instantly.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Simulated Inbound Event */}
                    <div className="flex flex-col items-end">
                      <span className="text-[10px] text-slate-400 mb-1">
                        @{senderUsername} ({triggerType})
                      </span>
                      <div className="max-w-[85%] px-3.5 py-2.5 rounded-2xl rounded-br-sm bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs leading-relaxed shadow-sm">
                        {lastInboundText}
                      </div>
                    </div>

                    {/* Bot Outbound Replies */}
                    {result.outboundReplies.map((reply, i) => (
                      <div key={i} className="flex flex-col items-start">
                        <span className="text-[10px] text-slate-400 mb-1">
                          @{activeAccount?.username} (Bot)
                        </span>
                        <div className="max-w-[88%] rounded-2xl rounded-bl-sm bg-white border border-slate-200 p-3 shadow-sm">
                          <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                            {reply.text}
                          </p>
                          {reply.buttonLabel && reply.buttonUrl && (
                            <a
                              href={reply.buttonUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-2.5 w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                            >
                              {reply.buttonLabel}
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>

              {/* Phone Footer */}
              <div className="p-3 border-t border-slate-100 bg-white flex items-center gap-2">
                <div className="flex-1 px-3 py-2 rounded-full bg-slate-100 text-xs text-slate-400">
                  Message...
                </div>
                <div className="w-8 h-8 rounded-full bg-pink-600 text-white flex items-center justify-center">
                  <Send className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
