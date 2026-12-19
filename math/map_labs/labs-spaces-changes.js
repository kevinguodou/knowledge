/* 实验室：空间与变化 —— 测度论 / 微分几何 / 微积分 / 向量微积分 / 动力系统 / 混沌理论 */
(() => {
  const TAU = Math.PI * 2;

  /* ================================================================ 共用工具 */
  const SUP = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const sup = n => String(n).split('').map(c => SUP[c] || c).join('');
  const trimNum = (x, d) => { const v = +x.toFixed(d); return String(Object.is(v, -0) ? 0 : v); };
  /** 科学计数法：3.1×10⁻⁹（普通大小的数直接写小数） */
  function sci(x, digits = 2) {
    if (x === 0) return '0';
    if (!Number.isFinite(x)) return '—';
    let e = Math.floor(Math.log10(Math.abs(x)));
    if (e >= -3 && e <= 4) return trimNum(x, Math.max(0, digits - 1 - e + 1));
    let m = +(x / Math.pow(10, e)).toFixed(digits - 1);
    if (Math.abs(m) >= 10) { m = +(m / 10).toFixed(digits - 1); e += 1; }
    return `${m}×10${sup(e)}`;
  }
  /** 保留 s 位有效数字 */
  function sig(x, s = 3) {
    if (!Number.isFinite(x)) return '—';
    if (x === 0) return '0';
    const a = Math.abs(x);
    if (a < 1e-3 || a >= 1e5) return sci(x, s);
    return String(+x.toPrecision(s));
  }
  const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const norm3 = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  /** 3D 旋转：先绕竖直 z 轴转 yaw，再绕水平 x 轴转 pitch。观察者在 −y 方向：屏幕横轴 = q[0]，竖轴 = q[2]，q[1] < 0 在前面 */
  function rot3(p, yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x1 = p[0] * cy - p[1] * sy, y1 = p[0] * sy + p[1] * cy, z1 = p[2];
    return [x1, y1 * cp - z1 * sp, y1 * sp + z1 * cp];
  }
  function unrot3(q, yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const y1 = q[1] * cp + q[2] * sp, z1 = -q[1] * sp + q[2] * cp, x1 = q[0];
    return [x1 * cy + y1 * sy, -x1 * sy + y1 * cy, z1];
  }

  /** logistic 映射 x → r·x(1−x)：丢弃暂态后检测周期（0 表示 64 以内找不到周期 → 不规则/混沌） */
  function logisticOrbit(r, x0, trans = 4000) {
    let x = x0;
    for (let i = 0; i < trans; i++) x = r * x * (1 - x);
    const xs = [];
    for (let i = 0; i < 160; i++) { xs.push(x); x = r * x * (1 - x); }
    let p = 0;
    for (let q = 1; q <= 64 && !p; q++) {
      let ok = true;
      for (let i = 0; i + q < xs.length; i++) if (Math.abs(xs[i + q] - xs[i]) > 1e-6) { ok = false; break; }
      if (ok) p = q;
    }
    // 李雅普诺夫指数：ln|f′(x)| 的长期平均
    let lam = 0;
    x = xs[0];
    for (let i = 0; i < 1500; i++) { lam += Math.log(Math.abs(r * (1 - 2 * x)) + 1e-300); x = r * x * (1 - x); }
    return { p, xs, lam: lam / 1500 };
  }

  /* ======================================================== 1. 测度论 measure_theory */
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  // [0,1] 中的既约分数，按分母递增排成一列：0/1, 1/1, 1/2, 1/3, 2/3, 1/4, 3/4, …
  const RATS = (() => {
    const out = [{ p: 0, q: 1 }, { p: 1, q: 1 }];
    for (let q = 2; out.length < 300; q++)
      for (let p = 1; p < q && out.length < 300; p++) if (gcd(p, q) === 1) out.push({ p, q });
    out.forEach(r => { r.v = r.p / r.q; });
    return out;
  })();
  const EPS = [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001];

  function measureCover(api) {
    const { g, C, W, H, store: S } = api;
    if (S.ei == null) { S.ei = 1; S.N = 30; S.zc = 0.355; S.darts = []; S.throwAt = -99; }
    const narrow = W < 520;
    const L = narrow ? 14 : 28, R = W - L, AW = R - L;
    const X = v => L + v * AW;
    const yA = Math.round(H * 0.29);
    const zTop = Math.round(H * 0.45), zH = Math.round(H * 0.25);
    const bY = Math.round(H * 0.83);
    const ZW = 0.02;
    let shown = 0, now = 0, dartKey = '', hits = 0;
    const eps = () => EPS[S.ei];

    api.slider({ label: 'ε（盖布总长上限）', min: 0, max: EPS.length - 1, step: 1, value: S.ei, format: i => String(EPS[i]), onInput: v => { S.ei = v; } });
    const sN = api.slider({ label: '盖住前 N 个有理数', min: 1, max: 300, step: 1, value: S.N, onInput: v => { S.N = v; } });
    api.button('随机扔 50 个点', () => {
      for (let i = 0; i < 50; i++) S.darts.push({ x: Math.random(), j: Math.random() });
      if (S.darts.length > 400) S.darts.splice(0, S.darts.length - 400);
      S.throwAt = now;
      dartKey = '';
    }, { primary: true });
    api.button('清空随机点', () => { S.darts.length = 0; dartKey = ''; });
    api.button('N = 300', () => { S.N = 300; sN.value = 300; });

    let drag = false;
    const nearAxis = p => p.y > yA - 44 && p.y < yA + 40 && p.x > L - 8 && p.x < R + 8;
    const setZoom = p => { S.zc = api.clamp((p.x - L) / AW, ZW / 2, 1 - ZW / 2); };
    api.pointer({
      down(p) { if (nearAxis(p)) { drag = true; setZoom(p); } },
      move(p) { api.setCursor(drag ? 'grabbing' : nearAxis(p) ? 'grab' : 'default'); if (drag) setZoom(p); },
      up() { drag = false; }
    });

    const qmaxOf = n => { let q = 1; for (let i = 0; i < n; i++) q = Math.max(q, RATS[i].q); return q; };

    api.frame(dt => {
      now += dt;
      const N = S.N, e = eps();
      // 动画：覆盖个数逐渐长到 N
      if (shown < N) shown = Math.min(N, shown + Math.max(1, Math.ceil(dt * 90))); else shown = N;
      const lenOf = i => e / Math.pow(2, i + 1);       // 第 i+1 个有理数的盖布长度 ε/2^(i+1)
      const sum = e * (1 - Math.pow(2, -shown));
      // 随机点是否落入覆盖（参数变化时才重算）
      const key = shown + '|' + S.ei + '|' + S.darts.length;
      if (key !== dartKey) {
        dartKey = key; hits = 0;
        for (const d of S.darts) {
          d.hit = false;
          for (let i = 0; i < shown; i++) if (Math.abs(d.x - RATS[i].v) <= lenOf(i) / 2) { d.hit = true; break; }
          if (d.hit) hits++;
        }
      }

      g.clear();
      // —— 主数轴
      g.text(narrow ? `数轴 [0,1]：前 ${shown} 个有理数各盖一块布` : `数轴 [0, 1]：前 ${shown} 个有理数，第 n 个盖一块长 ε/2ⁿ 的“布”`, L, 14, { size: narrow ? 11 : 12, color: C.muted });
      g.ctx.save();
      g.ctx.beginPath(); g.ctx.rect(L, 0, AW, H); g.ctx.clip();
      for (let i = 0; i < shown; i++) {
        const v = RATS[i].v, w = lenOf(i) * AW;
        if (w < 0.25) break;   // 之后的布更窄（< 0.25 像素），画不出来
        g.rect(X(v) - w / 2, yA - 30, w, 30, { fill: api.alpha(C.amber, 0.26) });
      }
      g.ctx.restore();
      g.line(L, yA, R, yA, { color: C.axis, width: 1.5 });
      for (let i = 0; i < shown; i++) {
        const r = RATS[i], h = 5 + 16 / Math.sqrt(r.q);
        g.line(X(r.v), yA, X(r.v), yA - h, { color: C.rose, width: i === shown - 1 ? 2 : 1, alpha: i === shown - 1 ? 1 : 0.75 });
      }
      const ticks = narrow ? [[0, '0'], [0.5, '1/2'], [1, '1']] : [[0, '0'], [1 / 3, '1/3'], [0.5, '1/2'], [2 / 3, '2/3'], [1, '1']];
      ticks.forEach(([v, s]) => g.text(s, X(v), yA + 12, { size: 10, color: C.dim, align: 'center', mono: true }));
      // 随机点
      for (const d of S.darts) g.circle(X(d.x), yA + 24 + d.j * 10, 2.2, { fill: d.hit ? C.rose : C.emerald, alpha: 0.9 });
      // 放大镜框
      const zx0 = X(S.zc - ZW / 2), zx1 = X(S.zc + ZW / 2);
      g.rect(zx0 - 1, yA - 36, zx1 - zx0 + 2, 44, { stroke: C.sky, width: 1.5 });
      g.line(zx0 - 1, yA + 8, L, zTop, { color: C.sky, width: 1, dash: [3, 4], alpha: 0.6 });
      g.line(zx1 + 1, yA + 8, R, zTop, { color: C.sky, width: 1, dash: [3, 4], alpha: 0.6 });

      // —— 放大窗
      const za = S.zc - ZW / 2, zb = S.zc + ZW / 2;
      const ZX = v => L + (v - za) / ZW * AW;
      const zy = zTop + zH - 32;
      g.rect(L, zTop, AW, zH, { fill: '#0b1324', stroke: api.alpha(C.sky, 0.5), width: 1, radius: 6 });
      g.text(`放大 50 倍：[${api.fmt(za, 3)}, ${api.fmt(zb, 3)}]`, L + 8, zTop + 11, { size: 10.5, color: C.sky });
      if (!narrow) g.text('红 = 已盖住的有理数，灰 = 还没盖到的，下方琥珀色数字 = 布宽', R - 8, zTop + 11, { size: 10, color: C.muted, align: 'right' });
      g.ctx.save();
      g.ctx.beginPath(); g.ctx.rect(L, zTop, AW, zH); g.ctx.clip();
      g.line(L, zy, R, zy, { color: C.axis, width: 1.2 });
      let lastFrac = -1e9, lastW = -1e9, nIn = 0, nCov = 0;
      for (let i = 0; i < RATS.length; i++) {
        const r = RATS[i];
        if (r.v < za || r.v > zb) continue;
        nIn++;
        const px = ZX(r.v), cov = i < shown;
        if (cov) {
          nCov++;
          const w = lenOf(i) / ZW * AW;
          if (w >= 0.25) g.rect(px - w / 2, zy - 28, w, 28, { fill: api.alpha(C.amber, 0.3) });
          g.line(px, zy, px, zy - 20, { color: C.rose, width: 1.6 });
        } else {
          g.line(px, zy, px, zy - 11, { color: C.dim, width: 1 });
        }
        if (px - lastFrac > 34) {
          lastFrac = px;
          g.text(`${r.p}/${r.q}`, px, zy + 9, { size: 10, color: cov ? C.rose : C.dim, align: 'center', mono: true });
          if (cov && px - lastW > 72) { lastW = px; g.text(`宽 ${sci(lenOf(i))}`, px, zy + 21, { size: 10, color: C.amber, align: 'center', mono: true }); }
        }
      }
      g.ctx.restore();
      g.text(narrow ? `窗口里 ${nCov} 个已盖住、${nIn - nCov} 个未盖（还有无穷多个）` : `窗口里：${nCov} 个已盖住（红），${nIn - nCov} 个还没盖到（灰）—— 还有无穷多个分母更大的`,
        L, zTop + zH + 10, { size: 10, color: C.muted });

      // —— 长度预算条：整条代表 ε
      g.text(narrow ? `预算 ε = ${e}，依次分给 ε/2, ε/4, ε/8, …` : `长度预算 ε = ${e}：依次分给第 1, 2, 3, … 个有理数 ε/2, ε/4, ε/8, …`, L, bY - 12, { size: 10.5, color: C.amber });
      g.rect(L, bY, AW, 14, { fill: '#111a2c', stroke: C.faint, width: 1 });
      let acc = 0;
      for (let i = 0; i < Math.min(shown, 14); i++) {
        const w = AW / Math.pow(2, i + 1);
        g.rect(L + acc, bY, w, 14, { fill: i % 2 ? api.alpha(C.amber, 0.55) : api.alpha(C.orange, 0.75) });
        if (w > 30) g.text(`ε/${Math.pow(2, i + 1)}`, L + acc + w / 2, bY + 7, { size: 10, color: '#0b1220', align: 'center', weight: 700 });
        acc += w;
      }
      if (shown > 14) g.rect(L + acc, bY, AW * (1 - Math.pow(2, -shown)) - acc, 14, { fill: api.alpha(C.amber, 0.55) });
      g.text(narrow ? `还剩 ε/2${sup(shown)} ≈ ${sci(e * Math.pow(2, -shown))}，永远用不完` : `已用 ε(1 − 2⁻${sup(shown)})，还剩 ε/2${sup(shown)} ≈ ${sci(e * Math.pow(2, -shown))} —— 永远用不完`, L, bY + 25, { size: 10.5, color: C.muted });

      // —— 读数
      const qmax = qmaxOf(shown);
      const gap = e * Math.pow(2, -shown);
      api.readout([
        { k: '已盖住', v: `${shown} 个有理数（分母 ≤ ${qmax}）`, c: C.rose },
        { k: 'ε', v: String(e), c: C.amber },
        { k: '盖布总长 Σ', v: shown <= 14 ? `${trimNum(sum, 6)} < ε` : `ε − ${sci(gap)}`, c: C.amber },
        { k: '[0,1] 中没盖住的', v: `≥ ${api.fmt(1 - sum, 4)}`, c: C.emerald },
        { k: '随机点落进布里', v: S.darts.length ? `${hits} / ${S.darts.length}` : '—', c: C.sky }
      ]);

      if (e <= 0.01 + 1e-12 && shown >= 200) {
        api.complete('cover');
        api.insight(`盖住了 ${shown} 个有理数，布的总长却还不到 ${e}！照这样把<b>全部</b>有理数（可数无穷多个，能排成一列）都盖住，总长也 ≤ ε。` +
          `而 ε 可以任意小 ⇒ <b>有理数集的勒贝格测度 = 0</b>。[0, 1] 的长度 1 几乎全部“属于”无理数。`, 'good');
      } else if (S.darts.length && now - S.throwAt < 6) {
        const pct = 100 * hits / S.darts.length;
        api.insight(`扔了 ${S.darts.length} 个随机点，只有 <b style="color:#fb7185">${hits}</b> 个（${api.fmt(pct, 1)}%）落进布里，比例不会超过布的总长 ε = ${e}。` +
          '把 ε 调小再扔：几乎全是<b style="color:#34d399">绿点</b>。在测度论看来，随机取一个实数，它是有理数的<b>概率为 0</b>。');
      } else if (shown < 8) {
        api.insight(`第 1 个有理数分到长 ε/2 的布，第 2 个分到 ε/4，第 3 个 ε/8……每块都是上一块的一半，所以总长是 ε/2 + ε/4 + ε/8 + … <b>永远凑不满 ε</b>。`);
      } else {
        api.insight(`看放大窗：再小的一段里都挤满了有理数（有理数<b>处处稠密</b>）。可第 ${shown} 块布只有 ${sci(lenOf(shown - 1))} 长——` +
          `布的总长始终 &lt; ε。“到处都有”不等于“占地方”。`);
      }
    });
  }

  // 一个起伏的函数（勒贝格模式）：∫₀¹ f = 0.95 + 1/(3π)
  const LF = x => 0.8 + 0.3 * x + 0.5 * Math.sin(3 * Math.PI * x) + 0.15 * Math.sin(8 * Math.PI * x);
  const LI = 0.95 + 1 / (3 * Math.PI);
  const LTOP = 1.8;
  const LNS = 1500;
  const LYS = (() => { const a = []; for (let i = 0; i <= LNS; i++) a.push(LF(i / LNS)); return a; })();
  /** {x ∈ [0,1] : f(x) > y} 的区间列表（采样 + 线性插值求交点） */
  function superLevel(y) {
    const out = [];
    let start = LYS[0] > y ? 0 : null;
    for (let i = 1; i <= LNS; i++) {
      const a = LYS[i - 1] - y, b = LYS[i] - y;
      if ((a > 0) !== (b > 0)) {
        const xc = (i - 1 + a / (a - b)) / LNS;
        if (b > 0) start = xc; else { out.push([start, xc]); start = null; }
      }
    }
    if (start !== null) out.push([start, 1]);
    return out;
  }
  const lenOfSet = iv => iv.reduce((s, [a, b]) => s + b - a, 0);

  function measureLebesgue(api) {
    const { g, C, W, H, store: S } = api;
    if (S.ln == null) { S.ln = 4; S.lm = 4; S.ly = 1.45; }
    const narrow = W < 560;
    let panels;
    if (narrow) {
      const ph = (H - 16) / 2;
      panels = [{ left: 34, top: 20, width: W - 46, height: ph - 34 }, { left: 34, top: 20 + ph, width: W - 46, height: ph - 34 }];
    } else {
      const pw = (W - 70) / 2;
      panels = [{ left: 34, top: 24, width: pw - 8, height: H - 56 }, { left: 34 + pw + 28, top: 24, width: pw - 8, height: H - 56 }];
    }
    const csR = g.coords(Object.assign({ xmin: 0, xmax: 1, ymin: 0, ymax: LTOP }, panels[0]));
    const csL = g.coords(Object.assign({ xmin: 0, xmax: 1, ymin: 0, ymax: LTOP }, panels[1]));

    api.slider({ label: '黎曼：竖条数 n', min: 1, max: 100, step: 1, value: S.ln, onInput: v => { S.ln = v; } });
    api.slider({ label: '勒贝格：分层数 m', min: 1, max: 60, step: 1, value: S.lm, onInput: v => { S.lm = v; } });
    api.note('在右（下）图里<b>上下拖动</b>琥珀色横线，看集合 {x : f(x) > y} 在 x 轴上是哪几段。');

    let drag = false;
    const inL = p => csL.inside(p.x, p.y) || (p.x > csL.left - 10 && p.x < csL.left + csL.width + 14 && p.y > csL.top - 8 && p.y < csL.top + csL.height + 8);
    const setY = p => { S.ly = api.clamp(csL.fromY(p.y), 0.02, LTOP - 0.02); };
    api.pointer({
      down(p) { if (inL(p)) { drag = true; setY(p); } },
      move(p) { api.setCursor(drag ? 'grabbing' : inL(p) ? 'ns-resize' : 'default'); if (drag) setY(p); },
      up() { drag = false; }
    });

    let cacheM = -1, layers = [], Lsum = 0;
    function buildLayers(m) {
      const dy = LTOP / m;
      layers = []; Lsum = 0;
      for (let k = 0; k < m; k++) {
        const iv = superLevel((k + 0.5) * dy);
        layers.push(iv);
        Lsum += dy * lenOfSet(iv);
      }
      cacheM = m;
    }

    function frameAxes(cs, title, color) {
      cs.grid(null, { xstep: 0.25, ystep: 0.5 });
      g.line(cs.left, cs.Y(0), cs.left + cs.width, cs.Y(0), { color: C.axis, width: 1.2 });
      g.line(cs.left, cs.top, cs.left, cs.top + cs.height, { color: C.axis, width: 1.2 });
      [0.5, 1, 1.5].forEach(y => g.text(String(y), cs.left - 5, cs.Y(y), { size: 10, color: C.dim, align: 'right', mono: true }));
      [0, 0.5, 1].forEach(x => g.text(String(x), cs.X(x), cs.Y(0) + 11, { size: 10, color: C.dim, align: 'center', mono: true }));
      g.text(title, cs.left + 6, cs.top - 9, { size: 11.5, color, weight: 700 });
    }

    api.frame(() => {
      const n = S.ln, m = S.lm;
      if (cacheM !== m) buildLayers(m);
      let Rsum = 0;
      for (let i = 0; i < n; i++) Rsum += LF((i + 0.5) / n) / n;
      const eR = Math.abs(Rsum - LI) / LI, eL = Math.abs(Lsum - LI) / LI;
      const dy = LTOP / m;
      const set = superLevel(S.ly), segs = set.length, slen = lenOfSet(set);
      g.clear();

      // —— 黎曼
      frameAxes(csR, `黎曼：竖着切 ${n} 条（取中点高度）`, C.sky);
      for (let i = 0; i < n; i++) {
        const a = i / n, b = (i + 1) / n, h = LF((a + b) / 2);
        csR.rect(a, 0, b, h, { fill: api.alpha(C.sky, 0.28), stroke: n <= 50 ? api.alpha(C.sky, 0.8) : null, width: 1 });
      }
      csR.plot(LF, { color: C.text, width: 2, from: 0, to: 1 });

      // —— 勒贝格
      frameAxes(csL, `勒贝格：横着切 ${m} 层`, C.emerald);
      const kSel = Math.min(m - 1, Math.floor(S.ly / dy));
      layers.forEach((iv, k) => {
        const col = api.hsl(160 - 120 * k / Math.max(1, m - 1), 70, 55, k === kSel ? 0.75 : 0.32);
        iv.forEach(([a, b]) => csL.rect(a, k * dy, b, (k + 1) * dy, { fill: col, stroke: k === kSel ? '#fff' : null, width: 1 }));
      });
      csL.plot(LF, { color: C.text, width: 2, from: 0, to: 1 });
      // 选中的水平线与集合 {f > y}
      csL.line(0, S.ly, 1, S.ly, { color: C.amber, width: 2 });
      set.forEach(([a, b]) => {
        csL.line(a, 0, a, S.ly, { color: C.amber, width: 1, dash: [3, 3], alpha: 0.7 });
        csL.line(b, 0, b, S.ly, { color: C.amber, width: 1, dash: [3, 3], alpha: 0.7 });
        g.line(csL.X(a), csL.Y(0) + 1, csL.X(b), csL.Y(0) + 1, { color: C.amber, width: 5, cap: 'butt' });
      });
      g.circle(csL.X(1) + 7, csL.Y(S.ly), 7, { fill: C.amber, stroke: '#fff', width: 2 });
      const lab = `y = ${api.fmt(S.ly, 2)}`;
      g.text(lab, csL.X(1) - 4, csL.Y(S.ly) + (S.ly > LTOP - 0.25 ? 11 : -10), { size: 10.5, color: C.amber, align: 'right', weight: 700, bg: C.bg, bgAlpha: 0.7 });

      api.readout([
        { k: '精确值 ∫₀¹ f dx', v: api.fmt(LI, 4), c: C.text },
        { k: `黎曼和 (n=${n})`, v: `${api.fmt(Rsum, 4)}（误差 ${api.fmt(eR * 100, 2)}%）`, c: C.sky },
        { k: `勒贝格和 (m=${m})`, v: `${api.fmt(Lsum, 4)}（误差 ${api.fmt(eL * 100, 2)}%）`, c: C.emerald },
        { k: `{f > ${api.fmt(S.ly, 2)}} 的长度`, v: `${api.fmt(slen, 3)}（${segs} 段）`, c: C.amber }
      ]);

      if (segs >= 2) api.complete('split');
      if (eR < 0.01 && eL < 0.01) {
        api.complete('both');
        api.insight('两种切法都逼近了同一个面积（误差 &lt; 1%）。但勒贝格的切法更强大：它只要求会量 {x : f(x) > y} 的<b>长度（测度）</b>。' +
          '比如“有理数处取 1、无理数处取 0”的狄利克雷函数：{f > 0.5} 正是有理数集，测度为 0（见上一个模式），所以勒贝格积分 = 0；黎曼和却随取点忽 0 忽 1，根本不收敛。', 'good');
      } else if (segs >= 2) {
        api.insight(`在 y = ${api.fmt(S.ly, 2)} 处，{x : f(x) > y} 断成了 <b>${segs} 段</b>，总长 ${api.fmt(slen, 3)}。勒贝格不在乎集合碎成几段，只要能量出总长度。` +
          `第 k 层的面积 = 层高 Δy × 这个长度，把各层加起来就是积分。`);
      } else {
        api.insight('打个比方——数钱：<b style="color:#38bdf8">黎曼</b>按收到的顺序一张张加；<b style="color:#34d399">勒贝格</b>先按面额分类，再算“面额 × 张数”。' +
          '这里“面额”是高度 y，“张数”是 {x : f(x) > y} 的长度。把横线往下拖，看这个集合怎样变化。');
      }
    });
  }

  defineLab('measure_theory', {
    title: '测度实验台：给集合量“长度”',
    intro: '测度就是严格意义上的“长度”。反直觉的是：[0, 1] 里的<b>有理数</b>虽然无穷多、而且处处都有，却能被<b>总长任意小</b>的一串小区间盖住——它们的长度（勒贝格测度）为 0。' +
      '有了“量任意集合长度”的本领，就能换一种方式求积分：不竖着切，而是<b>按高度横着切</b>。',
    modes: [
      { id: 'cover', label: '有理数的总长度为 0' },
      { id: 'lebesgue', label: '黎曼 vs 勒贝格' }
    ],
    steps: {
      cover: [
        '把有理数按分母从小到大排成一列：0/1, 1/1, 1/2, 1/3, 2/3, 1/4, …，第 n 个盖一块长 <b style="color:#fbbf24">ε/2ⁿ</b> 的布',
        '拖动滑块增大 N、减小 ε（向右拖 ε 变小），看<b style="color:#fbbf24">盖布总长</b>是否超过 ε',
        '在数轴上拖动<b style="color:#38bdf8">蓝色放大镜</b>：任何一小段里都有很多<b style="color:#fb7185">有理数</b>',
        '点「随机扔 50 个点」：随机点几乎都是<b style="color:#34d399">绿色</b>（没落进布里）'
      ],
      lebesgue: [
        '左（上）图：<b style="color:#38bdf8">黎曼</b>把区间竖着切成 n 条矩形',
        '右（下）图：<b style="color:#34d399">勒贝格</b>把 y 轴横着切成 m 层，每层面积 = 层高 × {x : f(x) > y} 的长度',
        '上下拖动<b style="color:#fbbf24">琥珀色横线</b>，x 轴上的粗线就是集合 {x : f(x) > y}',
        '增大 n 和 m，比较两种近似与精确值的误差'
      ]
    },
    missions: [
      { id: 'cover', text: '把 ε 调到 0.01 并盖住至少 200 个有理数，确认盖布总长仍小于 0.01' },
      { id: 'both', text: '让黎曼和与勒贝格和的误差<b>同时</b>小于 1%' },
      { id: 'split', text: '在勒贝格图中找到一个高度 y，使 {x : f(x) > y} 由 2 段或更多段组成' }
    ],
    setup(api) {
      if (api.mode === 'lebesgue') return measureLebesgue(api);
      return measureCover(api);
    }
  });

  /* ======================================================== 2. 微分几何 differential_geometry */
  const RIGHT_RHO = Math.acos(1 / Math.sqrt(3)) * 180 / Math.PI;   // 54.7356°：此时顶点恰为 (1,0,0)、(0,1,0)、(0,0,1)
  const TRI_C = norm3([1, 1, 1]), TRI_E1 = norm3([1, -1, 0]), TRI_E2 = norm3([-1, -1, 2]);
  /** 等边球面三角形：顶点在以 TRI_C 为中心、角半径 ρ 的小圆上（第一个顶点朝北） */
  function triVerts(rhoDeg) {
    const r = rhoDeg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [90, 210, 330].map(t => {
      t = t * Math.PI / 180;
      const ct = Math.cos(t), st = Math.sin(t);
      return [0, 1, 2].map(i => c * TRI_C[i] + s * (ct * TRI_E1[i] + st * TRI_E2[i]));
    });
  }
  /** 球面线性插值：大圆弧上的点 */
  function slerp(a, b, t) {
    const om = Math.acos(Math.max(-1, Math.min(1, dot3(a, b))));
    if (om < 1e-9) return a.slice();
    const s = Math.sin(om), wa = Math.sin((1 - t) * om) / s, wb = Math.sin(t * om) / s;
    return [wa * a[0] + wb * b[0], wa * a[1] + wb * b[1], wa * a[2] + wb * b[2]];
  }
  /** 在 A 点指向 B 的大圆切向量 */
  const tangentTo = (A, B) => { const d = dot3(A, B); return norm3([B[0] - d * A[0], B[1] - d * A[1], B[2] - d * A[2]]); };
  const sphAngle = (A, B, Cc) => Math.acos(Math.max(-1, Math.min(1, dot3(tangentTo(A, B), tangentTo(A, Cc)))));
  const latlon = (lat, lon) => [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];

  /** 正交投影的球：P(p) → [屏幕x, 屏幕y, 深度]（深度 < 0 在前半球） */
  function makeSphere(g, C, cx, cy, R, yaw, pitch) {
    const P = p => { const q = rot3(p, yaw, pitch); return [cx + R * q[0], cy - R * q[2], q[1]]; };
    const sp = {
      cx, cy, R, P,
      /** 把屏幕点反投影到前半球（球外的点压到边缘） */
      unproject(px, py) {
        let u = (px - cx) / R, v = (cy - py) / R;
        const r2 = u * u + v * v;
        if (r2 > 1) { const k = 1 / Math.sqrt(r2); u *= k; v *= k; }
        return unrot3([u, -Math.sqrt(Math.max(0, 1 - u * u - v * v)), v], yaw, pitch);
      },
      body() {
        const ctx = g.ctx;
        ctx.save();
        const gr = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.08, cx, cy, R);
        gr.addColorStop(0, '#203154');
        gr.addColorStop(1, '#0a1222');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, TAU);
        ctx.fill();
        ctx.restore();
        g.circle(cx, cy, R, { stroke: api_alpha(C.sky, 0.45), width: 1.5 });
      },
      /** 3D 曲线：前半球实线，后半球淡虚线 */
      curve(pts, o) {
        let run = [], front = null;
        const flush = () => {
          if (run.length < 2) return;
          if (front) g.polyline(run, { color: o.color, width: o.width ?? 2, alpha: o.alpha ?? 1 });
          else if (!o.frontOnly) g.polyline(run, { color: o.color, width: Math.max(1, (o.width ?? 2) * 0.6), dash: [3, 4], alpha: o.backAlpha ?? 0.28 });
        };
        for (const p of pts) {
          const s = P(p), f = s[2] <= 0;
          if (front === null) front = f;
          if (f !== front) { run.push([s[0], s[1]]); flush(); run = [[s[0], s[1]]]; front = f; } else run.push([s[0], s[1]]);
        }
        flush();
      },
      grid(o = {}) {
        const step = Math.PI / 30;
        for (let k = 0; k < 12; k++) {
          const lon = k * Math.PI / 6, pts = [];
          for (let lat = -Math.PI / 2; lat <= Math.PI / 2 + 1e-9; lat += step) pts.push(latlon(lat, lon));
          sp.curve(pts, { color: C.muted, width: 1, alpha: 0.35, backAlpha: 0.12 });
        }
        [-60, -30, 0, 30, 60].forEach(d => {
          const lat = d * Math.PI / 180, pts = [];
          for (let lon = 0; lon <= TAU + 1e-9; lon += step) pts.push(latlon(lat, lon));
          sp.curve(pts, d === 0 ? { color: o.equator || C.muted, width: 1.6, alpha: 0.8, backAlpha: 0.2 } : { color: C.muted, width: 1, alpha: 0.35, backAlpha: 0.12 });
        });
        const np = P([0, 0, 1]);
        if (np[2] <= 0) { g.dot(np[0], np[1], 3, C.text); g.text('北极', np[0] + 6, np[1] - 8, { size: 10.5, color: C.text }); }
      }
    };
    return sp;
  }
  const api_alpha = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

  function dgSphere(api) {
    const { g, C, W, H, store: S } = api;
    const YAW0 = -135 * Math.PI / 180, PITCH0 = 32 * Math.PI / 180;
    if (S.yaw == null) { S.yaw = YAW0; S.pitch = PITCH0; S.touched = false; }
    if (S.rho == null) S.rho = 30;
    const narrow = W < 600;
    const R = narrow ? Math.min(H / 2 - 34, W / 2 - 18) : Math.min(H / 2 - 20, (W - 300) / 2);
    const cx = narrow ? W / 2 : 22 + R, cy = narrow ? H / 2 + 6 : H / 2;
    const px0 = cx + R + 34;   // 右侧信息面板起点（宽屏）

    const snapRho = v => (Math.abs(v - RIGHT_RHO) < 0.36 ? RIGHT_RHO : v);
    const sl = api.slider({ label: '三角形大小 ρ', min: 2, max: 85, step: 0.5, value: S.rho, format: v => `${api.trim(v, 1)}°`, onInput: v => { S.rho = snapRho(v); S.touched = true; } });
    api.button('回到正面视角', () => { S.yaw = YAW0; S.pitch = PITCH0; S.touched = true; });
    api.note('ρ = 三角形顶点到中心的球面角距离。也可以直接拖动三角形的顶点；拖动球面其他地方可旋转。');

    let drag = null, last = null, sp = null, verts = null;
    const hitVertex = p => {
      if (!sp || !verts) return false;
      return verts.some(v => { const s = sp.P(v); return s[2] <= 0.05 && Math.hypot(p.x - s[0], p.y - s[1]) < 16; });
    };
    api.pointer({
      down(p) {
        S.touched = true;
        drag = hitVertex(p) ? 'vertex' : 'rotate';
        last = p;
      },
      move(p) {
        api.setCursor(drag ? 'grabbing' : hitVertex(p) ? 'grab' : Math.hypot(p.x - cx, p.y - cy) < R ? 'move' : 'default');
        if (drag === 'rotate' && last) {
          S.yaw += (p.x - last.x) * 0.01;
          S.pitch = api.clamp(S.pitch + (p.y - last.y) * 0.01, -1.45, 1.45);
        } else if (drag === 'vertex') {
          const q = sp.unproject(p.x, p.y);
          const r = Math.acos(api.clamp(dot3(q, TRI_C), -1, 1)) * 180 / Math.PI;
          S.rho = snapRho(api.clamp(Math.round(r * 10) / 10, 2, 85));
          sl.value = S.rho;
        }
        last = p;
      },
      up() { drag = null; last = null; }
    });

    api.frame((dt, t) => {
      const yaw = S.touched ? S.yaw : S.yaw + 0.22 * Math.sin(t * 0.6);
      sp = makeSphere(g, C, cx, cy, R, yaw, S.pitch);
      verts = triVerts(S.rho);
      const [A, B, Cc] = verts;
      const angs = [sphAngle(A, B, Cc), sphAngle(B, Cc, A), sphAngle(Cc, A, B)].map(a => a * 180 / Math.PI);
      const sum = angs[0] + angs[1] + angs[2], E = sum - 180, Erad = E * Math.PI / 180, frac = Erad / (4 * Math.PI);
      const right3 = angs.every(a => Math.abs(a - 90) < 0.3);
      g.clear();
      sp.body();
      sp.grid({ equator: right3 ? C.amber : C.muted });

      // 三角形：三条大圆弧
      const edge = (a, b) => { const pts = []; for (let i = 0; i <= 40; i++) pts.push(slerp(a, b, i / 40)); return pts; };
      const E1 = edge(A, B), E2 = edge(B, Cc), E3 = edge(Cc, A);
      const fillPts = E1.concat(E2, E3).map(p => {
        const s = sp.P(p);
        if (s[2] <= 0) return [s[0], s[1]];
        const dx = s[0] - cx, dy = s[1] - cy, l = Math.hypot(dx, dy) || 1;   // 背面的点压到球的轮廓上
        return [cx + dx / l * R, cy + dy / l * R];
      });
      g.poly(fillPts, { fill: api.alpha(C.sky, 0.2) });
      [E1, E2, E3].forEach(e => sp.curve(e, { color: C.sky, width: 3, backAlpha: 0.45 }));

      // 角的小弧与标签
      const side = Math.acos(api.clamp(dot3(A, B), -1, 1));
      const sidePx = side * R;
      const ra = Math.min(side * 0.28, 0.22);
      const names = ['A', 'B', 'C'];
      verts.forEach((V, i) => {
        const P1 = verts[(i + 1) % 3], P2 = verts[(i + 2) % 3];
        const t1 = tangentTo(V, P1), t2 = tangentTo(V, P2);
        const arc = [];
        for (let k = 0; k <= 16; k++) {
          const s = k / 16, d = norm3([t1[0] * (1 - s) + t2[0] * s, t1[1] * (1 - s) + t2[1] * s, t1[2] * (1 - s) + t2[2] * s]);
          arc.push([0, 1, 2].map(j => Math.cos(ra) * V[j] + Math.sin(ra) * d[j]));
        }
        sp.curve(arc, { color: C.amber, width: 2, frontOnly: true });
        const sv = sp.P(V);
        if (sv[2] > 0.05) return;
        // 顶点名：沿“中心 → 顶点”方向往外放
        const so = sp.P(TRI_C);
        let ox = sv[0] - so[0], oy = sv[1] - so[1];
        const ol = Math.hypot(ox, oy) || 1;
        ox /= ol; oy /= ol;
        g.text(names[i], sv[0] + ox * 16, sv[1] + oy * 16, { size: 12, color: C.sky, weight: 800, align: 'center' });
        if (sidePx > 75) {
          const bis = norm3([t1[0] + t2[0], t1[1] + t2[1], t1[2] + t2[2]]);
          const rl = Math.min(side * 0.5, ra * 2.3);
          const lp = sp.P([0, 1, 2].map(j => Math.cos(rl) * V[j] + Math.sin(rl) * bis[j]));
          if (lp[2] <= 0) g.text(`${api.fmt(angs[i], 1)}°`, lp[0], lp[1], { size: 11, color: C.amber, weight: 700, align: 'center', bg: C.panel, bgAlpha: 0.7 });
        }
      });
      verts.forEach(V => { const s = sp.P(V); if (s[2] <= 0.05) g.circle(s[0], s[1], 6.5, { fill: C.sky, stroke: '#fff', width: 2 }); });

      // 信息
      if (narrow) {
        g.text(`内角和 ${api.fmt(sum, 2)}° = 180° + ${api.fmt(E, 2)}°`, 10, 14, { size: 12, color: C.emerald, weight: 700 });
        g.text(`面积 = ${api.fmt(Erad, 3)}（R = 1）= 球面的 ${api.fmt(frac * 100, 2)}%`, 10, H - 10, { size: 11, color: C.violet });
      } else {
        const x = px0, w = W - x - 16;
        let y = 34;
        g.text('球面三角形（R = 1）', x, y, { size: 12, color: C.muted }); y += 28;
        g.text(`∠A + ∠B + ∠C = ${api.fmt(sum, 2)}°`, x, y, { size: 15, color: C.emerald, weight: 800 }); y += 24;
        g.text(`= 180° + ${api.fmt(E, 2)}°`, x + 14, y, { size: 13, color: C.text, weight: 600 }); y += 28;
        g.text(`超出量 E = ${api.fmt(E, 2)}° = ${api.fmt(Erad, 3)} rad`, x, y, { size: 12, color: C.rose }); y += 22;
        g.text(`面积 = E × R² = ${api.fmt(Erad, 3)}`, x, y, { size: 12, color: C.violet }); y += 22;
        g.text(`= 整个球面 4π 的 ${api.fmt(frac * 100, 2)}%`, x + 14, y, { size: 12, color: C.violet }); y += 34;
        // 内角和刻度条：180° ~ 540°
        const bx = x + 4, bw = Math.max(60, w - 12), BX = v => bx + (v - 180) / 360 * bw;
        g.text('内角和的范围', x, y, { size: 11, color: C.muted }); y += 16;
        g.rect(bx, y, bw, 10, { fill: '#111a2c', stroke: C.faint, width: 1, radius: 4 });
        g.rect(bx, y, Math.max(2, BX(Math.min(540, sum)) - bx), 10, { fill: api.alpha(C.emerald, 0.7), radius: 4 });
        [[180, '180°'], [270, '270°'], [360, '360°'], [540, '540°']].forEach(([v, s]) => {
          g.line(BX(v), y - 3, BX(v), y + 13, { color: C.muted, width: 1 });
          g.text(s, BX(v), y + 23, { size: 10, color: C.dim, align: 'center', mono: true });
        });
        y += 44;
        if (w > 200) {
          g.text('平面三角形：永远 180°', x, y, { size: 11, color: C.dim }); y += 18;
          g.text('球面三角形：180° + 面积/R²', x, y, { size: 11, color: C.dim });
        }
      }

      api.readout([
        { k: '∠A', v: `${api.fmt(angs[0], 2)}°`, c: C.amber },
        { k: '∠B', v: `${api.fmt(angs[1], 2)}°`, c: C.amber },
        { k: '∠C', v: `${api.fmt(angs[2], 2)}°`, c: C.amber },
        { k: '内角和', v: `${api.fmt(sum, 2)}°`, c: C.emerald },
        { k: '面积 = E(弧度)·R²', v: `${api.fmt(Erad, 4)}（球面的 ${api.fmt(frac * 100, 2)}%）`, c: C.violet }
      ]);

      if (sum < 181) api.complete('small');
      if (right3) api.complete('right3');
      if (sum > 360) api.complete('over360');

      if (right3) {
        api.insight('三个角都是 <b>90°</b>！顶点正好是<b>北极</b>和<b>赤道上经度相差 90° 的两点</b>：两条边是经线，第三条边是赤道（黄色）。' +
          '内角和 270°，超出 90° = π/2 弧度 ⇒ 面积 = π/2，恰好是球面积 4π 的 <b>1/8</b>。', 'good');
      } else if (sum < 181) {
        api.insight(`三角形很小时几乎是平的：内角和只比 180° 多 ${api.fmt(E, 3)}°。地面上的三角形对地球来说都“很小”，所以平面几何在日常生活中够用。`, 'good');
      } else if (sum > 360) {
        api.insight(`内角和 ${api.fmt(sum, 1)}°，比 360° 还大——每个角都超过了 120°！三角形继续变大，三个顶点最终落在同一个大圆上，三角形变成半个球面，内角和逼近 <b>540°</b>。`, 'warn');
      } else {
        api.insight(`球面上的“直线”是<b>大圆</b>（过球心的圆，两点间最短路径），三条边都是大圆弧。超出 180° 的部分 E 与面积成正比：<b>E（弧度）= 面积 / R²</b>。` +
          `现在超出 ${api.fmt(E, 2)}°，面积 ${api.fmt(Erad, 3)}。三角形越大，超出越多——这正是“空间弯曲”的标志。`);
      }
    });
  }

  const EARTH_Q = 10000;              // 赤道到北极 10 000 km（子午线周长约 40 000 km，这正是“米”最初的定义）
  const EARTH_R = 2 * EARTH_Q / Math.PI;
  function dgParallel(api) {
    const { g, C, W, H, store: S } = api;
    if (S.walk == null) { S.walk = 0; S.d0 = 2000; S.pyaw = -Math.PI / 2; S.ppitch = 0.45; }
    const narrow = W < 560;
    let R, cx, cy, chart;
    if (narrow) {
      R = Math.min(W / 2 - 24, (H - 112) / 2);
      cx = W / 2; cy = 12 + R;
      chart = { left: 46, top: cy + R + 26, width: W - 62, height: H - (cy + R + 26) - 22 };
    } else {
      R = Math.min(H / 2 - 22, W * 0.27);
      cx = 22 + R; cy = H / 2;
      const left = cx + R + 70;
      chart = { left, top: 34, width: W - left - 18, height: H - 84 };
    }
    let playing = false;
    const sWalk = api.slider({ label: '向北走的距离', min: 0, max: EARTH_Q, step: 50, value: S.walk, format: v => `${Math.round(v)} km`, onInput: v => { S.walk = v; playing = false; } });
    api.slider({ label: '起点间距 d₀', min: 500, max: 5000, step: 100, value: S.d0, format: v => `${v} km`, onInput: v => { S.d0 = v; } });
    api.note('取地球从赤道到北极 = 10 000 km（“米”最初就定义为这段距离的一千万分之一）。');
    const play = api.button('▶ 一起向北走', () => {
      if (S.walk >= EARTH_Q) S.walk = 0;
      playing = !playing;
    }, { primary: true });

    let drag = null, last = null, sp = null, walkers = null;
    const hitWalker = p => sp && walkers && walkers.some(w => { const s = sp.P(w); return s[2] <= 0.05 && Math.hypot(p.x - s[0], p.y - s[1]) < 16; });
    const cs = g.coords({ xmin: 0, xmax: EARTH_Q, ymin: 0, ymax: 1, left: chart.left, top: chart.top, width: chart.width, height: chart.height });
    const setWalk = v => { S.walk = api.clamp(Math.round(v / 50) * 50, 0, EARTH_Q); sWalk.value = S.walk; playing = false; };
    api.pointer({
      down(p) {
        last = p;
        if (hitWalker(p)) drag = 'walker';
        else if (cs.inside(p.x, p.y)) { drag = 'chart'; setWalk(cs.fromX(p.x)); }
        else drag = 'rotate';
      },
      move(p) {
        api.setCursor(drag ? 'grabbing' : hitWalker(p) ? 'grab' : cs.inside(p.x, p.y) ? 'pointer' : 'default');
        if (drag === 'rotate' && last) {
          S.pyaw += (p.x - last.x) * 0.01;
          S.ppitch = api.clamp(S.ppitch + (p.y - last.y) * 0.01, -1.45, 1.45);
        } else if (drag === 'walker') {
          const q = sp.unproject(p.x, p.y);
          setWalk(Math.asin(api.clamp(q[2], 0, 1)) / (Math.PI / 2) * EARTH_Q);
        } else if (drag === 'chart') setWalk(cs.fromX(p.x));
        last = p;
      },
      up() { drag = null; last = null; }
    });

    api.frame(dt => {
      if (playing) {
        S.walk = Math.min(EARTH_Q, S.walk + dt * 2200);
        sWalk.value = Math.round(S.walk / 50) * 50;
        if (S.walk >= EARTH_Q) playing = false;
      }
      play.label = playing ? '⏸ 暂停' : S.walk >= EARTH_Q ? '↺ 从赤道重新出发' : '▶ 一起向北走';
      const phi = S.walk / EARTH_Q * Math.PI / 2, dl = S.d0 / EARTH_R;
      const cosphi = S.walk >= EARTH_Q ? 0 : Math.cos(phi);
      const gap = S.d0 * cosphi;
      const lons = [-dl / 2, dl / 2], cols = [C.sky, C.rose];
      sp = makeSphere(g, C, cx, cy, R, S.pyaw, S.ppitch);
      walkers = lons.map(l => latlon(phi, l));
      g.clear();
      sp.body();
      sp.grid({ equator: C.muted });

      lons.forEach((lon, i) => {
        const done = [], todo = [];
        for (let k = 0; k <= 40; k++) { const la = phi * k / 40; done.push(latlon(la, lon)); }
        for (let k = 0; k <= 30; k++) { const la = phi + (Math.PI / 2 - phi) * k / 30; todo.push(latlon(la, lon)); }
        sp.curve(todo, { color: cols[i], width: 1.5, alpha: 0.45, backAlpha: 0.2 });
        sp.curve(done, { color: cols[i], width: 3.5 });
        // 出发方向：正北（与赤道垂直）
        const P0 = latlon(0, lon), n = [0, 0, 1];
        const a0 = sp.P(P0), a1 = sp.P([P0[0] + n[0] * 0.22, P0[1] + n[1] * 0.22, P0[2] + n[2] * 0.22]);
        if (a0[2] <= 0) {
          g.arrow(a0[0], a0[1], a1[0], a1[1], { color: cols[i], width: 2, alpha: 0.9 });
          // 直角记号
          const e = [-Math.sin(lon) * (i ? -1 : 1), Math.cos(lon) * (i ? -1 : 1), 0], s = 0.06;
          const c1 = sp.P(norm3([P0[0] + n[0] * s, P0[1] + n[1] * s, P0[2] + n[2] * s]));
          const c2 = sp.P(norm3([P0[0] + (n[0] + e[0]) * s, P0[1] + (n[1] + e[1]) * s, P0[2] + (n[2] + e[2]) * s]));
          const c3 = sp.P(norm3([P0[0] + e[0] * s, P0[1] + e[1] * s, P0[2] + e[2] * s]));
          g.polyline([[c1[0], c1[1]], [c2[0], c2[1]], [c3[0], c3[1]]], { color: C.text, width: 1.2 });
        }
      });
      // 赤道上的起点间距与当前间距（沿纬线）
      const arcAt = lat => { const pts = []; for (let k = 0; k <= 30; k++) pts.push(latlon(lat, lons[0] + (lons[1] - lons[0]) * k / 30)); return pts; };
      sp.curve(arcAt(0), { color: C.amber, width: 2, alpha: 0.5, backAlpha: 0.15 });
      if (cosphi > 0) sp.curve(arcAt(phi), { color: C.amber, width: 3 });
      const mid = sp.P(latlon(phi, 0));
      if (mid[2] <= 0 && cosphi > 0.02) g.text(`${Math.round(gap)} km`, mid[0], mid[1] - 13, { size: 11, color: C.amber, weight: 700, align: 'center', bg: C.panel, bgAlpha: 0.75 });
      const m0 = sp.P(latlon(0, 0));
      if (m0[2] <= 0 && phi > 0.12) g.text(`d₀ = ${S.d0} km`, m0[0], m0[1] + 14, { size: 10.5, color: C.amber, align: 'center', alpha: 0.8 });
      walkers.forEach((w, i) => { const s = sp.P(w); if (s[2] <= 0.05) g.circle(s[0], s[1], 7, { fill: cols[i], stroke: '#fff', width: 2 }); });

      // —— 右（下）：间距随距离变化
      g.line(cs.left, cs.Y(0), cs.left + cs.width, cs.Y(0), { color: C.axis, width: 1.2 });
      g.line(cs.left, cs.top, cs.left, cs.top + cs.height, { color: C.axis, width: 1.2 });
      cs.line(0, 1, EARTH_Q, 1, { color: C.muted, width: 1.2, dash: [5, 4] });
      if (!narrow) g.text('平面上的平行线：间距永远 = d₀', cs.X(EARTH_Q), cs.Y(1) - 10, { size: 10.5, color: C.muted, align: 'right' });
      cs.plot(s => Math.cos(s / EARTH_Q * Math.PI / 2), { color: C.amber, width: 1.4, alpha: 0.45 });
      cs.plot(s => Math.cos(s / EARTH_Q * Math.PI / 2), { color: C.amber, width: 3, from: 0, to: S.walk });
      cs.point(S.walk, cosphi, { color: C.amber, r: 5 });
      g.text('d₀', cs.left - 6, cs.Y(1), { size: 10, color: C.dim, align: 'right', mono: true });
      g.text('0', cs.left - 6, cs.Y(0), { size: 10, color: C.dim, align: 'right', mono: true });
      g.text('d₀/2', cs.left - 6, cs.Y(0.5), { size: 10, color: C.dim, align: 'right', mono: true });
      [0, 5000, 10000].forEach(v => g.text(v ? `${v / 1000}千km` : '0', cs.X(v), cs.Y(0) + 11, { size: 10, color: C.dim, align: v === 10000 ? 'right' : 'center', mono: true }));
      if (!narrow) {
        g.text('两人间距 = d₀ · cos(纬度)', cs.left + 4, cs.top - 16, { size: 12, color: C.amber, weight: 700 });
        g.text('赤道', cs.X(0), cs.Y(0) + 24, { size: 10, color: C.dim, align: 'center' });
        g.text('北极', cs.X(EARTH_Q), cs.Y(0) + 24, { size: 10, color: C.dim, align: 'right' });
      } else {
        g.text('间距 = d₀·cos(纬度)', cs.left + cs.width, cs.top - 12, { size: 10.5, color: C.amber, align: 'right' });
      }

      const latDeg = S.walk / EARTH_Q * 90;
      api.readout([
        { k: '向北走了', v: `${Math.round(S.walk)} km`, c: C.sky },
        { k: '纬度 φ', v: `${api.fmt(latDeg, 1)}°`, c: C.text },
        { k: '两人间距（沿纬线）', v: `${Math.round(gap)} km`, c: C.amber },
        { k: '间距 / d₀ = cos φ', v: api.fmt(cosphi, 3), c: C.amber }
      ]);
      if (S.walk >= EARTH_Q) api.complete('meet');
      if (Math.abs(cosphi - 0.5) < 0.006) api.complete('half');

      if (S.walk >= EARTH_Q) {
        api.insight('两人在<b>北极相遇</b>了！出发时两条路线都垂直于赤道——在平面上这就是两条平行线；可在球面上，任何两条“直线”（大圆）都必然相交。' +
          '欧几里得的平行公设在弯曲的球面上不成立，这就是<b>非欧几何</b>。', 'good');
      } else if (Math.abs(cosphi - 0.5) < 0.006) {
        api.insight(`纬度 ${api.fmt(latDeg, 1)}° ≈ 60°：cos 60° = 1/2，间距正好缩成出发时的<b>一半</b>（${Math.round(gap)} km）。`, 'good');
      } else if (S.walk === 0) {
        api.insight('两人都朝<b>正北</b>出发：路线都与赤道成 90°（看白色直角记号）。在平面上，垂直于同一条直线的两条直线互相平行、永不相交。在球面上会怎样？点「一起向北走」。');
      } else {
        api.insight(`两人都沿经线（大圆，球面上的“直线”）走，谁也没拐弯，间距却从 ${S.d0} km 缩到了 <b>${Math.round(gap)} km</b> = d₀ · cos ${api.fmt(latDeg, 1)}°。` +
          '原因是球面<b>向同一侧弯曲</b>（正曲率），“平行线”会彼此靠拢。');
      }
    });
  }

  defineLab('differential_geometry', {
    title: '球面几何实验台',
    intro: '平面上三角形内角和永远是 180°，平行线永不相交——但这只在<b>平坦</b>的空间成立。在弯曲的球面上，“直线”变成大圆，三角形内角和<b>大于 180°</b>，多出来的部分正比于面积：' +
      '<b>∠A + ∠B + ∠C = π + 面积/R²</b>（角用弧度，π 即 180°）；从赤道出发、方向“平行”的两个人最终会在北极相遇。',
    modes: [
      { id: 'sphere', label: '球面三角形' },
      { id: 'parallel', label: '“平行线”会相交' }
    ],
    steps: {
      sphere: [
        '拖动滑块或直接拖动<b style="color:#38bdf8">蓝色顶点</b>，改变三角形大小；拖动球面其他地方可以旋转',
        '三条边都是<b style="color:#38bdf8">大圆弧</b>（球面上的“直线”），<b style="color:#fbbf24">黄色小弧</b>标出三个内角',
        '对比<b style="color:#34d399">内角和</b>与<b style="color:#a78bfa">面积</b>：内角和 − 180° 恰好等于面积（弧度，R = 1）',
        '试着找到三个角都是 90° 的大小'
      ],
      parallel: [
        '两人从赤道上相距 d₀ 的两点出发，都朝<b>正北</b>走（初始方向都垂直于赤道）',
        '点「一起向北走」或拖动滑块 / 人物 / 右侧曲线，观察<b style="color:#fbbf24">两人间距</b>',
        '对照右（下）图：平面上的平行线间距不变，球面上间距 = d₀ · cos(纬度)'
      ]
    },
    missions: [
      { id: 'small', text: '把三角形缩小到内角和 &lt; 181°（几乎就是平面三角形）' },
      { id: 'right3', text: '做出三个角都是 90° 的球面三角形（内角和 270°）' },
      { id: 'over360', text: '把三角形放大到内角和超过 360°' },
      { id: 'half', text: '在「平行线」中找到两人间距恰好缩成一半的位置' },
      { id: 'meet', text: '让两个人在北极相遇' }
    ],
    setup(api) {
      if (api.mode === 'parallel') return dgParallel(api);
      return dgSphere(api);
    }
  });

  /* ======================================================== 3. 微积分 calculus */
  const CF = {
    sq: { label: 'x²', f: x => x * x, d: x => 2 * x, F: x => x * x * x / 3, Fs: 'x³/3', ds: '2x', view: [-2.5, 2.5, -1, 6.2], crit: [0], zeros: [0], a: 0, b: 2, fa: -2, x0: 1 },
    cubic: { label: 'x³/3 − x', f: x => x * x * x / 3 - x, d: x => x * x - 1, F: x => x * x * x * x / 12 - x * x / 2, Fs: 'x⁴/12 − x²/2', ds: 'x² − 1', view: [-3, 3, -3.2, 3.2], crit: [-1, 1], zeros: [-Math.sqrt(3), 0, Math.sqrt(3)], a: -1, b: 2.5, fa: -2.5, x0: 1.8 },
    sin: { label: 'sin x', f: Math.sin, d: Math.cos, F: x => -Math.cos(x), Fs: '−cos x', ds: 'cos x', view: [-0.6, 7, -1.6, 1.6], crit: [Math.PI / 2, 3 * Math.PI / 2], zeros: [0, Math.PI, 2 * Math.PI], a: 0.5, b: 4, fa: 0, x0: 0.7 },
    exp: { label: 'eˣ', f: Math.exp, d: Math.exp, F: Math.exp, Fs: 'eˣ', ds: 'eˣ', view: [-3, 2.1, -0.7, 7.6], crit: [], zeros: [], a: -2, b: 1.5, fa: -2.5, x0: 1 }
  };
  const CF_OPTS = [{ value: 'sq', label: 'x²' }, { value: 'cubic', label: 'x³/3 − x' }, { value: 'sin', label: 'sin x' }, { value: 'exp', label: 'eˣ' }];

  function calcInit(S, reset) {
    if (S.fn == null) S.fn = 'sq';
    const F = CF[S.fn];
    if (reset || S.x0 == null) {
      S.x0 = F.x0; S.lh = 0; S.a = F.a; S.b = F.b; S.xf = F.fa + (F.view[1] - F.fa) * 0.35;
      if (S.n == null) S.n = 8;
      if (S.rule == null) S.rule = 'left';
    }
    return F;
  }
  function calcAxes(api, cs, o = {}) {
    const { g, C } = api;
    cs.grid(null, { xstep: 1, ystep: o.ystep || 1 });
    g.line(cs.left, cs.Y(0), cs.left + cs.width, cs.Y(0), { color: C.axis, width: 1.2 });
    if (cs.xmin < 0 && cs.xmax > 0) g.line(cs.X(0), cs.top, cs.X(0), cs.top + cs.height, { color: C.axis, width: 1.2 });
    const ys = o.ystep || 1;
    for (let x = Math.ceil(cs.xmin); x <= cs.xmax; x++) if (x) g.text(String(x), cs.X(x), cs.Y(0) + 11, { size: 10, color: C.dim, align: 'center', mono: true });
    for (let y = Math.ceil(cs.ymin / ys) * ys; y <= cs.ymax + 1e-9; y += ys) if (Math.abs(y) > 1e-9) g.text(api.trim(y, 2), cs.X(Math.max(cs.xmin, Math.min(cs.xmax, 0))) - 5, cs.Y(y), { size: 10, color: C.dim, align: 'right', mono: true });
  }
  function calcFnChoice(api, S, onChange) {
    api.choice({ label: '函数 f(x) =', options: CF_OPTS, value: S.fn, onChange: v => { S.fn = v; calcInit(S, true); onChange && onChange(); } });
  }
  const yRange = (f, a, b, pad = 0.12) => {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= 200; i++) { const v = f(a + (b - a) * i / 200); if (v < lo) lo = v; if (v > hi) hi = v; }
    if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
    const p = (hi - lo) * pad;
    return [lo - p, hi + p];
  };

  function calcDerivative(api) {
    const { g, C, W, H, store: S } = api;
    calcInit(S, false);
    if (S.showD == null) S.showD = true;
    const narrow = W < 520;
    const sH = api.slider({ label: '步长 h', min: -3, max: 0.3, step: 0.05, value: S.lh, format: v => sig(Math.pow(10, v), 2), onInput: v => { S.lh = v; } });
    calcFnChoice(api, S, () => { sH.value = S.lh; });
    api.toggle({ label: '画出导函数 f′(x)', value: S.showD, onChange: v => { S.showD = v; } });

    let csT = null, csB = null, drag = null;
    const layout = () => {
      const F = CF[S.fn], [x0, x1, y0, y1] = F.view;
      const left = 34, width = W - left - 12, top = 12;
      const hT = S.showD ? Math.round((H - 30) * 0.6) : H - 34;
      csT = g.coords({ xmin: x0, xmax: x1, ymin: y0, ymax: y1, left, top, width, height: hT });
      if (S.showD) {
        const [lo, hi] = yRange(F.d, x0, x1, 0.15);
        csB = g.coords({ xmin: x0, xmax: x1, ymin: Math.min(lo, -0.3), ymax: Math.max(hi, 0.3), left, top: top + hT + 18, width, height: H - (top + hT + 18) - 14 });
      } else csB = null;
    };
    const h = () => Math.pow(10, S.lh);
    const snapX = px => {
      const F = CF[S.fn];
      let x = api.clamp(csT.fromX(px), csT.xmin + 0.05, csT.xmax - 0.05);
      for (const c of F.crit) if (Math.abs(csT.X(c) - px) < 7) x = c;
      return x;
    };
    const nearQ = p => { const F = CF[S.fn], xq = S.x0 + h(); return Math.hypot(p.x - csT.X(xq), p.y - csT.Y(F.f(xq))) < 14 && Math.abs(csT.X(xq) - csT.X(S.x0)) > 10; };
    api.pointer({
      down(p) {
        if (!csT) return;
        if (nearQ(p)) drag = 'h';
        else if (csT.inside(p.x, p.y) || (csB && csB.inside(p.x, p.y))) { drag = 'x0'; S.x0 = snapX(p.x); }
      },
      move(p) {
        if (!csT) return;
        const F = CF[S.fn];
        const nearP = Math.hypot(p.x - csT.X(S.x0), p.y - csT.Y(F.f(S.x0))) < 16;
        api.setCursor(drag ? 'grabbing' : (nearQ(p) || nearP) ? 'grab' : csT.inside(p.x, p.y) ? 'pointer' : 'default');
        if (drag === 'x0') S.x0 = snapX(p.x);
        if (drag === 'h') {
          const hv = api.clamp(csT.fromX(p.x) - S.x0, 0.001, 1.995);
          S.lh = api.clamp(Math.round(Math.log10(hv) / 0.05) * 0.05, -3, 0.3);
          sH.value = S.lh;
        }
      },
      up() { drag = null; }
    });

    api.frame(() => {
      layout();
      const F = CF[S.fn], hv = h(), x0 = S.x0, y0 = F.f(x0), x1 = x0 + hv, y1 = F.f(x1);
      const msec = (y1 - y0) / hv, d = F.d(x0), diff = Math.abs(msec - d);
      g.clear();
      calcAxes(api, csT, { ystep: S.fn === 'sin' ? 0.5 : 1 });
      csT.plot(F.f, { color: C.sky, width: 2.6 });
      csT.clip(() => {
        const X0 = csT.xmin, X1 = csT.xmax;
        csT.line(X0, y0 + d * (X0 - x0), X1, y0 + d * (X1 - x0), { color: C.rose, width: 2 });
        csT.line(X0, y0 + msec * (X0 - x0), X1, y0 + msec * (X1 - x0), { color: C.amber, width: 2, dash: [7, 5] });
        // h 与 Δy 两条直角边
        csT.line(x0, y0, x1, y0, { color: C.amber, width: 1.2, alpha: 0.8 });
        csT.line(x1, y0, x1, y1, { color: C.amber, width: 1.2, alpha: 0.8 });
      });
      const hp = csT.X(x1) - csT.X(x0);
      if (hp > 26) g.text('h', (csT.X(x0) + csT.X(x1)) / 2, csT.Y(y0) + (y1 >= y0 ? 10 : -10), { size: 11, color: C.amber, align: 'center', weight: 700 });
      if (Math.abs(csT.Y(y1) - csT.Y(y0)) > 22) g.text('Δy', csT.X(x1) + 5, (csT.Y(y0) + csT.Y(y1)) / 2, { size: 11, color: C.amber, weight: 700 });
      if (csT.inside(csT.X(x1), csT.Y(y1))) g.circle(csT.X(x1), csT.Y(y1), 6, { fill: C.amber, stroke: '#fff', width: 2 });
      g.circle(csT.X(x0), csT.Y(y0), 8, { fill: C.sky, stroke: '#fff', width: 2 });
      const fs = narrow ? 11 : 12;
      g.text(`割线斜率 = ${api.fmt(msec, 4)}`, csT.left + 8, csT.top + 10, { size: fs, color: C.amber, weight: 700, bg: C.bg, bgAlpha: 0.75 });
      g.text(`切线斜率 f′(x₀) = ${api.fmt(d, 4)}`, csT.left + 8, csT.top + 32, { size: fs, color: C.rose, weight: 700, bg: C.bg, bgAlpha: 0.75 });
      g.text(`f(x) = ${F.label}`, csT.left + csT.width - 6, csT.top + 10, { size: fs, color: C.sky, weight: 700, align: 'right', bg: C.bg, bgAlpha: 0.75 });

      if (csB) {
        const cs = csB;
        calcAxes(api, cs, { ystep: niceStepOf(cs.ymax - cs.ymin) });
        const sec = x => (F.f(x + hv) - F.f(x)) / hv;
        cs.plot(F.d, { color: C.rose, width: 2.4 });
        cs.plot(sec, { color: C.amber, width: 1.6, dash: [6, 4] });
        g.line(csT.X(x0), csT.Y(y0), csT.X(x0), cs.Y(Math.max(cs.ymin, Math.min(cs.ymax, d))), { color: C.muted, width: 1, dash: [2, 4], alpha: 0.6 });
        cs.point(x0, d, { color: C.rose, r: 5 });
        g.text(`导函数 f′(x) = ${F.ds}`, cs.left + 8, cs.top + 8, { size: 11, color: C.rose, weight: 700, bg: C.bg, bgAlpha: 0.75 });
        if (!narrow) g.text('虚线：割线斜率随 x 的变化（h → 0 时贴合 f′）', cs.left + cs.width - 6, cs.top + 8, { size: 10.5, color: C.amber, align: 'right', bg: C.bg, bgAlpha: 0.75 });
      }

      api.readout([
        { k: 'x₀', v: api.fmt(x0, 3), c: C.sky },
        { k: 'h', v: sig(hv, 2), c: C.amber },
        { k: '割线斜率 Δy/h', v: api.fmt(msec, 4), c: C.amber },
        { k: '导数 f′(x₀)', v: api.fmt(d, 4), c: C.rose },
        { k: '两者之差', v: sig(diff, 2), c: C.text }
      ]);

      const flat = Math.abs(d) < 0.02;
      const close = hv <= 0.0100001 && diff < 0.01;
      if (close) api.complete('secant');
      if (flat) api.complete('flat');
      if (flat) {
        const d2 = (F.d(x0 + 1e-4) - F.d(x0 - 1e-4)) / 2e-4;
        api.insight(`切线是<b>水平</b>的：f′(x₀) ≈ 0。这里是曲线的${d2 < 0 ? '<b>山顶</b>（局部最大值）' : '<b>谷底</b>（局部最小值）'}——在它左右两侧，导数一正一负。` +
          '求最大值、最小值的经典方法就是解方程 f′(x) = 0。', 'good');
      } else if (close) {
        api.insight(`h = ${sig(hv, 2)} 时，第二个点几乎贴着 x₀，割线和切线几乎重合：割线斜率 ${api.fmt(msec, 4)} ≈ 导数 ${api.fmt(d, 4)}。` +
          '这就是导数的定义：<b>f′(x₀) = lim<sub>h→0</sub> [f(x₀+h) − f(x₀)] / h</b>。', 'good');
      } else if (S.fn === 'sq') {
        api.insight(`对 f(x) = x²，割线斜率 = [(x₀+h)² − x₀²]/h = <b>2x₀ + h</b> = ${api.fmt(2 * x0, 3)} + ${sig(hv, 2)}。` +
          '把 h 缩小，多出来的 h 就消失了，只剩 2x₀ —— 这正是 (x²)′ = 2x。');
      } else if (S.fn === 'exp') {
        api.insight(`eˣ 很特别：它的导数就是它自己。看读数，f′(x₀) = ${api.fmt(d, 3)} 正好等于函数值 f(x₀) = ${api.fmt(y0, 3)}——曲线越高，切线越陡，而且切线永远不会水平。`);
      } else {
        api.insight(`割线斜率 = [f(x₀+h) − f(x₀)] / h = ${api.fmt(y1 - y0, 3)} / ${sig(hv, 2)} = ${api.fmt(msec, 3)}，与导数还差 ${sig(diff, 2)}。` +
          '把 h 缩小，<b style="color:#fbbf24">第二个点</b>滑向 x₀，割线绕着 x₀ 转向<b style="color:#fb7185">切线</b>。');
      }
    });
  }
  const niceStepOf = range => { const r = range / 4, m = Math.pow(10, Math.floor(Math.log10(r))), n = r / m; return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * m; };

  function calcIntegral(api) {
    const { g, C, W, H, store: S } = api;
    calcInit(S, false);
    const narrow = W < 520;
    api.slider({ label: '矩形个数 n', min: 1, max: 200, step: 1, value: S.n, onInput: v => { S.n = v; } });
    api.choice({ label: '取点', options: [{ value: 'left', label: '左端点' }, { value: 'mid', label: '中点' }, { value: 'right', label: '右端点' }], value: S.rule, onChange: v => { S.rule = v; } });
    calcFnChoice(api, S);

    let cs = null, drag = null;
    const layout = () => { const [x0, x1, y0, y1] = CF[S.fn].view; cs = g.coords({ xmin: x0, xmax: x1, ymin: y0, ymax: y1, left: 34, top: 12, width: W - 46, height: H - 40 }); };
    const nearHandle = p => {
      if (!cs) return null;
      const da = Math.abs(p.x - cs.X(S.a)), db = Math.abs(p.x - cs.X(S.b));
      return da <= db ? 'a' : 'b';
    };
    const setEnd = (which, px) => {
      const x = Math.round(api.clamp(cs.fromX(px), cs.xmin, cs.xmax) * 20) / 20;
      if (which === 'a') S.a = Math.min(x, S.b - 0.1); else S.b = Math.max(x, S.a + 0.1);
    };
    api.pointer({
      down(p) { if (cs && cs.inside(p.x, p.y)) { drag = nearHandle(p); setEnd(drag, p.x); } },
      move(p) {
        if (!cs) return;
        const near = Math.min(Math.abs(p.x - cs.X(S.a)), Math.abs(p.x - cs.X(S.b))) < 14 && Math.abs(p.y - cs.Y(0)) < 24;
        api.setCursor(drag ? 'grabbing' : near ? 'grab' : cs.inside(p.x, p.y) ? 'ew-resize' : 'default');
        if (drag) setEnd(drag, p.x);
      },
      up() { drag = null; }
    });

    api.frame(() => {
      layout();
      const F = CF[S.fn], a = S.a, b = S.b, n = S.n, dx = (b - a) / n;
      const off = S.rule === 'left' ? 0 : S.rule === 'mid' ? 0.5 : 1;
      let sum = 0, hasNeg = false;
      g.clear();
      calcAxes(api, cs, { ystep: S.fn === 'sin' ? 0.5 : 1 });
      cs.fill(F.f, a, b, { color: api.alpha(C.sky, 0.1) });
      for (let i = 0; i < n; i++) {
        const xl = a + i * dx, xs = xl + off * dx, h = F.f(xs);
        sum += h * dx;
        if (h < 0) hasNeg = true;
        cs.rect(xl, 0, xl + dx, h, { fill: api.alpha(h >= 0 ? C.emerald : C.rose, 0.38), stroke: n <= 60 ? api.alpha(h >= 0 ? C.emerald : C.rose, 0.9) : null, width: 1 });
        if (n <= 30) cs.point(xs, h, { color: C.text, r: 2.5 });
      }
      cs.plot(F.f, { color: C.sky, width: 2.6 });
      [['a', a], ['b', b]].forEach(([nm, x]) => {
        g.line(cs.X(x), cs.top, cs.X(x), cs.top + cs.height, { color: C.violet, width: 1, dash: [3, 4], alpha: 0.6 });
        g.circle(cs.X(x), cs.Y(0), 8, { fill: C.violet, stroke: '#fff', width: 2 });
        g.text(nm, cs.X(x), cs.Y(0) + 26, { size: 12, color: C.violet, weight: 800, align: 'center' });
      });
      const exact = F.F(b) - F.F(a), err = Math.abs(sum - exact), rel = Math.abs(exact) > 0.05 ? err / Math.abs(exact) : NaN;
      const fs = narrow ? 11 : 12;
      g.text(`f(x) = ${F.label}`, cs.left + cs.width - 6, cs.top + 10, { size: fs, color: C.sky, weight: 700, align: 'right', bg: C.bg, bgAlpha: 0.75 });
      g.text(`矩形面积和 = ${api.fmt(sum, 4)}`, cs.left + 8, cs.top + 10, { size: fs, color: C.emerald, weight: 700, bg: C.bg, bgAlpha: 0.75 });
      g.text(`精确值 F(b) − F(a) = ${api.fmt(exact, 4)}`, cs.left + 8, cs.top + 32, { size: fs, color: C.text, weight: 700, bg: C.bg, bgAlpha: 0.75 });

      api.readout([
        { k: '区间 [a, b]', v: `[${api.trim(a, 2)}, ${api.trim(b, 2)}]`, c: C.violet },
        { k: 'n', v: String(n), c: C.emerald },
        { k: '矩形和', v: api.fmt(sum, 4), c: C.emerald },
        { k: `精确值（F = ${F.Fs}）`, v: api.fmt(exact, 4), c: C.text },
        { k: '误差', v: Number.isFinite(rel) ? `${sig(err, 2)}（${api.fmt(rel * 100, 2)}%）` : sig(err, 2), c: C.amber }
      ]);
      const ok = n >= 50 && Math.abs(exact) > 0.1 && rel < 0.01;
      if (ok) api.complete('riemann');
      if (ok) {
        api.insight(`${n} 个矩形，误差只有 ${api.fmt(rel * 100, 2)}%。矩形越窄，锯齿越小；n → ∞ 时矩形和的极限就是<b>定积分</b>——“把无数个无穷小切片累加”。` +
          (S.rule === 'mid' ? '中点取法尤其准：误差随 n 增大按 1/n² 缩小，而左/右端点只按 1/n 缩小。' : '试试「中点」取法，误差会小得多。'), 'good');
      } else if (hasNeg) {
        api.insight('<b style="color:#fb7185">x 轴下方</b>的矩形高度 f(x) 是负数，面积按<b>负</b>算——积分算的是“有符号面积”：上方的减去下方的。' +
          (Math.abs(exact) <= 0.1 ? '现在正负面积几乎抵消，积分接近 0。' : ''), 'warn');
      } else if (n >= 50) {
        api.insight(`n 已经很大，可误差还有 ${Number.isFinite(rel) ? api.fmt(rel * 100, 2) + '%' : sig(err, 2)}。左/右端点的误差大约按 1/n 缩小；换成「中点」看看。`);
      } else {
        api.insight(`用 ${n} 个矩形近似曲线下的面积，误差 ${Number.isFinite(rel) ? api.fmt(rel * 100, 1) + '%' : sig(err, 2)}。增大 n，矩形变窄，锯齿变小。` +
          `精确值来自<b>原函数</b>：F(x) = ${F.Fs} 的导数正好是 f(x)，所以面积 = F(b) − F(a)。`);
      }
    });
  }

  function calcFTC(api) {
    const { g, C, W, H, store: S } = api;
    calcInit(S, false);
    const narrow = W < 520;
    let playing = false;
    calcFnChoice(api, S, () => { playing = false; });
    const play = api.button('▶ 播放', () => {
      const F = CF[S.fn];
      if (S.xf >= F.view[1] - 0.06) S.xf = F.fa;
      playing = !playing;
    }, { primary: true });

    let csT = null, csB = null, drag = false;
    const layout = () => {
      const F = CF[S.fn], [x0, x1, y0, y1] = F.view;
      const left = 34, width = W - 46, hT = Math.round((H - 44) / 2);
      csT = g.coords({ xmin: x0, xmax: x1, ymin: y0, ymax: y1, left, top: 12, width, height: hT });
      const A = x => F.F(x) - F.F(F.fa);
      const [lo, hi] = yRange(A, F.fa, x1, 0.12);
      csB = g.coords({ xmin: x0, xmax: x1, ymin: Math.min(lo, -0.3), ymax: Math.max(hi, 0.3), left, top: 12 + hT + 20, width, height: H - (12 + hT + 20) - 14 });
    };
    const setX = px => {
      const F = CF[S.fn];
      let x = api.clamp(csT.fromX(px), F.fa, F.view[1] - 0.05);
      for (const z of F.zeros) if (z > F.fa + 0.05 && Math.abs(csT.X(z) - px) < 7) x = z;
      S.xf = x;
    };
    api.pointer({
      down(p) { if (csT && (csT.inside(p.x, p.y) || csB.inside(p.x, p.y))) { drag = true; playing = false; setX(p.x); } },
      move(p) { if (!csT) return; api.setCursor(drag ? 'grabbing' : (csT.inside(p.x, p.y) || csB.inside(p.x, p.y)) ? 'ew-resize' : 'default'); if (drag) setX(p.x); },
      up() { drag = false; }
    });

    api.frame(dt => {
      layout();
      const F = CF[S.fn], a = F.fa;
      if (playing) {
        S.xf += dt * (F.view[1] - a) / 7;
        if (S.xf >= F.view[1] - 0.05) { S.xf = F.view[1] - 0.05; playing = false; }
      }
      S.xf = api.clamp(S.xf, a, F.view[1] - 0.05);
      play.label = playing ? '⏸ 暂停' : '▶ 播放';
      const x = S.xf, fx = F.f(x), A = t => F.F(t) - F.F(a), Ax = A(x);
      const slopeNum = (A(x + 1e-5) - A(x - 1e-5)) / 2e-5;
      g.clear();

      // —— 上：f 与 a→x 的有符号面积
      calcAxes(api, csT, { ystep: S.fn === 'sin' ? 0.5 : niceStepOf(csT.ymax - csT.ymin) });
      const ctx = g.ctx;
      [[csT.top, csT.Y(0) - csT.top, C.emerald], [csT.Y(0), csT.top + csT.height - csT.Y(0), C.rose]].forEach(([y, h, col]) => {
        if (h <= 0) return;
        ctx.save(); ctx.beginPath(); ctx.rect(csT.left, y, csT.width, h); ctx.clip();
        if (x > a) csT.fill(F.f, a, x, { color: api.alpha(col, 0.35) });
        ctx.restore();
      });
      csT.plot(F.f, { color: C.sky, width: 2.6 });
      csT.line(x, 0, x, fx, { color: C.amber, width: 3.5 });
      g.circle(csT.X(x), csT.Y(fx), 7, { fill: C.amber, stroke: '#fff', width: 2 });
      g.line(csT.X(a), csT.top, csT.X(a), csT.top + csT.height, { color: C.violet, width: 1, dash: [3, 4], alpha: 0.7 });
      g.text('a', csT.X(a) + 4, csT.top + csT.height - 8, { size: 11, color: C.violet, weight: 700 });
      const fs = narrow ? 11 : 12;
      g.text(`f(x) = ${F.label}　高度 f(x) = ${api.fmt(fx, 3)}`, csT.left + 8, csT.top + 10, { size: fs, color: C.amber, weight: 700, bg: C.bg, bgAlpha: 0.75 });

      // —— 下：面积函数 A(x)
      const csb = csB;
      calcAxes(api, csb, { ystep: niceStepOf(csb.ymax - csb.ymin) });
      csb.plot(A, { color: C.emerald, width: 1.4, alpha: 0.35, from: a, to: csb.xmax });
      csb.plot(A, { color: C.emerald, width: 2.8, from: a, to: x });
      const span = (csb.xmax - csb.xmin) / 7;
      csb.clip(() => csb.line(x - span, Ax - fx * span, x + span, Ax + fx * span, { color: C.amber, width: 2.2 }));
      // 斜率三角形：横走 1 个单位的 run，竖直升 f(x)·run
      const run = (csb.xmax - csb.xmin) / 12;
      csb.clip(() => {
        csb.line(x, Ax, x + run, Ax, { color: C.amber, width: 1, dash: [3, 3] });
        csb.line(x + run, Ax, x + run, Ax + fx * run, { color: C.amber, width: 1, dash: [3, 3] });
      });
      g.circle(csb.X(x), csb.Y(Ax), 7, { fill: C.emerald, stroke: '#fff', width: 2 });
      g.line(csT.X(x), csT.Y(fx), csb.X(x), csb.Y(Ax), { color: C.muted, width: 1, dash: [2, 4], alpha: 0.5 });
      g.text(`面积函数 A(x) = ∫ₐˣ f(t)dt = ${api.fmt(Ax, 3)}`, csb.left + 8, csb.top + 8, { size: fs, color: C.emerald, weight: 700, bg: C.bg, bgAlpha: 0.75 });
      g.text(`A 的切线斜率 = ${api.fmt(slopeNum, 3)}`, csb.left + csb.width - 6, csb.top + (narrow ? 30 : 8), { size: fs, color: C.amber, weight: 700, align: 'right', bg: C.bg, bgAlpha: 0.75 });

      api.readout([
        { k: 'x', v: api.fmt(x, 3), c: C.sky },
        { k: '高度 f(x)', v: api.fmt(fx, 4), c: C.amber },
        { k: '面积 A(x)', v: api.fmt(Ax, 4), c: C.emerald },
        { k: 'A 的切线斜率（数值求导）', v: api.fmt(slopeNum, 4), c: C.amber }
      ]);

      const zeroHere = Math.abs(fx) < 0.02 && x > a + 0.05;
      const signChange = F.f(x - 0.05) * F.f(x + 0.05) < 0;
      if (zeroHere && signChange) {
        api.complete('ftc');
        const isMax = F.f(x - 0.05) > 0;
        api.insight(`A(x) 到达${isMax ? '<b>最高点</b>' : '<b>最低点</b>'}！这里 f(x) = 0，而且 f 由${isMax ? '正变负' : '负变正'}：面积先${isMax ? '增后减' : '减后增'}。` +
          'A 的切线斜率 = f(x) = 0 ⇒ 切线水平。<b>求面积函数的极值 ⇔ 找 f 的零点</b>。', 'good');
      } else if (zeroHere) {
        api.insight('f(x) = 0，A 的切线水平；但 f 在这里<b>没有变号</b>，A 只是“停了一下”又继续同方向变化——这不是最高点或最低点。' +
          (S.fn === 'sq' ? '换成 sin x 或 x³/3 − x 试试。' : ''), 'warn');
      } else if (fx > 0) {
        api.insight(`f(x) = ${api.fmt(fx, 3)} > 0：再往右走一小步 dx，面积增加约 f(x)·dx，所以 A 在<b>上升</b>，上升的速度（A 的切线斜率）恰好是 f(x)。` +
          '这就是<b>微积分基本定理</b>：A′(x) = f(x)——积分和求导互为逆运算。' + (S.fn === 'sq' || S.fn === 'exp' ? '（f 一直 ≥ 0，A 不会出现最高/最低点；换个函数试试）' : ''));
      } else {
        api.insight(`f(x) = ${api.fmt(fx, 3)} &lt; 0：新增的面积在 x 轴<b style="color:#fb7185">下方</b>，按负数算，所以 A 在<b>下降</b>，下降的速度正好是 |f(x)|。`);
      }
    });
  }

  defineLab('calculus', {
    title: '微积分实验台：切线、面积与基本定理',
    intro: '<b>导数</b>回答“这一刻变化有多快”：曲线上一点的切线斜率，是割线斜率在两点无限靠近时的极限。' +
      '<b>积分</b>回答“一共累积了多少”：曲线下的面积，是无数细长矩形面积之和的极限。<b>微积分基本定理</b>说两者互为逆运算：面积函数的导数就是原来的函数。',
    modes: [
      { id: 'derivative', label: '导数 = 切线斜率' },
      { id: 'integral', label: '积分 = 面积' },
      { id: 'ftc', label: '基本定理' }
    ],
    steps: {
      derivative: [
        '在曲线上左右拖动<b style="color:#38bdf8">蓝色点 x₀</b>；拖动<b style="color:#fbbf24">黄色点</b>或滑块改变 h',
        '<b style="color:#fbbf24">黄色虚线</b>是割线（斜率 Δy/h），<b style="color:#fb7185">红色线</b>是切线（斜率 f′(x₀)）',
        '把 h 一路缩小，看割线怎样转向切线；下方的导函数图记录了每一点的切线斜率'
      ],
      integral: [
        '在图上左右拖动，移动<b style="color:#a78bfa">紫色端点 a、b</b>',
        '增大矩形个数 n，切换左端点 / 中点 / 右端点取高度',
        '比较<b style="color:#34d399">矩形面积和</b>与精确值 F(b) − F(a)；x 轴下方的矩形算负面积'
      ],
      ftc: [
        '左右拖动（或点「播放」）移动 x：上图<b style="color:#34d399">阴影</b>是从 a 到 x 的面积',
        '下图画出面积函数 <b style="color:#34d399">A(x)</b>；<b style="color:#fbbf24">黄色</b>是 A 的切线',
        '对比：A 的切线斜率永远等于上图<b style="color:#fbbf24">黄色竖线</b>的高度 f(x)'
      ]
    },
    missions: [
      { id: 'secant', text: '把 h 缩小到 0.01 或更小，并让割线斜率与导数相差不到 0.01' },
      { id: 'flat', text: '找到一个切线水平的点（|f′(x₀)| &lt; 0.02）' },
      { id: 'riemann', text: '在「积分」中用至少 50 个矩形，让误差小于 1%' },
      { id: 'ftc', text: '在「基本定理」中找到 A(x) 的一个最高点或最低点（此时 f(x) = 0）' }
    ],
    setup(api) {
      if (api.mode === 'integral') return calcIntegral(api);
      if (api.mode === 'ftc') return calcFTC(api);
      return calcDerivative(api);
    }
  });

  /* ======================================================== 4. 向量微积分 vector_calculus */
  const FC2 = 0.35 * 0.35;
  const VF = {
    source: { label: '源', formula: '(x, y)', F: (x, y) => [x, y] },
    sink: { label: '汇', formula: '(−x, −y)', F: (x, y) => [-x, -y] },
    vortex: { label: '漩涡', formula: '(−y, x)', F: (x, y) => [-y, x] },
    uniform: { label: '均匀流', formula: '(1, 0.3)', F: () => [1, 0.3] },
    shear: { label: '剪切流', formula: '(y, 0)', F: (x, y) => [y, 0] },
    saddle: { label: '鞍点', formula: '(x, −y)', F: (x, y) => [x, -y] },
    faucet: {
      label: '水龙头+下水道', formula: '源 (−1.5, 0) + 汇 (1.5, 0)',
      F: (x, y) => {
        const a = x + 1.5, b = x - 1.5, d1 = a * a + y * y + FC2, d2 = b * b + y * y + FC2;
        return [2 * a / d1 - 2 * b / d2, 2 * y / d1 - 2 * y / d2];
      }
    }
  };
  const VF_KEYS = ['source', 'sink', 'vortex', 'uniform', 'shear', 'saddle', 'faucet'];
  /** 中心差分求散度、旋度（真实数值计算） */
  function divCurl(F, x, y) {
    const h = 1e-4;
    const px = F(x + h, y), mx = F(x - h, y), py = F(x, y + h), my = F(x, y - h);
    return {
      div: (px[0] - mx[0]) / (2 * h) + (py[1] - my[1]) / (2 * h),
      curl: (px[1] - mx[1]) / (2 * h) - (py[0] - my[0]) / (2 * h)
    };
  }

  function vecField(api) {
    const { g, C, W, H, store: S } = api;
    if (S.field == null) { S.field = 'source'; S.probe = [0.6, 0.5]; S.ang = 0; S.fpos = false; S.fneg = false; S.shearMoved = false; }
    const cs = g.coords({ xmin: -3.2, xmax: 3.2, ymin: -2.2, ymax: 2.2, pad: 8, equal: true });
    const rp = Math.max(0.45, 30 / cs.sx);
    const NP = Math.round(api.clamp(W * H / 700, 150, 380));
    const parts = [];
    const spawn = p => { p.x = api.rand(cs.xmin, cs.xmax); p.y = api.rand(cs.ymin, cs.ymax); p.age = 0; p.life = api.rand(1.5, 4); return p; };
    for (let i = 0; i < NP; i++) { const p = spawn({}); p.age = api.rand(0, p.life); parts.push(p); }
    let vs = 1, Fref = 1;
    const calib = () => {
      const F = VF[S.field].F, mags = [];
      for (let i = 0; i <= 16; i++) for (let j = 0; j <= 10; j++) { const v = F(api.lerp(cs.xmin, cs.xmax, i / 16), api.lerp(cs.ymin, cs.ymax, j / 10)); mags.push(Math.hypot(v[0], v[1])); }
      mags.sort((a, b) => a - b);
      Fref = Math.max(0.2, mags[Math.floor(mags.length * 0.9)]);
      vs = 1.8 / Fref;
    };
    calib();
    api.choice({ label: '向量场', options: VF_KEYS.map(k => ({ value: k, label: VF[k].label })), value: S.field, onChange: v => { S.field = v; calib(); parts.forEach(spawn); } });

    let drag = false;
    const setProbe = p => {
      S.probe = [api.clamp(cs.fromX(p.x), cs.xmin + rp, cs.xmax - rp), api.clamp(cs.fromY(p.y), cs.ymin + rp, cs.ymax - rp)];
      if (S.field === 'shear') S.shearMoved = true;
    };
    api.pointer({
      down(p) { if (cs.inside(p.x, p.y)) { drag = true; setProbe(p); } },
      move(p) {
        const near = Math.hypot(p.x - cs.X(S.probe[0]), p.y - cs.Y(S.probe[1])) < rp * cs.sx + 6;
        api.setCursor(drag ? 'grabbing' : near ? 'grab' : cs.inside(p.x, p.y) ? 'pointer' : 'default');
        if (drag) setProbe(p);
      },
      up() { drag = false; }
    });

    const spacing = 42;
    api.frame(dt => {
      const fd = VF[S.field], F = fd.F;
      // 粒子：RK2（中点法）推进
      const h = dt * vs;
      for (const p of parts) {
        const k1 = F(p.x, p.y), k2 = F(p.x + k1[0] * h / 2, p.y + k1[1] * h / 2);
        p.x += k2[0] * h; p.y += k2[1] * h; p.age += dt;
        let dead = p.age > p.life || p.x < cs.xmin - 0.2 || p.x > cs.xmax + 0.2 || p.y < cs.ymin - 0.2 || p.y > cs.ymax + 0.2;
        if (S.field === 'faucet' && Math.hypot(p.x - 1.5, p.y) < 0.12) dead = true;
        if (dead) spawn(p);
      }
      const [qx, qy] = S.probe;
      const { div, curl } = divCurl(F, qx, qy);
      S.ang += curl / 2 * vs * dt;      // 小风车角速度 = 旋度 / 2（与粒子用同一时间尺度）
      // 圆周上的通量与环量（数值积分）
      let flux = 0, circ = 0;
      const M = 72;
      for (let i = 0; i < M; i++) {
        const t = (i + 0.5) / M * TAU, c = Math.cos(t), s = Math.sin(t), v = F(qx + rp * c, qy + rp * s);
        flux += (v[0] * c + v[1] * s) * rp * TAU / M;
        circ += (-v[0] * s + v[1] * c) * rp * TAU / M;
      }
      const area = Math.PI * rp * rp, fluxA = flux / area, circA = circ / area;

      g.clear();
      cs.grid(1);
      g.line(cs.left, cs.Y(0), cs.left + cs.width, cs.Y(0), { color: C.axis, width: 1 });
      g.line(cs.X(0), cs.top, cs.X(0), cs.top + cs.height, { color: C.axis, width: 1 });
      // 箭头网格
      for (let px = cs.left + spacing / 2; px < cs.left + cs.width; px += spacing) {
        for (let py = cs.top + spacing / 2; py < cs.top + cs.height; py += spacing) {
          const v = F(cs.fromX(px), cs.fromY(py)), m = Math.hypot(v[0], v[1]);
          if (m < 1e-6) continue;
          const L = spacing * 0.72 * Math.min(1, Math.sqrt(m / Fref));
          if (L < 3) continue;
          g.arrow(px - v[0] / m * L / 2, py + v[1] / m * L / 2, px + v[0] / m * L / 2, py - v[1] / m * L / 2, { color: C.indigo, width: 1.4, alpha: 0.5, head: 6 });
        }
      }
      // 粒子
      const ctx = g.ctx;
      ctx.save();
      ctx.strokeStyle = 'rgba(226,232,240,0.7)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const p of parts) {
        const v = F(p.x, p.y), k = 0.07 * vs;
        ctx.moveTo(cs.X(p.x - v[0] * k), cs.Y(p.y - v[1] * k));
        ctx.lineTo(cs.X(p.x), cs.Y(p.y));
      }
      ctx.stroke();
      ctx.restore();
      if (S.field === 'faucet') {
        cs.point(-1.5, 0, { color: C.emerald, r: 5, label: '水龙头', size: 10.5, dx: -20, dy: -14 });
        cs.point(1.5, 0, { color: C.rose, r: 5, label: '下水道', size: 10.5, dx: -20, dy: -14 });
      }
      // 探测器：圆周通量箭头
      const cx = cs.X(qx), cy = cs.Y(qy), R = rp * cs.sx;
      g.circle(cx, cy, R, { fill: 'rgba(15,23,42,0.55)', stroke: C.text, width: 1.6 });
      for (let i = 0; i < 12; i++) {
        const t = i / 12 * TAU, c = Math.cos(t), s = Math.sin(t), v = F(qx + rp * c, qy + rp * s);
        const fn = v[0] * c + v[1] * s, L = Math.min(22, Math.abs(fn) / Fref * 26);
        if (L < 2.5) continue;
        const x0 = cx + c * R, y0 = cy - s * R, x1 = cx + c * (R + L), y1 = cy - s * (R + L);
        if (fn > 0) g.arrow(x0, y0, x1, y1, { color: C.emerald, width: 2, head: 6 });
        else g.arrow(x1, y1, x0, y0, { color: C.rose, width: 2, head: 6 });
      }
      // 小风车
      for (let k = 0; k < 4; k++) {
        const a = S.ang + k * Math.PI / 2;
        g.line(cx, cy, cx + Math.cos(a) * R * 0.72, cy - Math.sin(a) * R * 0.72, { color: C.amber, width: 3.2 });
        g.circle(cx + Math.cos(a) * R * 0.72, cy - Math.sin(a) * R * 0.72, 2.6, { fill: C.amber });
      }
      g.circle(cx, cy, 4, { fill: C.amber, stroke: '#fff', width: 1.5 });
      if (Math.abs(curl) > 0.05) {
        const dir = curl > 0 ? 1 : -1, r2 = R * 0.38;
        g.arc(cx, cy, r2, 0.3, 0.3 + dir * 1.9, { color: C.amber, width: 1.5 });
        const ae = 0.3 + dir * 1.9;
        g.arrow(cx + Math.cos(ae - dir * 0.35) * r2, cy - Math.sin(ae - dir * 0.35) * r2, cx + Math.cos(ae) * r2, cy - Math.sin(ae) * r2, { color: C.amber, width: 1.5, head: 5 });
      }
      g.text(`F = ${fd.formula}`, cs.left + 6, cs.top + 10, { size: 11.5, color: C.indigo, weight: 700, bg: C.bg, bgAlpha: 0.8 });

      const rot = Math.abs(curl) < 0.01 ? '不转' : curl > 0 ? '逆时针转' : '顺时针转';
      api.readout([
        { k: '探测器位置', v: `(${api.fmt(qx, 2)}, ${api.fmt(qy, 2)})`, c: C.text },
        { k: '散度 ∇·F', v: api.fmt(div, 3), c: C.emerald },
        { k: '圆周净流出 ÷ 面积', v: api.fmt(fluxA, 3), c: C.emerald },
        { k: '旋度 ∇×F', v: api.fmt(curl, 3), c: C.amber },
        { k: '小风车', v: rot, c: C.amber }
      ]);

      const dist = Math.hypot(qx, qy);
      if (S.field === 'source' && dist > 1.5 && div > 0) api.complete('source_far');
      if (S.field === 'vortex' && dist > 1 && curl > 0) api.complete('vortex');
      if (S.field === 'shear' && S.shearMoved && Math.abs(curl) > 0.5) api.complete('shear');
      if (S.field === 'faucet') { if (div > 0.5) S.fpos = true; if (div < -0.5) S.fneg = true; if (S.fpos && S.fneg) api.complete('faucet'); }

      const fl = `净流出 ÷ 面积 = ${api.fmt(fluxA, 2)}`;
      let msg = '', tone = 'info';
      switch (S.field) {
        case 'source':
          msg = `散度 = ${api.fmt(div, 2)} > 0：<b style="color:#34d399">流出</b>小圆圈的比流进的多（${fl}），这里在“冒水”。` +
            (dist > 1.5 ? '注意：离中心很远也照样是 2！因为越往外流得越快，从外侧流出的总比从内侧流进的多。' : '把探测器拖到离中心远一点的地方看看，散度会变小吗？');
          if (dist > 1.5) tone = 'good';
          break;
        case 'sink':
          msg = `散度 = ${api.fmt(div, 2)} &lt; 0：<b style="color:#fb7185">流进</b>小圆圈的比流出的多，像下水道在“吸水”。没有旋转，小风车不转。`;
          break;
        case 'vortex':
          msg = `旋度 = ${api.fmt(curl, 2)} > 0：小风车<b>逆时针</b>转（转速 = 旋度/2）。` +
            (dist > 1 ? '离中心这么远也照样转，而且转速和中心一样——整盘水像一块硬盘子一起旋转，每一小块水都在自转。' : '把探测器拖到离中心远一点的地方，它还转吗？') + '散度 = 0：流进 = 流出。';
          if (dist > 1) tone = 'good';
          break;
        case 'uniform':
          msg = '均匀流：每个小圆圈从一边流进多少，就从另一边流出多少（散度 0）；两侧流速一样，推不动小风车（旋度 0）。';
          break;
        case 'shear':
          msg = `<b>反直觉！</b>流线全是直的、看不到任何漩涡，小风车却在<b>顺时针</b>转（旋度 = ${api.fmt(curl, 2)}）：上方的水总比下方的水更快地往右流，推着叶片上端向右、下端向左。` +
            '旋度衡量的是<b>局部</b>旋转，不是“看起来在打转”。';
          if (S.shearMoved) tone = 'good';
          break;
        case 'saddle':
          msg = '鞍点：左右两侧往外流，上下两侧往里流，流出与流入正好抵消（散度 0）；也没有旋转（旋度 0）。';
          break;
        case 'faucet':
          if (div > 0.3) { msg = `靠近<b style="color:#34d399">水龙头</b>：散度 = ${api.fmt(div, 2)} > 0，这里不断有水涌出。`; tone = 'good'; }
          else if (div < -0.3) { msg = `靠近<b style="color:#fb7185">下水道</b>：散度 = ${api.fmt(div, 2)} &lt; 0，水在这里被吸走。`; tone = 'good'; }
          else msg = `散度 ≈ ${api.fmt(div, 2)}：这里的水只是“路过”，流进多少就流出多少。把探测器拖到水龙头或下水道上看看。`;
          break;
      }
      api.insight(msg, tone);
    });
  }

  const HILLS = [[-1.6, 0.5, 1.0, 0.75], [1.3, -0.6, 0.8, 0.6], [0.9, 1.15, 0.55, 0.45]];   // (x₀, y₀, 高度, 宽度)
  function hillF(x, y) {
    let s = 0;
    for (const [a, b, h, w] of HILLS) s += h * Math.exp(-((x - a) * (x - a) + (y - b) * (y - b)) / (2 * w * w));
    return s;
  }
  function hillGrad(x, y) {
    let gx = 0, gy = 0;
    for (const [a, b, h, w] of HILLS) {
      const e = h * Math.exp(-((x - a) * (x - a) + (y - b) * (y - b)) / (2 * w * w)) / (w * w);
      gx -= (x - a) * e; gy -= (y - b) * e;
    }
    return [gx, gy];
  }
  const HEAT = [[0, [11, 22, 48]], [0.25, [22, 64, 107]], [0.5, [31, 122, 122]], [0.75, [127, 174, 62]], [1, [242, 209, 92]]];
  function heatColor(t) {
    t = Math.max(0, Math.min(1, t));
    for (let i = 1; i < HEAT.length; i++) {
      if (t <= HEAT[i][0]) {
        const [t0, c0] = HEAT[i - 1], [t1, c1] = HEAT[i], u = (t - t0) / (t1 - t0);
        return [0, 1, 2].map(k => Math.round(c0[k] + (c1[k] - c0[k]) * u));
      }
    }
    return HEAT[HEAT.length - 1][1];
  }

  function vecGradient(api) {
    const { g, C, W, H, store: S } = api;
    if (S.cl == null) { S.cl = [-0.2, -1.5]; S.trail = []; S.climbDist = 0; }
    const cs = g.coords({ xmin: -3.2, xmax: 3.2, ymin: -2.2, ymax: 2.2, pad: 8, equal: true });
    // 热力图：低分辨率离屏渲染一次
    const ow = Math.max(8, Math.ceil(cs.width / 3)), oh = Math.max(8, Math.ceil(cs.height / 3));
    const off = api.offscreen(ow, oh);
    const img = off.ctx.createImageData(ow, oh);
    for (let j = 0; j < oh; j++) for (let i = 0; i < ow; i++) {
      const x = cs.xmin + (i + 0.5) / ow * (cs.xmax - cs.xmin), y = cs.ymax - (j + 0.5) / oh * (cs.ymax - cs.ymin);
      const c = heatColor(hillF(x, y) / 1.05), o = (j * ow + i) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    }
    off.ctx.putImageData(img, 0, 0);
    // 等高线：marching squares，一次算好线段（像素坐标）
    const segs = [];
    const nx = 72, ny = Math.max(20, Math.round(nx * cs.height / cs.width));
    const gv = [];
    for (let j = 0; j <= ny; j++) { gv.push([]); for (let i = 0; i <= nx; i++) gv[j].push(hillF(cs.xmin + i / nx * (cs.xmax - cs.xmin), cs.ymin + j / ny * (cs.ymax - cs.ymin))); }
    const PX = i => cs.left + i / nx * cs.width, PY = j => cs.top + cs.height - j / ny * cs.height;
    for (let L = 0.1; L < 1.0; L += 0.1) {
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const c = [[i, j, gv[j][i]], [i + 1, j, gv[j][i + 1]], [i + 1, j + 1, gv[j + 1][i + 1]], [i, j + 1, gv[j + 1][i]]];
        const pts = [];
        for (let k = 0; k < 4; k++) {
          const A = c[k], B = c[(k + 1) % 4];
          if ((A[2] > L) !== (B[2] > L)) { const u = (L - A[2]) / (B[2] - A[2]); pts.push([PX(A[0] + (B[0] - A[0]) * u), PY(A[1] + (B[1] - A[1]) * u)]); }
        }
        if (pts.length >= 2) segs.push(pts[0], pts[1]);
        if (pts.length === 4) segs.push(pts[2], pts[3]);
      }
    }

    let climbing = false;
    const btn = api.button('▶ 沿梯度爬山', () => {
      climbing = !climbing;
      if (climbing) { S.trail = [S.cl.slice()]; S.climbDist = 0; }
    }, { primary: true });
    api.button('随机换个起点', () => { climbing = false; S.cl = [api.rand(-2.6, 2.6), api.rand(-1.8, 1.8)]; S.trail = []; S.climbDist = 0; });

    let drag = false;
    const setCl = p => { S.cl = [api.clamp(cs.fromX(p.x), cs.xmin, cs.xmax), api.clamp(cs.fromY(p.y), cs.ymin, cs.ymax)]; S.trail = []; S.climbDist = 0; climbing = false; };
    api.pointer({
      down(p) { if (cs.inside(p.x, p.y)) { drag = true; setCl(p); } },
      move(p) {
        const near = Math.hypot(p.x - cs.X(S.cl[0]), p.y - cs.Y(S.cl[1])) < 16;
        api.setCursor(drag ? 'grabbing' : near ? 'grab' : cs.inside(p.x, p.y) ? 'pointer' : 'default');
        if (drag) setCl(p);
      },
      up() { drag = false; }
    });

    const spacing = 40, gmax = 0.85, Kpx = spacing * 0.8 / gmax;
    let t0 = 0;
    api.frame((dt, t) => {
      if (climbing) {
        for (let k = 0; k < 4; k++) {
          const gr = hillGrad(S.cl[0], S.cl[1]), sdt = dt / 4 * 1.6;
          const nx2 = S.cl[0] + gr[0] * sdt, ny2 = S.cl[1] + gr[1] * sdt;
          S.climbDist += Math.hypot(nx2 - S.cl[0], ny2 - S.cl[1]);
          S.cl = [nx2, ny2];
        }
        S.trail.push(S.cl.slice());
        if (S.trail.length > 2000) S.trail.shift();
        const gm = Math.hypot(...hillGrad(S.cl[0], S.cl[1]));
        if (gm < 0.004 || !cs.inside(cs.X(S.cl[0]), cs.Y(S.cl[1]))) climbing = false;
        t0 = t;
      }
      btn.label = climbing ? '⏸ 暂停' : '▶ 沿梯度爬山';
      const [x, y] = S.cl, f = hillF(x, y), gr = hillGrad(x, y), gm = Math.hypot(gr[0], gr[1]);
      g.clear();
      g.ctx.save();
      g.ctx.imageSmoothingEnabled = true;
      g.ctx.drawImage(off.canvas, cs.left, cs.top, cs.width, cs.height);
      g.ctx.restore();
      const ctx = g.ctx;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < segs.length; i += 2) { ctx.moveTo(segs[i][0], segs[i][1]); ctx.lineTo(segs[i + 1][0], segs[i + 1][1]); }
      ctx.stroke();
      ctx.restore();
      // 梯度箭头网格
      for (let px = cs.left + spacing / 2; px < cs.left + cs.width; px += spacing) {
        for (let py = cs.top + spacing / 2; py < cs.top + cs.height; py += spacing) {
          const v = hillGrad(cs.fromX(px), cs.fromY(py)), m = Math.hypot(v[0], v[1]), L = Math.min(spacing * 0.85, m * Kpx);
          if (L < 4) continue;
          g.arrow(px - v[0] / m * L / 2, py + v[1] / m * L / 2, px + v[0] / m * L / 2, py - v[1] / m * L / 2, { color: C.amber, width: 1.5, alpha: 0.8, head: 6 });
        }
      }
      // 山顶标记
      HILLS.forEach(([a, b]) => { const hx = cs.X(a), hy = cs.Y(b); g.poly([[hx, hy - 5], [hx + 5, hy + 4], [hx - 5, hy + 4]], { fill: 'rgba(255,255,255,0.55)' }); });
      // 轨迹
      if (S.trail.length > 1) g.polyline(S.trail.map(p => [cs.X(p[0]), cs.Y(p[1])]), { color: C.rose, width: 2.5 });
      // 登山者：梯度箭头 + 脚下等高线方向
      const X0 = cs.X(x), Y0 = cs.Y(y);
      if (gm > 1e-3) {
        const ux = gr[0] / gm, uy = gr[1] / gm, L = Math.min(80, Math.max(22, gm * Kpx * 1.8));
        g.line(X0 - uy * 34, Y0 - ux * 34, X0 + uy * 34, Y0 + ux * 34, { color: '#fff', width: 1.6, dash: [5, 4], alpha: 0.85 });
        const s = 9;
        g.polyline([[X0 + ux * s, Y0 - uy * s], [X0 + ux * s + uy * s, Y0 - uy * s + ux * s], [X0 + uy * s, Y0 + ux * s]], { color: '#fff', width: 1.2 });
        g.arrow(X0, Y0, X0 + ux * L, Y0 - uy * L, { color: C.amber, width: 3.2, head: 10 });
        g.text('∇f', X0 + ux * (L + 12), Y0 - uy * (L + 12), { size: 12, color: C.amber, weight: 800, align: 'center', bg: C.bg, bgAlpha: 0.6 });
      }
      g.circle(X0, Y0, 8, { fill: C.rose, stroke: '#fff', width: 2 });
      g.text('f(x, y) = 三座高斯“山包”之和', cs.left + 6, cs.top + 10, { size: 11, color: C.text, bg: C.bg, bgAlpha: 0.7 });

      api.readout([
        { k: '位置', v: `(${api.fmt(x, 2)}, ${api.fmt(y, 2)})`, c: C.rose },
        { k: '高度 f', v: api.fmt(f, 3), c: C.text },
        { k: '∇f = (∂f/∂x, ∂f/∂y)', v: `(${api.fmt(gr[0], 3)}, ${api.fmt(gr[1], 3)})`, c: C.amber },
        { k: '坡度 |∇f|', v: api.fmt(gm, 3), c: C.amber }
      ]);

      // 是否山顶：梯度近 0 且海森矩阵负定（数值二阶差分）
      const e = 1e-3, fxx = (hillF(x + e, y) - 2 * f + hillF(x - e, y)) / (e * e), fyy = (hillF(x, y + e) - 2 * f + hillF(x, y - e)) / (e * e);
      const fxy = (hillF(x + e, y + e) - hillF(x + e, y - e) - hillF(x - e, y + e) + hillF(x - e, y - e)) / (4 * e * e);
      const peak = gm < 0.02 && fxx < 0 && fxx * fyy - fxy * fxy > 0;
      if (peak && S.climbDist > 0.3) api.complete('climb');
      if (peak) {
        api.insight(`到达山顶（高度 ${api.fmt(f, 3)}）：这里 |∇f| ≈ 0，四面八方都是下坡。沿着梯度一步步走，就能爬到<b>局部</b>最高点——但不一定是最高的那座山。` +
          '反过来沿 −∇f 下山，就是机器学习训练模型的核心算法<b>梯度下降</b>。', 'good');
      } else if (climbing) {
        api.insight(`正沿着 ∇f 爬山：每一步都朝<b>当前最陡的上坡方向</b>走。越接近山顶坡越缓，箭头越短、步子越小（已走 ${api.fmt(S.climbDist, 2)}）。`);
      } else if (gm < 0.02) {
        api.insight(f < 0.05 ? '这里几乎是平地：坡度 ≈ 0，梯度不知道该往哪儿指。把登山者拖到山坡上再试。' : '坡度几乎为 0，但这不是山顶（是两座山之间的“鞍部”）：有的方向上坡、有的方向下坡。', 'warn');
      } else {
        api.insight('<b style="color:#fbbf24">梯度 ∇f</b> 指向<b>上坡最陡</b>的方向，长度表示坡有多陡（等高线越密，箭头越长）。它总是<b>垂直于等高线</b>（白色虚线）：沿等高线走高度不变，最陡的方向自然与它垂直。');
      }
    });
  }

  defineLab('vector_calculus', {
    title: '向量场实验台：散度、旋度与梯度',
    intro: '向量场就是“每一点都有一个箭头”，比如水流中每一点的流速。<b>散度</b>衡量一个点像不像水龙头（净流出）或下水道（净流入）；<b>旋度</b>衡量放在那里的小风车会不会被水流带着转；' +
      '<b>梯度</b>则把一座“山”（高度函数）变成箭头，指向上坡最陡的方向。',
    modes: [
      { id: 'field', label: '散度与旋度' },
      { id: 'gradient', label: '梯度 = 最陡上坡' }
    ],
    steps: {
      field: [
        '选择一种向量场，白色小短线是随水流漂动的粒子',
        '在画面上拖动<b>探测器</b>（小圆圈）：圆周上<b style="color:#34d399">绿箭头</b>是流出，<b style="color:#fb7185">红箭头</b>是流入',
        '<b style="color:#34d399">散度</b> = 单位面积的净流出；<b style="color:#fbbf24">小风车</b>的转速 = 旋度 / 2',
        '特别试试「剪切流」：它看起来没有漩涡'
      ],
      gradient: [
        '颜色越亮越高，白线是等高线；<b style="color:#fbbf24">黄色箭头</b>是梯度 ∇f',
        '拖动<b style="color:#fb7185">登山者</b>到任意位置，观察 ∇f 与脚下等高线（白色虚线）的夹角',
        '点「沿梯度爬山」，看他沿最陡方向走到山顶'
      ]
    },
    missions: [
      { id: 'source_far', text: '在「源」场中把探测器放到离中心较远（距离 > 1.5）的地方，确认那里散度仍然 > 0' },
      { id: 'vortex', text: '在「漩涡」场中把小风车放到离中心较远（距离 > 1）的地方，看它照样逆时针转' },
      { id: 'shear', text: '在「剪切流」中拖动探测器，发现：没有漩涡，旋度却不为 0' },
      { id: 'faucet', text: '在「水龙头+下水道」中分别找到散度 > 0.5 和散度 &lt; −0.5 的地方' },
      { id: 'climb', text: '在「梯度」中用「沿梯度爬山」到达一个山顶（|∇f| ≈ 0）' }
    ],
    setup(api) {
      if (api.mode === 'gradient') return vecGradient(api);
      return vecField(api);
    }
  });

  /* ======================================================== 5. 动力系统 dynamical_systems */
  const LV_B = 0.1, LV_D = 0.075;     // β：每只狼吃兔的效率；δ：吃兔转化成新狼的效率
  const LV_XM = 70, LV_YM = 40;
  function lvStep(x, y, h, al, ga) {
    const F = (u, v) => [al * u - LV_B * u * v, LV_D * u * v - ga * v];
    const k1 = F(x, y), k2 = F(x + h / 2 * k1[0], y + h / 2 * k1[1]), k3 = F(x + h / 2 * k2[0], y + h / 2 * k2[1]), k4 = F(x + h * k3[0], y + h * k3[1]);
    return [x + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), y + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
  }

  function dynLV(api) {
    const { g, C, W, H, store: S } = api;
    const newState = (x, y, user) => ({ x, y, x0: x, y0: y, t: 0, trail: [[x, y]], hist: [[0, x, y]], away: false, laps: 0, period: null, user, xpk: [], ypk: [], win: [] });
    if (S.al == null) { S.al = 1.0; S.ga = 1.5; S.lv = newState(10, 5, false); }
    const narrow = W < 560;
    let pp, tp;
    if (narrow) {
      const h1 = Math.round((H - 44) * 0.6);
      pp = { left: 38, top: 12, width: W - 52, height: h1 };
      tp = { left: 38, top: 12 + h1 + 30, width: W - 52, height: H - (12 + h1 + 30) - 16 };
    } else {
      const w1 = Math.round((W - 40) * 0.55);
      pp = { left: 40, top: 14, width: w1, height: H - 46 };
      tp = { left: 40 + w1 + 50, top: 14, width: W - (40 + w1 + 50) - 14, height: H - 46 };
    }
    const csP = g.coords(Object.assign({ xmin: 0, xmax: LV_XM, ymin: 0, ymax: LV_YM }, pp));
    const resetFromCurrent = () => { const L = S.lv; Object.assign(L, newState(L.x, L.y, L.user)); };
    api.slider({ label: 'α 兔子繁殖率', min: 0.6, max: 1.6, step: 0.05, value: S.al, onInput: v => { S.al = v; resetFromCurrent(); } });
    api.slider({ label: 'γ 狼的死亡率', min: 0.8, max: 2.2, step: 0.05, value: S.ga, onInput: v => { S.ga = v; resetFromCurrent(); } });
    api.note('模型：兔 dx/dt = αx − βxy（自己繁殖，被狼吃掉），狼 dy/dt = δxy − γy（吃兔才能繁殖，自然死亡）。β = 0.1，δ = 0.075。');

    let drag = false;
    const setInit = p => { S.lv = newState(api.clamp(csP.fromX(p.x), 0.5, LV_XM), api.clamp(csP.fromY(p.y), 0.5, LV_YM), true); };
    api.pointer({
      down(p) { if (csP.inside(p.x, p.y)) { drag = true; setInit(p); } },
      move(p) { api.setCursor(drag ? 'grabbing' : csP.inside(p.x, p.y) ? 'crosshair' : 'default'); if (drag) setInit(p); },
      up() { drag = false; }
    });

    let acc = 0;
    const SPEED = 1.6, DT = 0.01, WIN = 25;
    api.frame(dt => {
      const L = S.lv, al = S.al, ga = S.ga, xe = ga / LV_D, ye = al / LV_B;
      if (!drag) acc += dt * SPEED;
      while (acc >= DT) {
        acc -= DT;
        const [nx, ny] = lvStep(L.x, L.y, DT, al, ga);
        L.x = nx; L.y = ny; L.t += DT;
        L.trail.push([nx, ny]);
        if (L.trail.length > 1400) L.trail.shift();
        L.hist.push([L.t, nx, ny]);
        while (L.hist.length && L.hist[0][0] < L.t - WIN) L.hist.shift();
        // 峰值检测（看最近三个点）
        L.win.push([L.t, nx, ny]);
        if (L.win.length > 3) L.win.shift();
        if (L.win.length === 3) {
          const [a, b, c] = L.win;
          if (b[1] > a[1] && b[1] >= c[1]) { L.xpk.push(b[0]); if (L.xpk.length > 6) L.xpk.shift(); }
          if (b[2] > a[2] && b[2] >= c[2]) { L.ypk.push(b[0]); if (L.ypk.length > 6) L.ypk.shift(); }
        }
        // 轨道是否闭合（回到起点附近）
        const d = Math.hypot((nx - L.x0) / LV_XM, (ny - L.y0) / LV_YM);
        if (d > 0.08) L.away = true;
        if (L.away && d < 0.012) { L.laps++; L.away = false; if (L.period === null) L.period = L.t; }
      }
      // 狼的峰值相对兔的峰值滞后多少
      let lag = null;
      if (L.ypk.length && L.xpk.length) {
        const ty = L.ypk[L.ypk.length - 1], before = L.xpk.filter(t => t <= ty);
        if (before.length) lag = ty - before[before.length - 1];
      }

      g.clear();
      // —— 相平面
      const cs = csP;
      cs.grid(null, { xstep: 10, ystep: 10 });
      g.line(cs.left, cs.Y(0), cs.left + cs.width, cs.Y(0), { color: C.axis, width: 1.2 });
      g.line(cs.X(0), cs.top, cs.X(0), cs.top + cs.height, { color: C.axis, width: 1.2 });
      for (let v = 20; v <= LV_XM; v += 20) g.text(String(v), cs.X(v), cs.Y(0) + 11, { size: 10, color: C.dim, align: 'center', mono: true });
      for (let v = 10; v <= LV_YM; v += 10) g.text(String(v), cs.X(0) - 5, cs.Y(v), { size: 10, color: C.dim, align: 'right', mono: true });
      g.text('兔 x →', cs.left + cs.width - 2, cs.Y(0) - 9, { size: 11, color: C.emerald, align: 'right', weight: 700 });
      g.text('狼 y ↑', cs.X(0) + 6, cs.top + 8, { size: 11, color: C.rose, weight: 700 });
      // 方向场
      for (let i = 1; i <= 8; i++) for (let j = 1; j <= 5; j++) {
        const x = LV_XM * (i - 0.5) / 8, y = LV_YM * (j - 0.5) / 5;
        const u = al * x - LV_B * x * y, v = LV_D * x * y - ga * y;
        const px = u * cs.sx, py = v * cs.sy, m = Math.hypot(px, py);
        if (m < 1e-9) continue;
        const k = 9 / m;
        g.arrow(cs.X(x) - px * k, cs.Y(y) + py * k, cs.X(x) + px * k, cs.Y(y) - py * k, { color: C.indigo, width: 1.2, alpha: 0.4, head: 5 });
      }
      // 零增长线与平衡点
      cs.line(xe, 0, xe, LV_YM, { color: C.rose, width: 1.2, dash: [5, 4], alpha: 0.6 });
      cs.line(0, ye, LV_XM, ye, { color: C.emerald, width: 1.2, dash: [5, 4], alpha: 0.6 });
      if (!narrow) {
        g.text('兔数持平', cs.X(LV_XM) - 4, cs.Y(ye) - 9, { size: 10, color: C.emerald, align: 'right', alpha: 0.85 });
        g.text('狼数持平', cs.X(xe) + 5, cs.top + 24, { size: 10, color: C.rose, alpha: 0.85 });
      }
      g.circle(cs.X(xe), cs.Y(ye), 6, { stroke: '#fff', width: 2 });
      g.text('平衡点', cs.X(xe) + 9, cs.Y(ye) + 11, { size: 10.5, color: C.text, bg: C.bg, bgAlpha: 0.6 });
      // 轨迹
      cs.clip(() => {
        const n = L.trail.length, chunks = 4;
        for (let c = 0; c < chunks; c++) {
          const i0 = Math.floor(n * c / chunks), i1 = Math.min(n, Math.floor(n * (c + 1) / chunks) + 1);
          if (i1 - i0 < 2) continue;
          g.polyline(L.trail.slice(i0, i1).map(p => [cs.X(p[0]), cs.Y(p[1])]), { color: C.violet, width: 2.2, alpha: 0.25 + 0.75 * (c + 1) / chunks });
        }
      });
      g.circle(cs.X(L.x0), cs.Y(L.y0), 5, { stroke: C.violet, width: 1.5 });
      g.circle(cs.X(L.x), cs.Y(L.y), 7, { fill: C.violet, stroke: '#fff', width: 2 });

      // —— 时间序列
      const t1 = Math.max(WIN, L.t), t0 = t1 - WIN;
      const ct = g.coords(Object.assign({ xmin: t0, xmax: t1, ymin: 0, ymax: LV_XM }, tp));
      ct.grid(null, { xstep: 5, ystep: 10 });
      g.line(ct.left, ct.Y(0), ct.left + ct.width, ct.Y(0), { color: C.axis, width: 1.2 });
      g.line(ct.left, ct.top, ct.left, ct.top + ct.height, { color: C.axis, width: 1.2 });
      for (let v = 20; v <= LV_XM; v += 20) g.text(String(v), ct.left - 5, ct.Y(v), { size: 10, color: C.dim, align: 'right', mono: true });
      g.text(`时间 t（年）→`, ct.left + ct.width, ct.Y(0) + 11, { size: 10, color: C.dim, align: 'right' });
      if (L.hist.length > 1) {
        g.polyline(L.hist.map(h => [ct.X(h[0]), ct.Y(h[1])]), { color: C.emerald, width: 2.2 });
        g.polyline(L.hist.map(h => [ct.X(h[0]), ct.Y(h[2])]), { color: C.rose, width: 2.2 });
      }
      L.xpk.forEach(t => { if (t > t0) ct.line(t, 0, t, LV_XM, { color: C.emerald, width: 1, dash: [2, 4], alpha: 0.45 }); });
      L.ypk.forEach(t => { if (t > t0) ct.line(t, 0, t, LV_XM, { color: C.rose, width: 1, dash: [2, 4], alpha: 0.45 }); });
      g.text('兔 x(t)', ct.left + 6, ct.top + 8, { size: 11, color: C.emerald, weight: 700 });
      g.text('狼 y(t)', ct.left + 60, ct.top + 8, { size: 11, color: C.rose, weight: 700 });

      api.readout([
        { k: 't', v: `${api.fmt(L.t, 1)} 年`, c: C.text },
        { k: '兔 x', v: api.fmt(L.x, 1), c: C.emerald },
        { k: '狼 y', v: api.fmt(L.y, 1), c: C.rose },
        { k: '平衡点 (γ/δ, α/β)', v: `(${api.fmt(xe, 1)}, ${api.fmt(ye, 1)})`, c: C.text },
        { k: '狼峰比兔峰晚', v: lag === null ? '—' : `${api.fmt(lag, 2)} 年`, c: C.violet }
      ]);

      const nearEq = L.user && Math.abs(L.x0 / xe - 1) < 0.1 && Math.abs(L.y0 / ye - 1) < 0.1;
      if (L.user && L.laps >= 1 && !nearEq) api.complete('loop');
      if (nearEq && L.t > 2) api.complete('eq');

      const dx = al * L.x - LV_B * L.x * L.y, dy = LV_D * L.x * L.y - ga * L.y;
      const rab = dx > 0 ? '兔 ↑（狼不多，兔子生得比被吃得多）' : '兔 ↓（狼太多，兔子被吃得比生得多）';
      const wol = dy > 0 ? '狼 ↑（兔子多，狼吃得饱）' : '狼 ↓（兔子少，狼饿死得多）';
      if (nearEq) {
        api.insight(`初值就在平衡点附近：兔的出生 ≈ 被吃掉，狼的出生 ≈ 死亡，两种群<b>几乎不变</b>，只在平衡点周围画一个很小的圈。平衡点 = (γ/δ, α/β) = (${api.fmt(xe, 1)}, ${api.fmt(ye, 1)})。`, 'good');
      } else if (L.user && L.laps >= 1) {
        api.insight(`轨道<b>闭合</b>了：转一圈（约 ${api.fmt(L.period, 2)} 年）正好回到出发点，之后无限重复同一个循环。因为状态 (x, y) 决定了未来的一切，回到同一个状态就只能重复同样的历史。` +
          (lag !== null ? `看右图：狼的高峰总比兔晚约 ${api.fmt(lag, 1)} 年——先有兔多，才有狼多。` : ''), 'good');
      } else {
        api.insight(`现在：${rab}；${wol}。<b>反馈循环</b>：兔多 → 狼多 → 兔少 → 狼少 → 兔又多……所以轨道绕着平衡点逆时针转圈。点击相平面换一个起点试试。`);
      }
    });
  }

  function dynCobweb(api) {
    const { g, C, W, H, store: S } = api;
    if (S.r == null) { S.r = 0.8; S.cx0 = 0.6; }
    const narrow = W < 560;
    let cp, tp;
    if (narrow) {
      const s = Math.min(W - 52, H - 112);
      cp = { left: 36, top: 12, width: s, height: s };
      tp = { left: 36, top: 12 + s + 28, width: W - 50, height: H - (12 + s + 28) - 16 };
    } else {
      const s = Math.min(H - 42, W * 0.46);
      cp = { left: 40, top: 14, width: s, height: s };
      tp = { left: 40 + s + 48, top: 14, width: W - (40 + s + 48) - 14, height: s };
    }
    const cs = g.coords(Object.assign({ xmin: 0, xmax: 1, ymin: 0, ymax: 1 }, cp));
    const K = 60;
    let k = 0, cacheKey = '', orbit = null, seq = [];
    const sR = api.slider({ label: '增长率 r', min: 0.5, max: 4, step: 0.01, value: S.r, onInput: v => { S.r = v; k = 0; } });
    api.button('▶ 重新一步步迭代', () => { k = 0; });
    api.note('xₙ 表示第 n 代种群占环境容量的比例。下一代 = r × 本代 × (1 − 本代)：数量多时资源紧张，繁殖会被抑制。');

    let drag = false;
    const setX0 = p => { S.cx0 = Math.round(api.clamp(cs.fromX(p.x), 0.01, 0.99) * 100) / 100; k = 0; };
    api.pointer({
      down(p) { if (cs.inside(p.x, p.y) || (p.x > cs.left && p.x < cs.left + cs.width && p.y > cs.top + cs.height && p.y < cs.top + cs.height + 20)) { drag = true; setX0(p); } },
      move(p) {
        const near = Math.abs(p.x - cs.X(S.cx0)) < 14 && Math.abs(p.y - cs.Y(0)) < 18;
        api.setCursor(drag ? 'grabbing' : near ? 'grab' : cs.inside(p.x, p.y) ? 'ew-resize' : 'default');
        if (drag) setX0(p);
      },
      up() { drag = false; }
    });

    api.frame(dt => {
      const r = S.r, x0 = S.cx0, f = x => r * x * (1 - x);
      const key = r + '|' + x0;
      if (key !== cacheKey) {
        cacheKey = key;
        orbit = logisticOrbit(r, x0);
        seq = [x0];
        for (let i = 0; i < K; i++) seq.push(f(seq[i]));
      }
      k = Math.min(K, k + dt * (k < 12 ? 3 : 10));
      const kk = Math.floor(k);
      const xs = r > 1 ? 1 - 1 / r : 0;
      g.clear();
      // —— 蛛网图
      cs.grid(0.1);
      g.line(cs.left, cs.Y(0), cs.left + cs.width, cs.Y(0), { color: C.axis, width: 1.2 });
      g.line(cs.left, cs.top, cs.left, cs.top + cs.height, { color: C.axis, width: 1.2 });
      [0.5, 1].forEach(v => { g.text(String(v), cs.X(v), cs.Y(0) + 11, { size: 10, color: C.dim, align: 'center', mono: true }); g.text(String(v), cs.left - 5, cs.Y(v), { size: 10, color: C.dim, align: 'right', mono: true }); });
      cs.line(0, 0, 1, 1, { color: C.muted, width: 1.4 });
      cs.plot(f, { color: C.sky, width: 2.6, from: 0, to: 1 });
      g.text('y = x', cs.X(0.93), cs.Y(0.93) + 12, { size: 10.5, color: C.muted, align: 'right' });
      g.text(`y = ${api.fmt(r, 2)}·x(1 − x)`, cs.X(0.5), cs.Y(Math.min(0.97, r / 4)) - 10, { size: 11, color: C.sky, align: 'center', weight: 700, bg: C.bg, bgAlpha: 0.7 });
      const path = [[cs.X(x0), cs.Y(0)]];
      for (let i = 0; i < K; i++) { path.push([cs.X(seq[i]), cs.Y(seq[i + 1])]); path.push([cs.X(seq[i + 1]), cs.Y(seq[i + 1])]); }
      g.polyline(path, { color: C.amber, width: 1, alpha: 0.25 });
      g.polyline(path.slice(0, 2 * kk + 2), { color: C.amber, width: 1.8 });
      if (r > 1) cs.point(xs, xs, { color: C.emerald, r: 4.5 });
      if (r > 1 && !narrow) g.text('不动点 x*', cs.X(xs) + 8, cs.Y(xs) + 12, { size: 10.5, color: C.emerald });
      g.circle(cs.X(seq[kk]), cs.Y(seq[kk]), 4, { fill: C.amber });
      g.circle(cs.X(x0), cs.Y(0), 7.5, { fill: C.violet, stroke: '#fff', width: 2 });
      g.text('x₀', cs.X(x0), cs.Y(0) + 19, { size: 11, color: C.violet, align: 'center', weight: 700 });

      // —— 时间序列
      const ct = g.coords(Object.assign({ xmin: 0, xmax: K, ymin: 0, ymax: 1 }, tp));
      ct.grid(null, { xstep: 10, ystep: 0.25 });
      g.line(ct.left, ct.Y(0), ct.left + ct.width, ct.Y(0), { color: C.axis, width: 1.2 });
      g.line(ct.left, ct.top, ct.left, ct.top + ct.height, { color: C.axis, width: 1.2 });
      g.text('1', ct.left - 5, ct.Y(1), { size: 10, color: C.dim, align: 'right', mono: true });
      g.text('0', ct.left - 5, ct.Y(0), { size: 10, color: C.dim, align: 'right', mono: true });
      g.text(`第 n 代 →`, ct.left + ct.width, ct.Y(0) + 11, { size: 10, color: C.dim, align: 'right' });
      if (r > 1) ct.line(0, xs, K, xs, { color: C.emerald, width: 1, dash: [5, 4], alpha: 0.7 });
      g.polyline(seq.map((v, i) => [ct.X(i), ct.Y(v)]), { color: C.amber, width: 1, alpha: 0.25 });
      g.polyline(seq.slice(0, kk + 1).map((v, i) => [ct.X(i), ct.Y(v)]), { color: C.amber, width: 1.8 });
      if (ct.width / K > 4) for (let i = 0; i <= kk; i++) ct.point(i, seq[i], { color: C.amber, r: 2 });
      g.text('xₙ', ct.left + 6, ct.top + 8, { size: 11, color: C.amber, weight: 700 });

      // —— 长期行为（真实迭代：丢弃 4000 步暂态后找周期）
      const p = orbit.p, last = orbit.xs[0];
      let beh;
      if (p === 1 && last < 1e-3) beh = '收敛到 0（灭绝）';
      else if (p === 1) beh = `收敛到不动点 ${api.fmt(last, 3)}`;
      else if (p > 1) beh = `${p} 周期`;
      else beh = orbit.lam > 0.005 ? '混沌（永不重复）' : '不规则（周期很长）';
      api.readout([
        { k: 'r', v: api.fmt(r, 2), c: C.sky },
        { k: 'x₀', v: api.fmt(x0, 2), c: C.violet },
        { k: '不动点 x* = 1 − 1/r', v: r > 1 ? api.fmt(xs, 3) : '只有 0', c: C.emerald },
        { k: '|f′(x*)| = |2 − r|', v: r > 1 ? api.fmt(Math.abs(2 - r), 2) : '—', c: C.emerald },
        { k: '长期行为', v: beh, c: C.amber }
      ]);

      if (p === 1 && last > 1e-3 && r >= 1.05) api.complete('fixed');
      if (p === 2 && r > 3.005 && r < 3.449) api.complete('period2');

      const vals = p > 1 && p <= 4 ? orbit.xs.slice(0, p).slice().sort((a, b) => a - b).map(v => api.fmt(v, 3)).join('、') : '';
      if (r < 1) {
        api.insight(`r = ${api.fmt(r, 2)} &lt; 1：每一代都比上一代少（xₙ₊₁ ≤ r·xₙ），蛛网像楼梯一样一路走向 0——<b>灭绝</b>。把 r 调大试试。`);
      } else if (Math.abs(r - 3) < 0.006) {
        api.insight('r ≈ 3 正是<b>临界点</b>：|f′(x*)| = 1，不动点由稳定变为不稳定，收敛变得极慢。往右一点点就会出现 2 周期。', 'warn');
      } else if (p === 1 && r <= 2) {
        api.insight(`种群稳定在 <b>x* = 1 − 1/r = ${api.fmt(xs, 3)}</b>（抛物线与 y = x 的交点）。蛛网像楼梯一样单调走过去：f 在 x* 处的斜率 2 − r 在 0 和 1 之间，每一步都把偏差缩小。`, 'good');
      } else if (p === 1) {
        api.insight(`仍然收敛到 x* = ${api.fmt(xs, 3)}，但蛛网是<b>螺旋</b>着转进去的：斜率 f′(x*) = 2 − r = ${api.fmt(2 - r, 2)} 是负数，每一代都“矫枉过正”跳到另一侧；不过 |f′(x*)| &lt; 1，振荡越来越小。`, 'good');
      } else if (p === 2) {
        api.insight(`r > 3 后 |f′(x*)| = r − 2 > 1，不动点变得<b>不稳定</b>：一点偏差都会被放大。种群改为在 ${vals} 两个值之间来回跳——<b>2 周期</b>。这一步叫<b>倍周期分岔</b>。`, 'good');
      } else if (p === 4 || p === 8 || p === 16 || p === 32) {
        api.insight(`${p} 周期！继续增大 r，周期不断翻倍：2 → 4 → 8 → …，翻倍越来越快，在 r ≈ 3.5699 处翻倍无穷多次，进入混沌。`);
      } else if (p > 1) {
        api.insight(`${p} 周期：这是混沌区里的一个“周期窗口”——在一片无序中突然出现的秩序。`);
      } else {
        api.insight('同样简单的规则 xₙ₊₁ = r·xₙ(1 − xₙ)，种群却<b>永不重复</b>、看似随机——这就是<b>混沌</b>。它对初值极其敏感：x₀ 改一点点，几十代后就面目全非（去「混沌理论」实验室看看）。', 'warn');
      }
    });
  }

  defineLab('dynamical_systems', {
    title: '动力系统实验台：反馈与演化',
    intro: '动力系统研究“按固定规则随时间演化”的系统：<b>现在的状态决定下一刻的变化</b>，下一刻的状态又决定再下一刻……这种反馈既能产生稳定的平衡、周而复始的循环，也能产生混沌。',
    modes: [
      { id: 'lv', label: '捕食者–猎物' },
      { id: 'cobweb', label: '迭代与反馈（蛛网图）' }
    ],
    steps: {
      lv: [
        '左（上）图是<b>相平面</b>：横轴<b style="color:#34d399">兔 x</b>、纵轴<b style="color:#fb7185">狼 y</b>，<b style="color:#a78bfa">紫点</b>是当前状态，拖尾是它的轨迹',
        '在相平面上<b>点击</b>设置新的初始数量，看轨道绕平衡点转一圈后回到起点',
        '右（下）图是两种群随时间的变化：注意狼的高峰总在兔的高峰之后',
        '调节 α、γ，平衡点 (γ/δ, α/β) 随之移动'
      ],
      cobweb: [
        '<b style="color:#38bdf8">蓝色抛物线</b>是规则 f(x) = r·x(1 − x)，灰线是 y = x',
        '<b style="color:#fbbf24">蛛网</b>：从 x₀ 竖直走到曲线（算出下一代），再水平走到 y = x（把它当作新的输入），反复进行',
        '拖动<b style="color:#a78bfa">紫色 x₀</b>或改变 r，观察长期行为：灭绝、稳定、振荡还是混沌'
      ]
    },
    missions: [
      { id: 'loop', text: '在相平面上点击设一个新初值，看轨道转完一圈回到起点（闭合成环）' },
      { id: 'eq', text: '把初值点在平衡点附近（10% 以内），让两种群几乎不变' },
      { id: 'fixed', text: '在蛛网图中找到一个让种群收敛到不动点 x* > 0 的 r' },
      { id: 'period2', text: '找到一个让种群在两个值之间来回振荡（2 周期）的 r' }
    ],
    setup(api) {
      if (api.mode === 'cobweb') return dynCobweb(api);
      return dynLV(api);
    }
  });

  /* ======================================================== 6. 混沌理论 chaos_theory */
  const LZ_S = 10, LZ_R = 28, LZ_B = 8 / 3, LZ_DT = 0.005, LZ_LAMBDA = 0.906;   // 最大李雅普诺夫指数 λ ≈ 0.906
  const lzF = p => [LZ_S * (p[1] - p[0]), p[0] * (LZ_R - p[2]) - p[1], p[0] * p[1] - LZ_B * p[2]];
  function lzStep(p, h) {
    const k1 = lzF(p);
    const k2 = lzF([p[0] + h / 2 * k1[0], p[1] + h / 2 * k1[1], p[2] + h / 2 * k1[2]]);
    const k3 = lzF([p[0] + h / 2 * k2[0], p[1] + h / 2 * k2[1], p[2] + h / 2 * k2[2]]);
    const k4 = lzF([p[0] + h * k3[0], p[1] + h * k3[1], p[2] + h * k3[2]]);
    return [0, 1, 2].map(i => p[i] + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }
  // 固定的起点：从 (1,1,1) 出发先跑 20 个时间单位，落到吸引子上（每次比较都从同一点出发才公平）
  const LZ_P0 = (() => { let p = [1, 1, 1]; for (let i = 0; i < 4000; i++) p = lzStep(p, LZ_DT); return p; })();

  function chaosLorenz(api) {
    const { g, C, W, H, store: S } = api;
    const fresh = k => ({ k, a: LZ_P0.slice(), b: [LZ_P0[0] + Math.pow(10, -k), LZ_P0[1], LZ_P0[2]], t: 0, ta: [], tb: [], logd: [[0, -k]], tsep: null, dmax: 0 });
    if (S.lz == null) { S.lz = fresh(3); S.records = []; S.yaw = 0; S.pitch = 0.25; S.rotAcc = 0; S.speed = 2; S.auto = true; }
    const narrow = W < 560;
    const chartH = narrow ? 70 : 84;
    const view = { left: 0, top: 0, width: W, height: H - chartH - 26 };
    const vcx = W / 2, vcy = view.height / 2 + 4;
    const scale = Math.min(view.height / 52, W / 62);
    const chart = { left: 40, top: H - chartH - 8, width: W - 54, height: chartH - 8 };

    api.slider({ label: '初始差 δ = 10^−k，k =', min: 1, max: 10, step: 1, value: S.lz.k, format: v => `${v}（δ = 10${sup(-v)}）`, onInput: v => { S.lz = fresh(v); } });
    api.button('↺ 重新开始', () => { S.lz = fresh(S.lz.k); });
    api.choice({ label: '速度', options: [{ value: 1, label: '慢' }, { value: 2, label: '中' }, { value: 4, label: '快' }], value: S.speed, onChange: v => { S.speed = v; } });
    api.toggle({ label: '自动旋转', value: S.auto, onChange: v => { S.auto = v; } });

    let drag = false, last = null;
    api.pointer({
      down(p) { if (p.y < view.height) { drag = true; last = p; } },
      move(p) {
        api.setCursor(drag ? 'grabbing' : p.y < view.height ? 'grab' : 'default');
        if (drag && last) {
          const dx = (p.x - last.x) * 0.01, dy = (p.y - last.y) * 0.01;
          S.yaw += dx; S.pitch = api.clamp(S.pitch + dy, -1.4, 1.4);
          S.rotAcc += Math.abs(dx) + Math.abs(dy);
          last = p;
        }
      },
      up() { drag = false; last = null; }
    });

    let acc = 0;
    const MAXT = 1600;
    api.frame(dt => {
      const Z = S.lz;
      if (S.auto && !drag) S.yaw += dt * 0.12;
      acc += dt * S.speed;
      let n = 0;
      while (acc >= LZ_DT && n < 400) {
        acc -= LZ_DT; n++;
        Z.a = lzStep(Z.a, LZ_DT); Z.b = lzStep(Z.b, LZ_DT); Z.t += LZ_DT;
        Z.ta.push(Z.a); Z.tb.push(Z.b);
        if (Z.ta.length > MAXT) { Z.ta.shift(); Z.tb.shift(); }
        const d = Math.hypot(Z.a[0] - Z.b[0], Z.a[1] - Z.b[1], Z.a[2] - Z.b[2]);
        if (d > Z.dmax) Z.dmax = d;
        if (Math.round(Z.t / LZ_DT) % 4 === 0) Z.logd.push([Z.t, Math.log10(Math.max(d, 1e-14))]);
        if (Z.tsep === null && d > 1) {
          Z.tsep = Z.t;
          S.records = S.records.filter(r => r.k !== Z.k);
          S.records.push({ k: Z.k, t: Z.t });
          S.records.sort((a, b) => a.k - b.k);
        }
      }
      if (n >= 400) acc = 0;
      if (Z.logd.length > 6000) Z.logd.splice(0, Z.logd.length - 6000);
      const d = Math.hypot(Z.a[0] - Z.b[0], Z.a[1] - Z.b[1], Z.a[2] - Z.b[2]);

      const P = p => { const q = rot3([p[0], p[1], p[2] - 25], S.yaw, S.pitch); return [vcx + scale * q[0], vcy - scale * q[2]]; };
      g.clear();
      // 坐标轴示意
      const O = P([0, 0, 25]);
      [[[12, 0, 25], 'x'], [[0, 12, 25], 'y'], [[0, 0, 37], 'z']].forEach(([e, s]) => {
        const Q = P(e);
        g.line(O[0], O[1], Q[0], Q[1], { color: C.faint, width: 1 });
        g.text(s, Q[0], Q[1], { size: 10, color: C.dim, align: 'center' });
      });
      const trail = (arr, col) => {
        const len = arr.length, chunks = 5;
        for (let c = 0; c < chunks; c++) {
          const i0 = Math.floor(len * c / chunks), i1 = Math.min(len, Math.floor(len * (c + 1) / chunks) + 1);
          if (i1 - i0 < 2) continue;
          const pts = [];
          for (let i = i0; i < i1; i++) pts.push(P(arr[i]));
          g.polyline(pts, { color: col, width: 1.6, alpha: 0.12 + 0.8 * Math.pow((c + 1) / chunks, 1.5) });
        }
      };
      trail(Z.ta, C.sky);
      trail(Z.tb, C.rose);
      const pa = P(Z.a), pb = P(Z.b);
      g.circle(pb[0], pb[1], 6, { fill: C.rose, stroke: '#fff', width: 2 });
      g.circle(pa[0], pa[1], 6, { fill: C.sky, stroke: '#fff', width: 2 });
      // 分离时间记录
      if (S.records.length) {
        const x = W - 10;
        g.text('分离时间记录（距离首次 > 1）', x, 14, { size: 10.5, color: C.muted, align: 'right' });
        S.records.slice(0, 6).forEach((r, i) => {
          g.text(`δ = 10${sup(-r.k)} → t = ${api.fmt(r.t, 1)}`, x, 32 + i * 16, { size: 11, color: r.k === Z.k ? C.amber : C.text, align: 'right', mono: true });
        });
      }
      g.text('蓝、红两条轨迹', 10, 14, { size: 10.5, color: C.muted });

      // —— 距离的对数随时间变化
      const tmax = Math.max(30, Z.t), tmin = Math.max(0, tmax - 40);
      const ck = g.coords({ xmin: tmin, xmax: Math.max(tmin + 30, tmax), ymin: -10.5, ymax: 3.6, left: chart.left, top: chart.top, width: chart.width, height: chart.height });
      g.rect(ck.left, ck.top, ck.width, ck.height, { fill: '#0b1324', stroke: C.faint, width: 1 });
      [-9, -6, -3, 0].forEach(v => {
        ck.line(ck.xmin, v, ck.xmax, v, { color: v === 0 ? C.amber : C.grid, width: 1, dash: v === 0 ? [4, 3] : null, alpha: v === 0 ? 0.7 : 1 });
        g.text(v === 0 ? '1' : `10${sup(v)}`, ck.left - 4, ck.Y(v), { size: 10, color: v === 0 ? C.amber : C.dim, align: 'right', mono: true });
      });
      ck.clip(() => {
        ck.line(0, -Z.k, 40, -Z.k + LZ_LAMBDA / Math.LN10 * 40, { color: C.muted, width: 1, dash: [3, 4], alpha: 0.6 });
        const pts = Z.logd.filter(q => q[0] >= tmin).map(q => [ck.X(q[0]), ck.Y(q[1])]);
        if (pts.length > 1) g.polyline(pts, { color: C.violet, width: 1.8 });
        if (Z.tsep !== null) ck.line(Z.tsep, -10.5, Z.tsep, 3.6, { color: C.amber, width: 1.2 });
      });
      g.text(narrow ? '两轨迹距离（对数）' : '两条轨迹的距离（对数刻度）；灰虚线 = 按 e^(0.906 t) 增长的理论斜率', ck.left + 6, ck.top + 9, { size: 10, color: C.violet, bg: '#0b1324', bgAlpha: 0.9 });
      g.text(`t = ${api.fmt(Z.t, 1)}`, ck.left + ck.width - 4, ck.top + ck.height - 8, { size: 10, color: C.dim, align: 'right', mono: true });

      api.readout([
        { k: '时间 t', v: api.fmt(Z.t, 2), c: C.text },
        { k: '初始差 δ', v: `10${sup(-Z.k)}`, c: C.text },
        { k: '当前距离', v: sci(d, 3), c: C.violet },
        { k: '放大倍数', v: sci(d / Math.pow(10, -Z.k), 2), c: C.violet },
        { k: '分离时间', v: Z.tsep === null ? '尚未分离' : api.fmt(Z.tsep, 2), c: C.amber }
      ]);

      if (d > 5 && Z.k >= 6) api.complete('diverge');
      if (S.rotAcc > 1) api.complete('rotate');
      const ks = S.records.map(r => r.k);
      const span = ks.length >= 2 ? Math.max(...ks) - Math.min(...ks) : 0;
      if (span >= 3) api.complete('compare');

      if (span >= 3 && Z.tsep !== null) {
        const r1 = S.records[0], r2 = S.records[S.records.length - 1];
        const per = (r2.t - r1.t) / (r2.k - r1.k);
        api.insight(`初始差从 10${sup(-r1.k)} 缩小到 10${sup(-r2.k)}（精确了 10${sup(r2.k - r1.k)} 倍），分离时间只从 ${api.fmt(r1.t, 1)} 推迟到 ${api.fmt(r2.t, 1)}，` +
          `平均每精确 10 倍只多 <b>${api.fmt(per, 1)}</b> 个时间单位（理论平均值 ln10 / λ ≈ 2.5，具体数值随轨道起伏）。想让预报时间翻倍，测量精度要提高“指数级”的倍数——这就是天气预报做不长远的原因。`, 'good');
      } else if (Z.tsep !== null) {
        api.insight(`<b>分道扬镳！</b>t ≈ ${api.fmt(Z.tsep, 1)} 时两点距离超过 1，之后各自飞向不同的“翅膀”。方程完全确定、没有任何随机性，长期结果却无法预测——这就是<b>蝴蝶效应</b>。` +
          '把 k 调大 3 以上（初始差缩小 1000 倍以上）再跑一次：能多预测多久？', 'good');
      } else {
        api.insight(`两条轨迹起点只差 10${sup(-Z.k)}，现在距离 ${sci(d, 2)}，看上去仍然重合。但下面的对数图几乎是一条<b>斜直线</b>：距离在<b>指数增长</b>，平均每过 1 个时间单位放大约 e^0.9 ≈ 2.5 倍。`);
      }
    });
  }

  function chaosLogistic(api) {
    const { g, C, W, H, store: S } = api;
    if (S.lr == null) { S.lr = 3.7; S.zoom = false; }
    const narrow = W < 560;
    let bp, tp;
    if (narrow) {
      const h1 = Math.round((H - 50) * 0.58);
      bp = { left: 34, top: 12, width: W - 46, height: h1 };
      tp = { left: 34, top: 12 + h1 + 30, width: W - 46, height: H - (12 + h1 + 30) - 16 };
    } else {
      const w1 = Math.round((W - 40) * 0.6);
      bp = { left: 36, top: 14, width: w1, height: H - 46 };
      tp = { left: 36 + w1 + 46, top: 14, width: W - (36 + w1 + 46) - 14, height: H - 46 };
    }
    const pw = Math.max(10, Math.round(bp.width)), ph = Math.max(10, Math.round(bp.height));
    const off = api.offscreen(pw, ph);
    let cs = null, rendered = null;
    function render() {
      const r0 = S.zoom ? 3.4 : 2.5, r1 = 4;
      cs = g.coords(Object.assign({ xmin: r0, xmax: r1, ymin: 0, ymax: 1 }, bp));
      const img = off.ctx.createImageData(pw, ph), cnt = new Uint16Array(pw * ph);
      for (let i = 0; i < pw; i++) {
        const r = r0 + (i + 0.5) / pw * (r1 - r0);
        let x = 0.5;
        for (let k = 0; k < 300; k++) x = r * x * (1 - x);
        for (let k = 0; k < 300; k++) {
          x = r * x * (1 - x);
          const j = Math.min(ph - 1, Math.max(0, Math.floor((1 - x) * ph)));
          cnt[j * pw + i]++;
        }
      }
      for (let q = 0; q < pw * ph; q++) {
        const c = cnt[q];
        if (!c) continue;
        const a = Math.min(1, 0.3 + c / 6);
        img.data[q * 4] = 125; img.data[q * 4 + 1] = 211; img.data[q * 4 + 2] = 252; img.data[q * 4 + 3] = Math.round(a * 255);
      }
      off.ctx.clearRect(0, 0, pw, ph);
      off.ctx.putImageData(img, 0, 0);
      rendered = S.zoom;
    }
    render();

    const sR = api.slider({ label: 'r', min: 2.5, max: 4, step: 0.001, value: S.lr, onInput: v => { S.lr = v; } });
    api.toggle({ label: '放大 r ∈ [3.4, 4]', value: S.zoom, onChange: v => { S.zoom = v; render(); } });

    let drag = false;
    const setR = p => { S.lr = Math.round(api.clamp(cs.fromX(p.x), 2.5, 4) * 1000) / 1000; sR.value = S.lr; };
    api.pointer({
      down(p) { if (cs.inside(p.x, p.y)) { drag = true; setR(p); } },
      move(p) { api.setCursor(drag ? 'grabbing' : cs.inside(p.x, p.y) ? 'ew-resize' : 'default'); if (drag) setR(p); },
      up() { drag = false; }
    });

    let key = '', orb = null, s1 = [], s2 = [], split = null;
    const NS = 60, X0 = 0.3;
    api.frame(() => {
      if (rendered !== S.zoom) render();
      const r = S.lr;
      if (key !== String(r)) {
        key = String(r);
        orb = logisticOrbit(r, 0.5);
        s1 = [X0]; s2 = [X0 + 1e-6];
        for (let i = 0; i < NS; i++) { s1.push(r * s1[i] * (1 - s1[i])); s2.push(r * s2[i] * (1 - s2[i])); }
        split = null;
        for (let i = 0; i <= NS; i++) if (Math.abs(s1[i] - s2[i]) > 0.1) { split = i; break; }
      }
      g.clear();
      // —— 分岔图
      g.rect(cs.left, cs.top, cs.width, cs.height, { fill: '#0b1324' });
      g.ctx.drawImage(off.canvas, cs.left, cs.top, cs.width, cs.height);
      g.line(cs.left, cs.Y(0), cs.left + cs.width, cs.Y(0), { color: C.axis, width: 1.2 });
      g.line(cs.left, cs.top, cs.left, cs.top + cs.height, { color: C.axis, width: 1.2 });
      const st = S.zoom ? 0.1 : 0.25;
      for (let i = Math.ceil(cs.xmin / st - 1e-9); i * st <= cs.xmax + 1e-9; i++) g.text(api.trim(i * st, 2), cs.X(i * st), cs.Y(0) + 11, { size: 10, color: C.dim, align: i * st > cs.xmax - 1e-9 ? 'right' : 'center', mono: true });
      g.text('1', cs.left - 5, cs.Y(1), { size: 10, color: C.dim, align: 'right', mono: true });
      g.text('0', cs.left - 5, cs.Y(0), { size: 10, color: C.dim, align: 'right', mono: true });
      g.text('长期取值 x', cs.left + 6, cs.top + 8, { size: 10.5, color: C.muted, bg: C.bg, bgAlpha: 0.6 });
      if (r >= cs.xmin) {
        g.line(cs.X(r), cs.top, cs.X(r), cs.top + cs.height, { color: C.amber, width: 1.6, alpha: 0.9 });
        const pts = orb.p ? orb.xs.slice(0, orb.p) : orb.xs.slice(0, 80);
        pts.forEach(v => g.circle(cs.X(r), cs.Y(v), orb.p ? 3.5 : 1.6, { fill: C.amber }));
        g.circle(cs.X(r), cs.Y(0), 7, { fill: C.amber, stroke: '#fff', width: 2 });
      } else {
        g.text(`← r = ${api.fmt(r, 3)} 在左边`, cs.left + 8, cs.top + 28, { size: 10.5, color: C.amber });
      }

      // —— 两个几乎相同的初值
      const ct = g.coords(Object.assign({ xmin: 0, xmax: NS, ymin: 0, ymax: 1 }, tp));
      ct.grid(null, { xstep: 10, ystep: 0.25 });
      g.line(ct.left, ct.Y(0), ct.left + ct.width, ct.Y(0), { color: C.axis, width: 1.2 });
      g.line(ct.left, ct.top, ct.left, ct.top + ct.height, { color: C.axis, width: 1.2 });
      g.text('1', ct.left - 5, ct.Y(1), { size: 10, color: C.dim, align: 'right', mono: true });
      g.text('0', ct.left - 5, ct.Y(0), { size: 10, color: C.dim, align: 'right', mono: true });
      g.text('第 n 步 →', ct.left + ct.width, ct.Y(0) + 11, { size: 10, color: C.dim, align: 'right' });
      g.polyline(s1.map((v, i) => [ct.X(i), ct.Y(v)]), { color: C.sky, width: 2 });
      g.polyline(s2.map((v, i) => [ct.X(i), ct.Y(v)]), { color: C.rose, width: 1.4, alpha: 0.9 });
      if (split !== null) {
        ct.line(split, 0, split, 1, { color: C.amber, width: 1.2, dash: [4, 3] });
        const rightSide = split > NS * 0.6;
        g.text(`第 ${split} 步分开`, ct.X(split) + (rightSide ? -4 : 4), ct.top + 26, { size: 10.5, color: C.amber, align: rightSide ? 'right' : 'left', bg: C.bg, bgAlpha: 0.7 });
      }
      g.text('x₀ = 0.3', ct.left + 6, ct.top + 8, { size: 10.5, color: C.sky, weight: 700 });
      g.text('x₀ = 0.300001', ct.left + 68, ct.top + 8, { size: 10.5, color: C.rose, weight: 700 });

      const p = orb.p, chaos = !p && orb.lam > 0.005;
      const beh = p ? (p === 1 ? '收敛到 1 个值' : `${p} 周期`) : chaos ? '混沌' : '不规则（周期很长）';
      api.readout([
        { k: 'r', v: api.fmt(r, 3), c: C.amber },
        { k: '长期行为', v: beh, c: C.amber },
        { k: '李雅普诺夫指数 λ', v: api.fmt(orb.lam, 3), c: C.violet },
        { k: '第 60 步两序列之差', v: sci(Math.abs(s1[NS] - s2[NS]), 2), c: C.rose },
        { k: '分开（差 > 0.1）', v: split === null ? '没有分开' : `第 ${split} 步`, c: C.rose }
      ]);
      if (p === 3 && r >= 3.8284 && r <= 3.857) {
        api.complete('period3');
        api.insight('<b>周期 3 窗口！</b>在一片混沌之中突然出现规则的 3 周期（分岔图里那条竖直的空白带）。1975 年李天岩和约克证明：区间上的连续映射只要有周期 3 的点，就有<b>任意</b>周期的点——论文题目就叫《周期 3 意味着混沌》。', 'good');
      } else if (chaos) {
        api.insight(`混沌：λ = ${api.fmt(orb.lam, 2)} > 0，误差平均每步放大 e^λ ≈ ${api.fmt(Math.exp(orb.lam), 2)} 倍。两个只差 10⁻⁶ 的初值` +
          (split !== null ? `在第 ${split} 步就分道扬镳` : '很快就会分开') + '，之后毫无关系。分岔图里的竖直空白带是“周期窗口”——找找 r ≈ 3.83 附近那条最宽的。', 'warn');
      } else if (p) {
        const same = Math.abs(s1[NS] - s2[NS]) < 1e-3;
        api.insight(`${p === 1 ? '长期收敛到一个固定值' : `长期在 ${p} 个值之间循环`}：λ = ${api.fmt(orb.lam, 2)} &lt; 0，循环是稳定的，小误差会被<b>吸收</b>。` +
          (same ? '两条序列最终重合，完全可以预测。' : '不过两条序列在进入循环前的“暂态”里被拉开了，最后落进同一个循环却<b>步调错开</b>（相位不同）。') +
          '向右拖动 r，看周期如何 1 → 2 → 4 → 8 翻倍，直到 r ≈ 3.57 进入混沌。');
      } else {
        api.insight('这里周期非常长（或正处在分岔的边缘），λ ≈ 0：既不明显收敛，也不明显发散。');
      }
    });
  }

  defineLab('chaos_theory', {
    title: '混沌实验台：蝴蝶效应',
    intro: '混沌不是“随机”：规则完全确定，可初始状态里<b>哪怕极小的差别</b>（比如 0.0001）也会随时间<b>指数级放大</b>，长期结果完全分道扬镳。' +
      '所以即便方程完全已知，长期天气也无法精确预报。',
    modes: [
      { id: 'lorenz', label: '洛伦兹蝴蝶' },
      { id: 'logistic', label: '分岔图' }
    ],
    steps: {
      lorenz: [
        '<b style="color:#38bdf8">蓝</b>、<b style="color:#fb7185">红</b>两条轨迹遵循同一组洛伦兹方程（σ = 10，ρ = 28，β = 8/3），起点只差 δ',
        '看下方<b style="color:#a78bfa">距离的对数图</b>：先沿斜直线上升（指数增长），到一定程度后饱和',
        '在画面上拖动可旋转三维视角；改变 k 让初始差更小，比较“分离时间”'
      ],
      logistic: [
        '分岔图：横轴是 r，纵轴是 xₙ₊₁ = r·xₙ(1 − xₙ) 长期反复出现的值',
        '拖动滑块或在图上拖动<b style="color:#fbbf24">黄色竖线</b>选择 r',
        '右（下）图：两个只差 10⁻⁶ 的初值——周期区里重合，混沌区里很快分开',
        '打开「放大」，在混沌区里找竖直的空白带（周期窗口）'
      ]
    },
    missions: [
      { id: 'diverge', text: '把初始差缩到百万分之一以下（k ≥ 6），两条轨迹仍然会分道扬镳（距离 > 5）' },
      { id: 'compare', text: '记录两次分离时间，且两次的初始差相差至少 1000 倍（k 相差 ≥ 3），比较可预测时间多了多少' },
      { id: 'rotate', text: '拖动画面旋转视角，从不同角度看三维“蝴蝶”' },
      { id: 'period3', text: '在分岔图中找到周期 3 窗口（r 约 3.83 ~ 3.857，并检测到周期 3）' }
    ],
    setup(api) {
      if (api.mode === 'logistic') return chaosLogistic(api);
      return chaosLorenz(api);
    }
  });
})();
