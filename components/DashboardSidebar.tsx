"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bot,
  GitBranch,
  Inbox,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
  Workflow,
  Zap,
} from "lucide-react";

interface SidebarProps {
  userName: string;
  userEmail: string;
  firstAutomationId?: string;
}

export function DashboardSidebar({
  userName,
  userEmail,
  firstAutomationId,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    {
      href: firstAutomationId
        ? `/dashboard/builder/${firstAutomationId}`
        : "/dashboard/automations",
      matchPrefix: "/dashboard/builder",
      label: "Visual Flow Builder",
      icon: Workflow,
    },
    {
      href: "/dashboard/automations",
      label: "Automations List",
      icon: GitBranch,
    },
    {
      href: "/dashboard/simulator",
      label: "Live Simulator",
      icon: Bot,
    },
    {
      href: "/dashboard/contacts",
      label: "Contacts & Leads",
      icon: Users,
    },
    {
      href: "/dashboard/inbox",
      label: "Inbox & DMs",
      icon: Inbox,
    },
    {
      href: "/dashboard/logs",
      label: "Execution Logs",
      icon: Activity,
    },
    {
      href: "/dashboard/settings",
      label: "Meta API & Settings",
      icon: Settings,
    },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="w-64 shrink-0 bg-slate-950 text-slate-200 flex flex-col border-r border-slate-800 min-h-screen">
      <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-800">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-fuchsia-600 via-pink-600 to-amber-500 flex items-center justify-center">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <div>
          <span className="font-bold text-white tracking-tight block leading-none">
            FlowGram
          </span>
          <span className="text-[10px] text-emerald-400 font-medium">
            Open-Source SaaS
          </span>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : item.matchPrefix
              ? pathname.startsWith(item.matchPrefix)
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? "bg-gradient-to-r from-pink-600/20 to-violet-600/20 text-white border border-pink-500/30"
                  : "text-slate-400 hover:text-white hover:bg-slate-900"
              }`}
            >
              <Icon
                className={`w-4 h-4 ${
                  isActive ? "text-pink-400" : "text-slate-400"
                }`}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="mb-3 px-2">
          <p className="text-sm font-semibold text-white truncate">{userName}</p>
          <p className="text-xs text-slate-400 truncate">{userEmail}</p>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-900 transition"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
