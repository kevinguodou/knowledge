// D 线性代数
M.safe('d-vec', () => {
  const svg = M.$('vc-svg');
  const items = [['极速追击', 9, 1], ['星际远征', 7, 3], ['特工与玫瑰', 6, 6], ['晚安巴黎', 3, 7], ['雨中告白', 1, 9], ['家常小事', 2, 2]];
  let u = [7, 4], mode = 'cos', drag = false, geo = null;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1], len = a => Math.hypot(a[0], a[1]);
  const cos = (a, b) => dot(a, b) / (len(a) * len(b));
  const dst = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const ranked = () => items.map(([n, x, y]) => ({ n, v: [x, y], c: cos(u, [x, y]), d: dst(u, [x, y]) }))
    .sort((a, b) => mode === 'cos' ? b.c - a.c : a.d - b.d);
  const draw = () => {
    const [w, h] = M.svgSize(svg, w => M.clamp(w * 0.82, 300, 460));
    const s0 = Math.min((w - 64) / 10.6, (h - 56) / 10.6), ox = Math.max(44, (w - 10.6 * s0) / 2 + 10), oy = h - 36;
    geo = { s0, ox, oy };
    const X = x => ox + x * s0, Y = y => oy - y * s0;
    const R = ranked(), best = R[0];
    let s = `<defs><marker id="vc-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" class="f-red"/></marker></defs>`;
    for (let i = 0; i <= 10; i++) {
      s += `<line x1="${X(i)}" y1="${Y(0)}" x2="${X(i)}" y2="${Y(10)}" class="s-rule" stroke-width="${i ? 0.6 : 1.5}"/>`;
      s += `<line x1="${X(0)}" y1="${Y(i)}" x2="${X(10)}" y2="${Y(i)}" class="s-rule" stroke-width="${i ? 0.6 : 1.5}"/>`;
      if (i % 2 === 0) s += `<text x="${X(i)}" y="${oy + 18}" text-anchor="middle" class="tm">${i}</text><text x="${ox - 8}" y="${Y(i) + 4}" text-anchor="end" class="tm">${i}</text>`;
    }
    s += `<text x="${X(10)}" y="${oy + 32}" text-anchor="end" class="tm">动作片程度 →</text>`;
    s += `<text x="${ox - 30}" y="${Y(10) - 6}" class="tm">↑ 浪漫程度</text>`;
    // 最佳匹配的辅助线
    if (mode === 'cos') {
      const L = 10.4 / Math.max(best.v[0], best.v[1]);
      s += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(best.v[0] * L)}" y2="${Y(best.v[1] * L)}" class="s-red" stroke-width="1.5" stroke-dasharray="5 4"/>`;
      const a1 = Math.atan2(u[1], u[0]), a2 = Math.atan2(best.v[1], best.v[0]), rr = 46;
      const big = Math.abs(a2 - a1) > Math.PI ? 1 : 0, sw = a2 > a1 ? 0 : 1;
      s += `<path d="M${X(0) + rr * Math.cos(a1)},${Y(0) - rr * Math.sin(a1)} A${rr},${rr} 0 ${big} ${sw} ${X(0) + rr * Math.cos(a2)},${Y(0) - rr * Math.sin(a2)}" class="f-no s-red" stroke-width="2"/>`;
      const am = (a1 + a2) / 2;
      s += `<text x="${X(0) + (rr + 14) * Math.cos(am)}" y="${Y(0) - (rr + 14) * Math.sin(am) + 4}" text-anchor="middle" class="tr tb">θ</text>`;
    } else {
      s += `<line x1="${X(u[0])}" y1="${Y(u[1])}" x2="${X(best.v[0])}" y2="${Y(best.v[1])}" class="s-red" stroke-width="2" stroke-dasharray="5 4"/>`;
    }
    items.forEach(([n, x, y]) => {
      const top = n === best.n;
      s += `<circle cx="${X(x)}" cy="${Y(y)}" r="${top ? 8 : 6}" class="${top ? 'f-red' : 'f-slate'}"/>`;
      const right = x < 8;
      s += `<text x="${X(x) + (right ? 11 : -11)}" y="${Y(y) - 8}" text-anchor="${right ? 'start' : 'end'}" class="halo ${top ? 'tr tb' : ''}">《${n}》</text>`;
    });
    s += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(u[0])}" y2="${Y(u[1])}" class="s-red" stroke-width="3.5" marker-end="url(#vc-ar)"/>`;
    const lr = u[0] > 5;
    s += `<text x="${X(u[0]) + (lr ? -14 : 14)}" y="${Y(u[1]) - 14}" text-anchor="${lr ? 'end' : 'start'}" class="halo tr tb">你 u = (${u[0].toFixed(1)}, ${u[1].toFixed(1)})</text>`;
    s += `<circle cx="${X(u[0])}" cy="${Y(u[1])}" r="22" class="hit grab" data-h="1"/><circle cx="${X(u[0])}" cy="${Y(u[1])}" r="7" class="f-card s-red" stroke-width="3" pointer-events="none"/>`;
    svg.innerHTML = s;
    // 排名
    M.$('vc-rank').innerHTML = R.map((r, i) => {
      const val = mode === 'cos' ? r.c : r.d, wd = mode === 'cos' ? Math.max(0, r.c) * 100 : Math.max(4, 100 - r.d * 8);
      return `<div><span>${i + 1}. 《${r.n}》</span><em class="${i ? 'lo' : 'hot'}" style="width:${wd.toFixed(1)}%">${mode === 'cos' ? 'cos ' : '距离 '}${val.toFixed(3)}</em></div>`;
    }).join('');
    const v = best.v;
    M.$('vc-calc').innerHTML = mode === 'cos'
      ? `最像《${best.n}》：u·v = ${u[0].toFixed(1)}×${v[0]} + ${u[1].toFixed(1)}×${v[1]} = ${dot(u, v).toFixed(2)}；|u| = ${len(u).toFixed(2)}，|v| = ${len(v).toFixed(2)}；cos θ = ${best.c.toFixed(3)}，θ ≈ ${(Math.acos(Math.min(1, best.c)) * 180 / Math.PI).toFixed(1)}°`
      : `最近《${best.n}》：√((${u[0].toFixed(1)}−${v[0]})² + (${u[1].toFixed(1)}−${v[1]})²) = ${best.d.toFixed(2)}`;
  };
  const setU = e => {
    const [px, py] = M.pt(svg, e), { s0, ox, oy } = geo;
    u = [M.clamp((px - ox) / s0, 0.3, 10), M.clamp((oy - py) / s0, 0.3, 10)];
    draw();
  };
  svg.addEventListener('pointerdown', e => {
    if (e.target.dataset.h) { drag = true; svg.setPointerCapture(e.pointerId); e.preventDefault(); }
    else setU(e);
  });
  svg.addEventListener('pointermove', e => { if (drag) setU(e); });
  svg.addEventListener('pointerup', () => { drag = false; });
  svg.addEventListener('pointercancel', () => { drag = false; });
  M.seg('vc-mode', d => { mode = d.m; draw(); });
  M.watch(svg.parentElement, draw);
  draw();
});

