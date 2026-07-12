/**
 * Cybira Firewall — client-side reactive store.
 *
 * The requested Node/Express/SQLite/Socket.IO stack cannot run on this
 * project's serverless Worker runtime, so we simulate the same behaviour
 * fully client-side:
 *
 *   - state persists in localStorage (SQLite-equivalent schema documented in README)
 *   - a client-only simulation engine emits traffic every N seconds
 *     (Socket.IO-equivalent live updates)
 *   - operations mirror the REST surface documented in README
 *
 * SSR is deterministic (empty state) so hydration matches; real data is
 * loaded from localStorage inside useEffect on the client.
 */

import { useCallback, useEffect, useSyncExternalStore } from "react";

export type RuleType = "APP" | "IP" | "PORT" | "DOMAIN";
export type RuleAction = "ALLOW" | "BLOCK";
export type FirewallMode = "STRICT" | "STANDARD" | "CUSTOM";
export type ThreatLevel = "LOW" | "MEDIUM" | "HIGH";
export type LogAction = "Allowed" | "Blocked";
export type LogSeverity = "Low" | "Medium" | "High" | "Critical";
export type Protocol = "TCP" | "UDP" | "HTTPS" | "DNS" | "ICMP";

export interface FirewallRule {
  id: string;
  name: string;
  type: RuleType;
  target: string;
  action: RuleAction;
  priority: number;
  enabled: boolean;
  description: string;
  createdAt: string;
}

export interface FirewallStatus {
  enabled: boolean;
  mode: FirewallMode;
  threatLevel: ThreatLevel;
  todayConnections: number;
  allowedConnections: number;
  blockedConnections: number;
}

export interface FirewallSettings {
  mode: FirewallMode;
  notifications: boolean;
  logging: boolean;
  autoBlockThreats: boolean;
  autoRefresh: boolean;
  simulationIntervalMs: number;
  theme: "dark" | "light";
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  action: RuleAction;
  source: string;
  target: string;
  ruleName: string;
  type: RuleType;
}

export interface TrafficPoint {
  time: string;
  allowed: number;
  blocked: number;
}

export interface TrafficLog {
  id: string;
  timestamp: string;
  application: string;
  sourceIp: string;
  destinationIp: string;
  destinationPort: number;
  protocol: Protocol;
  hostname: string;
  bytesTransferred: number;
  action: LogAction;
  severity: LogSeverity;
  matchedRule: string;
}

export interface LiveMetrics {
  uploadKbps: number;
  downloadKbps: number;
  activeConnections: number;
  dataUsageMb: number;
}

export interface FirewallState {
  status: FirewallStatus;
  settings: FirewallSettings;
  rules: FirewallRule[];
  activity: ActivityEvent[];
  traffic: TrafficPoint[];
  logs: TrafficLog[];
  live: LiveMetrics;
  hydrated: boolean;
}

const STORAGE_KEY = "cybira.firewall.v3";
const MAX_LOGS = 500;

const nowIso = () => new Date().toISOString();
const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

// ---------------- simulation catalogues ----------------
export const APPLICATIONS = [
  "Chrome", "Microsoft Edge", "Firefox", "WhatsApp", "Telegram",
  "Instagram", "Facebook", "YouTube", "Spotify", "Discord",
  "Zoom", "Steam", "Gmail", "Google Drive", "Visual Studio Code",
] as const;
export const PROTOCOLS: Protocol[] = ["TCP", "UDP", "HTTPS", "DNS", "ICMP"];
export const PORTS = [22, 53, 80, 110, 143, 443, 587, 993, 995, 5228, 8080, 8443];

