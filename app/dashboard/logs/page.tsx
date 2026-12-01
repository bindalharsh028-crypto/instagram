"use client";

import { useEffect, useState } from "react";
import { Activity, Loader2 } from "lucide-react";

interface LogRow {
  id: string;
  triggerEvent: string;
  status: string;
  details: string;
  createdAt: string;
  automation: { id: string; name: string; triggerType: string };
  contact: { id: string; username: string; fullName: string | null } | null;
}

export default function ExecutionLogsPage() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/logs")
      .then((res) => res.json())
      .then((data) => {
        setLogs(data.logs || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Activity className="w-6 h-6 text-violet-600" />
          Execution Logs
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Audit trail of every webhook and simulator automation run.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-pink-600" />
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">
            No execution logs recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Automation</th>
                  <th className="px-5 py-3.5">Trigger</th>
                  <th className="px-5 py-3.5">Contact</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Details</th>
                  <th className="px-5 py-3.5">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => {
                  let summary = log.details;
                  try {
                    const parsed = JSON.parse(log.details);
                    summary = parsed.summary || log.details;
                  } catch {
                    // keep raw
                  }
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        {log.automation.name}
                      </td>
                      <td className="px-5 py-3.5 text-xs font-mono text-slate-600">
                        {log.triggerEvent}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-700">
                        {log.contact ? `@${log.contact.username}` : "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                            log.status === "SUCCESS"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : log.status === "SKIPPED"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 max-w-md truncate">
                        {summary}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
