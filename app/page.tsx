import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  GitBranch,
  Instagram,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-fuchsia-600 via-pink-600 to-amber-500 flex items-center justify-center shadow-lg shadow-pink-500/20">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight">FlowGram</span>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              100% Open Source
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-gradient-to-r from-pink-600 to-violet-600 hover:from-pink-500 hover:to-violet-500 text-white shadow-lg shadow-pink-500/20 transition"
            >
              Launch Free Workspace
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="max-w-7xl mx-auto px-6 pt-20 pb-24 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs font-medium text-pink-300 mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            Official Meta Instagram Graph API v25.0+ • Zero Paid Dependencies
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight">
            Automate Instagram DMs, Comments &amp; Stories{" "}
            <span className="bg-gradient-to-r from-pink-400 via-fuchsia-400 to-amber-300 bg-clip-text text-transparent">
              Without Monthly Fees
            </span>
          </h1>
          <p className="mt-6 text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            FlowGram is a self-hosted, multi-tenant ManyChat alternative built on
            Next.js, React Flow, and SQLite. Design visual DM funnels, test
            instantly in the built-in Live Simulator, and connect official Meta
            webhooks in minutes.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-pink-600 to-violet-600 hover:from-pink-500 hover:to-violet-500 font-semibold text-white shadow-xl shadow-pink-500/25 transition"
            >
              Create Free Account
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 font-semibold text-slate-200 transition"
            >
              Open Existing Dashboard
            </Link>
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
            <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800">
              <div className="w-10 h-10 rounded-lg bg-pink-500/15 text-pink-400 flex items-center justify-center mb-4">
                <GitBranch className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold mb-2">
                Visual Drag-and-Drop Builder
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Build Comment-to-DM, Keyword DM, and Story Reply flows with
                Trigger, Condition, Delay, Send DM, and Tag Contact nodes.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800">
              <div className="w-10 h-10 rounded-lg bg-violet-500/15 text-violet-400 flex items-center justify-center mb-4">
                <Bot className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold mb-2">
                Built-in Live Simulator
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Test every comment, story reply, and DM keyword in a split-screen
                phone preview with step-by-step execution traces before going live.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center mb-4">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-semibold mb-2">
                Official Meta API &amp; Webhooks
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                HMAC SHA-256 webhook signature verification, Instagram Login OAuth,
                24-hour messaging window compliance, and Private Reply support.
              </p>
            </div>
          </div>

          <div className="mt-14 pt-8 border-t border-slate-800/80 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Zero Paid SaaS Dependencies
            </span>
            <span className="flex items-center gap-1.5">
              <Instagram className="w-4 h-4 text-pink-400" />
              Never Asks for Instagram Passwords
            </span>
            <span className="flex items-center gap-1.5">
              <MessageSquareHeart className="w-4 h-4 text-violet-400" />
              Local SQLite + Prisma ORM
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
