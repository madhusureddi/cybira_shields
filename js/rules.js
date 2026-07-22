(function () {
  renderLayout('rules', 'Firewall Rules');
  const el = document.getElementById('content');
  let filter = { q: '', type: 'ALL', action: 'ALL' };

  function render() {
    const s = Cybira.state;
    let list = s.rules.slice();
    if (filter.type !== 'ALL') list = list.filter(r => r.type === filter.type);
    if (filter.action !== 'ALL') list = list.filter(r => r.action === filter.action);
    if (filter.q) {
      const q = filter.q.toLowerCase();
      list = list.filter(r => r.name.toLowerCase().includes(q) || String(r.value).toLowerCase().includes(q));
    }
    list.sort((a,b)=>a.priority - b.priority);

    el.innerHTML = `
      <div class="grid g-4 mb-4">
        ${['IP','DOMAIN','PORT','APP'].map(t => {
          const c = s.rules.filter(r=>r.type===t).length;
          const en = s.rules.filter(r=>r.type===t && r.enabled).length;
          const label = {IP:'IP Rules',DOMAIN:'Domain Rules',PORT:'Port Rules',APP:'Application Rules'}[t];
          return `<div class="card"><div class="stat">
            <div><div class="lbl">${label}</div><div class="val">${c}</div><div class="hint">${en} enabled</div></div>
            <div class="ic tone-primary">${Cybira.ICONS.filter}</div>
          </div></div>`;
        }).join('')}
      </div>

      <div class="card">
        <div class="card-h"><div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div class="card-t">${Cybira.ICONS.filter} Rules (${list.length})</div>
          <button class="btn" id="add-rule">${Cybira.ICONS.plus} New Rule</button>
        </div></div>
        <div class="card-b">
          <div class="toolbar">
            <label class="field grow"><span>Search</span>
              <input class="input" id="q" value="${Cybira.esc(filter.q)}" placeholder="Name or value…"/>
            </label>
            <label class="field"><span>Type</span>
              <select class="select" id="ft">${['ALL','IP','DOMAIN','PORT','APP'].map(t=>`<option ${filter.type===t?'selected':''}>${t}</option>`).join('')}</select>
            </label>
            <label class="field"><span>Action</span>
              <select class="select" id="fa">${['ALL','ALLOW','BLOCK'].map(a=>`<option ${filter.action===a?'selected':''}>${a}</option>`).join('')}</select>
            </label>
          </div>
          <div class="table-wrap">
            <table class="tbl"><thead><tr>
              <th>Priority</th><th>Name</th><th>Type</th><th>Value</th><th>Direction</th><th>Action</th><th>Hits</th><th>Enabled</th><th></th>
            </tr></thead><tbody>
              ${list.length === 0 ? `<tr><td colspan="9" style="text-align:center;padding:36px;color:var(--muted)">No rules match your filters.</td></tr>` : list.map(r => `<tr>
                <td class="mono">${r.priority}</td>
                <td>${Cybira.esc(r.name)}</td>
                <td><span class="badge b-outline">${r.type}</span></td>
                <td class="mono">${Cybira.esc(r.value)}</td>
                <td><span class="badge b-muted">${r.direction}</span></td>
                <td><span class="badge ${r.action==='ALLOW'?'b-success':'b-danger'}">${r.action}</span></td>
                <td class="mono">${r.hits||0}</td>
                <td><label class="switch"><input type="checkbox" data-toggle="${r.id}" ${r.enabled?'checked':''}/><span class="slider"></span></label></td>
                <td style="text-align:right;white-space:nowrap">
                  <button class="btn ghost small" data-edit="${r.id}">${Cybira.ICONS.pencil}</button>
                  <button class="btn ghost small" data-del="${r.id}">${Cybira.ICONS.trash}</button>
                </td>
              </tr>`).join('')}
            </tbody></table>
          </div>
        </div>
      </div>
    `;
    document.getElementById('q').addEventListener('input', e => { filter.q = e.target.value; render(); });
    document.getElementById('ft').addEventListener('change', e => { filter.type = e.target.value; render(); });
    document.getElementById('fa').addEventListener('change', e => { filter.action = e.target.value; render(); });
    document.getElementById('add-rule').addEventListener('click', () => openEditor(null));
    el.querySelectorAll('[data-toggle]').forEach(x => x.addEventListener('change', e => {
      Cybira.updateRule(x.dataset.toggle, { enabled: e.target.checked });
    }));
    el.querySelectorAll('[data-edit]').forEach(x => x.addEventListener('click', () => openEditor(x.dataset.edit)));
    el.querySelectorAll('[data-del]').forEach(x => x.addEventListener('click', () => {
      if (confirm('Delete this rule?')) { Cybira.deleteRule(x.dataset.del); toast('Rule deleted','success'); }
    }));
  }

  function openEditor(id) {
    const r = id ? Cybira.state.rules.find(x => x.id === id) : { name:'', type:'IP', value:'', direction:'OUT', action:'ALLOW', priority: 50, enabled:true };
    openModal(`
      <h3>${id?'Edit Rule':'New Rule'}</h3>
      <div class="grid g-2" style="gap:12px">
        <label class="field"><span>Name</span><input class="input" id="e-name" value="${Cybira.esc(r.name)}"/></label>
        <label class="field"><span>Priority</span><input class="input" id="e-prio" type="number" value="${r.priority}"/></label>
        <label class="field"><span>Type</span><select class="select" id="e-type">${['IP','DOMAIN','PORT','APP'].map(t=>`<option ${r.type===t?'selected':''}>${t}</option>`).join('')}</select></label>
        <label class="field"><span>Direction</span><select class="select" id="e-dir">${['IN','OUT'].map(t=>`<option ${r.direction===t?'selected':''}>${t}</option>`).join('')}</select></label>
        <label class="field"><span>Value</span><input class="input" id="e-val" value="${Cybira.esc(r.value)}"/></label>
        <label class="field"><span>Action</span><select class="select" id="e-act">${['ALLOW','BLOCK'].map(t=>`<option ${r.action===t?'selected':''}>${t}</option>`).join('')}</select></label>
      </div>
      <div class="actions">
        <button class="btn ghost" id="e-cancel">Cancel</button>
        <button class="btn" id="e-save">Save</button>
      </div>
    `);
    document.getElementById('e-cancel').onclick = closeModal;
    document.getElementById('e-save').onclick = () => {
      const patch = {
        name: document.getElementById('e-name').value.trim() || 'Untitled rule',
        priority: Number(document.getElementById('e-prio').value) || 50,
        type: document.getElementById('e-type').value,
        direction: document.getElementById('e-dir').value,
        value: document.getElementById('e-val').value.trim(),
        action: document.getElementById('e-act').value,
        enabled: true,
      };
      if (id) Cybira.updateRule(id, patch); else Cybira.addRule(patch);
      closeModal(); toast('Rule saved','success');
    };
  }

  render();
  Cybira.subscribe(() => render());
})();
