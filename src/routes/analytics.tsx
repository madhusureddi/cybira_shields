import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useFirewall, type TrafficLog } from "@/lib/firewall-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Activity, ShieldCheck, TrendingUp, Zap } from "lucide-react";

export const Route = createFileRoute("/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics — Cybira Firewall" },
      { name: "description", content: "Traffic analytics: daily, weekly and monthly reports, protocol distribution, blocked applications, ports and IPs." },
    ],
  }),
  component: AnalyticsPage,
});

// Curated cybersecurity palette
const PALETTE = {
  blue:   "#3B82F6",
  green:  "#22C55E",
  red:    "#EF4444",
  cyan:   "#06B6D4",
  amber:  "#F59E0B",
  slate:  "#64748B",
  bg:     "#1E293B",
  bgDeep: "#0F172A",
  axis:   "#CBD5E1",
  title:  "#F8FAFC",
  grid:   "rgba(255,255,255,0.06)",
};

const PIE_COLORS = [PALETTE.blue, PALETTE.green, PALETTE.cyan, PALETTE.amber, PALETTE.red, PALETTE.slate];

const AXIS_TICK = { fill: PALETTE.axis, fontSize: 11 };
const TOOLTIP_STYLE: React.CSSProperties = {
  background: "rgba(15, 23, 42, 0.95)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
  boxShadow: "0 10px 30px -10px rgba(0,0,0,0.5)",
  color: PALETTE.title,
  fontSize: 12,
};
const TOOLTIP_LABEL_STYLE: React.CSSProperties = { color: PALETTE.title, fontWeight: 600, marginBottom: 4 };
const TOOLTIP_ITEM_STYLE: React.CSSProperties = { color: PALETTE.axis };
const LEGEND_STYLE: React.CSSProperties = { fontSize: 12, color: PALETTE.axis };

function bucket(logs: TrafficLog[], hours: number, groupBy: "hour" | "day") {
  const cutoff = Date.now() - hours * 3600 * 1000;
  const rows = logs.filter((l) => new Date(l.timestamp).getTime() >= cutoff);
  const map = new Map<string, { key: string; allowed: number; blocked: number; threats: number }>();
  rows.forEach((l) => {
    const d = new Date(l.timestamp);
    const key = groupBy === "hour"
      ? `${d.getHours().toString().padStart(2, "0")}:00`
      : `${d.getMonth() + 1}/${d.getDate()}`;
    if (!map.has(key)) map.set(key, { key, allowed: 0, blocked: 0, threats: 0 });
    const b = map.get(key)!;
    if (l.action === "Allowed") b.allowed += 1; else b.blocked += 1;
    if (l.severity === "High" || l.severity === "Critical") b.threats += 1;
  });
  return Array.from(map.values());
}

