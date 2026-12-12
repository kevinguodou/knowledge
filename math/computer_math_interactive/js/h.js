// H 优化与数值计算
M.safe('d-gd', () => {
  const cv = M.$('gd-cv');
  const F = {
    bowl: { f: (x, y) => 0.5 * x * x + 2 * y * y, g: (x, y) => [x, 4 * y], s: [-4.2, 2.1] },
    two: { f: (x, y) => 0.1 * (x * x - 4) ** 2 + 0.5 * y * y + 0.3 * x, g: (x, y) => [0.4 * x * (x * x - 4) + 0.3, y], s: [3.4, 2.2] },
  };
  // 双谷函数的两个极小点（牛顿法求 0.4x³ − 1.6x + 0.3 = 0）
  const root = x => { for (let i = 0; i < 50; i++) x -= (0.4 * x ** 3 - 1.6 * x + 0.3) / (1.2 * x * x - 1.6); return x; };
  const mins = { bowl: [[0, 0, '最低点']], two: [[root(-2), 0, '全局最低'], [root(2), 0, '局部最低']] };
  let fn = 'bowl', lr = 0.1, path = [F.bowl.s.slice()], timer = 0, bg = null, V = null, status = '';
  const view = (w, h) => { const ym = 5 * h / w; return { X: M.lin(-5, 5, 0, w), Y: M.lin(-ym, ym, h, 0), x: M.lin(0, w, -5, 5), y: M.lin(h, 0, -ym, ym) }; };
  const heat = (w, h, dpr) => {
    const W = Math.round(w * dpr), H = Math.round(h * dpr), off = document.createElement('canvas');
    off.width = W; off.height = H;
    const c = off.getContext('2d'), img = c.createImageData(W, H), f = F[fn].f, ym = 5 * h / w;
    const vals = new Float32Array(W * H);
    let lo = Infinity, hi = -Infinity;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const v = f(-5 + 10 * i / W, ym - 2 * ym * j / H); vals[j * W + i] = v; if (v < lo) lo = v; if (v > hi) hi = v;
    }
    const L = M.rgb('--hmlo'), Hc = M.rgb('--hmhi'), ln = M.rgb('--mute'), NB = 16;
    const band = new Uint8Array(W * H);
    for (let k = 0; k < vals.length; k++) band[k] = Math.min(NB - 1, Math.floor(Math.sqrt((vals[k] - lo) / (hi - lo)) * NB));
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, b = band[k], t = b / (NB - 1);
      const edge = (i + 1 < W && band[k + 1] !== b) || (j + 1 < H && band[k + W] !== b);
      const o = k * 4;
      if (edge) { img.data[o] = ln[0]; img.data[o + 1] = ln[1]; img.data[o + 2] = ln[2]; img.data[o + 3] = 255; continue; }
      img.data[o] = L[0] + (Hc[0] - L[0]) * t; img.data[o + 1] = L[1] + (Hc[1] - L[1]) * t; img.data[o + 2] = L[2] + (Hc[2] - L[2]) * t; img.data[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    return off;
  };
  const draw = (rebuild) => {
    const w0 = Math.round(cv.getBoundingClientRect().width) || 600;
    const [ctx, w, h, dpr] = M.canvas(cv, M.clamp(w0 * 0.62, 260, 430));
    if (rebuild || !bg || bg.width !== Math.round(w * dpr) || bg.height !== Math.round(h * dpr)) bg = heat(w, h, dpr);
    V = view(w, h);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0); ctx.restore();
    const ink = M.col('--ink'), red = M.col('--red'), card = M.col('--card');
    const font = getComputedStyle(document.body).fontFamily;
    ctx.font = `600 13px ${font}`; ctx.textAlign = 'center';
    mins[fn].forEach(([x, y, t]) => {
      const X = V.X(x), Y = V.Y(y);
      ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X - 6, Y - 6); ctx.lineTo(X + 6, Y + 6); ctx.moveTo(X + 6, Y - 6); ctx.lineTo(X - 6, Y + 6); ctx.stroke();
      ctx.fillStyle = ink; ctx.fillText(t, X, Y + 22);
    });
    // 路径
    const P = path.filter(p => Number.isFinite(p[0]) && Math.abs(p[0]) < 50 && Math.abs(p[1]) < 50);
    ctx.strokeStyle = red; ctx.lineWidth = 2.2; ctx.beginPath();
    P.forEach((p, i) => { const X = V.X(p[0]), Y = V.Y(p[1]); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
    ctx.stroke();
    ctx.fillStyle = red; P.forEach(p => { ctx.beginPath(); ctx.arc(V.X(p[0]), V.Y(p[1]), 2.6, 0, 7); ctx.fill(); });
    const c = path[path.length - 1];
    if (Number.isFinite(c[0]) && Math.abs(c[0]) < 50) {
      const X = V.X(c[0]), Y = V.Y(c[1]), g = F[fn].g(c[0], c[1]);
      const nx = V.X(c[0] - lr * g[0]), ny = V.Y(c[1] - lr * g[1]);
      if (Math.hypot(nx - X, ny - Y) > 4) {
        ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(nx, ny); ctx.stroke(); ctx.setLineDash([]);
        const a = Math.atan2(ny - Y, nx - X);
        ctx.fillStyle = ink; ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(nx - 9 * Math.cos(a - 0.4), ny - 9 * Math.sin(a - 0.4)); ctx.lineTo(nx - 9 * Math.cos(a + 0.4), ny - 9 * Math.sin(a + 0.4)); ctx.fill();
      }
      ctx.fillStyle = red; ctx.strokeStyle = card; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(X, Y, 7, 0, 7); ctx.fill(); ctx.stroke();
    }
  };
  const read = () => {
    const c = path[path.length - 1], f = F[fn].f(c[0], c[1]), g = F[fn].g(c[0], c[1]), gn = Math.hypot(g[0], g[1]);
    M.$('gd-it').textContent = path.length - 1;
    M.$('gd-val').textContent = Number.isFinite(f) && Math.abs(f) < 1e6 ? f.toFixed(3) : '爆了';
    M.$('gd-g').textContent = Number.isFinite(gn) && gn < 1e6 ? gn.toFixed(3) : '∞';
    M.$('gd-msg').textContent = status || `位置 (${c[0].toFixed(2)}, ${c[1].toFixed(2)})，梯度 (${g[0].toFixed(2)}, ${g[1].toFixed(2)})，下一步 = 位置 − ${lr} × 梯度`;
  };
  const stop = () => { clearInterval(timer); timer = 0; M.$('gd-run').setAttribute('aria-pressed', false); M.$('gd-run').textContent = '自动下山'; };
  const step = () => {
    const c = path[path.length - 1], g = F[fn].g(c[0], c[1]);
    if (status) { stop(); return false; }
    const n = [c[0] - lr * g[0], c[1] - lr * g[1]];
    path.push(n);
    const gn = Math.hypot(...F[fn].g(n[0], n[1]));
    if (!Number.isFinite(n[0]) || Math.abs(n[0]) > 1e4 || Math.abs(n[1]) > 1e4) status = '发散了！学习率太大，每一步都冲过了谷底，而且越冲越远。';
    else if (gn < 1e-3) status = `收敛了：走了 ${path.length - 1} 步，梯度几乎为 0，停在 (${n[0].toFixed(2)}, ${n[1].toFixed(2)})。`;
    else if (path.length > 400) status = '走了 400 步还没停下：学习率太小，或者在来回震荡。';
    draw(); read();
    if (status) stop();
    return !status;
  };
  const reset = (s) => { stop(); path = [s || path[0].slice()]; status = ''; draw(); read(); };
  M.$('gd-step').onclick = () => { stop(); step(); };
  M.$('gd-run').onclick = () => {
    if (timer) { stop(); return; }
    if (status) reset();
    if (M.RM()) { let i = 0; while (step() && i++ < 400); return; }
    M.$('gd-run').setAttribute('aria-pressed', true); M.$('gd-run').textContent = '暂停';
    timer = setInterval(step, 110);
  };
  M.$('gd-reset').onclick = () => reset();
  cv.addEventListener('click', e => { const [px, py] = M.pt(cv, e); reset([V.x(px), V.y(py)]); });
  M.seg('gd-f', d => { fn = d.f; bg = null; reset(F[fn].s.slice()); });
  M.range('gd-lr', (v, out) => { lr = v; out.textContent = v.toFixed(2); reset(); });
  M.watch(cv.parentElement, () => draw(true));
  M.onTheme(() => draw(true));
  draw(true);
  for (let i = 0; i < 6; i++) step();
});

