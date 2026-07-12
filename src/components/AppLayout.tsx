import { Link, useRouterState } from "@tanstack/react-router";
import { Shield, LayoutDashboard, ListFilter, Settings, Info, Activity, Search, ScrollText, Radio, BarChart3 } from "lucide-react";
import type { ReactNode } from "react";
import { useFirewall } from "@/lib/firewall-store";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/live", label: "Live Traffic", icon: Radio },
  { to: "/rules", label: "Rules", icon: ListFilter },
  { to: "/logs", label: "Logs", icon: ScrollText },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/settings", label: "Settings", icon: Settings },
  { to: "/about", label: "About", icon: Info },
] as const;

export function AppLayout({ title, children }: { title: string; children: ReactNode }) {
  const { status, toggleFirewall } = useFirewall();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Sidebar */}
      <aside className="hidden md:flex md:w-64 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
        <div className="flex items-center gap-2 px-5 h-16 border-b border-sidebar-border">
          <div className="w-9 h-9 rounded-lg grid place-items-center bg-primary/15 text-primary glow-primary">
            <Shield className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <div className="font-semibold tracking-tight">Cybira</div>
            <div className="text-xs text-muted-foreground">Firewall Console</div>
          </div>
        </div>
        <nav className="flex-1 py-4 px-3 space-y-1">
          {nav.map((n) => {
            const active = n.to === "/" ? pathname === "/" : pathname.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                  active
                    ? "bg-primary/15 text-primary"
                    : "text-sidebar-foreground/80 hover:bg-white/5 hover:text-sidebar-foreground",
                )}
              >
                <n.icon className="w-4 h-4" />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-sidebar-border">
          <div className="glass-card rounded-lg p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Activity className="w-3.5 h-3.5" />
              System status
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className={cn("text-sm font-medium", status.enabled ? "text-success" : "text-destructive")}>
                {status.enabled ? "Protected" : "Disabled"}
              </span>
              <span
                className={cn(
                  "w-2 h-2 rounded-full",
                  status.enabled ? "bg-success shadow-[0_0_8px] shadow-success" : "bg-destructive",
                )}
              />
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-border bg-card/40 backdrop-blur flex items-center gap-4 px-4 md:px-6">
          <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted/40 border border-border text-sm text-muted-foreground">
              <Search className="w-4 h-4" />
              <span>Search…</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-border bg-card">
              <span className="text-xs text-muted-foreground">Firewall</span>
              <Switch checked={status.enabled} onCheckedChange={toggleFirewall} />
            </div>
          </div>
        </header>

        {/* Mobile nav */}
        <nav className="md:hidden flex overflow-x-auto gap-1 px-3 py-2 border-b border-border bg-sidebar">
          {nav.map((n) => {
            const active = n.to === "/" ? pathname === "/" : pathname.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm whitespace-nowrap",
                  active ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <n.icon className="w-4 h-4" />
                {n.label}
              </Link>
            );
          })}
        </nav>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