M.safe('d-mat', () => {
  const svg = M.$('mt-svg');
  const ids = ['mt-a', 'mt-b', 'mt-c', 'mt-d'];
  let A = ids.map(id => +M.$(id).value), t = 1, raf = 0;
  const Fshape = [[0, 0], [0, 2], [1.2, 2], [1.2, 1.6], [0.4, 1.6], [0.4, 1.15], [1, 1.15], [1, 0.75], [0.4, 0.75], [0.4, 0]];
  const eig = ([a, b, c, d]) => {
    const tr = a + d, det = a * d - b * c, disc = tr * tr - 4 * det, eps = 1e-9;
    if (disc < -eps) return { txt: '复数：没有方向保持不变（含旋转）', v: [] };
    const sq = Math.sqrt(Math.max(0, disc)), ls = disc > eps ? [(tr + sq) / 2, (tr - sq) / 2] : [tr / 2];
    if (Math.abs(b) < eps && Math.abs(c) < eps && Math.abs(a - d) < eps) return { txt: `${a.toFixed(2)}（所有方向都是特征向量）`, v: [] };
    const vec = l => Math.abs(b) > eps ? [b, l - a] : Math.abs(c) > eps ? [l - d, c] : (Math.abs(l - a) < eps ? [1, 0] : [0, 1]);
    return { txt: ls.map(l => l.toFixed(2)).join('，'), v: ls.map(l => [l, vec(l)]) };
  };
  const draw = () => {
    const [w, h] = M.svgSize(svg, w => M.clamp(w * 0.78, 300, 440));
    const u = h / 6.6, cx = w / 2, cy = h / 2;
    const [a, b, c, d] = A.map((x, i) => (1 - t) * (i === 0 || i === 3 ? 1 : 0) + t * x);
    const T = ([x, y]) => [cx + (a * x + b * y) * u, cy - (c * x + d * y) * u];
    const K = 9;
    let s = `<defs><marker id="mt-r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" class="f-red"/></marker><marker id="mt-s" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" class="f-slate"/></marker><clipPath id="mt-cl"><rect width="${w}" height="${h}"/></clipPath></defs><g clip-path="url(#mt-cl)">`;
    // 原网格
    for (let i = -K; i <= K; i++) {
      s += `<line x1="${cx + i * u}" y1="0" x2="${cx + i * u}" y2="${h}" class="s-rule" stroke-width="${i ? .5 : 1}"/>`;
      s += `<line x1="0" y1="${cy - i * u}" x2="${w}" y2="${cy - i * u}" class="s-rule" stroke-width="${i ? .5 : 1}"/>`;
    }
    // 变换后的网格
    for (let i = -K; i <= K; i++) {
      const [x1, y1] = T([i, -K]), [x2, y2] = T([i, K]), [x3, y3] = T([-K, i]), [x4, y4] = T([K, i]);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="s-slate" stroke-width="${i ? .8 : 1.8}" opacity=".55"/>`;
      s += `<line x1="${x3}" y1="${y3}" x2="${x4}" y2="${y4}" class="s-slate" stroke-width="${i ? .8 : 1.8}" opacity=".55"/>`;
    }
    // 单位正方形 → 平行四边形
    s += `<path d="${M.poly([[0, 0], [1, 0], [1, 1], [0, 1]].map(T))}Z" class="f-ss" opacity=".8"/>`;
    // 原来的 F 和变换后的 F
    s += `<path d="${M.poly(Fshape.map(([x, y]) => [cx + x * u, cy - y * u]))}Z" class="f-no s-mute" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    s += `<path d="${M.poly(Fshape.map(T))}Z" class="f-red s-red" fill-opacity=".28" stroke-width="2"/>`;
    // 特征向量（只在完整变换时画）
    if (t > 0.999) {
      eig(A).v.forEach(([l, v]) => {
        const n = Math.hypot(...v); if (n < 1e-9) return;
        const ex = v[0] / n * 20, ey = v[1] / n * 20;
        s += `<line x1="${cx - ex * u}" y1="${cy + ey * u}" x2="${cx + ex * u}" y2="${cy - ey * u}" class="s-ink" stroke-width="1.6" stroke-dasharray="7 5"/>`;
        const lx = M.clamp(cx + v[0] / n * 2.6 * u, 30, w - 60), ly = M.clamp(cy - v[1] / n * 2.6 * u, 18, h - 10);
        s += `<text x="${lx + 6}" y="${ly - 6}" class="halo tb">λ = ${l.toFixed(2)}</text>`;
      });
    }
    const [ix, iy] = T([1, 0]), [jx, jy] = T([0, 1]);
    s += `<line x1="${cx}" y1="${cy}" x2="${ix}" y2="${iy}" class="s-red" stroke-width="3.5" marker-end="url(#mt-r)"/>`;
    s += `<line x1="${cx}" y1="${cy}" x2="${jx}" y2="${jy}" class="s-slate" stroke-width="3.5" marker-end="url(#mt-s)"/>`;
    s += `<text x="${ix + 6}" y="${iy + 16}" class="tr tb tser" style="font-size:18px">î</text><text x="${jx + 8}" y="${jy - 4}" class="ts tb tser" style="font-size:18px">ĵ</text></g>`;
    s += `<text x="10" y="22" class="tm halo">î → (a, c) = (${a.toFixed(2)}, ${c.toFixed(2)})　ĵ → (b, d) = (${b.toFixed(2)}, ${d.toFixed(2)})</text>`;
    svg.innerHTML = s;
    const det = A[0] * A[3] - A[1] * A[2];
    M.$('mt-det').textContent = det.toFixed(2) + (Math.abs(det) < 0.005 ? '（压扁了）' : det < 0 ? '（翻面了）' : '');
    M.$('mt-eig').textContent = eig(A).txt;
  };
  const sync = () => ids.forEach((id, i) => { M.$(id).value = A[i]; document.querySelector(`output[for="${id}"]`).textContent = (+A[i].toFixed(2)).toString(); });
  ids.forEach((id, i) => M.range(id, v => { A[i] = v; sync(); draw(); }));
  M.range('mt-t', (v, out) => { cancelAnimationFrame(raf); t = v; out.textContent = Math.round(v * 100) + '%'; draw(); });
  const setT = v => { t = v; M.$('mt-t').value = v; document.querySelector('output[for="mt-t"]').textContent = Math.round(v * 100) + '%'; draw(); };
  const play = () => {
    cancelAnimationFrame(raf);
    if (M.RM()) { setT(1); return; }
    const t0 = performance.now();
    const step = now => { const p = Math.min(1, (now - t0) / 1400); setT(p < 1 ? (1 - Math.cos(p * Math.PI)) / 2 : 1); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  M.$('mt-play').onclick = play;
  M.$('mt-pre').onclick = e => { const b = e.target.closest('button'); if (!b) return; A = b.dataset.m.split(',').map(Number); sync(); play(); };
  M.watch(svg.parentElement, draw);
  sync(); draw();
});
