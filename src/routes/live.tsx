import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useFirewall } from "@/lib/firewall-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { ArrowDown, ArrowUp, Radio, Activity, ShieldOff } from "lucide-react";

export const Route = createFileRoute("/live")({
  head: () => ({
    meta: [
      { title: "Live Traffic — Cybira Firewall" },
      { name: "description", content: "Real-time network traffic monitor: bandwidth, active connections, protocol distribution and top talkers." },
    ],
  }),
  component: LivePage,
});

const PALETTE = {
  blue:   "#3B82F6",
  green:  "#22C55E",
  red:    "#EF4444",
  cyan:   "#06B6D4",
  amber:  "#F59E0B",
  slate:  "#64748B",
  bgDeep: "#0F172A",
  axis:   "#CBD5E1",
  tick:   "#E2E8F0",
  title:  "#F8FAFC",
  legend: "#E2E8F0",
  grid:   "rgba(255,255,255,0.08)",
};

const PIE_COLORS = [PALETTE.blue, PALETTE.green, PALETTE.cyan, PALETTE.amber, PALETTE.red, PALETTE.slate];

const AXIS_TICK = { fill: PALETTE.tick, fontSize: 11 };
const TOOLTIP_STYLE: React.CSSProperties = {
  background: "rgba(30, 41, 59, 0.98)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
  boxShadow: "0 10px 30px -10px rgba(0,0,0,0.5)",
  color: PALETTE.title,
  fontSize: 12,
};
const TOOLTIP_LABEL_STYLE: React.CSSProperties = { color: PALETTE.title, fontWeight: 600, marginBottom: 4 };
const TOOLTIP_ITEM_STYLE: React.CSSProperties = { color: PALETTE.tick };
const LEGEND_STYLE: React.CSSProperties = { fontSize: 12, color: PALETTE.legend };

