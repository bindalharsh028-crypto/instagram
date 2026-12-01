"use client";

import { useEffect, useState } from "react";
import { Inbox, Loader2, Send } from "lucide-react";

interface MessageItem {
  id: string;
  direction: "INBOUND" | "OUTBOUND";
  text: string;
  messageType: string;
  isSimulated: boolean;
  createdAt: string;
}

interface ConversationItem {
  id: string;
  lastMessageAt: string;
  contact: {
    id: string;
    username: string;
    fullName: string | null;
    lastInteractionAt: string;
  };
  igAccount: {
    id: string;
    username: string;
    isDemo: boolean;
  };
  messages: MessageItem[];
}

export default function InboxPage() {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadConversations() {
    const res = await fetch("/api/conversations");
    if (res.ok) {
      const data = await res.json();
      const list: ConversationItem[] = data.conversations || [];
      setConversations(list);
      if (!selectedId && list[0]) {
        setSelectedId(list[0].id);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    loadConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = conversations.find((c) => c.id === selectedId) || null;

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setError("");
    setSending(true);
    const res = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: selected.id,
        text: replyText.trim(),
      }),
    });
    const data = await res.json();
    setSending(false);
    if (!res.ok) {
      setError(data.error || "Failed to send message.");
      return;
    }
    setReplyText("");
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === selected.id
          ? { ...conv, messages: [...conv.messages, data.message] }
          : conv
      )
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-50">
      <div className="px-8 py-5 bg-white border-b border-slate-200 shrink-0">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Inbox className="w-5 h-5 text-pink-600" />
          Unified Instagram DM Inbox
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          View automated &amp; live conversations and reply within Meta&apos;s
          24-hour messaging window.
        </p>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-pink-600" />
        </div>
      ) : conversations.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
          No conversations yet. Trigger a flow in the Live Simulator first!
        </div>
      ) : (
        <div className="flex-1 flex min-h-0">
          {/* Left Conversation List */}
          <div className="w-80 bg-white border-r border-slate-200 overflow-y-auto shrink-0">
            {conversations.map((conv) => {
              const lastMsg = conv.messages[conv.messages.length - 1];
              const isSelected = conv.id === selectedId;
              return (
                <button
                  key={conv.id}
                  onClick={() => {
                    setSelectedId(conv.id);
                    setError("");
                  }}
                  className={`w-full text-left p-4 border-b border-slate-100 transition ${
                    isSelected ? "bg-pink-50/70 border-l-4 border-l-pink-600" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-slate-900">
                      @{conv.contact.username}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(conv.lastMessageAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-1">
                    {lastMsg?.text || "No messages"}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right Thread */}
          {selected && (
            <div className="flex-1 flex flex-col min-w-0">
              <div className="px-6 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900 text-sm">
                    @{selected.contact.username}
                  </p>
                  <p className="text-xs text-slate-500">
                    Via @{selected.igAccount.username}{" "}
                    {selected.igAccount.isDemo ? "(Demo Mode)" : "(Live API)"}
                  </p>
                </div>
                <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                  24h Window Active
                </span>
              </div>

              <div className="flex-1 p-6 overflow-y-auto space-y-3">
                {selected.messages.map((msg) => {
                  const isOutbound = msg.direction === "OUTBOUND";
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isOutbound ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-md px-4 py-2.5 rounded-2xl text-sm whitespace-pre-wrap shadow-sm ${
                          isOutbound
                            ? "bg-gradient-to-r from-pink-600 to-violet-600 text-white rounded-br-sm"
                            : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
                        }`}
                      >
                        {msg.text}
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 px-1">
                        {msg.messageType} •{" "}
                        {msg.isSimulated ? "Simulated" : "Meta API"} •{" "}
                        {new Date(msg.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={handleSendReply}
                className="p-4 bg-white border-t border-slate-200"
              >
                {error && (
                  <p className="text-xs text-rose-600 mb-2">{error}</p>
                )}
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Reply to @${selected.contact.username}...`}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    Send
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