function AnalyticsPage() {
  const { logs, rules } = useFirewall();
  const [range, setRange] = useState<"today" | "week" | "month">("today");

  const hours = range === "today" ? 24 : range === "week" ? 24 * 7 : 24 * 30;
  const grouping = range === "today" ? "hour" : "day";

  const timeline = useMemo(() => bucket(logs, hours, grouping), [logs, hours, grouping]);
  const scoped = useMemo(
    () => logs.filter((l) => new Date(l.timestamp).getTime() >= Date.now() - hours * 3600 * 1000),
    [logs, hours],
  );

  const allowed = scoped.filter((l) => l.action === "Allowed").length;
  const blocked = scoped.length - allowed;
  const total = scoped.length;
  const efficiency = total ? Math.round((blocked / total) * 100) : 0;
  const threats = scoped.filter((l) => l.severity === "High" || l.severity === "Critical").length;

  const protoDist = useMemo(() => {
    const m = new Map<string, number>();
    scoped.forEach((l) => m.set(l.protocol, (m.get(l.protocol) ?? 0) + 1));
    return Array.from(m, ([name, value]) => ({ name, value }));
  }, [scoped]);

  const appUsage = useMemo(() => {
    const m = new Map<string, number>();
    scoped.forEach((l) => m.set(l.application, (m.get(l.application) ?? 0) + 1));
    return Array.from(m, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);
  }, [scoped]);

  const blockedApps = useMemo(() => {
    const m = new Map<string, number>();
    scoped.filter((l) => l.action === "Blocked").forEach((l) => m.set(l.application, (m.get(l.application) ?? 0) + 1));
    return Array.from(m, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [scoped]);

  const blockedPorts = useMemo(() => {
    const m = new Map<number, number>();
    scoped.forEach((l) => m.set(l.destinationPort, (m.get(l.destinationPort) ?? 0) + 1));
    return Array.from(m, ([name, value]) => ({ name: String(name), value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [scoped]);

  const topDestIps = useMemo(() => {
    const m = new Map<string, number>();
    scoped.forEach((l) => m.set(l.destinationIp, (m.get(l.destinationIp) ?? 0) + 1));
    return Array.from(m, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [scoped]);

  const ruleUsage = useMemo(() => {
    const m = new Map<string, number>();
    scoped.forEach((l) => m.set(l.matchedRule, (m.get(l.matchedRule) ?? 0) + 1));
    return rules
      .map((r) => ({ name: r.name, hits: m.get(r.name) ?? 0, action: r.action, enabled: r.enabled }))
      .sort((a, b) => b.hits - a.hits)
      .slice(0, 8);
  }, [scoped, rules]);

  return (
    <AppLayout title="Analytics">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={range} onValueChange={(v) => setRange(v as typeof range)}>
            <TabsList className="bg-[#1E293B]/70 border border-white/10 backdrop-blur-md">
              <TabsTrigger value="today">Today</TabsTrigger>
              <TabsTrigger value="week">This week</TabsTrigger>
              <TabsTrigger value="month">This month</TabsTrigger>
            </TabsList>
          </Tabs>
          <Badge variant="outline" className="border-[#3B82F6]/40 bg-[#3B82F6]/10 text-[#93C5FD]">
            Live data from simulation engine
          </Badge>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard label="Total connections" value={total.toLocaleString()} icon={<Activity className="w-4 h-4" />} accent={PALETTE.blue} />
          <KpiCard label="Allowed" value={allowed.toLocaleString()} icon={<TrendingUp className="w-4 h-4" />} accent={PALETTE.green} />
          <KpiCard label="Blocked" value={blocked.toLocaleString()} icon={<ShieldCheck className="w-4 h-4" />} accent={PALETTE.red} />
          <KpiCard label="High-sev threats" value={threats.toLocaleString()} icon={<Zap className="w-4 h-4" />} accent={PALETTE.amber} />
        </div>

        {/* Traffic timeline area */}
        <Panel title="Traffic timeline" subtitle={range === "today" ? "Last 24 hours" : range === "week" ? "Last 7 days" : "Last 30 days"}>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gAllow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={PALETTE.green} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={PALETTE.green} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gBlock" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={PALETTE.red} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={PALETTE.red} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={PALETTE.grid} strokeDasharray="3 3" />
                <XAxis dataKey="key" tick={AXIS_TICK} axisLine={{ stroke: PALETTE.grid }} tickLine={false} />
                <YAxis tick={AXIS_TICK} axisLine={{ stroke: PALETTE.grid }} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} itemStyle={TOOLTIP_ITEM_STYLE} cursor={{ stroke: PALETTE.blue, strokeOpacity: 0.2 }} />
                <Legend wrapperStyle={LEGEND_STYLE} iconType="circle" />
                <Area type="monotone" dataKey="allowed" stroke={PALETTE.green} strokeWidth={2} fill="url(#gAllow)" />
                <Area type="monotone" dataKey="blocked" stroke={PALETTE.red} strokeWidth={2} fill="url(#gBlock)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* Allowed vs Blocked stacked bars */}
        <Panel title="Allowed vs Blocked" subtitle="Stacked distribution across the selected range">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeline} margin={{ top: 10, right: 12, left: 0, bottom: 0 }} barSize={range === "today" ? 14 : 22}>
                <CartesianGrid stroke={PALETTE.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="key" tick={AXIS_TICK} axisLine={{ stroke: PALETTE.grid }} tickLine={false} />
                <YAxis tick={AXIS_TICK} axisLine={{ stroke: PALETTE.grid }} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} itemStyle={TOOLTIP_ITEM_STYLE} cursor={{ fill: "rgba(59,130,246,0.05)" }} />
                <Legend wrapperStyle={LEGEND_STYLE} iconType="circle" />
                <Bar dataKey="allowed" stackId="a" fill={PALETTE.green} radius={[6, 6, 0, 0]} />
                <Bar dataKey="blocked" stackId="a" fill={PALETTE.red} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* Threat trend + Firewall efficiency */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Panel title="Threat trend" subtitle="High & critical severity over time" className="lg:col-span-2">
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeline} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke={PALETTE.grid} strokeDasharray="3 3" />
                  <XAxis dataKey="key" tick={AXIS_TICK} axisLine={{ stroke: PALETTE.grid }} tickLine={false} />
                  <YAxis tick={AXIS_TICK} axisLine={{ stroke: PALETTE.grid }} tickLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} itemStyle={TOOLTIP_ITEM_STYLE} />
                  <Line type="monotone" dataKey="threats" stroke={PALETTE.amber} strokeWidth={2.5} dot={{ r: 3, fill: PALETTE.amber }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title="Firewall efficiency" subtitle="Blocked share of total traffic">
            <div className="flex flex-col items-center justify-center h-60 gap-3">
              <div className="text-5xl font-bold tabular-nums" style={{ color: PALETTE.title }}>
                {efficiency}<span className="text-2xl text-slate-400">%</span>
              </div>
              <div className="text-xs text-slate-400">of connections were blocked</div>
              <div className="w-full mt-2">
                <Progress value={efficiency} className="h-2 bg-white/5" />
              </div>
              <div className="grid grid-cols-2 gap-3 w-full mt-1 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-white/[0.03] border border-white/5 px-3 py-2">
                  <span className="text-slate-400">Allowed</span>
                  <span className="font-semibold" style={{ color: PALETTE.green }}>{allowed}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-white/[0.03] border border-white/5 px-3 py-2">
                  <span className="text-slate-400">Blocked</span>
                  <span className="font-semibold" style={{ color: PALETTE.red }}>{blocked}</span>
                </div>
              </div>
            </div>
          </Panel>
        </div>

        {/* Distribution grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Panel title="Protocol distribution">
            <div className="h-64">
              {protoDist.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={protoDist}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={3}
                      stroke={PALETTE.bgDeep}
                      strokeWidth={2}
                      label={{ fill: PALETTE.axis, fontSize: 11 }}
                    >
                      {protoDist.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} itemStyle={TOOLTIP_ITEM_STYLE} />
                    <Legend wrapperStyle={LEGEND_STYLE} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              ) : <Empty />}
            </div>
          </Panel>

          <Panel title="Top applications">
            <BarList data={appUsage} color={PALETTE.blue} />
          </Panel>

          <Panel title="Top blocked applications">
            <BarList data={blockedApps} color={PALETTE.red} />
          </Panel>

          <Panel title="Most used ports">
            <BarList data={blockedPorts} color={PALETTE.amber} />
          </Panel>

          <Panel title="Top destination IPs" className="lg:col-span-2">
            <BarList data={topDestIps} color={PALETTE.cyan} height={220} />
          </Panel>
        </div>

        {/* Rule usage */}
        <Panel title="Rule usage statistics" subtitle="How often each firewall rule matched">
          {ruleUsage.length === 0 ? (
            <div className="h-32"><Empty /></div>
          ) : (
            <ul className="divide-y divide-white/5">
              {ruleUsage.map((r) => {
                const max = Math.max(...ruleUsage.map((x) => x.hits), 1);
                const pct = Math.round((r.hits / max) * 100);
                const color = r.action === "BLOCK" ? PALETTE.red : PALETTE.green;
                return (
                  <li key={r.name} className="py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge variant="outline" className="text-[10px] font-semibold" style={{ color, borderColor: `${color}55`, background: `${color}18` }}>
                          {r.action}
                        </Badge>
                        <span className="text-sm text-slate-100 font-medium truncate">{r.name}</span>
                        {!r.enabled && <Badge variant="outline" className="text-[10px] border-white/10 text-slate-400">disabled</Badge>}
                      </div>
                      <span className="text-xs font-mono text-slate-300 tabular-nums">{r.hits}</span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </AppLayout>
  );
}

function KpiCard({ label, value, icon, accent }: { label: string; value: string; icon: React.ReactNode; accent: string }) {
  return (
    <Card className="border-white/10 bg-[#1E293B]/70 backdrop-blur-md rounded-2xl shadow-lg shadow-black/20 overflow-hidden relative">
      <div aria-hidden className="absolute inset-x-0 top-0 h-[2px]" style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }} />
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</div>
          <div className="w-8 h-8 rounded-lg grid place-items-center" style={{ background: `${accent}1A`, color: accent, border: `1px solid ${accent}40` }}>
            {icon}
          </div>
        </div>
        <div className="text-3xl font-bold mt-3 tabular-nums" style={{ color: PALETTE.title }}>{value}</div>
      </CardContent>
    </Card>
  );
}

function Panel({ title, subtitle, children, className = "" }: { title: string; subtitle?: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={`border-white/10 bg-[#1E293B]/70 backdrop-blur-md rounded-2xl shadow-lg shadow-black/20 ${className}`}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold" style={{ color: PALETTE.title }}>{title}</CardTitle>
        {subtitle && <div className="text-xs text-slate-400">{subtitle}</div>}
      </CardHeader>
      <CardContent className="pt-2">{children}</CardContent>
    </Card>
  );
}

function BarList({ data, color, height = 240 }: { data: Array<{ name: string; value: number }>; color: string; height?: number }) {
  if (!data.length) return <div style={{ height }}><Empty /></div>;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 12, top: 4, bottom: 0 }}>
          <CartesianGrid stroke={PALETTE.grid} strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tick={AXIS_TICK} axisLine={{ stroke: PALETTE.grid }} tickLine={false} />
          <YAxis dataKey="name" type="category" tick={AXIS_TICK} axisLine={{ stroke: PALETTE.grid }} tickLine={false} width={120} />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} itemStyle={TOOLTIP_ITEM_STYLE} cursor={{ fill: "rgba(59,130,246,0.05)" }} />
          <Bar dataKey="value" fill={color} radius={[0, 6, 6, 0]} barSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Empty() {
  return (
    <div className="h-full grid place-items-center text-sm text-slate-500">
      No data yet — traffic will populate this shortly.
    </div>
  );
}
