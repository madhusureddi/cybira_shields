import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useFirewall, type TrafficLog, type Protocol, type LogSeverity } from "@/lib/firewall-store";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Download,
  ScrollText,
  Search,
  ShieldAlert,
  ShieldBan,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/logs")({
  head: () => ({
    meta: [
      { title: "Traffic Logs — Cybira Firewall" },
      { name: "description", content: "Inspect, filter and export firewall traffic logs across every allowed and blocked connection." },
      { property: "og:title", content: "Cybira Firewall — Traffic Logs" },
      { property: "og:description", content: "Real-time traffic logs with search, filters, sorting, pagination and CSV export." },
    ],
  }),
  component: LogsPage,
});

type SortKey = "timestamp" | "application" | "sourceIp" | "destinationIp" | "destinationPort" | "protocol" | "bytesTransferred" | "action" | "severity";
type SortDir = "asc" | "desc";

const PAGE_SIZE = 15;

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

function toCsv(rows: TrafficLog[]): string {
  const headers = [
    "id","timestamp","application","source_ip","destination_ip","destination_port",
    "protocol","hostname","bytes_transferred","action","severity","matched_rule",
  ];
  const escape = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const body = rows.map((r) => [
    r.id, r.timestamp, r.application, r.sourceIp, r.destinationIp, r.destinationPort,
    r.protocol, r.hostname, r.bytesTransferred, r.action, r.severity, r.matchedRule,
  ].map(escape).join(","));
  return [headers.join(","), ...body].join("\n");
}

const PROTOCOL_STYLES: Record<Protocol, string> = {
  TCP:   "bg-[#3B82F6]/15 text-[#93C5FD] border-[#3B82F6]/40",
  UDP:   "bg-[#06B6D4]/15 text-[#67E8F9] border-[#06B6D4]/40",
  HTTPS: "bg-[#22C55E]/15 text-[#86EFAC] border-[#22C55E]/40",
  DNS:   "bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/40",
  ICMP:  "bg-[#64748B]/15 text-[#CBD5E1] border-[#64748B]/40",
};

const SEVERITY_STYLES: Record<LogSeverity, string> = {
  Low:      "bg-[#64748B]/15 text-[#CBD5E1] border-[#64748B]/40",
  Medium:   "bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/40",
  High:     "bg-[#EF4444]/15 text-[#FCA5A5] border-[#EF4444]/40",
  Critical: "bg-[#EF4444]/25 text-[#FEE2E2] border-[#EF4444]/60",
};

