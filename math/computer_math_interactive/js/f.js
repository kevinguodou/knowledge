// F 概率统计
M.safe('d-coin', () => {
  const svg = M.$('cn-svg');
  let p = 0.5, n = 0, k = 0, fr = [], last = [];
  const MAX = 100000;
  const flip = m => {
    for (let i = 0; i < m && n < MAX; i++) { const h = Math.random() < p; n++; if (h) k++; fr.push(k / n); last.push(h); }
    if (last.length > 30) last = last.slice(-30);
    draw();
  };
  const draw = () => {
    const [w, H] = M.svgSize(svg, w => M.clamp(w * 0.52, 230, 330));
    const xmax = Math.max(2, Math.log10(Math.max(n, 1)));
    const X = M.lin(0, xmax, 40, w - 12), Y = M.lin(0, 1, H - 26, 12);
    let s = '';
    for (const v of [0, 0.25, 0.5, 0.75, 1]) s += `<line x1="40" y1="${Y(v)}" x2="${w - 12}" y2="${Y(v)}" class="s-rule" stroke-width=".6"/><text x="34" y="${Y(v) + 4}" text-anchor="end" class="tm">${v}</text>`;
    for (let e = 0; e <= Math.floor(xmax); e++) s += `<text x="${X(e)}" y="${H - 8}" text-anchor="middle" class="tm">${M.fmt(10 ** e, 0)}</text>`;
    // 95% 漏斗
    const up = [], dn = [];
    for (let i = 0; i <= 160; i++) { const lx = xmax * i / 160, m = 10 ** lx, e = 1.96 * Math.sqrt(p * (1 - p) / m); up.push([X(lx), Y(Math.min(1, p + e))]); dn.push([X(lx), Y(Math.max(0, p - e))]); }
    s += `<path d="${M.poly(up.concat(dn.reverse()))}Z" class="f-rs"/>`;
    s += `<line x1="40" y1="${Y(p)}" x2="${w - 12}" y2="${Y(p)}" class="s-ink" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${w - 14}" y="${Y(p) - 6}" text-anchor="end" class="tb">p = ${p}</text>`;
    if (n) {
      const pts = [], steps = Math.min(n, 500);
      for (let j = 0; j <= steps; j++) { const lx = Math.log10(n) * j / steps, i = Math.min(n, Math.max(1, Math.round(10 ** lx))); pts.push([X(Math.log10(i)), Y(fr[i - 1])]); }
      s += `<path d="${M.poly(pts)}" class="f-no s-red" stroke-width="2.2"/>`;
      s += `<circle cx="${X(Math.log10(n))}" cy="${Y(fr[n - 1])}" r="4.5" class="f-red"/>`;
    }
    s += `<text x="${w - 12}" y="${H - 8}" text-anchor="end" class="tm" dy="-14">抛掷次数（对数刻度）</text>`;
    svg.innerHTML = s;
    M.$('cn-n').textContent = M.fmt(n, 0);
    M.$('cn-k').textContent = M.fmt(k, 0);
    M.$('cn-f').textContent = n ? (k / n).toFixed(4) : '—';
    M.$('cn-last').innerHTML = last.map(h => `<i class="${h ? 'h' : ''}">${h ? '正' : '反'}</i>`).join('');
  };
  M.$('d-coin').querySelectorAll('[data-n]').forEach(b => b.onclick = () => flip(+b.dataset.n));
  M.$('cn-r').onclick = () => { n = k = 0; fr = []; last = []; draw(); };
  M.range('cn-p', (v, out) => { p = v; out.textContent = v; n = k = 0; fr = []; last = []; flip(30); });
  M.watch(svg.parentElement, draw);
  flip(30);
});

