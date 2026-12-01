"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  GitBranch,
  Instagram,
  Loader2,
  Send,
  TrendingUp,
  Users,
  Workflow,
} from "lucide-react";

interface DashboardData {
  kpis: {
    totalDmsSent: number;
    activeFlows: number;
    totalFlows: number;
    capturedLeads: number;
    conversionRate: number;
    totalExecutions: number;
  };
  accounts: Array<{
    id: string;
    igUserId: string;
    username: string;
    accountType: string;
    isConnected: boolean;
    isDemo: boolean;
  }>;
  recentLogs: Array<{
    id: string;
    triggerEvent: string;
    status: string;
    details: string;
    createdAt: string;
    automation: { id: string; name: string; triggerType: string };
    contact: { id: string; username: string } | null;
  }>;
  topAutomations: Array<{
    id: string;
    name: string;
    triggerType: string;
    isActive: boolean;
    executionsCount: number;
  }>;
}

export default function DashboardOverviewPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-pink-600" />
      </div>
    );
  }

  const kpiCards = [
    {
      label: "Total DMs Sent",
      value: data.kpis.totalDmsSent,
      sub: "Outbound automated & manual replies",
      icon: Send,
      color: "text-pink-600 bg-pink-50 border-pink-100",
    },
    {
      label: "Active Flows",
      value: `${data.kpis.activeFlows} / ${data.kpis.totalFlows}`,
      sub: "Live triggers listening",
      icon: GitBranch,
      color: "text-violet-600 bg-violet-50 border-violet-100",
    },
    {
      label: "Captured Leads",
      value: data.kpis.capturedLeads,
      sub: "Unique Instagram contacts",
      icon: Users,
      color: "text-blue-600 bg-blue-50 border-blue-100",
    },
    {
      label: "Conversion Rate",
      value: `${data.kpis.conversionRate}%`,
      sub: `${data.kpis.totalExecutions} total executions`,
      icon: TrendingUp,
      color: "text-emerald-600 bg-emerald-50 border-emerald-100",
    },
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Workspace Overview
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Real-time Instagram automation metrics powered by your local SQLite
            database.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/simulator"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-semibold shadow-sm transition"
          >
            <Bot className="w-4 h-4 text-pink-600" />
            Open Live Simulator
          </Link>
          <Link
            href="/dashboard/automations"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-violet-600 hover:from-pink-500 hover:to-violet-500 text-white text-sm font-semibold shadow-sm transition"
          >
            <Workflow className="w-4 h-4" />
            Manage Automations
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </span>
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center ${card.color}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-3xl font-bold text-slate-900 mt-3">
                {card.value}
              </p>
              <p className="text-xs text-slate-500 mt-1">{card.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Connected Accounts & Top Flows */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                <Instagram className="w-4 h-4 text-pink-600" />
                Connected Accounts
              </h2>
              <Link
                href="/dashboard/settings"
                className="text-xs font-medium text-pink-600 hover:text-pink-700"
              >
                Configure
              </Link>
            </div>
            <div className="space-y-3">
              {data.accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      @{acc.username}
                    </p>
                    <p className="text-xs text-slate-500">
                      {acc.accountType} •{" "}
                      {acc.isDemo ? "Demo Sandbox" : "Live Meta API"}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Connected
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-slate-900">Top Automations</h2>
              <Link
                href="/dashboard/automations"
                className="text-xs font-medium text-pink-600 hover:text-pink-700"
              >
                View All
              </Link>
            </div>
            <div className="space-y-2.5">
              {data.topAutomations.map((auto) => (
                <Link
                  key={auto.id}
                  href={`/dashboard/builder/${auto.id}`}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 border border-slate-100 transition"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {auto.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {auto.triggerType} • {auto.executionsCount} runs
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-400" />
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Execution Logs */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <Activity className="w-4 h-4 text-violet-600" />
              Recent Execution Logs
            </h2>
            <Link
              href="/dashboard/logs"
              className="text-xs font-medium text-pink-600 hover:text-pink-700"
            >
              Full Logs
            </Link>
          </div>
          {data.recentLogs.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No executions yet. Try the Live Simulator!
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentLogs.map((log) => {
                let summary = log.details;
                try {
                  const parsed = JSON.parse(log.details);
                  summary = parsed.summary || log.details;
                } catch {
                  // use raw
                }
                return (
                  <div
                    key={log.id}
                    className="py-3 flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {log.automation.name}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                          {log.triggerEvent}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{summary}</p>
                      {log.contact && (
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Contact: @{log.contact.username}
                        </p>
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${
                        log.status === "SUCCESS"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : log.status === "SKIPPED"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                      }`}
                    >
                      {log.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
