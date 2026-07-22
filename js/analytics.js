(function () {
  renderLayout('analytics', 'Analytics');
  const el = document.getElementById('content');
  let tab = 'today';

  function bucketize(logs, period) {
    const now = Date.now();
    if (period === 'today') {
      const buckets = Array.from({length:24}, (_,i)=>({label: String(i).padStart(2,'0'), allowed:0, blocked:0}));
      logs.forEach(l => { const d = new Date(l.timestamp); if (now-l.timestamp < 86400000) { const h=d.getHours(); l.action==='ALLOW'?buckets[h].allowed++:buckets[h].blocked++; }});
      return buckets;
    }
    if (period === 'week') {
      const days = Array.from({length:7}, (_,i)=>{ const d = new Date(now - (6-i)*86400000); return {label: d.toLocaleDateString([],{weekday:'short'}), allowed:0, blocked:0, ts:d.setHours(0,0,0,0)}; });
      logs.forEach(l => days.forEach(b => { if (l.timestamp >= b.ts && l.timestamp < b.ts+86400000) l.action==='ALLOW'?b.allowed++:b.blocked++; }));
      return days;
    }
    const months = Array.from({length:30}, (_,i)=>{ const d = new Date(now - (29-i)*86400000); return {label: `${d.getMonth()+1}/${d.getDate()}`, allowed:0, blocked:0, ts:d.setHours(0,0,0,0)}; });
    // synthesize + real
    months.forEach(m => { m.allowed = Cybira.rand(300, 900); m.blocked = Cybira.rand(30, 220); });
    logs.forEach(l => months.forEach(b => { if (l.timestamp >= b.ts && l.timestamp < b.ts+86400000) l.action==='ALLOW'?b.allowed++:b.blocked++; }));
    return months;
  }

  function topBy(arr, keyFn, n=6) {
    const m = new Map(); arr.forEach(x => { const k = keyFn(x); m.set(k, (m.get(k)||0)+1); });
    return Array.from(m, ([k,v])=>({k,v})).sort((a,b)=>b.v-a.v).slice(0,n);
  }

  function render() {
    const s = Cybira.state;
    const logs = s.logs;
    const period = bucketize(logs, tab);
    const allowed = logs.filter(l=>l.action==='ALLOW').length;
    const blocked = logs.filter(l=>l.action==='BLOCK').length;
    const total = allowed + blocked || 1;
    const efficiency = (blocked / total * 100).toFixed(1);

    const proto = {};
    logs.forEach(l => proto[l.protocol] = (proto[l.protocol]||0)+1);
    const protoData = Object.entries(proto).map(([k,v])=>({label:k, value:v, color:protoColor(k)}));

    const topApps = topBy(logs, l=>l.application);
    const topBlockedApps = topBy(logs.filter(l=>l.action==='BLOCK'), l=>l.application);
    const topIps = topBy(logs, l=>l.destination_ip);
    const topPorts = topBy(logs, l=>l.destination_port);

    const threatTrend = Array.from({length:12}, (_,i)=>({ label: `${i*2}h`, threats: Cybira.rand(3, 40) })).reverse();

    const rules = s.rules.slice().sort((a,b)=>(b.hits||0)-(a.hits||0)).slice(0, 8);
    const maxHits = Math.max(1, ...rules.map(r=>r.hits||0));

    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;gap:12px;flex-wrap:wrap">
        <div class="tabs">
          ${['today','week','month'].map(t=>`<div class="tab ${tab===t?'active':''}" data-tab="${t}">${t[0].toUpperCase()+t.slice(1)}</div>`).join('')}
        </div>
        <div style="display:flex;gap:8px">
          <span class="badge b-success">Allowed ${Cybira.fmt(allowed)}</span>
          <span class="badge b-danger">Blocked ${Cybira.fmt(blocked)}</span>
          <span class="badge b-primary">Efficiency ${efficiency}%</span>
        </div>
      </div>

      <div class="grid g-2-1 mb-4">
        <div class="card">
          <div class="card-h"><div class="card-t">${Cybira.ICONS.chart} ${tab==='today'?'Today':tab==='week'?'Weekly':'Monthly'} Traffic Overview</div></div>
          <div class="card-b"><canvas id="cv-period" style="width:100%;height:280px;display:block"></canvas></div>
        </div>
        <div class="card">
          <div class="card-h"><div class="card-t">${Cybira.ICONS.filter} Protocol Distribution</div></div>
          <div class="card-b"><canvas id="cv-proto" style="width:100%;height:280px;display:block"></canvas></div>
        </div>
      </div>

      <div class="grid g-2 mb-4">
        <div class="card">
          <div class="card-h"><div class="card-t">Allowed vs Blocked</div></div>
          <div class="card-b"><canvas id="cv-ab" style="width:100%;height:240px;display:block"></canvas></div>
        </div>
        <div class="card">
          <div class="card-h"><div class="card-t">Threat Trend (24h)</div></div>
          <div class="card-b"><canvas id="cv-threat" style="width:100%;height:240px;display:block"></canvas></div>
        </div>
      </div>

      <div class="grid g-2 mb-4">
        <div class="card">
          <div class="card-h"><div class="card-t">Top Applications</div></div>
          <div class="card-b"><canvas id="cv-apps" style="width:100%;height:240px;display:block"></canvas></div>
        </div>
        <div class="card">
          <div class="card-h"><div class="card-t">Top Blocked Applications</div></div>
          <div class="card-b"><canvas id="cv-bapps" style="width:100%;height:240px;display:block"></canvas></div>
        </div>
      </div>

      <div class="grid g-2 mb-4">
        <div class="card">
          <div class="card-h"><div class="card-t">Top Destination IPs</div></div>
          <div class="card-b"><canvas id="cv-ips" style="width:100%;height:240px;display:block"></canvas></div>
        </div>
        <div class="card">
          <div class="card-h"><div class="card-t">Most Used Ports</div></div>
          <div class="card-b"><canvas id="cv-ports" style="width:100%;height:240px;display:block"></canvas></div>
        </div>
      </div>

      <div class="grid g-2">
        <div class="card">
          <div class="card-h"><div class="card-t">Firewall Efficiency</div></div>
          <div class="card-b">
            <div style="display:flex;align-items:baseline;gap:8px;margin-bottom:12px"><span style="font-size:34px;font-weight:600">${efficiency}%</span><span style="color:var(--muted);font-size:13px">threats blocked</span></div>
            <div class="prog"><div style="width:${efficiency}%"></div></div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:16px">
              <div><div style="font-size:11px;color:var(--muted);text-transform:uppercase">Allowed</div><div class="mono" style="font-size:18px">${Cybira.fmt(allowed)}</div></div>
              <div><div style="font-size:11px;color:var(--muted);text-transform:uppercase">Blocked</div><div class="mono" style="font-size:18px">${Cybira.fmt(blocked)}</div></div>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-h"><div class="card-t">Rule Usage Statistics</div></div>
          <div class="card-b" style="display:flex;flex-direction:column;gap:12px">
            ${rules.map(r => `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px">
                  <span>${Cybira.esc(r.name)} <span class="badge ${r.action==='ALLOW'?'b-success':'b-danger'}" style="margin-left:6px">${r.action}</span></span>
                  <span class="mono" style="color:var(--muted)">${r.hits||0}</span>
                </div>
                <div class="prog"><div style="width:${((r.hits||0)/maxHits*100).toFixed(1)}%"></div></div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => { tab = t.dataset.tab; render(); });

    CybiraCharts.areaChart(document.getElementById('cv-period'), period.map(x=>({time:x.label, allowed:x.allowed, blocked:x.blocked})), [
      { key:'allowed', color:'#22C55E', label:'Allowed' },
      { key:'blocked', color:'#EF4444', label:'Blocked' },
    ]);
    CybiraCharts.donutChart(document.getElementById('cv-proto'), protoData);
    CybiraCharts.verticalBars(document.getElementById('cv-ab'),
      period.slice(-12).map(x=>({label:x.label, allowed:x.allowed, blocked:x.blocked})),
      [{key:'allowed',color:'#22C55E',label:'Allowed'},{key:'blocked',color:'#EF4444',label:'Blocked'}]);
    CybiraCharts.lineChart(document.getElementById('cv-threat'), threatTrend, [{key:'threats',color:'#F59E0B',label:'Threats'}]);
    CybiraCharts.barChart(document.getElementById('cv-apps'), topApps.map(x=>({label:x.k,value:x.v,color:'#3B82F6'})),{leftPad:120});
    CybiraCharts.barChart(document.getElementById('cv-bapps'), topBlockedApps.map(x=>({label:x.k,value:x.v,color:'#EF4444'})),{leftPad:120});
    CybiraCharts.barChart(document.getElementById('cv-ips'), topIps.map(x=>({label:x.k,value:x.v,color:'#06B6D4'})),{leftPad:140});
    CybiraCharts.barChart(document.getElementById('cv-ports'), topPorts.map(x=>({label:String(x.k),value:x.v,color:'#A855F7'})),{leftPad:80});
  }

  function protoColor(p) { return {TCP:'#3B82F6', UDP:'#06B6D4', HTTPS:'#22C55E', HTTP:'#F59E0B', ICMP:'#A855F7', DNS:'#64748B'}[p] || '#64748B'; }

  render();
  Cybira.subscribe(() => render());
  window.addEventListener('resize', () => render());
})();
