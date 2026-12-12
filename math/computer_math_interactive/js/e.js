// E 微积分
M.safe('d-der', () => {
  const svg = M.$('dv-svg');
  const f = x => 0.2 * x ** 3 - x, df = x => 0.6 * x * x - 1;
  const hOf = s => 2 * 10 ** (-s / 100 * 3.3);
  let x0 = 1.2, h = hOf(10);
  const draw = () => {
    const [w, H] = M.svgSize(svg, w => M.clamp(w * 0.64, 260, 400));
    const X = M.lin(-3.2, 3.2, 30, w - 12), Y = M.lin(-3, 3, H - 24, 14);
    const sec = (f(x0 + h) - f(x0)) / h, tan = df(x0);
    let s = `<defs><clipPath id="dv-cl"><rect x="30" y="14" width="${w - 42}" height="${H - 38}"/></clipPath></defs>`;
    for (let i = -3; i <= 3; i++) {
      s += `<line x1="${X(i)}" y1="14" x2="${X(i)}" y2="${H - 24}" class="s-rule" stroke-width="${i ? .5 : 1.4}"/><text x="${X(i)}" y="${H - 6}" text-anchor="middle" class="tm">${i}</text>`;
      s += `<line x1="30" y1="${Y(i)}" x2="${w - 12}" y2="${Y(i)}" class="s-rule" stroke-width="${i ? .5 : 1.4}"/>`;
    }
    const pts = []; for (let i = 0; i <= 160; i++) { const x = -3.2 + 6.4 * i / 160; pts.push([X(x), Y(f(x))]); }
    s += `<g clip-path="url(#dv-cl)"><path d="${M.poly(pts)}" class="f-no s-ink" stroke-width="2.5"/>`;
    const line = (m, cls, extra) => `<line x1="${X(-3.2)}" y1="${Y(f(x0) + m * (-3.2 - x0))}" x2="${X(3.2)}" y2="${Y(f(x0) + m * (3.2 - x0))}" class="${cls}" ${extra}/>`;
    s += line(tan, 's-ink', 'stroke-width="1.6" stroke-dasharray="7 5"');
    s += line(sec, 's-red', 'stroke-width="2.5"');
    const qx = x0 + h;
    s += `<line x1="${X(x0)}" y1="${Y(f(x0))}" x2="${X(qx)}" y2="${Y(f(x0))}" class="s-slate" stroke-width="2"/>`;
    s += `<line x1="${X(qx)}" y1="${Y(f(x0))}" x2="${X(qx)}" y2="${Y(f(qx))}" class="s-slate" stroke-width="2"/></g>`;
    s += `<circle cx="${X(x0)}" cy="${Y(f(x0))}" r="6" class="f-ink"/><text x="${X(x0) - 10}" y="${Y(f(x0)) - 10}" text-anchor="end" class="tb">P</text>`;
    if (Math.abs(X(qx) - X(x0)) > 3) s += `<circle cx="${X(qx)}" cy="${Y(f(qx))}" r="5" class="f-red"/><text x="${X(qx) + 9}" y="${Y(f(qx)) + 16}" class="tr tb">Q</text>`;
    if (Math.abs(X(qx) - X(x0)) > 30) s += `<text x="${(X(x0) + X(qx)) / 2}" y="${Y(f(x0)) + 18}" text-anchor="middle" class="ts">h</text>`;
    svg.innerHTML = s;
    M.$('dv-sec').textContent = sec.toFixed(4);
    M.$('dv-tan').textContent = tan.toFixed(4);
    M.$('dv-tab').innerHTML = `<thead><tr><th>h</th><th>割线斜率</th><th>与切线斜率差</th></tr></thead><tbody>${[1, 0.1, 0.01, 0.001].map(hh => { const m = (f(x0 + hh) - f(x0)) / hh; return `<tr><td>${hh}</td><td>${m.toFixed(5)}</td><td>${(m - tan).toFixed(5)}</td></tr>`; }).join('')}</tbody>`;
  };
  M.range('dv-x', (v, out) => { x0 = v; out.textContent = v.toFixed(2); draw(); });
  M.range('dv-h', (v, out) => { h = hOf(v); out.textContent = h >= 0.1 ? h.toFixed(2) : h.toPrecision(2); draw(); })();
  M.watch(svg.parentElement, draw);
  draw();
});