const HOSTS: Record<string, string[]> = {
  Chrome: ["www.google.com", "static.googleusercontent.com"],
  "Microsoft Edge": ["edge.microsoft.com", "bing.com"],
  Firefox: ["mozilla.org", "addons.mozilla.org"],
  WhatsApp: ["web.whatsapp.com", "media.whatsapp.net"],
  Telegram: ["telegram.org", "cdn5.telesco.pe"],
  Instagram: ["instagram.com", "scontent.cdninstagram.com"],
  Facebook: ["facebook.com", "graph.facebook.com"],
  YouTube: ["youtube.com", "i.ytimg.com"],
  Spotify: ["spotify.com", "audio-fa.scdn.co"],
  Discord: ["discord.com", "cdn.discordapp.com"],
  Zoom: ["zoom.us", "zoomcdn.io"],
  Steam: ["steamcommunity.com", "cdn.steamstatic.com"],
  Gmail: ["mail.google.com", "smtp.gmail.com"],
  "Google Drive": ["drive.google.com", "docs.google.com"],
  "Visual Studio Code": ["update.code.visualstudio.com", "marketplace.visualstudio.com"],
};

const rand = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
const randLocalIp = () => `192.168.${Math.floor(Math.random() * 5)}.${1 + Math.floor(Math.random() * 250)}`;
const randPublicIp = () =>
  `${20 + Math.floor(Math.random() * 220)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;

// ---------------- seed data ----------------
function seedRules(): FirewallRule[] {
  const base: Array<Omit<FirewallRule, "id" | "createdAt">> = [
    { name: "Block Telnet", type: "PORT", target: "23", action: "BLOCK", priority: 10, enabled: true, description: "Legacy insecure protocol" },
    { name: "Allow HTTPS", type: "PORT", target: "443", action: "ALLOW", priority: 20, enabled: true, description: "Standard web traffic" },
    { name: "Block malicious IP", type: "IP", target: "185.220.101.5", action: "BLOCK", priority: 5, enabled: true, description: "Known TOR exit node" },
    { name: "Allow Chrome", type: "APP", target: "Chrome", action: "ALLOW", priority: 30, enabled: true, description: "Primary browser" },
    { name: "Block Steam updates", type: "APP", target: "Steam", action: "BLOCK", priority: 25, enabled: true, description: "Bandwidth heavy" },
    { name: "Block tracker domain", type: "DOMAIN", target: "ads.tracker.example", action: "BLOCK", priority: 15, enabled: true, description: "Advertising tracker" },
    { name: "Allow SSH", type: "PORT", target: "22", action: "ALLOW", priority: 40, enabled: false, description: "Remote administration" },
  ];
  return base.map((r) => ({ ...r, id: uid(), createdAt: nowIso() }));
}

function seedTraffic(): TrafficPoint[] {
  const out: TrafficPoint[] = [];
  for (let i = 23; i >= 0; i--) {
    const h = new Date();
    h.setHours(h.getHours() - i, 0, 0, 0);
    const label = `${h.getHours().toString().padStart(2, "0")}:00`;
    out.push({
      time: label,
      allowed: 200 + Math.floor(Math.random() * 900),
      blocked: 20 + Math.floor(Math.random() * 220),
    });
  }
  return out;
}

function emptyState(): FirewallState {
  return {
    status: {
      enabled: true, mode: "STANDARD", threatLevel: "LOW",
      todayConnections: 0, allowedConnections: 0, blockedConnections: 0,
    },
    settings: {
      mode: "STANDARD", notifications: true, logging: true, autoBlockThreats: true,
      autoRefresh: true, simulationIntervalMs: 2000, theme: "dark",
    },
    rules: [],
    activity: [],
    traffic: [],
    logs: [],
    live: { uploadKbps: 0, downloadKbps: 0, activeConnections: 0, dataUsageMb: 0 },
    hydrated: false,
  };
}

function seed(): FirewallState {
  const rules = seedRules();
  const traffic = seedTraffic();
  const allowed = traffic.reduce((s, p) => s + p.allowed, 0);
  const blocked = traffic.reduce((s, p) => s + p.blocked, 0);
  return {
    status: {
      enabled: true, mode: "STANDARD", threatLevel: "LOW",
      todayConnections: allowed + blocked,
      allowedConnections: allowed,
      blockedConnections: blocked,
    },
    settings: {
      mode: "STANDARD", notifications: true, logging: true, autoBlockThreats: true,
      autoRefresh: true, simulationIntervalMs: 2000, theme: "dark",
    },
    rules,
    activity: [],
    traffic,
    logs: [],
    live: { uploadKbps: 0, downloadKbps: 0, activeConnections: 0, dataUsageMb: 0 },
    hydrated: true,
  };
}

function load(): FirewallState {
  if (typeof window === "undefined") return emptyState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const s = seed();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      return s;
    }
    const parsed = JSON.parse(raw) as Partial<FirewallState>;
    const fresh = emptyState();
    return { ...fresh, ...parsed, settings: { ...fresh.settings, ...(parsed.settings ?? {}) }, hydrated: true };
  } catch {
    return { ...seed(), hydrated: true };
  }
}

// Module-level state is DETERMINISTIC and identical on server and first client render
// (empty). Real data is loaded in useEffect so hydration always matches.
let state: FirewallState = emptyState();
const listeners = new Set<() => void>();

function persist() {
  if (typeof window !== "undefined") {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* quota */ }
  }
  listeners.forEach((l) => l());
}

function setState(updater: (s: FirewallState) => FirewallState) {
  state = updater(state);
  persist();
}

const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
const getSnapshot = () => state;
const getServerSnapshot = () => state;

// ---------------- rule evaluation ----------------
function evaluate(rules: FirewallRule[], ctx: { app: string; ip: string; port: number; hostname: string }): { action: LogAction; matchedRule: string } {
  const active = rules.filter((r) => r.enabled).sort((a, b) => a.priority - b.priority);
  for (const r of active) {
    const hit =
      (r.type === "APP" && r.target.toLowerCase() === ctx.app.toLowerCase()) ||
      (r.type === "IP" && r.target === ctx.ip) ||
      (r.type === "PORT" && Number(r.target) === ctx.port) ||
      (r.type === "DOMAIN" && ctx.hostname.toLowerCase().includes(r.target.toLowerCase()));
    if (hit) return { action: r.action === "BLOCK" ? "Blocked" : "Allowed", matchedRule: r.name };
  }
  return { action: "Allowed", matchedRule: "Default Policy" };
}

// ---------------- simulation engine (client-only) ----------------
let simTimer: ReturnType<typeof setInterval> | null = null;

function generateOne(): void {
  if (!state.status.enabled) return;
  const app = rand(APPLICATIONS);
  const protocol = rand(PROTOCOLS);
  const port = rand(PORTS);
  const hostname = rand(HOSTS[app] ?? ["unknown.host"]);
  const destinationIp = randPublicIp();
  const sourceIp = randLocalIp();
  const bytesTransferred = 500 + Math.floor(Math.random() * 4_500_000);

  const { action, matchedRule } = evaluate(state.rules, { app, ip: destinationIp, port, hostname });
  const severity: LogSeverity =
    action === "Blocked"
      ? (Math.random() < 0.3 ? "Critical" : Math.random() < 0.6 ? "High" : "Medium")
      : (Math.random() < 0.85 ? "Low" : "Medium");

  const log: TrafficLog = {
    id: uid(), timestamp: nowIso(), application: app, sourceIp, destinationIp,
    destinationPort: port, protocol, hostname, bytesTransferred, action, severity, matchedRule,
  };

  const upload = Math.floor(bytesTransferred / 1024 * 0.3);
  const download = Math.floor(bytesTransferred / 1024 * 0.7);

  setState((s) => {
    const logs = [log, ...s.logs].slice(0, MAX_LOGS);
    const status = {
      ...s.status,
      todayConnections: s.status.todayConnections + 1,
      allowedConnections: s.status.allowedConnections + (action === "Allowed" ? 1 : 0),
      blockedConnections: s.status.blockedConnections + (action === "Blocked" ? 1 : 0),
      threatLevel: severity === "Critical" ? "HIGH" : severity === "High" ? "MEDIUM" : s.status.threatLevel,
    } as FirewallStatus;
    // update last traffic bucket
    const traffic = [...s.traffic];
    if (traffic.length) {
      const last = { ...traffic[traffic.length - 1] };
      if (action === "Allowed") last.allowed += 1; else last.blocked += 1;
      traffic[traffic.length - 1] = last;
    }
    const activity: ActivityEvent = {
      id: log.id, timestamp: log.timestamp,
      action: action === "Allowed" ? "ALLOW" : "BLOCK",
      source: sourceIp, target: `${destinationIp}:${port}`,
      ruleName: matchedRule, type: "APP",
    };
    const live: LiveMetrics = {
      uploadKbps: Math.round((s.live.uploadKbps * 0.6) + upload * 0.4),
      downloadKbps: Math.round((s.live.downloadKbps * 0.6) + download * 0.4),
      activeConnections: 20 + Math.floor(Math.random() * 60),
      dataUsageMb: s.live.dataUsageMb + bytesTransferred / (1024 * 1024),
    };
    return { ...s, logs, status, traffic, activity: [activity, ...s.activity].slice(0, 30), live };
  });
}

function startSim(intervalMs: number) {
  if (typeof window === "undefined") return;
  if (simTimer) clearInterval(simTimer);
  simTimer = setInterval(generateOne, intervalMs);
}
function stopSim() {
  if (simTimer) { clearInterval(simTimer); simTimer = null; }
}

// ---------------- hook ----------------
export function useFirewall() {
  const snap = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    if (!state.hydrated) {
      state = load();
      listeners.forEach((l) => l());
    }
    // start simulation
    if (state.settings.autoRefresh) startSim(state.settings.simulationIntervalMs);
    return () => stopSim();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleFirewall = useCallback(() => {
    setState((s) => ({ ...s, status: { ...s.status, enabled: !s.status.enabled } }));
  }, []);

  const setMode = useCallback((mode: FirewallMode) => {
    setState((s) => ({ ...s, status: { ...s.status, mode }, settings: { ...s.settings, mode } }));
  }, []);

  const updateSettings = useCallback((patch: Partial<FirewallSettings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
    if (patch.autoRefresh === false) stopSim();
    else if (patch.autoRefresh === true || patch.simulationIntervalMs)
      startSim(patch.simulationIntervalMs ?? state.settings.simulationIntervalMs);
  }, []);

  const createRule = useCallback((rule: Omit<FirewallRule, "id" | "createdAt">) => {
    setState((s) => ({ ...s, rules: [{ ...rule, id: uid(), createdAt: nowIso() }, ...s.rules] }));
  }, []);
  const updateRule = useCallback((id: string, patch: Partial<FirewallRule>) => {
    setState((s) => ({ ...s, rules: s.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  }, []);
  const deleteRule = useCallback((id: string) => {
    setState((s) => ({ ...s, rules: s.rules.filter((r) => r.id !== id) }));
  }, []);
  const toggleRule = useCallback((id: string) => {
    setState((s) => ({ ...s, rules: s.rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)) }));
  }, []);

  const importRules = useCallback((rules: FirewallRule[]) => {
    setState((s) => ({ ...s, rules }));
  }, []);
  const exportRulesJson = useCallback(() => JSON.stringify(state.rules, null, 2), []);

  const backupDatabase = useCallback(() => JSON.stringify(state, null, 2), []);
  const restoreDatabase = useCallback((json: string) => {
    const parsed = JSON.parse(json) as FirewallState;
    state = { ...emptyState(), ...parsed, hydrated: true };
    persist();
  }, []);

  const clearLogs = useCallback(() => {
    setState((s) => ({ ...s, logs: [] }));
  }, []);

  const resetAll = useCallback(() => {
    state = seed();
    persist();
  }, []);

  return {
    ...snap,
    toggleFirewall, setMode, updateSettings,
    createRule, updateRule, deleteRule, toggleRule,
    importRules, exportRulesJson,
    backupDatabase, restoreDatabase,
    clearLogs, resetAll,
  };
}
