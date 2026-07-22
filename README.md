# Cybira Firewall Console

Frontend-only cybersecurity dashboard built with pure HTML5, CSS3, and Vanilla JavaScript. No backend, no build step — open `index.html` and it works.

## Pages
- **index.html** — Dashboard (status, threat level, allowed/blocked, active rules, traffic chart, recent activity)
- **live.html** — Live Traffic (bandwidth, active connections, live event stream, protocol/app/IP breakdowns)
- **rules.html** — Firewall Rules (IP / Domain / Port / Application) with full CRUD, priority, hits, enable toggles
- **logs.html** — Traffic Logs with search, filters, date range, sort, pagination, CSV export, clear
- **analytics.html** — Today / Weekly / Monthly reports, protocol distribution, top apps/IPs/ports, threat trend, efficiency, rule usage
- **settings.html** — Firewall mode, preferences, simulation interval, rules import/export, reset
- **about.html** — Product info

## Run
Just double-click `index.html`, or serve locally:
```
npx serve .
# or
python3 -m http.server 8000
```

## Data
All data is virtual. A simulation engine runs every 2s (configurable in Settings) and persists to `localStorage` under `cybira-state-v1`.

## Structure
```
css/style.css        # Design system & components
js/common.js         # Layout, state store, simulation, toast/modal
js/charts.js         # Canvas chart library (area, line, bar, donut, grouped)
js/dashboard.js ... js/about.js   # Per-page logic
*.html               # One file per page
```

## Tech
- HTML5, CSS3 (custom design tokens, glassmorphism, dark cybersecurity theme)
- Vanilla JavaScript (ES2019+)
- HTML5 Canvas for charts
- No frameworks, no dependencies
