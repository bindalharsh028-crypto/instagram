"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GitBranch,
  Loader2,
  Pause,
  Play,
  Plus,
  Trash2,
  Workflow,
  X,
} from "lucide-react";

interface AutomationItem {
  id: string;
  name: string;
  triggerType: "COMMENT" | "DM_KEYWORD" | "STORY_REPLY";
  triggerKeywords: string;
  isActive: boolean;
  executionsCount: number;
  updatedAt: string;
  igAccount: {
    id: string;
    username: string;
    isDemo: boolean;
  };
}

export default function AutomationsListPage() {
  const router = useRouter();
  const [automations, setAutomations] = useState<AutomationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newTrigger, setNewTrigger] = useState<
    "COMMENT" | "DM_KEYWORD" | "STORY_REPLY"
  >("COMMENT");
  const [newKeywords, setNewKeywords] = useState("GUIDE, LINK");
  const [creating, setCreating] = useState(false);

  async function loadAutomations() {
    setLoading(true);
    const res = await fetch("/api/automations");
    if (res.ok) {
      const data = await res.json();
      setAutomations(data.automations || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadAutomations();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    const res = await fetch("/api/automations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName.trim(),
        triggerType: newTrigger,
        triggerKeywords: newKeywords
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    setCreating(false);
    if (res.ok) {
      const data = await res.json();
      setShowModal(false);
      setNewName("");
      router.push(`/dashboard/builder/${data.automation.id}`);
    }
  }

  async function toggleActive(item: AutomationItem) {
    const res = await fetch(`/api/automations/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    if (res.ok) {
      setAutomations((prev) =>
        prev.map((a) =>
          a.id === item.id ? { ...a, isActive: !item.isActive } : a
        )
      );
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/automations/${id}`, { method: "DELETE" });
    if (res.ok) {
      setAutomations((prev) => prev.filter((a) => a.id !== id));
    }
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Automations List
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Create, toggle, and visually edit your Instagram DM, Comment, and
            Story automation flows.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-violet-600 hover:from-pink-500 hover:to-violet-500 text-white text-sm font-semibold shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          New Automation Flow
        </button>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-pink-600" />
        </div>
      ) : automations.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <GitBranch className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-semibold text-slate-900">No automations yet</h3>
          <p className="text-sm text-slate-500 mt-1">
            Create your first Comment-to-DM or Keyword DM flow.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {automations.map((item) => {
            let keywords: string[] = [];
            try {
              keywords = JSON.parse(item.triggerKeywords);
            } catch {
              keywords = [];
            }

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                      {item.triggerType}
                    </span>
                    <button
                      onClick={() => toggleActive(item)}
                      className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border transition ${
                        item.isActive
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200"
                      }`}
                    >
                      {item.isActive ? (
                        <>
                          <Play className="w-3 h-3" /> Active
                        </>
                      ) : (
                        <>
                          <Pause className="w-3 h-3" /> Paused
                        </>
                      )}
                    </button>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mt-3">
                    {item.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Account: @{item.igAccount.username}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {keywords.length > 0 ? (
                      keywords.map((kw) => (
                        <span
                          key={kw}
                          className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono"
                        >
                          {kw}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        Matches all messages
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">
                    {item.executionsCount} runs
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDelete(item.id)}
                      title="Delete automation"
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <Link
                      href={`/dashboard/builder/${item.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
                    >
                      <Workflow className="w-3.5 h-3.5" />
                      Open Builder
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                Create Automation Flow
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Automation Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Reel Giveaway DM Funnel"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Trigger Event
                </label>
                <select
                  value={newTrigger}
                  onChange={(e) =>
                    setNewTrigger(
                      e.target.value as "COMMENT" | "DM_KEYWORD" | "STORY_REPLY"
                    )
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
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
                  value={newKeywords}
                  onChange={(e) => setNewKeywords(e.target.value)}
                  placeholder="GUIDE, LINK, FREE"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-violet-600 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {creating ? "Creating..." : "Create & Open Builder"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
