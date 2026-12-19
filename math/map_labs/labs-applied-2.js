/* 实验室：应用数学（二）—— 概率统计 · 金融数学 · 最优化 · 计算机科学 · 机器学习 · 密码学 */
(() => {
  // 与 core.js 调色板一致的十六进制色（用于 steps / insight 文字里的同色呼应）
  const HX = {
    sky: '#38bdf8', blue: '#60a5fa', cyan: '#22d3ee', teal: '#2dd4bf', emerald: '#34d399', lime: '#a3e635',
    amber: '#fbbf24', orange: '#fb923c', rose: '#fb7185', pink: '#f472b6', violet: '#a78bfa', muted: '#94a3b8'
  };
  const B = (c, s) => `<b style="color:${HX[c] || c}">${s}</b>`;
  const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
  const sup = n => String(n).split('').map(ch => SUP[ch] || ch).join('');
  /** 大数显示：小于 1e6 用小数，否则写成 a×10ⁿ */
  const fmtBig = (v, d = 4) => {
    if (!Number.isFinite(v)) return '—';
    if (Math.abs(v) < 1e6) return v.toFixed(d);
    const e = Math.floor(Math.log10(Math.abs(v)));
    return `${(v / Math.pow(10, e)).toFixed(2)}×10${sup(e)}`;
  };
  /** 整数加千分位逗号，方便读长数字 */
  const group = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const niceCeil = (v, api) => { const s = api.niceStep(v, 5); return Math.ceil(v / s) * s; };

  /* ======================================================================
   * 1. 概率论与统计学（probability）：高尔顿钉板 · 贝叶斯医学检测
   * ==================================================================== */
  function binomPMF(n, p) {
    const out = [];
    let c = 1;   // C(n,k)
    for (let k = 0; k <= n; k++) {
      out.push(c * Math.pow(p, k) * Math.pow(1 - p, n - k));
      c = c * (n - k) / (k + 1);
    }
    return out;
  }
  const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = c * (n - k + i) / i; return Math.round(c); };
  const normPDF = (x, mu, s) => Math.exp(-((x - mu) * (x - mu)) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
  const GAL_SPEED = [2, 3, 4.5, 6.5, 9, 12, 16, 22, 30, 40];   // 每秒下落的“排数”

  function galton(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.gal) S.gal = { n: 10, p: 0.5, counts: null, N: 0, sum: 0, sum2: 0, auto: true, speed: 5 };
    const G = S.gal;
    const balls = [];
    const MAXB = 90;
    let spawnAcc = 0, hoverK = -1;
    const compact = W < 520;

    function clearAll() {
      G.counts = new Array(G.n + 1).fill(0);
      G.N = 0; G.sum = 0; G.sum2 = 0;
      balls.length = 0;
    }
    if (!G.counts || G.counts.length !== G.n + 1) clearAll();
    const addResult = k => { G.counts[k]++; G.N++; G.sum += k; G.sum2 += k * k; };
    const sampleK = () => { let k = 0; for (let i = 0; i < G.n; i++) if (Math.random() < G.p) k++; return k; };
    function spawn() {
      if (balls.length >= MAXB) return;
      const rs = [0];   // rs[i] = 前 i 排里向右弹的次数
      for (let i = 0; i < G.n; i++) rs.push(rs[i] + (Math.random() < G.p ? 1 : 0));
      balls.push({ rs, tau: 0, fall: 0, ty: 0 });
    }

    api.slider({ label: '钉子排数 n', min: 4, max: 16, step: 1, value: G.n, onInput: v => { G.n = v; clearAll(); } });
    api.slider({ label: '向右概率 p', min: 0.05, max: 0.95, step: 0.05, value: G.p, onInput: v => { G.p = v; clearAll(); } });
    api.slider({ label: '速度', min: 1, max: 10, step: 1, value: G.speed, format: v => '×' + v, onInput: v => { G.speed = v; } });
    api.toggle({ label: '自动落球', value: G.auto, onChange: v => { G.auto = v; } });
    api.button('+1', () => spawn());
    api.button('+100（瞬间）', () => { for (let i = 0; i < 100; i++) addResult(sampleK()); }, { primary: true });
    api.button('+1000', () => { for (let i = 0; i < 1000; i++) addResult(sampleK()); });
    api.button('清空', () => clearAll());

    // —— 布局（随 n 变化）
    const T0 = compact ? 30 : 32, LAB = 16;
    function lay() {
      const n = G.n;
      const dx = Math.min((W - 20) / (n + 1), 46);
      const pegTop = T0, pegBot = T0 + (H - T0 - LAB) * 0.46;
      const dy = (pegBot - pegTop) / n;
      const pr = api.clamp(Math.min(dx * 0.08, dy * 0.14), 1.2, 3);
      const br = api.clamp(Math.min(dx * 0.2, dy * 0.3), 2, 5);
      const yb0 = pegBot + 10, yb1 = H - LAB - 4;
      return { n, dx, dy, pr, br, cx: W / 2, pegTop, pegBot, yb0, yb1 };
    }
    const pegY = (Lo, i) => Lo.pegTop + (i + 0.6) * Lo.dy;
    const nodeY = (Lo, i) => Lo.pegTop + (i + 0.6) * Lo.dy - Lo.pr - Lo.br;
    const nodeX = (Lo, i, r) => Lo.cx + (r - i / 2) * Lo.dx;
    const binX = (Lo, k) => Lo.cx + (k - Lo.n / 2) * Lo.dx;

    api.pointer({
      down(p) {
        const Lo = lay();
        if (p.y < Lo.pegBot + 4) spawn();
      },
      move(p) {
        const Lo = lay();
        if (p.y >= Lo.yb0 - 6) {
          const k = Math.round((p.x - Lo.cx) / Lo.dx + Lo.n / 2);
          hoverK = k >= 0 && k <= Lo.n && Math.abs(p.x - binX(Lo, k)) <= Lo.dx / 2 ? k : -1;
        } else hoverK = -1;
        api.setCursor(p.y < Lo.pegBot + 4 ? 'pointer' : 'default');
      },
      leave() { hoverK = -1; }
    });

    api.frame(dt => {
      const Lo = lay();
      const { n, dx, dy, pr, br, cx, pegTop, pegBot, yb0, yb1 } = Lo;
      const pmf = binomPMF(n, G.p);
      const mu = n * G.p, sig = Math.sqrt(n * G.p * (1 - G.p));
      const maxP = Math.max(...pmf);
      const maxC = Math.max(...G.counts);
      const denom = Math.max(maxC, G.N * maxP, 8) * 1.08;
      const scale = (yb1 - yb0 - 4) / denom;

      // —— 推进小球
      const lv = GAL_SPEED[G.speed - 1];
      if (G.auto) {
        spawnAcc += dt * lv * 1.1;
        while (spawnAcc >= 1) { spawnAcc -= 1; spawn(); }
      }
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        const before = b.tau;
        b.tau += dt * lv;
        if (before < n && b.tau >= n) {   // 刚离开最后一排：确定落点高度
          const k = b.rs[n];
          b.ty = yb1 - G.counts[k] * scale - br;
          b.fall = Math.max(0.5, (b.ty - nodeY(Lo, n)) / dy * 0.45);
        }
        if (b.tau >= n + b.fall && b.tau >= n) { addResult(b.rs[n]); balls.splice(i, 1); }
      }

      g.clear();
      // 标题
      g.text(`n = ${n} 排钉子 · 每次向右的概率 p = ${api.fmt(G.p, 2)}`, 10, 14, { size: compact ? 11 : 12, color: C.muted });
      if (!compact) {
        g.rect(W - 262, 8, 10, 10, { fill: api.alpha(C.sky, 0.7) });
        g.text('实际次数', W - 248, 14, { size: 11, color: C.sky });
        g.dot(W - 186, 14, 3.5, C.amber);
        g.text('二项分布理论', W - 178, 14, { size: 11, color: C.amber });
        g.line(W - 96, 14, W - 80, 14, { color: C.rose, width: 2 });
        g.text('正态近似', W - 76, 14, { size: 11, color: C.rose });
      }
      // 漏斗
      g.line(cx - 14, pegTop - 14, cx - 4, nodeY(Lo, 0) - 2, { color: C.dim, width: 1.5 });
      g.line(cx + 14, pegTop - 14, cx + 4, nodeY(Lo, 0) - 2, { color: C.dim, width: 1.5 });
      // 钉子
      for (let i = 0; i < n; i++) {
        for (let j = 0; j <= i; j++) g.circle(nodeX(Lo, i, j), pegY(Lo, i), pr, { fill: '#94a3b8' });
      }
      // 槽与直方图
      for (let k = 0; k <= n + 1; k++) {
        const x = binX(Lo, k) - dx / 2;
        g.line(x, yb0, x, yb1, { color: C.faint, width: 1 });
      }
      g.line(binX(Lo, 0) - dx / 2, yb1, binX(Lo, n) + dx / 2, yb1, { color: C.axis, width: 1.2 });
      for (let k = 0; k <= n; k++) {
        const h = G.counts[k] * scale;
        if (h > 0) g.rect(binX(Lo, k) - dx / 2 + 1.5, yb1 - h, dx - 3, h, { fill: api.alpha(C.sky, k === hoverK ? 0.95 : 0.7) });
        if (dx >= 15 || k % 2 === 0) g.text(String(k), binX(Lo, k), yb1 + 10, { size: 10, color: k === hoverK ? C.text : C.dim, align: 'center', mono: true });
      }
      if (G.N > 0) {
        // 正态近似曲线：N·φ(x)，x 以“格”为单位（每格宽 1）
        const pts = [];
        for (let x = -0.5; x <= n + 0.5 + 1e-9; x += 0.05) pts.push([binX(Lo, x), yb1 - G.N * normPDF(x, mu, sig) * scale]);
        g.ctx.save();
        g.ctx.beginPath(); g.ctx.rect(0, yb0 - 6, W, yb1 - yb0 + 6); g.ctx.clip();
        g.polyline(pts, { color: C.rose, width: 2 });
        g.ctx.restore();
        // 二项分布理论值
        for (let k = 0; k <= n; k++) {
          const y = yb1 - G.N * pmf[k] * scale;
          if (y < yb0 - 4) continue;
          g.line(binX(Lo, k) - dx * 0.32, y, binX(Lo, k) + dx * 0.32, y, { color: C.amber, width: 1.5, alpha: 0.8 });
          g.dot(binX(Lo, k), y, Math.min(3.5, dx * 0.15), C.amber);
        }
        // 均值标记：理论 np（黄虚线）与样本均值（绿三角）
        g.line(binX(Lo, mu), yb0 - 4, binX(Lo, mu), yb1, { color: C.amber, width: 1, dash: [4, 4], alpha: 0.7 });
        const mean = G.sum / G.N, mx = binX(Lo, mean);
        g.poly([[mx, yb0 - 1], [mx - 5, yb0 - 9], [mx + 5, yb0 - 9]], { fill: C.emerald });
      } else {
        g.text(G.auto ? '小球正在下落…' : '点 +1 / +100 或点击钉板投球', cx, (yb0 + yb1) / 2, { size: 12, color: C.dim, align: 'center' });
      }
      // 在途小球
      for (const b of balls) {
        let x, y;
        if (b.tau < n) {
          const i = Math.floor(b.tau), s = b.tau - i;
          const x0 = nodeX(Lo, i, b.rs[i]), x1 = nodeX(Lo, i + 1, b.rs[i + 1]);
          x = x0 + (x1 - x0) * (1 - Math.cos(Math.PI * s)) / 2;
          y = nodeY(Lo, i) + (nodeY(Lo, i + 1) - nodeY(Lo, i)) * s * s - dy * 0.22 * Math.sin(Math.PI * s);
        } else {
          const s = api.clamp((b.tau - n) / b.fall, 0, 1);
          x = nodeX(Lo, n, b.rs[n]);
          y = nodeY(Lo, n) + (b.ty - nodeY(Lo, n)) * s * s;
        }
        g.circle(x, y, br, { fill: C.amber, stroke: '#fff7', width: 1 });
      }
      // 悬停提示
      if (hoverK >= 0 && hoverK <= n) {
        const k = hoverK, bx = binX(Lo, k);
        const lines = [`第 ${k} 格：${n} 次里向右 ${k} 次`, `实际 ${G.counts[k]} 个 · 理论 ≈ ${api.fmt(G.N * pmf[k], 1)} 个`, `能到这里的路径：C(${n},${k}) = ${choose(n, k)} 条`];
        const tw = Math.max(...lines.map(s => g.measure(s, { size: 11 }))) + 14;
        const tx = api.clamp(bx - tw / 2, 4, W - tw - 4), ty = yb0 - 4;
        g.rect(tx, ty, tw, 52, { fill: 'rgba(15,23,42,0.94)', stroke: C.faint, radius: 6 });
        lines.forEach((s, i) => g.text(s, tx + 7, ty + 10 + i * 16, { size: 11, color: i === 0 ? C.text : i === 1 ? C.sky : C.amber }));
      }

      // —— 读数
      const N = G.N, mean = N ? G.sum / N : NaN;
      const sd = N >= 2 ? Math.sqrt(Math.max(0, (G.sum2 - N * mean * mean) / (N - 1))) : NaN;
      api.readout([
        { k: '球数', v: String(N), c: C.sky },
        { k: '样本均值', v: N ? api.fmt(mean, 2) : '—', c: C.emerald },
        { k: '理论 np', v: api.trim(mu, 2), c: C.amber },
        { k: '样本标准差', v: N >= 2 ? api.fmt(sd, 2) : '—', c: C.emerald },
        { k: '理论 σ = √(np(1−p))', v: api.fmt(sig, 2), c: C.rose }
      ]);

      // —— 发现
      const half = Math.abs(G.p - 0.5) < 1e-6;
      if (N < 25) {
        api.insight(`每个小球在每一排钉子上都像<b>抛一次硬币</b>：以概率 p 向右、1−p 向左。落进第 k 格 ⇔ ${n} 次里<b>恰好向右 k 次</b>，概率是 C(${n},k)·pᵏ(1−p)${sup(n)}⁻ᵏ（二项分布）。`);
      } else if (!half) {
        api.insight(`p = ${api.fmt(G.p, 2)}：每一排都更容易往${G.p > 0.5 ? '右' : '左'}弹，平均向右 <b>np = ${api.trim(mu, 2)}</b> 次，所以整个“钟”的中心移到了第 ${api.trim(mu, 2)} 格附近${N >= 200 ? `（样本均值 ${api.fmt(mean, 2)}）` : ''}。宽度 σ = √(np(1−p)) = ${api.fmt(sig, 2)} 也比 p = 0.5 时窄。`, N >= 200 && Math.abs(mean - mu) < 0.3 ? 'good' : 'info');
      } else if (N >= 500) {
        api.insight(`${N} 个球后，${B('sky', '直方图')}已经紧贴${B('amber', '二项分布理论值')}和${B('rose', '正态钟形曲线')}。单个小球完全不可预测，但大量小球合起来却极有规律——许多独立小随机量（每次 ±½ 格）相加近似正态分布，这就是<b>中心极限定理</b>。`, 'good');
      } else {
        const mid = Math.floor(n / 2);
        api.insight(`为什么中间的球最多？到第 k 格的每条路径概率都一样（p = 0.5 时都是 (½)${sup(n)}），但路径<b>条数</b>不同：到第 ${mid} 格有 C(${n},${mid}) = ${choose(n, mid)} 条，到最边上只有 1 条。把鼠标移到某个槽上看看。`);
      }

      // —— 任务
      if (N >= 500) api.complete('g500');
      if (Math.abs(G.p - 0.7) < 1e-6 && N >= 200 && Math.abs(mean - mu) < 0.3) api.complete('p07');
      if (N >= 1000 && Math.abs(mean - mu) < 0.1) api.complete('lln');
    });
  }

  function bayes(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.bay) S.bay = { prev: 2, sens: 90, spec: 95 };
    const Bs = S.bay;
    api.slider({ label: '患病率', min: 0.1, max: 20, step: 0.1, value: Bs.prev, unit: '%', onInput: v => { Bs.prev = v; } });
    api.slider({ label: '灵敏度', min: 50, max: 100, step: 0.5, value: Bs.sens, unit: '%', onInput: v => { Bs.sens = v; } });
    api.slider({ label: '特异度', min: 50, max: 100, step: 0.5, value: Bs.spec, unit: '%', onInput: v => { Bs.spec = v; } });
    api.note('灵敏度 = 病人被查出阳性的概率；特异度 = 健康人被正确判为阴性的概率。方格按 1000 人的<b>期望人数</b>（四舍五入）画出。');

    const compact = W < 520;
    const cols = compact ? 50 : 40, rows = compact ? 20 : 25;
    const gx = 12, gy = 28;
    const gwMax = compact ? W - 24 : W * 0.56;
    const ghMax = compact ? (H - gy) * 0.46 : H - gy - 12;
    const cell = Math.max(3, Math.floor(Math.min(gwMax / cols, ghMax / rows)));
    const gw = cell * cols, gh = cell * rows;
    const px = compact ? 12 : gx + gw + 22, py = compact ? gy + gh + 12 : gy;
    const pw = compact ? W - 24 : W - px - 12;
    const CAT = [
      { key: 'TP', name: '真阳', desc: '患病，检测阳性', color: C.rose },
      { key: 'FN', name: '假阴', desc: '患病，却被漏检', color: C.violet },
      { key: 'FP', name: '假阳', desc: '健康，却被误报阳性', color: C.amber },
      { key: 'TN', name: '真阴', desc: '健康，检测阴性', color: '#334155' }
    ];
    let hover = -1;
    api.pointer({
      move(p) {
        const c = Math.floor((p.x - gx) / cell), r = Math.floor((p.y - gy) / cell);
        hover = c >= 0 && c < cols && r >= 0 && r < rows ? r * cols + c : -1;
      },
      leave() { hover = -1; }
    });

    api.frame(() => {
      const prev = Bs.prev / 100, sens = Bs.sens / 100, spec = Bs.spec / 100;
      const sick = Math.round(1000 * prev), healthy = 1000 - sick;
      const TP = Math.round(sick * sens), FN = sick - TP;
      const FP = Math.round(healthy * (1 - spec)), TN = healthy - FP;
      const cnt = [TP, FN, FP, TN];
      const exact = sens * prev / (sens * prev + (1 - spec) * (1 - prev));
      const pos = TP + FP;
      const catOf = idx => (idx < TP ? 0 : idx < TP + FN ? 1 : idx < TP + FN + FP ? 2 : 3);

      g.clear();
      g.text(`1000 人：患病 ${sick} 人，健康 ${healthy} 人`, gx, 14, { size: compact ? 11 : 12, color: C.muted });
      // 1000 个小人（按类别排队：真阳 → 假阴 → 假阳 → 真阴）
      const ctx = g.ctx, gap = cell >= 6 ? 1 : 0.5;
      let start = 0;
      cnt.forEach((m, ci) => {
        ctx.fillStyle = CAT[ci].color;
        for (let i = start; i < start + m; i++) {
          const r = Math.floor(i / cols), c = i % cols;
          ctx.fillRect(gx + c * cell, gy + r * cell, cell - gap, cell - gap);
        }
        start += m;
      });
      if (hover >= 0) {
        const r = Math.floor(hover / cols), c = hover % cols, ci = catOf(hover);
        g.rect(gx + c * cell - 1.5, gy + r * cell - 1.5, cell + 2, cell + 2, { stroke: '#fff', width: 1.5 });
        const s = `${CAT[ci].name}：${CAT[ci].desc}`;
        const tw = g.measure(s, { size: 11 }) + 12;
        const tx = api.clamp(gx + c * cell - tw / 2, 4, W - tw - 4), ty = gy + r * cell + (r > rows / 2 ? -26 : cell + 6);
        g.rect(tx, ty, tw, 20, { fill: 'rgba(15,23,42,0.95)', stroke: CAT[ci].color, radius: 5 });
        g.text(s, tx + 6, ty + 10, { size: 11, color: C.text });
      }

      // —— 右侧（或下方）面板：只看检测阳性的人
      const pct = api.fmt(exact * 100, 1);
      if (!compact) {
        let y = py + 6;
        g.text(`检测为阳性的人：${pos} 人`, px, y, { size: 13, weight: 700, color: C.text });
        y += 22;
        const barW = pw, tpW = pos ? barW * TP / pos : 0;
        g.rect(px, y, barW, 18, { fill: C.faint, radius: 4 });
        if (TP) g.rect(px, y, tpW, 18, { fill: C.rose, radius: 4 });
        if (FP) g.rect(px + tpW, y, barW - tpW, 18, { fill: C.amber, radius: 4 });
        y += 34;
        g.rect(px, y - 6, 11, 11, { fill: C.rose });
        g.text(`真阳（真的患病）${TP} 人`, px + 18, y, { size: 12, color: C.rose });
        y += 20;
        g.rect(px, y - 6, 11, 11, { fill: C.amber });
        g.text(`假阳（其实健康）${FP} 人`, px + 18, y, { size: 12, color: C.amber });
        y += 28;
        g.text('P(患病 | 阳性) = 真阳 ÷ 全部阳性', px, y, { size: 12, color: C.muted });
        y += 20;
        g.text(pos ? `= ${TP} ÷ ${pos} ≈ ${api.fmt(TP / pos * 100, 1)}%` : '= 0 ÷ 0（没有阳性）', px, y, { size: 13, color: C.text, mono: true });
        y += 30;
        g.text(`精确值 ${pct}%`, px, y, { size: 22, weight: 800, color: C.emerald });
        y += 24;
        g.text('（贝叶斯公式，不受四舍五入影响）', px, y, { size: 10, color: C.dim });
        y += 26;
        g.rect(px, y - 6, 11, 11, { fill: C.violet });
        g.text(`假阴（漏检的病人）${FN} 人`, px + 18, y, { size: 11, color: C.violet });
        y += 18;
        g.rect(px, y - 6, 11, 11, { fill: '#334155', stroke: C.dim, width: 1 });
        g.text(`真阴 ${TN} 人`, px + 18, y, { size: 11, color: C.muted });
      } else {
        let y = py + 6;
        const colW = pw / 2;
        CAT.forEach((ct, i) => {
          const x = px + (i % 2) * colW, yy = y + Math.floor(i / 2) * 17;
          g.rect(x, yy - 5, 10, 10, { fill: ct.color, stroke: i === 3 ? C.dim : null, width: 1 });
          g.text(`${ct.name} ${cnt[i]} 人`, x + 15, yy, { size: 11, color: i === 3 ? C.muted : ct.color });
        });
        y += 40;
        g.text(`阳性 ${pos} 人：`, px, y, { size: 11, color: C.text });
        const bx = px + 76, barW = pw - 76, tpW = pos ? barW * TP / pos : 0;
        g.rect(bx, y - 7, barW, 14, { fill: C.faint, radius: 3 });
        if (TP) g.rect(bx, y - 7, tpW, 14, { fill: C.rose, radius: 3 });
        if (FP) g.rect(bx + tpW, y - 7, barW - tpW, 14, { fill: C.amber, radius: 3 });
        y += 22;
        g.text(pos ? `P(患病|阳性) = ${TP}/${pos} ≈ ${api.fmt(TP / pos * 100, 1)}%` : 'P(患病|阳性)：没有阳性', px, y, { size: 12, color: C.text, mono: true });
        y += 22;
        g.text(`精确值 ${pct}%`, px, y, { size: 16, weight: 800, color: C.emerald });
      }

      api.readout([
        { k: '真阳', v: String(TP), c: C.rose },
        { k: '假阳', v: String(FP), c: C.amber },
        { k: '假阴', v: String(FN), c: C.violet },
        { k: '真阴', v: String(TN), c: C.muted },
        { k: 'P(患病|阳性)', v: pct + '%', c: C.emerald }
      ]);

      const formula = `P(病|阳) = ${api.trim(sens, 3)}×${api.trim(prev, 3)} ÷ (${api.trim(sens, 3)}×${api.trim(prev, 3)} + ${api.trim(1 - spec, 3)}×${api.trim(1 - prev, 3)}) = ${pct}%`;
      const is1 = Math.abs(Bs.prev - 1) < 1e-6 && Math.abs(Bs.sens - 99) < 1e-6 && Math.abs(Bs.spec - 99) < 1e-6;
      if (is1) {
        api.insight(`反直觉！检测准确率 99%，阳性者真正患病的概率却只有 <b>${pct}%</b>。1000 人里只有 10 个病人（几乎全被查出 ≈ 10 个${B('rose', '真阳')}），但 990 个健康人的 1% 被误报 ≈ 10 个${B('amber', '假阳')}——一半对一半。<br><span style="opacity:.8">${formula}</span>`, 'good');
      } else if (exact > 0.9) {
        api.insight(`阳性结果现在很可信（${pct}%）：要么病人本身就多（患病率高），要么误报极少（特异度高）。这也是医生让阳性者<b>复查</b>的原因：第一次阳性后，此人的“患病率”已从 ${api.trim(Bs.prev, 1)}% 升到 ${pct}%，第二次检测就可靠得多。<br><span style="opacity:.8">${formula}</span>`, 'good');
      } else if (exact < 0.5) {
        api.insight(`阳性的 ${pos} 人里真正患病的只有 ${TP} 人。原因是<b>基础比率</b>：健康人（${healthy}）远多于病人（${sick}），哪怕只有 ${api.trim(100 - Bs.spec, 1)}% 的健康人被误报，也有 ${FP} 个${B('amber', '假阳')}，比${B('rose', '真阳')}还多。<br><span style="opacity:.8">${formula}</span>`, 'warn');
      } else {
        api.insight(`贝叶斯公式：P(患病|阳性) = P(阳性|患病)·P(患病) ÷ P(阳性)。分子是${B('rose', '真阳')}的比例，分母是所有阳性（${B('rose', '真阳')} + ${B('amber', '假阳')}）的比例。<br><span style="opacity:.8">${formula}</span>`);
      }

      if (is1) api.complete('base');
      if (exact > 0.9) api.complete('ppv90');
    });
  }

  defineLab('probability', {
    title: '高尔顿钉板 · 贝叶斯检测实验台',
    intro: '概率论研究“随机中的规律”：单个小球往哪落完全不可预测，但成千上万个小球会堆出稳定的<b>钟形（正态）分布</b>。贝叶斯公式则告诉我们：看到证据（检测阳性）后，该如何<b>更新</b>对原因（是否患病）的判断——结果常常和直觉相反。',
    modes: [
      { id: 'galton', label: '高尔顿钉板' },
      { id: 'bayes', label: '贝叶斯·医学检测' }
    ],
    steps: {
      galton: [
        '小球自动下落；点「+100」「+1000」瞬间投很多球，或点击钉板区域投一个',
        `${B('sky', '蓝色柱')} = 实际落球数，${B('amber', '黄点')} = 二项分布理论值，${B('rose', '红线')} = 正态近似曲线`,
        '拖动「向右概率 p」，看钟形的中心移到 np 附近（改参数会清空重来）',
        '把鼠标移到底部某个槽上，看到达它的路径有多少条'
      ],
      bayes: [
        '拖动三个滑块：患病率、灵敏度、特异度',
        `每个小方格是一个人：${B('rose', '真阳')}、${B('violet', '假阴')}、${B('amber', '假阳')}、灰色 = 真阴`,
        `只看“检测阳性”的人：${B('rose', '红')}的占比就是 P(患病 | 阳性)`,
        '把患病率调低，看假阳性如何“淹没”真病人'
      ]
    },
    missions: [
      { id: 'g500', text: '让钉板上累计落下 500 个球，看它们堆成钟形' },
      { id: 'p07', text: '把 p 调到 0.7 并投 ≥ 200 个球，看分布中心移到约 0.7n（样本均值与 np 相差 < 0.3）' },
      { id: 'lln', text: '投 ≥ 1000 个球，让样本均值与理论值 np 相差小于 0.1' },
      { id: 'base', text: '在「贝叶斯」里设患病率 1%、灵敏度 99%、特异度 99%，发现阳性者真正患病的概率只有约 50%' },
      { id: 'ppv90', text: '调节参数，让 P(患病 | 阳性) 超过 90%' }
    ],
    setup(api) {
      if (api.mode === 'bayes') return bayes(api);
      return galton(api);
    }
  });

  /* ======================================================================
   * 2. 金融数学（finance）：复利与 e · 几何布朗运动
   * ==================================================================== */
  const NOPTS = [1, 2, 4, 12, 365, 0];   // 每年计息次数；0 表示连续复利
  const NCOL = { 1: HX.blue, 2: HX.cyan, 4: HX.teal, 12: HX.emerald, 365: HX.lime, 0: HX.amber };
  const NLAB = { 1: '每年 1 次', 2: '每半年', 4: '每季度', 12: '每月', 365: '每天', 0: '连续复利' };
  const finalAmt = (r, n, t) => (n ? Math.pow(1 + r / n, n * t) : Math.exp(r * t));
  const amtAt = (r, n, s) => (n ? Math.pow(1 + r / n, Math.floor(n * s + 1e-9)) : Math.exp(r * s));

  function compound(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.cmp) S.cmp = { r: 100, t: 1, n: 1 };
    const P = S.cmp;
    const compact = W < 520;
    api.slider({ label: '年利率 r', min: 1, max: 100, step: 1, value: P.r, unit: '%', onInput: v => { P.r = v; } });
    api.slider({ label: '年数 t', min: 1, max: 30, step: 1, value: P.t, unit: ' 年', onInput: v => { P.t = v; } });
    api.choice({
      label: '每年计息', value: P.n,
      options: NOPTS.map(v => ({ value: v, label: v ? String(v) + ' 次' : '连续' })),
      onChange: v => { P.n = v; }
    });

    const tableW = compact ? 0 : Math.min(200, W * 0.27);
    const left = 46, top = 22, right = compact ? 12 : tableW + 26, bottom = 30;
    const cw = W - left - right, ch = H - top - bottom;
    let cursor = null;   // 拖动查看的时间点（年）
    const inChart = p => p.x >= left && p.x <= left + cw && p.y >= top && p.y <= top + ch;
    api.pointer({
      down(p) { if (inChart(p)) cursor = api.clamp((p.x - left) / cw, 0, 1) * P.t; },
      move(p) {
        api.setCursor(inChart(p) ? 'crosshair' : 'default');
        if (p.down && inChart(p)) cursor = api.clamp((p.x - left) / cw, 0, 1) * P.t;
      },
      leave() { cursor = null; }
    });

    api.frame(() => {
      const r = P.r / 100, t = P.t, n = P.n;
      const vmax = Math.exp(r * t);
      const logY = vmax > 60;
      const ymax = logY ? Math.log10(vmax) * 1.06 : niceCeil(vmax * 1.08, api);
      const cs = g.coords({ xmin: 0, xmax: t, ymin: 0, ymax, left, top, width: cw, height: ch });
      const Yv = v => cs.Y(logY ? Math.log10(v) : v);
      g.clear();
      cs.grid(null, { xstep: api.niceStep(t, compact ? 4 : 6), ystep: logY ? Math.max(1, Math.round(api.niceStep(ymax, 5))) : api.niceStep(ymax, 5) });
      cs.axes({
        xstep: api.niceStep(t, compact ? 4 : 6), ystep: logY ? Math.max(1, Math.round(api.niceStep(ymax, 5))) : api.niceStep(ymax, 5),
        xfmt: v => api.trim(v, 2), yfmt: v => (logY ? (v <= 3 ? String(Math.pow(10, v)) : '10' + sup(v)) : api.trim(v, 2)),
        origin: false
      });
      g.text('年', left + cw - 2, top + ch - 10, { size: 11, color: C.muted, align: 'right' });
      g.text(logY ? '余额（对数刻度）' : '余额（本金 1）', left + 6, top - 10, { size: 11, color: C.muted });
      // 翻倍线 y = 2
      if (2 < (logY ? Math.pow(10, ymax) : ymax)) {
        g.line(left, Yv(2), left + cw, Yv(2), { color: C.dim, width: 1, dash: [5, 5] });
        g.text('翻倍 = 2', left + 6, Yv(2) - 8, { size: 10, color: C.dim });
      }
      // 各种计息频率的增长曲线（离散复利是阶梯：利息在每期末才入账）
      const order = NOPTS.filter(v => v !== n).concat([n]);
      cs.clip(() => {
        for (const m of order) {
          const sel = m === n, pts = [];
          if (m && m * t <= 700) {
            const per = 1 / m;
            let v = 1;
            pts.push([cs.X(0), Yv(1)]);
            for (let j = 1; j <= m * t; j++) {
              const s = Math.min(t, j * per);
              pts.push([cs.X(s), Yv(v)]);
              v = Math.pow(1 + r / m, j);
              pts.push([cs.X(s), Yv(v)]);
            }
          } else {
            for (let px = 0; px <= cw; px += 1.5) { const s = px / cw * t; pts.push([left + px, Yv(amtAt(r, m, s))]); }
          }
          g.polyline(pts, { color: NCOL[m], width: sel ? 3 : 1.4, alpha: sel ? 1 : 0.45 });
        }
      });
      // 翻倍时间：精确值与 72 法则
      const T2 = n ? Math.LN2 / (n * Math.log(1 + r / n)) : Math.LN2 / r;
      const T72 = 72 / P.r;
      const yAx = top + ch;
      if (T2 <= t) {
        g.line(cs.X(T2), Yv(2), cs.X(T2), yAx, { color: C.violet, width: 1.5, dash: [3, 3] });
        g.dot(cs.X(T2), Yv(2), 4, C.violet);
      }
      if (T72 <= t) g.poly([[cs.X(T72), yAx - 1], [cs.X(T72) - 5, yAx - 9], [cs.X(T72) + 5, yAx - 9]], { fill: C.pink });
      // 终值标签
      const fv = finalAmt(r, n, t);
      g.text(fmtBig(fv, 3), Math.min(cs.X(t) - 4, left + cw - 4), Yv(fv) - 10, { size: 11, color: NCOL[n], align: 'right', weight: 700, bg: C.bg });
      // 光标
      if (cursor != null) {
        const s = cursor, x = cs.X(s), a = amtAt(r, n, s), e = Math.exp(r * s);
        g.line(x, top, x, top + ch, { color: C.muted, width: 1, dash: [2, 4] });
        g.circle(x, Yv(a), 5, { fill: NCOL[n], stroke: '#fff', width: 1.5 });
        const s1 = `t = ${api.fmt(s, 2)} 年`, s2 = `${NLAB[n]}：${fmtBig(a, 3)}`, s3 = `e^(rt)：${fmtBig(e, 3)}`;
        const tw = Math.max(g.measure(s1, { size: 11 }), g.measure(s2, { size: 11 }), g.measure(s3, { size: 11 })) + 14;
        const tx = x + 10 + tw > left + cw ? x - 10 - tw : x + 10;
        g.rect(tx, top + 6, tw, 52, { fill: 'rgba(15,23,42,0.93)', stroke: C.faint, radius: 6 });
        g.text(s1, tx + 7, top + 16, { size: 11, color: C.muted });
        g.text(s2, tx + 7, top + 32, { size: 11, color: NCOL[n] });
        g.text(s3, tx + 7, top + 48, { size: 11, color: C.amber });
      }
      // 右侧对照表：计息越频繁 → 越接近 e^(rt)
      if (!compact) {
        const tx = W - tableW - 10;
        let y = top + 2;
        g.text(`1 元存 ${t} 年后变成：`, tx, y, { size: 12, weight: 700, color: C.text });
        y += 24;
        for (const m of NOPTS) {
          const sel = m === n;
          if (sel) g.rect(tx - 6, y - 11, tableW + 4, 22, { fill: api.alpha(NCOL[m], 0.14), radius: 5 });
          g.line(tx, y, tx + 12, y, { color: NCOL[m], width: 3 });
          g.text(m ? `n = ${m}` : 'n → ∞', tx + 18, y, { size: 11, color: sel ? C.text : C.muted, mono: true });
          g.text(fmtBig(finalAmt(r, m, t), 4), tx + tableW - 6, y, { size: 11, color: NCOL[m], align: 'right', mono: true, weight: sel ? 800 : 500 });
          y += 24;
        }
        y += 4;
        g.text('n → ∞ 的极限就是 e^(rt)', tx, y, { size: 10, color: C.dim });
        y += 22;
        g.line(tx, y, tx + 12, y, { color: C.violet, width: 2, dash: [3, 3] });
        g.text('精确翻倍时间', tx + 18, y, { size: 10, color: C.violet });
        y += 18;
        g.poly([[tx + 6, y + 4], [tx + 1, y - 4], [tx + 11, y - 4]], { fill: C.pink });
        g.text('72 法则估计', tx + 18, y, { size: 10, color: C.pink });
      }

      const eff = n ? Math.pow(1 + r / n, n) - 1 : Math.exp(r) - 1;
      api.readout([
        { k: n ? '(1 + r/n)^(nt)' : '连续复利 e^(rt)', v: fmtBig(fv, 5), c: NCOL[n] },
        { k: '离 e^(rt) 还差', v: fmtBig(Math.exp(r * t) - fv, 5), c: C.amber },
        { k: '实际年化收益', v: api.fmt(eff * 100, 2) + '%', c: C.sky },
        { k: '精确翻倍时间', v: api.fmt(T2, 2) + ' 年', c: C.violet },
        { k: '72 法则 72/R', v: api.fmt(T72, 2) + ' 年', c: C.pink }
      ]);

      if (P.r === 100 && t === 1) {
        api.insight(`本金 1、年利率 100%：每年结 1 次 → 2；每月结 → (1+1/12)¹² ≈ 2.6130；每天结 → (1+1/365)³⁶⁵ ≈ 2.7146。计息越频繁钱越多，但<b>不会无限增长</b>，而是逼近一个极限 <b>e ≈ 2.71828</b>——这正是 e 的定义 lim(1+1/n)ⁿ。`, n === 0 || n >= 365 ? 'good' : 'info');
      } else if (P.r === 8 && n === 1) {
        api.insight(`72 法则：72 ÷ 8 = <b>9 年</b>；精确值 ln2 ÷ ln1.08 ≈ <b>${api.fmt(T2, 3)} 年</b>，几乎一样（1.08⁹ ≈ ${api.fmt(Math.pow(1.08, 9), 3)}）。原理：翻倍时间 = ln2 / ln(1+r) ≈ 0.693 / r，而 ln(1+r) 略小于 r，所以把 69.3 稍微调大成好心算的 72（能被 2、3、4、6、8、9、12 整除）。`, t >= 9 ? 'good' : 'info');
      } else if (P.r >= 30) {
        api.insight(`利率很高时 72 法则误差变大：它估计 ${api.fmt(T72, 2)} 年，精确值 ${api.fmt(T2, 2)} 年。72 法则依赖 ln(1+r) ≈ r，只在 r 较小（约 5%~15%）时准确。`, 'warn');
      } else {
        api.insight(`复利 = <b>利息也生利息</b>：每期把余额乘以 (1 + r/n)，${t} 年共乘 n·t 次，所以是指数增长。计息次数 n 越大，单期利率越小但次数越多，总额越大，最终逼近连续复利 e^(rt)。在图上拖动可查看任意时刻的余额。`);
      }

      if (P.r === 100 && t === 1 && (n === 0 || n >= 365)) api.complete('e');
      if (P.r === 8 && n === 1 && t >= 9) api.complete('r72');
    });
  }

  function gbm(api) {
    const { g, C, W, H, store: S } = api;
    const NP = 200, NS = 252, DT = 1 / NS, S0 = 100;
    if (!S.gbm) S.gbm = { mu: 0.15, sigma: 0.3, paths: 80, Z: null, reveal: 0, tc: NS };
    const M = S.gbm;
    const fillZ = () => { M.Z = new Float64Array(NP * NS); for (let i = 0; i < M.Z.length; i++) M.Z[i] = api.gauss(); M.reveal = 0; };
    if (!M.Z) fillZ();
    const compact = W < 520;

    api.slider({ label: '漂移 μ', min: -0.2, max: 0.4, step: 0.01, value: M.mu, onInput: v => { M.mu = v; recompute(); } });
    api.slider({ label: '波动率 σ', min: 0, max: 0.8, step: 0.01, value: M.sigma, onInput: v => { M.sigma = v; recompute(); } });
    api.slider({ label: '路径数', min: 20, max: 200, step: 10, value: M.paths, onInput: v => { M.paths = v; recompute(); } });
    api.button('🎲 重新生成', () => { fillZ(); recompute(true); }, { primary: true });
    api.note('⚠️ 教学演示：真实股价并不严格服从这个模型，本实验不构成任何投资建议。');

    const histW = compact ? 74 : 140;
    const left = 44, top = 22, bottom = 26;
    const cw = W - left - histW - 22, ch = H - top - bottom;
    const hx0 = left + cw + 12, hw = W - hx0 - 8;
    const dpr = Math.min(2, api.dpr || 1);
    const off = api.offscreen(Math.max(1, Math.round(cw * dpr)), Math.max(1, Math.round(ch * dpr)));
    const price = new Float64Array(NP * (NS + 1));
    const meanP = new Float64Array(NS + 1), medP = new Float64Array(NS + 1);
    const col = new Float64Array(NP);
    let ymax = 200, drawn = 0;

    function recompute(animate) {
      const { mu, sigma } = M, m = M.paths;
      const drift = (mu - sigma * sigma / 2) * DT, vol = sigma * Math.sqrt(DT);
      for (let i = 0; i < NP; i++) {
        let s = S0;
        price[i * (NS + 1)] = s;
        for (let k = 0; k < NS; k++) {
          s *= Math.exp(drift + vol * M.Z[i * NS + k]);   // 精确离散化：S(t+Δt) = S(t)·exp((μ−σ²/2)Δt + σ√Δt·Z)
          price[i * (NS + 1) + k + 1] = s;
        }
      }
      const maxes = [];
      for (let k = 0; k <= NS; k++) {
        let sum = 0;
        for (let i = 0; i < m; i++) { const v = price[i * (NS + 1) + k]; sum += v; col[i] = v; }
        meanP[k] = sum / m;
        const c = col.subarray(0, m).sort();
        medP[k] = m % 2 ? c[(m - 1) / 2] : (c[m / 2 - 1] + c[m / 2]) / 2;
      }
      for (let i = 0; i < m; i++) { let mx = 0; for (let k = 0; k <= NS; k++) mx = Math.max(mx, price[i * (NS + 1) + k]); maxes.push(mx); }
      maxes.sort((a, b) => a - b);
      const q = maxes[Math.min(m - 1, Math.floor(m * 0.96))];
      ymax = niceCeil(Math.max(q, S0 * Math.exp(Math.max(0, M.mu)) * 1.25, 130), api);
      if (!animate) M.reveal = Math.max(M.reveal, NS);
      off.ctx.setTransform(1, 0, 0, 1, 0, 0);
      off.ctx.clearRect(0, 0, off.width, off.height);
      drawn = 0;
      paintPaths(Math.floor(M.reveal));
    }
    const px = k => k / NS * cw;
    const py = v => ch - v / ymax * ch;
    function paintPaths(upto) {
      upto = Math.min(NS, upto);
      if (upto <= drawn) return;
      const c = off.ctx, m = M.paths;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.strokeStyle = api.alpha(C.sky, Math.min(0.45, 0.06 + 6 / m));
      c.lineWidth = 1;
      c.lineJoin = 'round';
      for (let i = 0; i < m; i++) {
        const base = i * (NS + 1);
        c.beginPath();
        c.moveTo(px(drawn), py(price[base + drawn]));
        for (let k = drawn + 1; k <= upto; k++) c.lineTo(px(k), py(price[base + k]));
        c.stroke();
      }
      drawn = upto;
    }
    recompute(M.reveal < NS);

    const inChart = p => p.x >= left && p.x <= left + cw && p.y >= top && p.y <= top + ch;
    const setTc = p => { M.tc = api.clamp(Math.round((p.x - left) / cw * NS), 1, NS); };
    api.pointer({
      down(p) { if (inChart(p)) setTc(p); },
      move(p) { api.setCursor(inChart(p) ? 'ew-resize' : 'default'); if (p.down && inChart(p)) setTc(p); }
    });

    api.frame(dt => {
      if (M.reveal < NS) { M.reveal = Math.min(NS, M.reveal + dt * 150); paintPaths(Math.floor(M.reveal)); }
      const rv = Math.floor(M.reveal), full = rv >= NS;
      const { mu, sigma } = M, m = M.paths;
      const cs = g.coords({ xmin: 0, xmax: 1, ymin: 0, ymax, left, top, width: cw, height: ch });
      g.clear();
      cs.grid(null, { xstep: 0.25, ystep: api.niceStep(ymax, 5) });
      cs.axes({ xstep: 0.25, ystep: api.niceStep(ymax, 5), xfmt: v => api.trim(v, 2), origin: false });
      g.text('时间（年）', left + cw - 2, top + ch - 10, { size: 10, color: C.muted, align: 'right' });
      g.text('股价', left + 6, top - 10, { size: 11, color: C.muted });
      g.line(left, cs.Y(S0), left + cw, cs.Y(S0), { color: C.dim, width: 1, dash: [4, 4] });
      g.ctx.drawImage(off.canvas, left, top, cw, ch);
      cs.clip(() => {
        // 理论期望 S₀·e^(μt)（黄虚线）与理论中位数 S₀·e^((μ−σ²/2)t)（紫虚线）
        cs.plot(t => S0 * Math.exp(mu * t), { color: C.amber, width: 2, dash: [7, 5] });
        cs.plot(t => S0 * Math.exp((mu - sigma * sigma / 2) * t), { color: C.violet, width: 2, dash: [7, 5] });
        const mp = [], dp = [];
        for (let k = 0; k <= rv; k++) { mp.push([cs.X(k / NS), cs.Y(meanP[k])]); dp.push([cs.X(k / NS), cs.Y(medP[k])]); }
        g.polyline(mp, { color: C.amber, width: 2.2 });
        g.polyline(dp, { color: C.violet, width: 2.2 });
      });
      const kc = Math.min(M.tc, Math.max(1, rv)), tcy = kc / NS;
      g.line(cs.X(tcy), top, cs.X(tcy), top + ch, { color: '#fff', width: 1, alpha: 0.5, dash: [3, 3] });
      if (M.tc < NS) g.text(`t = ${api.fmt(tcy, 2)}`, cs.X(tcy) + 4, top + 8, { size: 10, color: C.text });

      // —— 右侧：时刻 t 的价格分布（与左图共用纵轴）
      const nb = 28, cnt = new Array(nb).fill(0);
      let over = 0, below = 0, sum = 0;
      for (let i = 0; i < m; i++) {
        const v = price[i * (NS + 1) + kc];
        col[i] = v; sum += v;
        if (v < S0) below++;
        const b = Math.floor(v / ymax * nb);
        if (b >= nb) over++; else cnt[Math.max(0, b)]++;
      }
      const sm = sum / m;
      const sorted = col.subarray(0, m).sort();
      const smed = m % 2 ? sorted[(m - 1) / 2] : (sorted[m / 2 - 1] + sorted[m / 2]) / 2;
      const maxc = Math.max(1, ...cnt);
      g.line(hx0, top, hx0, top + ch, { color: C.axis, width: 1 });
      for (let b = 0; b < nb; b++) {
        if (!cnt[b]) continue;
        const y0 = cs.Y((b + 1) * ymax / nb), y1 = cs.Y(b * ymax / nb);
        g.rect(hx0 + 1, y0 + 0.5, cnt[b] / maxc * (hw - 6), Math.max(1, y1 - y0 - 1), { fill: api.alpha(C.sky, 0.55) });
      }
      if (sigma > 0.005) {   // 理论对数正态密度（按路径数缩放）
        const tt = tcy, s2 = sigma * sigma * tt, binH = ymax / nb, pts = [];
        for (let j = 1; j <= 80; j++) {
          const v = j / 80 * ymax;
          const dens = Math.exp(-Math.pow(Math.log(v / S0) - (mu - sigma * sigma / 2) * tt, 2) / (2 * s2)) / (v * Math.sqrt(2 * Math.PI * s2));
          pts.push([hx0 + 1 + Math.min(hw - 4, dens * m * binH / maxc * (hw - 6)), cs.Y(v)]);
        }
        g.polyline(pts, { color: C.emerald, width: 1.5, alpha: 0.9 });
      }
      const mark = (v, color, dash) => { if (v <= ymax) g.line(hx0, cs.Y(v), W - 6, cs.Y(v), { color, width: 2, dash }); };
      mark(S0 * Math.exp(mu * tcy), C.amber, [5, 4]);
      mark(S0 * Math.exp((mu - sigma * sigma / 2) * tcy), C.violet, [5, 4]);
      mark(sm, C.amber);
      mark(smed, C.violet);
      g.text(compact ? '分布' : `t = ${api.fmt(tcy, 2)} 的价格分布`, hx0 + 4, top - 10, { size: 10, color: C.muted });
      if (over) g.text(`↑ ${over} 条更高`, hx0 + 4, top + 8, { size: 10, color: C.dim });
      if (!compact) {
        const ly = top + ch - 46;
        g.line(hx0 + 6, ly, hx0 + 22, ly, { color: C.amber, width: 2 });
        g.text('均值', hx0 + 26, ly, { size: 10, color: C.amber });
        g.line(hx0 + 62, ly, hx0 + 78, ly, { color: C.violet, width: 2 });
        g.text('中位数', hx0 + 82, ly, { size: 10, color: C.violet });
        g.text('实线 = 样本，虚线 = 理论', hx0 + 6, ly + 15, { size: 10, color: C.dim });
        g.line(hx0 + 6, ly + 30, hx0 + 22, ly + 30, { color: C.emerald, width: 1.5 });
        g.text('对数正态', hx0 + 26, ly + 30, { size: 10, color: C.emerald });
      }

      const thMean = S0 * Math.exp(mu * tcy), thMed = S0 * Math.exp((mu - sigma * sigma / 2) * tcy);
      api.readout([
        { k: 't', v: api.fmt(tcy, 2) + ' 年', c: C.muted },
        { k: '均值', v: `${api.fmt(sm, 1)}（理论 ${api.fmt(thMean, 1)}）`, c: C.amber },
        { k: '中位数', v: `${api.fmt(smed, 1)}（理论 ${api.fmt(thMed, 1)}）`, c: C.violet },
        { k: '低于起点 100', v: api.fmt(below / m * 100, 0) + '%', c: C.rose }
      ]);

      if (!full) {
        api.insight('每个交易日，价格乘以一个随机因子 e^((μ−σ²/2)Δt + σ√Δt·Z)（Z 是标准正态随机数，Δt = 1/252 年）。取对数后，价格做的是<b>带漂移的随机游走</b>。');
      } else if (sigma < 0.005) {
        api.insight('σ = 0：没有随机性，每天都乘以同一个 e^(μΔt)，所有路径重合成一条光滑的指数曲线 <b>S₀·e^(μt)</b>——这正是「复利与 e」里的连续复利！', 'good');
      } else if (mu > 0 && mu - sigma * sigma / 2 < 0) {
        api.insight(`μ = ${api.trim(mu, 2)} > 0，期望在涨（${B('amber', '均值')} ${api.fmt(thMean, 1)}），可是 μ − σ²/2 = ${api.fmt(mu - sigma * sigma / 2, 3)} < 0，${B('violet', '中位数')}却低于 100：<b>大多数路径在亏钱</b>，均值被少数暴涨的路径拉高。`, 'warn');
      } else if (sigma >= 0.45) {
        api.insight(`<b>波动拖累</b>：${B('violet', '中位数')}（典型路径）是 S₀·e^((μ−σ²/2)t)，只有${B('amber', '均值')} S₀·e^(μt) 的 e^(−σ²t/2) ≈ ${api.fmt(Math.exp(-sigma * sigma * tcy / 2), 3)} 倍。原因：涨 50% 再跌 50% 只剩 75%——波动越大，“几何平均”越低于“算术平均”。`, 'good');
      } else {
        api.insight(`右侧的分布是<b>右偏</b>的（对数正态）：价格最低跌到接近 0，上涨却没有上限。所以${B('amber', '均值')}总是高于${B('violet', '中位数')}，σ 越大差距越明显。拖动图上的竖线，看分布随时间变宽。`);
      }

      if (full && sigma < 0.005) api.complete('smooth');
      if (full) {
        const mT = meanP[NS], dT = medP[NS];
        if (sigma >= 0.5 - 1e-9 && dT <= 0.95 * mT) api.complete('drag');
        if (mu > 1e-9 && mu - sigma * sigma / 2 < 0 && dT < S0) api.complete('lose');
      }
    });
  }

  defineLab('finance', {
    title: '复利与 e · 随机股价实验台',
    intro: '金融数学的两块基石：<b>复利</b>（利息也生利息，导致指数增长，极限是常数 e）和<b>随机波动</b>（股价每天乘以一个随机因子，形成“几何布朗运动” dS = μS dt + σS dW）。',
    modes: [
      { id: 'compound', label: '复利与 e' },
      { id: 'gbm', label: '随机游走与股价' }
    ],
    steps: {
      compound: [
        '拖动年利率 r、年数 t，切换每年计息次数 n',
        '阶梯曲线：利息在每期末才入账；n 越大阶梯越细，逼近光滑的' + B('amber', ' 连续复利 e^(rt)'),
        `看${B('violet', '紫色虚线')}（精确翻倍时间）与${B('pink', '粉色三角')}（72 法则）是否对齐`,
        '在图上按住拖动，查看任意时刻的余额'
      ],
      gbm: [
        '调节漂移 μ（平均增长率）和波动率 σ，观察 1 年 252 个交易日的价格路径',
        `${B('amber', '黄色')} = 均值，${B('violet', '紫色')} = 中位数；实线是样本，虚线是理论公式`,
        '在图上拖动竖线，右侧显示该时刻的价格分布',
        '点「重新生成」换一批随机数'
      ]
    },
    missions: [
      { id: 'e', text: '年利率 100%、1 年，把计息次数加到 365 次（或连续），逼近 e ≈ 2.718' },
      { id: 'r72', text: '年利率 8%、每年计息 1 次、年数 ≥ 9：验证 72 法则“约 9 年翻倍”' },
      { id: 'smooth', text: '在「随机游走」里把 σ 调到 0，看所有路径变成一条光滑指数曲线' },
      { id: 'drag', text: '把 σ 调到 ≥ 0.5，发现期末中位数明显低于均值（≤ 95%）' },
      { id: 'lose', text: '让 μ > 0 但 μ < σ²/2：期望在涨，却有一半以上路径跌破起点 100' }
    ],
    setup(api) {
      if (api.mode === 'gbm') return gbm(api);
      return compound(api);
    }
  });

  /* ======================================================================
   * 3. 最优化理论（optimization）：一维梯度下降 · 二维等高线下山
   * ==================================================================== */
  const F1 = {
    bowl: {
      label: '碗 f = x²', f: x => x * x, df: x => 2 * x,
      xmin: -3, xmax: 3, ymin: -0.8, ymax: 9.5, x0: 2.6, eta: 0.1
    },
    dwell: {
      label: '双谷 f = x⁴ − 3x² + x', f: x => x ** 4 - 3 * x * x + x, df: x => 4 * x ** 3 - 6 * x + 1,
      xmin: -2.1, xmax: 2.1, ymin: -4.6, ymax: 8.6, x0: -0.4, eta: 0.05
    },
    plateau: {
      label: '平坦长坡 f = 3(1 − e^(−x²/8))', f: x => 3 * (1 - Math.exp(-x * x / 8)), df: x => 0.75 * x * Math.exp(-x * x / 8),
      xmin: -7, xmax: 7, ymin: -0.45, ymax: 3.5, x0: 6.3, eta: 0.6
    }
  };
  // 双谷函数的两个极小值点（解 4x³ − 6x + 1 = 0）
  const DW_GLOBAL = -1.3008, DW_LOCAL = 1.1309;

  function gd1(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.o1) S.o1 = { fn: 'bowl', eta: F1.bowl.eta, x0: F1.bowl.x0, xs: null, status: 'run', auto: true };
    const O = S.o1;
    const fnOf = () => F1[O.fn];
    const restart = () => { O.xs = [O.x0]; O.status = 'run'; acc = 0; anim = 1; };
    let acc = 0, anim = 1;
    if (!O.xs) restart();

    api.choice({
      label: '函数', value: O.fn,
      options: Object.keys(F1).map(k => ({ value: k, label: { bowl: '碗 x²', dwell: '双谷', plateau: '平坦长坡' }[k] })),
      onChange: v => { O.fn = v; O.x0 = F1[v].x0; O.eta = F1[v].eta; sEta.value = O.eta; restart(); }
    });
    const sEta = api.slider({ label: '学习率 η', min: 0.01, max: 1.2, step: 0.01, value: O.eta, onInput: v => { O.eta = v; restart(); } });
    api.button('单步 →', () => { O.auto = false; autoBtn.label = '▶ 自动'; step(); });
    const autoBtn = api.button(O.auto ? '⏸ 暂停' : '▶ 自动', () => {
      if (O.status !== 'run') { restart(); O.auto = true; } else O.auto = !O.auto;
      autoBtn.label = O.auto ? '⏸ 暂停' : '▶ 自动';
    }, { primary: true });
    api.button('↺ 回到起点', () => restart());

    function step() {
      if (O.status !== 'run') return;
      const F = fnOf(), x = O.xs[O.xs.length - 1];
      const nx = x - O.eta * F.df(x);
      O.xs.push(nx);
      anim = 0;
      const lim = 3 * Math.max(Math.abs(F.xmin), Math.abs(F.xmax));
      if (!Number.isFinite(nx) || Math.abs(nx) > lim) O.status = 'div';
      else if (Math.abs(F.df(nx)) < 1e-3) O.status = 'conv';
      else if (O.xs.length > 600) O.status = 'slow';
    }

    const cs = () => { const F = fnOf(); return g.coords({ xmin: F.xmin, xmax: F.xmax, ymin: F.ymin, ymax: F.ymax, left: 38, top: 14, right: 14, bottom: 48 }); };
    let drag = false;
    const place = p => {
      const c = cs(), F = fnOf();
      O.x0 = api.clamp(Math.round(c.fromX(p.x) * 100) / 100, F.xmin, F.xmax);
      restart();
    };
    api.pointer({
      down(p) { if (cs().inside(p.x, p.y + 0)) { drag = true; place(p); } },
      move(p) {
        const c = cs();
        api.setCursor(drag ? 'grabbing' : c.inside(p.x, p.y) ? 'pointer' : 'default');
        if (drag) place(p);
      },
      up() { drag = false; }
    });

    api.frame(dt => {
      const F = fnOf(), c = cs();
      if (O.auto && O.status === 'run') {
        acc += dt * 4;
        while (acc >= 1 && O.status === 'run') { acc -= 1; step(); }
      }
      anim = Math.min(1, anim + dt * 6);

      const xs = O.xs, n = xs.length - 1, x = xs[n];
      const fx = F.f(x), d = F.df(x), stepLen = -O.eta * d;
      const vis = v => Number.isFinite(v) && v >= F.xmin && v <= F.xmax;
      g.clear();
      c.grid();
      c.axes({ xticks: W < 520 ? 6 : 10 });
      c.plot(F.f, { color: C.sky, width: 2.6 });
      g.text(F.label, c.left + 8, c.top + 10, { size: 12, color: C.sky, weight: 700 });
      if (O.fn === 'dwell') {
        c.point(DW_GLOBAL, F.f(DW_GLOBAL), { color: C.emerald, r: 3.5 });
        c.text('全局最低', DW_GLOBAL, F.f(DW_GLOBAL) - 0.55, { size: 10, color: C.emerald, align: 'center' });
        c.point(DW_LOCAL, F.f(DW_LOCAL), { color: C.emerald, r: 3.5 });
        c.text('局部最低', DW_LOCAL, F.f(DW_LOCAL) - 0.55, { size: 10, color: C.emerald, align: 'center' });
      }
      // 轨迹：每一步从 (xₜ, f(xₜ)) 跳到 (xₜ₊₁, f(xₜ₊₁))
      c.clip(() => {
        const from = Math.max(0, n - 120);
        for (let i = from; i < n; i++) {
          const a = xs[i], b = xs[i + 1];
          if (!Number.isFinite(b)) break;
          g.line(c.X(a), c.Y(F.f(a)), c.X(b), c.Y(F.f(b)), { color: C.amber, width: 1.2, alpha: 0.45 });
          g.dot(c.X(a), c.Y(F.f(a)), 2.5, api.alpha(C.amber, 0.6));
        }
      });
      // 当前点（带一点过渡动画）
      const prevX = n > 0 ? xs[n - 1] : x;
      const e = 1 - Math.pow(1 - anim, 3);
      const bx = Number.isFinite(x) ? prevX + (x - prevX) * e : prevX;
      const by = n > 0 && Number.isFinite(x) ? F.f(prevX) + (fx - F.f(prevX)) * e : fx;
      if (vis(x) && Number.isFinite(fx)) {
        if (anim >= 1) {   // 切线：斜率 = f′(x)
          const span = (F.xmax - F.xmin) * 0.13;
          c.clip(() => c.line(x - span, fx - d * span, x + span, fx + d * span, { color: C.violet, width: 2, dash: [6, 4] }));
        }
        const cy = api.clamp(c.Y(by), c.top - 4, c.top + c.height + 4);
        g.circle(c.X(bx), cy, 8, { fill: C.amber, stroke: '#fff', width: 2 });
        // 底部：下一步的位移 −η·f′(x)
        const ay = H - 18;
        g.line(c.X(x), cy + 9, c.X(x), ay, { color: C.emerald, width: 1, dash: [2, 4], alpha: 0.6 });
        if (O.status === 'run') {
          const tx = x + stepLen;
          const ex = api.clamp(c.X(tx), c.left - 10, c.left + c.width + 10);
          g.arrow(c.X(x), ay, ex, ay, { color: C.emerald, width: 2.5 });
          const lbl = `下一步 −η·f′(x) = ${api.fmt(stepLen, 3)}`;
          const lx = api.clamp((c.X(x) + ex) / 2, c.left + g.measure(lbl, { size: 11 }) / 2, W - 8 - g.measure(lbl, { size: 11 }) / 2);
          g.text(lbl, lx, ay - 12, { size: 11, color: C.emerald, align: 'center', bg: C.bg });
        }
      } else {
        const right = !(x < F.xmin);
        g.text(right ? '小球飞出画面 →' : '← 小球飞出画面', right ? W - 16 : 44, c.top + 30, { size: 13, color: C.red, weight: 700, align: right ? 'right' : 'left' });
      }

      api.readout([
        { k: 'x', v: Number.isFinite(x) ? api.fmt(x, 4) : '发散', c: C.amber },
        { k: 'f(x)', v: Number.isFinite(fx) ? api.fmt(fx, 4) : '—', c: C.sky },
        { k: '斜率 f′(x)', v: Number.isFinite(d) ? api.fmt(d, 4) : '—', c: C.violet },
        { k: '步长 η·f′(x)', v: Number.isFinite(stepLen) ? api.fmt(-stepLen, 4) : '—', c: C.emerald },
        { k: '步数', v: String(n), c: C.muted }
      ]);

      const eta = O.eta;
      if (O.status === 'div') {
        api.insight(O.fn === 'bowl'
          ? `学习率太大！对 f = x² 来说 xₜ₊₁ = xₜ − η·2xₜ = <b>(1 − 2η)·xₜ = ${api.fmt(1 - 2 * eta, 2)}·xₜ</b>。|1 − 2η| > 1，每一步都跳到谷底对面而且离得更远 → 发散。`
          : '学习率太大：一步迈过谷底，落到更陡的地方，下一步迈得更大……越跳越远 → 发散。把 η 调小再试。', 'bad');
      } else if (O.status === 'slow') {
        api.insight('走了 600 步还没到谷底：学习率太小，或者坡太平。', 'warn');
      } else if (O.status === 'conv') {
        if (O.fn === 'dwell' && x > 0) {
          api.insight(`小球停在了<b>局部最低点</b> x ≈ ${api.fmt(x, 2)}（f ≈ ${api.fmt(fx, 2)}），而真正的全局最低点在 x ≈ −1.30（f ≈ −3.51）。梯度下降只感受脚下的坡度，在任何一个坑底 f′ = 0 都会停下——它看不到别处更深的谷。`, 'warn');
        } else {
          api.insight(`${n} 步后到达最低点：|f′(x)| < 0.001，坡度几乎为 0，于是步子也几乎为 0，自然停下。${O.fn === 'dwell' ? '这是全局最低点；试试从右边的坡出发。' : ''}`, 'good');
        }
      } else if (O.fn === 'bowl' && Math.abs(eta - 0.5) < 1e-9) {
        api.insight('η = 0.5：xₜ₊₁ = (1 − 2·0.5)·xₜ = 0 —— <b>一步到达谷底</b>！对 x² 来说这是“完美”学习率。', 'good');
      } else if (O.fn === 'bowl' && eta > 0.5 && eta <= 1) {
        api.insight(`η = ${api.trim(eta, 2)}：xₜ₊₁ = (1 − 2η)xₜ = ${api.fmt(1 - 2 * eta, 2)}·xₜ。系数是负数，小球在谷底两侧<b>来回跳</b>，但 |1 − 2η| < 1，振幅越来越小，最终还是收敛。`);
      } else if (O.fn === 'bowl' && eta > 1) {
        api.insight(`η = ${api.trim(eta, 2)} > 1：|1 − 2η| = ${api.fmt(Math.abs(1 - 2 * eta), 2)} > 1，每步离谷底更远，注定发散。`, 'warn');
      } else if (O.fn === 'plateau' && Math.abs(d) < 0.06 && Math.abs(x) > 3.5) {
        api.insight(`这里是平坦的“高原”：f′(x) ≈ ${api.fmt(d, 4)}，步子 η·f′ 极小，小球几乎不动。这就是神经网络训练中常见的<b>平台期/梯度消失</b>：不是没到底，而是坡太平、感觉不到方向。`, 'warn');
      } else if (O.fn === 'bowl') {
        api.insight(`对 f = x²，每一步 xₜ₊₁ = (1 − 2η)·xₜ = ${api.fmt(1 - 2 * eta, 2)}·xₜ。η 越小系数越接近 1，每步只缩短一点点，要走很多步。`);
      } else {
        api.insight('每一步沿<b>下坡方向</b>走 η·|f′(x)|：坡越陡步子越大，接近谷底坡度变小，步子自动变小。点击曲线可以换起点。');
      }

      if (O.status === 'conv' && O.fn === 'bowl' && n >= 1 && n <= 30 && Math.abs(xs[0]) >= 1) api.complete('fast');
      if (O.status === 'div' && O.fn === 'bowl') api.complete('diverge');
      if (O.status === 'conv' && O.fn === 'dwell' && x > 0.5) api.complete('local');
    });
  }

  /* ---------------- 二维 ---------------- */
  const F2 = {
    bowl: { label: '圆碗 f = x² + y²', f: (x, y) => x * x + y * y, gr: (x, y) => [2 * x, 2 * y], start: [-2.8, 1.3], eta: 0.1, mins: [[0, 0, '最低点']] },
    canyon: { label: '峡谷 f = 0.1x² + 10y²', f: (x, y) => 0.1 * x * x + 10 * y * y, gr: (x, y) => [0.2 * x, 20 * y], start: [-3.3, 1.0], eta: 0.09, mins: [[0, 0, '谷底']] },
    double: { label: '双坑 f = x⁴ − 3x² + x + 2y²', f: (x, y) => x ** 4 - 3 * x * x + x + 2 * y * y, gr: (x, y) => [4 * x ** 3 - 6 * x + 1, 4 * y], start: [0.6, 1.3], eta: 0.03, mins: [[DW_GLOBAL, 0, '全局'], [DW_LOCAL, 0, '局部']] }
  };
  const BETA = 0.9;

  function gd2(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.o2) S.o2 = { fn: 'canyon', eta: F2.canyon.eta, start: F2.canyon.start.slice(), mom: false, auto: true };   // 动量默认关闭：由学习者打开来对比
    const O = S.o2;
    const fnOf = () => F2[O.fn];
    const newRunner = () => ({ x: O.start[0], y: O.start[1], vx: 0, vy: 0, path: [[O.start[0], O.start[1]]], steps: 0, status: 'run' });
    let gd = newRunner(), mm = newRunner(), acc = 0;
    const restart = () => { gd = newRunner(); mm = newRunner(); acc = 0; };

    api.choice({
      label: '函数', value: O.fn,
      options: [{ value: 'bowl', label: '圆碗' }, { value: 'canyon', label: '狭长峡谷' }, { value: 'double', label: '双坑' }],
      onChange: v => { O.fn = v; O.start = F2[v].start.slice(); O.eta = F2[v].eta; sEta.value = O.eta; renderBg(); restart(); }
    });
    const sEta = api.slider({ label: '学习率 η', min: 0.002, max: 0.12, step: 0.002, value: O.eta, onInput: v => { O.eta = v; restart(); } });
    api.toggle({ label: `同时跑动量法（β = ${BETA}）`, value: O.mom, onChange: v => { O.mom = v; restart(); } });
    const autoBtn = api.button(O.auto ? '⏸ 暂停' : '▶ 自动', () => { O.auto = !O.auto; autoBtn.label = O.auto ? '⏸ 暂停' : '▶ 自动'; }, { primary: true });
    api.button('⏭ 直接跑完', () => { for (let i = 0; i < 6000 && (gd.status === 'run' || (O.mom && mm.status === 'run')); i++) stepAll(); });
    api.button('↺ 重来', () => restart());

    const cs = g.coords({ xmin: -3.8, xmax: 3.8, ymin: -1.7, ymax: 1.7, left: 10, top: 10, right: 10, bottom: 10, equal: true });
    const pw = Math.max(1, Math.round(cs.width)), ph = Math.max(1, Math.round(cs.height));
    const off = api.offscreen(pw, ph);
    function renderBg() {
      const F = fnOf(), vals = new Float32Array(pw * ph);
      let lo = Infinity, hi = -Infinity;
      for (let j = 0; j < ph; j++) {
        const y = cs.fromY(cs.top + j + 0.5);
        for (let i = 0; i < pw; i++) {
          const v = F.f(cs.fromX(cs.left + i + 0.5), y);
          vals[j * pw + i] = v;
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
      }
      const L = Math.log(1 + hi - lo), NL = 16;
      const lev = new Uint8Array(pw * ph), sh = new Float32Array(pw * ph);
      for (let k = 0; k < vals.length; k++) { const t = Math.log(1 + vals[k] - lo) / L; sh[k] = t; lev[k] = Math.min(NL - 1, Math.floor(t * NL)); }
      const img = off.ctx.createImageData(pw, ph), d = img.data;
      for (let j = 0; j < ph; j++) {
        for (let i = 0; i < pw; i++) {
          const k = j * pw + i, t = sh[k];
          const edge = (i + 1 < pw && lev[k + 1] !== lev[k]) || (j + 1 < ph && lev[k + pw] !== lev[k]);
          let r = 10 + 40 * t, gg = 22 + 70 * t, b = 44 + 110 * t;
          if (edge) { r += 55; gg += 60; b += 60; }
          d[k * 4] = r; d[k * 4 + 1] = gg; d[k * 4 + 2] = b; d[k * 4 + 3] = 255;
        }
      }
      off.ctx.putImageData(img, 0, 0);
    }
    renderBg();

    function stepRunner(R, beta) {
      if (R.status !== 'run') return;
      const F = fnOf();
      const [gx, gy] = F.gr(R.x, R.y);
      R.vx = beta * R.vx - O.eta * gx;
      R.vy = beta * R.vy - O.eta * gy;
      R.x += R.vx; R.y += R.vy;
      R.steps++;
      if (R.path.length < 6001) R.path.push([R.x, R.y]);
      const [hx, hy] = F.gr(R.x, R.y);
      if (!Number.isFinite(R.x + R.y) || Math.abs(R.x) > 20 || Math.abs(R.y) > 20) R.status = 'div';
      else if (Math.hypot(hx, hy) < 1e-3 && Math.hypot(R.vx, R.vy) < 1e-3) R.status = 'conv';
      else if (R.steps >= 6000) R.status = 'slow';
    }
    const stepAll = () => { stepRunner(gd, 0); if (O.mom) stepRunner(mm, BETA); };

    let drag = false;
    const place = p => { O.start = [api.clamp(cs.fromX(p.x), -3.7, 3.7), api.clamp(cs.fromY(p.y), cs.ymin + 0.05, cs.ymax - 0.05)]; restart(); };
    api.pointer({
      down(p) { if (cs.inside(p.x, p.y)) { drag = true; place(p); } },
      move(p) { api.setCursor(drag ? 'grabbing' : cs.inside(p.x, p.y) ? 'crosshair' : 'default'); if (drag) place(p); },
      up() { drag = false; }
    });

    const drawPath = (R, color) => {
      const P = R.path, n = P.length, stride = Math.max(1, Math.floor(n / 1500));
      const pts = [];
      for (let i = 0; i < n; i += stride) pts.push([cs.X(P[i][0]), cs.Y(P[i][1])]);
      if ((n - 1) % stride) pts.push([cs.X(P[n - 1][0]), cs.Y(P[n - 1][1])]);
      g.polyline(pts, { color, width: 1.8, alpha: 0.9 });
      if (n < 80) for (const q of P) g.dot(cs.X(q[0]), cs.Y(q[1]), 2.2, color);
      if (Number.isFinite(R.x + R.y)) g.circle(cs.X(api.clamp(R.x, -50, 50)), cs.Y(api.clamp(R.y, -50, 50)), 7, { fill: color, stroke: '#fff', width: 2 });
    };

    api.frame(dt => {
      const F = fnOf();
      if (O.auto && (gd.status === 'run' || (O.mom && mm.status === 'run'))) {
        acc += dt * 24;
        let k = 0;
        while (acc >= 1 && k++ < 40) { acc -= 1; stepAll(); }
      }
      g.clear();
      g.ctx.drawImage(off.canvas, cs.left, cs.top, cs.width, cs.height);
      for (const [mx, my, lb] of F.mins) {
        g.line(cs.X(mx) - 6, cs.Y(my) - 6, cs.X(mx) + 6, cs.Y(my) + 6, { color: C.emerald, width: 2.5 });
        g.line(cs.X(mx) - 6, cs.Y(my) + 6, cs.X(mx) + 6, cs.Y(my) - 6, { color: C.emerald, width: 2.5 });
        g.text(lb, cs.X(mx), cs.Y(my) + 16, { size: 10, color: C.emerald, align: 'center' });
      }
      g.text(F.label, cs.left + 8, cs.top + 12, { size: 12, color: C.text, weight: 700, bg: C.bg });
      g.circle(cs.X(O.start[0]), cs.Y(O.start[1]), 5, { stroke: '#fff', width: 1.5 });
      cs.clip(() => {
        if (O.mom) drawPath(mm, C.pink);
        drawPath(gd, C.amber);
      });
      // 图例
      const lx = cs.left + 8, ly = cs.top + cs.height - (O.mom ? 30 : 14);
      g.text(`● 普通梯度下降：${gd.steps} 步${gd.status === 'conv' ? ' ✓到达' : gd.status === 'div' ? ' 发散' : ''}`, lx, ly, { size: 11, color: C.amber, bg: C.bg });
      if (O.mom) g.text(`● 动量法：${mm.steps} 步${mm.status === 'conv' ? ' ✓到达' : mm.status === 'div' ? ' 发散' : ''}`, lx, ly + 17, { size: 11, color: C.pink, bg: C.bg });

      const items = [
        { k: 'GD 步数', v: String(gd.steps), c: C.amber },
        { k: 'GD 的 f', v: Number.isFinite(F.f(gd.x, gd.y)) ? api.fmt(F.f(gd.x, gd.y), 4) : '发散', c: C.amber }
      ];
      if (O.mom) items.push({ k: '动量 步数', v: String(mm.steps), c: C.pink }, { k: '动量 的 f', v: Number.isFinite(F.f(mm.x, mm.y)) ? api.fmt(F.f(mm.x, mm.y), 4) : '发散', c: C.pink });
      items.push({ k: 'η', v: api.trim(O.eta, 3), c: C.muted });
      api.readout(items);

      const bothDone = gd.status === 'conv' && (!O.mom || mm.status === 'conv');
      if (gd.status === 'div' || (O.mom && mm.status === 'div')) {
        api.insight('有小球发散了：学习率对这个函数太大（越陡的方向越容易跳过头）。把 η 调小再试。', 'bad');
      } else if (O.fn === 'canyon' && O.mom && bothDone) {
        const ratio = mm.steps / gd.steps;
        api.insight(`普通 GD 用了 ${gd.steps} 步，动量法 ${mm.steps} 步，只需 <b>${api.fmt(ratio * 100, 0)}%</b>。${ratio <= 0.5 ? '动量把历次步子累积起来：在峡谷两壁之间来回的分量互相抵消，沿谷底方向的分量越积越大，于是“冲”得更快。' : '这个学习率下优势不到一半——试试把 η 调小一点，普通 GD 会更慢，动量的优势更明显。'}`, ratio <= 0.5 ? 'good' : 'info');
      } else if (O.fn === 'canyon') {
        api.insight(`峡谷的两壁很陡（y 方向的二阶导数是 20），谷底却很平（x 方向只有 0.2）。负梯度几乎总指向对面的墙，所以${B('amber', '普通梯度下降')}在两壁间<b>之字形</b>来回，沿谷底前进很慢；η 又不能调大，否则会在陡的方向发散。`);
      } else if (O.fn === 'bowl') {
        api.insight(`圆碗处处的负梯度都正对圆心，${B('amber', '普通梯度下降')}笔直滑向谷底。${O.mom ? `${B('pink', '动量法')}在这里反而冲过头、绕圈子——加速并不是免费的，要看地形。` : ''}`);
      } else {
        api.insight('双坑：小球最终掉进哪个坑，取决于起点在哪个坑的“流域”（以及学习率）。点击图上不同位置换起点试试——梯度下降只能保证找到<b>局部</b>最低点。');
      }

      if (O.fn === 'canyon' && O.mom && bothDone && mm.steps <= 0.5 * gd.steps) api.complete('momentum');
    });
  }

  defineLab('optimization', {
    title: '梯度下降实验台',
    intro: '要找函数的最低点，梯度下降的办法像蒙眼下山：用导数 f′(x) 感受脚下的坡度，然后<b>朝下坡方向迈一步</b>：x ← x − η·f′(x)。步长系数 η 叫<b>学习率</b>——太小走得慢，太大会跳过谷底甚至越跳越远。',
    modes: [
      { id: 'one', label: '一维梯度下降' },
      { id: 'two', label: '二维等高线下山' }
    ],
    steps: {
      one: [
        `点击（或拖动）${B('sky', '曲线')}所在区域放置${B('amber', '小球')}的起点`,
        `${B('violet', '紫色虚线')}是切线（斜率 f′(x)），${B('emerald', '绿色箭头')}是下一步的位移 −η·f′(x)`,
        '点「单步」一步步看，或「自动」连续走；拖动学习率 η 对比快慢',
        '切换「双谷」「平坦长坡」，看梯度下降的局限'
      ],
      two: [
        '背景是 f(x, y) 的“地形图”：越亮越高，亮线是等高线',
        '点击（或拖动）图上任意位置设置起点',
        `${B('amber', '黄色')} = 普通梯度下降，${B('pink', '粉色')} = 动量法（每步保留上一步速度的 90%）`,
        '在「狭长峡谷」里打开「同时跑动量法」，对比两者到达谷底所需的步数'
      ]
    },
    missions: [
      { id: 'fast', text: '在碗形函数上（起点 |x| ≥ 1），让小球在 30 步以内到达最低点（|f′(x)| < 0.001）' },
      { id: 'diverge', text: '在碗形函数上把学习率调得太大，看小球越跳越远、发散' },
      { id: 'local', text: '在双谷函数上让小球停在右边的局部（非全局）最低点' },
      { id: 'momentum', text: '在二维「狭长峡谷」中开启动量，让动量法的步数不到普通梯度下降的一半（两者都要到达谷底）' }
    ],
    setup(api) {
      if (api.mode === 'two') return gd2(api);
      return gd1(api);
    }
  });

  /* ======================================================================
   * 4. 计算机科学（computer_science）：排序比赛 · 二分查找 · Dijkstra 最短路径
   * ==================================================================== */
  // 排序算法写成生成器：每做 1 次比较就 yield 一次（这样两边按“比较次数”公平赛跑）
  function* bubbleGen(a, st) {
    const n = a.length;
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < n - 1 - i; j++) {
        st.cmp++;
        const sw = a[j] > a[j + 1];
        if (sw) { const t = a[j]; a[j] = a[j + 1]; a[j + 1] = t; }
        yield { i: j, j: j + 1, sw };
      }
      st.sortedFrom = n - 1 - i;
    }
    st.sortedFrom = 0;
  }
  function* mergeGen(a, st) {
    const aux = a.slice();
    function* rec(lo, hi) {   // 排序 [lo, hi)
      if (hi - lo < 2) return;
      const mid = (lo + hi) >> 1;
      yield* rec(lo, mid);
      yield* rec(mid, hi);
      for (let k = lo; k < hi; k++) aux[k] = a[k];
      let i = lo, j = mid;
      for (let k = lo; k < hi; k++) {
        if (i >= mid) a[k] = aux[j++];
        else if (j >= hi) a[k] = aux[i++];
        else {
          st.cmp++;
          a[k] = aux[i] <= aux[j] ? aux[i++] : aux[j++];
          yield { k, lo, hi };
        }
      }
    }
    yield* rec(0, a.length);
  }

  function sortRace(api) {
    const { g, C, W, H, store: S } = api;
    const perm = n => api.shuffle(Array.from({ length: n }, (_, i) => i + 1));
    if (!S.sort) S.sort = { n: 32, arr0: null, speed: 6, history: [], running: true };
    const R = S.sort;
    if (!R.arr0 || R.arr0.length !== R.n) R.arr0 = perm(R.n);
    let race, acc = 0;
    function reset() {
      const A = R.arr0.slice(), Bm = R.arr0.slice();
      const stA = { cmp: 0, sortedFrom: A.length }, stB = { cmp: 0 };
      race = { A, B: Bm, stA, stB, gA: bubbleGen(A, stA), gB: mergeGen(Bm, stB), evA: null, evB: null, doneA: false, doneB: false, recorded: false };
      acc = 0;
    }
    reset();
    const tick = () => {
      if (!race.doneA) { const r = race.gA.next(); if (r.done) { race.doneA = true; race.evA = null; } else race.evA = r.value; }
      if (!race.doneB) { const r = race.gB.next(); if (r.done) { race.doneB = true; race.evB = null; } else race.evB = r.value; }
    };

    api.slider({ label: '元素个数 n', min: 8, max: 64, step: 8, value: R.n, onInput: v => { R.n = v; R.arr0 = perm(v); reset(); R.running = true; runBtn.label = '⏸ 暂停'; } });
    api.slider({ label: '速度', min: 1, max: 10, step: 1, value: R.speed, format: v => `${Math.pow(2, v)} 次/秒`, onInput: v => { R.speed = v; } });
    api.button('🔀 打乱', () => { R.arr0 = perm(R.n); reset(); });
    const runBtn = api.button(R.running ? '⏸ 暂停' : '▶ 开始', () => {
      if (race.doneA && race.doneB) { reset(); R.running = true; } else R.running = !R.running;
      runBtn.label = R.running ? '⏸ 暂停' : '▶ 开始';
    }, { primary: true });
    api.button('⏭ 直接比完', () => { let k = 0; while (!(race.doneA && race.doneB) && k++ < 5000) tick(); });

    const compact = W < 520;
    const panels = compact
      ? [{ x: 10, y: 4, w: W - 20, h: (H - 12) / 2 }, { x: 10, y: 8 + (H - 12) / 2, w: W - 20, h: (H - 12) / 2 }]
      : [{ x: 12, y: 6, w: (W - 36) / 2, h: H - 12 }, { x: 24 + (W - 36) / 2, y: 6, w: (W - 36) / 2, h: H - 12 }];

    function drawPanel(P, arr, title, cmp, theory, theoryLabel, done, color, hl) {
      const n = arr.length;
      const head = compact ? 34 : 80;
      g.rect(P.x, P.y, P.w, P.h, { fill: 'rgba(15,23,42,0.55)', stroke: C.faint, radius: 8 });
      if (!compact) {
        g.text(title, P.x + 10, P.y + 14, { size: 13, weight: 700, color });
        g.text(`比较 ${cmp} 次${done ? ' ✓' : ''}`, P.x + 10, P.y + 35, { size: 14, weight: 800, color: C.text, mono: true });
        g.text(theoryLabel, P.x + 10, P.y + 54, { size: 11, color: C.muted });
        // 比较次数进度条（以冒泡的 n(n−1)/2 为满格；白色刻线 = 理论值）
        const full = n * (n - 1) / 2, bw = P.w - 20;
        g.rect(P.x + 10, P.y + 66, bw, 7, { fill: C.faint, radius: 3 });
        g.rect(P.x + 10, P.y + 66, bw * Math.min(1, cmp / full), 7, { fill: color, radius: 3 });
        g.line(P.x + 10 + bw * Math.min(1, theory / full), P.y + 63, P.x + 10 + bw * Math.min(1, theory / full), P.y + 76, { color: C.text, width: 1.5 });
      } else {
        g.text(title, P.x + 10, P.y + 12, { size: 11, weight: 700, color });
        g.text(`比较 ${cmp} 次${done ? ' ✓' : ''}`, P.x + P.w - 10, P.y + 12, { size: 12, weight: 800, color: C.text, align: 'right', mono: true });
        g.text(theoryLabel, P.x + 10, P.y + 27, { size: 10, color: C.muted });
      }
      const bx = P.x + 8, by = P.y + head, bw = P.w - 16, bh = P.h - head - 8;
      const cwid = bw / n, gap = cwid > 6 ? 1.5 : 0.5;
      if (hl && hl.range) g.rect(bx + hl.range[0] * cwid, by, (hl.range[1] - hl.range[0]) * cwid, bh, { fill: api.alpha(C.violet, 0.12) });
      for (let i = 0; i < n; i++) {
        const h = arr[i] / n * bh;
        let col = api.alpha(C.sky, 0.75);
        if (done || (hl && hl.sorted != null && i >= hl.sorted)) col = api.alpha(C.emerald, 0.8);
        if (hl && hl.cmp && hl.cmp.indexOf(i) >= 0) col = hl.sw ? C.rose : C.amber;
        if (hl && hl.write === i) col = C.rose;
        g.rect(bx + i * cwid + gap / 2, by + bh - h, cwid - gap, h, { fill: col });
      }
    }

    api.frame(dt => {
      if (R.running && !(race.doneA && race.doneB)) {
        acc += dt * Math.pow(2, R.speed);
        let k = 0;
        while (acc >= 1 && k++ < 600) { acc -= 1; tick(); }
      }
      const n = R.n, fullB = n * (n - 1) / 2, nlog = n * Math.log2(n);
      if (race.doneA && race.doneB && !race.recorded) {
        race.recorded = true;
        R.history.push({ n, b: race.stA.cmp, m: race.stB.cmp });
        if (R.history.length > 8) R.history.shift();
        R.running = false; runBtn.label = '▶ 再比一次';
      }
      g.clear();
      const eA = race.evA, eB = race.evB;
      drawPanel(panels[0], race.A, compact ? '冒泡排序 O(n²)' : '冒泡排序  O(n²)', race.stA.cmp, fullB, `理论：n(n−1)/2 = ${fullB}`, race.doneA, C.amber,
        { cmp: eA ? [eA.i, eA.j] : null, sw: eA && eA.sw, sorted: race.doneA ? 0 : race.stA.sortedFrom });
      drawPanel(panels[1], race.B, compact ? '归并排序 O(n log n)' : '归并排序  O(n log n)', race.stB.cmp, nlog, `参照：n·log₂n ≈ ${Math.round(nlog)}`, race.doneB, C.violet,
        { range: eB ? [eB.lo, eB.hi] : null, write: eB ? eB.k : -1 });

      api.readout([
        { k: 'n', v: String(n), c: C.muted },
        { k: '冒泡比较', v: String(race.stA.cmp), c: C.amber },
        { k: 'n(n−1)/2', v: String(fullB), c: C.amber },
        { k: '归并比较', v: String(race.stB.cmp), c: C.violet },
        { k: 'n·log₂n', v: String(Math.round(nlog)), c: C.violet }
      ]);

      // 历史：找 n 翻倍的两次比赛
      const H2 = R.history;
      let pair = null;
      for (let i = H2.length - 1; i >= 0 && !pair; i--) {
        for (let j = H2.length - 1; j >= 0; j--) if (H2[j].n * 2 === H2[i].n) { pair = [H2[j], H2[i]]; break; }
      }
      if (race.doneA && race.doneB) {
        const last = H2[H2.length - 1];
        let msg = `n = ${n}：${B('amber', '冒泡')} ${race.stA.cmp} 次，${B('violet', '归并')} ${race.stB.cmp} 次（少了 ${api.fmt(race.stA.cmp / Math.max(1, race.stB.cmp), 1)} 倍）。`;
        if (pair && pair[1] === last) {
          const rb = pair[1].b / pair[0].b, rm = pair[1].m / pair[0].m;
          msg += ` 与 n = ${pair[0].n} 相比：n 翻倍，冒泡变成 <b>${api.fmt(rb, 2)} 倍</b>（n² 翻 4 倍），归并只变成 <b>${api.fmt(rm, 2)} 倍</b>（略多于 2 倍）。`;
          api.insight(msg, 'good');
        } else {
          msg += ' 冒泡要让每一对相邻元素反复比较，约 n²/2 次；归并“分成两半各自排好再合并”，只要约 n·log₂n 次。试试把 n 减半或翻倍再比一次。';
          api.insight(msg, n === 64 ? 'good' : 'info');
        }
      } else {
        api.insight(`两边每走一步都只做<b>一次比较</b>，所以这是按比较次数的公平赛跑。${B('amber', '黄色')}/${B('rose', '红色')}柱是正在比较/交换的元素，${B('emerald', '绿色')}是已排好的部分；归并的${B('violet', '紫色背景')}是正在合并的区段。`);
      }

      if (race.doneA && race.doneB && n === 64) api.complete('n64');
      if (pair) { const rb = pair[1].b / pair[0].b; if (rb >= 3.5 && rb <= 4.5) api.complete('quad'); }
    });
  }

  function binSearch(api) {
    const { g, C, W, H, store: S } = api;
    const newGame = demo => { S.srch = { secret: api.randInt(1, 1000), lo: 1, hi: 1000, guesses: [], done: false, demo, msg: '' }; demoAcc = 0; };
    let demoAcc = 0, hoverV = null, typed = '';
    if (!S.srch) newGame(false);
    const Q = () => S.srch;

    function guess(v, byUser) {
      const G = Q();
      if (G.done || (G.demo && byUser)) return;
      v = Math.round(v);
      if (!(v >= G.lo && v <= G.hi)) { G.msg = `${v} 已经被排除了（答案在 ${G.lo}~${G.hi} 之间）`; return; }
      G.msg = '';
      const before = G.hi - G.lo + 1, mid = Math.floor((G.lo + G.hi) / 2);
      let res;
      if (v === G.secret) { res = '猜中'; G.done = true; G.lo = G.hi = v; }
      else if (v > G.secret) { res = '大了'; G.hi = v - 1; }
      else { res = '小了'; G.lo = v + 1; }
      G.guesses.push({ v, res, before, after: G.hi - G.lo + 1, mid });
    }

    api.button('🎲 新游戏', () => newGame(false), { primary: true });
    api.button('🤖 看电脑二分演示', () => newGame(true));
    api.input({ label: '输入猜测', value: '', placeholder: '1~1000', maxLength: 4, width: 80, onInput: v => { typed = v; } });
    api.button('猜！', () => { const v = parseInt(typed, 10); if (Number.isFinite(v)) guess(v, true); });

    const compact = W < 520;
    const x0 = 24, x1 = W - 24;
    const oy = 44, zy = compact ? 132 : 150;
    const zoomMap = () => {
      const G = Q();
      const a = G.lo - 0.5, b = G.hi + 0.5;
      return { X: v => x0 + (v - a) / (b - a) * (x1 - x0), V: px => a + (px - x0) / (x1 - x0) * (b - a) };
    };
    const OX = v => x0 + (v - 0.5) / 1000 * (x1 - x0);
    const pickAt = p => {
      const G = Q();
      if (Math.abs(p.y - zy) < 30 && p.x >= x0 - 6 && p.x <= x1 + 6) return api.clamp(Math.round(zoomMap().V(p.x)), G.lo, G.hi);
      if (Math.abs(p.y - oy) < 22 && p.x >= x0 - 6 && p.x <= x1 + 6) return api.clamp(Math.round(0.5 + (p.x - x0) / (x1 - x0) * 1000), 1, 1000);
      return null;
    };
    api.pointer({
      down(p) { const v = pickAt(p); if (v != null) guess(v, true); },
      move(p) { hoverV = Q().done || Q().demo ? null : pickAt(p); api.setCursor(hoverV != null ? 'pointer' : 'default'); },
      leave() { hoverV = null; }
    });

    api.frame(dt => {
      const G = Q();
      if (G.demo && !G.done) {
        demoAcc += dt;
        if (demoAcc >= 0.9) { demoAcc = 0; guess(Math.floor((G.lo + G.hi) / 2), false); }
      }
      const count = G.hi - G.lo + 1;
      const worstLeft = G.done ? 0 : Math.ceil(Math.log2(count + 1));
      g.clear();
      // —— 总览数轴 1~1000
      g.text('总览 1 ~ 1000', x0, oy - 22, { size: 11, color: C.muted });
      g.line(x0, oy, x1, oy, { color: C.axis, width: 2 });
      g.rect(OX(G.lo - 0.5), oy - 7, Math.max(2, OX(G.hi + 0.5) - OX(G.lo - 0.5)), 14, { fill: api.alpha(C.sky, 0.35), radius: 3 });
      [1, 250, 500, 750, 1000].forEach(v => g.text(String(v), OX(v), oy + 16, { size: 10, color: C.dim, align: 'center', mono: true }));
      G.guesses.forEach(q => g.line(OX(q.v), oy - 10, OX(q.v), oy + 10, { color: q.res === '大了' ? C.rose : q.res === '小了' ? C.amber : C.emerald, width: 2 }));
      // —— 放大数轴：只显示还可能的范围 [lo, hi]
      const Z = zoomMap();
      g.text(G.done ? '答案' : `放大：还可能是 ${G.lo} ~ ${G.hi}（共 ${count} 个数）`, x0, zy - 34, { size: 12, color: C.sky, weight: 700 });
      g.rect(x0, zy - 12, x1 - x0, 24, { fill: api.alpha(C.sky, 0.14), stroke: api.alpha(C.sky, 0.5), radius: 6 });
      const step = api.niceStep(count, compact ? 5 : 10);
      const tickStep = Math.max(1, step);
      for (let v = Math.ceil(G.lo / tickStep) * tickStep; v <= G.hi; v += tickStep) {
        g.line(Z.X(v), zy + 12, Z.X(v), zy + 17, { color: C.dim, width: 1 });
        if (count <= 1 || Z.X(v) - Z.X(G.lo) > 18 && Z.X(G.hi) - Z.X(v) > 18) g.text(String(v), Z.X(v), zy + 26, { size: 10, color: C.dim, align: 'center', mono: true });
      }
      g.text(String(G.lo), x0, zy + 26, { size: 11, color: C.sky, align: 'left', mono: true, weight: 700 });
      if (count > 1) g.text(String(G.hi), x1, zy + 26, { size: 11, color: C.sky, align: 'right', mono: true, weight: 700 });
      if (!G.done && count > 2) {
        const mid = Math.floor((G.lo + G.hi) / 2);
        g.line(Z.X(mid), zy - 14, Z.X(mid), zy + 14, { color: C.violet, width: 1.5, dash: [3, 3] });
        g.text(`中点 ${mid}`, Z.X(mid), zy - 20, { size: 10, color: C.violet, align: 'center' });
      }
      if (hoverV != null && !G.done) {
        const hx = hoverV >= G.lo && hoverV <= G.hi ? Z.X(hoverV) : null;
        if (hx != null) {
          g.circle(hx, zy, 7, { fill: C.amber, stroke: '#fff', width: 2 });
          g.text(`猜 ${hoverV}?`, api.clamp(hx, x0 + 24, x1 - 24), zy + 42, { size: 12, color: C.amber, align: 'center', weight: 700, bg: C.bg });
        }
      }
      if (G.done) g.text(String(G.secret), (x0 + x1) / 2, zy, { size: 18, color: C.emerald, weight: 800, align: 'center' });
      // —— 猜测记录
      let cx = x0, cy = zy + (compact ? 62 : 70);
      g.text(G.demo ? '电脑的猜测（每次都猜中点）：' : '你的猜测：', x0, cy - 18, { size: 11, color: C.muted });
      // 记录太多时只显示能放下的最后几条
      const chipW = (q, i) => g.measure(`${i + 1}. ${q.v} ${q.res}`, { size: 11 }) + 14;
      const maxRows = Math.max(1, Math.floor((H - 44 - cy) / 24) + 1);
      let first = 0;
      for (;;) {
        let rowsUsed = 1, xx = x0;
        for (let i = first; i < G.guesses.length; i++) { const w = chipW(G.guesses[i], i); if (xx + w > x1) { rowsUsed++; xx = x0; } xx += w + 6; }
        if (rowsUsed <= maxRows || first >= G.guesses.length - 1) break;
        first++;
      }
      G.guesses.forEach((q, i) => {
        if (i < first) return;
        const s = `${i + 1}. ${q.v} ${q.res}`;
        const w = g.measure(s, { size: 11 }) + 14;
        if (cx + w > x1) { cx = x0; cy += 24; }
        const col = q.res === '大了' ? C.rose : q.res === '小了' ? C.amber : C.emerald;
        g.rect(cx, cy - 10, w, 20, { fill: api.alpha(col, 0.15), stroke: col, radius: 6 });
        g.text(s, cx + 7, cy, { size: 11, color: col });
        cx += w + 6;
      });
      if (!G.guesses.length) g.text(G.demo ? '…' : '点击上面的数轴（或输入数字）开始猜', x0, cy, { size: 11, color: C.dim });
      if (G.msg && !G.done) g.text(G.msg, x0, H - 32, { size: 11, color: C.red });
      // 区间折半链
      const chain = [1000];
      while (chain[chain.length - 1] > 1) chain.push(Math.floor(chain[chain.length - 1] / 2));
      if (!compact) g.text(`每次猜中点：${chain.join(' → ')}，最多 ${Math.ceil(Math.log2(1001))} 次`, x1, H - 14, { size: 10, color: C.violet, align: 'right' });

      api.readout([
        { k: '已猜', v: `${G.guesses.length} 次`, c: C.amber },
        { k: '范围', v: G.done ? String(G.secret) : `${G.lo} ~ ${G.hi}`, c: C.sky },
        { k: '剩余', v: `${count} 个数`, c: C.sky },
        { k: '最坏还需', v: G.done ? '0 次（已猜中）' : `⌈log₂(${count}+1)⌉ = ${worstLeft} 次`, c: C.violet }
      ]);

      const last = G.guesses[G.guesses.length - 1];
      if (G.done) {
        const k = G.guesses.length;
        api.insight(G.demo
          ? `电脑用了 ${k} 次。它每次都猜中点，每次排除一半：1000 → 500 → 250 → … → 1，最多 ⌈log₂1001⌉ = <b>10</b> 次。数量翻倍（2000 个数）也只多猜 1 次——这就是 <b>O(log n)</b>。`
          : `${k} 次猜中！${k <= 10 ? '在 10 次以内——你用的正是二分的思路。' : '超过了 10 次：试试每次都猜剩余范围的正中间。'}二分查找每次排除一半，所以 n 个数最多猜 ⌈log₂(n+1)⌉ 次。`, k <= 10 || G.demo ? 'good' : 'warn');
      } else if (last) {
        const offMid = Math.abs(last.v - last.mid) > Math.max(1, last.before * 0.08);
        api.insight(`“${last.res}”：范围从 ${last.before} 个数缩小到 <b>${last.after}</b> 个。${offMid ? `你猜的 ${last.v} 离中点 ${last.mid} 较远——如果运气不好，答案落在大的那一侧，剩下的会比一半多。` : '猜在中点附近，不论“大了”还是“小了”都能排除约一半。'}`, offMid ? 'warn' : 'info');
      } else {
        api.insight('电脑心里想了一个 1~1000 的整数，每次猜完告诉你“大了”还是“小了”。最聪明的策略<b>最多只要 10 次</b>——你能做到吗？');
      }

      if (G.done && !G.demo && G.guesses.length <= 10) api.complete('guess10');
    });
  }

  /* ---------------- Dijkstra ---------------- */
  const DJ_NODES = [
    [0.03, 0.5], [0.24, 0.08], [0.24, 0.92], [0.45, 0.48], [0.56, 0.05], [0.6, 0.94], [0.77, 0.48], [0.95, 0.08], [0.97, 0.84]
  ];
  const DJ_EDGES = [
    [0, 1, 4], [0, 2, 2], [1, 2, 1], [1, 3, 5], [2, 3, 8], [1, 4, 6], [3, 4, 2], [2, 5, 10], [3, 5, 3],
    [3, 6, 6], [4, 6, 1], [4, 7, 7], [5, 6, 2], [5, 8, 5], [6, 7, 3], [6, 8, 4], [7, 8, 2]
  ];
  const LET = 'ABCDEFGHI';

  function dijkstraEvents(n, edges, s) {
    const adj = Array.from({ length: n }, () => []);
    edges.forEach(([a, b, w], id) => { adj[a].push({ v: b, w, id }); adj[b].push({ v: a, w, id }); });
    const dist = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), prevE = new Array(n).fill(-1), done = new Array(n).fill(false);
    dist[s] = 0;
    const ev = [];
    const snap = () => ({ dist: dist.slice(), prev: prev.slice(), prevE: prevE.slice(), done: done.slice() });
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0) break;
      done[u] = true;
      ev.push(Object.assign({ type: 'pick', u }, snap()));
      for (const { v, w, id } of adj[u]) {
        if (done[v]) continue;
        const old = dist[v], nd = dist[u] + w, improved = nd < old;
        if (improved) { dist[v] = nd; prev[v] = u; prevE[v] = id; }
        ev.push(Object.assign({ type: 'relax', u, v, e: id, old, nd, improved }, snap()));
      }
    }
    return ev;
  }

  function dijkstra(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.dj) S.dj = { s: 0, t: 8, w: DJ_EDGES.map(e => e[2]), k: -1, auto: true, setWhat: 's', changed: false };
    const D = S.dj;
    let ev = [], acc = 0;
    const edges = () => DJ_EDGES.map((e, i) => [e[0], e[1], D.w[i]]);
    const rebuild = () => { ev = dijkstraEvents(DJ_NODES.length, edges(), D.s); D.k = -1; acc = 0; };
    rebuild();

    api.choice({ label: '点击节点设为', value: D.setWhat, options: [{ value: 's', label: '起点' }, { value: 't', label: '终点' }], onChange: v => { D.setWhat = v; } });
    api.button('单步 →', () => { D.auto = false; autoBtn.label = '▶ 自动'; if (D.k < ev.length - 1) D.k++; });
    const autoBtn = api.button(D.auto ? '⏸ 暂停' : '▶ 自动', () => {
      if (D.k >= ev.length - 1) { D.k = -1; acc = 0; D.auto = true; } else D.auto = !D.auto;
      autoBtn.label = D.auto ? '⏸ 暂停' : '▶ 自动';
    }, { primary: true });
    api.button('↺ 重来', () => { D.k = -1; acc = 0; });
    api.note('提示：点击边上的数字可以修改该边的长度（1~9 循环）。');

    const compact = W < 520;
    const r = compact ? 12 : 16;
    const L = r + 12, T = r + 26, Bm = r + 30;
    const P = i => [L + DJ_NODES[i][0] * (W - 2 * L), T + DJ_NODES[i][1] * (H - T - Bm)];
    const mid = i => { const [a, b] = DJ_EDGES[i]; const pa = P(a), pb = P(b); return [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2]; };
    const nodeAt = p => { for (let i = 0; i < DJ_NODES.length; i++) { const q = P(i); if (Math.hypot(p.x - q[0], p.y - q[1]) <= r + 4) return i; } return -1; };
    const edgeAt = p => { for (let i = 0; i < DJ_EDGES.length; i++) { const q = mid(i); if (Math.hypot(p.x - q[0], p.y - q[1]) <= 11) return i; } return -1; };
    api.pointer({
      down(p) {
        const nd = nodeAt(p);
        if (nd >= 0) {
          if (D.setWhat === 's') { if (nd !== D.t) D.s = nd; } else if (nd !== D.s) D.t = nd;
          D.changed = D.changed || !(D.s === 0 && D.t === 8);
          rebuild(); D.auto = true; autoBtn.label = '⏸ 暂停';
          return;
        }
        const e = edgeAt(p);
        if (e >= 0) { D.w[e] = D.w[e] % 9 + 1; D.changed = true; rebuild(); D.auto = true; autoBtn.label = '⏸ 暂停'; }
      },
      move(p) { api.setCursor(nodeAt(p) >= 0 || edgeAt(p) >= 0 ? 'pointer' : 'default'); }
    });

    api.frame(dt => {
      if (D.auto && D.k < ev.length - 1) {
        acc += dt * 1.6;
        if (acc >= 1) { acc = 0; D.k++; }
      } else if (D.auto) { D.auto = false; autoBtn.label = '▶ 重播'; }
      const n = DJ_NODES.length, E = edges();
      const st = D.k >= 0 ? ev[D.k] : { dist: Array.from({ length: n }, (_, i) => (i === D.s ? 0 : Infinity)), prev: new Array(n).fill(-1), prevE: new Array(n).fill(-1), done: new Array(n).fill(false) };
      const cur = D.k >= 0 ? ev[D.k] : null;
      const found = st.done[D.t];
      const pathE = new Set(), pathN = [];
      if (found) { let v = D.t; pathN.push(v); while (v !== D.s && st.prev[v] >= 0) { pathE.add(st.prevE[v]); v = st.prev[v]; pathN.push(v); } pathN.reverse(); }
      const treeE = new Set(st.prevE.filter(x => x >= 0));

      g.clear();
      // 边
      E.forEach(([a, b], i) => {
        const pa = P(a), pb = P(b);
        let color = C.faint, width = 2, dash = null;
        if (treeE.has(i)) { color = api.alpha(C.emerald, 0.55); width = 3; }
        if (pathE.has(i)) { color = C.amber; width = 5.5; }
        if (cur && cur.type === 'relax' && cur.e === i) { color = cur.improved ? C.amber : C.muted; width = 4; dash = cur.improved ? null : [6, 5]; }
        g.line(pa[0], pa[1], pb[0], pb[1], { color, width, dash });
      });
      E.forEach(([, , w], i) => {
        const q = mid(i);
        g.circle(q[0], q[1], 9.5, { fill: '#0b1220', stroke: C.faint, width: 1 });
        g.text(String(w), q[0], q[1] + 0.5, { size: 11, color: C.text, align: 'center', mono: true, weight: 700 });
      });
      // 节点
      for (let i = 0; i < n; i++) {
        const [x, y] = P(i);
        const isCur = cur && cur.u === i;
        g.circle(x, y, r, { fill: st.done[i] ? api.alpha(C.emerald, 0.35) : '#1e293b', stroke: isCur ? C.amber : i === D.s ? C.sky : i === D.t ? C.rose : C.dim, width: isCur || i === D.s || i === D.t ? 3 : 1.5 });
        g.text(LET[i], x, y + 0.5, { size: compact ? 12 : 14, weight: 800, color: C.text, align: 'center' });
        const dv = st.dist[i];
        const lbl = dv === Infinity ? '∞' : String(dv);
        const hi = cur && cur.type === 'relax' && cur.v === i && cur.improved;
        g.text(lbl, x, y - r - 9, { size: 11, mono: true, weight: 700, align: 'center', color: hi ? C.amber : st.done[i] ? C.emerald : C.muted, bg: C.bg });
        if (i === D.s) g.text('起点', x, y + r + 9, { size: 10, color: C.sky, align: 'center' });
        if (i === D.t) g.text('终点', x, y + r + 9, { size: 10, color: C.rose, align: 'center' });
      }
      // 底部状态
      let status;
      if (found) status = `最短路径：${pathN.map(i => LET[i]).join(' → ')}，总长 ${st.dist[D.t]}`;
      else if (!cur) status = `从 ${LET[D.s]} 出发：起点距离 0，其余先记为 ∞`;
      else if (cur.type === 'pick') status = `确定 ${LET[cur.u]}：它是未确定节点中距离最小的（${cur.dist[cur.u]}）`;
      else status = `检查 ${LET[cur.u]}–${LET[cur.v]}：${cur.dist[cur.u]} + ${E[cur.e][2]} = ${cur.nd} ${cur.improved ? '< ' + (cur.old === Infinity ? '∞' : cur.old) + '，更新！' : '≥ ' + cur.old + '，不更新'}`;
      g.text(status, W / 2, H - 12, { size: compact ? 11 : 12, color: found ? C.amber : C.text, align: 'center', weight: 700 });

      const doneCnt = st.done.filter(Boolean).length;
      api.readout([
        { k: '起点 → 终点', v: `${LET[D.s]} → ${LET[D.t]}`, c: C.sky },
        { k: '步骤', v: `${D.k + 1} / ${ev.length}`, c: C.muted },
        { k: '已确定', v: `${doneCnt} 个节点`, c: C.emerald },
        { k: '最短距离', v: found ? String(st.dist[D.t]) : '计算中', c: C.amber }
      ]);

      if (found) {
        const hops = pathN.length - 1;
        api.insight(`终点 ${LET[D.t]} 已被确定，最短距离 = <b>${st.dist[D.t]}</b>，路线 ${pathN.map(i => LET[i]).join(' → ')}（${hops} 条边）。${B('emerald', '绿色边')}组成“最短路径树”：每个已确定节点都记住了自己是从哪里来的，倒着追溯就得到路线。注意最短的路线不一定是边数最少的。`, 'good');
      } else if (cur && cur.type === 'pick') {
        api.insight(`Dijkstra 的核心：每次从<b>未确定</b>的节点中选距离最小的（这里是 ${LET[cur.u]}，距离 ${cur.dist[cur.u]}）。因为所有边长都是正数，绕别的路只会更长，所以它的距离已经不可能再缩短，可以“确定”下来。`);
      } else if (cur) {
        api.insight(`“松弛”：经过 ${LET[cur.u]} 到 ${LET[cur.v]} 的距离 = ${cur.dist[cur.u]} + ${E[cur.e][2]} = ${cur.nd}。${cur.improved ? `比原来的 ${cur.old === Infinity ? '∞' : cur.old} 短，于是更新为 ${cur.nd}，并记住“${LET[cur.v]} 从 ${LET[cur.u]} 来”。` : `不比原来的 ${cur.old} 短，保持不变。`}`);
      } else {
        api.insight('点「单步」或「自动」运行 Dijkstra 算法。每个节点上方的数字是“目前已知的最短距离”。也可以先点击节点换起点/终点，或点击边上的数字改边长。');
      }

      if (found && D.changed) api.complete('path');
    });
  }

  defineLab('computer_science', {
    title: '算法效率实验台',
    intro: '同一个问题，不同的算法可能快慢差上千倍。计算机科学用<b>操作次数随规模 n 怎样增长</b>来衡量算法：O(log n) 的二分查找、O(n log n) 的归并排序、O(n²) 的冒泡排序……n 越大差距越惊人。',
    modes: [
      { id: 'sort', label: '排序比赛' },
      { id: 'search', label: '二分查找' },
      { id: 'dijkstra', label: '最短路径' }
    ],
    steps: {
      sort: [
        '冒泡排序和归并排序同时排同一组数据，每走一步各做一次比较',
        `看两边的比较次数：${B('amber', '冒泡')} ≈ n²/2，${B('violet', '归并')} ≈ n·log₂n`,
        '用滑块改变 n（8~64），再比一次；「⏭ 直接比完」可以跳过动画'
      ],
      search: [
        '电脑想了一个 1~1000 的整数，点击数轴（或输入数字）来猜',
        `每次得到“大了/小了”，${B('sky', '蓝色范围')}缩小；下方数轴会放大剩余范围`,
        `试试每次都猜${B('violet', '中点')}；点「看电脑二分演示」看最优策略`
      ],
      dijkstra: [
        '点「单步」一步步执行 Dijkstra，或「自动」播放',
        `节点上方数字 = 目前已知最短距离；${B('emerald', '绿色')} = 已确定，${B('amber', '黄框')} = 正在处理`,
        '选择「起点/终点」后点击节点更换；点击边上的数字修改边长',
        `终点被确定后，${B('amber', '黄色粗线')}就是最短路径`
      ]
    },
    missions: [
      { id: 'n64', text: '用 n = 64 完整跑完一场比赛，看归并的比较次数远少于冒泡' },
      { id: 'quad', text: '跑两场 n 相差一倍的比赛（如 32 和 64），验证冒泡的比较次数约变成 4 倍' },
      { id: 'guess10', text: '在二分查找里自己猜，10 次以内猜中电脑的数' },
      { id: 'path', text: '换一组起点/终点（或改一条边长），用 Dijkstra 找到最短路径' }
    ],
    setup(api) {
      if (api.mode === 'search') return binSearch(api);
      if (api.mode === 'dijkstra') return dijkstra(api);
      return sortRace(api);
    }
  });

  /* ======================================================================
   * 5. 机器学习与人工智能（machine_learning）：线性回归 · 神经网络分类
   * ==================================================================== */
  function makeRegData(api) {
    const pts = [];
    for (let i = 0; i < 14; i++) {
      const x = -4.5 + 9 * (i + api.rand(0.1, 0.9)) / 14;
      pts.push({ x, y: 0.6 * x + 0.8 + api.gauss() * 0.8 });
    }
    return pts;
  }
  function lsq(pts) {   // 最小二乘闭式解
    const m = pts.length;
    if (m < 2) return null;
    let sx = 0, sy = 0;
    pts.forEach(p => { sx += p.x; sy += p.y; });
    const mx = sx / m, my = sy / m;
    let sxx = 0, sxy = 0;
    pts.forEach(p => { sxx += (p.x - mx) * (p.x - mx); sxy += (p.x - mx) * (p.y - my); });
    if (sxx < 1e-9) return null;
    const w = sxy / sxx, b = my - w * mx;
    return { w, b, L: mse(pts, w, b) };
  }
  function mse(pts, w, b) {
    if (!pts.length) return 0;
    let s = 0;
    pts.forEach(p => { const e = w * p.x + b - p.y; s += e * e; });
    return s / pts.length;
  }

  function regression(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.reg) S.reg = { pts: makeRegData(api), w: 0, b: 0, eta: 0.03, training: false, it: 0, hist: [], byHand: false, userTrained: false, showOpt: false, status: '' };
    const R = S.reg;
    const compact = W < 520;
    const cs = g.coords({ xmin: -5, xmax: 5, ymin: -5, ymax: 6, left: 34, top: 12, right: 12, bottom: 24 });
    const HX1 = -3.5, HX2 = 3.5;   // 直线上两个拖动把手的横坐标
    let acc = 0, drag = 0;

    const sW = api.slider({ label: '斜率 w', min: -3, max: 3, step: 0.01, value: R.w, onInput: v => { R.w = v; manual(); } });
    const sB = api.slider({ label: '截距 b', min: -5, max: 5, step: 0.01, value: R.b, onInput: v => { R.b = v; manual(); } });
    api.slider({ label: '学习率 η', min: 0.005, max: 0.2, step: 0.005, value: R.eta, onInput: v => { R.eta = v; } });
    const trainBtn = api.button(R.training ? '⏸ 暂停' : '▶ 训练（梯度下降）', () => {
      R.training = !R.training;
      if (R.training) { R.userTrained = true; R.status = ''; }
      trainBtn.label = R.training ? '⏸ 暂停' : '▶ 训练（梯度下降）';
    }, { primary: true });
    api.button('↺ 模型归零', () => { R.w = 0; R.b = 0; R.it = 0; R.hist = []; R.byHand = false; R.status = ''; syncSliders(); });
    api.button('🎲 新数据', () => { R.pts = makeRegData(api); R.hist = []; R.it = 0; });
    api.toggle({ label: '显示最优直线', value: R.showOpt, onChange: v => { R.showOpt = v; } });

    function syncSliders() { sW.value = api.clamp(R.w, -3, 3); sB.value = api.clamp(R.b, -5, 5); }
    function manual() { R.byHand = true; R.status = ''; if (R.training) { R.training = false; trainBtn.label = '▶ 训练（梯度下降）'; } }
    function gdStep() {
      const m = R.pts.length;
      if (!m) return;
      let gw = 0, gb = 0;
      R.pts.forEach(p => { const e = R.w * p.x + R.b - p.y; gw += e * p.x; gb += e; });
      R.w -= R.eta * 2 * gw / m;
      R.b -= R.eta * 2 * gb / m;
      R.it++;
      R.byHand = false;
      const L = mse(R.pts, R.w, R.b);
      if (!Number.isFinite(L) || L > 1e6) {
        R.status = 'div'; R.training = false; trainBtn.label = '▶ 训练（梯度下降）';
        R.w = 0; R.b = 0; R.hist = [];
        return;
      }
      R.hist.push(L);
      if (R.hist.length > 300) R.hist.shift();
    }

    const hp = i => { const x = i === 1 ? HX1 : HX2; return [cs.X(x), cs.Y(R.w * x + R.b)]; };
    api.pointer({
      down(p) {
        for (const i of [1, 2]) { const q = hp(i); if (Math.hypot(p.x - q[0], p.y - q[1]) < 13) { drag = i; return; } }
        if (!cs.inside(p.x, p.y)) return;
        const k = R.pts.findIndex(q => Math.hypot(cs.X(q.x) - p.x, cs.Y(q.y) - p.y) < 9);
        if (k >= 0) R.pts.splice(k, 1);
        else R.pts.push({ x: cs.fromX(p.x), y: cs.fromY(p.y) });
      },
      move(p) {
        const nearH = [1, 2].some(i => { const q = hp(i); return Math.hypot(p.x - q[0], p.y - q[1]) < 13; });
        api.setCursor(drag ? 'grabbing' : nearH ? 'grab' : cs.inside(p.x, p.y) ? 'crosshair' : 'default');
        if (!drag) return;
        const y = api.clamp(cs.fromY(p.y), cs.ymin, cs.ymax);
        const x1 = drag === 1 ? HX1 : HX2, x2 = drag === 1 ? HX2 : HX1;
        const y2 = R.w * x2 + R.b;
        R.w = api.clamp((y2 - y) / (x2 - x1), -3, 3);
        R.b = api.clamp(y2 - R.w * x2, -5, 5);
        syncSliders();
        manual();
      },
      up() { drag = 0; }
    });

    api.frame(dt => {
      if (R.training) {
        acc += dt * 20;
        let k = 0;
        while (acc >= 1 && k++ < 10 && R.training) { acc -= 1; gdStep(); }
        syncSliders();
      }
      const opt = lsq(R.pts);
      const L = mse(R.pts, R.w, R.b);
      g.clear();
      cs.grid(1);
      cs.axes({ xstep: 1, ystep: 1 });
      // 残差（红竖线）与数据点
      R.pts.forEach(p => cs.line(p.x, p.y, p.x, R.w * p.x + R.b, { color: C.rose, width: 1.6, alpha: 0.8 }));
      if (R.showOpt && opt) cs.plot(x => opt.w * x + opt.b, { color: C.emerald, width: 2, dash: [7, 5] });
      cs.plot(x => R.w * x + R.b, { color: C.amber, width: 3 });
      R.pts.forEach(p => g.circle(cs.X(p.x), cs.Y(p.y), 5, { fill: C.sky, stroke: '#0b1220', width: 1.5 }));
      for (const i of [1, 2]) { const q = hp(i); if (q[1] > cs.top - 4 && q[1] < cs.top + cs.height + 4) g.circle(q[0], q[1], 8, { fill: C.amber, stroke: '#fff', width: 2 }); }
      g.text(`y = ${api.fmt(R.w, 2)}x ${R.b < 0 ? '−' : '+'} ${api.fmt(Math.abs(R.b), 2)}`, cs.left + cs.width - 8, cs.top + 12, { size: 13, color: C.amber, weight: 700, align: 'right', bg: C.bg });
      // 损失曲线小窗
      const iw = compact ? 118 : 170, ih = compact ? 54 : 70, ix = cs.left + 8, iy = cs.top + 6;
      g.rect(ix, iy, iw, ih, { fill: 'rgba(15,23,42,0.92)', stroke: C.faint, radius: 6 });
      g.text('损失曲线（均方误差）', ix + 6, iy + 10, { size: 10, color: C.muted });
      if (R.hist.length > 1) {
        const top = Math.max(...R.hist, opt ? opt.L : 0) * 1.05 || 1;
        const pts = R.hist.map((v, i) => [ix + 6 + i / (R.hist.length - 1) * (iw - 12), iy + ih - 6 - v / top * (ih - 24)]);
        if (opt) { const yy = iy + ih - 6 - opt.L / top * (ih - 24); g.line(ix + 6, yy, ix + iw - 6, yy, { color: C.emerald, width: 1, dash: [3, 3] }); }
        g.polyline(pts, { color: C.rose, width: 1.6 });
      } else {
        g.text('点「训练」后出现', ix + 6, iy + ih / 2 + 6, { size: 10, color: C.dim });
      }

      const ratio = opt && opt.L > 0 ? L / opt.L : NaN;
      api.readout([
        { k: 'w', v: api.fmt(R.w, 3), c: C.amber },
        { k: 'b', v: api.fmt(R.b, 3), c: C.amber },
        { k: '损失 L', v: api.fmt(L, 4), c: C.rose },
        { k: '最优 L*', v: opt ? api.fmt(opt.L, 4) : '—', c: C.emerald },
        { k: 'L / L*', v: Number.isFinite(ratio) ? api.fmt(ratio, 3) : '—', c: C.muted },
        { k: '迭代', v: String(R.it), c: C.muted }
      ]);

      if (R.status === 'div') {
        api.insight('学习率太大：参数越更新越离谱，损失爆炸（和「最优化」实验里 η 太大时一模一样）。模型已归零，把 η 调小再训练。', 'bad');
      } else if (!opt) {
        api.insight('至少需要 2 个横坐标不同的点才能拟合直线。点击空白处添加数据点。', 'warn');
      } else if (!R.byHand && R.it > 0 && ratio <= 1.01) {
        api.insight(`训练完成：w ≈ ${api.fmt(R.w, 3)}，b ≈ ${api.fmt(R.b, 3)}，与最小二乘公式算出的最优解 w* = ${api.fmt(opt.w, 3)}、b* = ${api.fmt(opt.b, 3)} 几乎一样。机器学习的“学习”，本质就是<b>用梯度下降把损失函数降到最低</b>。`, 'good');
      } else if (R.byHand && ratio <= 1.2) {
        api.insight(`手调得不错！损失只比最优值高 ${api.fmt((ratio - 1) * 100, 1)}%。可是只有 2 个参数时手调都不容易——真实的神经网络有上亿个参数，只能靠梯度下降自动调。`, 'good');
      } else if (R.training) {
        api.insight(`每次迭代算出损失对 w、b 的偏导数（梯度）：∂L/∂w = (2/m)Σ(ŷ − y)x，∂L/∂b = (2/m)Σ(ŷ − y)，再让 w ← w − η·∂L/∂w、b ← b − η·∂L/∂b。${B('rose', '损失曲线')}一路下降，逼近${B('emerald', '最优值 L*')}。`);
      } else {
        api.insight(`损失 L = 所有${B('rose', '红色残差')}长度的平方的平均值（均方误差）。拖动${B('amber', '直线上的两个把手')}或滑块调 w、b，看损失怎样变化；点击空白处加点、点击已有的点删除它。`);
      }

      if (opt && R.userTrained && !R.byHand && R.it > 0 && L <= 1.01 * opt.L + 1e-9) api.complete('train');
      if (opt && R.byHand && L <= 1.2 * opt.L + 1e-9) api.complete('hand');
    });
  }

  /* ---------------- 神经网络分类 ---------------- */
  function makeNNData(api, kind) {
    const P = [];
    if (kind === 'xor') {
      for (let i = 0; i < 120; i++) {
        const sx = i % 2 ? 1 : -1, sy = (i >> 1) % 2 ? 1 : -1;
        P.push({ x: sx * api.rand(0.12, 0.92), y: sy * api.rand(0.12, 0.92), c: sx * sy > 0 ? 1 : 0 });
      }
    } else if (kind === 'circle') {
      for (let i = 0; i < 70; i++) { const a = api.rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * 0.38; P.push({ x: r * Math.cos(a), y: r * Math.sin(a), c: 0 }); }
      for (let i = 0; i < 90; i++) { const a = api.rand(0, Math.PI * 2), r = api.rand(0.62, 0.92); P.push({ x: r * Math.cos(a), y: r * Math.sin(a), c: 1 }); }
    } else {
      for (let i = 0; i < 60; i++) P.push({ x: api.clamp(-0.4 + api.gauss() * 0.2, -1, 1), y: api.clamp(0.3 + api.gauss() * 0.2, -1, 1), c: 0 });
      for (let i = 0; i < 60; i++) P.push({ x: api.clamp(0.4 + api.gauss() * 0.2, -1, 1), y: api.clamp(-0.3 + api.gauss() * 0.2, -1, 1), c: 1 });
    }
    return P;
  }
  const NH = 8;   // 隐藏层神经元个数
  function makeNet(api, hidden) {
    const n = hidden ? NH * 4 + 1 : 3;
    const net = { hidden, n, p: new Float64Array(n), m: new Float64Array(n), v: new Float64Array(n), t: 0 };
    if (hidden) {
      for (let j = 0; j < NH; j++) {
        net.p[j * 2] = api.gauss() * 1.5; net.p[j * 2 + 1] = api.gauss() * 1.5;   // W₁
        net.p[NH * 2 + j] = api.gauss() * 0.3;                                    // b₁
        net.p[NH * 3 + j] = api.gauss() * 0.5;                                    // W₂
      }
    } else {
      net.p[0] = api.gauss() * 0.3; net.p[1] = api.gauss() * 0.3;
    }
    return net;
  }
  /** 前向传播：返回输出层的 z（sigmoid 之前）；hb 用来存隐藏层激活值 */
  function netZ(net, x, y, hb) {
    const p = net.p;
    if (!net.hidden) return p[0] * x + p[1] * y + p[2];
    let z = p[NH * 4];
    for (let j = 0; j < NH; j++) {
      const a = Math.tanh(p[j * 2] * x + p[j * 2 + 1] * y + p[NH * 2 + j]);
      if (hb) hb[j] = a;
      z += p[NH * 3 + j] * a;
    }
    return z;
  }
  const sigm = z => 1 / (1 + Math.exp(-z));
  /** 一次全批量训练：交叉熵损失 + 反向传播 + Adam 更新 */
  function trainStep(net, data, lr) {
    const { n, p } = net, grad = new Float64Array(n), hb = new Float64Array(NH);
    let loss = 0, correct = 0;
    const m = data.length;
    if (!m) return { loss: 0, acc: 1 };
    for (const d of data) {
      const z = netZ(net, d.x, d.y, hb), q = sigm(z);
      loss += d.c ? Math.log1p(Math.exp(-z)) : Math.log1p(Math.exp(z));
      if ((q >= 0.5) === (d.c === 1)) correct++;
      const dz = (q - d.c) / m;                 // ∂损失/∂z
      if (!net.hidden) { grad[0] += dz * d.x; grad[1] += dz * d.y; grad[2] += dz; continue; }
      grad[NH * 4] += dz;
      for (let j = 0; j < NH; j++) {
        grad[NH * 3 + j] += dz * hb[j];
        const da = dz * p[NH * 3 + j] * (1 - hb[j] * hb[j]);   // 链式法则穿过 tanh
        grad[j * 2] += da * d.x; grad[j * 2 + 1] += da * d.y; grad[NH * 2 + j] += da;
      }
    }
    net.t++;
    const b1 = 0.9, b2 = 0.999, c1 = 1 - Math.pow(b1, net.t), c2 = 1 - Math.pow(b2, net.t);
    for (let i = 0; i < n; i++) {
      net.m[i] = b1 * net.m[i] + (1 - b1) * grad[i];
      net.v[i] = b2 * net.v[i] + (1 - b2) * grad[i] * grad[i];
      p[i] -= lr * (net.m[i] / c1) / (Math.sqrt(net.v[i] / c2) + 1e-8);
    }
    return { loss: loss / m, acc: correct / m };
  }

  function neural(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.nn) S.nn = { preset: 'blobs', model: 'linear', pts: null, cls: 0, training: true, modified: false, net: null, it: 0, loss: NaN, acc: NaN, hist: [] };
    const N = S.nn;
    if (!N.pts) N.pts = makeNNData(api, N.preset);
    const reinit = () => { N.net = makeNet(api, N.model === 'hidden'); N.it = 0; N.hist = []; N.loss = NaN; N.acc = NaN; dirty = true; };
    let dirty = true, frameNo = 0;
    if (!N.net) reinit();

    api.choice({ label: '数据', value: N.preset, options: [{ value: 'blobs', label: '两团' }, { value: 'xor', label: '异或 XOR' }, { value: 'circle', label: '圆环' }], onChange: v => { N.preset = v; N.pts = makeNNData(api, v); N.modified = false; reinit(); } });
    api.choice({ label: '模型', value: N.model, options: [{ value: 'linear', label: '无隐藏层' }, { value: 'hidden', label: '1 个隐藏层（8 个 tanh）' }], onChange: v => { N.model = v; reinit(); } });
    api.choice({ label: '点击添加', value: N.cls, options: [{ value: 0, label: 'A 类（蓝）' }, { value: 1, label: 'B 类（红）' }], onChange: v => { N.cls = v; } });
    const trainBtn = api.button(N.training ? '⏸ 暂停' : '▶ 训练', () => { N.training = !N.training; trainBtn.label = N.training ? '⏸ 暂停' : '▶ 训练'; }, { primary: true });
    api.button('⏩ 快进 500 轮', () => { for (let i = 0; i < 500; i++) doStep(); dirty = true; });
    api.button('↺ 重新初始化', () => reinit());

    function doStep() {
      const r = trainStep(N.net, N.pts, 0.03);
      N.it++; N.loss = r.loss; N.acc = r.acc;
      if (N.it % 3 === 0) { N.hist.push(r.loss); if (N.hist.length > 240) N.hist.shift(); }
    }

    const compact = W < 520;
    const sz = Math.floor(compact ? Math.min(W - 20, H - 16) : Math.min(H - 16, W * 0.58));
    const left = compact ? Math.floor((W - sz) / 2) : 10, top = Math.floor((H - sz) / 2);
    const cs = g.coords({ xmin: -1.1, xmax: 1.1, ymin: -1.1, ymax: 1.1, left, top, width: sz, height: sz });
    const GR = compact ? 44 : 64;
    const off = api.offscreen(GR, GR);
    const img = off.ctx.createImageData(GR, GR);
    const BG = [7, 11, 20], CA = [56, 189, 248], CB = [251, 113, 133];
    function renderField() {
      const d = img.data;
      for (let j = 0; j < GR; j++) {
        const y = 1.1 - (j + 0.5) / GR * 2.2;
        for (let i = 0; i < GR; i++) {
          const x = -1.1 + (i + 0.5) / GR * 2.2;
          const t = 2 * sigm(netZ(N.net, x, y)) - 1;
          const a = 0.06 + 0.5 * Math.pow(Math.abs(t), 0.8);
          const col = t < 0 ? CA : CB, k = (j * GR + i) * 4;
          d[k] = BG[0] * (1 - a) + col[0] * a;
          d[k + 1] = BG[1] * (1 - a) + col[1] * a;
          d[k + 2] = BG[2] * (1 - a) + col[2] * a;
          d[k + 3] = 255;
        }
      }
      off.ctx.putImageData(img, 0, 0);
    }

    api.pointer({
      down(p) {
        if (!cs.inside(p.x, p.y)) return;
        const k = N.pts.findIndex(q => Math.hypot(cs.X(q.x) - p.x, cs.Y(q.y) - p.y) < 8);
        if (k >= 0) N.pts.splice(k, 1);
        else N.pts.push({ x: api.clamp(cs.fromX(p.x), -1.05, 1.05), y: api.clamp(cs.fromY(p.y), -1.05, 1.05), c: N.cls });
        N.modified = true;
        N.acc = NaN;
        dirty = true;
      },
      move(p) { api.setCursor(cs.inside(p.x, p.y) ? 'crosshair' : 'default'); }
    });

    // 右侧：网络结构示意
    function drawNet(x0, y0, w, h) {
      const p = N.net.p, hid = N.net.hidden;
      const inY = [y0 + h * 0.35, y0 + h * 0.65], outP = [x0 + w - 16, y0 + h / 2];
      const inX = x0 + 16, hidX = x0 + w / 2;
      const hy = j => y0 + 10 + j * (h - 20) / (NH - 1);
      const wcol = v => (v >= 0 ? C.amber : C.violet);
      const wwid = v => Math.min(4, 0.4 + Math.abs(v) * 0.8);
      if (hid) {
        for (let j = 0; j < NH; j++) {
          for (let i = 0; i < 2; i++) g.line(inX, inY[i], hidX, hy(j), { color: wcol(p[j * 2 + i]), width: wwid(p[j * 2 + i]), alpha: 0.6 });
          g.line(hidX, hy(j), outP[0], outP[1], { color: wcol(p[NH * 3 + j]), width: wwid(p[NH * 3 + j]), alpha: 0.6 });
        }
        for (let j = 0; j < NH; j++) g.circle(hidX, hy(j), 6, { fill: '#1e293b', stroke: C.muted, width: 1.2 });
        g.text('tanh', hidX, y0 - 4, { size: 10, color: C.muted, align: 'center' });
      } else {
        for (let i = 0; i < 2; i++) g.line(inX, inY[i], outP[0], outP[1], { color: wcol(p[i]), width: wwid(p[i]), alpha: 0.7 });
      }
      ['x', 'y'].forEach((s, i) => { g.circle(inX, inY[i], 9, { fill: '#1e293b', stroke: C.sky, width: 1.5 }); g.text(s, inX, inY[i], { size: 11, color: C.text, align: 'center' }); });
      g.circle(outP[0], outP[1], 10, { fill: '#1e293b', stroke: C.rose, width: 1.5 });
      g.text('σ', outP[0], outP[1], { size: 12, color: C.text, align: 'center' });
    }

    api.frame(() => {
      frameNo++;
      if (N.training) { doStep(); doStep(); dirty = true; }
      if (dirty && (frameNo % 3 === 0 || !N.training)) { renderField(); dirty = false; }
      if (!Number.isFinite(N.acc)) {   // 尚未训练：先算一次当前准确率
        let c = 0;
        N.pts.forEach(d => { if ((netZ(N.net, d.x, d.y) >= 0) === (d.c === 1)) c++; });
        N.acc = N.pts.length ? c / N.pts.length : 1;
      }
      g.clear();
      g.ctx.save();
      g.ctx.imageSmoothingEnabled = true;
      g.ctx.drawImage(off.canvas, cs.left, cs.top, cs.width, cs.height);
      g.ctx.restore();
      g.rect(cs.left, cs.top, cs.width, cs.height, { stroke: C.faint, width: 1 });
      g.line(cs.X(0), cs.top, cs.X(0), cs.top + cs.height, { color: 'rgba(148,163,184,0.18)', width: 1 });
      g.line(cs.left, cs.Y(0), cs.left + cs.width, cs.Y(0), { color: 'rgba(148,163,184,0.18)', width: 1 });
      for (const d of N.pts) {
        const X = cs.X(d.x), Y = cs.Y(d.y);
        const wrong = (netZ(N.net, d.x, d.y) >= 0) !== (d.c === 1);
        if (wrong) g.circle(X, Y, 7.5, { stroke: '#fff', width: 1.5 });
        g.circle(X, Y, 4.5, { fill: d.c ? C.rose : C.sky, stroke: '#0b1220', width: 1.5 });
      }
      const archTxt = N.model === 'hidden' ? '2 → 8(tanh) → 1(σ)' : '2 → 1(σ)';
      g.text(archTxt, cs.left + 6, cs.top + 12, { size: 11, color: C.text, bg: C.bg, mono: true });

      if (!compact) {
        const x0 = cs.left + cs.width + 22, w = W - x0 - 12;
        g.text('网络结构', x0, 14, { size: 12, weight: 700, color: C.text });
        g.text(`参数 ${N.net.n} 个`, x0 + w, 14, { size: 11, color: C.muted, align: 'right' });
        drawNet(x0, 40, w, H * 0.42);
        g.text('权重：', x0, 40 + H * 0.42 + 18, { size: 10, color: C.muted });
        g.text('正', x0 + 34, 40 + H * 0.42 + 18, { size: 10, color: C.amber });
        g.text('负', x0 + 54, 40 + H * 0.42 + 18, { size: 10, color: C.violet });
        g.text('（越粗越大）', x0 + 72, 40 + H * 0.42 + 18, { size: 10, color: C.dim });
        const ly = 40 + H * 0.42 + 36, lh = H - ly - 12;
        g.rect(x0, ly, w, lh, { fill: 'rgba(15,23,42,0.8)', stroke: C.faint, radius: 6 });
        g.text('损失（交叉熵）', x0 + 6, ly + 10, { size: 10, color: C.muted });
        if (N.hist.length > 1) {
          const mx = Math.max(...N.hist) * 1.05 || 1;
          g.polyline(N.hist.map((v, i) => [x0 + 6 + i / (N.hist.length - 1) * (w - 12), ly + lh - 6 - v / mx * (lh - 24)]), { color: C.rose, width: 1.6 });
        }
      }

      const acc = N.acc;
      api.readout([
        { k: '迭代', v: String(N.it), c: C.muted },
        { k: '损失', v: Number.isFinite(N.loss) ? api.fmt(N.loss, 4) : '—', c: C.rose },
        { k: '准确率', v: api.fmt(acc * 100, 1) + '%', c: C.emerald },
        { k: '模型', v: N.model === 'hidden' ? '1 隐藏层' : '逻辑回归', c: C.amber },
        { k: '参数', v: String(N.net.n), c: C.muted }
      ]);

      const lin = N.model === 'linear';
      if (lin && N.preset === 'xor' && N.it >= 300) {
        api.insight(`没有隐藏层时，模型是 σ(w₁x + w₂y + b)，分界线 w₁x + w₂y + b = 0 <b>永远是一条直线</b>。XOR 数据左下和右上一类、左上和右下另一类，任何一条直线最多分对约 3/4——再训练多久准确率也上不去（现在 ${api.fmt(acc * 100, 1)}%）。`, 'warn');
      } else if (lin && N.preset === 'circle' && N.it >= 300) {
        api.insight('圆环需要一条<b>闭合</b>的边界把中间圈起来，一条直线做不到。切换到「1 个隐藏层」试试。', 'warn');
      } else if (!lin && N.preset === 'xor' && acc >= 0.98) {
        api.insight('加了一层 8 个 tanh 神经元后：每个神经元先画一条“软直线”，输出层把它们加权叠加，边界就能<b>弯折</b>——XOR 被分开了。这就是“线性变换 + 非线性激活，层层复合”的威力。', 'good');
      } else if (!lin && N.preset === 'circle' && acc >= 0.95) {
        api.insight('圆环被分开了：边界是一条闭合曲线，由隐藏层的几条“软直线”拼接、弯曲而成。神经元越多，能拼出的形状越复杂。', 'good');
      } else if (lin && N.preset === 'blobs' && acc >= 0.95) {
        api.insight('两团点是<b>线性可分</b>的：一条直线就能分开，最简单的逻辑回归就够了。试试「异或 XOR」——直线还行吗？', 'good');
      } else {
        api.insight(`背景颜色是模型的判断：越${B('sky', '蓝')}越确信是 A 类，越${B('rose', '红')}越确信是 B 类，颜色交界的暗带就是<b>决策边界</b>。带白圈的点是目前分错的点。训练 = 反向传播算梯度 + 沿负梯度更新参数。`);
      }

      if (!N.modified && N.preset === 'xor' && lin && N.it >= 1000 && acc <= 0.75) api.complete('xorLinear');
      if (!N.modified && N.preset === 'xor' && !lin && acc >= 0.98) api.complete('xorHidden');
      if (!N.modified && N.preset === 'circle' && acc >= 0.95) api.complete('circle');
    });
  }

  defineLab('machine_learning', {
    title: '机器学习实验台',
    intro: '机器学习 = 选一个带参数的函数（模型），定义一个衡量“错多少”的<b>损失函数</b>，再用<b>梯度下降</b>自动调参数让损失最小。线性回归只有 w、b 两个参数；神经网络把“线性变换 + 非线性激活”一层层复合，就能画出弯曲的分界线。',
    modes: [
      { id: 'regression', label: '线性回归' },
      { id: 'nn', label: '神经网络分类' }
    ],
    steps: {
      regression: [
        `拖动${B('amber', '直线上的两个把手')}（或滑块 w、b）手动拟合，看${B('rose', '残差')}和损失的变化`,
        '点「训练」让梯度下降自动调 w、b；损失曲线显示每次迭代后的损失',
        '点击空白处加点、点击已有的点删除，看直线怎么跟着变',
        '把学习率 η 调到最大再训练，看会发生什么'
      ],
      nn: [
        '选择数据集和模型，网络会实时训练',
        `背景颜色是模型对每个位置的判断（${B('sky', '蓝 = A 类')}，${B('rose', '红 = B 类')}）`,
        '对比「无隐藏层」和「1 个隐藏层」在 XOR、圆环上的表现',
        '点击图中空白处添加当前类别的点，点击已有点删除'
      ]
    },
    missions: [
      { id: 'train', text: '点「训练」，让梯度下降把损失降到最优值的 1.01 倍以内' },
      { id: 'hand', text: '手动拖动直线（或滑块）让损失进入最优值的 1.2 倍以内' },
      { id: 'xorLinear', text: '用「无隐藏层」模型学预设的 XOR 数据，训练 ≥ 1000 轮后准确率仍 ≤ 75%' },
      { id: 'xorHidden', text: '换成「1 个隐藏层」，把预设的 XOR 数据学到准确率 ≥ 98%' },
      { id: 'circle', text: '让模型学会预设的圆环数据（准确率 ≥ 95%）' }
    ],
    setup(api) {
      if (api.mode === 'nn') return neural(api);
      return regression(api);
    }
  });

  /* ======================================================================
   * 6. 现代密码学（cryptography）：RSA 玩具 · 分解有多难
   * ==================================================================== */
  const PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
  const DEF_P = PRIMES.indexOf(61), DEF_Q = PRIMES.indexOf(53);
  function modpow(b, e, m) {   // BigInt 快速幂：b^e mod m
    let r = 1n;
    b %= m;
    while (e > 0n) {
      if (e & 1n) r = r * b % m;
      b = b * b % m;
      e >>= 1n;
    }
    return r;
  }
  /** 扩展欧几里得：在 (φ, e) 上辗转相除，同时记录 tᵢ，使 rᵢ ≡ tᵢ·e (mod φ) */
  function euclidRows(phi, e) {
    const rows = [{ q: null, r: phi, t: 0 }, { q: null, r: e, t: 1 }];
    while (rows[rows.length - 1].r > 1) {
      const a = rows[rows.length - 2], b = rows[rows.length - 1];
      const q = Math.floor(a.r / b.r);
      rows.push({ q, r: a.r - q * b.r, t: a.t - q * b.t });
      if (rows.length > 30) break;
    }
    return rows;
  }
  const validEs = phi => { const out = []; for (let e = 3; out.length < 6 && e < phi; e += 2) if (MathGcd(e, phi) === 1) out.push(e); return out; };
  function MathGcd(a, b) { while (b) [a, b] = [b, a % b]; return a; }

  function rsa(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.rsa) S.rsa = { pi: DEF_P, qi: DEF_Q, ei: 0, msg: 'HELLO', euclid: false, reveal: 0, key: '' };
    const R = S.rsa;
    const compact = W < 600;
    api.slider({ label: '素数 p', min: 0, max: PRIMES.length - 1, step: 1, value: R.pi, format: v => String(PRIMES[v]), onInput: v => { R.pi = v; R.ei = 0; } });
    api.slider({ label: '素数 q', min: 0, max: PRIMES.length - 1, step: 1, value: R.qi, format: v => String(PRIMES[v]), onInput: v => { R.qi = v; R.ei = 0; } });
    api.button('换一个 e', () => { R.ei++; });
    api.input({ label: '明文', value: R.msg, placeholder: 'A~Z', maxLength: 10, width: 120, onInput: v => { R.msg = v; } });
    api.toggle({ label: '显示求 d 的过程', value: R.euclid, onChange: v => { R.euclid = v; } });
    api.note('只加密大写字母 A~Z（A=1，B=2，…，Z=26），其他字符会被忽略。');

    api.frame(dt => {
      const p = PRIMES[R.pi], q = PRIMES[R.qi];
      const text = String(R.msg || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10);
      const same = p === q;
      const N = p * q, phi = (p - 1) * (q - 1);
      const es = same ? [] : validEs(phi);
      const e = es.length ? es[R.ei % es.length] : 3;
      const rows = same ? [] : euclidRows(phi, e);
      const tLast = rows.length ? rows[rows.length - 1].t : 0;
      const d = ((tLast % phi) + phi) % phi;
      const key = `${p},${q},${e},${text}`;
      if (key !== R.key) { R.key = key; R.reveal = 0; }
      R.reveal = Math.min(5, R.reveal + dt * 2.2);
      const Nb = BigInt(N), eb = BigInt(e), db = BigInt(d);
      const cols = text.split('').map(ch => {
        const m = ch.charCodeAt(0) - 64;
        const c = same ? 0 : Number(modpow(BigInt(m), eb, Nb));
        const m2 = same ? 0 : Number(modpow(BigInt(c), db, Nb));
        return { ch, m, c, m2, ch2: m2 >= 1 && m2 <= 26 ? String.fromCharCode(64 + m2) : '?' };
      });
      const allOK = cols.length > 0 && cols.every(o => o.m2 === o.m);
      const ed = e * d, k = Math.floor(ed / phi);

      g.clear();
      // —— ① 密钥生成
      const kx = 12, ky = 10, kw = compact ? W - 24 : Math.min(300, W * 0.38), kh = compact ? 86 : H - 20;
      g.rect(kx, ky, kw, kh, { fill: 'rgba(15,23,42,0.7)', stroke: C.faint, radius: 8 });
      if (!compact) {
        let y = ky + 16;
        const line = (s, color, o = {}) => { g.text(s, kx + 12, y, Object.assign({ size: 12, color, mono: true }, o)); y += o.gap || 22; };
        line('① 生成密钥', C.text, { weight: 700, mono: false, size: 13, gap: 26 });
        line(`p = ${p}，q = ${q}`, C.text);
        if (same) {
          line('p 和 q 必须不同！', C.red, { weight: 700 });
        } else {
          line(`N = p × q = ${N}`, C.sky);
          line(`φ = (p−1)(q−1) = ${phi}`, C.muted);
          line(`e = ${e}   （与 φ 互素）`, C.sky);
          line(`d = e⁻¹ mod φ = ${d}`, C.rose);
          line(`验证：e·d = ${ed}`, C.muted, { size: 11, gap: 18 });
          line(`     = ${k}×${phi} + ${ed - k * phi}  ⇒ e·d ≡ 1 ✓`, C.emerald, { size: 11, gap: 28 });
          g.rect(kx + 8, y - 12, kw - 16, 44, { fill: api.alpha(C.sky, 0.1), stroke: api.alpha(C.sky, 0.5), radius: 6 });
          g.text('公钥（可以公开）', kx + 16, y, { size: 11, color: C.sky });
          g.text(`(N, e) = (${N}, ${e})`, kx + 16, y + 17, { size: 12, color: C.sky, mono: true, weight: 700 });
          y += 52;
          g.rect(kx + 8, y - 12, kw - 16, 44, { fill: api.alpha(C.rose, 0.1), stroke: api.alpha(C.rose, 0.5), radius: 6 });
          g.text('私钥（必须保密）', kx + 16, y, { size: 11, color: C.rose });
          g.text(`d = ${d}`, kx + 16, y + 17, { size: 12, color: C.rose, mono: true, weight: 700 });
        }
      } else {
        g.text(`p=${p} q=${q}  N=${N}  φ=${phi}`, kx + 8, ky + 16, { size: 11, color: C.sky, mono: true });
        if (same) g.text('p 和 q 必须不同！', kx + 8, ky + 38, { size: 12, color: C.red, weight: 700 });
        else {
          g.text(`e=${e}  d=${d}  e·d=${ed}=${k}φ+1`, kx + 8, ky + 38, { size: 11, color: C.text, mono: true });
          g.text(`公钥 (N,e)=(${N},${e})`, kx + 8, ky + 62, { size: 11, color: C.sky, mono: true });
          g.text(`私钥 d=${d}`, kx + kw - 8, ky + 62, { size: 11, color: C.rose, mono: true, align: 'right' });
        }
      }

      // —— ② ③ 加密 / 解密流水线（或扩展欧几里得表）
      const ax = compact ? 12 : kx + kw + 18, ay = compact ? ky + kh + 12 : ky, aw = W - ax - 12, ah = H - ay - 10;
      if (R.euclid && !same) {
        g.text(`用扩展欧几里得算法求 d（φ = ${phi}，e = ${e}）`, ax, ay + 10, { size: compact ? 11 : 12, weight: 700, color: C.text });
        const cw = Math.min(90, aw / 4), rowH = Math.min(22, (ah - 100) / (rows.length + 1));
        const hx = [ax, ax + cw * 0.7, ax + cw * 1.7, ax + cw * 2.8];
        let y = ay + 34;
        ['步', '商 q', '余数 r', 'e 的系数 t'].forEach((s, i) => g.text(s, hx[i], y, { size: 11, color: C.muted }));
        rows.forEach((rw, i) => {
          y += rowH;
          const last = i === rows.length - 1;
          g.text(String(i), hx[0], y, { size: 11, color: C.dim, mono: true });
          g.text(rw.q == null ? '' : String(rw.q), hx[1], y, { size: 11, color: C.muted, mono: true });
          g.text(String(rw.r), hx[2], y, { size: 11, color: last ? C.emerald : C.text, mono: true, weight: last ? 800 : 500 });
          g.text(String(rw.t), hx[3], y, { size: 11, color: last ? C.rose : C.text, mono: true, weight: last ? 800 : 500 });
        });
        y += rowH + 4;
        const fs2 = compact ? 10 : 11, lh2 = compact ? 15 : 18;
        g.text('rᵢ₊₁ = rᵢ₋₁ − q·rᵢ，tᵢ₊₁ = tᵢ₋₁ − q·tᵢ', ax, y, { size: fs2, color: C.muted, mono: true });
        y += lh2;
        g.text('（每一行都满足 r ≡ t·e mod φ）', ax, y, { size: fs2, color: C.muted });
        y += lh2;
        g.text(`余数到 1：(${tLast})×${e} ≡ 1 (mod ${phi})`, ax, y, { size: fs2, color: C.rose, weight: 700, mono: true });
        y += lh2;
        g.text(`⇒ d = ${tLast}${tLast < 0 ? ' + ' + phi : ''} = ${d}`, ax, y, { size: fs2, color: C.rose, weight: 700, mono: true });
      } else {
        g.text(compact ? '② 加密 c = mᵉ mod N   ③ 解密 cᵈ mod N' : '② 加密 c = mᵉ mod N        ③ 解密 m = cᵈ mod N', ax, ay + 10, { size: compact ? 11 : 12, weight: 700, color: C.text });
        if (!cols.length) {
          g.text('在下方“明文”框输入大写字母（A~Z）', ax, ay + 50, { size: 12, color: C.dim });
        } else if (!same) {
          const labW = compact ? 58 : 84;
          const n = cols.length;
          const nShow = Math.max(1, Math.min(n, Math.floor((aw - labW) / 30)));
          const colW = Math.min(64, (aw - labW) / nShow);

          const rowY = [0, 1, 2, 3, 4].map(i => ay + 40 + i * Math.min(54, (ah - 50) / 4.6));
          const labels = ['明文', '数字 m', '密文 c', '解密 cᵈ', '还原'];
          const lcol = [C.text, C.amber, C.sky, C.amber, C.emerald];
          labels.forEach((s, i) => g.text(s, ax, rowY[i], { size: compact ? 10 : 11, color: lcol[i] }));
          const fs = colW < 34 ? 10 : 12;
          if (nShow < n) g.text(`（画布宽度有限，只显示前 ${nShow} 个字母）`, ax, rowY[4] + 22, { size: 10, color: C.dim });
          cols.slice(0, nShow).forEach((o, j) => {
            const x = ax + labW + colW * (j + 0.5);
            const vals = [o.ch, String(o.m), String(o.c), String(o.m2), o.ch2];
            vals.forEach((v, i) => {
              if (R.reveal < i) return;
              const a = api.clamp(R.reveal - i + 0.4, 0, 1);
              if (i === 2) g.rect(x - colW / 2 + 2, rowY[i] - 11, colW - 4, 22, { fill: api.alpha(C.sky, 0.14 * a), radius: 4 });
              g.text(v, x, rowY[i], { size: i === 0 || i === 4 ? fs + 3 : fs, color: lcol[i], align: 'center', mono: true, weight: i === 0 || i === 4 ? 800 : 600, alpha: a });
              if (i < 4 && R.reveal >= i + 1) g.arrow(x, rowY[i] + 9, x, rowY[i + 1] - 10, { color: i === 1 ? C.sky : i === 2 ? C.rose : C.dim, width: 1.2, head: 5, alpha: 0.7 });
            });
          });
          g.text('^e mod N', ax, (rowY[1] + rowY[2]) / 2, { size: 10, color: C.sky, mono: true });
          g.text('^d mod N', ax, (rowY[2] + rowY[3]) / 2, { size: 10, color: C.rose, mono: true });
        }
      }

      const dupC = {};
      cols.forEach(o => { dupC[o.ch] = (dupC[o.ch] || 0) + 1; });
      const dup = Object.keys(dupC).find(ch => dupC[ch] > 1);
      api.readout([
        { k: 'N = p×q', v: same ? '—' : String(N), c: C.sky },
        { k: 'φ(N)', v: same ? '—' : String(phi), c: C.muted },
        { k: '公钥 e', v: same ? '—' : String(e), c: C.sky },
        { k: '私钥 d', v: same ? '—' : String(d), c: C.rose },
        { k: 'e·d mod φ', v: same ? '—' : String(ed % phi), c: C.emerald },
        { k: '解密结果', v: cols.length && !same ? cols.map(o => o.ch2).join('') : '—', c: allOK ? C.emerald : C.red }
      ]);

      if (same) {
        api.insight('p 和 q 必须是<b>两个不同的素数</b>：若 p = q，则 N = p²，开平方就能直接分解，毫无安全性。', 'bad');
      } else if (R.euclid) {
        api.insight(`求 d 就是解方程 e·d ≡ 1 (mod φ)。辗转相除时同时记下“每个余数是 e 的几倍”，余数变成 1 的那一行，系数 t 就是 d（负数就加上 φ）。关键：这一步<b>必须知道 φ = (p−1)(q−1)</b>，也就是必须知道 p 和 q。`);
      } else if (dup && R.reveal >= 3) {
        api.insight(`注意：两个 “${dup}” 加密后得到<b>同一个密文</b> ${cols.find(o => o.ch === dup).c}。逐字母加密会泄露字母频率，用频率分析就能破解——这只是演示。真实的 RSA 一次加密一大块数据并加入随机填充（如 OAEP），N 也有 600 多位十进制数字。`, 'warn');
      } else if (allOK && R.reveal >= 5) {
        api.insight(`解密成功：cᵈ mod N 又变回了 m，因为 e·d ≡ 1 (mod φ)，由费马小定理（分别对 p、q 使用）可以证明 m^(e·d) ≡ m (mod N)。任何人都能用<b>公钥 (N, e)</b> 加密，只有持有 d 的人能解密。而求 d 需要 φ，求 φ 需要把 N 分解成 p×q——N 只有 ${String(N).length} 位时一下就分解了，所以这只是玩具（见「分解有多难」）。`, 'good');
      } else {
        api.insight('加密：把每个字母变成数字 m，计算 c = mᵉ mod N（只用公钥）。解密：计算 cᵈ mod N（要用私钥 d）。');
      }

      if (!same && allOK && R.reveal >= 5 && text.length >= 3 && text !== 'HELLO') api.complete('roundtrip');
      if (!same && R.pi !== DEF_P && R.qi !== DEF_Q && R.pi !== DEF_Q && R.qi !== DEF_P && ed % phi === 1) api.complete('keypair');
    });
  }

  /* ---------------- 分解有多难 ---------------- */
  function isPrimeNum(n) {
    if (n < 2) return false;
    if (n % 2 === 0) return n === 2;
    for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false;
    return true;
  }
  function factorLab(api) {
    const { g, C, W, H, store: S } = api;
    const genPrime = k => {
      let x = api.randInt(3 * Math.pow(10, k - 1), 6 * Math.pow(10, k - 1));
      if (x % 2 === 0) x++;
      while (!isPrimeNum(x)) x += 2;
      return x;
    };
    function newN(F) {
      let p = genPrime(F.k), q = genPrime(F.k);
      while (q === p) q = genPrime(F.k);
      if (p > q) [p, q] = [q, p];
      Object.assign(F, { p, q, N: p * q, running: false, d: 2, count: 0, found: false, t: 0, acc: 0, recorded: false });
    }
    if (!S.fac) { S.fac = { k: 3, history: [] }; newN(S.fac); }
    const F = S.fac;
    const compact = W < 600;

    api.slider({ label: '每个素数的位数 k', min: 2, max: 7, step: 1, value: F.k, onInput: v => { F.k = v; newN(F); runBtn.label = '▶ 试除法破解'; } });
    const runBtn = api.button(F.running ? '⏸ 暂停' : '▶ 试除法破解', () => {
      if (F.found) { newN(F); }
      F.running = !F.running;
      runBtn.label = F.running ? '⏸ 暂停' : '▶ 试除法破解';
    }, { primary: true });
    api.button('🎲 换一个 N', () => { newN(F); runBtn.label = '▶ 试除法破解'; });

    api.frame(dt => {
      if (F.running && !F.found) {
        F.t += dt;
        // 动画速度逐渐加快（每秒 6·e^(1.6t) 次，每帧最多 4 万次）；计数的是真实做过的除法次数
        F.acc = (F.acc || 0) + Math.min(40000, 6 * Math.exp(1.6 * F.t) * dt);
        let todo = Math.min(40000, Math.floor(F.acc));
        F.acc -= todo;
        while (todo-- > 0) {
          F.count++;
          if (F.N % F.d === 0) { F.found = true; F.running = false; runBtn.label = '▶ 再来一个'; break; }
          F.d = F.d === 2 ? 3 : F.d + 2;
        }
      }
      if (F.found && !F.recorded) {
        F.recorded = true;
        F.history.push({ k: F.k, D: String(F.N).length, steps: F.count, N: F.N });
        if (F.history.length > 12) F.history.shift();
      }
      const sq = Math.sqrt(F.N), D = String(F.N).length;
      g.clear();
      // —— 左（上）：N 与试除进度
      const lw = compact ? W - 24 : W * 0.54, lx = 12;
      let y = 22;
      g.text('N =', lx, y, { size: 13, color: C.muted });
      g.text(group(F.N), lx + 34, y, { size: compact ? 18 : 22, weight: 800, color: C.sky, mono: true });
      g.text(`（${D} 位）`, lx + 40 + g.measure(group(F.N), { size: compact ? 18 : 22, weight: 800, mono: true }), y, { size: 12, color: C.muted });
      y += compact ? 26 : 32;
      g.text('正向：p × q = N，只需 1 次乘法', lx, y, { size: 12, color: C.emerald });
      y += 20;
      g.text(F.found ? `      ${group(F.p)} × ${group(F.q)} = ${group(F.N)}` : '      （p、q 已藏起来）', lx, y, { size: 12, color: F.found ? C.emerald : C.dim, mono: true });
      y += compact ? 24 : 30;
      g.text(`反向：试除 2, 3, 5, 7, 9, …  已试 ${group(F.count)} 次`, lx, y, { size: 12, color: C.rose });
      y += 22;
      if (F.found) {
        g.text(`找到了！N ÷ ${group(F.p)} = ${group(F.q)}，余数 0`, lx, y, { size: 13, color: C.amber, weight: 700 });
      } else if (F.count > 0) {
        const r = F.N % F.d;
        g.text(`正在试：N ÷ ${group(F.d)} … 余 ${group(r)} ≠ 0`, lx, y, { size: 12, color: C.text, mono: true });
      } else {
        g.text('点「▶ 试除法破解」开始', lx, y, { size: 12, color: C.dim });
      }
      y += 22;
      // 进度条：当前除数 / √N
      const bw = lw - 4, frac = Math.min(1, F.d / sq);
      g.rect(lx, y, bw, 12, { fill: C.faint, radius: 4 });
      g.rect(lx, y, Math.max(2, bw * frac), 12, { fill: F.found ? C.amber : C.rose, radius: 4 });
      g.text(`除数 ${group(F.d)} / √N ≈ ${group(Math.floor(sq))}`, lx, y + 24, { size: 10, color: C.muted });

      if (!compact && F.history.length) {
        let hy = y + 54;
        g.text('已完成的破解：', lx, hy, { size: 11, color: C.muted });
        F.history.slice(-Math.max(1, Math.floor((H - hy - 12) / 17))).forEach(h => {
          hy += 17;
          g.text(`k = ${h.k}：N 有 ${h.D} 位，试除 ${group(h.steps)} 次`, lx + 8, hy, { size: 11, color: C.amber, mono: true });
        });
      }
      // —— 右（下）：位数 vs 试除次数（对数刻度）
      const cx0 = compact ? 40 : lx + lw + 40, cy0 = compact ? y + 56 : 26;
      const cw = W - cx0 - 14, ch = H - cy0 - 30;
      if (ch > 60) {
        const cs = g.coords({ xmin: 2, xmax: 15, ymin: 0, ymax: 8, left: cx0, top: cy0, width: cw, height: ch });
        cs.grid(null, { xstep: 1, ystep: 1 });
        g.line(cs.left, cs.Y(0), cs.left + cw, cs.Y(0), { color: C.axis, width: 1.2 });
        g.line(cs.left, cs.top, cs.left, cs.top + ch, { color: C.axis, width: 1.2 });
        for (let x = 3; x <= 15; x += compact ? 3 : 2) g.text(String(x), cs.X(x), cs.Y(0) + 11, { size: 10, color: C.dim, align: 'center', mono: true });
        for (let v = 0; v <= 8; v += 2) g.text(v === 0 ? '1' : '10' + sup(v), cs.left - 4, cs.Y(v), { size: 10, color: C.dim, align: 'right', mono: true });
        g.text('N 的位数', cs.left + cw, cs.Y(0) - 10, { size: 10, color: C.muted, align: 'right' });
        g.text('试除次数（对数刻度） vs N 的位数', cs.left - 30, cs.top - 9, { size: 10, color: C.muted });
        cs.plot(x => (x - 0.5) / 2 - Math.log10(2), { color: C.violet, width: 1.5, dash: [5, 4] });
        g.text('≈ √N / 2', cs.X(13.4), cs.Y((13.4 - 0.5) / 2 - 0.3) + 14, { size: 10, color: C.violet, align: 'center' });
        F.history.forEach(h => {
          cs.point(h.D, Math.log10(h.steps), { color: C.amber, r: 4 });
        });
        if (F.count > 0 && !F.found) cs.point(D, Math.log10(F.count), { color: C.rose, r: 3.5 });
        g.text('RSA-2048（617 位）：约 10³⁰⁸ 次 ↗', cs.left + cw, cs.Y(0) - 26, { size: 10, color: C.rose, align: 'right' });
      }

      api.readout([
        { k: 'N 的位数', v: String(D), c: C.sky },
        { k: '已试除', v: group(F.count) + ' 次', c: C.rose },
        { k: '√N ≈', v: group(Math.floor(sq)), c: C.muted },
        { k: '相乘', v: '1 次', c: C.emerald }
      ]);

      // 找最近的 “k 与 k+1” 两次结果
      const Hs = F.history;
      let pair = null;
      for (let i = Hs.length - 1; i >= 0 && !pair; i--) for (let j = Hs.length - 1; j >= 0; j--) if (Hs[j].k + 1 === Hs[i].k) { pair = [Hs[j], Hs[i]]; break; }
      if (F.found && pair && pair[1].N === F.N) {
        const ratio = pair[1].steps / pair[0].steps;
        api.insight(`素数从 ${pair[0].k} 位变成 ${pair[1].k} 位，试除次数从 ${group(pair[0].steps)} 变成 ${group(pair[1].steps)}，约 <b>×${api.fmt(ratio, 1)}</b>。照此外推：RSA-2048 的 N 有 617 位，两个素因子各约 309 位，试除需要约 <b>10³⁰⁸</b> 次；即使每秒试 10¹² 次，也要约 10²⁹⁶ 秒，而宇宙年龄只有约 4×10¹⁷ 秒。（更聪明的“数域筛法”快得多，但对 2048 位的 N 仍远远不够。）`, 'good');
      } else if (F.found) {
        api.insight(`破解成功：${group(F.count)} 次除法才找到 p = ${group(F.p)}，而算 N = p × q 只要 1 次乘法。试除法要一直试到较小的素因子 p，<b>p 每多一位，要试的次数约 ×10</b>。换一个位数再试一次比较。`, 'good');
      } else if (F.running) {
        api.insight(`试除法：用 2、3、5、7、9……逐个去除 N，看能不能整除。最坏要试到 √N ≈ ${group(Math.floor(sq))}。“正向容易、反向极难”的函数叫<b>单向函数</b>，RSA 的安全性就建立在“大数分解很难”上。`);
      } else {
        api.insight('电脑悄悄选了两个素数 p、q，相乘得到 N（只用 1 次乘法）。现在假装只知道 N，点「试除法破解」把它分解回 p × q，数一数要做多少次除法。');
      }

      if (F.found && F.N >= 1e9) api.complete('factor10');
      if (pair) { const ratio = pair[1].steps / pair[0].steps; if (ratio >= 4 && ratio <= 25) api.complete('tenfold'); }
    });
  }

  defineLab('cryptography', {
    title: 'RSA 公钥密码实验台',
    intro: 'RSA 利用一个“单向活板门”：把两个素数相乘<b>极其容易</b>，把乘积 N 分解回两个素数却<b>极其困难</b>（至今没有已知的快速算法）。公钥 (N, e) 人人可用来加密，只有知道 p、q（从而能算出私钥 d）的人才能解密。',
    modes: [
      { id: 'rsa', label: 'RSA 玩具' },
      { id: 'factor', label: '分解有多难' }
    ],
    steps: {
      rsa: [
        '用滑块选两个不同的素数 p、q，看 N、φ、e、d 如何算出',
        '在「明文」框输入大写字母，观察“明文 → 数字 → 密文 → 解密 → 还原”的流水线',
        `${B('sky', '蓝色')} = 公钥 (N, e)，可以公开；${B('rose', '红色')} = 私钥 d，必须保密`,
        '打开「显示求 d 的过程」，看扩展欧几里得算法如何解出 e·d ≡ 1 (mod φ)'
      ],
      factor: [
        '用滑块选每个素数的位数 k，电脑生成 N = p × q',
        '点「试除法破解」，用 2、3、5、7……逐个试除，数一数一共试了多少次',
        `换不同位数多跑几次，右图的${B('amber', '黄点')}会排成一条直线（对数刻度）`
      ]
    },
    missions: [
      { id: 'roundtrip', text: '输入一条自己的消息（≥ 3 个字母，不是 HELLO），加密再解密，得到原文' },
      { id: 'keypair', text: '换一对完全不同的素数（p、q 都不用 61 和 53），确认 e·d ≡ 1 (mod φ)' },
      { id: 'factor10', text: '在「分解有多难」里，用试除法分解一个 10 位以上的 N' },
      { id: 'tenfold', text: '分别分解 k 位和 k+1 位素数的乘积，观察试除次数约 ×10' }
    ],
    setup(api) {
      if (api.mode === 'factor') return factorLab(api);
      return rsa(api);
    }
  });

})();