M.safe('d-galton', () => {
  const cv = M.$('gt-cv');
  let R = 10, bins = [], balls = [], total = 0, sum = 0, sum2 = 0, pending = 0, run = false, raf = 0, lastT = 0, spawnT = 0, vis = true;
  const reset = () => { bins = Array(R + 1).fill(0); balls = []; total = sum = sum2 = pending = 0; stats(); draw(); };
  const land = j => { bins[j]++; total++; sum += j; sum2 += j * j; };
  const sample = () => Array.from({ length: R }, () => Math.random() < 0.5 ? 1 : 0);
  const stats = () => {
    M.$('gt-n').textContent = M.fmt(total, 0);
    const mean = total ? sum / total : NaN, sd = total > 1 ? Math.sqrt(Math.max(0, (sum2 - total * mean * mean) / (total - 1))) : NaN;
    M.$('gt-mean').textContent = total ? mean.toFixed(2) : '—';
    M.$('gt-sd').textContent = total > 1 ? sd.toFixed(2) : '—';
    M.$('gt-mean-l').textContent = `平均落点（理论 ${R / 2}）`;
    M.$('gt-sd-l').textContent = `标准差（理论 ${(Math.sqrt(R) / 2).toFixed(2)}）`;
  };
  let G = null;
  const geom = () => {
    const w = Math.round(cv.getBoundingClientRect().width) || 600;
    const H = M.clamp(w * 0.82, 320, 500);
    const top = 18, pegH = H * 0.5, dy = pegH / (R + 0.5);
    const dx = Math.min((w - 40) / (R + 1), dy * 1.3), cx = w / 2;
    return { w, H, top, dy, dx, cx, binTop: top + (R + 0.6) * dy, binBot: H - 24 };
  };
  const xAt = (r, j) => G.cx + (j - r / 2) * G.dx;
  const draw = () => {
    const [ctx, w, H] = M.canvas(cv, M.clamp((Math.round(cv.getBoundingClientRect().width) || 600) * 0.82, 320, 500));
    G = geom();
    const ink = M.col('--ink'), mute = M.col('--mute'), red = M.col('--red'), slate = M.col('--slate'), rule = M.col('--rule');
    ctx.clearRect(0, 0, w, H);
    // 钉子
    ctx.fillStyle = mute;
    for (let r = 0; r < R; r++) for (let j = 0; j <= r; j++) { ctx.beginPath(); ctx.arc(xAt(r, j), G.top + (r + 0.5) * G.dy, 3, 0, 7); ctx.fill(); }
    // 槽和柱
    const peak = total * Math.exp(lgC(R, Math.floor(R / 2)) - R * Math.LN2);
    const scale = (G.binBot - G.binTop - 10) / Math.max(1, ...bins, peak);
    ctx.strokeStyle = rule; ctx.lineWidth = 1;
    for (let j = 0; j <= R + 1; j++) { const x = G.cx + (j - 0.5 - R / 2) * G.dx; ctx.beginPath(); ctx.moveTo(x, G.binTop); ctx.lineTo(x, G.binBot); ctx.stroke(); }
    ctx.fillStyle = slate;
    bins.forEach((c, j) => { const hh = c * scale; ctx.fillRect(xAt(R, j) - G.dx * 0.42, G.binBot - hh, G.dx * 0.84, hh); });
    ctx.strokeStyle = ink; ctx.beginPath(); ctx.moveTo(10, G.binBot); ctx.lineTo(w - 10, G.binBot); ctx.stroke();
    // 正态曲线
    if (total > 0) {
      const sd = Math.sqrt(R) / 2;
      ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const j = -0.6 + (R + 1.2) * i / 200, y = total * Math.exp(-((j - R / 2) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
        const X = xAt(R, j), Yv = G.binBot - y * scale;
        i ? ctx.lineTo(X, Yv) : ctx.moveTo(X, Yv);
      }
      ctx.stroke();
    }
    ctx.fillStyle = mute; ctx.font = `13px ${getComputedStyle(document.body).fontFamily}`; ctx.textAlign = 'center';
    bins.forEach((c, j) => { if (G.dx > 18 || j % 2 === 0) ctx.fillText(j, xAt(R, j), H - 7); });
    // 小球
    ctx.fillStyle = red;
    const br = Math.max(3, Math.min(6, G.dx * 0.18));
    balls.forEach(b => {
      const r = Math.min(R, Math.floor(b.s)), f = b.s - r;
      const j0 = b.path.slice(0, r).reduce((a, c) => a + c, 0);
      const x0 = xAt(r, j0), x1 = r < R ? xAt(r + 1, j0 + b.path[r]) : x0;
      const e = Math.sqrt(Math.min(1, f));
      ctx.beginPath(); ctx.arc(x0 + (x1 - x0) * e, G.top + b.s * G.dy - G.dy * 0.15, br, 0, 7); ctx.fill();
    });
  };
  const lgC = (n, k) => { let s = 0; for (let i = 1; i <= k; i++) s += Math.log((n - k + i) / i); return s; };
  const tick = t => {
    const dt = Math.min(50, t - (lastT || t)); lastT = t;
    spawnT += dt;
    while ((pending > 0 || run) && spawnT > 45) { spawnT -= 45; balls.push({ path: sample(), s: 0 }); if (pending > 0) pending--; }
    if (!(pending > 0 || run)) spawnT = 0;
    const done = [];
    balls.forEach(b => { b.s += dt / 75; if (b.s >= R + 0.6) done.push(b); });
    if (done.length) { done.forEach(b => land(b.path.reduce((a, c) => a + c, 0))); balls = balls.filter(b => !done.includes(b)); stats(); }
    draw();
    if ((balls.length || pending > 0 || run) && vis) raf = requestAnimationFrame(tick); else { raf = 0; lastT = 0; }
  };
  const kick = () => { if (!raf) { lastT = 0; raf = requestAnimationFrame(tick); } };
  const add = m => {
    if (M.RM()) { for (let i = 0; i < m; i++) land(sample().reduce((a, c) => a + c, 0)); stats(); draw(); return; }
    pending += m; kick();
  };
  M.$('gt-1').onclick = () => add(1);
  M.$('gt-50').onclick = () => add(100);
  M.$('gt-run').onclick = e => {
    run = !run; e.currentTarget.setAttribute('aria-pressed', run);
    if (M.RM() && run) { add(500); run = false; e.currentTarget.setAttribute('aria-pressed', false); return; }
    if (run) kick();
  };
  M.$('gt-clr').onclick = reset;
  M.range('gt-r', (v, out) => { R = v; out.textContent = v; reset(); });
  M.visible(cv, v => { vis = v; if (v && (balls.length || pending || run)) kick(); });
  M.watch(cv.parentElement, draw);
  M.onTheme(draw);
  reset();
  // 开场时已有一批落下的小球
  for (let i = 0; i < 300; i++) land(sample().reduce((a, c) => a + c, 0));
  stats(); draw();
});

M.safe('d-bayes', () => {
  const grid = M.$('by-grid');
  grid.innerHTML = '<i></i>'.repeat(1000);
  const cells = grid.children;
  const upd = () => {
    const base = +M.$('by-base').value / 1000, sens = +M.$('by-sens').value / 100, fpr = +M.$('by-fpr').value / 1000;
    document.querySelector('output[for="by-base"]').textContent = M.pct(base, base < 0.01 ? 1 : 1).replace('.0%', '%');
    document.querySelector('output[for="by-sens"]').textContent = Math.round(sens * 100) + '%';
    document.querySelector('output[for="by-fpr"]').textContent = M.pct(fpr).replace('.0%', '%');
    const C = Math.round(1000 * base), TP = Math.round(C * sens), FN = C - TP, FP = Math.round((1000 - C) * fpr), TN = 1000 - C - FP;
    for (let i = 0; i < 1000; i++) cells[i].className = i < TP ? 'tp' : i < C ? 'fn' : i < C + FP ? 'fp' : '';
    const post = sens * base / (sens * base + fpr * (1 - base));
    M.$('by-post').textContent = Number.isFinite(post) ? M.pct(post) : '—';
    M.$('by-keys').innerHTML = `
      <li><span class="lg tp"></span>作弊且报警：${TP} 个</li>
      <li><span class="lg fp"></span>正常却被误报：${FP} 个</li>
      <li><span class="lg fn"></span>作弊但漏掉：${FN} 个</li>
      <li><span class="lg"></span>正常且没报警：${TN} 个</li>
      <li><b>报警一共 ${TP + FP} 个，其中真作弊 ${TP} 个</b></li>`;
  };
  ['by-base', 'by-sens', 'by-fpr'].forEach(id => M.$(id).addEventListener('input', upd));
  upd();
});

M.safe('d-ab', () => {
  const svg = M.$('ab-svg');
  const NS = [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];
  let hist = [], lastR = null;
  const erf = x => { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; };
  const Phi = z => 0.5 * (1 + erf(z / Math.SQRT2));
  const binom = (n, p) => {
    const v = n * p * (1 - p);
    if (v > 25) return M.clamp(Math.round(n * p + Math.sqrt(v) * M.gauss()), 0, n);
    let k = 0; for (let i = 0; i < n; i++) if (Math.random() < p) k++; return k;
  };
  const cfg = () => ({ pa: +M.$('ab-a').value / 1000, pb: +M.$('ab-b').value / 1000, n: NS[+M.$('ab-n').value] });
  const once = () => {
    const { pa, pb, n } = cfg();
    const ka = binom(n, pa), kb = binom(n, pb), ra = ka / n, rb = kb / n;
    const pp = (ka + kb) / (2 * n), se = Math.sqrt(pp * (1 - pp) * 2 / n);
    const z = se > 0 ? (rb - ra) / se : 0, pv = se > 0 ? 2 * (1 - Phi(Math.abs(z))) : 1;
    return { n, ra, rb, pv, sig: pv < 0.05 };
  };
  const draw = () => {
    const { pa, pb, n } = cfg();
    const [w, h] = M.svgSize(svg, 176);
    const ci = r => 1.96 * Math.sqrt(Math.max(r * (1 - r), 1e-9) / n);
    let hiV = Math.max(pa, pb) * 1.35 + 0.02;
    if (lastR) hiV = Math.max(hiV, lastR.ra + ci(lastR.ra), lastR.rb + ci(lastR.rb));
    let loV = Math.max(0, Math.min(pa, pb) * 0.6 - 0.02);
    if (lastR) loV = Math.max(0, Math.min(loV, lastR.ra - ci(lastR.ra), lastR.rb - ci(lastR.rb)));
    const X = M.lin(loV, hiV, 88, w - 16);
    let s = '';
    const ticks = 5;
    for (let i = 0; i <= ticks; i++) { const v = loV + (hiV - loV) * i / ticks; s += `<line x1="${X(v)}" y1="20" x2="${X(v)}" y2="${h - 30}" class="s-rule" stroke-width=".6"/><text x="${X(v)}" y="${h - 10}" text-anchor="middle" class="tm">${(v * 100).toFixed(1)}%</text>`; }
    const row = (y, lab, p, r, cls) => {
      let t = `<text x="8" y="${y + 5}" class="tb ${cls === 's-red' ? 'tr' : 'ts'}">${lab}</text>`;
      t += `<line x1="${X(p)}" y1="${y - 18}" x2="${X(p)}" y2="${y + 18}" class="s-ink" stroke-width="1.5" stroke-dasharray="3 3"/>`;
      if (r != null) {
        const e = ci(r);
        t += `<line x1="${X(r - e)}" y1="${y}" x2="${X(r + e)}" y2="${y}" class="${cls}" stroke-width="3"/>`;
        t += `<line x1="${X(r - e)}" y1="${y - 8}" x2="${X(r - e)}" y2="${y + 8}" class="${cls}" stroke-width="3"/><line x1="${X(r + e)}" y1="${y - 8}" x2="${X(r + e)}" y2="${y + 8}" class="${cls}" stroke-width="3"/>`;
        t += `<circle cx="${X(r)}" cy="${y}" r="6" class="${cls === 's-red' ? 'f-red' : 'f-slate'}"/>`;
        t += `<text x="${X(r)}" y="${y - 13}" text-anchor="middle" class="tb">${(r * 100).toFixed(2)}%</text>`;
      }
      return t;
    };
    s += row(58, 'A 旧版', pa, lastR && lastR.ra, 's-slate');
    s += row(116, 'B 新版', pb, lastR && lastR.rb, 's-red');
    s += `<text x="${w - 16}" y="14" text-anchor="end" class="tm">虚线 = 真实转化率</text>`;
    svg.innerHTML = s;
    M.$('ab-p').textContent = lastR ? (lastR.pv < 0.0001 ? '< 0.0001' : lastR.pv.toFixed(4)) : '—';
    M.$('ab-v').textContent = lastR ? (lastR.sig ? '差异显著' : '看不出差异') : '—';
    M.$('ab-v').style.color = lastR && lastR.sig ? 'var(--red)' : '';
    M.$('ab-hist').innerHTML = hist.map(s => `<i class="${s ? 's' : ''}"></i>`).join('');
    M.$('ab-rate').textContent = hist.length ? `${hist.filter(Boolean).length} / ${hist.length}` : '—';
  };
  const push = r => { hist.push(r.sig); if (hist.length > 100) hist.shift(); lastR = r; };
  M.$('ab-1').onclick = () => { push(once()); draw(); };
  M.$('ab-100').onclick = () => { for (let i = 0; i < 100; i++) push(once()); draw(); };
  M.$('ab-clr').onclick = () => { hist = []; lastR = null; draw(); };
  const onCfg = () => {
    const { pa, pb, n } = cfg();
    document.querySelector('output[for="ab-a"]').textContent = M.pct(pa).replace('.0%', '%');
    document.querySelector('output[for="ab-b"]').textContent = M.pct(pb).replace('.0%', '%');
    document.querySelector('output[for="ab-n"]').textContent = M.fmt(n, 0);
    hist = []; lastR = null; draw();
  };
  ['ab-a', 'ab-b', 'ab-n'].forEach(id => M.$(id).addEventListener('input', onCfg));
  M.watch(svg.parentElement, draw);
  onCfg();
  for (let i = 0; i < 20; i++) push(once());
  draw();
});

M.safe('d-queue', () => {
  const cv = M.$('qu-cv'), chart = M.$('qu-chart');
  const mu = 10;
  let lam = 7, t = 0, nextA = 0, q = [], srv = null, exits = [], cnt = 0, sumW = 0, area = 0, lastE = 0, t0 = 0, raf = 0, lastT = 0, vis = false;
  const ex = r => -Math.log(1 - Math.random()) / r;
  const inSys = () => q.length + (srv ? 1 : 0);
  const start = () => { if (!srv && q.length) { const arr = q.shift(); srv = { arr, st: t, end: t + ex(mu) }; } };
  const resetStats = () => { cnt = 0; sumW = 0; area = 0; t0 = t; lastE = t; };
  const advance = T => {
    let guard = 0;
    while (guard++ < 10000) {
      const ne = Math.min(nextA, srv ? srv.end : Infinity);
      if (ne > T) break;
      area += (ne - lastE) * inSys(); lastE = ne; t = ne;
      if (srv && srv.end === ne) { cnt++; sumW += t - srv.arr; exits.push(t); srv = null; start(); }
      else { if (q.length < 400) q.push(t); nextA = t + ex(lam); start(); }
    }
    area += (T - lastE) * inSys(); lastE = T; t = T;
    exits = exits.filter(e => t - e < 0.5);
  };
  const drawSim = () => {
    const [ctx, w, H] = M.canvas(cv, 150);
    const ink = M.col('--ink'), red = M.col('--red'), slate = M.col('--slate'), mute = M.col('--mute'), card = M.col('--card'), rs = M.col('--rs');
    const font = getComputedStyle(document.body).fontFamily;
    ctx.clearRect(0, 0, w, H);
    const sx = w - 110, sy = 40, sw = 80, sh = 64, cy = sy + sh / 2;
    ctx.fillStyle = card; ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.fillRect(sx, sy, sw, sh); ctx.strokeRect(sx, sy, sw, sh);
    ctx.fillStyle = ink; ctx.font = `600 14px ${font}`; ctx.textAlign = 'center'; ctx.fillText('服务器', sx + sw / 2, sy - 10);
    if (srv) {
      const p = M.clamp((t - srv.st) / (srv.end - srv.st), 0, 1);
      ctx.fillStyle = rs; ctx.fillRect(sx + 4, sy + sh - 12, (sw - 8) * p, 8);
      ctx.fillStyle = red; ctx.beginPath(); ctx.arc(sx + sw / 2, cy - 4, 9, 0, 7); ctx.fill();
    }
    // 队列
    const gap = 13, maxShow = Math.floor((sx - 40) / gap);
    ctx.fillStyle = slate;
    for (let i = 0; i < Math.min(q.length, maxShow); i++) { ctx.beginPath(); ctx.arc(sx - 16 - i * gap, cy, 5, 0, 7); ctx.fill(); }
    ctx.fillStyle = mute; ctx.font = `13px ${font}`; ctx.textAlign = 'left';
    ctx.fillText(`排队 ${q.length} 个${q.length > maxShow ? '（太长，画不下）' : ''}`, 12, H - 14);
    ctx.textAlign = 'right'; ctx.fillText('完成 →', w - 8, H - 14);
    // 离开的请求
    if (!M.RM()) { ctx.fillStyle = red; exits.forEach(e => { const k = (t - e) / 0.5; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(sx + sw + 6 + k * 30, cy, 5, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1; }
    // 读数
    const el = t - t0;
    if (cnt >= 30) { M.$('qu-mw').textContent = Math.round(sumW / cnt * 1000) + ' 毫秒'; M.$('qu-mw-l').textContent = `模拟实测平均耗时（${cnt} 个请求）`; }
    else { M.$('qu-mw').textContent = '统计中…'; M.$('qu-mw-l').textContent = '模拟实测平均耗时'; }
    if (el > 0 && cnt >= 30) M.$('qu-mw-l').textContent += `，实测 L ≈ ${(area / el).toFixed(1)}`;
  };
  const drawChart = () => {
    const [w, h] = M.svgSize(chart, 210);
    const X = M.lin(0, 1, 50, w - 14), Y = M.lin(0, 2000, h - 30, 14);
    let s = '';
    for (const v of [0, 500, 1000, 1500, 2000]) s += `<line x1="50" y1="${Y(v)}" x2="${w - 14}" y2="${Y(v)}" class="s-rule" stroke-width=".6"/><text x="44" y="${Y(v) + 4}" text-anchor="end" class="tm">${v}</text>`;
    for (const r of [0, 0.25, 0.5, 0.75, 1]) s += `<text x="${X(r)}" y="${h - 10}" text-anchor="${r === 1 ? 'end' : 'middle'}" class="tm">${r * 100}%</text>`;
    const pts = []; for (let i = 0; i <= 200; i++) { const r = 0.95 * i / 200; pts.push([X(r), Y(1000 / (mu * (1 - r)))]); }
    s += `<path d="${M.poly(pts)}" class="f-no s-ink" stroke-width="2.2"/>`;
    const rho = lam / mu, W = 1000 / (mu - lam), yv = Math.min(W, 2000);
    s += `<line x1="${X(rho)}" y1="${Y(0)}" x2="${X(rho)}" y2="${Y(yv)}" class="s-red" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    s += `<circle cx="${X(rho)}" cy="${Y(yv)}" r="6" class="f-red"/>`;
    s += `<text x="${M.clamp(X(rho) - 10, 60, w - 14)}" y="${Math.max(30, Y(yv) - 12)}" text-anchor="end" class="tr tb">${W > 2000 ? '超出图表：' : ''}${Math.round(W)} 毫秒</text>`;
    s += `<text x="56" y="28" class="tm">平均耗时（毫秒）</text><text x="${w - 14}" y="${h - 26}" text-anchor="end" class="tm">利用率 ρ</text>`;
    chart.innerHTML = s;
  };
  const readout = () => {
    const rho = lam / mu, W = 1 / (mu - lam);
    M.$('qu-rho').textContent = M.pct(rho, 0);
    M.$('qu-w').textContent = Math.round(W * 1000) + ' 毫秒';
    M.$('qu-L').textContent = (lam * W).toFixed(1) + ' 个';
  };
  const tick = now => {
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000); lastT = now;
    advance(t + dt);
    drawSim();
    raf = vis ? requestAnimationFrame(tick) : 0;
    if (!raf) lastT = 0;
  };
  const kick = () => { if (!raf && vis) raf = requestAnimationFrame(tick); };
  M.range('qu-l', (v, out) => { lam = v / 10; out.textContent = lam.toFixed(1); nextA = t + ex(lam); resetStats(); readout(); drawChart(); });
  M.$('qu-reset').onclick = () => { q = []; srv = null; exits = []; nextA = t + ex(lam); resetStats(); drawSim(); };
  M.visible(cv, v => { vis = v; if (v) kick(); });
  M.watch(cv.parentElement, () => { drawSim(); drawChart(); });
  M.onTheme(drawSim);
  nextA = ex(lam); readout(); drawChart();
  advance(20); resetStats(); drawSim();
});
