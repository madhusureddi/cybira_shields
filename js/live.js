(function () {
  renderLayout('live', 'Live Traffic');
  const el = document.getElementById('content');
  const bandwidth = []; // {t, in, out}

  function render() {
    const s = Cybira.state;
    const recent = s.logs.slice(0, 200);
    const active = 40 + Cybira.rand(-8, 12);
    const inBps = 400 + Cybira.rand(0, 900), outBps = 200 + Cybira.rand(0, 500);
    bandwidth.push({ label: new Date().toLocaleTimeString([], {hour12:false}).slice(3), in: inBps, out: outBps });
    if (bandwidth.length > 40) bandwidth.shift();

    const protoCounts = {};
    recent.forEach(l => protoCounts[l.protocol] = (protoCounts[l.protocol]||0)+1);
    const protoData = Object.entries(protoCounts).map(([k,v])=>({label:k, value:v, color: protoColor(k)}));

    const talkers = topBy(recent, l=>l.destination_ip, 6);
    const apps = topBy(recent, l=>l.application, 6);

    el.innerHTML = `
      <div class="card hero mb-4">
        <div class="icn">${Cybira.ICONS.radio}</div>
        <div class="info">
          <div class="sub">Live Monitor</div>
          <div class="ttl">${s.enabled ? 'Streaming live traffic' : 'Firewall disabled'}</div>
          <div class="sub">Interval: ${s.settings.simulationIntervalMs}ms · ${s.logs.length} events buffered</div>
        </div>
        <span class="badge b-${s.enabled?'success':'danger'}">${s.enabled?'LIVE':'PAUSED'}</span>
      </div>

      <div class="grid g-4 mb-4">
        <div class="card"><div class="stat">
          <div><div class="lbl">Active Connections</div><div class="val mono">${active}</div></div>
          <div class="ic tone-primary">${Cybira.ICONS.radio}</div>
        </div></div>
        <div class="card"><div class="stat">
          <div><div class="lbl">Inbound</div><div class="val mono">${Cybira.fmtBytes(inBps*1024)}/s</div></div>
          <div class="ic tone-info">${Cybira.ICONS.down}</div>
        </div></div>
        <div class="card"><div class="stat">
          <div><div class="lbl">Outbound</div><div class="val mono">${Cybira.fmtBytes(outBps*1024)}/s</div></div>
          <div class="ic tone-success">${Cybira.ICONS.up}</div>
        </div></div>
        <div class="card"><div class="stat">
          <div><div class="lbl">Blocked/min</div><div class="val mono">${recent.filter(l=>l.action==='BLOCK'&&Date.now()-l.timestamp<60000).length}</div></div>
          <div class="ic tone-danger">${Cybira.ICONS.ban}</div>
        </div></div>
      </div>

      <div class="grid g-2-1 mb-4">
        <div class="card">
          <div class="card-h"><div class="card-t">${Cybira.ICONS.activity} Bandwidth Timeline</div></div>
          <div class="card-b"><canvas id="cv-bw" style="width:100%;height:260px;display:block"></canvas></div>
        </div>
        <div class="card">
          <div class="card-h"><div class="card-t">${Cybira.ICONS.chart} Protocol Distribution</div></div>
          <div class="card-b"><canvas id="cv-proto" style="width:100%;height:260px;display:block"></canvas></div>
        </div>
      </div>

      <div class="grid g-2 mb-4">
        <div class="card">
          <div class="card-h"><div class="card-t">Top Destination IPs</div></div>
          <div class="card-b"><canvas id="cv-ips" style="width:100%;height:260px;display:block"></canvas></div>
        </div>
        <div class="card">
          <div class="card-h"><div class="card-t">Top Applications</div></div>
          <div class="card-b"><canvas id="cv-apps" style="width:100%;height:260px;display:block"></canvas></div>
        </div>
      </div>

      <div class="card">
        <div class="card-h"><div class="card-t">Live Event Stream</div></div>
        <div class="card-b">
          <div class="table-wrap" style="max-height:340px">
            <table class="tbl"><thead><tr>
              <th>Time</th><th>App</th><th>Proto</th><th>Source</th><th>Destination</th><th>Action</th>
            </tr></thead><tbody>
              ${recent.slice(0, 15).map(l => `<tr>
                <td class="mono">${new Date(l.timestamp).toLocaleTimeString()}</td>
                <td class="mono">${Cybira.esc(l.application)}</td>
                <td><span class="badge ${protoBadge(l.protocol)}">${l.protocol}</span></td>
                <td class="mono">${Cybira.esc(l.source_ip)}</td>
                <td class="mono">${Cybira.esc(l.hostname||l.destination_ip)}:${l.destination_port}</td>
                <td><span class="badge ${l.action==='ALLOW'?'b-success':'b-danger'}">${l.action}</span></td>
              </tr>`).join('')}
            </tbody></table>
          </div>
        </div>
      </div>
    `;
    CybiraCharts.areaChart(document.getElementById('cv-bw'), bandwidth, [
      { key: 'in', color: '#3B82F6', label: 'Inbound KB/s' },
      { key: 'out', color: '#22C55E', label: 'Outbound KB/s' },
    ]);
    CybiraCharts.donutChart(document.getElementById('cv-proto'), protoData);
    CybiraCharts.barChart(document.getElementById('cv-ips'), talkers.map(t=>({label:t.k, value:t.v, color:'#06B6D4'})), {leftPad:140});
    CybiraCharts.barChart(document.getElementById('cv-apps'), apps.map(t=>({label:t.k, value:t.v, color:'#3B82F6'})), {leftPad:120});
  }

  function protoColor(p) {
    return {TCP:'#3B82F6', UDP:'#06B6D4', HTTPS:'#22C55E', HTTP:'#F59E0B', ICMP:'#A855F7', DNS:'#64748B'}[p] || '#64748B';
  }
  function protoBadge(p) {
    return {TCP:'b-primary', UDP:'b-info', HTTPS:'b-success', HTTP:'b-warning', ICMP:'b-purple', DNS:'b-muted'}[p] || 'b-muted';
  }
  function topBy(arr, keyFn, n) {
    const m = new Map();
    arr.forEach(x => { const k = keyFn(x); m.set(k, (m.get(k)||0)+1); });
    return Array.from(m, ([k,v])=>({k,v})).sort((a,b)=>b.v-a.v).slice(0,n);
  }

  render();
  const t = setInterval(render, 2000);
  window.addEventListener('beforeunload', () => clearInterval(t));
  window.addEventListener('resize', () => render());
})();
