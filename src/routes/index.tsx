import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { useFirewall } from "@/lib/firewall-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Shield,
  ShieldCheck,
  ShieldOff,
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  AlertTriangle,
  ListFilter,
  Ban,
  CheckCircle2,
  Radio,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import { formatDistanceToNow } from "date-fns";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Cybira Firewall" },
      { name: "description", content: "Live firewall status, traffic and threat overview for your network." },
      { property: "og:title", content: "Cybira Firewall — Dashboard" },
      { property: "og:description", content: "Live firewall status, traffic and threat overview." },
    ],
  }),
  component: Dashboard,
});

function Stat({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "default" | "success" | "danger" | "warning" | "info";
}) {
  const toneMap = {
    default: "text-primary bg-primary/10",
    success: "text-success bg-success/10",
    danger: "text-destructive bg-destructive/10",
    warning: "text-warning bg-warning/10",
    info: "text-info bg-info/10",
  } as const;
  return (
    <Card className="glass-card">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
            <div className="mt-1.5 text-2xl font-semibold">{value}</div>
            {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
          </div>
          <div className={`w-10 h-10 grid place-items-center rounded-lg ${toneMap[tone]}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function Dashboard() {
  const { status, rules, traffic, activity, toggleFirewall } = useFirewall();
  const enabledRules = rules.filter((r) => r.enabled).length;

  const threatTone =
    status.threatLevel === "HIGH" ? "danger" : status.threatLevel === "MEDIUM" ? "warning" : "success";

  return (
    <AppLayout title="Dashboard">
      {/* Hero status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <Card className="glass-card lg:col-span-2 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none opacity-30 bg-[radial-gradient(80%_60%_at_10%_0%,var(--color-primary)_0%,transparent_60%)]" />
          <CardContent className="p-6 relative">
            <div className="flex items-center gap-4">
              <div
                className={`w-14 h-14 rounded-2xl grid place-items-center ${
                  status.enabled ? "bg-success/15 text-success glow-primary" : "bg-destructive/15 text-destructive"
                }`}
              >
                {status.enabled ? <ShieldCheck className="w-7 h-7" /> : <ShieldOff className="w-7 h-7" />}
              </div>
              <div className="flex-1">
                <div className="text-sm text-muted-foreground">Firewall Status</div>
                <div className="text-2xl font-semibold">
                  {status.enabled ? "Your device is protected" : "Firewall is disabled"}
                </div>
                <div className="text-sm text-muted-foreground mt-0.5">
                  Mode: <span className="text-foreground font-medium">{status.mode}</span> · Threat level:{" "}
                  <Badge
                    variant="secondary"
                    className={
                      threatTone === "danger"
                        ? "bg-destructive/15 text-destructive"
                        : threatTone === "warning"
                          ? "bg-warning/15 text-warning"
                          : "bg-success/15 text-success"
                    }
                  >
                    {status.threatLevel}
                  </Badge>
                </div>
              </div>
              <Button
                onClick={toggleFirewall}
                variant={status.enabled ? "destructive" : "default"}
                className="shrink-0"
              >
                {status.enabled ? "Disable" : "Enable"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Stat
          label="Today's Connections"
          value={status.todayConnections.toLocaleString()}
          hint="Rolling 24h window"
          icon={Radio}
          tone="info"
        />
      </div>

      {/* Stat row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <Stat label="Allowed" value={status.allowedConnections.toLocaleString()} icon={CheckCircle2} tone="success" />
        <Stat label="Blocked" value={status.blockedConnections.toLocaleString()} icon={Ban} tone="danger" />
        <Stat label="Threat Level" value={status.threatLevel} icon={AlertTriangle} tone={threatTone} />
        <Stat label="Active Rules" value={`${enabledRules} / ${rules.length}`} icon={ListFilter} tone="default" />
      </div>

      {/* Traffic + activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="glass-card lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" /> Traffic Statistics
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={traffic} margin={{ left: -20, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="gAllow" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-success)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--color-success)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gBlock" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-destructive)" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="var(--color-destructive)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--color-border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="time" stroke="var(--color-muted-foreground)" tick={{ fontSize: 11 }} />
                <YAxis stroke="var(--color-muted-foreground)" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="allowed"
                  name="Allowed"
                  stroke="var(--color-success)"
                  fill="url(#gAllow)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="blocked"
                  name="Blocked"
                  stroke="var(--color-destructive)"
                  fill="url(#gBlock)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" /> Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {activity.slice(0, 10).map((e) => {
              const allow = e.action === "ALLOW";
              return (
                <div key={e.id} className="flex items-start gap-3 text-sm">
                  <div
                    className={`w-8 h-8 rounded-md grid place-items-center shrink-0 ${
                      allow ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"
                    }`}
                  >
                    {allow ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium truncate">{e.ruleName}</span>
                      <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                        {e.type}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {e.source} → {e.target}
                    </div>
                  </div>
                  <div className="text-[11px] text-muted-foreground whitespace-nowrap">
                    {formatDistanceToNow(new Date(e.timestamp), { addSuffix: true })}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