M.safe('d-int', () => {
  const svg = M.$('in-svg');
  const f = x => 1 + x * x / 4, exact = 28 / 3;
  let n = 6, mode = 'l';
  const draw = () => {
    const [w, H] = M.svgSize(svg, w => M.clamp(w * 0.58, 240, 360));
    const X = M.lin(-0.3, 4.4, 36, w - 10), Y = M.lin(0, 5.4, H - 26, 12);
    let s = '';
    for (let i = 0; i <= 5; i++) s += `<line x1="36" y1="${Y(i)}" x2="${w - 10}" y2="${Y(i)}" class="s-rule" stroke-width=".6"/><text x="28" y="${Y(i) + 4}" text-anchor="end" class="tm">${i}</text>`;
    const area = [[X(0), Y(0)]]; for (let i = 0; i <= 80; i++) { const x = 4 * i / 80; area.push([X(x), Y(f(x))]); } area.push([X(4), Y(0)]);
    s += `<path d="${M.poly(area)}Z" class="f-rs"/>`;
    const dx = 4 / n; let sum = 0;
    for (let i = 0; i < n; i++) {
      const a = i * dx, xs = mode === 'l' ? a : mode === 'm' ? a + dx / 2 : a + dx, ht = f(xs);
      sum += ht * dx;
      s += `<rect x="${X(a)}" y="${Y(ht)}" width="${X(a + dx) - X(a)}" height="${Y(0) - Y(ht)}" class="f-slate ${n <= 30 ? 's-card' : ''}" fill-opacity=".45" stroke-width="1"/>`;
    }
    const pts = []; for (let i = 0; i <= 120; i++) { const x = -0.3 + 4.7 * i / 120; pts.push([X(x), Y(f(x))]); }
    s += `<path d="${M.poly(pts)}" class="f-no s-ink" stroke-width="2.5"/>`;
    s += `<line x1="36" y1="${Y(0)}" x2="${w - 10}" y2="${Y(0)}" class="s-ink" stroke-width="1.5"/>`;
    for (let i = 0; i <= 4; i++) s += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" class="tm">${i}</text>`;
    s += `<text x="${X(3.1)}" y="${Y(f(3.1)) - 12}" text-anchor="end" class="tb">v(t) = 1 + t²/4</text>`;
    svg.innerHTML = s;
    M.$('in-ap').textContent = sum.toFixed(4);
    const err = sum - exact;
    M.$('in-err').textContent = (err > 0 ? '+' : '') + err.toFixed(4);
  };
  M.range('in-n', (v, out) => { n = v; out.textContent = v; draw(); });
  M.seg('in-mode', d => { mode = d.m; draw(); });
  M.watch(svg.parentElement, draw);
  draw();
});

M.safe('d-fou', () => {
  const svg = M.$('fo-svg');
  let N = 3, wave = 'sq';
  const P = Math.PI;
  const term = (k, x) => wave === 'sq' ? 4 / P * Math.sin((2 * k - 1) * x) / (2 * k - 1) : 2 / P * (k % 2 ? 1 : -1) * Math.sin(k * x) / k;
  const S = x => { let s = 0; for (let k = 1; k <= N; k++) s += term(k, x); return s; };
  const target = x => {
    if (wave === 'sq') { const r = ((x % (2 * P)) + 2 * P) % (2 * P); return r === 0 || r === P ? 0 : r < P ? 1 : -1; }
    const r = ((x + P) % (2 * P) + 2 * P) % (2 * P) - P; return r / P;
  };
  const draw = () => {
    const [w, H] = M.svgSize(svg, w => M.clamp(w * 0.5, 220, 340));
    const X = M.lin(0, 4 * P, 10, w - 10), Y = M.lin(-1.55, 1.55, H - 10, 10);
    const n = Math.min(1400, Math.max(300, w * 2));
    const xs = Array.from({ length: n + 1 }, (_, i) => 4 * P * i / n);
    let s = `<line x1="10" y1="${Y(0)}" x2="${w - 10}" y2="${Y(0)}" class="s-rule" stroke-width="1"/>`;
    s += `<line x1="10" y1="${Y(1)}" x2="${w - 10}" y2="${Y(1)}" class="s-rule" stroke-width=".5"/><line x1="10" y1="${Y(-1)}" x2="${w - 10}" y2="${Y(-1)}" class="s-rule" stroke-width=".5"/>`;
    // 目标波形：按段画，避免竖直连线
    const segs = []; let cur = [];
    xs.forEach((x, i) => { const y = target(x); if (i && Math.abs(y - target(xs[i - 1])) > 0.5) { segs.push(cur); cur = []; } cur.push([X(x), Y(y)]); });
    segs.push(cur);
    s += segs.map(sg => `<path d="${M.poly(sg)}" class="f-no s-mute" stroke-width="2" stroke-dasharray="6 4"/>`).join('');
    for (let k = 1; k <= Math.min(3, N); k++) s += `<path d="${M.poly(xs.map(x => [X(x), Y(term(k, x))]))}" class="f-no s-slate" stroke-width="1.2" opacity=".7"/>`;
    s += `<path d="${M.poly(xs.map(x => [X(x), Y(S(x))]))}" class="f-no s-red" stroke-width="2.5"/>`;
    svg.innerHTML = s;
    // 过冲：跳变后的最大值超出 1 的部分，占跳变高度 2 的比例
    let mx = -9; const x1 = wave === 'sq' ? 0 : -P, x2 = wave === 'sq' ? P / 2 : P;
    for (let i = 0; i <= 3000; i++) { const x = x1 + (x2 - x1) * i / 3000; mx = Math.max(mx, S(x)); }
    M.$('fo-os').textContent = ((mx - 1) / 2 * 100).toFixed(1) + '%';
    M.$('fo-f').innerHTML = wave === 'sq'
      ? `方波 ≈ (4/π)·[ sin x + sin 3x/3 + sin 5x/5 + … ]，这里取前 ${N} 项，最高频率是 ${2 * N - 1}`
      : `锯齿波 ≈ (2/π)·[ sin x − sin 2x/2 + sin 3x/3 − … ]，这里取前 ${N} 项，最高频率是 ${N}`;
  };
  M.range('fo-n', (v, out) => { N = v; out.textContent = v; draw(); });
  M.seg('fo-wave', d => { wave = d.w; draw(); });
  M.watch(svg.parentElement, draw);
  draw();
});
