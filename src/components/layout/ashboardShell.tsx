"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutDashboard, MessageSquare, FileText, User, Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface DashboardShellProps {
  role: "owner" | "tenant";
  children: React.ReactNode;
}

export function DashboardShell({ role, children }: DashboardShellProps) {
  const pathname = usePathname();

  const navItems = [
    {
      label: role === "owner" ? "Owner Dashboard" : "Tenant Dashboard",
      href: role === "owner" ? "/owner" : "/tenant",
      icon: LayoutDashboard,
    },
    { label: "Find Rooms", href: "/rooms", icon: Search },
    { label: "Messages", href: "/chat", icon: MessageSquare },
    { label: "My Documents", href: "/documents", icon: FileText },
    { label: "Profile", href: "/profile", icon: User },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white md:flex">
        <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-6 font-semibold text-slate-900">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Home className="h-4 w-4" />
          </div>
          <span>RoomMate AI</span>
        </div>
        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}