// Cybira — shared layout, state, utilities
(function () {
  const ICONS = {
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>',
    radio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.9 19.1a10 10 0 0 1 0-14.2M7.8 16.2a6 6 0 0 1 0-8.4"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M19.1 4.9a10 10 0 0 1 0 14.2"/></svg>',
    filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>',
    scroll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3v4a2 2 0 0 0 2 2h4"/><path d="M18 17h-7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4l5 5v7a2 2 0 0 1-2 2Z"/><path d="M9 17v2a2 2 0 0 0 2 2h6"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z"/><circle cx="12" cy="12" r="3"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    activity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    ban: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5v14"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>',
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M7 7h10v10"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 7 7 17M17 17H7V7"/></svg>',
  };

  const NAV = [
    { href: 'index.html', key: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { href: 'live.html', key: 'live', label: 'Live Traffic', icon: 'radio' },
    { href: 'rules.html', key: 'rules', label: 'Rules', icon: 'filter' },
    { href: 'logs.html', key: 'logs', label: 'Logs', icon: 'scroll' },
    { href: 'analytics.html', key: 'analytics', label: 'Analytics', icon: 'chart' },
    { href: 'settings.html', key: 'settings', label: 'Settings', icon: 'settings' },
    { href: 'about.html', key: 'about', label: 'About', icon: 'info' },
  ];

  // ------------ State store ------------
  const STORE_KEY = 'cybira-state-v1';
  const defaultSettings = {
    mode: 'STANDARD',
    notifications: true,
    logging: true,
    autoRefresh: true,
    simulationIntervalMs: 2000,
  };

  const APPS = ['chrome.exe', 'firefox.exe', 'spotify.exe', 'slack.exe', 'code.exe', 'zoom.exe', 'steam.exe', 'outlook.exe', 'teams.exe', 'unknown.exe'];
  const PROTOS = ['TCP', 'UDP', 'HTTPS', 'HTTP', 'ICMP', 'DNS'];
  const HOSTS = ['api.github.com', 'cdn.spotify.com', 'update.microsoft.com', 'malware-c2.badnet', 'phishing.example.io', 'zoom.us', 'slack.com', 'ads.tracker.net', 'unknown-host'];
  const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

  const seedRules = () => ([
    { id: uid(), name: 'Allow HTTPS Web', type: 'PORT', value: '443', direction: 'OUT', action: 'ALLOW', priority: 10, enabled: true, hits: 0, created: now() },
    { id: uid(), name: 'Allow DNS', type: 'PORT', value: '53', direction: 'OUT', action: 'ALLOW', priority: 15, enabled: true, hits: 0, created: now() },
    { id: uid(), name: 'Block Telnet', type: 'PORT', value: '23', direction: 'IN', action: 'BLOCK', priority: 5, enabled: true, hits: 0, created: now() },
    { id: uid(), name: 'Block malware C2', type: 'DOMAIN', value: 'malware-c2.badnet', direction: 'OUT', action: 'BLOCK', priority: 1, enabled: true, hits: 0, created: now() },
    { id: uid(), name: 'Block phishing domain', type: 'DOMAIN', value: 'phishing.example.io', direction: 'OUT', action: 'BLOCK', priority: 2, enabled: true, hits: 0, created: now() },
    { id: uid(), name: 'Block ad tracker', type: 'DOMAIN', value: 'ads.tracker.net', direction: 'OUT', action: 'BLOCK', priority: 20, enabled: true, hits: 0, created: now() },
    { id: uid(), name: 'Allow Chrome', type: 'APP', value: 'chrome.exe', direction: 'OUT', action: 'ALLOW', priority: 30, enabled: true, hits: 0, created: now() },
    { id: uid(), name: 'Allow Slack', type: 'APP', value: 'slack.exe', direction: 'OUT', action: 'ALLOW', priority: 30, enabled: true, hits: 0, created: now() },
    { id: uid(), name: 'Block unknown.exe', type: 'APP', value: 'unknown.exe', direction: 'OUT', action: 'BLOCK', priority: 8, enabled: true, hits: 0, created: now() },
    { id: uid(), name: 'Block suspicious IP', type: 'IP', value: '203.0.113.66', direction: 'IN', action: 'BLOCK', priority: 4, enabled: true, hits: 0, created: now() },
    { id: uid(), name: 'Allow internal LAN', type: 'IP', value: '192.168.0.0/16', direction: 'IN', action: 'ALLOW', priority: 12, enabled: true, hits: 0, created: now() },
    { id: uid(), name: 'Block Tor exit', type: 'IP', value: '185.220.101.42', direction: 'IN', action: 'BLOCK', priority: 6, enabled: false, hits: 0, created: now() },
  ]);

  function seedLogs(rules, n = 220) {
    const logs = [];
    const nowT = Date.now();
    for (let i = 0; i < n; i++) {
      const ts = nowT - Math.floor(Math.random() * 24 * 3600 * 1000);
      const app = pick(APPS);
      const proto = pick(PROTOS);
      const host = pick(HOSTS);
      const port = pick([80, 443, 53, 22, 23, 3389, 8080, 25565, 5222]);
      const rule = pick(rules);
      const action = rule.action;
      const severity = action === 'BLOCK' ? pick(['MEDIUM', 'HIGH', 'CRITICAL']) : pick(['LOW', 'LOW', 'MEDIUM']);
      logs.push({
        id: uid(),
        timestamp: ts,
        application: app,
        source_ip: `192.168.${rand(0,3)}.${rand(2,254)}`,
        destination_ip: `${rand(20,203)}.${rand(0,254)}.${rand(0,254)}.${rand(1,254)}`,
        destination_port: port,
        protocol: proto,
        hostname: host,
        bytes_transferred: rand(200, 250000),
        action,
        severity,
        matched_rule: rule.name,
      });
    }
    return logs.sort((a,b)=>b.timestamp - a.timestamp);
  }

  function seedTraffic() {
    const arr = [];
    const now = new Date();
    for (let i = 23; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 3600000);
      arr.push({
        time: d.getHours().toString().padStart(2,'0') + ':00',
        ts: d.getTime(),
        allowed: 200 + Math.floor(Math.random() * 400),
        blocked: 20 + Math.floor(Math.random() * 120),
      });
    }
    return arr;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    const rules = seedRules();
    const logs = seedLogs(rules);
    const traffic = seedTraffic();
    const state = {
      enabled: true,
      settings: { ...defaultSettings },
      rules,
      logs,
      traffic,
      threatLevel: 'LOW',
    };
    persist(state);
    return state;
  }

  function persist(state) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  // ------------ Helpers ------------
  function uid() { return Math.random().toString(36).slice(2, 10); }
  function now() { return Date.now(); }
  function rand(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function fmt(n) { return (n || 0).toLocaleString(); }
  function fmtBytes(b) {
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b/1024).toFixed(1) + ' KB';
    if (b < 1024 * 1024 * 1024) return (b/1024/1024).toFixed(2) + ' MB';
    return (b/1024/1024/1024).toFixed(2) + ' GB';
  }
  function fmtTime(ts) {
    const d = new Date(ts);
    return d.toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  function timeAgo(ts) {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return s + 's ago';
    if (s < 3600) return Math.floor(s/60) + 'm ago';
    if (s < 86400) return Math.floor(s/3600) + 'h ago';
    return Math.floor(s/86400) + 'd ago';
  }
  function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

  // ------------ Simulation ------------
  let simTimer = null;
  function tick() {
    const s = Cybira.state;
    if (!s.enabled) return;
    // generate 2-6 events
    const count = rand(2, 6);
    let allowedInc = 0, blockedInc = 0;
    for (let i = 0; i < count; i++) {
      const app = pick(APPS);
      const proto = pick(PROTOS);
      const host = pick(HOSTS);
      const port = pick([80, 443, 53, 22, 23, 3389, 8080]);
      // rule matching (very simplified)
      const enabledRules = s.rules.filter(r => r.enabled).sort((a,b)=>a.priority - b.priority);
      let matched = enabledRules.find(r =>
        (r.type === 'APP' && r.value === app) ||
        (r.type === 'DOMAIN' && r.value === host) ||
        (r.type === 'PORT' && String(r.value) === String(port))
      ) || enabledRules[enabledRules.length - 1];
      if (!matched) continue;
      matched.hits = (matched.hits || 0) + 1;
      const action = matched.action;
      if (action === 'ALLOW') allowedInc++; else blockedInc++;
      const severity = action === 'BLOCK' ? pick(['MEDIUM','HIGH','CRITICAL']) : 'LOW';
      s.logs.unshift({
        id: uid(), timestamp: Date.now(), application: app,
        source_ip: `192.168.${rand(0,3)}.${rand(2,254)}`,
        destination_ip: `${rand(20,203)}.${rand(0,254)}.${rand(0,254)}.${rand(1,254)}`,
        destination_port: port, protocol: proto, hostname: host,
        bytes_transferred: rand(200, 250000), action, severity, matched_rule: matched.name,
      });
    }
    if (s.logs.length > 1000) s.logs.length = 1000;

    // update traffic bucket
    const last = s.traffic[s.traffic.length - 1];
    const nowD = new Date();
    const label = nowD.getHours().toString().padStart(2,'0') + ':00';
    if (last && last.time === label) {
      last.allowed += allowedInc; last.blocked += blockedInc;
    } else {
      s.traffic.push({ time: label, ts: nowD.getTime(), allowed: allowedInc, blocked: blockedInc });
      if (s.traffic.length > 24) s.traffic.shift();
    }

    // threat level from recent blocked ratio
    const recent = s.logs.slice(0, 40);
    const bl = recent.filter(x=>x.action==='BLOCK').length;
    s.threatLevel = bl > 20 ? 'HIGH' : bl > 10 ? 'MEDIUM' : 'LOW';

    persist(s);
    Cybira._emit();
  }
  function startSim() {
    stopSim();
    simTimer = setInterval(tick, Cybira.state.settings.simulationIntervalMs || 2000);
  }
  function stopSim() { if (simTimer) { clearInterval(simTimer); simTimer = null; } }

  // ------------ Public API ------------
  const listeners = new Set();
  const Cybira = {
    ICONS, NAV,
    state: loadState(),
    fmt, fmtBytes, fmtTime, timeAgo, uid, rand, pick, esc,
    save() { persist(this.state); this._emit(); },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    _emit() { listeners.forEach(fn => { try { fn(this.state); } catch (e) {} }); },
    toggleFirewall() { this.state.enabled = !this.state.enabled; this.save(); toast(this.state.enabled ? 'Firewall enabled' : 'Firewall disabled', this.state.enabled?'success':'error'); },
    updateSettings(patch) { Object.assign(this.state.settings, patch); this.save(); if (patch.simulationIntervalMs) startSim(); },
    resetAll() { localStorage.removeItem(STORE_KEY); this.state = loadState(); this.save(); },
    addRule(rule) { rule.id = uid(); rule.hits = 0; rule.created = now(); this.state.rules.unshift(rule); this.save(); },
    updateRule(id, patch) { const r = this.state.rules.find(x=>x.id===id); if (r) Object.assign(r, patch); this.save(); },
    deleteRule(id) { this.state.rules = this.state.rules.filter(x=>x.id!==id); this.save(); },
    clearLogs() { this.state.logs = []; this.save(); },
  };
  window.Cybira = Cybira;

  // ------------ Layout render ------------
  function icon(k, cls='') { return `<span class="ic ${cls}">${ICONS[k] || ''}</span>`; }

  function renderLayout(pageKey, title) {
    document.body.innerHTML = `
      <div class="app">
        <aside class="sidebar">
          <div class="brand">
            <div class="brand-mark">${ICONS.shield}</div>
            <div>
              <div class="brand-title">Cybira</div>
              <div class="brand-sub">Firewall Console</div>
            </div>
          </div>
          <nav class="nav" id="nav-desktop"></nav>
          <div class="sidebar-foot">
            <div class="status-mini">
              <div class="lbl">${ICONS.activity} System status</div>
              <div class="row">
                <span id="sys-state">${Cybira.state.enabled ? 'Protected' : 'Disabled'}</span>
                <span id="sys-dot" class="dot ${Cybira.state.enabled?'on':'off'}"></span>
              </div>
            </div>
          </div>
        </aside>
        <div class="main">
          <header class="topbar">
            <h1>${esc(title)}</h1>
            <div class="spacer"></div>
            <div class="search">${ICONS.search}<input id="global-search" placeholder="Search…" /></div>
            <div class="fw-toggle">
              <span class="lbl">Firewall</span>
              <label class="switch"><input id="fw-switch" type="checkbox" ${Cybira.state.enabled?'checked':''}/><span class="slider"></span></label>
            </div>
          </header>
          <nav class="mobile-nav" id="nav-mobile"></nav>
          <main class="content" id="content"></main>
        </div>
      </div>
      <div class="toasts" id="toasts"></div>
      <div class="modal-back" id="modal-back"><div class="modal" id="modal"></div></div>
    `;
    const navHtml = NAV.map(n => `<a href="${n.href}" class="${n.key===pageKey?'active':''}">${ICONS[n.icon]}<span>${n.label}</span></a>`).join('');
    document.getElementById('nav-desktop').innerHTML = navHtml;
    document.getElementById('nav-mobile').innerHTML = navHtml;
    document.getElementById('fw-switch').addEventListener('change', () => Cybira.toggleFirewall());
    Cybira.subscribe(() => {
      const sw = document.getElementById('fw-switch'); if (sw) sw.checked = Cybira.state.enabled;
      const dot = document.getElementById('sys-dot'); if (dot) dot.className = 'dot ' + (Cybira.state.enabled?'on':'off');
      const st = document.getElementById('sys-state'); if (st) st.textContent = Cybira.state.enabled?'Protected':'Disabled';
    });
  }

  // ------------ Toast + Modal ------------
  function toast(msg, kind='') {
    const c = document.getElementById('toasts'); if (!c) return;
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => { el.style.opacity='0'; setTimeout(()=>el.remove(), 200); }, 2400);
  }
  function openModal(html) {
    const back = document.getElementById('modal-back');
    document.getElementById('modal').innerHTML = html;
    back.classList.add('open');
    back.onclick = (e) => { if (e.target === back) closeModal(); };
  }
  function closeModal() { document.getElementById('modal-back').classList.remove('open'); }
  window.toast = toast;
  window.openModal = openModal;
  window.closeModal = closeModal;
  window.renderLayout = renderLayout;

  // start simulation
  startSim();
})();
