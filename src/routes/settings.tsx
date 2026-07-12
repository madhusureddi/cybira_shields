import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { useFirewall, type FirewallMode } from "@/lib/firewall-store";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ShieldAlert, ShieldCheck, ShieldQuestion, RefreshCw, Download, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useRef } from "react";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Cybira Firewall" },
      { name: "description", content: "Configure firewall mode, notifications, logging and threat handling." },
      { property: "og:title", content: "Cybira Firewall — Settings" },
      { property: "og:description", content: "Tune firewall mode and preferences." },
    ],
  }),
  component: SettingsPage,
});

const modes: Array<{ id: FirewallMode; title: string; desc: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "STRICT", title: "Strict", desc: "Block by default. Only explicit allow rules pass.", icon: ShieldAlert },
  { id: "STANDARD", title: "Standard", desc: "Balanced protection for everyday use.", icon: ShieldCheck },
  { id: "CUSTOM", title: "Custom", desc: "Fully user-defined behaviour based on your rules.", icon: ShieldQuestion },
];

function SettingsPage() {
  const { settings, setMode, updateSettings, resetAll, importRules, exportRulesJson } = useFirewall();

  const onExport = () => {
    const blob = new Blob([exportRulesJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `cybira-rules-${new Date().toISOString().slice(0,10)}.json`;
    a.click(); URL.revokeObjectURL(url);
    toast.success("Rules exported");
  };

  const onImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error("Invalid file");
        importRules(parsed);
        toast.success(`Imported ${parsed.length} rules`);
      } catch {
        toast.error("Invalid rules JSON");
      }
    };
    reader.readAsText(file);
  };

  return (
    <AppLayout title="Settings">
      <div className="grid gap-4 max-w-3xl">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Firewall mode</CardTitle>
            <CardDescription>Choose how strictly Cybira handles unknown traffic.</CardDescription>
          </CardHeader>
          <CardContent>
            <RadioGroup
              value={settings.mode}
              onValueChange={(v) => {
                setMode(v as FirewallMode);
                toast.success(`Mode set to ${v}`);
              }}
              className="grid gap-3 md:grid-cols-3"
            >
              {modes.map((m) => (
                <label
                  key={m.id}
                  htmlFor={`mode-${m.id}`}
                  className={`cursor-pointer rounded-lg border p-4 flex flex-col gap-2 transition-colors ${
                    settings.mode === m.id
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <m.icon className="w-5 h-5 text-primary" />
                    <RadioGroupItem id={`mode-${m.id}`} value={m.id} />
                  </div>
                  <div className="font-medium">{m.title}</div>
                  <div className="text-xs text-muted-foreground">{m.desc}</div>
                </label>
              ))}
            </RadioGroup>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Preferences</CardTitle>
            <CardDescription>Control notifications and logging behaviour.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ToggleRow
              label="Desktop notifications"
              hint="Alert me when a threat is blocked."
              value={settings.notifications}
              onChange={(v) => updateSettings({ notifications: v })}
            />
            <ToggleRow
              label="Activity logging"
              hint="Keep a 30-day log of allowed and blocked events."
              value={settings.logging}
              onChange={(v) => updateSettings({ logging: v })}
            />
            <ToggleRow
              label="Auto-refresh dashboard"
              hint="Update live metrics automatically."
              value={settings.autoRefresh}
              onChange={(v) => updateSettings({ autoRefresh: v })}
            />
            <div className="flex items-center justify-between gap-4 pt-2">
              <div>
                <Label className="text-sm">Simulation interval</Label>
                <p className="text-xs text-muted-foreground mt-0.5">How often simulated traffic is generated (ms).</p>
              </div>
              <Input
                type="number" min={500} step={500} className="w-32"
                value={settings.simulationIntervalMs}
                onChange={(e) => updateSettings({ simulationIntervalMs: Math.max(500, Number(e.target.value) || 2000) })}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle>Backup & restore</CardTitle>
            <CardDescription>Export or import your firewall rules as JSON.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={onExport}>
              <Download className="w-4 h-4 mr-2" /> Export rules
            </Button>
            <ImportButton onFile={onImport} />
          </CardContent>
        </Card>

        <Card className="glass-card border-destructive/40">
          <CardHeader>
            <CardTitle className="text-destructive">Danger zone</CardTitle>
            <CardDescription>Reset all rules, settings and simulated traffic.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="destructive"
              onClick={() => {
                resetAll();
                toast.success("Firewall data reset");
              }}
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset to defaults
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}

function ToggleRow({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border pb-4 last:border-none last:pb-0">
      <div>
        <Label className="text-sm">{label}</Label>
        <p className="text-xs text-muted-foreground mt-0.5">{hint}</p>
      </div>
      <Switch checked={value} onCheckedChange={onChange} />
    </div>
  );
}

function ImportButton({ onFile }: { onFile: (f: File) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref} type="file" accept="application/json" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }}
      />
      <Button variant="outline" onClick={() => ref.current?.click()}>
        <Upload className="w-4 h-4 mr-2" /> Import rules
      </Button>
    </>
  );
}
