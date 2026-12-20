"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
  Users,
  UserCog,
  X,
} from "lucide-react";
import type { NotificationItem, SessionPayload } from "@/types";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { RoleBadge } from "@/components/dashboard/status-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn, formatRelativeTime } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/customers", label: "Customers", icon: Users },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/ai-assistant", label: "AI Copilot", icon: Sparkles, badge: "AI" },
  { href: "/dashboard/team", label: "Team & RBAC", icon: UserCog },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardShell({
  session,
  children,
}: {
  session: SessionPayload;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [cmdOpen, setCmdOpen] = React.useState(false);
  const [cmdQuery, setCmdQuery] = React.useState("");
  const [notifications, setNotifications] = React.useState<NotificationItem[]>([]);

  React.useEffect(() => {
    const controller = new AbortController();
    fetch("/api/notifications", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.items) setNotifications(data.items);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((open) => !open);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filteredCommands = NAV_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(cmdQuery.trim().toLowerCase())
  );

  function renderNavLinks(isMobile = false) {
    return (
      <nav aria-label="Main navigation" className="flex flex-col gap-1 px-3">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => isMobile && setMobileOpen(false)}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
                collapsed && !isMobile && "justify-center px-2"
              )}
              title={collapsed && !isMobile ? item.label : undefined}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                )}
              />
              {(!collapsed || isMobile) && (
                <>
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <Badge
                      variant="default"
                      className="ml-auto px-1.5 py-0 text-[10px] font-semibold"
                    >
                      {item.badge}
                    </Badge>
                  )}
                </>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex lg:flex-col lg:shrink-0 border-r border-border bg-card transition-[width] duration-200 sticky top-0 h-screen",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <Link href="/dashboard" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg">
            <BrandLogo showWordmark={!collapsed} compact />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto py-4">
          {!collapsed && (
            <p className="mb-2 px-6 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Workspace
            </p>
          )}
          {renderNavLinks()}

          {!collapsed && (
            <div className="mx-3 mt-6 rounded-xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50/90 to-violet-50/60 p-3.5 dark:border-indigo-500/25 dark:from-indigo-950/50 dark:to-violet-950/30">
              <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" />
                AI Copilot Ready
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Ask natural-language questions grounded in your live MRR and churn data.
              </p>
              <Button size="sm" className="mt-3 w-full" asChild>
                <Link href="/dashboard/ai-assistant">Launch Copilot</Link>
              </Button>
            </div>
          )}
        </div>

        <div className="border-t border-border p-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn("w-full text-muted-foreground", collapsed ? "justify-center px-0" : "justify-start")}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Collapse</span>
              </>
            )}
          </Button>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-72 max-w-[82vw] flex-col border-r border-border bg-card shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <BrandLogo compact />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto py-4">{renderNavLinks(true)}</div>
            <div className="border-t border-border p-4">
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{session.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{session.email}</p>
                </div>
                <RoleBadge role={session.role} />
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-card/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden sm:flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground w-64 lg:w-72 cursor-pointer"
              aria-label="Open quick navigation search"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Jump to view or ask AI...</span>
              <kbd className="ml-auto rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-medium">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="sm:hidden"
              aria-label="Search workspace"
              onClick={() => setCmdOpen(true)}
            >
              <Search className="h-4 w-4" />
            </Button>

            <ThemeToggle />

            {/* Notifications */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Notifications"
                  className="relative text-muted-foreground hover:text-foreground"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-card" />
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="p-0 w-80">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <span className="text-sm font-semibold">Notifications</span>
                  <Badge variant="secondary">{unreadCount} unread</Badge>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-border">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-xs text-muted-foreground">You are all caught up.</p>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className="px-4 py-3 hover:bg-muted/50">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-foreground">{n.title}</p>
                          {!n.read && <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />}
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{n.description}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground/80">
                          {formatRelativeTime(n.timestamp)}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </PopoverContent>
            </Popover>

            {/* User Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2.5 rounded-lg border border-transparent p-1 pr-2 text-left transition-colors hover:border-border hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                  aria-label="User menu"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                    {session.avatarInitials}
                  </div>
                  <div className="hidden md:block leading-tight">
                    <p className="text-xs font-semibold text-foreground">{session.name}</p>
                    <p className="text-[11px] text-muted-foreground">{session.role}</p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium text-foreground">{session.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{session.email}</p>
                    <div className="pt-1">
                      <RoleBadge role={session.role} />
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.push("/dashboard/settings")}>
                  <Settings className="h-4 w-4" />
                  Settings & API Keys
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push("/dashboard/team")}>
                  <UserCog className="h-4 w-4" />
                  Team & Access
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={handleLogout}
                  className="text-rose-600 focus:text-rose-600 dark:text-rose-400"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Command Palette */}
      <Dialog open={cmdOpen} onOpenChange={setCmdOpen}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden gap-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Quick Navigation</DialogTitle>
            <DialogDescription>Jump directly to a dashboard view or AI Copilot.</DialogDescription>
          </DialogHeader>
          <div className="flex items-center border-b border-border px-3">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              autoFocus
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
              placeholder="Search pages (e.g., Customers, AI Copilot)..."
              className="border-0 shadow-none focus-visible:ring-0 h-11"
            />
          </div>
          <div className="max-h-72 overflow-y-auto p-2">
            {filteredCommands.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => {
                    setCmdOpen(false);
                    setCmdQuery("");
                    router.push(item.href);
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground hover:bg-muted cursor-pointer"
                >
                  <Icon className="h-4 w-4 text-primary" />
                  <span>{item.label}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{item.href}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setCmdOpen(false);
                setCmdQuery("");
                router.push("/dashboard/ai-assistant");
              }}
              className="mt-1 flex w-full items-center gap-3 rounded-lg bg-accent/60 px-3 py-2.5 text-sm font-medium text-accent-foreground hover:bg-accent cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-primary" />
              <span>Ask AI Copilot about live metrics</span>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
