(function () {
  renderLayout('settings', 'Settings');
  const el = document.getElementById('content');

  function render() {
    const s = Cybira.state.settings;
    el.innerHTML = `
      <div style="max-width:820px;display:grid;gap:16px">
        <div class="card">
          <div class="card-h"><div class="card-t">Firewall Mode</div><div class="card-d">Choose how strictly Cybira handles unknown traffic.</div></div>
          <div class="card-b">
            <div class="grid g-3">
              ${[
                {id:'STRICT', t:'Strict', d:'Block by default. Only explicit allow rules pass.'},
                {id:'STANDARD', t:'Standard', d:'Balanced protection for everyday use.'},
                {id:'CUSTOM', t:'Custom', d:'User-defined behaviour based on your rules.'},
              ].map(m => `<label style="cursor:pointer;border-radius:10px;border:1px solid ${s.mode===m.id?'var(--primary)':'var(--border)'};padding:14px;display:block;background:${s.mode===m.id?'rgba(59,130,246,0.05)':'transparent'}">
                <input type="radio" name="mode" value="${m.id}" ${s.mode===m.id?'checked':''} style="display:none"/>
                <div style="color:var(--primary);margin-bottom:6px">${Cybira.ICONS.shield}</div>
                <div style="font-weight:500">${m.t}</div>
                <div style="font-size:12px;color:var(--muted);margin-top:4px">${m.d}</div>
              </label>`).join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-h"><div class="card-t">Preferences</div><div class="card-d">Control notifications and logging behaviour.</div></div>
          <div class="card-b" style="display:flex;flex-direction:column;gap:14px">
            ${row('notifications','Desktop notifications','Alert me when a threat is blocked.', s.notifications)}
            ${row('logging','Activity logging','Keep a log of allowed and blocked events.', s.logging)}
            ${row('autoRefresh','Auto-refresh dashboard','Update live metrics automatically.', s.autoRefresh)}
            <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;padding-top:6px">
              <div>
                <div style="font-size:13px">Simulation interval</div>
                <div style="font-size:12px;color:var(--muted)">How often simulated traffic is generated (ms).</div>
              </div>
              <input class="input" style="width:140px" type="number" min="500" step="500" id="sim" value="${s.simulationIntervalMs}"/>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-h"><div class="card-t">Backup & Restore</div><div class="card-d">Export or import your firewall rules as JSON.</div></div>
          <div class="card-b" style="display:flex;gap:10px;flex-wrap:wrap">
            <button class="btn ghost" id="exp">${Cybira.ICONS.download} Export rules</button>
            <button class="btn ghost" id="imp">${Cybira.ICONS.up} Import rules</button>
            <input type="file" id="impFile" accept="application/json" style="display:none"/>
          </div>
        </div>

        <div class="card" style="border-color:rgba(239,68,68,0.4)">
          <div class="card-h"><div class="card-t" style="color:var(--danger)">Danger zone</div><div class="card-d">Reset all rules, settings and simulated traffic.</div></div>
          <div class="card-b"><button class="btn danger" id="reset">${Cybira.ICONS.trash} Reset to defaults</button></div>
        </div>
      </div>
    `;
    el.querySelectorAll('input[name=mode]').forEach(r => r.addEventListener('change', () => {
      Cybira.updateSettings({ mode: r.value }); toast('Mode set to ' + r.value,'success'); render();
    }));
    ['notifications','logging','autoRefresh'].forEach(k => {
      const cb = document.getElementById(k);
      if (cb) cb.addEventListener('change', () => Cybira.updateSettings({ [k]: cb.checked }));
    });
    document.getElementById('sim').addEventListener('change', e => {
      Cybira.updateSettings({ simulationIntervalMs: Math.max(500, Number(e.target.value)||2000) });
      toast('Simulation interval updated','success');
    });
    document.getElementById('exp').onclick = () => {
      const blob = new Blob([JSON.stringify(Cybira.state.rules, null, 2)], { type:'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = `cybira-rules-${new Date().toISOString().slice(0,10)}.json`; a.click();
      URL.revokeObjectURL(a.href); toast('Rules exported','success');
    };
    document.getElementById('imp').onclick = () => document.getElementById('impFile').click();
    document.getElementById('impFile').onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (!Array.isArray(parsed)) throw new Error('bad');
          Cybira.state.rules = parsed.map(r => ({ hits:0, enabled:true, created:Date.now(), ...r, id: r.id || Math.random().toString(36).slice(2,10) }));
          Cybira.save();
          toast(`Imported ${parsed.length} rules`,'success');
        } catch { toast('Invalid rules JSON','error'); }
      };
      reader.readAsText(f); e.target.value = '';
    };
    document.getElementById('reset').onclick = () => {
      if (confirm('Reset all data?')) { Cybira.resetAll(); toast('Firewall data reset','success'); render(); }
    };
  }
  function row(id, label, hint, val) {
    return `<div style="display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:1px solid var(--border);padding-bottom:12px">
      <div><div style="font-size:13px">${label}</div><div style="font-size:12px;color:var(--muted);margin-top:2px">${hint}</div></div>
      <label class="switch"><input type="checkbox" id="${id}" ${val?'checked':''}/><span class="slider"></span></label>
    </div>`;
  }
  render();
})();
