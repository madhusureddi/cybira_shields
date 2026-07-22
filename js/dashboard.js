// Dashboard page logic
(function () {
  renderLayout('dashboard', 'Dashboard');
  const el = document.getElementById('content');

  function render() {
    const s = Cybira.state;
    const rules = s.rules; const logs = s.logs; const traffic = s.traffic;
    const enabledRules = rules.filter(r => r.enabled).length;
    const allowed = logs.filter(l => l.action === 'ALLOW').length;
    const blocked = logs.filter(l => l.action === 'BLOCK').length;
    const today = logs.length;
    const threat = s.threatLevel;
    const threatTone = threat === 'HIGH' ? 'danger' : threat === 'MEDIUM' ? 'warning' : 'success';
    const heroOff = s.enabled ? '' : 'off';
    const shieldIc = s.enabled ? Cybira.ICONS.check : Cybira.ICONS.ban;

    el.innerHTML = `
      <div class="grid g-2-1 mb-4">
        <div class="card hero ${heroOff}">
          <div class="icn">${shieldIc}</div>
          <div class="info">
            <div class="sub">Firewall Status</div>
            <div class="ttl">${s.enabled ? 'Your device is protected' : 'Firewall is disabled'}</div>
            <div class="sub">Mode: <span style="color:var(--fg);font-weight:500">${s.settings.mode}</span> · Threat level:
              <span class="badge b-${threatTone==='danger'?'danger':threatTone==='warning'?'warning':'success'}">${threat}</span>
            </div>
          </div>
          <button class="btn ${s.enabled?'danger':''}" id="hero-toggle">${s.enabled?'Disable':'Enable'}</button>
        </div>
        <div class="card"><div class="stat">
          <div><div class="lbl">Today's Connections</div><div class="val">${Cybira.fmt(today)}</div><div class="hint">Rolling 24h window</div></div>
          <div class="ic tone-info">${Cybira.ICONS.radio}</div>
        </div></div>
      </div>

      <div class="grid g-4 mb-4">
        <div class="card"><div class="stat">
          <div><div class="lbl">Allowed</div><div class="val">${Cybira.fmt(allowed)}</div></div>
          <div class="ic tone-success">${Cybira.ICONS.check}</div>
        </div></div>
        <div class="card"><div class="stat">
          <div><div class="lbl">Blocked</div><div class="val">${Cybira.fmt(blocked)}</div></div>
          <div class="ic tone-danger">${Cybira.ICONS.ban}</div>
        </div></div>
        <div class="card"><div class="stat">
          <div><div class="lbl">Threat Level</div><div class="val">${threat}</div></div>
          <div class="ic tone-${threatTone}">${Cybira.ICONS.warn}</div>
        </div></div>
        <div class="card"><div class="stat">
          <div><div class="lbl">Active Rules</div><div class="val">${enabledRules} / ${rules.length}</div></div>
          <div class="ic tone-primary">${Cybira.ICONS.filter}</div>
        </div></div>
      </div>

      <div class="grid g-2-1">
        <div class="card">
          <div class="card-h"><div class="card-t">${Cybira.ICONS.activity} Traffic Statistics</div></div>
          <div class="card-b"><canvas id="chart-traffic" style="width:100%;height:280px;display:block"></canvas></div>
        </div>
        <div class="card">
          <div class="card-h"><div class="card-t">${Cybira.ICONS.shield} Recent Activity</div></div>
          <div class="card-b"><div class="act-list" id="act-list"></div></div>
        </div>
      </div>
    `;
    document.getElementById('hero-toggle').addEventListener('click', () => Cybira.toggleFirewall());
    // activity
    const list = document.getElementById('act-list');
    list.innerHTML = logs.slice(0, 12).map(e => {
      const allow = e.action === 'ALLOW';
      return `<div class="act">
        <div class="ic tone-${allow?'success':'danger'}">${allow?Cybira.ICONS.down:Cybira.ICONS.up}</div>
        <div class="m">
          <div class="n">${Cybira.esc(e.matched_rule)} <span class="badge b-outline">${e.protocol}</span></div>
          <div class="sub mono">${Cybira.esc(e.source_ip)} → ${Cybira.esc(e.hostname||e.destination_ip)}:${e.destination_port}</div>
        </div>
        <div class="t">${Cybira.timeAgo(e.timestamp)}</div>
      </div>`;
    }).join('');
    // chart
    CybiraCharts.areaChart(document.getElementById('chart-traffic'), traffic, [
      { key: 'allowed', color: '#22C55E', label: 'Allowed' },
      { key: 'blocked', color: '#EF4444', label: 'Blocked' },
    ]);
  }
  render();
  Cybira.subscribe(() => render());
  window.addEventListener('resize', () => render());
})();
