"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Instagram,
  KeyRound,
  Loader2,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";

interface AccountRow {
  id: string;
  igUserId: string;
  username: string;
  accountType: string;
  isConnected: boolean;
  isDemo: boolean;
  tokenExpiresAt: string | null;
}

export default function SettingsPage() {
  const [metaAppId, setMetaAppId] = useState("");
  const [metaAppSecret, setMetaAppSecret] = useState("");
  const [hasMetaAppSecret, setHasMetaAppSecret] = useState(false);
  const [webhookVerifyToken, setWebhookVerifyToken] = useState(
    "flowgram_verify_token_2026"
  );
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [accessTokenInput, setAccessTokenInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [connectingToken, setConnectingToken] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [origin, setOrigin] = useState("http://localhost:3000");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data.settings) {
          setMetaAppId(data.settings.metaAppId || "");
          setHasMetaAppSecret(Boolean(data.settings.hasMetaAppSecret));
          setWebhookVerifyToken(
            data.settings.webhookVerifyToken || "flowgram_verify_token_2026"
          );
        }
        setAccounts(data.accounts || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const webhookUrl = `${origin}/api/webhooks/instagram`;
  const oauthRedirectUri = `${origin}/api/meta/oauth/callback`;
  const oauthAuthorizeUrl = metaAppId
    ? `https://www.instagram.com/oauth/authorize?enable_fb_login=0&force_authentication=1&client_id=${encodeURIComponent(
        metaAppId
      )}&redirect_uri=${encodeURIComponent(
        oauthRedirectUri
      )}&response_type=code&scope=instagram_business_basic,instagram_business_manage_messages,instagram_business_manage_comments`
    : "";

  async function saveMetaConfig(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setStatusMsg("");
    setErrorMsg("");
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        metaAppId,
        metaAppSecret,
        webhookVerifyToken,
      }),
    });
    const data = await res.json();
    setSavingSettings(false);
    if (!res.ok) {
      setErrorMsg(data.error || "Failed to save Meta settings.");
      return;
    }
    setHasMetaAppSecret(data.settings.hasMetaAppSecret);
    setMetaAppSecret("");
    setStatusMsg("Meta Developer App settings saved.");
  }

  async function connectViaToken(e: React.FormEvent) {
    e.preventDefault();
    if (!accessTokenInput.trim()) return;
    setConnectingToken(true);
    setErrorMsg("");
    setStatusMsg("");
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "connect_token",
        accessToken: accessTokenInput.trim(),
      }),
    });
    const data = await res.json();
    setConnectingToken(false);
    if (!res.ok) {
      setErrorMsg(data.error || "Failed to connect Instagram account.");
      return;
    }
    setAccessTokenInput("");
    setStatusMsg(`Connected @${data.account.username} via Meta Graph API!`);
    setAccounts((prev) => {
      const exists = prev.some((a) => a.id === data.account.id);
      return exists
        ? prev.map((a) => (a.id === data.account.id ? data.account : a))
        : [...prev, data.account];
    });
  }

  async function disconnectAccount(accountId: string) {
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "disconnect", accountId }),
    });
    if (res.ok) {
      setAccounts((prev) => prev.filter((a) => a.id !== accountId));
    }
  }

  function copyWebhook() {
    navigator.clipboard.writeText(webhookUrl);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  }

  if (loading) {
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-pink-600" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Meta API Setup &amp; Instagram Connection
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Connect your Instagram Professional (Business/Creator) account via
          official Meta Instagram Login OAuth or a Long-Lived Access Token. Never
          enter your Instagram password.
        </p>
      </div>

      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {statusMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Meta App Credentials */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
            <ShieldCheck className="w-5 h-5 text-pink-600" />
            1. Meta Developer App Credentials
          </h2>
          <form onSubmit={saveMetaConfig} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                META_APP_ID (Instagram App ID)
              </label>
              <input
                type="text"
                value={metaAppId}
                onChange={(e) => setMetaAppId(e.target.value)}
                placeholder="e.g., 123456789012345"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                META_APP_SECRET{" "}
                {hasMetaAppSecret && (
                  <span className="text-emerald-600 font-normal">
                    (Saved — leave blank to keep current)
                  </span>
                )}
              </label>
              <input
                type="password"
                value={metaAppSecret}
                onChange={(e) => setMetaAppSecret(e.target.value)}
                placeholder={
                  hasMetaAppSecret ? "••••••••••••••••" : "Enter Meta App Secret"
                }
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                WEBHOOK_VERIFY_TOKEN
              </label>
              <input
                type="text"
                value={webhookVerifyToken}
                onChange={(e) => setWebhookVerifyToken(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-pink-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {savingSettings ? "Saving..." : "Save Meta App Config"}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Webhook Callback URL (Paste in Meta App Dashboard)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={webhookUrl}
                className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700"
              />
              <button
                type="button"
                onClick={copyWebhook}
                className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1"
              >
                {copiedWebhook ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Connect Instagram Account */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2 mb-4">
              <Instagram className="w-5 h-5 text-pink-600" />
              2. Connect Instagram Professional Account
            </h2>

            {oauthAuthorizeUrl ? (
              <a
                href={oauthAuthorizeUrl}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-pink-600 to-violet-600 hover:from-pink-500 hover:to-violet-500 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm mb-4"
              >
                <Instagram className="w-4 h-4" />
                Continue with Instagram (Official OAuth)
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
                Save your <strong>META_APP_ID</strong> on the left to enable
                one-click Instagram OAuth, or paste a Long-Lived Access Token
                below.
              </p>
            )}

            <form onSubmit={connectViaToken} className="space-y-3">
              <label className="block text-xs font-semibold text-slate-700">
                Or Connect with Long-Lived Instagram Access Token
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    value={accessTokenInput}
                    onChange={(e) => setAccessTokenInput(e.target.value)}
                    placeholder="IGQWRP..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-pink-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={connectingToken}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {connectingToken ? "Verifying..." : "Connect"}
                </button>
              </div>
            </form>

            <div className="mt-5 space-y-2.5">
              <p className="text-xs font-semibold text-slate-500 uppercase">
                Connected Accounts ({accounts.length})
              </p>
              {accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      @{acc.username}
                    </p>
                    <p className="text-xs text-slate-500">
                      ID: {acc.igUserId} •{" "}
                      {acc.isDemo ? "Demo Sandbox" : "Live Graph API"}
                    </p>
                  </div>
                  {!acc.isDemo && (
                    <button
                      onClick={() => disconnectAccount(acc.id)}
                      className="p-2 text-slate-400 hover:text-rose-600"
                      title="Disconnect account"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Step-by-step Meta Developer Checklist */}
          <div className="bg-slate-950 text-slate-200 rounded-2xl border border-slate-800 p-6">
            <h3 className="font-semibold text-white text-sm mb-3">
              Meta Developer Setup Checklist (100% Free)
            </h3>
            <ol className="space-y-2 text-xs text-slate-300 list-decimal list-inside leading-relaxed">
              <li>
                Create a free app at{" "}
                <span className="text-pink-400">developers.facebook.com</span>{" "}
                and add the <strong>Instagram</strong> product (API setup with
                Instagram Login).
              </li>
              <li>
                Add OAuth Redirect URI:{" "}
                <code className="text-emerald-300">{oauthRedirectUri}</code>
              </li>
              <li>
                Under <strong>Webhooks</strong>, set Callback URL to{" "}
                <code className="text-emerald-300">{webhookUrl}</code> and
                Verify Token to{" "}
                <code className="text-emerald-300">{webhookVerifyToken}</code>.
              </li>
              <li>
                Subscribe to webhook fields: <code>comments</code> and{" "}
                <code>messages</code>.
              </li>
              <li>
                For local testing, expose port 3000 using a free tunnel like{" "}
                <code>cloudflared tunnel --url http://localhost:3000</code>.
              </li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