M.safe('d-lp', () => {
  const svg = M.$('lp-svg');
  const VX = [[0, 0], [10, 0], [6, 8], [0, 10]];
  let a = 3, b = 4, z = 24;
  const zs = () => VX.map(([x, y]) => a * x + b * y);
  const draw = () => {
    const [w, h] = M.svgSize(svg, w => M.clamp(w * 0.8, 300, 430));
    const s0 = Math.min((w - 60) / 12.6, (h - 50) / 12.6), ox = 44, oy = h - 34;
    const X = x => ox + x * s0, Y = y => oy - y * s0;
    let s = `<defs><clipPath id="lp-cl"><rect x="${ox}" y="${Y(12.6)}" width="${12.6 * s0}" height="${12.6 * s0}"/></clipPath><marker id="lp-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" class="f-red"/></marker></defs>`;
    for (let i = 0; i <= 12; i += 2) {
      s += `<line x1="${X(i)}" y1="${Y(0)}" x2="${X(i)}" y2="${Y(12.6)}" class="s-rule" stroke-width=".6"/><text x="${X(i)}" y="${oy + 18}" text-anchor="middle" class="tm">${i}</text>`;
      s += `<line x1="${X(0)}" y1="${Y(i)}" x2="${X(12.6)}" y2="${Y(i)}" class="s-rule" stroke-width=".6"/><text x="${ox - 8}" y="${Y(i) + 4}" text-anchor="end" class="tm">${i}</text>`;
    }
    s += `<text x="${X(12.6)}" y="${oy + 30}" text-anchor="end" class="tm">x 转码任务数 →</text><text x="${ox + 6}" y="${Y(12.6) + 14}" class="tm">↑ y 网页任务数</text>`;
    s += `<path d="${M.poly(VX.map(([x, y]) => [X(x), Y(y)]))}Z" class="f-ss s-slate" stroke-width="2"/>`;
    for (let x = 0; x <= 10; x++) for (let y = 0; y <= 10; y++) if (2 * x + y <= 20 && x + 3 * y <= 30) s += `<circle cx="${X(x)}" cy="${Y(y)}" r="2" class="f-mute"/>`;
    s += `<g clip-path="url(#lp-cl)">`;
    s += `<line x1="${X(0)}" y1="${Y(20)}" x2="${X(10)}" y2="${Y(0)}" class="s-ink" stroke-width="1.5"/>`;
    s += `<line x1="${X(0)}" y1="${Y(10)}" x2="${X(30)}" y2="${Y(0)}" class="s-ink" stroke-width="1.5"/>`;
    // 目标函数线 a x + b y = z
    const pts = [];
    [[0, z / b], [12.6, (z - a * 12.6) / b], [z / a, 0], [(z - b * 12.6) / a, 12.6]].forEach(([x, y]) => { if (x >= -1e-9 && x <= 12.6 + 1e-9 && y >= -1e-9 && y <= 12.6 + 1e-9) pts.push([x, y]); });
    if (pts.length >= 2) {
      pts.sort((p, q) => p[0] - q[0]);
      const p = pts[0], q = pts[pts.length - 1];
      s += `<line x1="${X(p[0])}" y1="${Y(p[1])}" x2="${X(q[0])}" y2="${Y(q[1])}" class="s-red" stroke-width="2.5" stroke-dasharray="8 5"/>`;
    }
    s += `</g>`;
    s += `<text x="${X(8.3) + 6}" y="${Y(3.4)}" class="halo tb">CPU：2x + y ≤ 20</text>`;
    s += `<text x="${X(1.2)}" y="${Y(10.1) - 8}" class="halo tb">内存：x + 3y ≤ 30</text>`;
    // 收益增加的方向
    const L = Math.hypot(a, b), ax = X(1.2), ay = Y(1.2);
    s += `<line x1="${ax}" y1="${ay}" x2="${ax + a / L * 40}" y2="${ay - b / L * 40}" class="s-red" stroke-width="2" marker-end="url(#lp-ar)"/><text x="${ax + a / L * 40 + 6}" y="${ay - b / L * 40 - 4}" class="tr tm">收益增加</text>`;
    const Z = zs(), mx = Math.max(...Z);
    VX.forEach(([x, y], i) => {
      const best = Math.abs(Z[i] - mx) < 1e-9;
      s += `<circle cx="${X(x)}" cy="${Y(y)}" r="${best ? 7 : 4.5}" class="${best ? 'f-red' : 'f-ink'}"/>`;
    });
    svg.innerHTML = s;
    // 读数
    const best = VX.map((v, i) => [v, Z[i]]).filter(([, v]) => Math.abs(v - mx) < 1e-9);
    M.$('lp-tab').innerHTML = `<thead><tr><th>顶点 (x, y)</th><th>收益 ${a}x + ${b}y</th></tr></thead><tbody>${VX.map(([x, y], i) => `<tr${Math.abs(Z[i] - mx) < 1e-9 ? ' style="color:var(--red);font-weight:700"' : ''}><td>(${x}, ${y})</td><td>${Z[i]}</td></tr>`).join('')}</tbody>`;
    let t;
    if (z > mx + 1e-9) t = `收益线已经离开可行域：没有任何方案能赚到 ${z}。最多只能到 ${mx}。`;
    else if (Math.abs(z - mx) < 1e-9) t = best.length > 1 ? `收益线和一整条边重合：这条边上的方案都能赚 ${mx}，最优解不唯一。` : `刚好碰到顶点 (${best[0][0].join(', ')})：转码 ${best[0][0][0]} 个、网页 ${best[0][0][1]} 个，收益 ${mx}，这就是最优解。`;
    else t = `收益线还穿过可行域：能赚 ${z} 的方案有很多，还可以继续往右上推。`;
    M.$('lp-msg').textContent = t;
  };
  const zIn = M.$('lp-z'), zOut = document.querySelector('output[for="lp-z"]');
  const setZ = v => { z = v; zIn.value = v; zOut.textContent = v; draw(); };
  M.range('lp-a', (v, out) => { a = v; out.textContent = v; zIn.max = Math.max(...zs()) + 20; draw(); });
  M.range('lp-b', (v, out) => { b = v; out.textContent = v; zIn.max = Math.max(...zs()) + 20; draw(); });
  M.range('lp-z', v => setZ(v));
  M.$('lp-best').onclick = () => {
    const target = Math.max(...zs());
    if (M.RM()) { setZ(target); return; }
    const from = Math.min(z, target), t0 = performance.now();
    const go = now => { const p = Math.min(1, (now - t0) / 900); setZ(Math.round(from + (target - from) * p)); if (p < 1) requestAnimationFrame(go); };
    requestAnimationFrame(go);
  };
  zIn.max = Math.max(...zs()) + 20;
  M.watch(svg.parentElement, draw);
  draw();
});

