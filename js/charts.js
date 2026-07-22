// Minimal Canvas chart library (line, area, bar, donut). Retina-aware.
(function () {
  function setup(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: rect.width, h: rect.height };
  }
  const AXIS = '#CBD5E1', TICK='#E2E8F0', GRID='rgba(255,255,255,0.08)', TITLE='#F8FAFC';

  function axes(ctx, w, h, pad, maxY, xLabels, yTicks=4) {
    ctx.strokeStyle = GRID; ctx.lineWidth = 1; ctx.font = '11px ui-sans-serif, system-ui';
    ctx.fillStyle = TICK; ctx.textBaseline='middle';
    const plotW = w - pad.l - pad.r, plotH = h - pad.t - pad.b;
    for (let i = 0; i <= yTicks; i++) {
      const y = pad.t + (plotH * i / yTicks);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      const val = Math.round(maxY - (maxY * i / yTicks));
      ctx.textAlign='right'; ctx.fillText(val, pad.l - 6, y);
    }
    ctx.textAlign='center'; ctx.textBaseline='top';
    const step = xLabels.length > 12 ? Math.ceil(xLabels.length/12) : 1;
    xLabels.forEach((lbl, i) => {
      if (i % step !== 0) return;
      const x = pad.l + (plotW * i / Math.max(1, xLabels.length - 1));
      ctx.fillText(lbl, x, h - pad.b + 6);
    });
    return { plotW, plotH };
  }

  function areaChart(canvas, data, series) {
    const { ctx, w, h } = setup(canvas);
    ctx.clearRect(0,0,w,h);
    const pad = { l: 40, r: 12, t: 10, b: 26 };
    const maxY = Math.max(1, ...data.flatMap(d => series.map(s => d[s.key] || 0))) * 1.15;
    const { plotW, plotH } = axes(ctx, w, h, pad, maxY, data.map(d => d.time || d.label || ''));
    series.forEach(s => {
      const points = data.map((d, i) => {
        const x = pad.l + (plotW * i / Math.max(1, data.length - 1));
        const y = pad.t + plotH - (plotH * (d[s.key] || 0) / maxY);
        return [x, y];
      });
      // fill
      const grad = ctx.createLinearGradient(0, pad.t, 0, pad.t + plotH);
      grad.addColorStop(0, s.color + '80'); grad.addColorStop(1, s.color + '00');
      ctx.beginPath();
      ctx.moveTo(points[0][0], pad.t + plotH);
      points.forEach(p => ctx.lineTo(p[0], p[1]));
      ctx.lineTo(points[points.length-1][0], pad.t + plotH);
      ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
      // stroke
      ctx.beginPath(); ctx.strokeStyle = s.color; ctx.lineWidth = 2; ctx.lineJoin='round';
      points.forEach((p, i) => i === 0 ? ctx.moveTo(p[0],p[1]) : ctx.lineTo(p[0],p[1]));
      ctx.stroke();
    });
    // legend
    ctx.font = '12px ui-sans-serif, system-ui'; ctx.textBaseline='middle'; ctx.textAlign='left';
    let lx = pad.l;
    series.forEach(s => {
      ctx.fillStyle = s.color; ctx.fillRect(lx, pad.t - 2, 10, 10);
      ctx.fillStyle = TICK; ctx.fillText(s.label, lx + 14, pad.t + 3);
      lx += 14 + ctx.measureText(s.label).width + 18;
    });
  }

  function barChart(canvas, items, opts={}) {
    // items: [{label, value, color?}]
    const { ctx, w, h } = setup(canvas);
    ctx.clearRect(0,0,w,h);
    const pad = { l: opts.leftPad || 100, r: 20, t: 8, b: 8 };
    const plotW = w - pad.l - pad.r;
    const rowH = (h - pad.t - pad.b) / Math.max(1, items.length);
    const maxV = Math.max(1, ...items.map(i => i.value));
    ctx.font = '12px ui-sans-serif, system-ui';
    items.forEach((it, i) => {
      const y = pad.t + i * rowH + 4;
      ctx.fillStyle = TICK; ctx.textBaseline='middle'; ctx.textAlign='right';
      ctx.fillText(String(it.label).slice(0, 18), pad.l - 8, y + (rowH-8)/2);
      const bw = (plotW - 60) * (it.value / maxV);
      const bh = Math.min(18, rowH - 10);
      const bx = pad.l, by = y + (rowH-8)/2 - bh/2;
      ctx.fillStyle = it.color || '#3B82F6';
      roundRect(ctx, bx, by, bw, bh, 4); ctx.fill();
      ctx.fillStyle = TITLE; ctx.textAlign='left';
      ctx.fillText(it.value.toLocaleString(), bx + bw + 6, y + (rowH-8)/2);
    });
  }

  function donutChart(canvas, items) {
    const { ctx, w, h } = setup(canvas);
    ctx.clearRect(0,0,w,h);
    const cx = w * 0.35, cy = h/2, r = Math.min(cx, cy) - 10, ir = r * 0.6;
    const total = items.reduce((a,b)=>a+b.value, 0) || 1;
    let a0 = -Math.PI/2;
    items.forEach(it => {
      const a1 = a0 + (it.value/total) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a0)*ir, cy + Math.sin(a0)*ir);
      ctx.arc(cx, cy, r, a0, a1); ctx.arc(cx, cy, ir, a1, a0, true);
      ctx.closePath(); ctx.fillStyle = it.color; ctx.fill();
      a0 = a1;
    });
    // center text
    ctx.fillStyle = TITLE; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.font = '600 18px ui-sans-serif, system-ui';
    ctx.fillText(total.toLocaleString(), cx, cy - 6);
    ctx.font = '11px ui-sans-serif, system-ui'; ctx.fillStyle = AXIS;
    ctx.fillText('Total', cx, cy + 12);
    // legend
    ctx.textAlign='left'; ctx.textBaseline='middle';
    const lx = w * 0.6; let ly = 20;
    items.forEach(it => {
      ctx.fillStyle = it.color; roundRect(ctx, lx, ly - 6, 12, 12, 3); ctx.fill();
      ctx.fillStyle = TICK; ctx.font = '12px ui-sans-serif, system-ui';
      ctx.fillText(`${it.label}`, lx + 18, ly);
      ctx.fillStyle = AXIS;
      const pct = ((it.value/total)*100).toFixed(1) + '%';
      ctx.fillText(`${it.value.toLocaleString()} · ${pct}`, lx + 18, ly + 14);
      ly += 34;
    });
  }

  function lineChart(canvas, data, series) {
    // same as area but no fill
    const { ctx, w, h } = setup(canvas);
    ctx.clearRect(0,0,w,h);
    const pad = { l: 40, r: 12, t: 10, b: 26 };
    const maxY = Math.max(1, ...data.flatMap(d => series.map(s => d[s.key] || 0))) * 1.15;
    const { plotW, plotH } = axes(ctx, w, h, pad, maxY, data.map(d => d.time || d.label || ''));
    series.forEach(s => {
      ctx.beginPath(); ctx.strokeStyle = s.color; ctx.lineWidth = 2; ctx.lineJoin='round';
      data.forEach((d, i) => {
        const x = pad.l + (plotW * i / Math.max(1, data.length - 1));
        const y = pad.t + plotH - (plotH * (d[s.key] || 0) / maxY);
        i === 0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
      });
      ctx.stroke();
    });
    ctx.font = '12px ui-sans-serif, system-ui'; ctx.textBaseline='middle'; ctx.textAlign='left';
    let lx = pad.l;
    series.forEach(s => {
      ctx.fillStyle = s.color; ctx.fillRect(lx, pad.t - 2, 10, 10);
      ctx.fillStyle = TICK; ctx.fillText(s.label, lx + 14, pad.t + 3);
      lx += 14 + ctx.measureText(s.label).width + 18;
    });
  }

  function verticalBars(canvas, data, keys) {
    // data: [{label, key1, key2}], keys: [{key, color, label}]
    const { ctx, w, h } = setup(canvas);
    ctx.clearRect(0,0,w,h);
    const pad = { l: 40, r: 12, t: 10, b: 30 };
    const plotW = w - pad.l - pad.r, plotH = h - pad.t - pad.b;
    const maxY = Math.max(1, ...data.flatMap(d => keys.map(k => d[k.key] || 0))) * 1.15;
    axes(ctx, w, h, pad, maxY, data.map(d => d.label));
    const gW = plotW / Math.max(1, data.length);
    const bW = Math.min(24, (gW - 8) / keys.length);
    data.forEach((d, i) => {
      const gx = pad.l + gW * i + (gW - bW * keys.length) / 2;
      keys.forEach((k, ki) => {
        const val = d[k.key] || 0;
        const bh = plotH * (val / maxY);
        const x = gx + ki * bW, y = pad.t + plotH - bh;
        ctx.fillStyle = k.color;
        roundRect(ctx, x, y, bW - 3, bh, 3); ctx.fill();
      });
    });
    ctx.font = '12px ui-sans-serif, system-ui'; ctx.textBaseline='middle'; ctx.textAlign='left';
    let lx = pad.l;
    keys.forEach(k => {
      ctx.fillStyle = k.color; ctx.fillRect(lx, pad.t - 2, 10, 10);
      ctx.fillStyle = TICK; ctx.fillText(k.label, lx + 14, pad.t + 3);
      lx += 14 + ctx.measureText(k.label).width + 18;
    });
  }

  function roundRect(ctx, x, y, w, h, r) {
    if (w < 2*r) r = w/2; if (h < 2*r) r = h/2;
    ctx.beginPath();
    ctx.moveTo(x+r, y);
    ctx.arcTo(x+w, y,   x+w, y+h, r);
    ctx.arcTo(x+w, y+h, x,   y+h, r);
    ctx.arcTo(x,   y+h, x,   y,   r);
    ctx.arcTo(x,   y,   x+w, y,   r);
    ctx.closePath();
  }

  window.CybiraCharts = { areaChart, barChart, donutChart, lineChart, verticalBars };
})();
