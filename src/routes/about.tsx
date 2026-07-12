import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Zap, Lock, Server } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Cybira Firewall" },
      { name: "description", content: "About Cybira Firewall: enterprise-grade network protection with a modern console." },
      { property: "og:title", content: "About Cybira Firewall" },
      { property: "og:description", content: "Modern firewall management inspired by Windows Defender Firewall." },
    ],
  }),
  component: AboutPage,
});

const features = [
  { icon: Shield, title: "Adaptive protection", desc: "Strict, Standard and Custom modes for any environment." },
  { icon: Zap, title: "Realtime insight", desc: "Live traffic charts and activity ready for a socket layer." },
  { icon: Lock, title: "Fine-grained rules", desc: "Manage APP, IP, PORT and DOMAIN rules with priorities." },
  { icon: Server, title: "REST-ready API", desc: "Endpoint surface mapped from the classic Express/SQLite spec." },
];

function AboutPage() {
  return (
    <AppLayout title="About Cybira">
      <div className="max-w-3xl">
        <Card className="glass-card mb-4">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-xl grid place-items-center bg-primary/15 text-primary glow-primary">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-semibold tracking-tight">Cybira Firewall</h2>
                <p className="text-sm text-muted-foreground">Enterprise-grade firewall management console</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Cybira is a professional firewall management dashboard inspired by Windows Defender
              Firewall. It ships with a full rules engine, live traffic charts, mode-based
              protection profiles and a clean, dark, cybersecurity-grade UI.
            </p>
          </CardContent>
        </Card>

        <div className="grid sm:grid-cols-2 gap-4">
          {features.map((f) => (
            <Card key={f.title} className="glass-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <f.icon className="w-4 h-4 text-primary" /> {f.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">{f.desc}</CardContent>
            </Card>
          ))}
        </div>

        <p className="text-xs text-muted-foreground mt-6">
          Version 1.0.0 · Built with React, TypeScript, Tailwind and Recharts.
        </p>
      </div>
    </AppLayout>
  );
}
