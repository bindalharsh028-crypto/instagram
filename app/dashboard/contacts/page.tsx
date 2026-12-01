"use client";

import { useEffect, useState } from "react";
import { Loader2, Search, Tag, Users } from "lucide-react";

interface ContactRow {
  id: string;
  igScopedId: string;
  username: string;
  fullName: string | null;
  tags: string;
  lastInteractionAt: string;
  igAccount: { username: string; isDemo: boolean };
  _count: { messages: number; executionLogs: number };
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState<ContactRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetch("/api/contacts")
      .then((res) => res.json())
      .then((data) => {
        setContacts(data.contacts || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = contacts.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.username.toLowerCase().includes(q) ||
      (c.fullName || "").toLowerCase().includes(q) ||
      c.tags.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Contacts &amp; Captured Leads
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Every Instagram user who interacted with your posts, stories, or DMs.
          </p>
        </div>

        <div className="relative w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search username or tag..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-pink-500"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-pink-600" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">
            No contacts found. Run the Live Simulator to capture your first lead!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Instagram User</th>
                  <th className="px-5 py-3.5">Connected Page</th>
                  <th className="px-5 py-3.5">Tags</th>
                  <th className="px-5 py-3.5">Messages</th>
                  <th className="px-5 py-3.5">Last Interaction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => {
                  let tagList: string[] = [];
                  try {
                    tagList = JSON.parse(c.tags);
                  } catch {
                    tagList = [];
                  }
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">
                          @{c.username}
                        </p>
                        <p className="text-xs text-slate-500">
                          {c.fullName || c.igScopedId}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        @{c.igAccount.username}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {tagList.length > 0 ? (
                            tagList.map((t) => (
                              <span
                                key={t}
                                className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"
                              >
                                <Tag className="w-2.5 h-2.5" />
                                {t}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 font-medium">
                        {c._count.messages}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {new Date(c.lastInteractionAt).toLocaleString()}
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
