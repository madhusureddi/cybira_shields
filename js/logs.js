(function () {
  renderLayout('logs', 'Traffic Logs');
  const el = document.getElementById('content');
  let state = { q:'', action:'ALL', app:'ALL', proto:'ALL', from:'', to:'', page:1, size:20, sort:'timestamp', dir:-1 };

  function filtered() {
    const s = Cybira.state;
    let list = s.logs.slice();
    if (state.action !== 'ALL') list = list.filter(l => l.action === state.action);
    if (state.app !== 'ALL') list = list.filter(l => l.application === state.app);
    if (state.proto !== 'ALL') list = list.filter(l => l.protocol === state.proto);
    if (state.from) { const t = new Date(state.from).getTime(); list = list.filter(l => l.timestamp >= t); }
    if (state.to)   { const t = new Date(state.to).getTime() + 86399999; list = list.filter(l => l.timestamp <= t); }
    if (state.q) {
      const q = state.q.toLowerCase();
      list = list.filter(l => (l.application+l.source_ip+l.destination_ip+l.hostname+l.matched_rule).toLowerCase().includes(q));
    }
    list.sort((a,b)=>{ const A=a[state.sort], B=b[state.sort]; return (A<B?-1:A>B?1:0) * state.dir; });
    return list;
  }

  function render() {
    const s = Cybira.state;
    const apps = Array.from(new Set(s.logs.map(l=>l.application))).sort();
    const list = filtered();
    const total = list.length;
    const pages = Math.max(1, Math.ceil(total / state.size));
    if (state.page > pages) state.page = pages;
    const start = (state.page - 1) * state.size;
    const view = list.slice(start, start + state.size);

    el.innerHTML = `
      <div class="grid g-4 mb-4">
        <div class="card"><div class="stat"><div><div class="lbl">Total Logs</div><div class="val">${Cybira.fmt(s.logs.length)}</div></div><div class="ic tone-primary">${Cybira.ICONS.scroll}</div></div></div>
        <div class="card"><div class="stat"><div><div class="lbl">Allowed</div><div class="val">${Cybira.fmt(s.logs.filter(l=>l.action==='ALLOW').length)}</div></div><div class="ic tone-success">${Cybira.ICONS.check}</div></div></div>
        <div class="card"><div class="stat"><div><div class="lbl">Blocked</div><div class="val">${Cybira.fmt(s.logs.filter(l=>l.action==='BLOCK').length)}</div></div><div class="ic tone-danger">${Cybira.ICONS.ban}</div></div></div>
        <div class="card"><div class="stat"><div><div class="lbl">Critical</div><div class="val">${Cybira.fmt(s.logs.filter(l=>l.severity==='CRITICAL').length)}</div></div><div class="ic tone-warning">${Cybira.ICONS.warn}</div></div></div>
      </div>

      <div class="card">
        <div class="card-h"><div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
          <div class="card-t">${Cybira.ICONS.scroll} Traffic Logs (${Cybira.fmt(total)})</div>
          <div style="display:flex;gap:8px">
            <button class="btn ghost" id="export-csv">${Cybira.ICONS.download} Export CSV</button>
            <button class="btn danger" id="clear-logs">${Cybira.ICONS.trash} Clear</button>
          </div>
        </div></div>
        <div class="card-b">
          <div class="toolbar">
            <label class="field grow"><span>Search</span><input class="input" id="q" value="${Cybira.esc(state.q)}" placeholder="App, IP, host, rule…"/></label>
            <label class="field"><span>Action</span><select class="select" id="fa">${['ALL','ALLOW','BLOCK'].map(a=>`<option ${state.action===a?'selected':''}>${a}</option>`).join('')}</select></label>
            <label class="field"><span>Protocol</span><select class="select" id="fp">${['ALL','TCP','UDP','HTTPS','HTTP','ICMP','DNS'].map(a=>`<option ${state.proto===a?'selected':''}>${a}</option>`).join('')}</select></label>
            <label class="field"><span>Application</span><select class="select" id="fap"><option>ALL</option>${apps.map(a=>`<option ${state.app===a?'selected':''}>${Cybira.esc(a)}</option>`).join('')}</select></label>
            <label class="field"><span>From</span><input class="input" type="date" id="ff" value="${state.from}"/></label>
            <label class="field"><span>To</span><input class="input" type="date" id="ft" value="${state.to}"/></label>
          </div>

          ${total === 0 ? `<div style="text-align:center;padding:60px 20px;color:var(--muted)">
            <div style="opacity:.6;margin-bottom:12px">${Cybira.ICONS.shield}</div>
            <div style="font-size:16px;color:var(--fg);margin-bottom:4px">No logs found</div>
            <div style="font-size:13px">Adjust filters or wait for new traffic to arrive.</div>
          </div>` : `
          <div class="table-wrap" style="max-height:60vh">
            <table class="tbl"><thead><tr>
              ${[['timestamp','Time'],['application','Application'],['protocol','Proto'],['source_ip','Source'],['destination_ip','Destination'],['destination_port','Port'],['bytes_transferred','Bytes'],['action','Action'],['severity','Severity'],['matched_rule','Rule']].map(([k,l])=>`<th data-sort="${k}" style="cursor:pointer">${l}${state.sort===k?(state.dir===-1?' ↓':' ↑'):''}</th>`).join('')}
            </tr></thead><tbody>
              ${view.map(l => `<tr>
                <td class="mono">${Cybira.fmtTime(l.timestamp)}</td>
                <td class="mono">${Cybira.esc(l.application)}</td>
                <td><span class="badge ${protoBadge(l.protocol)}">${l.protocol}</span></td>
                <td class="mono">${Cybira.esc(l.source_ip)}</td>
                <td class="mono">${Cybira.esc(l.hostname||l.destination_ip)}</td>
                <td class="mono">${l.destination_port}</td>
                <td class="mono">${Cybira.fmtBytes(l.bytes_transferred)}</td>
                <td><span class="badge ${l.action==='ALLOW'?'b-success':'b-danger'}">${l.action}</span></td>
                <td><span class="badge ${sevBadge(l.severity)}">${l.severity}</span></td>
                <td>${Cybira.esc(l.matched_rule)}</td>
              </tr>`).join('')}
            </tbody></table>
          </div>
          <div class="pagination">
            <div>Showing ${start+1}-${Math.min(start+state.size,total)} of ${Cybira.fmt(total)}</div>
            <div class="pages">
              <button class="btn ghost small" id="pg-prev" ${state.page<=1?'disabled':''}>Prev</button>
              <span style="align-self:center">Page ${state.page} / ${pages}</span>
              <button class="btn ghost small" id="pg-next" ${state.page>=pages?'disabled':''}>Next</button>
            </div>
          </div>`}
        </div>
      </div>
    `;

    document.getElementById('q').addEventListener('input', e => { state.q = e.target.value; state.page=1; render(); });
    document.getElementById('fa').addEventListener('change', e => { state.action = e.target.value; state.page=1; render(); });
    document.getElementById('fp').addEventListener('change', e => { state.proto = e.target.value; state.page=1; render(); });
    document.getElementById('fap').addEventListener('change', e => { state.app = e.target.value; state.page=1; render(); });
    document.getElementById('ff').addEventListener('change', e => { state.from = e.target.value; state.page=1; render(); });
    document.getElementById('ft').addEventListener('change', e => { state.to = e.target.value; state.page=1; render(); });
    document.getElementById('export-csv').addEventListener('click', () => exportCsv(list));
    document.getElementById('clear-logs').addEventListener('click', () => {
      if (confirm('Clear all logs? This cannot be undone.')) { Cybira.clearLogs(); toast('Logs cleared','success'); }
    });
    const prev = document.getElementById('pg-prev'); if (prev) prev.onclick = () => { state.page--; render(); };
    const next = document.getElementById('pg-next'); if (next) next.onclick = () => { state.page++; render(); };
    el.querySelectorAll('[data-sort]').forEach(th => th.onclick = () => {
      const k = th.dataset.sort;
      if (state.sort === k) state.dir = -state.dir; else { state.sort = k; state.dir = -1; }
      render();
    });
  }

  function protoBadge(p) { return {TCP:'b-primary', UDP:'b-info', HTTPS:'b-success', HTTP:'b-warning', ICMP:'b-purple', DNS:'b-muted'}[p] || 'b-muted'; }
  function sevBadge(s) { return {LOW:'b-muted', MEDIUM:'b-info', HIGH:'b-warning', CRITICAL:'b-danger'}[s] || 'b-muted'; }

  function exportCsv(list) {
    const cols = ['timestamp','application','source_ip','destination_ip','destination_port','protocol','hostname','bytes_transferred','action','severity','matched_rule'];
    const rows = [cols.join(',')].concat(list.map(l => cols.map(c => {
      const v = c==='timestamp' ? new Date(l[c]).toISOString() : l[c];
      return `"${String(v ?? '').replace(/"/g,'""')}"`;
    }).join(',')));
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `cybira-logs-${new Date().toISOString().slice(0,10)}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
    toast('CSV exported','success');
  }

  render();
  Cybira.subscribe(() => render());
})();