M.safe('d-fp', () => {
  const inp = M.$('fp-in');
  const parts = x => {
    const dv = new DataView(new ArrayBuffer(8)); dv.setFloat64(0, x);
    const hi = dv.getUint32(0), lo = dv.getUint32(4);
    let bits = ''; for (let i = 0; i < 8; i++) bits += dv.getUint8(i).toString(2).padStart(8, '0');
    const neg = hi >>> 31, ex = (hi >>> 20) & 0x7ff;
    let m = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo), e;
    if (ex === 0) e = -1074; else { m |= 1n << 52n; e = ex - 1075; }
    return { bits, neg, ex, m, e };
  };
  // 值 = int / 10^scale
  const exactOf = x => {
    const { neg, m, e } = parts(x);
    let int, scale;
    if (e >= 0) { int = m << BigInt(e); scale = 0; } else { scale = -e; int = m * 5n ** BigInt(scale); }
    while (scale > 0 && int % 10n === 0n) { int /= 10n; scale--; }
    return { neg: !!neg && int !== 0n, int, scale };
  };
  const parseDec = str => {
    const mt = str.trim().match(/^([+-])?(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/);
    if (!mt || !(mt[2] || mt[3])) return null;
    const digits = (mt[2] || '') + (mt[3] || '');
    let scale = (mt[3] || '').length - (mt[4] ? parseInt(mt[4], 10) : 0);
    if (Math.abs(scale) > 400) return null;
    let int = BigInt(digits || '0');
    if (scale < 0) { int *= 10n ** BigInt(-scale); scale = 0; }
    return { neg: mt[1] === '-' && int !== 0n, int, scale };
  };
  const toStr = ({ neg, int, scale }, max = 160) => {
    let s = int.toString();
    if (scale > 0) { s = s.padStart(scale + 1, '0'); s = s.slice(0, s.length - scale) + '.' + s.slice(s.length - scale); }
    if (s.length > max) s = s.slice(0, max) + `…（共 ${s.length} 位）`;
    return (neg ? '−' : '') + s;
  };
  const diffStr = (a, b) => {
    const S = Math.max(a.scale, b.scale);
    const A = (a.neg ? -a.int : a.int) * 10n ** BigInt(S - a.scale), B = (b.neg ? -b.int : b.int) * 10n ** BigInt(S - b.scale);
    const d = A - B;
    if (d === 0n) return '0（恰好精确存储）';
    const neg = d < 0n, ds = (neg ? -d : d).toString(), e10 = ds.length - 1 - S;
    if (e10 >= -3) return toStr({ neg, int: neg ? -d : d, scale: S });
    return `${neg ? '−' : '+'}${ds[0]}.${ds.slice(1, 4).padEnd(3, '0')} × 10<sup>${e10}</sup>`;
  };
  const render = () => {
    const str = inp.value.trim(), x = Number(str.replace(/^\+/, ''));
    if (!str || !Number.isFinite(x)) {
      M.$('fp-bits').innerHTML = ''; M.$('fp-parts').textContent = '';
      M.$('fp-exact').textContent = !str ? '请输入一个数。' : Number.isNaN(x) ? '这不是一个数。' : '超出了 double 能表示的范围（约 1.8 × 10³⁰⁸），结果是 Infinity。';
      M.$('fp-err').textContent = '—'; return;
    }
    const P = parts(x);
    M.$('fp-bits').innerHTML = [...P.bits].map((b, i) => `<span class="${i === 0 ? 's' : i < 12 ? 'e' : ''}">${b}</span>`).join('');
    M.$('fp-parts').textContent = P.ex ? `指数 = ${P.ex} − 1023 = ${P.ex - 1023}` : '非规格化数';
    const ex = exactOf(x), typed = parseDec(str);
    const tStr = typed ? toStr(typed, 1e9) : '', eStr = toStr(ex, 1e9);
    // 标出存储值与输入值开始不同的地方
    let k = 0; while (k < tStr.length && k < eStr.length && tStr[k] === eStr[k]) k++;
    const shown = toStr(ex);
    M.$('fp-exact').innerHTML = typed && k < shown.length && tStr !== eStr ? M.esc(shown.slice(0, k)) + '<mark>' + M.esc(shown.slice(k)) + '</mark>' : M.esc(shown);
    M.$('fp-err').innerHTML = typed ? diffStr(ex, typed) : '—';
  };
  inp.addEventListener('input', render);
  M.$('fp-pre').onclick = e => { const b = e.target.closest('button'); if (!b) return; inp.value = b.textContent; render(); };
  const ex = [
    ['0.1 + 0.2', 0.1 + 0.2, '不等于 0.3'],
    ['0.1 + 0.2 == 0.3', 0.1 + 0.2 === 0.3, '所以比较浮点数不能用 =='],
    ['1e16 + 1 − 1e16', 1e16 + 1 - 1e16, '大数吞掉了小数：那个 1 丢了'],
    ['(0.1 + 0.2) + 0.3', (0.1 + 0.2) + 0.3, ''],
    ['0.1 + (0.2 + 0.3)', 0.1 + (0.2 + 0.3), '和上一行只差括号：结合律失效'],
    ['9007199254740993', 9007199254740993, '超过 2⁵³ 的整数存不准，变成了相邻的偶数'],
  ];
  M.$('fp-ex').innerHTML = ex.map(([e, v, n]) => `<li><code>${e}</code><b>${String(v)}</b>${n ? `<span>${n}</span>` : ''}</li>`).join('');
  M.range('fp-n', (v, out) => {
    const N = 10 ** v; out.textContent = M.cn(N).replace(/<[^>]+>/g, '') + ' 次';
    let s = 0; for (let i = 0; i < N; i++) s += 0.1;
    const want = N / 10;
    M.$('fp-acc').textContent = `结果 ${s}，应该是 ${want}，差了 ${(s - want).toExponential(2)}`;
  })();
  render();
});