function LivePage() {
  const { live, logs, status } = useFirewall();
  const [timeline, setTimeline] = useState<Array<{ t: string; up: number; down: number }>>([]);

  useEffect(() => {
    setTimeline((prev) => {
      const next = [...prev, { t: new Date().toLocaleTimeString([], { hour12: false }), up: live.uploadKbps, down: live.downloadKbps }];
      return next.slice(-30);
    });
  }, [live.uploadKbps, live.downloadKbps]);

  const recent = logs.slice(0, 100);

  const protoDist = useMemo(() => {
    const m = new Map<string, number>();
    recent.forEach((l) => m.set(l.protocol, (m.get(l.protocol) ?? 0) + 1));
    return Array.from(m, ([name, value]) => ({ name, value }));
  }, [recent]);

  const topApps = useMemo(() => {
    const m = new Map<string, number>();
    recent.forEach((l) => m.set(l.application, (m.get(l.application) ?? 0) + 1));
    return Array.from(m, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [recent]);

  const topDest = useMemo(() => {
    const m = new Map<string, number>();
    recent.forEach((l) => m.set(l.destinationIp, (m.get(l.destinationIp) ?? 0) + 1));
    return Array.from(m, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [recent]);

  const topPorts = useMemo(() => {
    const m = new Map<number, number>();
    recent.forEach((l) => m.set(l.destinationPort, (m.get(l.destinationPort) ?? 0) + 1));
    return Array.from(m, ([name, value]) => ({ name: String(name), value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [recent]);

  const mostBlocked = useMemo(() => {
    const m = new Map<string, number>();
    recent.filter((l) => l.action === "Blocked").forEach((l) => m.set(l.application, (m.get(l.application) ?? 0) + 1));
    return Array.from(m, ([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 5);
  }, [recent]);

  return (
    <AppLayout title="Live Traffic">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold" style={{ color: PALETTE.title }}>Real-time network monitor</h2>
            <p className="text-xs text-slate-400">Bandwidth, connections and top talkers from the last snapshot window.</p>
          </div>
          <Badge
            variant="outline"
            className={status.enabled
              ? "border-[#22C55E]/40 bg-[#22C55E]/10 text-[#86EFAC]"
              : "border-[#EF4444]/40 bg-[#EF4444]/10 text-[#FCA5A5]"}
          >
            <span className={`inline-block w-1.5 h-1.5 rounded-full mr-2 ${status.enabled ? "bg-[#22C55E] animate-pulse" : "bg-[#EF4444]"}`} />
            {status.enabled ? "Live" : "Paused"}
          </Badge>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard accent={PALETTE.blue} icon={<ArrowUp className="w-4 h-4" />} label="Upload" value={`${live.uploadKbps.toLocaleString()}`} unit="KB/s" />
          <MetricCard accent={PALETTE.green} icon={<ArrowDown className="w-4 h-4" />} label="Download" value={`${live.downloadKbps.toLocaleString()}`} unit="KB/s" />
          <MetricCard accent={PALETTE.amber} icon={<Activity className="w-4 h-4" />} label="Active connections" value={live.activeConnections.toLocaleString()} />
          <MetricCard accent={PALETTE.cyan} icon={<Radio className="w-4 h-4" />} label="Data usage" value={live.dataUsageMb.toFixed(1)} unit="MB" />
        </div>

        {/* Connection timeline */}
        <Panel title="Connection timeline" subtitle="Upload and download throughput over the last snapshots">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="liveUp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={PALETTE.blue} stopOpacity={0.45} />
                    <stop offset="100%" stopColor={PALETTE.blue} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="liveDown" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={PALETTE.green} stopOpacity={0.45} />
                    <stop offset="100%" stopColor={PALETTE.green} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={PALETTE.grid} strokeDasharray="3 3" />
                <XAxis dataKey="t" tick={AXIS_TICK} axisLine={{ stroke: PALETTE.grid }} tickLine={false} minTickGap={20} />
                <YAxis tick={AXIS_TICK} axisLine={{ stroke: PALETTE.grid }} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} itemStyle={TOOLTIP_ITEM_STYLE} cursor={{ stroke: PALETTE.blue, strokeOpacity: 0.2 }} />
                <Legend wrapperStyle={LEGEND_STYLE} iconType="circle" />
                <Area type="monotone" dataKey="down" name="Download" stroke={PALETTE.green} strokeWidth={2} fill="url(#liveDown)" />
                <Area type="monotone" dataKey="up" name="Upload" stroke={PALETTE.blue} strokeWidth={2} fill="url(#liveUp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Panel title="Protocol distribution" subtitle="Share of recent connections by protocol">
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
                      label={{ fill: PALETTE.tick, fontSize: 11 }}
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

          <Panel title="Top applications" subtitle="Highest connection counts in the current window">
            <BarList data={topApps} color={PALETTE.blue} />
          </Panel>

          <Panel title="Top destination IPs" subtitle="Most contacted remote endpoints" mono>
            <BarList data={topDest} color={PALETTE.cyan} mono />
          </Panel>

          <Panel title="Most used ports" subtitle="Frequently accessed destination ports" mono>
            <BarList data={topPorts} color={PALETTE.amber} mono />
          </Panel>
        </div>

        <Panel title="Most blocked applications" subtitle="Denied connection attempts in the current window">
          {mostBlocked.length === 0 ? (
            <div className="h-32"><Empty message="No blocked traffic yet." /></div>
          ) : (
            <ul className="divide-y divide-white/5">
              {mostBlocked.map((b) => {
                const max = Math.max(...mostBlocked.map((x) => x.value), 1);
                const pct = Math.round((b.value / max) * 100);
                return (
                  <li key={b.name} className="py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg grid place-items-center" style={{ background: `${PALETTE.red}18`, color: PALETTE.red, border: `1px solid ${PALETTE.red}40` }}>
                          <ShieldOff className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-sm font-medium truncate" style={{ color: PALETTE.title }}>{b.name}</span>
                      </div>
                      <Badge variant="outline" className="border-[#EF4444]/40 bg-[#EF4444]/10 text-[#FCA5A5] font-mono tabular-nums">
                        {b.value} blocked
                      </Badge>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-white/5 overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: PALETTE.red }} />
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

function MetricCard({ icon, label, value, unit, accent }: { icon: React.ReactNode; label: string; value: string; unit?: string; accent: string }) {
  return (
    <Card className="border-white/10 bg-[#1E293B]/70 backdrop-blur-md rounded-2xl shadow-lg shadow-black/20 overflow-hidden relative transition-all hover:border-white/20 hover:shadow-xl">
      <div aria-hidden className="absolute inset-x-0 top-0 h-[2px]" style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }} />
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</div>
          <div className="w-8 h-8 rounded-lg grid place-items-center" style={{ background: `${accent}1A`, color: accent, border: `1px solid ${accent}40` }}>
            {icon}
          </div>
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <div className="text-3xl font-bold tabular-nums font-mono" style={{ color: PALETTE.title }}>{value}</div>
          {unit && <div className="text-xs font-medium text-slate-400">{unit}</div>}
        </div>
      </CardContent>
    </Card>
  );
}

function Panel({ title, subtitle, children, className = "" }: { title: string; subtitle?: string; children: React.ReactNode; className?: string; mono?: boolean }) {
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

function BarList({ data, color, height = 240, mono = false }: { data: Array<{ name: string; value: number }>; color: string; height?: number; mono?: boolean }) {
  if (!data.length) return <div style={{ height }}><Empty /></div>;
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 12, top: 4, bottom: 0 }}>
          <CartesianGrid stroke={PALETTE.grid} strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tick={AXIS_TICK} axisLine={{ stroke: PALETTE.grid }} tickLine={false} />
          <YAxis
            dataKey="name"
            type="category"
            tick={{ fill: PALETTE.tick, fontSize: 11, fontFamily: mono ? "ui-monospace, SFMono-Regular, Menlo, monospace" : undefined }}
            axisLine={{ stroke: PALETTE.grid }}
            tickLine={false}
            width={120}
          />
          <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={TOOLTIP_LABEL_STYLE} itemStyle={TOOLTIP_ITEM_STYLE} cursor={{ fill: "rgba(59,130,246,0.05)" }} />
          <Bar dataKey="value" fill={color} radius={[0, 6, 6, 0]} barSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Empty({ message = "No data yet — traffic will populate this shortly." }: { message?: string }) {
  return (
    <div className="h-full grid place-items-center text-sm text-slate-500 text-center px-4">
      {message}
    </div>
  );
}