function LogsPage() {
  const { logs, clearLogs } = useFirewall();

  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<"ALL" | "Allowed" | "Blocked">("ALL");
  const [appFilter, setAppFilter] = useState<string>("ALL");
  const [protoFilter, setProtoFilter] = useState<string>("ALL");
  const [dateFrom, setDateFrom] = useState<string>("");
  const [dateTo, setDateTo] = useState<string>("");
  const [sortKey, setSortKey] = useState<SortKey>("timestamp");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 350);
    return () => clearTimeout(t);
  }, []);

  const apps = useMemo(() => {
    const set = new Set(logs.map((l) => l.application));
    return Array.from(set).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const from = dateFrom ? new Date(dateFrom).getTime() : null;
    const to = dateTo ? new Date(dateTo).getTime() + 24 * 3600 * 1000 - 1 : null;

    let rows = logs.filter((l) => {
      if (actionFilter !== "ALL" && l.action !== actionFilter) return false;
      if (appFilter !== "ALL" && l.application !== appFilter) return false;
      if (protoFilter !== "ALL" && l.protocol !== protoFilter) return false;
      const t = new Date(l.timestamp).getTime();
      if (from && t < from) return false;
      if (to && t > to) return false;
      if (!q) return true;
      return (
        l.application.toLowerCase().includes(q) ||
        l.sourceIp.includes(q) ||
        l.destinationIp.includes(q) ||
        l.hostname.toLowerCase().includes(q) ||
        l.matchedRule.toLowerCase().includes(q) ||
        String(l.destinationPort).includes(q) ||
        l.protocol.toLowerCase().includes(q)
      );
    });

    rows = [...rows].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      let cmp = 0;
      if (typeof av === "number" && typeof bv === "number") cmp = av - bv;
      else cmp = String(av).localeCompare(String(bv));
      return sortDir === "asc" ? cmp : -cmp;
    });

    return rows;
  }, [logs, query, actionFilter, appFilter, protoFilter, dateFrom, dateTo, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [query, actionFilter, appFilter, protoFilter, dateFrom, dateTo]);

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(k);
      setSortDir(k === "timestamp" || k === "bytesTransferred" ? "desc" : "asc");
    }
  };

  const handleExport = () => {
    const csv = toCsv(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cybira-logs-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} log ${filtered.length === 1 ? "entry" : "entries"}`);
  };

  const handleClear = () => {
    clearLogs();
    toast.success("All logs cleared");
  };

  const resetFilters = () => {
    setQuery("");
    setActionFilter("ALL");
    setAppFilter("ALL");
    setProtoFilter("ALL");
    setDateFrom("");
    setDateTo("");
  };

  const SortHead = ({ label, k, align }: { label: string; k: SortKey; align?: "right" }) => (
    <button
      onClick={() => toggleSort(k)}
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-100 transition-colors",
        align === "right" && "ml-auto",
      )}
    >
      {label}
      {sortKey === k ? (
        sortDir === "asc" ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
      ) : (
        <ArrowUpDown className="w-3 h-3 opacity-40" />
      )}
    </button>
  );

  const allowedCount = logs.filter((l) => l.action === "Allowed").length;
  const blockedCount = logs.length - allowedCount;

  return (
    <AppLayout title="Traffic Logs">
      <div className="space-y-5">
        {/* Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            label="Total entries"
            value={logs.length.toLocaleString()}
            icon={<ScrollText className="w-4 h-4" />}
            accent="#3B82F6"
          />
          <StatCard
            label="Allowed"
            value={allowedCount.toLocaleString()}
            icon={<CheckCircle2 className="w-4 h-4" />}
            accent="#22C55E"
          />
          <StatCard
            label="Blocked"
            value={blockedCount.toLocaleString()}
            icon={<ShieldBan className="w-4 h-4" />}
            accent="#EF4444"
          />
        </div>

        {/* Filters */}
        <Card className="border-white/10 bg-[#1E293B]/70 backdrop-blur-md rounded-2xl shadow-lg shadow-black/20">
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input
                  placeholder="Search app, IP, host, rule, port…"
                  className="pl-9 h-10 bg-[#0F172A]/70 border-white/10 focus-visible:ring-[#3B82F6]/40"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="md:col-span-2">
                <Select value={actionFilter} onValueChange={(v) => setActionFilter(v as typeof actionFilter)}>
                  <SelectTrigger className="h-10 bg-[#0F172A]/70 border-white/10"><SelectValue placeholder="Action" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All actions</SelectItem>
                    <SelectItem value="Allowed">Allowed</SelectItem>
                    <SelectItem value="Blocked">Blocked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Select value={appFilter} onValueChange={setAppFilter}>
                  <SelectTrigger className="h-10 bg-[#0F172A]/70 border-white/10"><SelectValue placeholder="Application" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All apps</SelectItem>
                    {apps.map((a) => (
                      <SelectItem key={a} value={a}>{a}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Select value={protoFilter} onValueChange={setProtoFilter}>
                  <SelectTrigger className="h-10 bg-[#0F172A]/70 border-white/10"><SelectValue placeholder="Protocol" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All protocols</SelectItem>
                    {["TCP","UDP","HTTPS","DNS","ICMP"].map((p) => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-1">
                <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} aria-label="From date" className="h-10 bg-[#0F172A]/70 border-white/10" />
              </div>
              <div className="md:col-span-1">
                <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} aria-label="To date" className="h-10 bg-[#0F172A]/70 border-white/10" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 justify-between pt-1 border-t border-white/5">
              <div className="text-xs text-slate-400 pt-2">
                Showing <span className="text-slate-100 font-semibold">{filtered.length.toLocaleString()}</span> of {logs.length.toLocaleString()} entries
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Button variant="ghost" size="sm" onClick={resetFilters} className="text-slate-300 hover:text-slate-100">Reset</Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExport}
                  disabled={filtered.length === 0}
                  className="border-[#3B82F6]/40 text-[#93C5FD] hover:bg-[#3B82F6]/10 hover:text-white"
                >
                  <Download className="w-4 h-4 mr-1.5" /> Export CSV
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={logs.length === 0}
                      className="border-[#EF4444]/40 text-[#FCA5A5] hover:bg-[#EF4444]/10 hover:text-white"
                    >
                      <Trash2 className="w-4 h-4 mr-1.5" /> Clear logs
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Clear all traffic logs?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This permanently removes every log entry. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleClear}>Clear logs</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card className="border-white/10 bg-[#1E293B]/70 backdrop-blur-md rounded-2xl shadow-lg shadow-black/20 overflow-hidden">
          <CardContent className="p-0">
            {loading ? (
              <LogsSkeleton />
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center px-6">
                <div className="w-14 h-14 rounded-2xl bg-[#3B82F6]/10 border border-[#3B82F6]/20 grid place-items-center mb-4">
                  <ShieldAlert className="w-7 h-7 text-[#3B82F6]" />
                </div>
                <div className="font-semibold text-slate-100">No logs to display</div>
                <div className="text-sm text-slate-400 mt-1 max-w-sm">
                  {logs.length === 0
                    ? "Traffic logs will appear here as the firewall inspects new connections."
                    : "No entries match the current filters. Try resetting them."}
                </div>
                {logs.length > 0 && (
                  <Button variant="ghost" size="sm" className="mt-4 text-[#93C5FD] hover:text-white hover:bg-[#3B82F6]/10" onClick={resetFilters}>
                    Reset filters
                  </Button>
                )}
              </div>
            ) : (
              <div className="max-h-[640px] overflow-auto">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-[#0F172A]/95 backdrop-blur-md">
                    <TableRow className="hover:bg-transparent border-white/10">
                      <TableHead className="text-slate-400"><SortHead label="Time" k="timestamp" /></TableHead>
                      <TableHead className="text-slate-400"><SortHead label="Application" k="application" /></TableHead>
                      <TableHead className="text-slate-400"><SortHead label="Source" k="sourceIp" /></TableHead>
                      <TableHead className="text-slate-400"><SortHead label="Destination" k="destinationIp" /></TableHead>
                      <TableHead className="text-slate-400"><SortHead label="Port" k="destinationPort" /></TableHead>
                      <TableHead className="text-slate-400"><SortHead label="Proto" k="protocol" /></TableHead>
                      <TableHead className="text-slate-400">Hostname</TableHead>
                      <TableHead className="text-slate-400 text-right"><SortHead label="Bytes" k="bytesTransferred" align="right" /></TableHead>
                      <TableHead className="text-slate-400"><SortHead label="Action" k="action" /></TableHead>
                      <TableHead className="text-slate-400"><SortHead label="Severity" k="severity" /></TableHead>
                      <TableHead className="text-slate-400">Matched rule</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paged.map((l, i) => (
                      <TableRow
                        key={l.id}
                        className={cn(
                          "text-sm border-white/5 transition-colors",
                          i % 2 === 0 ? "bg-transparent" : "bg-white/[0.02]",
                          "hover:bg-[#3B82F6]/[0.06]",
                        )}
                      >
                        <TableCell className="whitespace-nowrap font-mono text-xs text-slate-400">
                          {new Date(l.timestamp).toLocaleString()}
                        </TableCell>
                        <TableCell className="font-medium text-slate-100">{l.application}</TableCell>
                        <TableCell className="font-mono text-xs text-slate-300">{l.sourceIp}</TableCell>
                        <TableCell className="font-mono text-xs text-slate-300">{l.destinationIp}</TableCell>
                        <TableCell className="font-mono text-xs text-slate-300">{l.destinationPort}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("text-[10px] font-semibold tracking-wide", PROTOCOL_STYLES[l.protocol])}>
                            {l.protocol}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-slate-400 max-w-[180px] truncate" title={l.hostname}>
                          {l.hostname}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-slate-300">{formatBytes(l.bytesTransferred)}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-[10px] font-semibold tracking-wide gap-1",
                              l.action === "Allowed"
                                ? "bg-[#22C55E]/15 text-[#86EFAC] border-[#22C55E]/40"
                                : "bg-[#EF4444]/15 text-[#FCA5A5] border-[#EF4444]/40",
                            )}
                          >
                            <span className={cn("w-1.5 h-1.5 rounded-full", l.action === "Allowed" ? "bg-[#22C55E]" : "bg-[#EF4444]")} />
                            {l.action.toUpperCase()}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("text-[10px] font-semibold tracking-wide", SEVERITY_STYLES[l.severity])}>
                            {l.severity}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-slate-400 max-w-[160px] truncate" title={l.matchedRule}>
                          {l.matchedRule}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Pagination */}
        {!loading && filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-400">
              Page <span className="text-slate-100 font-semibold">{currentPage}</span> of {totalPages}
            </div>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" onClick={() => setPage(1)} disabled={currentPage === 1} className="border-white/10 bg-[#1E293B]/70">First</Button>
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className="border-white/10 bg-[#1E293B]/70">Prev</Button>
              <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="border-white/10 bg-[#1E293B]/70">Next</Button>
              <Button variant="outline" size="sm" onClick={() => setPage(totalPages)} disabled={currentPage === totalPages} className="border-white/10 bg-[#1E293B]/70">Last</Button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function StatCard({ label, value, icon, accent }: { label: string; value: string; icon: React.ReactNode; accent: string }) {
  return (
    <Card
      className="border-white/10 bg-[#1E293B]/70 backdrop-blur-md rounded-2xl shadow-lg shadow-black/20 overflow-hidden relative"
    >
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-[2px]"
        style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
      />
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</div>
          <div
            className="w-8 h-8 rounded-lg grid place-items-center"
            style={{ background: `${accent}1A`, color: accent, border: `1px solid ${accent}40` }}
          >
            {icon}
          </div>
        </div>
        <div className="text-3xl font-bold mt-3 tabular-nums text-slate-50">{value}</div>
      </CardContent>
    </Card>
  );
}

function LogsSkeleton() {
  return (
    <div className="p-4 space-y-2">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 py-2">
          <div className="h-4 w-32 rounded bg-white/5 animate-pulse" />
          <div className="h-4 w-24 rounded bg-white/5 animate-pulse" />
          <div className="h-4 w-28 rounded bg-white/5 animate-pulse" />
          <div className="h-4 w-28 rounded bg-white/5 animate-pulse" />
          <div className="h-4 w-16 rounded bg-white/5 animate-pulse" />
          <div className="h-4 flex-1 rounded bg-white/5 animate-pulse" />
        </div>
      ))}
    </div>
  );
}
