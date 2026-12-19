/* =============================================================================
 * 实验室：数系与代数
 *   natural_numbers  自然数与基本算术   —— 数轴青蛙跳 + 点阵
 *   real_numbers     整数、有理数与实数 —— 无限放大数轴 / 数系套娃
 *   complex_numbers  复数与复平面       —— 乘 i = 旋转 / 乘法几何 / 欧拉公式
 *   primes_constants 素数与基本常数     —— 埃氏筛 / 因数分解树
 *   algebra          代数学与方程       —— 天平解方程 / 二次方程判别式
 *   linear_algebra   线性代数           —— 矩阵 = 空间变换 / 特征向量
 * ========================================================================== */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const ease = x => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  const SUPD = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻', '−': '⁻' };
  const sup = n => String(n).split('').map(ch => SUPD[ch] || ch).join('');
  /** 去掉末尾多余 0 的格式化；负号用 “−” */
  const T = (x, d = 2) => {
    if (!Number.isFinite(x)) return '—';
    let v = +x.toFixed(d);
    if (Object.is(v, -0)) v = 0;
    return String(v).replace('-', '−');
  };
  /** 固定 d 位小数；负号用 “−” */
  const F = (x, d = 2) => {
    if (!Number.isFinite(x)) return '—';
    let s = x.toFixed(d);
    if (/^-0(\.0*)?$/.test(s)) s = s.slice(1);
    return s.replace('-', '−');
  };
  /** 拖拽把手：带白边的实心圆 */
  const knob = (g, x, y, color, r = 8) => g.circle(x, y, r, { fill: color, stroke: '#fff', width: 2 });
  /** 彩色分段文字：segs = [[文字, 颜色, 加粗?], ...]，返回总宽度 */
  function rich(g, segs, x, y, o = {}) {
    const size = o.size || 14, mono = !!o.mono;
    const wt = s => (s[2] ? 800 : (o.weight || 600));
    const ws = segs.map(s => g.measure(s[0], { size, mono, weight: wt(s) }));
    const total = ws.reduce((p, q) => p + q, 0);
    let cx = o.align === 'center' ? x - total / 2 : o.align === 'right' ? x - total : x;
    segs.forEach((s, i) => {
      g.text(s[0], cx, y, { size, mono, color: s[1], weight: wt(s) });
      cx += ws[i];
    });
    return total;
  }
  /** 短暂提示：在一段时间内覆盖默认的 insight */
  function flasher() {
    let msg = null, now = 0;
    return {
      tick(dt) { now += dt; },
      set(html, tone = 'info', sec = 5) { msg = { html, tone, until: now + sec }; },
      get() { return msg && now < msg.until ? msg : null; },
      clear() { msg = null; }
    };
  }
  /** 复数格式化：2 + i、−1.5 − 2i、3、−i */
  function cstr(x, y, d = 2) {
    const re = +x.toFixed(d), im = +y.toFixed(d);
    const r0 = Math.abs(re) < 1e-12, i0 = Math.abs(im) < 1e-12;
    if (r0 && i0) return '0';
    const imPart = Math.abs(im) === 1 ? 'i' : T(Math.abs(im), d) + 'i';
    if (i0) return T(re, d);
    if (r0) return (im < 0 ? '−' : '') + imPart;
    return T(re, d) + (im < 0 ? ' − ' : ' + ') + imPart;
  }
  const argDeg = (x, y) => ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;

  /* =====================================================================
   * 1. 自然数与基本算术：数轴上的青蛙
   * =================================================================== */
  function natural(api) {
    const { g, C, W, H, store: S } = api;
    if (S.op == null) { S.op = '+'; S.a = 6; S.b = 4; }
    const narrow = W < 520;
    const SYM = { '+': '+', '-': '−', '*': '×', '/': '÷' };
    const fl = flasher();
    let A = null, rot = 1, swapped = false;

    api.choice({
      label: '运算', value: S.op,
      options: [{ value: '+', label: '加 +' }, { value: '-', label: '减 −' }, { value: '*', label: '乘 ×' }, { value: '/', label: '除 ÷' }],
      onChange: v => { S.op = v; swapped = false; rot = 1; replay(); }
    });
    const sa = api.slider({ label: '<b style="color:#38bdf8">a</b>', min: 0, max: 12, step: 1, value: S.a, onInput: v => { S.a = v; swapped = false; rot = 1; replay(); } });
    const sb = api.slider({ label: '<b style="color:#fbbf24">b</b>', min: 1, max: 12, step: 1, value: S.b, onInput: v => { S.b = v; swapped = false; rot = 1; replay(); } });
    api.button('▶ 再跳一次', () => replay(), { primary: true });
    api.button('⇄ 交换 a、b', swap);
    api.note('关于 0：本页公式写 ℕ = {1, 2, 3, …}；我国中小学教材则规定 0 也是自然数——两种约定都很常见。数轴上把 0 画出来，作为青蛙的起点。b 从 1 开始，因为除数不能为 0。');

    // 跳跃计划：a 相关的跳用蓝色，b 相关的跳用黄色
    function plan() {
      const { op, a, b } = S;
      const hops = [];
      if (op === '+' || op === '-') {
        if (a > 0) hops.push({ from: 0, to: a, lab: String(a), c: C.sky });
        const dir = op === '+' ? 1 : -1;
        for (let k = 0; k < b; k++) hops.push({ from: a + dir * k, to: a + dir * (k + 1), lab: String(k + 1), c: C.amber, small: true });
      } else if (op === '*') {
        for (let k = 0; k < b; k++) hops.push({ from: k * a, to: (k + 1) * a, lab: '+' + a, c: C.sky });
      } else {
        const q = Math.floor(a / b);
        for (let k = 0; k < q; k++) hops.push({ from: k * b, to: (k + 1) * b, lab: '+' + b, c: C.amber });
      }
      return hops;
    }
    function replay(wait = 0.35) {
      const hops = plan();
      const bigN = hops.filter(h => !h.small).length;
      const big = clamp(3.2 / Math.max(1, bigN), 0.34, 0.75);
      hops.forEach(h => { h.dur = h.small ? 0.3 : big; });
      A = { hops, i: 0, u: 0, wait, done: false };
    }
    function swap() {
      if (S.a < 1) {
        fl.set('a = 0 时不能交换：交换后 0 会变成 b，而 b 在除法里是除数，不能为 0（所以这里 b 从 1 开始）。', 'warn');
        return;
      }
      const t = S.a; S.a = S.b; S.b = t;
      sa.value = S.a; sb.value = S.b;
      swapped = true;
      rot = S.op === '*' ? 0 : 1;
      replay(S.op === '*' ? 1.0 : 0.35);
    }
    function result() {
      const { op, a, b } = S;
      if (op === '+') return { v: a + b, text: String(a + b) };
      if (op === '-') return { v: a - b, text: T(a - b) };
      if (op === '*') return { v: a * b, text: String(a * b) };
      const q = Math.floor(a / b), r = a % b;
      return { v: a / b, q, r, text: r ? `${q} 余 ${r}` : String(q) };
    }
    function finish() {
      const { op, a, b } = S;
      if (op === '-' && a < b) api.complete('neg');
      if (op === '/' && a % b !== 0) api.complete('rem');
      if (op === '/' && b > 1 && a > 0 && a % b === 0) api.complete('div');
      if (op === '*' && swapped && a !== b) api.complete('comm');
    }
    replay(0.5);

    function drawFrog(x, y, out) {
      g.circle(x, y, 9, { fill: out ? C.dim : C.green, stroke: '#0b1220', width: 1.5 });
      [-4, 4].forEach(dx => {
        g.circle(x + dx, y - 7, 3.4, { fill: '#fff' });
        g.circle(x + dx, y - 7.4, 1.6, { fill: '#0b1220' });
      });
      g.line(x - 3, y + 2.5, x + 3, y + 2.5, { color: '#0b1220', width: 1.2 });
    }

    // 下方的“点”模型：把同一个算式换成数点子
    function drawDots(top, bottom, landed, done) {
      const { op, a, b } = S;
      const areaW = W - 40, y0 = top + 18, areaH = Math.max(20, bottom - y0);
      const cap = (s, color) => g.text(s, W / 2, top + 6, { size: 11, color: color || C.muted, align: 'center' });
      if (op === '*') {
        const n = Math.max(a, b, 1);
        const s = Math.min(22, areaW / n, areaH / n);
        const r = Math.max(1.6, s * 0.3);
        const cx = W / 2, cy = y0 + areaH / 2;
        const phi = -Math.PI / 2 * (1 - ease(rot));
        const cp = Math.cos(phi), sp = Math.sin(phi);
        for (let row = 0; row < b; row++) {
          for (let col = 0; col < a; col++) {
            const dx = (col - (a - 1) / 2) * s, dy = (row - (b - 1) / 2) * s;
            const lit = rot >= 1 && row < landed;
            g.circle(cx + dx * cp - dy * sp, cy + dx * sp + dy * cp, r, { fill: lit ? C.sky : api.alpha(C.sky, 0.22) });
          }
        }
        if (rot < 1) cap('点阵旋转 90° …', C.amber);
        else cap(a * b === 0 ? `${b} 行 × ${a} 列 = 0 个点` : `${b} 行 × ${a} 列 = ${a * b} 个点（每跳一次亮一行）`);
        return;
      }
      const cy = y0 + Math.min(areaH / 2, 34);
      if (op === '+') {
        const n = Math.max(1, a + b), s = Math.min(26, areaW / n), r = Math.max(2, s * 0.32);
        const x0 = W / 2 - (n - 1) / 2 * s;
        const unitsDone = Math.max(0, landed - (a > 0 ? 1 : 0));
        for (let k = 0; k < a + b; k++) {
          const isA = k < a;
          const lit = isA ? landed > 0 || done : (k - a) < unitsDone;
          g.circle(x0 + k * s, cy, r, { fill: isA ? (lit ? C.sky : api.alpha(C.sky, 0.25)) : (lit ? C.amber : api.alpha(C.amber, 0.2)) });
        }
        cap(`${a} 个 + ${b} 个 = ${a + b} 个`);
      } else if (op === '-') {
        const gh = Math.max(0, b - a), n = Math.max(1, gh + a);
        const s = Math.min(26, areaW / n), r = Math.max(2, s * 0.32);
        const x0 = W / 2 - (n - 1) / 2 * s;
        const unitsDone = Math.max(0, landed - (a > 0 ? 1 : 0));
        for (let k = 0; k < gh + a; k++) {
          const x = x0 + k * s;
          const crossed = (gh + a - 1 - k) < unitsDone;
          if (k < gh) {
            g.circle(x, cy, r, { stroke: crossed ? C.rose : C.faint, width: 1.3, dash: [3, 3] });
          } else {
            g.circle(x, cy, r, { fill: crossed ? api.alpha(C.sky, 0.18) : C.sky });
          }
          if (crossed) {
            g.line(x - r, cy - r, x + r, cy + r, { color: C.rose, width: 1.6 });
            g.line(x - r, cy + r, x + r, cy - r, { color: C.rose, width: 1.6 });
          }
        }
        cap(a >= b ? `${a} 个拿走 ${b} 个，剩 ${a - b} 个` : `${a} 个不够拿走 ${b} 个：还差 ${b - a} 个（虚线圈）`, a >= b ? C.muted : C.rose);
      } else {
        const q = Math.floor(a / b), rem = a % b;
        if (a === 0) { cap('0 个点，分不出组'); return; }
        const s = Math.min(26, areaW / a), r = Math.max(2, s * 0.32);
        const x0 = W / 2 - (a - 1) / 2 * s;
        for (let k = 0; k < q; k++) {
          if (k >= landed) break;
          g.rect(x0 + k * b * s - s * 0.45, cy - s * 0.55, b * s - s * 0.1, s * 1.1, { radius: 6, stroke: C.amber, width: 1.5, fill: api.alpha(C.amber, 0.08) });
        }
        for (let k = 0; k < a; k++) {
          const isRem = k >= q * b;
          g.circle(x0 + k * s, cy, r, { fill: isRem && done ? C.orange : C.sky });
        }
        cap(`${a} 个，每 ${b} 个一组：${done ? `${q} 组${rem ? `，余 ${rem} 个` : '，正好分完'}` : '…'}`, done && rem ? C.orange : C.muted);
      }
    }

    api.frame(dt => {
      fl.tick(dt);
      if (rot < 1) rot = Math.min(1, rot + dt / 0.9);
      if (!A.done) {
        if (A.wait > 0) A.wait -= dt;
        else if (A.i < A.hops.length) {
          A.u += dt / A.hops[A.i].dur;
          if (A.u >= 1) { A.u = 0; A.i++; }
        }
        if (A.wait <= 0 && A.i >= A.hops.length) { A.done = true; finish(); }
      }
      const { op, a, b } = S;
      const res = result();
      const done = A.done;
      const landed = done ? A.hops.length : A.i;

      // —— 数轴范围（随算式自适应）
      let lo = 0, hi;
      if (op === '+') hi = a + b;
      else if (op === '-') { lo = Math.min(0, a - b); hi = a; }
      else if (op === '*') hi = a * b;
      else hi = Math.max(a, (Math.floor(a / b) + 1) * b);
      hi = Math.max(hi, lo + 10);
      const L = 26, R = W - 26;
      const ppu = (R - L) / (hi - lo);
      const X = x => L + (x - lo) * ppu;
      const lineY = Math.round(H * 0.37);
      g.clear();

      // —— 顶部算式
      const fs = narrow ? 17 : 20;
      const outN = op === '-' && a < b, remQ = op === '/' && res.r > 0;
      rich(g, [[String(a), C.sky, true], [` ${SYM[op]} `, C.text], [String(b), C.amber, true], [' = ', C.text],
        [done ? res.text : '?', done ? (outN ? C.rose : remQ ? C.orange : C.emerald) : C.dim, true]], W / 2, 20, { size: fs, align: 'center', mono: true });
      if (done && remQ) g.text(`精确的商 ${a}/${b} = ${res.q} + ${res.r}/${b} ≈ ${F(a / b, 3)}，不是整数`, W / 2, 42, { size: 11, color: C.orange, align: 'center' });
      if (done && outN) g.text(`${T(a - b)} 不是自然数：ℕ 里没有负数`, W / 2, 42, { size: 11, color: C.rose, align: 'center' });

      // —— 数轴
      if (lo < 0) {
        g.rect(X(lo) - 12, lineY - 18, X(0) - X(lo) + 12, 50, { radius: 8, fill: 'rgba(100,116,139,0.10)' });
        g.line(X(lo) - 10, lineY, X(0), lineY, { color: C.dim, width: 2, dash: [5, 5] });
        g.text('ℕ 之外', (X(lo) + X(0)) / 2, lineY + 27, { size: 10, color: C.dim, align: 'center' });
      }
      g.arrow(X(0), lineY, W - 10, lineY, { color: C.axis, width: 2, head: 8 });
      g.text('ℕ', W - 12, lineY - 14, { size: 12, color: C.muted, align: 'right' });
      const minor = ppu >= 6 ? 1 : 5;
      const labStep = [1, 2, 5, 10, 20, 50].find(s => s * ppu >= (narrow ? 20 : 24)) || 50;
      for (let k = Math.ceil(lo / minor) * minor; k <= hi + 1e-9; k += minor) {
        const major = k % labStep === 0, neg = k < 0;
        g.line(X(k), lineY - (major ? 5 : 3), X(k), lineY + (major ? 5 : 3), { color: neg ? C.dim : C.axis, width: 1 });
        if (major) g.text(T(k), X(k), lineY + 14, { size: 10, color: neg ? C.dim : C.muted, align: 'center', mono: true });
      }

      // —— 跳跃弧线
      const hopH = hp => clamp(Math.abs(X(hp.to) - X(hp.from)) * 0.45, 12, narrow ? 40 : 52);
      const arcPts = (hp, u1) => {
        const pts = [], h = hopH(hp);
        for (let i = 0; i <= 18; i++) {
          const u = u1 * i / 18;
          pts.push([lerp(X(hp.from), X(hp.to), u), lineY - 4 * h * u * (1 - u)]);
        }
        return pts;
      };
      A.hops.forEach((hp, i) => {
        let u1 = 0;
        if (i < landed) u1 = 1;
        else if (i === landed && !done && A.wait <= 0) u1 = A.u;
        if (u1 <= 0) return;
        g.polyline(arcPts(hp, u1), { color: hp.c, width: 2, alpha: i < landed ? 0.85 : 1 });
        if (i < landed) {
          g.dot(X(hp.to), lineY, 3.2, hp.c);
          const span = Math.abs(X(hp.to) - X(hp.from));
          if (span >= (hp.small ? 14 : 22)) g.text(hp.lab, (X(hp.from) + X(hp.to)) / 2, lineY - hopH(hp) - 9, { size: 10, color: hp.c, align: 'center', weight: 700 });
        }
      });

      // —— 除法：“跳数”轴与余数
      if (op === '/') {
        const q = res.q, r = res.r, y2 = lineY + 32;
        g.line(X(0), y2, X((q + 1) * b), y2, { color: C.amber, width: 1.2, alpha: 0.6 });
        g.text('跳数', X(0) - 6, y2, { size: 10, color: C.amber, align: 'right' });
        const every = b * ppu >= 16 ? 1 : Math.ceil(16 / (b * ppu));
        for (let k = 0; k <= q + 1; k++) {
          g.line(X(k * b), y2 - 4, X(k * b), y2 + 4, { color: C.amber, width: 1.2 });
          if (k % every === 0 || k === q + 1) g.text(String(k), X(k * b), y2 + 12, { size: 10, color: C.amber, mono: true, align: 'center' });
        }
        if (done && r > 0) {
          const pts = [], h = hopH({ from: q * b, to: (q + 1) * b });
          for (let i = 0; i <= 18; i++) { const u = i / 18; pts.push([lerp(X(q * b), X((q + 1) * b), u), lineY - 4 * h * u * (1 - u)]); }
          g.poly(pts, { stroke: C.dim, width: 1.5, dash: [4, 4] });
          g.line(X(q * b), lineY, X(a), lineY, { color: C.orange, width: 5 });
          g.line(X(q * b), y2, X(a), y2, { color: C.orange, width: 4 });
          g.circle(X(a), y2, 5, { fill: C.orange, stroke: '#fff', width: 1.5 });
          const lab = `${a}÷${b} ≈ ${F(a / b, 2)} 跳`;
          const lw = g.measure(lab, { size: 10, weight: 700 });
          g.text(lab, clamp(X(a), L + lw / 2, R - lw / 2), y2 + 25, { size: 10, color: C.orange, align: 'center', weight: 700 });
        }
      }

      // —— 青蛙
      let fxv, lift = 0;
      const hops = A.hops;
      if (!hops.length) fxv = 0;
      else if (A.i >= hops.length) fxv = hops[hops.length - 1].to;
      else {
        const hp = hops[A.i], u = A.wait > 0 ? 0 : A.u;
        fxv = lerp(hp.from, hp.to, u);
        lift = 4 * hopH(hp) * u * (1 - u);
      }
      drawFrog(X(fxv), lineY - 10 - lift, fxv < -0.01);

      drawDots(lineY + (op === '/' ? 66 : 44), H - 8, landed, done);

      // —— 读数
      let inN;
      if (op === '+') inN = '是';
      else if (op === '*') inN = a * b === 0 ? '0：看约定' : '是';
      else if (op === '-') inN = a > b ? '是' : a === b ? '0：看约定' : '否 → 需要 ℤ';
      else inN = a === 0 ? '0：看约定' : res.r ? '否 → 需要 ℚ' : '是（整除）';
      api.readout([
        { k: 'a', v: String(a), c: C.sky },
        { k: 'b', v: String(b), c: C.amber },
        { k: `a ${SYM[op]} b`, v: done ? res.text : '…', c: C.emerald },
        { k: '结果还在 ℕ 里？', v: done ? inN : '…', c: C.violet }
      ]);

      // —— 发现
      const m = fl.get();
      if (m) { api.insight(m.html, m.tone); return; }
      const A_ = `<b style="color:#38bdf8">${a}</b>`, B_ = `<b style="color:#fbbf24">${b}</b>`;
      if (!done) {
        const during = {
          '+': `加法就是“接着数”：先跳到 ${A_}，再往右一格一格数 ${B_} 下。`,
          '-': `减法就是“往回数”：先跳到 ${A_}，再往左一格一格数 ${B_} 下。`,
          '*': `乘法就是“同样的跳 b 次”：每跳一次跨 ${A_} 格，一共跳 ${B_} 次。下面的点阵每亮一行，就是青蛙跳了一次。`,
          '/': `除法就是“能跳几次”：每次跨 ${B_} 格，看从 0 出发、不超过 ${A_} 最多能跳几次。`
        };
        api.insight(during[op]);
        return;
      }
      const noComm = swapped && a !== b ? `交换后结果变了（交换前是 ${b} ${SYM[op]} ${a}）：${op === '-' ? '减法' : '除法'}<b>没有</b>交换律。` : '';
      if (op === '+') {
        if (swapped) api.insight(`交换后：${a} + ${b} = ${a + b}，和交换前的 ${b} + ${a} 一样——先跳哪一段都落在同一点，这就是<b>加法交换律 a + b = b + a</b>。`, 'good');
        else api.insight(`${a} + ${b} = ${a + b}。两个自然数相加，结果一定还是自然数——ℕ 对加法<b>封闭</b>，青蛙永远在 0 的右边。试试「交换 a、b」：落点不会变。`);
      } else if (op === '*') {
        if (a * b === 0) api.insight(`${a} × ${b} = 0：${a === 0 ? '每次跨 0 格，跳多少次都还在原地' : '一次都不跳'}。`);
        else if (swapped && a !== b) api.insight(`点阵转了 90°：原来 ${a} 行 × ${b} 列，现在 ${b} 行 × ${a} 列，<b>还是那 ${a * b} 个点</b>，一个没多也一个没少 ⇒ ${b} × ${a} = ${a} × ${b} = ${a * b}（<b>乘法交换律</b>）。`, 'good');
        else {
          const sum = b <= 5 ? Array(b).fill(a).join(' + ') : `${a} + ${a} + … + ${a}（${b} 个）`;
          api.insight(`${a} × ${b} = ${sum} = ${a * b}：乘法是“相同的数连加”。点阵有 ${b} 行、每行 ${a} 个。积还是自然数——ℕ 对乘法也<b>封闭</b>。点「交换 a、b」，看看 ${b} × ${a} 是不是一样多。`);
        }
      } else if (op === '-') {
        if (a > b) api.insight(noComm + `${a} − ${b} = ${a - b}，还在 ℕ 里。但只要 ${B_} 比 ${A_} 大，青蛙就会跳到 0 的左边——试试把 b 调得比 a 大。`);
        else if (a === b) api.insight(`${a} − ${b} = 0：按我国教材（0 ∈ ℕ）结果还在 ℕ 里；按 ℕ = {1, 2, 3, …} 的约定，0 已经出界了。再把 b 调大一点，青蛙就一定会跳出去。`);
        else api.insight(noComm + `${a} − ${b} = ${T(a - b)}：青蛙跳到了 0 的左边，那里<b>没有自然数</b>！自然数相减，结果不一定还是自然数（ℕ 对减法不封闭）。为了让减法总能做，人们引入负数，把 ℕ 扩充成<b>整数 ℤ = {…, −2, −1, 0, 1, 2, …}</b>。`, 'warn');
      } else {
        const q = res.q, r = res.r;
        if (a === 0) api.insight(`0 ÷ ${b} = 0：一次也不用跳。`);
        else if (!r) api.insight(noComm + `${a} ÷ ${b} = ${q}：恰好跳 ${q} 次落在 ${a} 上，没有余数——${b} <b>整除</b> ${a}（${a} = ${b} × ${q}）。`, b > 1 ? 'good' : 'info');
        else api.insight(noComm + `${a} ÷ ${b} = ${q} 余 ${r}：跳 ${q} 次后还剩 ${r} 格，不够再跳一次（虚线）。精确的商 ${a}/${b} = ${q} + ${r}/${b} ≈ ${F(a / b, 3)}，在“跳数”轴上夹在 ${q} 和 ${q + 1} 之间——<b>不是自然数</b>。为了让除法总能做，需要分数，数系扩充成<b>有理数 ℚ</b>。`, 'warn');
      }
    });
  }

  defineLab('natural_numbers', {
    title: '数轴青蛙：四则运算实验台',
    intro: '自然数就是用来<b>数数</b>的 1, 2, 3, …（也常把 0 算进去）。加法是“接着往后数”，乘法是“同样的跳好几次”——它们的结果永远还是自然数；可<b>减法和除法会让青蛙跳出 ℕ</b>，这正是数系需要扩充的原因。',
    steps: [
      '选择运算，拖动 <b style="color:#38bdf8">a</b>、<b style="color:#fbbf24">b</b> 滑块，青蛙会自动重跳一遍',
      '减法里让 b > a：青蛙掉进 0 左边的灰色区域（ℕ 之外）',
      '除法里看“跳数”轴：有余数时，精确的商落在两个整数之间',
      '乘法里点「交换 a、b」：下方点阵转 90°，点数不变 ⇒ a × b = b × a'
    ],
    missions: [
      { id: 'neg', text: '做一次减法，让青蛙跳到 0 的左边（结果跑出 ℕ）' },
      { id: 'rem', text: '做一次有余数的除法，看精确的商夹在两个整数之间' },
      { id: 'div', text: '找一个能整除的除法：b > 1，青蛙恰好落在 a 上（没有余数）' },
      { id: 'comm', text: '在乘法下点「交换 a、b」（a ≠ b），验证 a × b = b × a' }
    ],
    setup: natural
  });

  /* =====================================================================
   * 2. 整数、有理数与实数
   * =================================================================== */
  const NDIG = 24;                       // 内部保留的小数位数
  const P10 = k => 10n ** BigInt(k);
  const PI_D = '14159265358979323846264338327950288419716939937510';
  const E_D = '71828182845904523536028747135266249775724709369995';
  function isqrt(n) {                    // BigInt 整数平方根（牛顿法）
    if (n < 2n) return n;
    let x = n, y = (x + 1n) / 2n;
    while (y < x) { x = y; y = (x + n / x) / 2n; }
    return x;
  }
  function longDiv(p, q, N) {            // 长除法：小数位 + 循环节
    const ip = Math.floor(p / q);
    let r = p % q, digits = '', cs = -1, cl = 0;
    const seen = {};
    for (let i = 0; i < N; i++) {
      if (cs < 0 && r !== 0 && seen[r] != null) { cs = seen[r]; cl = i - cs; }
      if (seen[r] == null) seen[r] = i;
      r *= 10;
      digits += Math.floor(r / q);
      r %= q;
    }
    return { int: ip, digits, cycStart: cs, cycLen: cl };
  }
  let REALS = null;
  function reals() {
    if (REALS) return REALS;
    const s2 = isqrt(2n * P10(2 * NDIG)).toString();
    const mk = (key, label, o) => Object.assign({ key, label, big: BigInt(o.int + o.digits.slice(0, NDIG)) }, o);
    REALS = {
      sqrt2: mk('sqrt2', '√2', { int: 1, digits: s2.slice(1), irr: true }),
      pi: mk('pi', 'π', { int: 3, digits: PI_D.slice(0, NDIG), irr: true }),
      e: mk('e', 'e', { int: 2, digits: E_D.slice(0, NDIG), irr: true }),
      third: mk('third', '1/3', longDiv(1, 3, NDIG)),
      seventh: mk('seventh', '1/7', longDiv(1, 7, NDIG)),
      t227: mk('t227', '22/7', longDiv(22, 7, NDIG))
    };
    return REALS;
  }
  /** 把放大 10^NDIG 倍的 BigInt 写成 dec 位小数（截断） */
  function bigStr(B, dec, scale = NDIG) {
    const s = (B / P10(scale - dec)).toString();
    if (!dec) return s;
    const p = s.padStart(dec + 1, '0');
    return p.slice(0, -dec) + '.' + p.slice(-dec);
  }

  /* ---------- 模式 1：无限放大数轴 */
  function realZoom(api) {
    const { g, C, W, H, store: S } = api;
    const RE = reals();
    const MAXD = 12;
    if (S.tg == null) { S.tg = 'sqrt2'; S.D = 1; S.cmp = false; }
    const narrow = W < 520;
    const fl = flasher();
    let vd = Math.max(0, S.D - 1);   // 视觉上的放大层数（动画用）

    const tgChoice = api.choice({
      label: '目标数', value: S.tg,
      options: [{ value: 'sqrt2', label: '√2' }, { value: 'pi', label: 'π' }, { value: 'e', label: 'e' },
        { value: 'third', label: '1/3' }, { value: 'seventh', label: '1/7' }, { value: 't227', label: '22/7' }],
      onChange: v => {
        S.tg = v;
        if (S.cmp && v !== 'pi' && v !== 't227') { S.cmp = false; cmpT.value = false; }
      }
    });
    api.button('🔍 放大 ×10', () => zoom(1), { primary: true });
    api.button('缩小 ÷10', () => zoom(-1));
    const cmpT = api.toggle({
      label: '对比 π 与 22/7', value: S.cmp,
      onChange: v => {
        S.cmp = v;
        if (v && S.tg !== 'pi' && S.tg !== 't227') { S.tg = 'pi'; tgChoice.value = 'pi'; }
      }
    });
    function zoom(k) {
      if (k > 0 && S.D >= MAXD) { fl.set(`演示只放大到第 ${MAXD} 位小数——但这个过程可以<b>无限</b>进行下去，每一层都有唯一确定的一格。`, 'info'); return; }
      if (k < 0 && S.D <= 0) return;
      S.D += k;
      if (k < 0) vd = Math.min(vd, S.D);
    }

    const layerInfo = (Tg, j) => {
      if (j === 0) return { n: 4, lo: 0n, len: 4n * P10(NDIG), hi: Tg.int };
      const len = P10(NDIG - (j - 1));
      return { n: 10, lo: (Tg.big / len) * len, len, hi: +Tg.digits[j - 1] };
    };
    const posIn = (big, Li) => Number(big - Li.lo) / Number(Li.len);
    const top = 64, Lvis = H >= 370 ? 5 : 4;
    const sp = Math.min(84, (H - top - 14 - 30) / (Lvis - 1));
    const RL = 18, RR = W - 18;
    let bottom = null;   // 最底层的几何（用于点击）

    api.pointer({
      down(p) {
        if (!bottom || Math.abs(p.y - bottom.y) > 22 || p.x < bottom.x0 - 4 || p.x > bottom.x1 + 4) return;
        if (p.x >= bottom.c0 - 2 && p.x <= bottom.c1 + 2) zoom(1);
        else {
          const k = clamp(Math.floor((p.x - bottom.x0) / (bottom.x1 - bottom.x0) * bottom.n), 0, bottom.n - 1);
          fl.set(`目标不在第 ${k} 格里——它在<b style="color:#fbbf24">高亮的第 ${bottom.hi} 格</b>。点高亮的那一格（或「放大 ×10」）继续放大。`, 'warn', 3.5);
        }
      },
      move(p) {
        const on = bottom && Math.abs(p.y - bottom.y) <= 22 && p.x >= bottom.c0 - 2 && p.x <= bottom.c1 + 2;
        api.setCursor(on ? 'zoom-in' : 'default');
      }
    });

    function drawLayer(Tg, j, x0, x1, y, alpha, cmpT_) {
      const Li = layerInfo(Tg, j);
      const n = Li.n, cw = (x1 - x0) / n;
      const c0 = x0 + Li.hi * cw, c1 = c0 + cw;
      if (alpha > 0.02) {
        g.rect(c0, y - 13, cw, 26, { radius: 4, fill: api.alpha(C.amber, 0.18 * alpha), stroke: api.alpha(C.amber, 0.8 * alpha), width: 1.5 });
        g.line(x0, y, x1, y, { color: C.muted, width: 1.6, alpha });
        for (let k = 0; k <= n; k++) {
          const big = k === 0 || k === n || (n === 10 && k === 5);
          g.line(x0 + k * cw, y - (big ? 6 : 4), x0 + k * cw, y + (big ? 6 : 4), { color: C.muted, width: 1, alpha });
        }
        if (n === 10) {
          if (cw >= 11) {
            for (let k = 0; k < 10; k++) {
              const hiK = k === Li.hi;
              g.text(String(k), x0 + (k + 0.5) * cw, y - 7, { size: hiK ? 12 : 10, color: hiK ? C.amber : C.dim, weight: hiK ? 800 : 500, align: 'center', mono: true, alpha });
            }
          }
          const ls = bigStr(Li.lo, j - 1), hs = bigStr(Li.lo + Li.len, j - 1);
          if (x1 - x0 > g.measure(ls + hs, { size: 10, mono: true }) + 30) {
            g.text(ls, x0, y + 15, { size: 10, color: C.muted, mono: true, alpha });
            g.text(hs, x1, y + 15, { size: 10, color: C.muted, mono: true, align: 'right', alpha });
          }
          const capS = `第 ${j} 位小数 = ${Li.hi}`;
          if (x1 - x0 > g.measure(ls + hs + capS, { size: 10, mono: true }) + 50) g.text(capS, (x0 + x1) / 2, y + 15, { size: 10, color: C.amber, align: 'center', alpha });
        } else {
          for (let k = 0; k <= 4; k++) g.text(String(k), x0 + k * cw, y + 15, { size: 10, color: C.muted, mono: true, align: 'center', alpha });
          g.text(`整数部分 = ${Li.hi}`, c1 + 8, y - 9, { size: 10, color: C.amber, alpha });
        }
        // 目标点
        const px = x0 + posIn(Tg.big, Li) * (x1 - x0);
        g.line(px, y - 9, px, y + 9, { color: C.amber, width: 2.5, alpha });
        g.circle(px, y, 3.5, { fill: C.amber, alpha });
        if (cmpT_) {
          const pc = posIn(cmpT_.big, Li);
          if (pc >= 0 && pc <= 1) {
            const qx = x0 + pc * (x1 - x0);
            g.line(qx, y - 9, qx, y + 9, { color: C.violet, width: 2.5, alpha });
            g.circle(qx, y, 3.5, { fill: C.violet, alpha });
          } else {
            const right = pc > 1;
            g.text(right ? `${cmpT_.label} 在右边 →` : `← ${cmpT_.label} 在左边`, right ? x1 : x0, y - 22, { size: 10, color: C.violet, align: right ? 'right' : 'left', weight: 700, alpha });
          }
        }
      }
      return { c0, c1, y, x0, x1, n, hi: Li.hi };
    }

    api.frame(dt => {
      fl.tick(dt);
      const Tg = RE[S.tg], D = S.D;
      const cmpT_ = S.cmp ? RE[S.tg === 'pi' ? 't227' : 'pi'] : null;
      vd += (D - vd) * Math.min(1, dt * 5);
      if (Math.abs(D - vd) < 0.003) vd = D;
      g.clear();

      // —— 顶部：已经确定的小数
      const hsz = narrow ? 15 : 18;
      const cycOK = !Tg.irr && Tg.cycStart >= 0 && D >= Tg.cycStart + Tg.cycLen;
      const segs = [[`${Tg.label} = `, C.text], [String(Tg.int) + (D > 0 ? '.' : ''), C.text, true]];
      for (let i = 0; i < D; i++) {
        let col = i === D - 1 ? C.amber : C.text;
        if (cycOK && i >= Tg.cycStart) col = Math.floor((i - Tg.cycStart) / Tg.cycLen) % 2 ? C.orange : C.amber;
        segs.push([Tg.digits[i], col, true]);
      }
      segs.push([D > 0 ? '…' : '.…', C.dim]);
      const headW = rich(g, segs, 16, 20, { size: hsz, mono: true });

      let line2 = null, line2c = C.muted;
      if (cmpT_) {
        const s2 = [[`${cmpT_.label} = `, C.violet], [String(cmpT_.int) + '.', C.violet, true]];
        let diff = false;
        for (let i = 0; i < Math.max(D, 1); i++) {
          const same = !diff && cmpT_.digits[i] === Tg.digits[i];
          if (!same && !diff) { diff = true; s2.push([cmpT_.digits[i], C.rose, true]); }
          else s2.push([cmpT_.digits[i], same ? C.violet : C.dim, true]);
        }
        s2.push(['…', C.dim]);
        rich(g, s2, 16, 44, { size: narrow ? 12 : 13, mono: true });
      } else if (S.tg === 'sqrt2') {
        const loI = Tg.big / P10(NDIG - D), hiI = loI + 1n;
        const sq = I => bigStr(I * I, 2 * D, 2 * D);
        const lo = bigStr(loI, D, D), hi = bigStr(hiI, D, D);
        line2 = `${lo}² = ${sq(loI)} < 2 < ${hi}² = ${sq(hiI)}`;
        if (g.measure(line2, { size: 12, mono: true }) > W - 30) line2 = `${lo}² < 2 < ${hi}²`;
        line2c = C.emerald;
      } else if (Tg.irr) {
        line2 = '无限不循环小数：永远不会出现循环节';
      } else if (cycOK) {
        line2 = `循环节 ${Tg.digits.substr(Tg.cycStart, Tg.cycLen)} ⇒ ${Tg.label} = ${Tg.int}.${Tg.digits.slice(0, Tg.cycStart)}(${Tg.digits.substr(Tg.cycStart, Tg.cycLen)}) 无限循环`;
        line2c = C.amber;
      } else {
        line2 = '继续放大，看看数字会不会重复出现';
      }
      if (line2) g.text(line2, 16, 44, { size: 12, color: line2c, mono: true });

      // —— 一层层的放大尺
      const f = Math.max(0, vd - (Lvis - 1));
      let prev = null;
      bottom = null;
      for (let j = 0; j <= D; j++) {
        const ap = j === 0 ? 1 : clamp(vd - (j - 1), 0, 1);
        if (ap <= 0) break;
        let y = top + 14 + (j - f) * sp, x0 = RL, x1 = RR;
        if (ap < 1 && prev) {
          const e = ease(ap);
          x0 = lerp(prev.c0, RL, e); x1 = lerp(prev.c1, RR, e); y = lerp(prev.y, y, e);
        }
        const alpha = ap * clamp((y - top + 12) / 26, 0, 1);
        if (prev && alpha > 0.02) {
          g.poly([[prev.c0, prev.y + 13], [prev.c1, prev.y + 13], [x1, y - 13], [x0, y - 13]], { fill: api.alpha(C.amber, 0.06 * alpha) });
          g.line(prev.c0, prev.y + 13, x0, y - 13, { color: C.amber, width: 1, dash: [4, 4], alpha: 0.45 * alpha });
          g.line(prev.c1, prev.y + 13, x1, y - 13, { color: C.amber, width: 1, dash: [4, 4], alpha: 0.45 * alpha });
        }
        prev = drawLayer(Tg, j, x0, x1, y, alpha, cmpT_);
        if (j === D && ap >= 1) bottom = prev;
      }
      if (D < MAXD && headW + g.measure('点高亮格 = 放大 ×10', { size: 10 }) < W - 44) g.text('点高亮格 = 放大 ×10', W - 14, 20, { size: 10, color: C.dim, align: 'right' });

      // —— 读数
      const Lb = layerInfo(Tg, Math.max(1, D + 1));
      api.readout([
        { k: '目标', v: Tg.label, c: C.amber },
        { k: '已确定小数位', v: String(D), c: C.sky },
        { k: '当前区间', v: D === 0 ? `[${Tg.int}, ${Tg.int + 1}]` : `[${bigStr(Lb.lo, D)}, ${bigStr(Lb.lo + Lb.len, D)}]`, c: C.emerald },
        { k: '区间长度', v: D === 0 ? '1' : `10${sup(-D)}`, c: C.violet },
        { k: '类型', v: Tg.irr ? '无理数（无限不循环）' : `有理数（循环节 ${Tg.digits.substr(Tg.cycStart, Tg.cycLen)}）`, c: C.muted }
      ]);

      // —— 任务
      if (S.tg === 'sqrt2' && D >= 6) api.complete('sqrt2');
      if (S.tg === 'seventh' && D >= 7) api.complete('cycle');
      if (S.cmp && D >= 3) api.complete('pi227');

      // —— 发现
      const m = fl.get();
      if (m) { api.insight(m.html, m.tone); return; }
      if (cmpT_) {
        if (D >= 3) api.insight(`在<b>第 3 位小数</b>分开了：π = 3.141…，22/7 = 3.142…，22/7 − π ≈ 0.00126。差别虽小，本质却不同：22/7 是循环小数（有理数），π 是无限不循环小数（无理数）。22/7 只是 π 的一个好用的近似值。`, 'good');
        else api.insight(`<b style="color:#fbbf24">π</b> 和 <b style="color:#a78bfa">22/7</b> 的前两位小数相同（都是 3.14…），所以在前几层尺子上它们挤在同一格里。继续放大，看它们在哪一层分道扬镳。`);
        return;
      }
      const loS = D === 0 ? String(Tg.int) : bigStr(Lb.lo, D), hiS = D === 0 ? String(Tg.int + 1) : bigStr(Lb.lo + Lb.len, D);
      if (S.tg === 'sqrt2') {
        const loI = Tg.big / P10(NDIG - D), hiI = loI + 1n;
        const sq = I => { const s = bigStr(I * I, 2 * D, 2 * D); return s.length > D + 6 ? s.slice(0, D + 6) + '…' : s; };
        api.insight(`怎么知道 √2 在这一格？因为 ${loS}² = ${sq(loI)} < 2 < ${hiS}² = ${sq(hiI)}。每放大一层，区间缩短到 1/10，多确定一位小数；这些一个套一个、越来越小的区间，最终“夹住”数轴上<b>唯一的一个点</b>——那就是 √2。它的小数无限不循环，写不成两个整数之比，是<b>无理数</b>。`, D >= 6 ? 'good' : 'info');
      } else if (S.tg === 'pi') {
        api.insight(`π 被夹在 ${loS} 和 ${hiS} 之间。π 的小数<b>无限不循环</b>（18 世纪兰伯特证明了 π 是无理数）。像 π 这样的无理数填满了有理数之间的“空隙”，数轴才成为连续的实数系 ℝ。`);
      } else if (S.tg === 'e') {
        api.insight(`e 被夹在 ${loS} 和 ${hiS} 之间。e = 2.718281828… 前几位看似 “1828” 重复，但继续放大就会发现<b>并不循环</b>——欧拉证明了 e 是无理数。`);
      } else if (S.tg === 'third') {
        api.insight(`1/3 = 0.333…：长除法每一步的余数都是 1，于是商的每一位都是 3，<b>永远重复</b>。分数化成的小数一定是有限小数或<b>循环小数</b>——这正是有理数的标志。`, D >= 2 ? 'good' : 'info');
      } else if (S.tg === 'seventh') {
        api.insight(D >= 7
          ? `第 7 位又出现了 1——数字开始重复：1/7 = 0.<b>142857</b>142857…。原因：除以 7 的余数只可能是 1~6，最多 6 步必然有余数重复，之后的商就照抄前面 ⇒ 循环节最长 6 位。`
          : `1/7 的长除法：余数依次是 1, 3, 2, 6, 4, 5, …（只能是 1~6）。一直放大到第 7 位，看看会发生什么。`, D >= 7 ? 'good' : 'info');
      } else {
        api.insight(`22/7 = 3.142857142857…：循环小数，所以 22/7 是<b>有理数</b>。它常被当作 π 的近似值——打开「对比 π 与 22/7」，看看它们在哪一位分开。`);
      }
    });
  }

  /* ---------- 模式 2：数系套娃 */
  const NEST_SETS = [
    { key: 'R', sym: 'ℝ', name: '实数', hint: '数轴上所有的点', short: '数轴上的点', color: '#a78bfa' },
    { key: 'Q', sym: 'ℚ', name: '有理数', hint: '能写成 p/q', short: 'p/q', color: '#38bdf8' },
    { key: 'Z', sym: 'ℤ', name: '整数', hint: '…, −1, 0, 1, …', short: '含负整数', color: '#34d399' },
    { key: 'N', sym: 'ℕ', name: '自然数', hint: '(0,) 1, 2, 3, …', short: '1, 2, 3…', color: '#fbbf24' }
  ];
  const NEST_RANK = { R: 0, Q: 1, Z: 2, N: 3 };
  const NEST_CARDS = [
    { id: 'n5', t: '5', set: 'N', why: '5 是用来数数的正整数。' },
    { id: 'half', t: '1/2', set: 'Q', why: '1/2 = 0.5 是两个整数之比，但不是整数。' },
    { id: 'sqrt2', t: '√2', set: 'R', why: '√2 = 1.41421356…，无限不循环，无法写成两个整数之比——它是无理数。' },
    { id: 'm3', t: '−3', set: 'Z', why: '−3 是负整数：在 ℤ 里，但不在 ℕ 里。' },
    { id: 'rep3', t: '0.333…', set: 'Q', why: '0.333… = 1/3：循环小数都能化成分数（同理 0.999… = 1）。' },
    { id: 'sqrt9', t: '√9', set: 'N', why: '别被根号骗了：√9 = 3，是自然数。' },
    { id: 'pi', t: 'π', set: 'R', why: 'π = 3.14159265…，无限不循环——它是无理数。' },
    { id: 'm075', t: '−0.75', set: 'Q', why: '−0.75 = −3/4：有限小数都能写成分数。' },
    { id: 'f227', t: '22/7', set: 'Q', why: '22/7 = 3.142857142857…，循环小数，是有理数——它只是 π 的近似值。' },
    { id: 'zero', t: '0', set: 'N', alt: 'Z', why: '0 是整数。我国教材规定 0 ∈ ℕ；若按 ℕ = {1, 2, 3, …} 的约定，它最小属于 ℤ——两种放法这里都算对。' },
    { id: 'liou', t: '0.1010010001…', set: 'R', why: '0.1010010001… 每次多一个 0，有规律但<b>永不循环</b> ⇒ 无理数。' },
    { id: 'm84', t: '−8/4', set: 'Z', why: '−8/4 = −2，约分后是负整数。' }
  ];

  function realNest(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.placed) S.placed = {};
    const narrow = W < 520;
    const fl = flasher();
    let sel = null, drag = null;
    const fly = {};          // 放错后飞回原位的动画
    let seq = Object.keys(S.placed).length;

    api.button('全部重来', () => { S.placed = {}; sel = null; seq = 0; fl.clear(); });
    api.note('提示：也可以先<b>点一下卡片</b>，再点它要去的区域。');

    // 托盘布局（固定位置，放走的卡片留下空位）
    const tsz = narrow ? 12 : 13, ch = 26, gap = 6;
    const cards = NEST_CARDS.map(c => Object.assign({}, c, { w: Math.ceil(g.measure(c.t, { size: tsz, weight: 700 })) + 18 }));
    const rows = [[]];
    let rw = 0;
    cards.forEach(c => {
      const need = (rows[rows.length - 1].length ? gap : 0) + c.w;
      if (rw + need > W - 20 && rows[rows.length - 1].length) { rows.push([]); rw = 0; }
      rows[rows.length - 1].push(c);
      rw += (rows[rows.length - 1].length > 1 ? gap : 0) + c.w;
    });
    const trayH = rows.length * (ch + gap) + 8;
    const trayTop = H - trayH - 4;
    rows.forEach((row, ri) => {
      const tw = row.reduce((s, c) => s + c.w, 0) + gap * (row.length - 1);
      let x = W / 2 - tw / 2;
      row.forEach(c => { c.hx = x + c.w / 2; c.hy = trayTop + 6 + ri * (ch + gap) + ch / 2; x += c.w + gap; });
    });
    // 嵌套区域
    const RT = 6, RB = trayTop - 8, RLx = 8, RRx = W - 8;
    const bw = (RRx - RLx) / 4;
    const rects = NEST_SETS.map((s, k) => ({ s, x0: RLx + k * bw, y0: RT + k * 8, x1: RRx - k * 6, y1: RB - k * 6 }));
    const bandX = k => [rects[k].x0 + 4, k < 3 ? rects[k + 1].x0 - 4 : rects[k].x1 - 4];
    const regionAt = (x, y) => {
      for (let k = 3; k >= 0; k--) {
        const r = rects[k];
        if (x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) return k;
      }
      return -1;
    };
    const cardAt = (x, y) => {
      for (let i = cards.length - 1; i >= 0; i--) {
        const c = cards[i];
        if (S.placed[c.id]) continue;
        if (Math.abs(x - c.hx) <= c.w / 2 && Math.abs(y - c.hy) <= ch / 2) return c;
      }
      return null;
    };
    function drop(c, k, x, y) {
      const set = NEST_SETS[k];
      const ok = c.set === set.key || c.alt === set.key;
      if (ok) {
        S.placed[c.id] = { key: set.key, n: seq++ };
        fl.set(`<b>${c.t}</b> ∈ ${set.sym}（${set.name}）✓ ${c.why}`, 'good', 5);
      } else {
        if (NEST_RANK[set.key] < NEST_RANK[c.set]) fl.set(`<b>${c.t}</b> 确实属于 ${set.sym}，但它还属于<b>更小</b>的集合。${c.why} 请放进最小的那个。`, 'warn', 6);
        else fl.set(`<b>${c.t}</b> 不属于 ${set.sym}（${set.name}）。${c.why}`, 'warn', 6);
        if (x != null) fly[c.id] = { x, y, k: 0 };
      }
      sel = null;
    }

    api.pointer({
      down(p) {
        const c = cardAt(p.x, p.y);
        if (c) { drag = { c, sx: p.x, sy: p.y, x: p.x, y: p.y, dx: c.hx - p.x, dy: c.hy - p.y, moved: false }; return; }
        if (sel) {
          const k = regionAt(p.x, p.y);
          const c2 = cards.find(q => q.id === sel);
          if (k >= 0 && c2 && !S.placed[c2.id]) drop(c2, k, null, null);
          else sel = null;
        }
      },
      move(p) {
        if (drag) {
          drag.x = p.x; drag.y = p.y;
          if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 5) drag.moved = true;
          api.setCursor('grabbing');
          return;
        }
        api.setCursor(cardAt(p.x, p.y) ? 'grab' : (sel && regionAt(p.x, p.y) >= 0 ? 'pointer' : 'default'));
      },
      up(p) {
        if (!drag) return;
        const d = drag;
        drag = null;
        if (!d.moved) { sel = sel === d.c.id ? null : d.c.id; return; }
        const cx = p.x + d.dx, cy = p.y + d.dy;
        const k = regionAt(p.x, p.y);
        if (k >= 0) drop(d.c, k, cx, cy);
        else fly[d.c.id] = { x: cx, y: cy, k: 0 };
      },
      leave() { api.setCursor('default'); }
    });

    function drawCard(c, x, y, o = {}) {
      const w = o.w || c.w;
      const size = o.size || tsz;
      g.rect(x - w / 2, y - ch / 2, w, ch, { radius: 7, fill: o.fill || '#1e293b', stroke: o.stroke || C.faint, width: o.lw || 1.2 });
      g.text(c.t, x, y + 0.5, { size, color: o.color || C.text, align: 'center', weight: 700 });
    }

    api.frame(dt => {
      fl.tick(dt);
      g.clear();
      // 区域
      rects.forEach((r, k) => {
        g.rect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, { radius: 12, fill: api.alpha(r.s.color, 0.07), stroke: api.alpha(r.s.color, 0.75), width: 1.6 });
        g.text(`${r.s.sym} ${r.s.name}`, r.x0 + 8, r.y0 + 13, { size: narrow ? 12 : 13, color: r.s.color, weight: 800 });
        g.text(narrow ? r.s.short : r.s.hint, r.x0 + 8, r.y0 + 29, { size: 10, color: C.dim });
      });
      // 已放好的卡片
      const per = { R: [], Q: [], Z: [], N: [] };
      cards.forEach(c => { const pl = S.placed[c.id]; if (pl) per[pl.key].push([pl.n, c]); });
      NEST_SETS.forEach((s, k) => {
        const [bx0, bx1] = bandX(k), bwid = bx1 - bx0;
        per[s.key].sort((a, b) => a[0] - b[0]).forEach(([, c], i) => {
          const w = Math.min(c.w, bwid);
          const size = c.w > bwid ? Math.max(10, tsz * (bwid - 14) / (c.w - 14)) : tsz;
          drawCard(c, bx0 + bwid / 2, rects[k].y0 + 40 + ch / 2 + i * (ch + 4), { w, size, fill: api.alpha(s.color, 0.16), stroke: s.color, color: '#f8fafc' });
        });
      });
      // 托盘
      g.rect(8, trayTop, W - 16, trayH, { radius: 10, fill: 'rgba(15,23,42,0.7)', stroke: C.faint, width: 1, dash: [4, 4] });
      cards.forEach(c => {
        if (S.placed[c.id]) return;
        if (drag && drag.c === c) return;
        const fy = fly[c.id];
        let x = c.hx, y = c.hy;
        if (fy) {
          fy.k = Math.min(1, fy.k + dt / 0.35);
          x = lerp(fy.x, c.hx, ease(fy.k)); y = lerp(fy.y, c.hy, ease(fy.k));
          if (fy.k >= 1) delete fly[c.id];
        }
        const isSel = sel === c.id;
        drawCard(c, x, y, { stroke: isSel ? C.amber : C.muted, lw: isSel ? 2.4 : 1.2, color: isSel ? C.amber : C.text });
      });
      if (drag) {
        const k = regionAt(drag.x, drag.y);
        if (drag.moved && k >= 0) {
          const r = rects[k];
          g.rect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, { radius: 12, stroke: r.s.color, width: 3 });
        }
        drawCard(drag.c, drag.x + drag.dx, drag.y + drag.dy, { stroke: C.amber, lw: 2.4, fill: '#334155' });
      }

      const nPlaced = cards.filter(c => S.placed[c.id]).length;
      const cnt = key => cards.filter(c => S.placed[c.id] && S.placed[c.id].key === key).length;
      api.readout([
        { k: '已放对', v: `${nPlaced} / ${cards.length}`, c: C.emerald },
        { k: 'ℕ', v: String(cnt('N')), c: NEST_SETS[3].color },
        { k: 'ℤ', v: String(cnt('Z')), c: NEST_SETS[2].color },
        { k: 'ℚ', v: String(cnt('Q')), c: NEST_SETS[1].color },
        { k: 'ℝ', v: String(cnt('R')), c: NEST_SETS[0].color }
      ]);
      if (nPlaced === cards.length) api.complete('nest');

      const m = fl.get();
      if (m) api.insight(m.html, m.tone);
      else if (nPlaced === cards.length) api.insight('全部归位！ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ：每一次扩充都是为了让某种运算畅通无阻——减法需要负数（ℤ），除法需要分数（ℚ），开方、求极限需要无理数（ℝ）。<b>有理数 = 有限小数或循环小数；无理数 = 无限不循环小数。</b>', 'good');
      else if (sel) api.insight(`已选中 <b>${cards.find(c => c.id === sel).t}</b>：现在点它所属的<b>最小</b>集合所在的区域。`);
      else api.insight('把每张卡片拖进它所属的<b>最小</b>集合。里层的数自动属于外面每一层：ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ。判断方法：能写成两个整数之比 p/q（即有限小数或循环小数）⇒ 有理数；无限不循环小数 ⇒ 无理数。');
    });
  }

  defineLab('real_numbers', {
    title: '无限放大数轴 · 数系套娃',
    intro: '数轴上的每个点都对应一个实数。<b>有理数</b>（分数）写成小数时要么有限、要么<b>循环</b>；而 √2、π、e 这样的<b>无理数</b>小数无限不循环——把数轴无限放大，它们每一层都占着确定的一格，正是它们填满了有理数之间的空隙。',
    modes: [
      { id: 'zoom', label: '无限放大数轴' },
      { id: 'nest', label: '数系套娃' }
    ],
    steps: {
      zoom: [
        '选一个<b style="color:#fbbf24">目标数</b>，点「放大 ×10」或直接点最底层尺子上<b style="color:#fbbf24">高亮的那一格</b>',
        '每一层把上一层的一格放大 10 倍、再分成 10 格：目标落在第几格，下一位小数就是几',
        '选 1/7 一路放大，看数字何时开始重复；√2 会显示“平方夹逼”',
        '打开「对比 π 与 22/7」，<b style="color:#a78bfa">紫色</b>标记是另一个数，看它在哪一层分开'
      ],
      nest: [
        '把下方的卡片<b>拖进</b>它所属的<b>最小</b>集合（也可以先点卡片再点区域）',
        '放错会弹回并解释原因；小心 √9、−8/4、0.333… 这些“伪装者”',
        '全部放对后，读一读每个数为什么属于那里'
      ]
    },
    missions: [
      { id: 'sqrt2', text: '把 √2 放大到小数点后第 6 位（1.414213…）' },
      { id: 'cycle', text: '选 1/7 放大到第 7 位，亲眼看到循环节 142857 开始重复' },
      { id: 'pi227', text: '对比 π 与 22/7，放大到它们第一次分开的那一位（第 3 位小数）' },
      { id: 'nest', text: '在「数系套娃」里把所有卡片放进正确的最小集合' }
    ],
    setup(api) {
      if (api.mode === 'nest') return realNest(api);
      return realZoom(api);
    }
  });

  /* =====================================================================
   * 3. 复数与复平面
   * =================================================================== */
  function cplane(api, cs, o = {}) {
    const { g, C } = api;
    cs.grid(o.grid || 0.5);
    const X0 = cs.X(0), Y0 = cs.Y(0), st = o.step || 1;
    g.line(cs.left, Y0, cs.left + cs.width, Y0, { color: C.axis, width: 1.3 });
    g.line(X0, cs.top, X0, cs.top + cs.height, { color: C.axis, width: 1.3 });
    for (let k = Math.ceil(cs.xmin / st) * st; k <= cs.xmax - st * 0.3; k += st) {
      if (Math.abs(k) < 1e-9) continue;
      g.line(cs.X(k), Y0 - 3, cs.X(k), Y0 + 3, { color: C.axis, width: 1 });
      g.text(T(k), cs.X(k), Y0 + 12, { size: 10, color: C.dim, align: 'center', mono: true });
    }
    for (let k = Math.ceil(cs.ymin / st) * st; k <= cs.ymax - st * 0.3; k += st) {
      if (Math.abs(k) < 1e-9) continue;
      g.line(X0 - 3, cs.Y(k), X0 + 3, cs.Y(k), { color: C.axis, width: 1 });
      const lab = Math.abs(k - 1) < 1e-9 ? 'i' : Math.abs(k + 1) < 1e-9 ? '−i' : T(k) + 'i';
      g.text(lab, X0 - 6, cs.Y(k), { size: 10, color: C.dim, align: 'right', mono: true });
    }
    g.text('实轴 Re', cs.left + cs.width - 4, Y0 - 10, { size: 11, color: C.muted, align: 'right' });
    g.text('虚轴 Im', X0 + 8, cs.top + 9, { size: 11, color: C.muted });
  }

  /* ---------- 模式 1：乘以 i = 旋转 90° */
  function cxRotate(api) {
    const { g, C, store: S } = api;
    if (!S.rz) S.rz = [2, 1];
    if (S.rsnap == null) S.rsnap = true;
    const cs = g.coords({ xmin: -3.1, xmax: 3.1, ymin: -3.1, ymax: 3.1, pad: 14, equal: true });
    const fl = flasher();
    const LBL = ['z', 'iz', '−z', '−iz'];
    const QC = [C.sky, C.emerald, C.rose, C.violet];
    let trail = [{ x: S.rz[0], y: S.rz[1], q: 0 }];
    let anim = null, iCount = 0, last = null, drag = false;

    api.button('× i', () => mulBy(1), { primary: true });
    api.button('× (−1)', () => mulBy(2));
    api.button('重置轨迹', () => { trail = [{ x: S.rz[0], y: S.rz[1], q: 0 }]; iCount = 0; last = null; anim = null; });
    api.toggle({ label: '吸附到 0.5 网格', value: S.rsnap, onChange: v => { S.rsnap = v; } });

    function mulBy(q) {
      anim = null;
      const [x, y] = S.rz;
      if (x === 0 && y === 0) { fl.set('0 乘任何数都是 0：原点怎么转都还在原点。先把 z 拖离原点。', 'warn', 3.5); return; }
      const to = q === 1 ? [0 - y, x] : [0 - x, 0 - y];
      anim = { from: [x, y], ang: q * Math.PI / 2, k: 0 };
      S.rz = to;
      trail.push({ x: to[0], y: to[1], q: (trail[trail.length - 1].q + q) % 4 });
      if (trail.length > 9) trail.shift();
      iCount = q === 1 ? iCount + 1 : 0;
      last = { q, from: [x, y], to, n: iCount };
    }
    function setZ(p) {
      let x = cs.fromX(p.x), y = cs.fromY(p.y);
      if (S.rsnap) { x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2; } else { x = Math.round(x * 100) / 100; y = Math.round(y * 100) / 100; }
      x = clamp(x, -2, 2); y = clamp(y, -2, 2);
      if (x === S.rz[0] && y === S.rz[1]) return;
      S.rz = [x, y];
      trail = [{ x, y, q: 0 }];
      iCount = 0; last = null; anim = null;
    }
    api.pointer({
      down(p) { if (cs.inside(p.x, p.y)) { drag = true; setZ(p); } },
      move(p) {
        const near = Math.hypot(p.x - cs.X(S.rz[0]), p.y - cs.Y(S.rz[1])) < 18;
        api.setCursor(drag ? 'grabbing' : near ? 'grab' : cs.inside(p.x, p.y) ? 'crosshair' : 'default');
        if (drag) setZ(p);
      },
      up() { drag = false; }
    });

    api.frame(dt => {
      fl.tick(dt);
      let [zx, zy] = S.rz;
      if (anim) {
        anim.k = Math.min(1, anim.k + dt / 0.6);
        const a = anim.ang * ease(anim.k), c = Math.cos(a), s = Math.sin(a);
        zx = anim.from[0] * c - anim.from[1] * s;
        zy = anim.from[0] * s + anim.from[1] * c;
        if (anim.k >= 1) { anim = null; [zx, zy] = S.rz; if (iCount >= 4) api.complete('i4'); }
      }
      const O = [cs.X(0), cs.Y(0)];
      g.clear();
      cplane(api, cs);

      // 轨迹：z → iz → −z → −iz
      const pts = trail.map(t => [cs.X(t.x), cs.Y(t.y)]);
      if (anim) pts[pts.length - 1] = [cs.X(zx), cs.Y(zy)];
      if (pts.length > 1) g.polyline(pts, { color: C.emerald, width: 1.5, dash: [5, 4], alpha: 0.8 });
      const labelled = {};
      for (let i = trail.length - 1; i >= 0; i--) {
        if (anim && i === trail.length - 1) continue;
        const t = trail[i], key = t.x + ',' + t.y;
        g.circle(cs.X(t.x), cs.Y(t.y), 4.5, { fill: QC[t.q] });
        if (labelled[key]) continue;
        labelled[key] = 1;
        const r = Math.hypot(t.x, t.y) || 1;
        g.text(LBL[t.q], cs.X(t.x) + 16 * t.x / r, cs.Y(t.y) - 16 * t.y / r, { size: 12, color: QC[t.q], weight: 800, align: 'center' });
      }
      // 旋转动画的弧线
      if (anim) {
        const r = Math.hypot(anim.from[0], anim.from[1]) * cs.sx;
        const a0 = Math.atan2(anim.from[1], anim.from[0]);
        g.arc(O[0], O[1], r, a0, a0 + anim.ang * ease(anim.k), { color: C.amber, width: 2, dash: [4, 4] });
      } else if (last && last.q === 1) {
        // 直角标记
        const u1 = [last.from[0], -last.from[1]], u2 = [last.to[0], -last.to[1]];
        const n1 = Math.hypot(...u1), n2 = Math.hypot(...u2), k = 13;
        const A1 = [O[0] + k * u1[0] / n1, O[1] + k * u1[1] / n1], A2 = [O[0] + k * u2[0] / n2, O[1] + k * u2[1] / n2];
        g.poly([A1, [A1[0] + A2[0] - O[0], A1[1] + A2[1] - O[1]], A2], { stroke: C.amber, width: 1.6, close: false });
        g.line(O[0], O[1], cs.X(last.from[0]), cs.Y(last.from[1]), { color: C.amber, width: 1, dash: [3, 4], alpha: 0.7 });
        g.text('90°', O[0] + 26 * (u1[0] / n1 + u2[0] / n2), O[1] + 26 * (u1[1] / n1 + u2[1] / n2), { size: 11, color: C.amber, weight: 700, align: 'center' });
      }
      // 当前的 z
      const P = [cs.X(zx), cs.Y(zy)];
      g.arrow(O[0], O[1], P[0], P[1], { color: C.sky, width: 2.6 });
      knob(g, P[0], P[1], C.sky, 8);
      if (!anim) {
        const r = Math.hypot(zx, zy) || 1;
        const lx = P[0] + 14 * zx / r, ly = P[1] - 14 * zy / r + (zy >= 0 ? -12 : 12);
        g.text(cstr(zx, zy), lx, ly, { size: 12, color: C.text, mono: true, bg: C.panel, align: zx >= 0 ? 'left' : 'right' });
      }

      const [x, y] = S.rz;
      api.readout([
        { k: '当前的点', v: cstr(x, y), c: C.sky },
        { k: '|z|', v: F(Math.hypot(x, y), 3), c: C.emerald },
        { k: '辐角 arg', v: x || y ? F(argDeg(x, y), 1) + '°' : '—', c: C.amber },
        { k: '连续 × i', v: `${iCount} 次 ⇒ i${sup(iCount)} = ${['1', 'i', '−1', '−i'][iCount % 4]}`, c: C.violet }
      ]);

      const m = fl.get();
      if (m) { api.insight(m.html, m.tone); return; }
      if (!last) { api.insight('复数 z = a + bi 就是复平面上的点 (a, b)：横坐标是实部，纵坐标是虚部。拖动（或点击）平面放置 <b style="color:#38bdf8">z</b>，再点「× i」看看乘以 i 会发生什么。'); return; }
      const [a, b] = last.from;
      if (last.q === 2) { api.insight(`(−1)·(${cstr(a, b)}) = ${cstr(-a, -b)}：乘 −1 就是转 180°——等于连乘两次 i，因为 i² = −1。`); return; }
      const t1 = a !== 0 ? cstr(0, a) : '';
      const t2 = b !== 0 ? (t1 ? (b < 0 ? ' − ' : ' + ') : (b < 0 ? '−' : '')) + (Math.abs(b) === 1 ? '' : T(Math.abs(b))) + 'i²' : '';
      const base = `i·(${cstr(a, b)}) = ${t1 + t2} = <b>${cstr(-b, a)}</b>。`;
      const n = last.n;
      if (n >= 4) api.insight(`i⁴ = 1：转满 360°，<b>回到起点</b>！z、iz、−z、−iz 四个点围成一个正方形。乘 i 的效果每 4 次循环一次：i, −1, −i, 1, i, …`, 'good');
      else if (n === 3) api.insight(`${base} 一共乘了 i³ = −i：转了 270°。再乘一次会怎样？`);
      else if (n === 2) api.insight(`${base} 一共乘了 i² = −1：转了 180°，点跑到关于原点对称的位置 −z。<b>“转两次 90° = 掉头”</b>——这就是 i² = −1 的几何意义。`);
      else api.insight(`${base} 一般地 i(a + bi) = ai + bi² = −b + ai，即 (a, b) → (−b, a)：这正是<b>绕原点逆时针转 90°</b>，长度 |z| 不变。`);
    });
  }

  /* ---------- 模式 2：乘法 = 长度相乘、角度相加 */
  function cxMultiply(api) {
    const { g, C, store: S } = api;
    if (!S.mz) { S.mz = [1, 1]; S.mw = [0.5, 1]; S.sq = false; }
    const cs = g.coords({ xmin: -3.6, xmax: 3.6, ymin: -3.6, ymax: 3.6, pad: 12, equal: true });
    let drag = null;
    const sqT = api.toggle({ label: 'w = z（看 z 的平方）', value: S.sq, onChange: v => { S.sq = v; } });
    api.button('w = i', () => { S.sq = false; sqT.value = false; S.mw = [0, 1]; });
    api.note('把手吸附到 0.1 的网格上；|z|、|w| 最大 1.8。');

    const put = (p, key) => {
      let x = cs.fromX(p.x), y = cs.fromY(p.y);
      const r = Math.hypot(x, y);
      if (r > 1.8) { x *= 1.8 / r; y *= 1.8 / r; }
      S[key] = [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
    };
    api.pointer({
      down(p) {
        const dz = Math.hypot(p.x - cs.X(S.mz[0]), p.y - cs.Y(S.mz[1]));
        const dw = S.sq ? 1e9 : Math.hypot(p.x - cs.X(S.mw[0]), p.y - cs.Y(S.mw[1]));
        drag = dz < 22 && dz <= dw ? 'mz' : dw < 22 ? 'mw' : null;
        if (drag) put(p, drag);
      },
      move(p) {
        if (drag) { put(p, drag); api.setCursor('grabbing'); return; }
        const near = Math.hypot(p.x - cs.X(S.mz[0]), p.y - cs.Y(S.mz[1])) < 22 || (!S.sq && Math.hypot(p.x - cs.X(S.mw[0]), p.y - cs.Y(S.mw[1])) < 22);
        api.setCursor(near ? 'grab' : 'default');
      },
      up() { drag = null; }
    });

    api.frame(() => {
      const [a, b] = S.mz;
      const [c, d] = S.sq ? S.mz : S.mw;
      const px = a * c - b * d, py = a * d + b * c;
      const rz = Math.hypot(a, b), rw = Math.hypot(c, d), rp = Math.hypot(px, py);
      const dz = argDeg(a, b), dw = argDeg(c, d), dp = argDeg(px, py);
      const O = [cs.X(0), cs.Y(0)];
      const wName = S.sq ? 'z' : 'w', pName = S.sq ? 'z²' : 'z·w';
      g.clear();
      cplane(api, cs);
      g.circle(O[0], O[1], cs.sx, { stroke: C.faint, width: 1.2, dash: [4, 4] });
      // 角度弧
      if (rz > 1e-9) g.arc(O[0], O[1], 22, 0, api.rad(dz), { color: C.sky, width: 2 });
      if (rw > 1e-9 && !S.sq) g.arc(O[0], O[1], 31, 0, api.rad(dw), { color: C.rose, width: 2 });
      if (rp > 1e-9) g.arc(O[0], O[1], 42, 0, api.rad(dp), { color: C.amber, width: 2.4 });
      // 向量
      const tip = (x, y, col, label, wid) => {
        const P = [cs.X(x), cs.Y(y)], r = Math.hypot(x, y) || 1;
        g.arrow(O[0], O[1], P[0], P[1], { color: col, width: wid });
        g.text(label, P[0] + 15 * x / r, P[1] - 15 * y / r, { size: 13, color: col, weight: 800, align: 'center' });
        return P;
      };
      const PP = tip(px, py, C.amber, pName, 3.2);
      g.circle(PP[0], PP[1], 6, { fill: C.amber, stroke: '#0b1220', width: 1.5 });
      if (!S.sq) { const PW = tip(c, d, C.rose, 'w', 2.4); knob(g, PW[0], PW[1], C.rose, 8); }
      const PZ = tip(a, b, C.sky, 'z', 2.4);
      knob(g, PZ[0], PZ[1], C.sky, 8);

      const sum = dz + (S.sq ? dz : dw);
      api.readout([
        { k: 'z', v: cstr(a, b), c: C.sky },
        { k: S.sq ? 'w = z' : 'w', v: cstr(c, d), c: C.rose },
        { k: pName, v: cstr(px, py), c: C.amber },
        { k: `|z|·|${wName}| → |${pName}|`, v: `${F(rz, 2)} × ${F(rw, 2)} = ${F(rz * rw, 2)} → ${F(rp, 2)}`, c: C.emerald },
        { k: `arg z + arg ${wName} → arg(${pName})`, v: rz > 1e-9 && rw > 1e-9 ? `${F(dz, 1)}° + ${F(S.sq ? dz : dw, 1)}° = ${F(sum, 1)}°${sum >= 359.95 ? ` − 360° = ${F(sum - 360, 1)}°` : ''} → ${F(dp, 1)}°` : '—', c: C.violet }
      ]);

      const onPosReal = rp > 0.05 && Math.abs(py) < 0.02 * Math.max(1, rp) && px > 0;
      const bothPosReal = Math.abs(b) < 1e-9 && a > 0 && Math.abs(d) < 1e-9 && c > 0;
      if (rz < 1e-9 || rw < 1e-9) {
        api.insight('0 没有方向（辐角无定义）；任何数乘 0 都得 0。把把手拖离原点。', 'warn');
      } else if (S.sq && Math.hypot(px + 1, py) < 0.06) {
        api.complete('sq');
        api.insight(`z = ${cstr(a, b)}：z² = −1！长度 1² = 1，角度 2 × ${F(dz, 0)}° = ${F(2 * dz, 0)}°${2 * dz >= 360 ? ' ≡ 180°' : ''}，正好指向 −1。这正是虚数单位 <b>i</b> 的意义——实数里找不到平方为负的数，复平面上却有两个：±i。`, 'good');
      } else if (S.sq) {
        api.insight(`平方 = 自己乘自己：长度平方（${F(rz, 2)}² = ${F(rz * rz, 2)}），角度翻倍（2 × ${F(dz, 1)}° = ${F(2 * dz, 1)}°）。想让 z² = −1，需要长度为 1、角度翻倍后指向 180°——哪些点满足？`);
      } else if (onPosReal && !bothPosReal) {
        api.complete('real');
        api.insight(`积落在<b>正实轴</b>上：arg z + arg w = ${F(sum, 1)}°，是 360° 的整数倍，两个角度“抵消”了。例如 w 取 z 的<b>共轭</b> z̄ = a − bi 时，z·z̄ = a² + b² = |z|²，一定是正实数。`, 'good');
      } else if (Math.abs(c) < 1e-9 && Math.abs(d - 1) < 1e-9) {
        api.insight(`w = i：|w| = 1、arg w = 90° ⇒ 乘 i 只把 z 转 90°、长度不变——正是「乘 i = 旋转」里看到的现象。`);
      } else {
        api.insight(`乘法的几何意义：<b>长度相乘、角度相加</b>。|z|·|w| = ${F(rz, 2)} × ${F(rw, 2)} = ${F(rp, 2)} = |zw|；arg z + arg w = ${F(sum, 1)}°${sum >= 359.95 ? '（超过 360° 就绕回来）' : ''}。代数上 (a + bi)(c + di) = (ac − bd) + (ad + bc)i，结果恰好如此——这和三角函数的和角公式是同一件事。`);
      }
    });
  }

  /* ---------- 模式 3：欧拉公式 */
  function cxEuler(api) {
    const { g, C, store: S } = api;
    if (S.et == null) { S.et = 0.25; S.en = 0; }
    const cs = g.coords({ xmin: -1.45, xmax: 1.45, ymin: -1.45, ymax: 1.45, pad: 14, equal: true });
    const st = api.slider({ label: 'θ', min: 0, max: 2, step: 0.01, value: S.et, format: v => `${v.toFixed(2)}π（${Math.round(v * 180)}°）`, onInput: v => { S.et = v; } });
    api.slider({ label: '(1 + iθ/n)ⁿ 的 n', min: 0, max: 100, step: 1, value: S.en, format: v => (v ? String(v) : '关'), onInput: v => { S.en = v; } });
    api.button('θ = π/2', () => { S.et = 0.5; st.value = 0.5; });
    let drag = false;
    const setFrom = p => {
      const x = cs.fromX(p.x), y = cs.fromY(p.y);
      if (Math.hypot(x, y) < 0.12) return;
      let a = Math.atan2(y, x);
      if (a < 0) a += TAU;
      let t = Math.round(a / Math.PI * 100) / 100;
      const near = Math.round(t * 4) / 4;
      if (Math.abs(t - near) <= 0.03) t = near;
      if (t >= 2 || (t === 0 && S.et > 1.5)) t = 2;
      S.et = t; st.value = t;
    };
    api.pointer({
      down(p) { if (cs.inside(p.x, p.y)) { drag = true; setFrom(p); } },
      move(p) {
        const th = S.et * Math.PI;
        const near = Math.hypot(p.x - cs.X(Math.cos(th)), p.y - cs.Y(Math.sin(th))) < 18;
        api.setCursor(drag ? 'grabbing' : near ? 'grab' : 'default');
        if (drag) setFrom(p);
      },
      up() { drag = false; }
    });

    api.frame(() => {
      const t = S.et, th = t * Math.PI, c = Math.cos(th), s = Math.sin(th), n = S.en;
      const O = [cs.X(0), cs.Y(0)], P = [cs.X(c), cs.Y(s)];
      g.clear();
      cplane(api, cs, { step: 0.5, grid: 0.25 });
      g.circle(O[0], O[1], cs.sx, { stroke: C.muted, width: 1.6 });
      // (1 + iθ/n)^n 折线
      let qx = 1, qy = 0;
      if (n > 0) {
        const pts = [[cs.X(1), cs.Y(0)]];
        for (let k = 0; k < n; k++) {
          const nx = qx - qy * th / n, ny = qy + qx * th / n;
          qx = nx; qy = ny;
          pts.push([cs.X(qx), cs.Y(qy)]);
        }
        cs.clip(() => {
          g.polyline(pts, { color: C.emerald, width: 1.8 });
          pts.forEach(q => g.circle(q[0], q[1], 2.2, { fill: C.emerald }));
          g.circle(cs.X(qx), cs.Y(qy), 5, { fill: C.emerald, stroke: '#0b1220', width: 1.5 });
        });
      }
      if (t > 0) g.arc(O[0], O[1], cs.sx * 0.22, 0, th, { color: C.amber, width: 2 });
      g.text('θ', O[0] + cs.sx * 0.3 * Math.cos(th / 2), O[1] - cs.sx * 0.3 * Math.sin(th / 2), { size: 13, color: C.amber, weight: 800, align: 'center' });
      g.line(O[0], O[1], P[0], O[1], { color: C.sky, width: 4 });
      g.line(P[0], O[1], P[0], P[1], { color: C.rose, width: 4 });
      g.line(O[0], O[1], P[0], P[1], { color: C.amber, width: 2 });
      g.text('cos θ', (O[0] + P[0]) / 2, O[1] + (s >= 0 ? 14 : -14), { size: 11, color: C.sky, weight: 700, align: 'center' });
      if (Math.abs(s) > 0.12) g.text('sin θ', P[0] + (c >= 0 ? 8 : -8), (O[1] + P[1]) / 2, { size: 11, color: C.rose, weight: 700, align: c >= 0 ? 'left' : 'right' });
      knob(g, P[0], P[1], C.violet, 8);
      const isPi = Math.abs(t - 1) < 1e-9;
      g.text(isPi ? 'e^(iπ) = −1' : `e^(iθ) = ${cstr(c, s, 2)}`, P[0] + (c >= 0 ? 12 : -12), P[1] + (s >= 0 ? -16 : 16),
        { size: isPi ? 14 : 12, color: isPi ? C.amber : C.text, weight: isPi ? 800 : 600, mono: true, bg: C.panel, align: c >= 0 ? 'left' : 'right' });

      const items = [
        { k: 'θ', v: `${F(t, 2)}π = ${F(th, 3)} rad`, c: C.amber },
        { k: 'cos θ（实部）', v: F(c, 3), c: C.sky },
        { k: 'sin θ（虚部）', v: F(s, 3), c: C.rose },
        { k: 'e<sup>iθ</sup>', v: cstr(c, s, 3), c: C.violet }
      ];
      if (n > 0) items.push({ k: `(1 + iθ/${n})<sup>${n}</sup>`, v: cstr(qx, qy, 3), c: C.emerald });
      api.readout(items);

      if (isPi) {
        api.complete('euler');
        api.insight('e<sup>iπ</sup> = cos π + i·sin π = −1 + 0i = <b>−1</b>，移项得 <b>e<sup>iπ</sup> + 1 = 0</b>（欧拉恒等式）：一个式子把 e、i、π、1、0 五个最重要的常数连在了一起。', 'good');
      } else if (n > 0) {
        const err = Math.hypot(qx - c, qy - s);
        api.insight(`绿色折线是 (1 + iθ/n)ⁿ：从 1 出发，每一步都乘以 1 + iθ/n——相当于转一个约 θ/n 的小角度、长度只放大一丁点。n = ${n} 时终点离 e<sup>iθ</sup> 还差 ${F(err, 3)}，n 越大越接近。这就是欧拉公式的来历：e<sup>x</sup> = lim (1 + x/n)ⁿ，把 x 换成 iθ。`);
      } else if (Math.abs(t - 0.5) < 1e-9) {
        api.insight('e<sup>iπ/2</sup> = i：转 90° 正好到达 i——这和“乘 i = 逆时针转 90°”是同一件事。', 'good');
      } else if (t < 1e-9 || Math.abs(t - 2) < 1e-9) {
        api.insight('e<sup>0</sup> = e<sup>2πi</sup> = 1：转一整圈回到起点。');
      } else {
        api.insight('e<sup>iθ</sup> 就是单位圆上转过角度 θ（弧度）的那个点：实部 = cos θ，虚部 = sin θ，所以 |e<sup>iθ</sup>| = √(cos²θ + sin²θ) = 1。θ 增大，点就绕圆匀速转动——把 θ 拖到 π 看看会发生什么。');
      }
    });
  }

  defineLab('complex_numbers', {
    title: '复平面：乘 i 就是转 90°',
    intro: '实数里找不到平方为 −1 的数，于是数学家引入 <b>i（i² = −1）</b>。复数 z = a + bi 就是平面上的点 (a, b)；神奇的是，复数的乘法有清楚的几何意义：<b>长度相乘、角度相加</b>——乘 i 恰好是逆时针转 90°。',
    modes: [
      { id: 'rotate', label: '乘 i = 旋转' },
      { id: 'multiply', label: '乘法几何' },
      { id: 'euler', label: '欧拉公式' }
    ],
    steps: {
      rotate: [
        '拖动（或点击）平面放置 <b style="color:#38bdf8">z</b>',
        '连续点「× i」：每次都绕原点逆时针转 90°，留下 z、iz、−z、−iz 的轨迹',
        '对照下方的代数式：i(a + bi) = −b + ai，坐标 (a, b) 变成 (−b, a)'
      ],
      multiply: [
        '拖动 <b style="color:#38bdf8">z</b> 和 <b style="color:#fb7185">w</b>，观察乘积 <b style="color:#fbbf24">z·w</b>',
        '三段弧分别是三个角度：<b style="color:#38bdf8">arg z</b> + <b style="color:#fb7185">arg w</b> = <b style="color:#fbbf24">arg(zw)</b>',
        '打开「w = z」看平方：角度翻倍、长度平方——找出平方等于 −1 的点'
      ],
      euler: [
        '拖动 θ 滑块或圆上的<b style="color:#a78bfa">紫色点</b>，点 e<sup>iθ</sup> 在单位圆上转动',
        '<b style="color:#38bdf8">蓝色</b> = cos θ（实部），<b style="color:#fb7185">红色</b> = sin θ（虚部）',
        '把 n 调大，<b style="color:#34d399">绿色折线</b> (1 + iθ/n)ⁿ 会越来越贴近 e<sup>iθ</sup>'
      ]
    },
    missions: [
      { id: 'i4', text: '在「乘 i = 旋转」里连续乘 4 次 i，回到起点' },
      { id: 'sq', text: '在「乘法几何」里打开 w = z，找到一个平方等于 −1 的数' },
      { id: 'real', text: '拖动 z、w，让乘积 z·w 落在正实轴上（z、w 不能都在正实轴上）' },
      { id: 'euler', text: '在「欧拉公式」里把 θ 调到 π，看到 e<sup>iπ</sup> = −1' }
    ],
    setup(api) {
      if (api.mode === 'multiply') return cxMultiply(api);
      if (api.mode === 'euler') return cxEuler(api);
      return cxRotate(api);
    }
  });

  /* =====================================================================
   * 4. 素数与基本常数
   * =================================================================== */
  const PCOL = { 2: '#38bdf8', 3: '#34d399', 5: '#a78bfa', 7: '#fb923c' };
  const spf = n => { for (let p = 2; p * p <= n; p++) if (n % p === 0) return p; return n; };
  function factorize(n) {
    const f = [];
    let m = n;
    for (let p = 2; p * p <= m; p++) {
      let e = 0;
      while (m % p === 0) { m /= p; e++; }
      if (e) f.push([p, e]);
    }
    if (m > 1) f.push([m, 1]);
    return f;
  }
  const divisorsOf = n => { const d = []; for (let k = 1; k <= n; k++) if (n % k === 0) d.push(k); return d; };
  function divInfo(n) {
    const ds = divisorsOf(n);
    const kind = n === 1
      ? '1 只有 1 个因数，它<b>既不是素数也不是合数</b>（这样规定，“唯一分解”才真的唯一：不然 6 = 2×3 = 1×2×3 = 1×1×2×3 …）。'
      : ds.length === 2 ? '恰好 2 个因数（1 和它自己）⇒ <b>素数</b>。'
        : `有 ${ds.length} 个因数 ⇒ <b>合数</b>，最小的素因数是 ${ds[1]}。`;
    return `<b>${n}</b> 的因数：${ds.join(', ')}。${kind}`;
  }

  /* ---------- 模式 1：埃拉托斯特尼筛法 */
  function primeSieve(api) {
    const { g, C, W, H, store: S } = api;
    const fresh = () => { const st = new Array(101).fill(0); st[1] = 3; return { st, by: new Array(101).fill(0), p: 1, cur: 0, primes: [], pend: [], ptype: null, fresh: 0, done: false }; };
    if (!S.sv) S.sv = fresh();
    const narrow = W < 520;
    const fl = flasher();
    let anim = null, auto = false, autoWait = 0, now = 0, sel = null, hint = null;
    const hits = {};

    api.button('下一步 ▶', step, { primary: true });
    api.toggle({ label: '自动播放', value: false, onChange: v => { auto = v; autoWait = 0.2; } });
    api.button('重置', () => { S.sv = fresh(); anim = null; sel = null; hint = null; fl.clear(); });

    function apply(n) {
      const V = S.sv;
      if (V.ptype === 'final') { V.st[n] = 1; V.primes.push(n); return; }
      hits[n] = { t: now, again: V.st[n] === 2 };
      if (V.st[n] === 0) { V.st[n] = 2; V.by[n] = V.cur; V.fresh++; }
    }
    function endPhase() {
      const V = S.sv;
      anim = null;
      autoWait = 0.6;
      if (V.ptype === 'final') V.done = true;
    }
    function flush() {
      const V = S.sv;
      if (!V.pend.length) return;
      while (V.pend.length) apply(V.pend.shift());
      endPhase();
    }
    flush();   // 切换模式时若有未完成的一轮，直接补完
    function step() {
      const V = S.sv;
      flush();
      if (V.done) { fl.set('筛法已经完成：100 以内共有 25 个素数。点「重置」可以再来一遍。', 'info', 3); return; }
      let p = V.p + 1;
      while (p <= 100 && V.st[p] !== 0) p++;
      if (p > 100 || p * p > 100) {
        V.ptype = 'final';
        V.cur = p;
        V.p = p;
        V.pend = [];
        for (let n = 2; n <= 100; n++) if (V.st[n] === 0) V.pend.push(n);
        anim = { rate: 0.045, acc: 0 };
        return;
      }
      V.st[p] = 1; V.primes.push(p); V.p = p; V.cur = p; V.ptype = 'cross'; V.fresh = 0;
      V.pend = [];
      for (let m = p * p; m <= 100; m += p) V.pend.push(m);
      anim = { rate: Math.min(0.09, 1.6 / V.pend.length), acc: 0 };
      const small = [];
      for (let m = 2 * p; m < p * p; m += p) small.push(m);
      hint = { p, list: small, t0: now };
    }

    const gridMax = narrow ? W - 16 : Math.min(W * 0.56, H - 14);
    const cell = Math.floor(Math.min(gridMax, H - 14) / 10);
    const gx0 = narrow ? Math.round((W - cell * 10) / 2) : 12;
    const gy0 = Math.round((H - cell * 10) / 2);
    const cellAt = (x, y) => {
      const c = Math.floor((x - gx0) / cell), r = Math.floor((y - gy0) / cell);
      return c >= 0 && c < 10 && r >= 0 && r < 10 ? r * 10 + c + 1 : 0;
    };
    const cellXY = n => [gx0 + ((n - 1) % 10) * cell, gy0 + Math.floor((n - 1) / 10) * cell];
    api.pointer({
      down(p) {
        const n = cellAt(p.x, p.y);
        if (!n) { sel = null; return; }
        sel = sel === n ? null : n;
        if (sel) fl.set(divInfo(n), 'info', 7); else fl.clear();
      },
      move(p) { api.setCursor(cellAt(p.x, p.y) ? 'pointer' : 'default'); }
    });

    api.frame(dt => {
      fl.tick(dt);
      now += dt;
      const V = S.sv;
      if (anim) {
        anim.acc += dt;
        while (anim.acc >= anim.rate && V.pend.length) { anim.acc -= anim.rate; apply(V.pend.shift()); }
        if (!V.pend.length) endPhase();
      } else if (auto && !V.done) {
        autoWait -= dt;
        if (autoWait <= 0) step();
      }
      if (V.done && V.primes.length === 25) api.complete('sieve');

      g.clear();
      const selDivs = sel ? divisorsOf(sel) : [];
      for (let n = 1; n <= 100; n++) {
        const [x, y] = cellXY(n), cx = x + cell / 2, cy = y + cell / 2, s = V.st[n];
        let fill = '#111a2e', stroke = 'rgba(148,163,184,0.18)', tc = C.text, tw = 600, col = null;
        if (s === 3) { fill = 'rgba(100,116,139,0.10)'; tc = C.dim; }
        else if (s === 1) { fill = api.alpha(C.amber, 0.22); stroke = C.amber; tc = C.amber; tw = 800; }
        else if (s === 2) { col = PCOL[V.by[n]] || C.muted; fill = api.alpha(col, 0.10); stroke = api.alpha(col, 0.3); tc = api.alpha(col, 0.55); }
        g.rect(x + 1.5, y + 1.5, cell - 3, cell - 3, { radius: 5, fill, stroke, width: 1 });
        g.text(String(n), cx, cy, { size: cell >= 32 ? 12 : 11, color: tc, weight: tw, align: 'center', mono: true });
        if (col) g.line(x + 6, y + cell - 6, x + cell - 6, y + 6, { color: col, width: 1.5, alpha: 0.75 });
        const h = hits[n];
        if (h && now - h.t < 0.6) {
          const a = 1 - (now - h.t) / 0.6;
          g.rect(x + 1, y + 1, cell - 2, cell - 2, { radius: 6, stroke: h.again ? '#ffffff' : (PCOL[V.cur] || C.text), width: 2.5, alpha: a });
        }
      }
      if (hint && now - hint.t0 < 2.4 && hint.p === V.cur) {
        const a = Math.min(1, (2.4 - (now - hint.t0)) / 0.6);
        hint.list.forEach(m => { const [x, y] = cellXY(m); g.rect(x + 2, y + 2, cell - 4, cell - 4, { radius: 5, stroke: PCOL[hint.p] || C.text, width: 1.8, dash: [3, 3], alpha: a }); });
      }
      if (V.cur && V.ptype === 'cross' && V.cur <= 100) {
        const [x, y] = cellXY(V.cur);
        g.rect(x, y, cell, cell, { radius: 7, stroke: '#ffffff', width: 2.5, alpha: anim ? 1 : 0.6 });
      }
      if (sel) {
        selDivs.forEach(dv => { const [x, y] = cellXY(dv); g.rect(x + 1, y + 1, cell - 2, cell - 2, { radius: 6, stroke: C.emerald, width: 2, dash: dv === sel ? [] : [4, 3] }); });
      }

      // 右侧面板（宽屏）
      if (!narrow) {
        const px = gx0 + cell * 10 + 22, pw = W - px - 12;
        let y = gy0 + 10;
        g.text('筛法进度', px, y, { size: 14, weight: 800, color: C.text });
        y += 26;
        if (V.cur && V.ptype === 'cross') {
          g.text(`当前素数 p = ${V.cur}`, px, y, { size: 12, color: C.amber, weight: 700 });
          y += 18;
          g.text(`从 p² = ${V.cur * V.cur} 开始划掉 ${V.cur} 的倍数`, px, y, { size: 11, color: C.muted });
          y += 24;
        } else if (V.ptype === 'final') {
          g.text('11² = 121 > 100，可以停了', px, y, { size: 12, color: C.amber, weight: 700 });
          y += 18;
          g.text('剩下没被划掉的全是素数', px, y, { size: 11, color: C.muted });
          y += 24;
        }
        [2, 3, 5, 7].forEach(p => {
          if (V.primes.indexOf(p) < 0) return;
          let cnt = 0;
          for (let n = 1; n <= 100; n++) if (V.st[n] === 2 && V.by[n] === p) cnt++;
          g.rect(px, y - 6, 12, 12, { radius: 3, fill: api.alpha(PCOL[p], 0.35), stroke: PCOL[p], width: 1 });
          g.text(`被 ${p} 划掉：${cnt} 个`, px + 18, y, { size: 11, color: PCOL[p] });
          y += 18;
        });
        y += 6;
        g.text(`已确认素数：${V.primes.length} 个`, px, y, { size: 12, color: C.amber, weight: 700 });
        y += 18;
        let line = '';
        const lines = [];
        V.primes.forEach((p, i) => {
          const tok = String(p) + (i < V.primes.length - 1 ? ', ' : '');
          if (g.measure(line + tok, { size: 11, mono: true }) > pw && line) { lines.push(line); line = ''; }
          line += tok;
        });
        if (line) lines.push(line);
        lines.forEach(l => { if (y < H - 30) { g.text(l, px, y, { size: 11, color: C.amber, mono: true }); y += 16; } });
        g.text('灰色的 1：既不是素数也不是合数', px, H - 14, { size: 10, color: C.dim });
      }

      let crossed = 0, unknown = 0;
      for (let n = 2; n <= 100; n++) { if (V.st[n] === 2) crossed++; else if (V.st[n] === 0) unknown++; }
      api.readout([
        { k: '当前素数 p', v: V.cur && V.ptype === 'cross' ? String(V.cur) : '—', c: C.amber },
        { k: '已确认素数', v: `${V.primes.length} 个`, c: C.amber },
        { k: '已划掉（合数）', v: `${crossed} 个`, c: C.sky },
        { k: '还没判定', v: `${unknown} 个`, c: C.muted }
      ]);

      const m = fl.get();
      if (m) { api.insight(m.html, m.tone); return; }
      if (V.done) {
        api.insight('下一个候选是 11，可 11² = 121 > 100：100 以内的合数 n 一定有一个 ≤ √n ≤ 10 的素因数，早被 2、3、5、7 划掉了。所以剩下的<b>全部是素数</b>——100 以内一共 <b>25</b> 个。点任意一个数，看看它的因数。', 'good');
      } else if (V.ptype === 'final') {
        api.insight('11² = 121 > 100，筛子可以停了：剩下没被划掉的数<b>全部是素数</b>！');
      } else if (V.cur) {
        const p = V.cur;
        const why = p === 2 ? '从 2² = 4 开始，划掉所有偶数。'
          : `从 <b>${p}² = ${p * p}</b> 开始：更小的倍数 2×${p}, …, ${p - 1}×${p} 都含有比 ${p} 小的因数，早就被划掉了（看闪烁的虚线框）；白框闪一下表示“这个数之前已经被划过”。`;
        api.insight(`<b>${p}</b> 没有被任何更小的素数划掉 ⇒ 它是素数。划掉 ${p} 的倍数时${why}${anim ? '' : ` 这一轮新划掉 ${V.fresh} 个。点「下一步」。`}`);
      } else {
        api.insight('埃拉托斯特尼筛法：从 2 开始，每遇到一个还没被划掉的数，它就是素数，再把它的倍数全部划掉。点「下一步」开始。注意 <b>1 既不是素数也不是合数</b>。');
      }
    });
  }

  /* ---------- 模式 2：因数分解树 */
  function primeFactor(api) {
    const { g, C, W, H, store: S } = api;
    if (S.fn == null) { S.fn = 60; S.rnd = false; }
    const narrow = W < 520;
    let tree = null, lay = null, grow = 0, info = null;
    const sn = api.slider({ label: 'n', min: 2, max: 500, step: 1, value: S.fn, onInput: v => set(v) });
    api.button('−1', () => set(S.fn - 1));
    api.button('+1', () => set(S.fn + 1));
    api.button('🎲 随机换一种拆法', () => { S.rnd = true; rebuild(); }, { primary: true });
    api.button('按最小素因数拆', () => { S.rnd = false; rebuild(); });

    function set(v) { v = clamp(Math.round(v), 2, 500); S.fn = v; sn.value = v; rebuild(); }
    function build(n) {
      if (S.rnd) {
        const ds = divisorsOf(n).filter(d => d > 1 && d < n);
        if (!ds.length) return { v: n };
        const d = ds[api.randInt(0, ds.length - 1)], e = n / d;
        return { v: n, kids: [build(Math.min(d, e)), build(Math.max(d, e))] };
      }
      const p = spf(n);
      return p === n ? { v: n } : { v: n, kids: [{ v: p }, build(n / p)] };
    }
    function rebuild() {
      const n = S.fn;
      tree = build(n);
      let slot = 0, maxD = 0;
      (function walk(nd, d) {
        nd.d = d;
        maxD = Math.max(maxD, d);
        if (!nd.kids) { nd.s = slot++; return; }
        nd.kids.forEach(k => walk(k, d + 1));
        nd.s = (nd.kids[0].s + nd.kids[1].s) / 2;
      })(tree, 0);
      lay = { leaves: slot, maxD };
      const f = factorize(n), divs = divisorsOf(n);
      info = { n, f, divs, prime: f.length === 1 && f[0][1] === 1 };
      grow = 0;
    }
    rebuild();

    api.frame(dt => {
      grow = Math.min(lay.maxD + 1, grow + dt * 5);
      const { n, f, divs, prime } = info;
      g.clear();
      // 顶部：标准分解
      const segs = [[`${n} = `, C.text, true]];
      if (prime) segs.push([String(n), C.amber, true], ['（素数）', C.amber]);
      else f.forEach(([p, e], i) => { if (i) segs.push([' × ', C.text]); segs.push([p + (e > 1 ? sup(e) : ''), C.amber, true]); });
      rich(g, segs, 14, 20, { size: narrow ? 16 : 19, mono: true });
      const cntExpr = f.map(([, e]) => `(${e}+1)`).join('');
      g.text(prime ? `因数只有 1 和 ${n}，共 2 个` : `因数个数 = ${cntExpr} = ${divs.length}`, 14, 46, { size: 12, color: C.emerald });

      // 分解树
      const tx0 = 10, tx1 = narrow ? W - 10 : W * 0.6, ty0 = 66;
      const sw = Math.min(60, (tx1 - tx0) / lay.leaves);
      const ox = (tx0 + tx1) / 2 - sw * lay.leaves / 2;
      const dy = lay.maxD ? Math.min(50, (H - 16 - ty0 - 28) / lay.maxD) : 0;
      const r = Math.max(9, Math.min(16, sw * 0.42, dy ? dy * 0.44 : 16));
      const pos = nd => [ox + (nd.s + 0.5) * sw, ty0 + r + nd.d * dy];
      (function edges(nd) {
        if (!nd.kids) return;
        const [x, y] = pos(nd);
        nd.kids.forEach(k => {
          if (k.d <= grow) {
            const [kx, ky] = pos(k), a = clamp(grow - k.d + 1, 0, 1);
            g.line(x, y, lerp(x, kx, a), lerp(y, ky, a), { color: C.muted, width: 1.5 });
          }
          edges(k);
        });
      })(tree);
      (function nodes(nd) {
        const a = clamp(grow - nd.d + 1, 0, 1);
        if (a > 0) {
          const [x, y] = pos(nd), leaf = !nd.kids;
          g.circle(x, y, r, { fill: leaf ? api.alpha(C.amber, 0.22) : '#1e293b', stroke: leaf ? C.amber : C.muted, width: leaf ? 2 : 1.4, alpha: a });
          g.text(String(nd.v), x, y + 0.5, { size: r >= 14 ? 12 : 10, color: leaf ? C.amber : C.text, weight: 700, align: 'center', mono: true, alpha: a });
        }
        if (nd.kids) nd.kids.forEach(nodes);
      })(tree);

      // 右侧：全部因数（宽屏）
      if (!narrow) {
        const px = W * 0.63, pw = W - px - 12;
        let x = px, y = ty0 + 8;
        g.text(`全部因数（${divs.length} 个）`, px, y, { size: 13, weight: 800, color: C.emerald });
        y += 26;
        divs.forEach(dv => {
          const w = g.measure(String(dv), { size: 11, mono: true }) + 14;
          if (x + w > px + pw) { x = px; y += 24; }
          if (y < H - 10) {
            const edge = dv === 1 || dv === n;
            g.rect(x, y - 10, w, 20, { radius: 6, fill: api.alpha(C.emerald, edge ? 0.06 : 0.14), stroke: api.alpha(C.emerald, edge ? 0.4 : 0.8), width: 1 });
            g.text(String(dv), x + w / 2, y, { size: 11, color: edge ? C.muted : C.emerald, mono: true, align: 'center', weight: 700 });
          }
          x += w + 5;
        });
      }

      api.readout([
        { k: 'n', v: String(n), c: C.text },
        { k: '素因数分解', v: prime ? `${n}（素数）` : f.map(([p, e]) => p + (e > 1 ? sup(e) : '')).join(' × '), c: C.amber },
        { k: '因数个数', v: String(divs.length), c: C.emerald },
        { k: '类型', v: prime ? '素数' : '合数', c: C.violet }
      ]);

      if (prime && n > 100) api.complete('big');
      if (divs.length === 3) api.complete('d3');
      if (divs.length === 12 && n !== 60) api.complete('d12');

      const listTxt = narrow ? `全部因数：${divs.join(', ')}。` : '';
      if (prime) {
        api.insight(`${n} 是素数：除了 1 和它自己，没有别的因数，分解树只有一个节点——素数就是不能再拆的“原子”。${n > 100 ? '（大于 100 的素数也有无穷多个：欧几里得早就证明了素数有无穷多个。）' : ''}`, 'good');
        return;
      }
      const L = ['a', 'b', 'c', 'd'];
      const form = f.map(([p], i) => `${p}<sup>${L[i]}</sup>`).join(' × ');
      const choose = f.map(([, e], i) => `${L[i]} 可取 0~${e}（${e + 1} 种）`).join('、');
      const countTxt = `因数个数：每个因数都形如 ${form}，其中 ${choose}，各自独立选择 ⇒ ${f.map(([, e]) => e + 1).join(' × ')} = ${divs.length} 个。`;
      const str = f.map(([p, e]) => p + (e > 1 ? sup(e) : '')).join(' × ');
      if (divs.length === 3) {
        api.insight(`${n} 恰好有 3 个因数：${divs.join('、')}。只有<b>素数的平方</b>才会这样——因数个数 = (e+1) 的乘积 = 3，只能是一个素数的 2 次方。`, 'good');
      } else if (divs.length === 12 && n !== 60) {
        api.insight(`${n} 恰好有 <b>12</b> 个因数！${countTxt}${listTxt}`, 'good');
      } else {
        const base = S.rnd
          ? `换了一种拆法：树的形状变了，但叶子上的素数仍然是 <b>${str}</b>——这就是<b>算术基本定理</b>：每个大于 1 的整数分解成素数乘积的方式是<b>唯一</b>的（不计顺序）。`
          : `每一步拆出最小的素因数，直到所有叶子都是素数（黄色）。点「随机换一种拆法」：树的形状会变，但叶子上的素数永远是 ${str}——这就是<b>算术基本定理</b>（唯一分解）。`;
        api.insight(`${base} ${countTxt}${listTxt}`);
      }
    });
  }

  defineLab('primes_constants', {
    title: '素数筛子 · 因数分解树',
    intro: '素数是大于 1、只能被 1 和自身整除的数（<b>1 不是素数</b>）。每个大于 1 的整数都能<b>唯一地</b>拆成素数的乘积，比如 60 = 2² × 3 × 5——素数就像组成整数的“原子”。',
    modes: [
      { id: 'sieve', label: '埃氏筛法' },
      { id: 'factor', label: '因数分解树' }
    ],
    steps: {
      sieve: [
        '点「下一步」：取下一个没被划掉的数 p（它就是素数），划掉它的倍数',
        '每个合数的颜色 = 第一个划掉它的素数，也就是它<b>最小的素因数</b>',
        '注意每轮都从 p² 开始划；筛完 7 后剩下的全是素数',
        '随时点击任意一个数，查看它的全部因数'
      ],
      factor: [
        '拖动 n 滑块（或点 −1 / +1），看 n 被拆成一棵因数树',
        '<b style="color:#fbbf24">黄色叶子</b>是素数；顶部是标准分解式',
        '点「随机换一种拆法」：树形会变，叶子上的素数不变',
        '对照<b style="color:#34d399">因数个数</b>公式：(指数 + 1) 连乘'
      ]
    },
    missions: [
      { id: 'sieve', text: '用筛法筛完 1~100，数出一共 25 个素数' },
      { id: 'd3', text: '在「因数分解树」里找一个<b>恰好有 3 个因数</b>的数' },
      { id: 'd12', text: '找一个恰好有 12 个因数的数（60 就是一个，再找一个别的！）' },
      { id: 'big', text: '找到一个大于 100 的素数' }
    ],
    setup(api) {
      if (api.mode === 'factor') return primeFactor(api);
      return primeSieve(api);
    }
  });

  /* =====================================================================
   * 5. 代数学与方程
   * =================================================================== */
  function eqSide(a, b) {
    const parts = [];
    if (a) parts.push((a === 1 ? '' : a) + 'x');
    if (b || !a) parts.push(String(b));
    return parts.join(' + ');
  }
  const eqStr = E => `${eqSide(E.a, E.b)} = ${eqSide(E.c, E.d)}`;

  /* ---------- 模式 1：天平解方程 */
  function algBalance(api) {
    const { g, C, W, H, store: S } = api;
    const mkEq = (a, b, c, d) => ({ a, b, c, d, x: (d - b) / (a - c), o: { a, b, c, d }, two: c > 0, chain: [{ type: 'start', eq: eqStr({ a, b, c, d }) }], solved: false });
    if (!S.eq) { S.eq = mkEq(3, 2, 0, 14); S.guess = 0; }
    const narrow = W < 520;
    const fl = flasher();
    let tilt = 0, cheat = 0, byHand = false, divLabel = '';

    const gs = api.slider({ label: '猜 <b style="color:#38bdf8">x</b> =', min: 0, max: 12, step: 1, value: S.guess, onInput: v => { S.guess = v; byHand = true; } });
    api.button('两边各拿走 1 个砝码', opW, { primary: true });
    api.button('两边各拿走 1 个 x', opX);
    const divBtn = api.button('两边同时 ÷ k', opDiv);
    api.button('✗ 只拿左边 1 个砝码', () => {
      if (S.eq.b < 1) { fl.set('左边已经没有砝码了。', 'warn', 3); return; }
      cheat = 2.2;
    });
    api.button('换一道题', newEq);

    function newEq() {
      const wantTwo = !S.eq.two || Math.random() < 0.5;
      let E = null;
      for (let tries = 0; tries < 300 && !E; tries++) {
        const x = api.randInt(1, 6), a = api.randInt(2, 5), c = wantTwo ? api.randInt(1, a - 1) : 0;
        const b = api.randInt(wantTwo ? 0 : 1, 8), d = (a - c) * x + b;
        if (d >= 1 && d <= 20) E = mkEq(a, b, c, d);
      }
      S.eq = E || mkEq(2, 1, 0, 7);
      S.guess = 0; gs.value = 0; byHand = false;
      cheat = 0;
      fl.set(`新题目：<b>${eqStr(S.eq)}</b>。${S.eq.two ? '这次<b>两边都有 x</b>，先想办法让 x 只留在一边。' : ''}`, 'info', 4);
    }
    function record(type, k) {
      const E = S.eq, last = E.chain[E.chain.length - 1], eq = eqStr(E);
      if ((type === 'w' || type === 'x') && last.type === type) { last.k++; last.eq = eq; last.lab = type === 'w' ? `−${last.k}` : `−${last.k}x`; }
      else E.chain.push({ type, k: type === 'div' ? k : 1, eq, lab: type === 'w' ? '−1' : type === 'x' ? '−x' : `÷${k}` });
      if (E.a === 1 && E.b === 0 && E.c === 0) {
        E.solved = true;
        S.guess = E.d; gs.value = E.d; byHand = false;   // 把解代回天平：自动放平
        api.complete('solve');
        if (E.two) api.complete('two');
      }
    }
    const solvedNote = () => fl.set(`已经解出 x = ${S.eq.d} 了。点「换一道题」再来一道。`, 'info', 3);
    function opW() {
      const E = S.eq;
      if (E.solved) return solvedNote();
      if (E.b < 1 || E.d < 1) {
        fl.set(E.b < 1 && E.d < 1 ? '两边都没有砝码了。' : `${E.b < 1 ? '左' : '右'}边已经没有砝码，不能“两边各拿走 1 个”——只动一边，天平就不平衡了。`, 'warn');
        return;
      }
      E.b--; E.d--;
      record('w');
      if (!E.solved) fl.set('两边同时拿走 1 个砝码：两边减少的重量一样，原来相等的仍然相等——<b>等式两边同时减去同一个数，等式仍成立</b>。', 'info', 4);
    }
    function opX() {
      const E = S.eq;
      if (E.solved) return solvedNote();
      if (E.a < 1 || E.c < 1) { fl.set(`${E.c < 1 ? '右' : '左'}边没有 x 盒，不能“两边各拿走 1 个 x”。`, 'warn'); return; }
      E.a--; E.c--;
      record('x');
      fl.set('两边同时拿走 1 个 x 盒：两边都少了同样的重量 x，仍然相等。x 盒正在被“集中”到一边。', 'info', 4);
    }
    function opDiv() {
      const E = S.eq;
      if (E.solved) return solvedNote();
      if (E.c === 0 && E.b === 0 && E.a >= 2 && E.d % E.a === 0) {
        const k = E.a, d0 = E.d;
        E.a = 1; E.d = d0 / k;
        record('div', k);
        fl.set(`左边 ${k} 个 x 盒和右边 ${d0} 个砝码一样重 ⇒ 把两边都平均分成 ${k} 份：1 个 x 盒 = ${d0 / k} 个砝码（<b>两边同时除以 ${k}</b>，k ≠ 0）。`, 'good', 5);
      } else {
        fl.set(`还不能除：要先让<b>一边只剩 x 盒、另一边只剩砝码</b>（现在是 ${eqStr(E)}）。${E.c > 0 ? '先两边各拿走 x 盒。' : '先两边各拿走砝码。'}`, 'warn');
      }
    }

    function pile(cx, baseY, nBox, nW, pw) {
      const bs = Math.min(24, (pw - 10) / 5.5), ws = Math.min(12, (pw - 10) / 10.5);
      let y = baseY;
      if (nBox) {
        const tw = nBox * (bs + 3) - 3;
        let x = cx - tw / 2;
        for (let k = 0; k < nBox; k++) {
          g.rect(x, y - bs, bs, bs, { radius: 3, fill: api.alpha(C.sky, 0.25), stroke: C.sky, width: 1.5 });
          g.text('x', x + bs / 2, y - bs / 2, { size: bs > 18 ? 13 : 11, color: C.sky, weight: 800, align: 'center' });
          x += bs + 3;
        }
        y -= bs + 3;
      }
      let left = nW;
      while (left > 0) {
        const k = Math.min(10, left), tw = k * (ws + 2) - 2;
        let x = cx - tw / 2;
        for (let i = 0; i < k; i++) { g.rect(x, y - ws, ws, ws, { radius: 2, fill: C.amber, stroke: '#0b1220', width: 1 }); x += ws + 2; }
        y -= ws + 2;
        left -= k;
      }
    }
    const sideSegs = (a, b) => {
      const s = [];
      if (a) s.push([(a === 1 ? '' : a) + 'x', C.sky, true]);
      if (b || !a) { if (a) s.push([' + ', C.text]); s.push([String(b), C.amber, true]); }
      return s;
    };
    const valExpr = (a, b, x) => {
      const p = [];
      if (a) p.push(a === 1 ? String(x) : `${a}×${x}`);
      if (b || !a) p.push(String(b));
      return p.join(' + ');
    };

    api.frame(dt => {
      fl.tick(dt);
      if (cheat > 0) cheat = Math.max(0, cheat - dt);
      const E = S.eq, gx = S.guess;
      const bL = Math.max(0, E.b - (cheat > 0 ? 1 : 0));
      const Lw = E.a * gx + bL, Rw = E.c * gx + E.d;
      const Lb = Math.min(W * 0.28, 230), pw = Math.min(W * 0.38, 250);
      const maxT = Math.min(0.22, Math.asin(30 / Lb));
      const target = maxT * Math.tanh((Lw - Rw) / 4);
      tilt += (target - tilt) * Math.min(1, dt * 5);
      const dl = E.c === 0 && E.b === 0 && E.a >= 2 ? `两边同时 ÷ ${E.a}` : '两边同时 ÷ k';
      if (dl !== divLabel) { divLabel = dl; divBtn.label = dl; }

      g.clear();
      // 步骤链
      const chainSegs = [];
      E.chain.forEach((s, i) => {
        if (i) chainSegs.push([`  ${s.lab}→  `, C.violet]);
        chainSegs.push([s.eq, i === E.chain.length - 1 ? C.text : C.muted]);
      });
      let from = 0;
      const wOf = arr => arr.reduce((s, q) => s + g.measure(q[0], { size: 11, mono: true }), 0);
      while (from < chainSegs.length - 1 && wOf(chainSegs.slice(from)) > W - 40) from += 2;
      rich(g, (from ? [['… ', C.dim]] : []).concat(chainSegs.slice(from)), 14, 14, { size: 11, mono: true, weight: 500 });
      // 当前方程
      rich(g, sideSegs(E.a, E.b).concat([[' = ', C.text]], sideSegs(E.c, E.d)), W / 2, 40, { size: narrow ? 18 : 21, align: 'center', mono: true });

      // 天平
      const cx = W / 2, py = Math.round(H * 0.45);
      const ca = Math.cos(tilt), sa = Math.sin(tilt);
      const LE = [cx - Lb * ca, py + Lb * sa], RE = [cx + Lb * ca, py - Lb * sa];
      g.poly([[cx, py], [cx - 22, H - 16], [cx + 22, H - 16]], { fill: '#1e293b', stroke: C.faint, width: 1.5 });
      g.rect(cx - 60, H - 18, 120, 8, { radius: 4, fill: '#334155' });
      g.line(LE[0], LE[1], RE[0], RE[1], { color: '#cbd5e1', width: 5 });
      g.circle(cx, py, 6, { fill: '#e2e8f0', stroke: '#0b1220', width: 2 });
      // 指针
      g.line(cx, py, cx + 40 * Math.sin(-tilt), py - 40 * Math.cos(tilt), { color: Math.abs(Lw - Rw) < 1e-9 ? C.emerald : C.rose, width: 2.5 });
      [[LE, E.a, bL, Lw, valExpr(E.a, bL, gx)], [RE, E.c, E.d, Rw, valExpr(E.c, E.d, gx)]].forEach(([P, nb, nw, tot, ex]) => {
        const platY = P[1] - 12;
        g.line(P[0], P[1], P[0], platY, { color: '#94a3b8', width: 3 });
        g.rect(P[0] - pw / 2, platY - 5, pw, 6, { radius: 3, fill: '#94a3b8' });
        pile(P[0], platY - 5, nb, nw, pw);
        g.text(`${ex} = ${tot}`, P[0], P[1] + 18, { size: 11, color: C.muted, align: 'center', mono: true });
      });
      const bal = Math.abs(Lw - Rw) < 1e-9;
      g.text(`x 盒按 ${gx} 计：` + (bal ? `左 ${Lw} = 右 ${Rw}，平衡` : `左 ${Lw} ${Lw > Rw ? '>' : '<'} 右 ${Rw}`), W / 2, H - 36, { size: 12, color: bal ? C.emerald : C.rose, weight: 700, align: 'center', bg: C.panel });

      api.readout([
        { k: '方程', v: eqStr(E), c: C.text },
        { k: '猜 x', v: String(gx), c: C.sky },
        { k: '左边总重', v: String(Lw), c: C.amber },
        { k: '右边总重', v: String(Rw), c: C.amber },
        { k: '步骤数', v: String(E.chain.length - 1), c: C.violet }
      ]);

      if (bal && cheat <= 0 && byHand) api.complete('guess');
      if (cheat > 0) {
        api.insight('只从<b>左边</b>拿走 1 个砝码 → 天平立刻倾斜：等式两边必须做<b>同样的</b>操作，否则就不再相等。（2 秒后自动放回）', 'warn');
        return;
      }
      const m = fl.get();
      if (m) { api.insight(m.html, m.tone); return; }
      const o = E.o;
      if (E.solved) {
        const xs = E.d;
        api.insight(`解出来了：<b>x = ${xs}</b>。检验：代入原方程，左边 ${valExpr(o.a, o.b, xs)} = ${o.a * xs + o.b}，右边 ${valExpr(o.c, o.d, xs)} = ${o.c * xs + o.d}，相等 ✓。每一步都是“两边做同样的事”，所以等式始终成立。`, 'good');
      } else if (bal) {
        api.insight(`x = ${gx} 时左右都是 ${Lw}，天平平衡——${gx} 就是方程的解！不过“猜”只在答案简单时好用；用“两边同时”的操作，可以一步步<b>推</b>出答案。`, 'good');
      } else {
        api.insight(`x = ${gx} 时：左边 = ${valExpr(E.a, bL, gx)} = ${Lw}，右边 = ${valExpr(E.c, E.d, gx)} = ${Rw}，${Lw > Rw ? '左边重 ⇒ x 猜<b>大</b>了' : '右边重 ⇒ x 猜<b>小</b>了'}。也可以用“两边同时”的操作化简方程：目标是让一边只剩<b>一个 x 盒</b>、另一边只剩砝码。`);
      }
    });
  }

  /* ---------- 模式 2：二次方程与判别式 */
  function polyStr(a, b, c) {
    const terms = [];
    const add = (coef, sym) => {
      if (Math.abs(coef) < 1e-12) return;
      const mag = Math.abs(coef);
      terms.push([coef < 0 ? '−' : '+', (sym && Math.abs(mag - 1) < 1e-12) ? sym : T(mag, 3) + sym]);
    };
    add(a, 'x²'); add(b, 'x'); add(c, '');
    if (!terms.length) return '0';
    return terms.map(([s, body], i) => (i === 0 ? (s === '−' ? '−' : '') + body : ` ${s} ${body}`)).join('');
  }
  function algQuad(api) {
    const { g, C, W, store: S } = api;
    if (S.qa == null) { S.qa = 1; S.qb = -2; S.qc = -3; }
    const narrow = W < 520;
    const cs = g.coords({ xmin: -6, xmax: 6, ymin: -7, ymax: 7, pad: 16 });
    const fmt = v => T(v, 3);
    const sa = api.slider({ label: 'a', min: -3, max: 3, step: 0.5, value: S.qa, format: fmt, onInput: v => { S.qa = v; } });
    const sb = api.slider({ label: 'b', min: -6, max: 6, step: 0.5, value: S.qb, format: fmt, onInput: v => { S.qb = v; } });
    const sc = api.slider({ label: 'c', min: -6, max: 6, step: 0.5, value: S.qc, format: fmt, onInput: v => { S.qc = v; } });
    let drag = false;
    const vertex = () => { const a = S.qa, b = S.qb, c = S.qc; const h = -b / (2 * a); return [h, a * h * h + b * h + c]; };
    api.pointer({
      down(p) {
        if (!S.qa) return;
        const [h, k] = vertex();
        drag = Math.hypot(p.x - cs.X(h), p.y - cs.Y(k)) < 20;
      },
      move(p) {
        if (!drag) {
          const near = S.qa && (() => { const [h, k] = vertex(); return Math.hypot(p.x - cs.X(h), p.y - cs.Y(k)) < 20; })();
          api.setCursor(near ? 'grab' : 'default');
          return;
        }
        api.setCursor('grabbing');
        const a = S.qa;
        const h = Math.round(cs.fromX(p.x) * 2) / 2, k = Math.round(cs.fromY(p.y) * 2) / 2;
        const b = 0 - 2 * a * h, c = a * h * h + k;
        if (Math.abs(b) > 6 || Math.abs(c) > 6) return;
        S.qb = b; S.qc = c; sb.value = b; sc.value = c;
      },
      up() { drag = false; }
    });
    void sa;

    api.frame(() => {
      const a = S.qa, b = S.qb, c = S.qc;
      const D = b * b - 4 * a * c;
      const Dz = Math.abs(D) < 1e-9;
      g.clear();
      cs.grid(1);
      cs.axes({ xstep: 1, ystep: 2, xlabel: 'x', ylabel: 'y' });
      const f = x => a * x * x + b * x + c;
      let roots = [];
      if (a !== 0) {
        const h = -b / (2 * a), k = f(h);
        cs.line(h, cs.ymin, h, cs.ymax, { color: C.amber, width: 1, dash: [5, 5], alpha: 0.5 });
        cs.plot(f, { color: C.sky, width: 2.6 });
        if (Dz) roots = [h];
        else if (D > 0) { const s = Math.sqrt(D); roots = [(-b - s) / (2 * a), (-b + s) / (2 * a)].sort((p, q) => p - q); }
        roots.forEach((r, i) => {
          if (r < cs.xmin || r > cs.xmax) return;
          g.circle(cs.X(r), cs.Y(0), 6, { fill: C.emerald, stroke: '#0b1220', width: 1.5 });
          const lab = roots.length === 1 ? `x = ${T(r, 2)}` : `x${i ? '₂' : '₁'} = ${T(r, 2)}`;
          const below = roots.length === 2 && Math.abs(roots[1] - roots[0]) < 1.6 && i === 1 ? -1 : 1;
          const up = a > 0 ? 1 : -1;
          g.text(lab, cs.X(r), cs.Y(0) + up * below * 20, { size: 11, color: C.emerald, weight: 700, align: 'center', bg: C.panel });
        });
        if (h >= cs.xmin && h <= cs.xmax && k >= cs.ymin && k <= cs.ymax) {
          knob(g, cs.X(h), cs.Y(k), C.amber, 8);
          g.text(`顶点 (${T(h, 2)}, ${T(k, 2)})`, cs.X(h) + 12, cs.Y(k) + (a > 0 ? 16 : -16), { size: 11, color: C.amber, bg: C.panel });
        }
      } else {
        cs.plot(f, { color: C.sky, width: 2.6 });
        if (b !== 0) {
          const r = -c / b;
          roots = [r];
          if (r >= cs.xmin && r <= cs.xmax) g.circle(cs.X(r), cs.Y(0), 6, { fill: C.emerald, stroke: '#0b1220', width: 1.5 });
        }
      }
      // 公式框
      const P = v => (v < 0 ? `(${T(v, 3)})` : T(v, 3));
      const fs = narrow ? 11 : 12, bx = cs.left + 4;
      const L1 = `y = ${polyStr(a, b, c)}`;
      const L2 = a !== 0 ? `Δ = b² − 4ac = ${P(b)}² − 4·${P(a)}·${P(c)} = ${T(D, 3)}` : 'a = 0：不再是二次方程';
      let L3;
      if (a === 0) L3 = b !== 0 ? `bx + c = 0 ⇒ x = −c/b = ${T(-c / b, 3)}` : (c === 0 ? '0 = 0：任何 x 都是解' : `${T(c, 3)} = 0 不可能：无解`);
      else if (Dz) L3 = `x = −b/2a = ${T(-b / (2 * a), 3)}（两根重合）`;
      else if (D > 0) L3 = `x = (−b ± √Δ)/2a = (${T(-b, 3)} ± ${T(Math.sqrt(D), 3)}) / ${P(2 * a)}`;
      else L3 = `√Δ = √(${T(D, 3)}) 不是实数 ⇒ 没有实数根`;
      [[L1, C.sky], [L2, C.violet], [L3, C.emerald]].forEach(([s, col], i) => g.text(s, bx, cs.top + 10 + i * 21, { size: fs, color: col, mono: true, bg: C.panel, bgAlpha: 0.88 }));

      const h = a ? -b / (2 * a) : 0;
      api.readout([
        { k: 'Δ = b² − 4ac', v: T(D, 3), c: C.violet },
        { k: '实数根个数', v: a === 0 ? '（一次方程）' : Dz ? '1（重根）' : D > 0 ? '2' : '0', c: C.emerald },
        { k: '根', v: roots.length ? roots.map(r => T(r, 3)).join(', ') : '无实根', c: C.emerald },
        { k: '顶点', v: a ? `(${T(h, 3)}, ${T(f(h), 3)})` : '—', c: C.amber }
      ]);

      if (a !== 0 && Dz) api.complete('d0');
      if (a !== 0 && D < -1e-9) api.complete('dneg');

      if (a === 0) {
        api.insight(`a = 0 时 x² 项消失，方程退化成一次方程 bx + c = 0，图像是直线。${b !== 0 ? `它恰好有一个解 x = ${T(-c / b, 3)}。` : (c === 0 ? '这里 0 = 0，任何 x 都成立。' : '这里 b = 0 而 c ≠ 0，无解。')}求根公式要除以 2a，所以 a ≠ 0 是二次方程的前提。`, 'warn');
      } else if (Dz) {
        api.insight(`Δ = 0：±√Δ = 0，两个根合并成一个 x = −b/2a = ${T(-b / (2 * a), 3)}——抛物线的<b>顶点恰好落在 x 轴上</b>，与 x 轴相切。`, 'good');
      } else if (D > 0) {
        api.insight(`Δ = ${T(D, 3)} > 0：√Δ 是正数，“±” 给出两个不同的根，抛物线穿过 x 轴两次。小规律：Δ = −4a·k（k 是顶点纵坐标），所以 a > 0 时“顶点在 x 轴下方”⇔ Δ > 0。拖动<b style="color:#fbbf24">顶点</b>试试。`);
      } else {
        const re = -b / (2 * a), im = Math.sqrt(-D) / (2 * Math.abs(a));
        api.insight(`Δ = ${T(D, 3)} < 0：负数在实数范围内开不了平方，所以<b>没有实数根</b>——抛物线整个在 x 轴${a > 0 ? '上方' : '下方'}，碰不到 x 轴。若允许复数，根是 x = ${T(re, 3)} ± ${T(im, 3)}i（见「复数」）。`, 'good');
      }
    });
  }

  defineLab('algebra', {
    title: '天平解方程 · 二次方程判别式',
    intro: '代数用字母代表未知数。方程就像一架<b>平衡的天平</b>：只要两边做同样的事（同加、同减、同乘、同除一个非零数），天平就保持平衡——一步步化简，直到一边只剩 x。二次方程则有现成的求根公式，<b>判别式 Δ = b² − 4ac</b> 决定它有几个实数根。',
    modes: [
      { id: 'balance', label: '天平解方程' },
      { id: 'quadratic', label: '二次方程' }
    ],
    steps: {
      balance: [
        '<b style="color:#38bdf8">蓝色盒子</b>里装着未知的 x，<b style="color:#fbbf24">黄色方块</b>是 1 克的砝码',
        '拖动「猜 x」：盒子按这个重量计，天平平衡时就猜对了',
        '或者用“两边同时”的按钮一步步化简，顶部会记下每一步',
        '点「只拿左边 1 个砝码」看看：只动一边，天平立刻失衡'
      ],
      quadratic: [
        '拖动 a、b、c 滑块，或直接拖动抛物线的<b style="color:#fbbf24">顶点</b>',
        '<b style="color:#34d399">绿点</b>是实数根（抛物线与 x 轴的交点）',
        '对照<b style="color:#a78bfa">Δ = b² − 4ac</b>：Δ > 0 两个根，Δ = 0 一个，Δ < 0 没有'
      ]
    },
    missions: [
      { id: 'guess', text: '用「猜 x」让天平平衡' },
      { id: 'solve', text: '只用“两边同时”的操作，把方程化成 x = 数' },
      { id: 'two', text: '点「换一道题」，解一道<b>两边都有 x</b> 的方程' },
      { id: 'd0', text: '在「二次方程」里调出 Δ = 0（抛物线恰好碰到 x 轴）' },
      { id: 'dneg', text: '调出 Δ < 0（抛物线与 x 轴没有交点）' }
    ],
    setup(api) {
      if (api.mode === 'quadratic') return algQuad(api);
      return algBalance(api);
    }
  });

  /* =====================================================================
   * 6. 线性代数：矩阵 = 空间变换
   * =================================================================== */
  // M = [a, b, c, d] 表示 [[a, b], [c, d]]：î → (a, c)，ĵ → (b, d)
  const mulM = (M, x, y) => [M[0] * x + M[1] * y, M[2] * x + M[3] * y];
  const detM = M => M[0] * M[3] - M[1] * M[2];
  const F_SHAPE = [[0.2, 0.2], [0.45, 0.2], [0.45, 0.75], [0.8, 0.75], [0.8, 1.0], [0.45, 1.0], [0.45, 1.3], [1.0, 1.3], [1.0, 1.55], [0.2, 1.55]]
    .map(([x, y]) => [x - 2.0, y]);
  const LA_PRESETS = { I: [1, 0, 0, 1], rot: [0, -1, 1, 0], scale: [2, 0, 0, 2], shear: [1, 1, 0, 1], mirror: [-1, 0, 0, 1], proj: [1, 0, 0, 0] };

  function laTransform(api) {
    const { g, C, W, store: S } = api;
    if (!S.M) { S.M = [1.5, -0.5, 0.5, 1]; S.v = [1, -1]; S.src = 'init'; S.lt = 0; S.snap = true; S.preset = 'custom'; S.focus = 'basis'; }
    const narrow = W < 520;
    const cs = g.coords({ xmin: -4, xmax: 4, ymin: -3.2, ymax: 3.2, pad: 12, equal: true });
    let anim = null, drag = null;

    const pc = api.choice({
      label: '预设', value: S.preset,
      options: [{ value: 'custom', label: '自定义' }, { value: 'I', label: '单位' }, { value: 'rot', label: '旋转 90°' }, { value: 'scale', label: '放大 2 倍' },
        { value: 'shear', label: '剪切' }, { value: 'mirror', label: '镜像' }, { value: 'proj', label: '投影' }],
      onChange: v => { S.preset = v; if (LA_PRESETS[v]) { S.M = LA_PRESETS[v].slice(); S.src = 'preset'; S.focus = 'basis'; play(); } }
    });
    const ts = api.slider({ label: '变换进度 t', min: 0, max: 1, step: 0.01, value: S.lt, onInput: v => { S.lt = v; anim = null; } });
    api.button('▶ 播放变换', play, { primary: true });
    api.toggle({ label: '吸附网格', value: S.snap, onChange: v => { S.snap = v; } });
    function play() { anim = { k: 0 }; S.lt = 0; ts.value = 0; }
    if (S.lt < 1 && !anim) play();

    const Mt = () => { const t = S.lt, M = S.M; return [lerp(1, M[0], t), lerp(0, M[1], t), lerp(0, M[2], t), lerp(1, M[3], t)]; };
    const snapV = v => (S.snap ? Math.round(v * 2) / 2 : Math.round(v * 20) / 20);
    const handles = () => { const A = Mt(); return { i: [A[0], A[2]], j: [A[1], A[3]], v: S.v }; };
    const pick = p => {
      const hs = handles();
      let best = null, bd = 18;
      ['v', 'j', 'i'].forEach(k => { const d = Math.hypot(p.x - cs.X(hs[k][0]), p.y - cs.Y(hs[k][1])); if (d < bd) { bd = d; best = k; } });
      return best;
    };
    const moveTo = (p, k) => {
      const x = snapV(clamp(cs.fromX(p.x), Math.max(cs.xmin + 0.3, -4.5), Math.min(cs.xmax - 0.3, 4.5)));
      const y = snapV(clamp(cs.fromY(p.y), cs.ymin + 0.3, cs.ymax - 0.3));
      if (k === 'v') { S.v = [clamp(x, -3, 3), clamp(y, -3, 3)]; S.focus = 'v'; return; }
      if (S.lt < 1) { S.lt = 1; ts.value = 1; anim = null; }
      if (k === 'i') { S.M[0] = x; S.M[2] = y; } else { S.M[1] = x; S.M[3] = y; }
      S.src = 'drag'; S.focus = 'basis';
      if (S.preset !== 'custom') { S.preset = 'custom'; pc.value = 'custom'; }
    };
    api.pointer({
      down(p) { drag = pick(p); if (drag) moveTo(p, drag); },
      move(p) { if (drag) { moveTo(p, drag); api.setCursor('grabbing'); } else api.setCursor(pick(p) ? 'grab' : 'default'); },
      up() { drag = null; }
    });

    api.frame(dt => {
      if (anim) {
        anim.k = Math.min(1, anim.k + dt / 1.4);
        S.lt = ease(anim.k); ts.value = S.lt;
        if (anim.k >= 1) { anim = null; S.lt = 1; }
      }
      const A = Mt(), t = S.lt;
      const iv = [A[0], A[2]], jv = [A[1], A[3]], det = detM(A);
      const flip = det < -1e-9, flat = Math.abs(det) < 0.02;
      g.clear();
      cs.grid(1);
      cs.axes({ xstep: 1, ystep: 1, color: 'rgba(148,163,184,0.35)' });
      // 变换后的网格
      cs.clip(() => {
        const ni = Math.hypot(...iv), nj = Math.hypot(...jv), Lx = 40;
        for (let k = -10; k <= 10; k++) {
          const st = { color: C.indigo, width: k === 0 ? 1.8 : 1, alpha: k === 0 ? 0.75 : 0.35 };
          if (ni > 1e-6) cs.line(k * jv[0] - Lx * iv[0] / ni, k * jv[1] - Lx * iv[1] / ni, k * jv[0] + Lx * iv[0] / ni, k * jv[1] + Lx * iv[1] / ni, st);
          if (nj > 1e-6) cs.line(k * iv[0] - Lx * jv[0] / nj, k * iv[1] - Lx * jv[1] / nj, k * iv[0] + Lx * jv[0] / nj, k * iv[1] + Lx * jv[1] / nj, st);
        }
        // 单位正方形 → 平行四边形
        cs.poly([[0, 0], [1, 0], [1, 1], [0, 1]], { stroke: C.dim, width: 1, dash: [3, 4], close: true });
        const areaC = flip ? C.orange : C.amber;
        cs.poly([[0, 0], iv, [iv[0] + jv[0], iv[1] + jv[1]], jv], { fill: api.alpha(areaC, 0.22), stroke: areaC, width: 1.6 });
        // 字母 F
        cs.poly(F_SHAPE, { stroke: C.violet, width: 1, dash: [3, 3], close: true, alpha: 0.45 });
        cs.poly(F_SHAPE.map(([x, y]) => mulM(A, x, y)), { fill: api.alpha(C.violet, 0.5), stroke: C.violet, width: 1.5 });
        // v 与 Av
        const [vx, vy] = S.v, Av = mulM(A, vx, vy);
        cs.line(0, 0, vx * iv[0], vx * iv[1], { color: C.rose, width: 1.6, dash: [5, 4], alpha: 0.75 });
        cs.line(vx * iv[0], vx * iv[1], Av[0], Av[1], { color: C.emerald, width: 1.6, dash: [5, 4], alpha: 0.75 });
        cs.arrow(0, 0, vx, vy, { color: C.sky, width: 1.8, dash: [4, 4], alpha: 0.8 });
        cs.arrow(0, 0, Av[0], Av[1], { color: C.cyan, width: 3 });
        cs.text('Av', Av[0], Av[1], { size: 12, color: C.cyan, weight: 800, align: 'center', baseline: 'bottom', bg: C.panel, bgAlpha: 0.6 });
      });
      const cx = (iv[0] + jv[0]) / 2, cy = (iv[1] + jv[1]) / 2;
      cs.text(flat ? '面积 = 0' : `面积 ×${T(Math.abs(det), 2)}`, cx, cy, { size: 11, color: flip ? C.orange : C.amber, weight: 700, align: 'center', bg: C.panel, bgAlpha: 0.7 });
      // 矩阵面板
      const fs = narrow ? 12 : 13;
      const e = A.map(v => T(v, 2));
      const cw = Math.max(...e.map(s => g.measure(s, { size: fs, mono: true, weight: 700 }))) + 12;
      const bx = 8, by = 8, pw = 40 + cw * 2 + 12, ph = 70;
      g.rect(bx, by, pw, ph, { radius: 8, fill: 'rgba(15,23,42,0.88)', stroke: C.faint, width: 1 });
      g.text('A =', bx + 8, by + 25, { size: fs, color: C.text, weight: 700 });
      const mx = bx + 36;
      [[mx, 1], [mx + cw * 2 + 4, -1]].forEach(([x, s]) => g.poly([[x + 5 * s, by + 8], [x, by + 8], [x, by + 42], [x + 5 * s, by + 42]], { stroke: C.muted, width: 1.5, close: false }));
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([col, row]) => g.text(e[row * 2 + col], mx + 2 + cw * (col + 0.5), by + 16 + row * 18, { size: fs, mono: true, weight: 700, align: 'center', color: col ? C.emerald : C.rose }));
      g.text(`det = ${T(det, 2)}`, bx + 8, by + 58, { size: 11, color: flip ? C.orange : C.amber, mono: true, weight: 700 });

      // 基向量
      cs.arrow(0, 0, 1, 0, { color: C.rose, width: 1.5, dash: [3, 3], alpha: 0.4 });
      cs.arrow(0, 0, 0, 1, { color: C.emerald, width: 1.5, dash: [3, 3], alpha: 0.4 });
      cs.arrow(0, 0, iv[0], iv[1], { color: C.rose, width: 3.2 });
      cs.arrow(0, 0, jv[0], jv[1], { color: C.emerald, width: 3.2 });
      const lab = (v, s, col) => { const n = Math.hypot(...v) || 1; g.text(s, cs.X(v[0]) + 16 * v[0] / n, cs.Y(v[1]) - 16 * v[1] / n, { size: 13, color: col, weight: 800, align: 'center' }); };
      lab(iv, 'î', C.rose);
      lab(jv, 'ĵ', C.emerald);
      knob(g, cs.X(S.v[0]), cs.Y(S.v[1]), C.sky, 6.5);
      g.text('v', cs.X(S.v[0]) + 10, cs.Y(S.v[1]) - 10, { size: 12, color: C.sky, weight: 800 });
      knob(g, cs.X(jv[0]), cs.Y(jv[1]), C.emerald, 8);
      knob(g, cs.X(iv[0]), cs.Y(iv[1]), C.rose, 8);

      const [vx, vy] = S.v, Av = mulM(A, vx, vy);
      api.readout([
        { k: 'A 的两列 = î、ĵ 的落点', v: `(${T(A[0])}, ${T(A[2])})  (${T(A[1])}, ${T(A[3])})`, c: C.rose },
        { k: 'det A = ad − bc', v: T(det, 3), c: flip ? C.orange : C.amber },
        { k: 'v', v: `(${T(vx)}, ${T(vy)})`, c: C.sky },
        { k: 'Av', v: `(${T(Av[0])}, ${T(Av[1])})`, c: C.cyan }
      ]);

      if (t >= 1 && S.src === 'drag') {
        if (Math.abs(Math.abs(det) - 2) < 0.03) api.complete('area2');
        if (flat && (Math.hypot(...iv) > 0.1 || Math.hypot(...jv) > 0.1)) api.complete('flat');
        if (det < -0.05) api.complete('flip');
      }

      const [a, b, c, d] = A;
      if (t < 1) {
        api.insight(`变换进行中（t = ${F(t, 2)}）：从“什么都不变”的单位矩阵 I 连续过渡到 A。注意网格线始终保持<b>直线、平行、等距</b>，原点不动——这就是“线性”变换。`);
      } else if (flat) {
        api.insight('det = 0：î 和 ĵ 落到了<b>同一条直线</b>上（或缩成原点），整个平面被<b>压扁成一条线</b>，面积变成 0。信息丢失了——这样的矩阵没有逆矩阵，变换无法撤销。', 'warn');
      } else if (flip) {
        api.insight(`det = ${T(det, 3)} < 0：平面被<b>翻了个面</b>——看紫色的字母 F 变成了镜像（î 到 ĵ 的转向从逆时针变成了顺时针）。|det| = ${T(-det, 3)} 仍是面积的放大倍数。`, 'warn');
      } else if (S.focus === 'v') {
        api.insight(`A·v = x·(新 î) + y·(新 ĵ)：v = (${T(vx)}, ${T(vy)}) ⇒ Av = ${T(vx)}·(${T(a)}, ${T(c)}) + ${T(vy)}·(${T(b)}, ${T(d)}) = (${T(Av[0])}, ${T(Av[1])})。看虚线：先沿<b style="color:#fb7185">新 î</b> 走 ${T(vx)} 步，再沿<b style="color:#34d399">新 ĵ</b> 走 ${T(vy)} 步。这就是 [a b; c d]·[x; y] = [ax + by; cx + dy] 的几何意义。`);
      } else if (Math.abs(a * a + c * c - 1) < 1e-6 && Math.abs(b * b + d * d - 1) < 1e-6 && Math.abs(a * b + c * d) < 1e-6) {
        api.insight('î、ĵ 仍然互相垂直、长度为 1：这是一个<b>旋转</b>，形状和面积都不变（det = 1）。');
      } else if (Math.abs(b) < 1e-9 && Math.abs(c) < 1e-9 && Math.abs(a - d) < 1e-9) {
        api.insight(`均匀放大 ${T(a)} 倍：长度 ×${T(a)}，面积 ×${T(a * a)}（= det）。面积按“长 × 宽”放大，所以是倍数的平方。`);
      } else {
        api.insight(`矩阵的两列就是 î、ĵ 的新位置：第一列 (${T(a)}, ${T(c)}) 是 <b style="color:#fb7185">î</b> 的落点，第二列 (${T(b)}, ${T(d)}) 是 <b style="color:#34d399">ĵ</b> 的落点。单位正方形变成平行四边形，面积 = |ad − bc| = ${T(Math.abs(det), 3)}——平面上所有图形的面积都放大这个倍数。`);
      }
    });
  }

  /* ---------- 模式 2：特征向量 */
  function eig2(M) {
    const [a, b, c, d] = M;
    if (Math.abs(b) < 1e-9 && Math.abs(c) < 1e-9 && Math.abs(a - d) < 1e-9) return { all: true, lam: a, dirs: [] };
    const tr = a + d, det = a * d - b * c, disc = tr * tr - 4 * det;
    if (disc < -1e-9) return { dirs: [], complex: [tr / 2, Math.sqrt(-disc) / 2] };
    const sq = Math.sqrt(Math.max(0, disc));
    const lams = disc > 1e-9 ? [(tr + sq) / 2, (tr - sq) / 2] : [tr / 2];
    const dirs = lams.map(l => {
      let v = [b, l - a];
      if (Math.hypot(...v) < 1e-9) v = [l - d, c];
      const n = Math.hypot(...v) || 1;
      return { lam: l, v: [v[0] / n, v[1] / n] };
    });
    return { dirs };
  }
  function laEigen(api) {
    const { g, C, W, store: S } = api;
    const MATS = { s: [2, 1, 1, 2], u: [3, 1, 0, 2], n: [1, 2, 2, 1], r: [0, -1, 1, 0] };
    if (S.em == null) { S.em = 's'; S.ang = 0.35; }
    if (!S.found) S.found = {};
    const narrow = W < 520;
    let auto = null, drag = false, byHand = false;
    const getM = () => (S.em === 'mine' ? (S.M ? S.M.slice() : [1.5, -0.5, 0.5, 1]) : MATS[S.em]);
    api.choice({
      label: '矩阵 A', value: S.em,
      options: [{ value: 's', label: '[2 1; 1 2]' }, { value: 'u', label: '[3 1; 0 2]' }, { value: 'n', label: '[1 2; 2 1]' }, { value: 'r', label: '旋转 90°' }, { value: 'mine', label: '「变换」里的矩阵' }],
      onChange: v => { S.em = v; auto = null; byHand = false; }
    });
    api.button('▶ 自动转一圈', () => { auto = { left: TAU, pause: 0, cool: 0 }; byHand = false; }, { primary: true });
    api.note('“[2 1; 1 2]”表示矩阵 [[2, 1], [1, 2]]，分号隔开两行。');

    const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return Math.abs(d); };
    const nearestDir = (E, ang, tol) => {
      let best = null;
      E.dirs.forEach(dr => {
        const a0 = Math.atan2(dr.v[1], dr.v[0]);
        [a0, a0 + Math.PI].forEach(a1 => { const dd = angDiff(ang, a1); if (dd < tol && (!best || dd < best.dd)) best = { dd, a: a1 }; });
      });
      return best;
    };
    let cs = null;
    const setAng = p => {
      const x = cs.fromX(p.x), y = cs.fromY(p.y);
      if (Math.hypot(x, y) < 0.15) return;
      let a = Math.atan2(y, x);
      const nb = nearestDir(eig2(getM()), a, api.rad(4));
      if (nb) a = nb.a;
      S.ang = a;
      byHand = true;
    };
    api.pointer({
      down(p) { if (cs && cs.inside(p.x, p.y)) { drag = true; auto = null; setAng(p); } },
      move(p) {
        if (drag) { setAng(p); api.setCursor('grabbing'); return; }
        const near = cs && Math.hypot(p.x - cs.X(Math.cos(S.ang)), p.y - cs.Y(Math.sin(S.ang))) < 18;
        api.setCursor(near ? 'grab' : cs && cs.inside(p.x, p.y) ? 'pointer' : 'default');
      },
      up() { drag = false; }
    });

    api.frame(dt => {
      const M = getM(), E = eig2(M);
      if (auto) {
        if (auto.pause > 0) auto.pause -= dt;
        else {
          const stp = 0.9 * dt;
          S.ang += stp; auto.left -= stp; auto.cool -= stp;
          const nb = auto.cool <= 0 ? nearestDir(E, S.ang, stp * 1.01) : null;
          if (nb) { S.ang = nb.a; auto.pause = 1.0; auto.cool = 0.3; }
          if (auto.left <= 0) auto = null;
        }
      }
      S.ang = ((S.ang % TAU) + TAU) % TAU;
      const AtA = [M[0] * M[0] + M[2] * M[2], M[0] * M[1] + M[2] * M[3], M[1] * M[1] + M[3] * M[3]];
      const sig = Math.sqrt((AtA[0] + AtA[2]) / 2 + Math.sqrt(((AtA[0] - AtA[2]) / 2) ** 2 + AtA[1] * AtA[1]));
      const R = clamp(sig * 1.15, 1.6, 5);
      cs = g.coords({ xmin: -R, xmax: R, ymin: -R, ymax: R, pad: 12, equal: true });
      const vx = Math.cos(S.ang), vy = Math.sin(S.ang), Av = mulM(M, vx, vy);
      const nAv = Math.hypot(...Av), cross = vx * Av[1] - vy * Av[0];
      const isEig = !E.all && (nAv < 1e-6 || Math.abs(cross) < 0.01 * nAv);
      const lam = vx * Av[0] + vy * Av[1];
      const keyOf = a => `${M.join(',')}:${Math.round(api.deg(((a % Math.PI) + Math.PI) % Math.PI)) % 180}`;
      if (isEig) S.found[keyOf(S.ang)] = lam;
      const prefix = M.join(',') + ':';
      const foundN = Object.keys(S.found).filter(k => k.indexOf(prefix) === 0).length;

      g.clear();
      cs.grid(1);
      cs.axes({ xstep: 1, ystep: 1, color: 'rgba(148,163,184,0.45)' });
      cs.clip(() => {
        // 已找到的特征方向
        Object.keys(S.found).forEach(k => {
          if (k.indexOf(prefix) !== 0) return;
          const a = api.rad(+k.slice(prefix.length)), L = R * 2;
          cs.line(-L * Math.cos(a), -L * Math.sin(a), L * Math.cos(a), L * Math.sin(a), { color: C.amber, width: 1.2, dash: [6, 5], alpha: 0.55 });
        });
        // v 所在的直线
        cs.line(-3 * R * vx, -3 * R * vy, 3 * R * vx, 3 * R * vy, { color: C.sky, width: 1, dash: [2, 5], alpha: 0.5 });
        // 单位圆与它的像（椭圆）
        cs.param(Math.cos, Math.sin, 0, TAU, { color: C.muted, width: 1.4, samples: 120 });
        cs.param(s => M[0] * Math.cos(s) + M[1] * Math.sin(s), s => M[2] * Math.cos(s) + M[3] * Math.sin(s), 0, TAU, { color: C.indigo, width: 1.4, dash: [5, 4], samples: 120 });
        cs.arrow(0, 0, Av[0], Av[1], { color: isEig ? C.amber : C.orange, width: isEig ? 3.6 : 3 });
      });
      cs.arrow(0, 0, vx, vy, { color: C.sky, width: 3 });
      knob(g, cs.X(vx), cs.Y(vy), C.sky, 8);
      g.text('v', cs.X(vx) + 12 * vx - 4, cs.Y(vy) - 12 * vy - 8, { size: 13, color: C.sky, weight: 800 });
      if (nAv > 0.05) {
        const lx = clamp(Av[0], cs.xmin + 0.3, cs.xmax - 0.3), ly = clamp(Av[1], cs.ymin + 0.3, cs.ymax - 0.3);
        g.text(isEig ? `Av = ${T(lam, 2)}·v` : 'Av', cs.X(lx) + 12 * Av[0] / nAv, cs.Y(ly) - 12 * Av[1] / nAv, { size: 13, color: isEig ? C.amber : C.orange, weight: 800, align: 'center', bg: isEig ? C.panel : null });
      }
      g.text(`A = [${M.slice(0, 2).map(x => T(x)).join(' ')}; ${M.slice(2).map(x => T(x)).join(' ')}]`, 12, 14, { size: narrow ? 12 : 13, color: C.text, mono: true, weight: 700, bg: C.panel });

      const angVA = nAv > 1e-9 ? api.deg(Math.acos(clamp((vx * Av[0] + vy * Av[1]) / nAv, -1, 1))) : NaN;
      const total = E.all ? '所有方向' : E.dirs.length ? `${foundN} / ${E.dirs.length}` : '没有实特征方向';
      api.readout([
        { k: 'v（单位向量）', v: `(${F(vx, 2)}, ${F(vy, 2)})`, c: C.sky },
        { k: 'Av', v: `(${F(Av[0], 2)}, ${F(Av[1], 2)})`, c: C.orange },
        { k: 'v 与 Av 的夹角', v: Number.isFinite(angVA) ? `${F(angVA, 1)}°` : '—', c: C.violet },
        { k: '特征值 λ', v: isEig || E.all ? T(E.all ? E.lam : lam, 3) : '—', c: C.amber },
        { k: '已找到特征方向', v: E.all ? '所有方向' : total, c: C.emerald }
      ]);

      if (isEig && byHand) api.complete('eig');

      if (E.all) {
        api.insight(`A = ${T(E.lam)}·I：每个方向都被同样拉伸 ${T(E.lam)} 倍——<b>所有</b>向量都是特征向量。`);
      } else if (E.complex) {
        const [re, im] = E.complex;
        const lamS = Math.abs(re) < 1e-9 ? `±${Math.abs(im - 1) < 1e-9 ? '' : T(im, 3)}i` : `${T(re, 3)} ± ${T(im, 3)}i`;
        api.insight(`这个矩阵把每个方向都“转走”了：Av 永远不和 v 在同一直线上，所以<b>没有实数特征向量</b>。它的特征值是复数 λ = ${lamS}——复数又出现了！`, 'warn');
      } else if (isEig) {
        const n = E.dirs.length;
        let extra = '';
        if (nAv < 1e-6) extra = 'λ = 0：v 被压到了原点——只有 det A = 0 时才会出现。';
        else if (lam < 0) extra = 'λ < 0：Av 的方向反了过来，但仍在同一条直线上。';
        else if (Math.abs(lam - 1) < 1e-6) extra = 'λ = 1：v 完全不动。';
        api.insight(`<b>特征向量！</b>Av = ${T(lam, 3)}·v：A 只把 v 拉伸了 ${T(lam, 3)} 倍，没有让它离开原来的直线。${extra}这个矩阵共有 ${n} 个特征方向（已找到 ${foundN} 个）${n === 1 ? '——像剪切这样的矩阵只有一个' : ''}。`, 'good');
      } else {
        api.insight(`一般的 v 经过 A 后方向会偏转（现在偏了 ${F(angVA, 1)}°）。转动 <b style="color:#38bdf8">v</b>，找出 <b style="color:#fb923c">Av</b> 与 v <b>共线</b>的特殊方向——那就是满足 A·v = λ·v 的特征向量。这个矩阵有 ${E.dirs.length} 个特征方向。<b style="color:#818cf8">虚线椭圆</b>是单位圆上所有 v 经过 A 后的落点。`);
      }
    });
  }

  defineLab('linear_algebra', {
    title: '矩阵 = 空间变换',
    intro: '一个 2×2 矩阵就是一种“把整个平面变形”的规则：它的<b>两列分别是 î = (1, 0) 和 ĵ = (0, 1) 变换后的落点</b>，其他向量跟着按比例走（A·v = x·新î + y·新ĵ）。行列式 det 告诉你面积放大了几倍；<b>特征向量</b>是变换后方向不变的特殊向量。',
    modes: [
      { id: 'transform', label: '矩阵 = 变换' },
      { id: 'eigen', label: '特征向量' }
    ],
    steps: {
      transform: [
        '拖动 <b style="color:#fb7185">î</b>、<b style="color:#34d399">ĵ</b> 的箭头端点：它们的坐标就是矩阵的两列',
        '<b style="color:#fbbf24">黄色平行四边形</b>是单位正方形的像，面积 = |det|；变成<b style="color:#fb923c">橙色</b>表示“翻面”',
        '看<b style="color:#a78bfa">字母 F</b> 被拉伸、剪切或镜像；拖动 <b style="color:#38bdf8">v</b> 看它的像 Av',
        '试试预设，或拖「变换进度 t」看平面从 I 连续变成 A'
      ],
      eigen: [
        '拖动单位圆上的 <b style="color:#38bdf8">v</b> 转一圈，观察 <b style="color:#fb923c">Av</b>',
        '当 Av 与 v 落在同一直线上时，箭头变黄：找到了特征向量，读数给出 λ',
        '换不同的矩阵比较：有的有两个特征方向，旋转矩阵一个也没有'
      ]
    },
    missions: [
      { id: 'area2', text: '拖动 î、ĵ，让面积恰好放大到 2 倍（|det| = 2）' },
      { id: 'flat', text: '拖动 î、ĵ，把整个平面压扁成一条线（det = 0）' },
      { id: 'flip', text: '拖动 î、ĵ，让平面“翻面”——字母 F 变成镜像（det < 0）' },
      { id: 'eig', text: '在「特征向量」里亲手转动 v，找到一个特征向量（Av 与 v 共线）' }
    ],
    setup(api) {
      if (api.mode === 'eigen') return laEigen(api);
      return laTransform(api);
    }
  });
})();
