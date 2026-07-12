# Cybira Firewall

Enterprise-grade firewall management console inspired by Windows Defender Firewall.

## Features

- **Dashboard** — firewall status, mode, threat level, today's connections, allow/block totals, 24h traffic chart, recent activity feed.
- **Rules** — full CRUD for APP / IP / PORT / DOMAIN rules with priorities, enable/disable, search, filter, sort, validation and confirmation dialogs.
- **Settings** — Strict / Standard / Custom firewall modes, notification, logging and auto-block toggles, reset-to-defaults.
- **About** — product overview.

## Stack

This project runs on the Lovable **TanStack Start** template (React 19 + TypeScript + Vite + Tailwind v4 + Recharts + shadcn/ui) deployed to a Cloudflare Workers edge runtime.

> **Stack adaptation.** The original brief asked for an Express + SQLite + Socket.IO backend. The Lovable runtime is a serverless Worker, which cannot host `express`, native `better-sqlite3` bindings, or a persistent Socket.IO server. To keep behaviour identical, state is persisted client-side in `localStorage` behind a small typed store (`src/lib/firewall-store.ts`). The store exposes the same operations the REST spec below describes, so you can drop in TanStack server routes or Lovable Cloud (Supabase) later without changing the UI.

## Logical REST surface

The store mirrors these endpoints — hook them up to `src/routes/api/*.ts` (TanStack server routes) or Lovable Cloud when you're ready:

| Method | Path                       | Purpose                       |
| ------ | -------------------------- | ----------------------------- |
| GET    | `/api/status`              | Read firewall status          |
| POST   | `/api/status`              | Toggle firewall on/off        |
| GET    | `/api/rules`               | List rules                    |
| POST   | `/api/rules`               | Create a rule                 |
| PUT    | `/api/rules/:id`           | Update a rule                 |
| DELETE | `/api/rules/:id`           | Delete a rule                 |
| PATCH  | `/api/rules/:id/toggle`    | Enable / disable a rule       |
| GET    | `/api/settings`            | Read settings                 |
| PUT    | `/api/settings`            | Update settings               |

## Logical schema (SQLite-equivalent)

```sql
CREATE TABLE firewall_rules (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  type         TEXT NOT NULL CHECK (type IN ('APP','IP','PORT','DOMAIN')),
  target       TEXT NOT NULL,
  action       TEXT NOT NULL CHECK (action IN ('ALLOW','BLOCK')),
  priority     INTEGER NOT NULL,
  enabled      INTEGER NOT NULL DEFAULT 1,
  description  TEXT DEFAULT '',
  created_at   TEXT NOT NULL
);

CREATE TABLE firewall_status (
  id                     INTEGER PRIMARY KEY CHECK (id = 1),
  enabled                INTEGER NOT NULL DEFAULT 1,
  mode                   TEXT NOT NULL DEFAULT 'STANDARD',
  threat_level           TEXT NOT NULL DEFAULT 'LOW',
  today_connections      INTEGER NOT NULL DEFAULT 0,
  allowed_connections    INTEGER NOT NULL DEFAULT 0,
  blocked_connections    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE settings (
  id                    INTEGER PRIMARY KEY CHECK (id = 1),
  mode                  TEXT NOT NULL DEFAULT 'STANDARD',
  notifications         INTEGER NOT NULL DEFAULT 1,
  logging               INTEGER NOT NULL DEFAULT 1,
  auto_block_threats    INTEGER NOT NULL DEFAULT 1
);
```

## Development

```bash
bun install
bun run dev
```

Then open the preview URL. The app is fully client-side reactive — every change (rules, toggles, mode) persists across reloads via `localStorage`.

## Folder structure

```
src/
  components/
    AppLayout.tsx        # sidebar + top nav + firewall toggle
    ui/                  # shadcn primitives
  lib/
    firewall-store.ts    # typed store + REST-equivalent operations
    utils.ts
  routes/
    __root.tsx           # shell, metadata, providers
    index.tsx            # Dashboard
    rules.tsx            # Rules CRUD
    settings.tsx         # Modes + preferences
    about.tsx            # About
    sitemap[.]xml.ts     # Sitemap
  styles.css             # Design system tokens (dark cybersecurity theme)
```
