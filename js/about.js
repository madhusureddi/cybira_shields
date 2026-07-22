(function () {
  renderLayout('about', 'About');
  const el = document.getElementById('content');
  el.innerHTML = `
    <div style="max-width:820px;display:grid;gap:16px">
      <div class="card hero">
        <div class="icn" style="background:rgba(59,130,246,0.15);color:var(--primary)">${Cybira.ICONS.shield}</div>
        <div class="info">
          <div class="sub">Product</div>
          <div class="ttl">Cybira Firewall Console</div>
          <div class="sub">A professional cybersecurity dashboard for monitoring and managing simulated network traffic in the browser.</div>
        </div>
        <span class="badge b-primary">v1.0.0</span>
      </div>

      <div class="card">
        <div class="card-h"><div class="card-t">Features</div></div>
        <div class="card-b">
          <ul style="margin:0;padding-left:20px;line-height:1.9;color:var(--muted-2)">
            <li>Dark, enterprise cybersecurity UI</li>
            <li>Real-time traffic simulation engine (runs every 2s)</li>
            <li>Full firewall rules CRUD (IP, Domain, Port, Application)</li>
            <li>Live traffic monitor with bandwidth and connection analytics</li>
            <li>Detailed traffic logs with search, sorting, filtering, pagination, and CSV export</li>
            <li>Analytics dashboard with Today / Weekly / Monthly reports</li>
            <li>Configurable mode (Strict / Standard / Custom) and preferences</li>
            <li>Rules JSON import / export and full data reset</li>
          </ul>
        </div>
      </div>

      <div class="card">
        <div class="card-h"><div class="card-t">Technology Stack</div></div>
        <div class="card-b">
          <div class="grid g-3">
            <Info label="Frontend" value="HTML5, CSS3, Vanilla JavaScript"></Info>
            <Info label="Charts" value="Native HTML5 Canvas (custom lib)"></Info>
            <Info label="Storage" value="Browser localStorage (no backend)"></Info>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-h"><div class="card-t">Disclaimer</div></div>
        <div class="card-b" style="color:var(--muted-2);font-size:13px;line-height:1.6">
          All traffic, threats, IPs, hostnames, applications, and rules shown in this console are entirely simulated with virtual data.
          Cybira does not inspect real network traffic or modify any firewall on your system.
        </div>
      </div>
    </div>
  `;
  // simple "Info" component substitution
  el.querySelectorAll('Info').forEach(n => {
    const wrap = document.createElement('div');
    wrap.innerHTML = `<div style="padding:12px;border:1px solid var(--border);border-radius:10px;background:rgba(15,23,42,0.4)"><div style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em">${n.getAttribute('label')}</div><div style="margin-top:4px;font-size:13px">${n.getAttribute('value')}</div></div>`;
    n.replaceWith(wrap.firstChild);
  });
})();
