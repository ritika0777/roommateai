"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  LayoutDashboard,
  MessageSquare,
  FileText,
  User,
  Search,
  LogOut,
  PlusCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

interface DashboardShellProps {
  role: "owner" | "tenant";
  userName?: string | null;
  children: React.ReactNode;
}

export function DashboardShell({ role, userName, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const navItems = [
    {
      label: role === "owner" ? "Owner Dashboard" : "Tenant Dashboard",
      href: role === "owner" ? "/owner" : "/tenant",
      icon: LayoutDashboard,
    },
    ...(role === "owner"
      ? [{ label: "Scan & List Room", href: "/owner/create", icon: PlusCircle }]
      : []),
    { label: "Find Rooms", href: "/rooms", icon: Search },
    { label: "Messages", href: "/chat", icon: MessageSquare },
    { label: "My Documents", href: "/documents", icon: FileText },
    { label: "Profile", href: "/profile", icon: User },
  ];

  async function handleSignOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 md:flex-row">
      <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white md:flex">
        <Link
          href="/"
          className="flex h-16 items-center gap-2 border-b border-slate-200 px-6 font-semibold text-slate-900"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Home className="h-4 w-4" />
          </div>
          <span>RoomMate AI</span>
        </Link>
        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/owner" || item.href === "/tenant"
                ? pathname === item.href
                : pathname.startsWith(item.href);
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
        <div className="border-t border-slate-200 p-4">
          {userName && (
            <p className="mb-2 truncate text-xs font-medium text-slate-500">
              Signed in as {userName}
            </p>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            disabled={signingOut}
            className="w-full justify-start text-slate-600"
          >
            <LogOut className="h-4 w-4" />
            {signingOut ? "Signing out..." : "Sign out"}
          </Button>
        </div>
      </aside>

      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Home className="h-4 w-4" />
          </div>
          <span>RoomMate AI</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link href={role === "owner" ? "/owner/create" : "/rooms"}>
            <Button size="sm" variant="outline">
              {role === "owner" ? "List Room" : "Browse"}
            </Button>
          </Link>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
