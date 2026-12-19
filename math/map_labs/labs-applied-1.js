/* 实验室：复分析 · 数学物理 · 生物数学 · 控制论 · 数值分析 · 博弈论（labs-applied-1） */
(() => {
  const TAU = Math.PI * 2;
  const SUBS = '₀₁₂₃₄₅₆₇₈₉';
  const sub = n => String(n).split('').map(d => SUBS[+d] || d).join('');
  const minus = s => String(s).replace(/^-/, '−');

  /* ---------------------------------------------------------------- 复数小工具：[re, im] */
  const cx = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
    mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
    inv: a => { const d = a[0] * a[0] + a[1] * a[1]; return [a[0] / d, -a[1] / d]; },
    abs: a => Math.hypot(a[0], a[1]),
    arg: a => Math.atan2(a[1], a[0]),
    exp: a => { const r = Math.exp(a[0]); return [r * Math.cos(a[1]), r * Math.sin(a[1])]; },
    sqrt: a => { const r = Math.sqrt(Math.hypot(a[0], a[1])), t = Math.atan2(a[1], a[0]) / 2; return [r * Math.cos(t), r * Math.sin(t)]; }
  };
  const fmtC = (api, z, d = 2) => {
    const im = api.fmt(Math.abs(z[1]), d);
    const neg = z[1] < 0 && +im !== 0;
    return `${minus(api.fmt(z[0], d))} ${neg ? '−' : '+'} ${im}i`;
  };
  const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const nearer = (a, b, ref) => (dist2(a, ref) <= dist2(b, ref) ? a : b);

  /** 把一串数学坐标点转成像素折线段（遇到非有限值、过大值或跳变就断开） */
  function toSegs(pts, cs, maxJump) {
    const segs = [];
    let cur = null, px0 = 0, py0 = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1]) || Math.abs(p[0]) > 60 || Math.abs(p[1]) > 60) { cur = null; continue; }
      const x = cs.X(p[0]), y = cs.Y(p[1]);
      if (cur && Math.hypot(x - px0, y - py0) > maxJump) cur = null;
      if (!cur) { cur = []; segs.push(cur); }
      cur.push(x, y);
      px0 = x; py0 = y;
    }
    return segs.filter(s => s.length >= 4);
  }
  function strokeSegs(ctx, segs, color, width, alpha = 1, dash) {
    if (!segs.length) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.setLineDash(dash || []);
    ctx.beginPath();
    for (const s of segs) {
      ctx.moveTo(s[0], s[1]);
      for (let i = 2; i < s.length; i += 2) ctx.lineTo(s[i], s[i + 1]);
    }
    ctx.stroke();
    ctx.restore();
  }
  /** 带白边的拖拽把手 */
  const handle = (g, x, y, color, r = 8) => g.circle(x, y, r, { fill: color, stroke: '#fff', width: 2 });
  /** 五角星 */
  function star(g, x, y, r, color) {
    const pts = [];
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r;
      pts.push([x + rr * Math.cos(a), y + rr * Math.sin(a)]);
    }
    g.poly(pts, { fill: color, stroke: '#fff', width: 1 });
  }

  /* =============================================================================
   * 1. 复分析 complex_analysis
   * ========================================================================== */
  const cartGrid = (x0, x1, xs, ys) => ({ type: 'cart', x0, x1, xs, ys });
  const range = (a, b, s) => { const out = []; for (let v = a; v <= b + 1e-9; v += s) out.push(+v.toFixed(6)); return out; };
  const piSixths = (() => { const out = []; for (let k = -7; k <= 7; k++) if (Math.abs(k * Math.PI / 6) <= 3.67) out.push(k * Math.PI / 6); return out; })();

  const FUNCS = {
    sq: {
      label: 'z²', f: z => cx.mul(z, z), df: z => [2 * z[0], 2 * z[1]], d2: () => [2, 0],
      inv: (w, ref) => { const s = cx.sqrt(w); return nearer(s, [-s[0], -s[1]], ref); },
      zv: [-1.6, 1.6, -1.6, 1.6], wv: [-3, 3, -3, 3],
      grid: cartGrid(-1.5, 1.5, range(-1.5, 1.5, 0.25), range(-1.5, 1.5, 0.25)),
      start: [0.8, 0.6], crit: [[0, 0]], minAbs: 0
    },
    inv: {
      label: '1/z', f: cx.inv, df: z => { const r = cx.inv(cx.mul(z, z)); return [-r[0], -r[1]]; }, d2: z => { const r = cx.inv(cx.mul(z, cx.mul(z, z))); return [2 * r[0], 2 * r[1]]; },
      inv: w => cx.inv(w),
      zv: [-2.2, 2.2, -2.2, 2.2], wv: [-2.6, 2.6, -2.6, 2.6],
      grid: cartGrid(-2, 2, range(-2, 2, 0.25), range(-2, 2, 0.25)),
      start: [0.9, 0.5], crit: [], minAbs: 0.4
    },
    exp: {
      label: 'eᶻ', f: cx.exp, df: cx.exp, d2: cx.exp,
      inv: (w, ref) => { let im = cx.arg(w); im += TAU * Math.round((ref[1] - im) / TAU); return [Math.log(cx.abs(w)), im]; },
      zv: [-1.6, 1.25, -3.75, 3.75], wv: [-3.6, 3.6, -3.6, 3.6],
      grid: cartGrid(-1.5, 1.2, range(-1.5, 1.2, 0.3), piSixths),
      start: [0.3, -2.9], crit: [], minAbs: 0
    },
    jou: {
      label: 'z + 1/z', f: z => cx.add(z, cx.inv(z)), df: z => { const r = cx.inv(cx.mul(z, z)); return [1 - r[0], -r[1]]; }, d2: z => { const r = cx.inv(cx.mul(z, cx.mul(z, z))); return [2 * r[0], 2 * r[1]]; },
      inv: (w, ref) => {
        const d = cx.sqrt([w[0] * w[0] - w[1] * w[1] - 4, 2 * w[0] * w[1]]);
        return nearer([(w[0] + d[0]) / 2, (w[1] + d[1]) / 2], [(w[0] - d[0]) / 2, (w[1] - d[1]) / 2], ref);
      },
      zv: [-2.3, 2.3, -2.3, 2.3], wv: [-3.2, 3.2, -3.2, 3.2],
      grid: { type: 'polar', radii: [1, 1.2, 1.45, 1.75, 2.1, 2.5], nray: 16, r0: 1, r1: 2.6 },
      start: [1.3, 0.8], crit: [[1, 0], [-1, 0]], minAbs: 0.35
    }
  };

  /** 两个并排面板（z 平面 / w 平面），返回坐标系 */
  function twoPanels(api, zv, wv) {
    const { g, W, H } = api;
    const gap = W < 520 ? 8 : 16, top = 24;
    const pw = (W - gap - 12) / 2, ph = H - top - 6;
    const csz = g.coords({ xmin: zv[0], xmax: zv[1], ymin: zv[2], ymax: zv[3], left: 6, top, width: pw, height: ph, equal: true });
    const csw = g.coords({ xmin: wv[0], xmax: wv[1], ymin: wv[2], ymax: wv[3], left: 6 + pw + gap, top, width: pw, height: ph, equal: true });
    return { csz, csw, top };
  }
  function panelFrame(api, cs, title, color) {
    const { g, C } = api;
    g.rect(cs.left, cs.top, cs.width, cs.height, { fill: '#0b1222', stroke: C.faint, width: 1, radius: 6 });
    g.text(title, cs.left + 4, cs.top - 12, { size: api.W < 520 ? 11 : 12, color, weight: 700 });
  }
  function faintAxes(api, cs) {
    const { g, C } = api;
    if (cs.ymin < 0 && cs.ymax > 0) g.line(cs.left, cs.Y(0), cs.left + cs.width, cs.Y(0), { color: C.axis, width: 1, alpha: 0.6 });
    if (cs.xmin < 0 && cs.xmax > 0) g.line(cs.X(0), cs.top, cs.X(0), cs.top + cs.height, { color: C.axis, width: 1, alpha: 0.6 });
  }

  function conformal(api) {
    const { g, C, store: S } = api;
    const ctx = g.ctx;
    if (!S.cf) S.cf = 'sq';
    if (!S.cz) S.cz = {};
    let F, csz, csw, lines = [], z, anchor = null, drag = null;

    api.choice({
      label: 'w =', value: S.cf,
      options: Object.keys(FUNCS).map(k => ({ value: k, label: FUNCS[k].label })),
      onChange: v => { S.cf = v; build(); }
    });
    api.button('回到初始点', () => { z = FUNCS[S.cf].start.slice(); S.cz[S.cf] = z; anchor = null; });

    function build() {
      F = FUNCS[S.cf];
      ({ csz, csw } = twoPanels(api, F.zv, F.wv));
      z = (S.cz[S.cf] || F.start).slice();
      anchor = null;
      // 网格线及其像
      const raw = [];
      const G = F.grid;
      if (G.type === 'polar') {
        G.radii.forEach((r, i) => {
          const pts = [];
          for (let k = 0; k <= 200; k++) { const t = k / 200 * TAU; pts.push([r * Math.cos(t), r * Math.sin(t)]); }
          raw.push({ pts, fam: 0, idx: i, n: G.radii.length, main: r === 1 });
        });
        for (let k = 0; k < G.nray; k++) {
          const t = k / G.nray * TAU, pts = [];
          for (let s = 0; s <= 60; s++) { const r = G.r0 + (G.r1 - G.r0) * s / 60; pts.push([r * Math.cos(t), r * Math.sin(t)]); }
          raw.push({ pts, fam: 1, idx: k, n: G.nray, main: k === 0 || k * 2 === G.nray });
        }
      } else {
        const ylo = G.ys[0], yhi = G.ys[G.ys.length - 1];
        G.ys.forEach((c, i) => {
          const pts = [];
          for (let k = 0; k <= 160; k++) pts.push([G.x0 + (G.x1 - G.x0) * k / 160, c]);
          raw.push({ pts, fam: 0, idx: i, n: G.ys.length, main: Math.abs(c) < 1e-9 });
        });
        G.xs.forEach((c, i) => {
          const pts = [];
          for (let k = 0; k <= 160; k++) pts.push([c, ylo + (yhi - ylo) * k / 160]);
          raw.push({ pts, fam: 1, idx: i, n: G.xs.length, main: Math.abs(c) < 1e-9 });
        });
      }
      const jump = Math.min(csw.width, csw.height) * 0.45;
      lines = raw.map(L => {
        const t = L.n > 1 ? L.idx / (L.n - 1) : 0;
        const color = L.fam === 0 ? api.hsl(185 + 55 * t, 85, L.main ? 75 : 62) : api.hsl(12 + 40 * t, 92, L.main ? 72 : 60);
        return {
          color, width: L.main ? 2.2 : 1.2,
          zs: toSegs(L.pts, csz, 1e9),
          ws: toSegs(L.pts.map(F.f), csw, jump)
        };
      });
    }
    build();

    const fz = () => F.f(z);
    const valid = q => {
      if (!Number.isFinite(q[0]) || !Number.isFinite(q[1])) return false;
      if (q[0] < csz.xmin || q[0] > csz.xmax || q[1] < csz.ymin || q[1] > csz.ymax) return false;
      if (cx.abs(q) < F.minAbs) return false;
      const w = F.f(q);
      return Number.isFinite(w[0]) && Number.isFinite(w[1]) &&
        w[0] > csw.xmin * 0.97 && w[0] < csw.xmax * 0.97 && w[1] > csw.ymin * 0.97 && w[1] < csw.ymax * 0.97;
    };
    const snapPx = 10;
    function snapZ(q) {
      for (const c of F.crit) if (Math.hypot(csz.X(q[0]) - csz.X(c[0]), csz.Y(q[1]) - csz.Y(c[1])) < snapPx) return c.slice();
      if (S.cf === 'exp' && anchor) {
        for (const s of [1, -1]) {
          const gh = [anchor[0], anchor[1] + s * TAU];
          if (Math.hypot(csz.X(q[0]) - csz.X(gh[0]), csz.Y(q[1]) - csz.Y(gh[1])) < snapPx) return gh;
        }
      }
      return q;
    }
    function setZ(t) {
      t = snapZ(t);
      if (valid(t)) { z = t; return; }
      let lo = 0, hi = 1;
      for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (valid([api.lerp(z[0], t[0], m), api.lerp(z[1], t[1], m)])) lo = m; else hi = m; }
      z = [api.lerp(z[0], t[0], lo), api.lerp(z[1], t[1], lo)];
    }
    function setW(wt) {
      const w0 = fz();
      const zAt = s => F.inv([api.lerp(w0[0], wt[0], s), api.lerp(w0[1], wt[1], s)], z);
      let cand = zAt(1);
      if (!valid(cand)) {
        let lo = 0, hi = 1;
        for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (valid(zAt(m))) lo = m; else hi = m; }
        cand = zAt(lo);
      }
      cand = snapZ(cand);
      if (valid(cand)) z = cand;
    }
    const zPx = () => [csz.X(z[0]), csz.Y(z[1])];
    const wPx = () => { const w = fz(); return [csw.X(w[0]), csw.Y(w[1])]; };
    api.pointer({
      down(p) {
        const a = zPx(), b = wPx();
        if (Math.hypot(p.x - a[0], p.y - a[1]) < 18) drag = 'z';
        else if (Math.hypot(p.x - b[0], p.y - b[1]) < 18) drag = 'w';
        else if (csz.inside(p.x, p.y)) { drag = 'z'; setZ([csz.fromX(p.x), csz.fromY(p.y)]); }
        else if (csw.inside(p.x, p.y)) { drag = 'w'; setW([csw.fromX(p.x), csw.fromY(p.y)]); }
        if (drag) anchor = z.slice();
      },
      move(p) {
        if (drag === 'z') setZ([csz.fromX(p.x), csz.fromY(p.y)]);
        else if (drag === 'w') setW([csw.fromX(p.x), csw.fromY(p.y)]);
        else {
          const a = zPx(), b = wPx();
          api.setCursor(Math.hypot(p.x - a[0], p.y - a[1]) < 18 || Math.hypot(p.x - b[0], p.y - b[1]) < 18 ? 'grab' : (csz.inside(p.x, p.y) || csw.inside(p.x, p.y) ? 'pointer' : 'default'));
        }
        if (drag) { api.setCursor('grabbing'); S.cz[S.cf] = z.slice(); }
      },
      up() { drag = null; S.cz[S.cf] = z.slice(); }
    });

    api.frame(() => {
      const w = fz(), d1 = F.df(z), mag = cx.abs(d1), crit = mag < 1e-12;
      const rot = crit ? 0 : api.deg(cx.arg(d1));
      g.clear();
      panelFrame(api, csz, 'z 平面（拖动黄点）', C.amber);
      panelFrame(api, csw, `w = ${F.label} 平面`, C.rose);

      // —— z 平面
      csz.clip(() => {
        faintAxes(api, csz);
        lines.forEach(L => strokeSegs(ctx, L.zs, L.color, L.width, 0.85));
        if (S.cf === 'jou' || S.cf === 'inv') g.circle(csz.X(0), csz.Y(0), csz.sx, { stroke: '#f8fafc', width: 1.2, dash: [4, 4] });
        F.crit.forEach(c => { g.circle(csz.X(c[0]), csz.Y(c[1]), 5, { stroke: C.violet, width: 2 }); });
        if (S.cf === 'exp' && anchor && drag) {
          [1, -1].forEach(s => {
            const y = anchor[1] + s * TAU;
            if (y > csz.ymin && y < csz.ymax) {
              g.circle(csz.X(anchor[0]), csz.Y(y), 10, { stroke: C.amber, width: 1.5, dash: [3, 3] });
              g.text(s > 0 ? '+2πi' : '−2πi', csz.X(anchor[0]) + 14, csz.Y(y), { size: 10, color: C.amber });
            }
          });
          g.line(csz.X(anchor[0]), csz.Y(anchor[1]), csz.X(z[0]), csz.Y(z[1]), { color: C.amber, width: 1, dash: [3, 4], alpha: 0.7 });
        }
      });
      // 小方格（以 z 为左下角）及其像
      const h = 22 / csz.sx, N = 14;
      const sq = [];
      const corners = [[0, 0], [h, 0], [h, h], [0, h], [0, 0]];
      for (let e = 0; e < 4; e++) for (let k = 0; k < N; k++) {
        const t = k / N;
        sq.push([z[0] + api.lerp(corners[e][0], corners[e + 1][0], t), z[1] + api.lerp(corners[e][1], corners[e + 1][1], t)]);
      }
      sq.push(sq[0]);
      csz.clip(() => {
        g.poly(sq.map(q => [csz.X(q[0]), csz.Y(q[1])]), { fill: api.alpha(C.amber, 0.25), stroke: C.amber, width: 1.5 });
        const zp = zPx(), m = 7;
        g.poly([[zp[0] + m, zp[1]], [zp[0] + m, zp[1] - m], [zp[0], zp[1] - m]], { stroke: '#fff', width: 1.2 });
        handle(g, zp[0], zp[1], C.amber);
      });
      // —— w 平面
      const wsq = sq.map(F.f);
      const okSq = wsq.every(q => Number.isFinite(q[0]) && Number.isFinite(q[1]) && Math.abs(q[0]) < 60 && Math.abs(q[1]) < 60);
      csw.clip(() => {
        faintAxes(api, csw);
        lines.forEach(L => strokeSegs(ctx, L.ws, L.color, L.width, 0.85));
        if (S.cf === 'jou') g.line(csw.X(-2), csw.Y(0), csw.X(2), csw.Y(0), { color: '#f8fafc', width: 2.5, dash: [5, 4] });
        if (S.cf === 'inv') g.circle(csw.X(0), csw.Y(0), csw.sx, { stroke: '#f8fafc', width: 1.2, dash: [4, 4] });
        if (okSq) g.poly(wsq.map(q => [csw.X(q[0]), csw.Y(q[1])]), { fill: api.alpha(C.rose, 0.25), stroke: C.rose, width: 1.5 });
        // 切线夹角
        const wp = wPx();
        let a0, span;
        if (crit) { a0 = cx.arg(F.d2(z)); span = Math.PI; } else { a0 = cx.arg(d1); span = Math.PI / 2; }
        g.arc(wp[0], wp[1], 16, a0, a0 + span, { color: C.sky, width: 2.5 });
        const am = a0 + span / 2;
        g.text(crit ? '180°' : '90°', wp[0] + 30 * Math.cos(am), wp[1] - 30 * Math.sin(am), { size: 11, weight: 700, color: C.sky, align: 'center', bg: C.panel });
        handle(g, wp[0], wp[1], C.rose);
      });

      const dy = anchor ? z[1] - anchor[1] : 0;
      const ro = [
        { k: 'z', v: fmtC(api, z), c: C.amber },
        { k: 'w = f(z)', v: fmtC(api, w), c: C.rose },
        { k: '放大倍数 |f′(z)|', v: api.fmt(mag, 3), c: C.emerald },
        { k: '旋转角 arg f′(z)', v: crit ? '—' : `${minus(api.fmt(rot, 1))}°`, c: C.violet },
        { k: '直角变成', v: crit ? '180°（加倍）' : '90°（保持）', c: C.sky }
      ];
      if (S.cf === 'exp' && drag && anchor) ro[4] = { k: '竖直移动 Δy', v: `${minus(api.fmt(dy, 2))}（2π≈6.28）`, c: C.amber };
      api.readout(ro);

      // —— 发现
      const magS = api.fmt(mag, 2), rotS = minus(api.fmt(rot, 0));
      if (crit && S.cf === 'sq') {
        api.insight('z = 0 处 <b>f′(0) = 0</b>：方向 1 被映成 1² = 1，方向 i 被映成 i² = −1 —— 夹角从 <b>90° 变成 180°，角度加倍</b>。f′ = 0 的点叫<b>临界点</b>，共形（保角）性质只在这里失效；放大倍数 |f′| 也变成 0。', 'good');
        api.complete('c_crit');
      } else if (crit && S.cf === 'jou') {
        api.insight(`z = ${z[0] > 0 ? '1' : '−1'} 处 f′(z) = 1 − 1/z² = 0，又是临界点：直角被张成 180°。在「机翼」模式里，正是 z = 1 处的角度加倍造出了机翼<b>尖锐的后缘</b>。`, 'good');
      } else if (S.cf === 'exp' && anchor && Math.abs(z[0] - anchor[0]) < 0.06 && Math.abs(Math.abs(dy) - TAU) < 0.06) {
        api.insight(`z 竖直移动了 ${dy > 0 ? '+' : '−'}2π，像点却<b>回到了原处</b>：e<sup>z+2πi</sup> = eᶻ · e<sup>2πi</sup> = eᶻ（因为 e<sup>2πi</sup> = cos 2π + i sin 2π = 1）。eᶻ 以 2πi 为周期——这正是欧拉公式的几何含义。`, 'good');
        api.complete('c_period');
      } else if (S.cf === 'sq') {
        if (cx.abs(z) < 0.35) api.insight(`越靠近原点，|f′(z)| = 2|z| = ${magS} 越小，小方格的像被挤得越弯——“近似正方形”只在越来越小的范围内成立。继续把黄点拖到正中央的 <b>0</b>（紫圈）看看会发生什么。`, 'warn');
        else api.insight(`在 z 附近，z² 的效果 ≈ <b>乘以复数 f′(z) = 2z</b>：放大 <b>${magS}</b> 倍、旋转 <b>${rotS}°</b>。所以小方格的像仍近似是正方形，<b>直角保持直角</b>——这就是「共形」。横线变成开口向右的抛物线、竖线变成开口向左的抛物线，它们依然处处垂直相交。`);
      } else if (S.cf === 'inv') {
        api.insight(`1/z = z̄ / |z|²：先关于单位圆（白虚线）“反演”，再关于实轴翻折。不过原点的直线 → <b>过原点的圆</b>，圆与圆仍处处垂直相交。|f′(z)| = 1/|z|² = ${magS}：离原点越近放得越大。`);
      } else if (S.cf === 'exp') {
        api.insight(`eᶻ = eˣ(cos y + i sin y)：竖线 x = c → 半径 eᶜ 的<b>圆</b>，横线 y = c → 倾角为 c 的<b>射线</b>；放大倍数 |f′| = eˣ = ${magS}。从底部出发，按住黄点<b>竖直向上</b>拖动 2π（拖动时出现的虚线圈处），看像点怎么走。`);
      } else {
        api.insight('z + 1/z 把<b>单位圆</b>（白虚线）压扁成线段 [−2, 2]：z = e<sup>iθ</sup> ↦ e<sup>iθ</sup> + e<sup>−iθ</sup> = 2cos θ。单位圆外的同心圆 → 椭圆，射线 → 双曲线，仍处处垂直。紫圈 z = ±1 是 f′ = 0 的临界点——拖过去试试。');
      }
    });
  }

  function airfoil(api) {
    const { g, C, W, store: S } = api;
    const ctx = g.ctx;
    if (S.ja == null) { S.ja = 0.1; S.jb = 0; S.jal = 5; S.jflow = true; }
    const { csz, csw } = twoPanels(api, [-2.3, 2.3, -2.3, 2.3], [-3.2, 3.2, -3.2, 3.2]);
    const sa = api.slider({ label: '厚度 a', min: 0, max: 0.3, step: 0.01, value: S.ja, onInput: v => { S.ja = v; recompute(); } });
    const sb = api.slider({ label: '弯度 b', min: -0.3, max: 0.3, step: 0.01, value: S.jb, onInput: v => { S.jb = v; recompute(); } });
    api.slider({ label: '攻角 α', min: -10, max: 15, step: 1, value: S.jal, unit: '°', onInput: v => { S.jal = v; recompute(); } });
    api.toggle({ label: '显示气流', value: S.jflow, onChange: v => { S.jflow = v; } });

    const U = 1;
    let c0, R, al, Gam, beta, circleZ, foilW, streamZ = [], streamW = [], chord = 4, thick = 0, camber = 0, CL = 0;
    const f = z => cx.add(z, cx.inv(z));
    function vel(z) { // 复速度 dF/dζ（圆柱绕流 + 环量）
      const s = [z[0] - c0[0], z[1] - c0[1]];
      const is = cx.inv(s), is2 = cx.mul(is, is);
      const t2 = cx.mul([R * R * Math.cos(al), R * R * Math.sin(al)], is2);
      const circ = cx.mul([0, Gam / TAU], is);
      return [U * Math.cos(al) - t2[0] + circ[0], -U * Math.sin(al) - t2[1] + circ[1]];
    }
    function recompute() {
      const a = S.ja, b = S.jb;
      c0 = [-a, b];
      R = Math.hypot(1 + a, b);
      al = api.rad(S.jal);
      beta = Math.atan2(b, 1 + a);
      Gam = 4 * Math.PI * U * R * Math.sin(al + beta);      // 库塔条件：z = 1 处流速为 0
      circleZ = []; const fw = [];
      for (let k = 0; k <= 360; k++) {
        const t = k / 360 * TAU, p = [c0[0] + R * Math.cos(t), c0[1] + R * Math.sin(t)];
        circleZ.push(p); fw.push(f(p));
      }
      foilW = fw;
      // 弦长、厚度、弯度（数值测量）
      let xmin = Infinity, xmax = -Infinity;
      fw.forEach(p => { xmin = Math.min(xmin, p[0]); xmax = Math.max(xmax, p[0]); });
      chord = xmax - xmin;
      const NB = 60, lo = new Array(NB).fill(Infinity), hi = new Array(NB).fill(-Infinity);
      fw.forEach(p => { const i = Math.min(NB - 1, Math.floor((p[0] - xmin) / chord * NB)); lo[i] = Math.min(lo[i], p[1]); hi[i] = Math.max(hi[i], p[1]); });
      thick = 0; camber = 0;
      for (let i = 0; i < NB; i++) if (hi[i] >= lo[i]) { thick = Math.max(thick, hi[i] - lo[i]); const m = (hi[i] + lo[i]) / 2; if (Math.abs(m) > Math.abs(camber)) camber = m; }
      CL = 2 * Gam / (U * chord);
      // 流线：从上游一排起点沿速度方向追踪
      streamZ = []; streamW = [];
      const dir = [Math.cos(al), Math.sin(al)], nrm = [-Math.sin(al), Math.cos(al)];
      for (let s = -3.2; s <= 3.21; s += 0.4) {
        let p = [-3.9 * dir[0] + s * nrm[0], -3.9 * dir[1] + s * nrm[1]];
        const pts = [p];
        for (let k = 0; k < 420; k++) {
          const v1 = vel(p), u1 = [v1[0], -v1[1]], n1 = Math.hypot(u1[0], u1[1]);
          if (!(n1 > 1e-6)) break;
          const mid = [p[0] + 0.02 * u1[0] / n1, p[1] + 0.02 * u1[1] / n1];
          const v2 = vel(mid), u2 = [v2[0], -v2[1]], n2 = Math.hypot(u2[0], u2[1]);
          if (!(n2 > 1e-6)) break;
          p = [p[0] + 0.04 * u2[0] / n2, p[1] + 0.04 * u2[1] / n2];
          if (Math.hypot(p[0] - c0[0], p[1] - c0[1]) < R) break;
          pts.push(p);
          if (Math.hypot(p[0], p[1]) > 4.6) break;
        }
        streamZ.push(toSegs(pts, csz, 1e9));
        streamW.push(toSegs(pts.map(f), csw, 1e9));
      }
    }
    recompute();

    // 气流微团：在 ζ 平面中推进，但速度取机翼周围（w 平面）真实流速对应的原像速度
    const parts = [];
    const outside = p => Math.hypot(p[0] - c0[0], p[1] - c0[1]) > R * 1.02;
    function spawn(pt, anywhere) {
      const dir = [Math.cos(al), Math.sin(al)], nrm = [-Math.sin(al), Math.cos(al)];
      for (let tries = 0; tries < 20; tries++) {
        const along = anywhere ? api.rand(-3.6, 3.4) : api.rand(-4, -3.6), across = api.rand(-3.4, 3.4);
        const p = [along * dir[0] + across * nrm[0], along * dir[1] + across * nrm[1]];
        if (outside(p)) { pt.z = p; return; }
      }
      pt.z = [-4, 3];
    }
    for (let i = 0; i < 90; i++) { const pt = {}; spawn(pt, true); parts.push(pt); }
    function zdot(z) {
      const Fp = vel(z), fp = cx.sub([1, 0], cx.inv(cx.mul(z, z)));
      const q = cx.mul(Fp, cx.inv(fp));          // dF/dw
      const v = cx.mul([q[0], -q[1]], cx.inv(fp)); // dζ/dt = conj(dF/dw) / f′(ζ)
      const n = Math.hypot(v[0], v[1]);
      if (!Number.isFinite(n)) return [0, 0];
      return n > 4 ? [v[0] * 4 / n, v[1] * 4 / n] : v;
    }

    let drag = false;
    const cPx = () => [csz.X(c0[0]), csz.Y(c0[1])];
    const setCenter = p => {
      S.ja = api.clamp(Math.round(-csz.fromX(p.x) * 100) / 100, 0, 0.3);
      S.jb = api.clamp(Math.round(csz.fromY(p.y) * 100) / 100, -0.3, 0.3);
      sa.value = S.ja; sb.value = S.jb;
      recompute();
    };
    api.pointer({
      down(p) {
        const c = cPx();
        if (Math.hypot(p.x - c[0], p.y - c[1]) < 22 || (csz.inside(p.x, p.y) && Math.hypot(csz.fromX(p.x) - c0[0], csz.fromY(p.y) - c0[1]) < R)) { drag = true; setCenter(p); }
      },
      move(p) {
        if (drag) { setCenter(p); api.setCursor('grabbing'); return; }
        const c = cPx();
        api.setCursor(Math.hypot(p.x - c[0], p.y - c[1]) < 22 ? 'grab' : 'default');
      },
      up() { drag = false; }
    });

    api.frame(dt => {
      g.clear();
      panelFrame(api, csz, 'ζ 平面：圆柱绕流', C.sky);
      panelFrame(api, csw, 'w = ζ + 1/ζ：机翼绕流', C.emerald);
      // 推进气流微团
      if (S.jflow) {
        const h = Math.min(dt, 0.05) * 0.9;
        parts.forEach(pt => {
          for (let k = 0; k < 2; k++) {
            const v = zdot(pt.z);
            pt.z = [pt.z[0] + v[0] * h / 2, pt.z[1] + v[1] * h / 2];
          }
          const along = pt.z[0] * Math.cos(al) + pt.z[1] * Math.sin(al);
          if (!outside(pt.z) || along > 3.6 || Math.hypot(pt.z[0], pt.z[1]) > 5.2) spawn(pt, false);
        });
      }
      // ζ 平面
      csz.clip(() => {
        faintAxes(api, csz);
        g.circle(csz.X(0), csz.Y(0), csz.sx, { stroke: '#f8fafc', width: 1, dash: [4, 4], alpha: 0.6 });
        if (S.jflow) streamZ.forEach(s => strokeSegs(ctx, s, C.sky, 1, 0.35));
        g.poly(circleZ.map(p => [csz.X(p[0]), csz.Y(p[1])]), { fill: api.alpha(C.sky, 0.22), stroke: C.sky, width: 2 });
        if (S.jflow) parts.forEach(pt => g.dot(csz.X(pt.z[0]), csz.Y(pt.z[1]), 1.8, '#e0f2fe'));
        g.dot(csz.X(1), csz.Y(0), 4.5, C.rose);
        g.text('1', csz.X(1) + 7, csz.Y(0) + 10, { size: 10, color: C.rose, weight: 700 });
        g.dot(csz.X(-1), csz.Y(0), 3.5, C.violet);
        g.text('−1', csz.X(-1) - 6, csz.Y(0) + 11, { size: 10, color: C.violet, align: 'right' });
        const c = cPx();
        g.line(c[0], c[1], csz.X(1), csz.Y(0), { color: C.amber, width: 1, dash: [3, 3], alpha: 0.8 });
        handle(g, c[0], c[1], C.amber, 7);
        g.text(`圆心 (${minus(api.fmt(c0[0], 2))}, ${minus(api.fmt(c0[1], 2))})`, csz.left + 6, csz.top + csz.height - 12, { size: 10, color: C.amber, mono: true });
      });
      // w 平面
      csw.clip(() => {
        faintAxes(api, csw);
        if (S.jflow) streamW.forEach(s => strokeSegs(ctx, s, C.sky, 1, 0.35));
        g.poly(foilW.map(p => [csw.X(p[0]), csw.Y(p[1])]), { fill: api.alpha(C.emerald, 0.3), stroke: C.emerald, width: 2, close: true });
        if (S.jflow) parts.forEach(pt => { const w = f(pt.z); if (Number.isFinite(w[0])) g.dot(csw.X(w[0]), csw.Y(w[1]), 1.8, '#e0f2fe'); });
        g.dot(csw.X(2), csw.Y(0), 4.5, C.rose);
        g.text('后缘 w=2', csw.X(2) - 4, csw.Y(0) + 14, { size: 10, color: C.rose, align: 'right' });
        // 来流方向
        const ax = csw.left + 14, ay = csw.top + 18;
        g.arrow(ax, ay, ax + 30 * Math.cos(al), ay - 30 * Math.sin(al), { color: C.text, width: 1.6 });
        g.text(`来流 α=${minus(String(S.jal))}°`, ax + 36, ay, { size: 10, color: C.muted });
      });

      const flat = S.ja === 0 && S.jb === 0;
      api.readout([
        { k: '圆心 (−a, b)', v: `(${minus(api.fmt(c0[0], 2))}, ${minus(api.fmt(c0[1], 2))})`, c: C.amber },
        { k: '半径 R = |1 − 圆心|', v: api.fmt(R, 3), c: C.sky },
        { k: '厚度/弦长', v: `${api.fmt(thick / chord * 100, 1)}%`, c: C.emerald },
        { k: '弯度/弦长', v: `${minus(api.fmt(camber / chord * 100, 1))}%`, c: C.emerald },
        { k: '升力系数 C_L', v: minus(api.fmt(CL, 2)), c: C.rose }
      ]);
      if (flat) {
        api.insight('圆心在原点时，圆就是<b>单位圆</b>，而 z + 1/z 把单位圆压成线段 [−2, 2]（z = e<sup>iθ</sup> ↦ 2cos θ）：得到一块<b>没有厚度的平板</b>。', 'good');
        api.complete('c_flat');
      } else if (S.ja >= 0.05 && S.jb >= 0.05) {
        api.insight(`圆心左移 a（→ 厚度）、上移 b（→ 弯度），得到一个真正的<b>儒科夫斯基翼型</b>。圆始终经过 z = 1，而那里 f′ = 0、角度加倍，所以后缘是尖的。即使攻角为 0，弯度也带来升力（C<sub>L</sub> ≈ ${api.fmt(CL, 2)}）。`, 'good');
        api.complete('c_wing');
      } else if (S.jb === 0) {
        api.insight('圆心沿实轴左移 a：圆比单位圆略大、只在 z = 1 处与它相切 → <b>对称翼型</b>（有厚度、无弯度）。尖后缘来自 z = 1 处 f′(1) = 0 的“角度加倍”。再把圆心往上拖试试。');
      } else {
        api.insight(`圆柱周围的流动有简单公式；共形映射 w = ζ + 1/ζ 把它整个“搬”到机翼周围——这正是儒科夫斯基在 20 世纪初计算机翼升力的方法。环量按<b>库塔条件</b>选取：让气流从尖后缘平顺地离开。现在 C<sub>L</sub> ≈ ${minus(api.fmt(CL, 2))}。`);
      }
    });
  }

  defineLab('complex_analysis', {
    title: '共形映射 · 儒科夫斯基机翼',
    intro: '复变函数 w = f(z) 把一个平面上的点“搬”到另一个平面。能对复数求导的函数（<b>全纯函数</b>）有个神奇性质：在每一点附近它只做<b>放大 + 旋转</b>（乘以复数 f′(z)），所以小方格变成小方格、<b>直角保持直角</b>——这叫<b>共形映射</b>。工程师用它把机翼绕流变成简单的圆柱绕流。',
    modes: [
      { id: 'conformal', label: '共形映射' },
      { id: 'joukowski', label: '机翼' }
    ],
    steps: {
      conformal: [
        '选一个函数，拖动左边的<b style="color:#fbbf24">黄点 z</b>（也可以拖右边的<b style="color:#fb7185">像点 f(z)</b>）',
        '看<b style="color:#fbbf24">黄色小方格</b>的像（<b style="color:#fb7185">红色</b>）：只是被放大、旋转，直角（<b style="color:#38bdf8">蓝色弧</b>）保持 90°',
        '在 z² 下把点拖到原点、在 z + 1/z 下拖到 ±1（紫圈）：直角变成 180°',
        '在 eᶻ 下按住黄点竖直拖动 2π，看像点回到原处'
      ],
      joukowski: [
        '拖动左边的<b style="color:#fbbf24">圆心</b>（或用滑块）：圆始终经过 z = 1',
        '右边<b style="color:#34d399">绿色</b>是圆在 w = ζ + 1/ζ 下的像——一个机翼截面',
        'a 控制厚度、b 控制弯度；调攻角 α 观察气流和升力系数'
      ]
    },
    missions: [
      { id: 'c_crit', text: '在 z² 下把黄点拖到原点 0：直角变成 180°（角度加倍、|f′| = 0）' },
      { id: 'c_period', text: '在 eᶻ 下把黄点竖直移动 2π：像点回到原处（周期 2πi）' },
      { id: 'c_flat', text: '「机翼」模式：把圆心放回原点，机翼被压成线段 [−2, 2]' },
      { id: 'c_wing', text: '「机翼」模式：调出既有厚度又有弯度的机翼（a ≥ 0.05 且 b ≥ 0.05）' }
    ],
    setup(api) {
      if (api.mode === 'joukowski') return airfoil(api);
      return conformal(api);
    }
  });

  /* =============================================================================
   * 2. 理论物理与数学物理 physics
   * ========================================================================== */
  const GRAV = { earth: { g: 9.8, name: '地球' }, moon: { g: 1.62, name: '月球' } };

  function projectile(api) {
    const { g, C, W, H, store: S } = api;
    if (S.pv0 == null) { S.pv0 = 20; S.pth = 30; S.pg = 'earth'; S.trails = []; S.flight = null; S.view = null; }
    const narrow = W < 520;
    const kpx = Math.min(W, H) / 140;           // 速度箭头：每 m/s 的像素数
    const sv = api.slider({ label: '初速度 v₀', min: 5, max: 30, step: 1, value: S.pv0, unit: ' m/s', onInput: v => { S.pv0 = v; } });
    const st = api.slider({ label: '发射角 θ', min: 5, max: 85, step: 1, value: S.pth, unit: '°', onInput: v => { S.pth = v; } });
    api.choice({ label: '重力', value: S.pg, options: [{ value: 'earth', label: '地球 9.8' }, { value: 'moon', label: '月球 1.62' }], onChange: v => { S.pg = v; } });
    api.button('发射', launch, { primary: true });
    api.button('清除轨迹', () => { S.trails = []; });

    const theory = (v0, th, gg) => {
      const t = api.rad(th);
      return { R: v0 * v0 * Math.sin(2 * t) / gg, Hm: Math.pow(v0 * Math.sin(t), 2) / (2 * gg), T: 2 * v0 * Math.sin(t) / gg };
    };
    function launch() {
      const gg = GRAV[S.pg].g, t = api.rad(S.pth), th = theory(S.pv0, S.pth, gg);
      S.flight = { x: 0, y: 0, vx: S.pv0 * Math.cos(t), vy: S.pv0 * Math.sin(t), t: 0, g: gg, gk: S.pg, v0: S.pv0, th: S.pth, pts: [[0, 0]], marks: [], rate: Math.max(1, th.T / 2.4), T: th.T };
    }

    function view() {
      const cur = theory(S.pv0, S.pth, GRAV[S.pg].g);
      let X = Math.max(cur.R, 12), Y = Math.max(cur.Hm, 4);
      S.trails.forEach(tr => { X = Math.max(X, tr.R); Y = Math.max(Y, tr.Hm); });
      if (S.flight) { const f = theory(S.flight.v0, S.flight.th, S.flight.g); X = Math.max(X, f.R); Y = Math.max(Y, f.Hm); }
      return [X * 1.12, Y * 1.3];
    }
    // 等比例坐标（45° 看起来就是 45°），原点固定在左下角
    const mkCs = v => {
      const left = 34, top = 30, bottom = 26, width = W - left - 12, height = H - top - bottom;
      const s = Math.min(width / (v[0] * 1.03), height / (v[1] * 1.04));
      const xmin = -v[0] * 0.03, ymin = -v[1] * 0.04;
      return g.coords({ xmin, xmax: xmin + width / s, ymin, ymax: ymin + height / s, left, top, width, height });
    };
    let cs = mkCs(S.view || view());

    // 拖动发射箭头的尖端设置 v₀ 与 θ
    let drag = false;
    const tip = () => { const t = api.rad(S.pth); return [cs.X(0) + S.pv0 * kpx * Math.cos(t), cs.Y(0) - S.pv0 * kpx * Math.sin(t)]; };
    api.pointer({
      down(p) { const q = tip(); drag = Math.hypot(p.x - q[0], p.y - q[1]) < 18; },
      move(p) {
        if (drag) {
          const dx = p.x - cs.X(0), dy = cs.Y(0) - p.y;
          S.pth = api.clamp(Math.round(api.deg(Math.atan2(dy, dx))), 5, 85);
          S.pv0 = api.clamp(Math.round(Math.hypot(dx, dy) / kpx), 5, 30);
          sv.value = S.pv0; st.value = S.pth;
          api.setCursor('grabbing');
        } else {
          const q = tip();
          api.setCursor(Math.hypot(p.x - q[0], p.y - q[1]) < 18 ? 'grab' : 'default');
        }
      },
      up() { drag = false; }
    });

    let lastLanded = S.trails.length ? S.trails[S.trails.length - 1] : null;
    api.frame(dt => {
      // 视野平滑缩放
      const tv = view();
      if (!S.view) S.view = tv;
      const k = 1 - Math.exp(-dt * 4);
      S.view = [api.lerp(S.view[0], tv[0], k), api.lerp(S.view[1], tv[1], k)];
      cs = mkCs(S.view);

      // 数值积分（小步长）：x″ = 0，y″ = −g
      const F = S.flight;
      if (F) {
        let simT = dt * F.rate;
        const h = F.T / 600;
        while (simT > 0 && S.flight) {
          const s = Math.min(h, simT);
          simT -= s;
          const ny = F.y + F.vy * s - 0.5 * F.g * s * s;
          if (ny < 0 && F.t > 0) {
            const tau = (F.vy + Math.sqrt(F.vy * F.vy + 2 * F.g * F.y)) / F.g;
            F.x += F.vx * tau; F.t += tau; F.vy -= F.g * tau; F.y = 0;
            F.pts.push([F.x, 0]);
            const th = theory(F.v0, F.th, F.g);
            const tr = { v0: F.v0, th: F.th, gk: F.gk, g: F.g, pts: F.pts, R: F.x, Hm: th.Hm, Rth: th.R, T: F.t };
            S.trails.push(tr);
            if (S.trails.length > 6) S.trails.shift();
            lastLanded = tr;
            S.flight = null;
            break;
          }
          F.x += F.vx * s; F.y = Math.max(0, ny); F.vy -= F.g * s; F.t += s;
          if (F.pts.length < 2000) F.pts.push([F.x, F.y]);
          const mk = F.T / 10;
          if (F.t >= (F.marks.length + 1) * mk) F.marks.push([F.x, F.y]);
        }
      }

      g.clear();
      const gstep = api.niceStep(cs.xmax - cs.xmin, narrow ? 4 : 7);
      cs.grid(gstep);
      cs.axes({ xlabel: 'x (m)', ylabel: 'y (m)', xstep: gstep, ystep: gstep });
      g.text(`${GRAV[S.pg].name}：g = ${GRAV[S.pg].g} m/s²`, W - 12, 14, { size: 11, color: S.pg === 'moon' ? C.violet : C.emerald, align: 'right', weight: 700 });
      // 历史轨迹
      S.trails.forEach((tr, i) => {
        const col = tr.gk === 'moon' ? C.violet : C.emerald;
        const alpha = 0.35 + 0.65 * (i + 1) / S.trails.length;
        g.polyline(tr.pts.map(p => [cs.X(p[0]), cs.Y(p[1])]), { color: col, width: 1.8, alpha });
        g.dot(cs.X(tr.R), cs.Y(0), 3.5, col);
        const top = tr.pts.reduce((m, p) => (p[1] > m[1] ? p : m), tr.pts[0]);
        if (!narrow || i === S.trails.length - 1) g.text(`${tr.th}°`, cs.X(top[0]), cs.Y(top[1]) - 8, { size: 10, color: col, align: 'center', alpha });
      });
      // 理论落点
      const cur = theory(S.pv0, S.pth, GRAV[S.pg].g);
      const rx = cs.X(cur.R), ry = cs.Y(0);
      g.poly([[rx, ry], [rx - 5, ry + 9], [rx + 5, ry + 9]], { fill: C.amber });
      g.text(`理论 R=${api.fmt(cur.R, 1)}`, rx, ry - 12, { size: 10, color: C.amber, align: rx > W - 60 ? 'right' : 'center', bg: C.bg, bgAlpha: 0.7 });
      // 正在飞的球
      if (S.flight) {
        const f = S.flight;
        g.polyline(f.pts.map(p => [cs.X(p[0]), cs.Y(p[1])]), { color: '#f8fafc', width: 2 });
        f.marks.forEach(m => g.circle(cs.X(m[0]), cs.Y(m[1]), 3, { stroke: '#f8fafc', width: 1.2 }));
        const bx = cs.X(f.x), by = cs.Y(f.y);
        g.arrow(bx, by, bx + f.vx * kpx, by, { color: C.sky, width: 2.5 });
        g.arrow(bx, by, bx, by - f.vy * kpx, { color: C.rose, width: 2.5 });
        g.arrow(bx, by, bx + f.vx * kpx, by - f.vy * kpx, { color: C.amber, width: 1.5, alpha: 0.8 });
        g.circle(bx, by, 6, { fill: '#f8fafc' });
        if (f.rate > 1.05) g.text(`回放 ×${api.fmt(f.rate, 1)} 倍速`, 40, 14, { size: 10, color: C.muted });
      }
      // 发射箭头（可拖动）
      const q = tip();
      g.arrow(cs.X(0), cs.Y(0), q[0], q[1], { color: C.amber, width: 3 });
      g.arc(cs.X(0), cs.Y(0), 22, 0, api.rad(S.pth), { color: C.amber, width: 1.5 });
      g.text(`θ=${S.pth}°`, cs.X(0) + 26, cs.Y(0) - 9, { size: 10, color: C.amber });
      handle(g, q[0], q[1], C.amber, 7);

      const f = S.flight;
      api.readout([
        { k: '理论射程 R = v₀²sin2θ/g', v: `${api.fmt(cur.R, 2)} m`, c: C.amber },
        { k: '实测落点', v: lastLanded ? `${api.fmt(lastLanded.R, 2)} m（${lastLanded.th}°）` : '—', c: C.emerald },
        { k: '最高点 H', v: `${api.fmt(cur.Hm, 2)} m`, c: C.text },
        { k: 'vₓ', v: f ? `${api.fmt(f.vx, 1)} m/s` : `${api.fmt(S.pv0 * Math.cos(api.rad(S.pth)), 1)} m/s`, c: C.sky },
        { k: 'v_y', v: f ? `${minus(api.fmt(f.vy, 1))} m/s` : `${api.fmt(S.pv0 * Math.sin(api.rad(S.pth)), 1)} m/s`, c: C.rose }
      ]);

      // —— 闯关判定（都以“最近一次落地”为主角）
      const T = S.trails, L = lastLanded;
      const moonMate = L && T.find(o => o !== L && o.gk !== L.gk && o.v0 === L.v0 && o.th === L.th);
      const sameMate = L && T.find(o => o !== L && o.gk === L.gk && o.v0 === L.v0 && o.th !== L.th && o.th + L.th === 90);
      if (T.some(o => o.th === 45)) api.complete('p_max');
      if (sameMate) api.complete('p_same');
      if (moonMate) api.complete('p_moon');

      if (f) {
        api.insight(`水平方向不受力 ⇒ <b style="color:#38bdf8">vₓ</b> 始终不变（白圈每隔相同时间留一个，水平间距相等）；竖直方向受重力 ⇒ <b style="color:#fb7185">v_y</b> 每秒减少 g，上升变慢、再反向下落。由 F = ma 积分两次：x = v₀cosθ·t，y = v₀sinθ·t − ½gt²——一条抛物线。`);
      } else if (moonMate) {
        const e = L.gk === 'earth' ? L : moonMate, m = L.gk === 'moon' ? L : moonMate;
        api.insight(`同样的 v₀ 和 θ：月球射程 ${api.fmt(m.R, 1)} m ÷ 地球射程 ${api.fmt(e.R, 1)} m = <b>${api.fmt(m.R / e.R, 2)}</b> = 9.8 / 1.62。射程 R = v₀²sin2θ/g 与 g 成反比：重力越弱，飞得越远。`, 'good');
      } else if (sameMate) {
        api.insight(`${sameMate.th}° 和 ${L.th}° 互余，射程都是 <b>${api.fmt(L.R, 2)} m</b>：因为 sin 2θ = sin(180° − 2θ) = sin 2(90° − θ)。一个高抛、一个低抛，却落在同一点。`, 'good');
      } else if (lastLanded && lastLanded.th === 45) {
        api.insight(`45° 时 sin 2θ = sin 90° = 1 取到最大，所以<b>射程最远</b>：R = v₀²/g = ${api.fmt(lastLanded.R, 2)} m。（这是没有空气阻力时的结论。）`, 'good');
      } else if (lastLanded) {
        api.insight(`实测落点 ${api.fmt(lastLanded.R, 2)} m，理论公式 v₀²sin2θ/g = ${api.fmt(lastLanded.Rth, 2)} m —— 一步步数值积分 F = ma 的结果与公式吻合。换个角度再发射，比一比哪个角度飞得最远。`);
      } else {
        api.insight('拖动<b style="color:#fbbf24">黄色箭头</b>的尖端（或用滑块）设定初速度和角度，然后点「发射」。小球只受重力：a = F/m = (0, −g)。');
      }
    });
  }

  function spring(api) {
    const { g, C, W, H, store: S } = api;
    if (S.sk == null) { S.sk = 4; S.sm = 1; S.sc = 0; S.meas = []; }
    const narrow = W < 520;
    const sw = narrow ? Math.max(92, W * 0.3) : Math.max(150, W * 0.28);
    const top = 34, bottom = 20;
    const ys = g.coords({ xmin: 0, xmax: 1, ymin: -1.25, ymax: 1.25, left: 0, top, width: sw, height: H - top - bottom });
    const WIN = 10;
    const gx0 = sw + 34;
    let x = 0.7, v = 0, t = 0, dragging = false, hist = [], cross = null, ep = null;
    const newEpisode = () => { cross = null; ep = { maxA: 0, Ts: [] }; };
    newEpisode();
    api.slider({ label: '劲度 k', min: 1, max: 20, step: 0.5, value: S.sk, unit: ' N/m', onInput: val => { S.sk = val; newEpisode(); } });
    api.slider({ label: '质量 m', min: 0.25, max: 4, step: 0.25, value: S.sm, unit: ' kg', onInput: val => { S.sm = val; newEpisode(); } });
    api.slider({ label: '阻尼 c', min: 0, max: 6, step: 0.1, value: S.sc, onInput: val => { S.sc = val; newEpisode(); } });
    api.button('拉到 0.8 m 放手', () => { x = 0.8; v = 0; newEpisode(); });

    const bx = sw / 2;
    const blockH = () => 18 + 10 * Math.sqrt(S.sm);
    api.pointer({
      down(p) { if (Math.abs(p.x - bx) < 40 && Math.abs(p.y - ys.Y(x)) < blockH() / 2 + 12) { dragging = true; } },
      move(p) {
        if (dragging) { x = api.clamp(ys.fromY(p.y), -1.1, 1.1); v = 0; api.setCursor('grabbing'); }
        else api.setCursor(Math.abs(p.x - bx) < 40 && Math.abs(p.y - ys.Y(x)) < blockH() / 2 + 12 ? 'grab' : 'default');
      },
      up() { if (dragging) { dragging = false; v = 0; newEpisode(); } }
    });

    const acc = (xx, vv) => (-S.sk * xx - S.sc * vv) / S.sm;
    api.frame(dt => {
      const h = 1 / 600;
      let n = Math.max(1, Math.round(dt / h));
      for (let i = 0; i < n; i++) {
        const x0 = x;
        if (!dragging) {
          // RK4
          const k1x = v, k1v = acc(x, v);
          const k2x = v + k1v * h / 2, k2v = acc(x + k1x * h / 2, v + k1v * h / 2);
          const k3x = v + k2v * h / 2, k3v = acc(x + k2x * h / 2, v + k2v * h / 2);
          const k4x = v + k3v * h, k4v = acc(x + k3x * h, v + k3v * h);
          x += (k1x + 2 * k2x + 2 * k3x + k4x) * h / 6;
          v += (k1v + 2 * k2v + 2 * k3v + k4v) * h / 6;
        }
        t += h;
        if (!dragging) {
          ep.maxA = Math.max(ep.maxA, Math.abs(x));
          if (x0 < 0 && x >= 0 && ep.maxA > 0.03) {
            const tc = t - h + h * (-x0) / (x - x0);
            if (cross != null) {
              const T = tc - cross;
              ep.Ts.push(T);
              const rec = { m: S.sm, k: S.sk, c: S.sc, A: ep.maxA, T };
              S.meas.push(rec);
              if (S.meas.length > 40) S.meas.shift();
              ep.maxA = 0;
            }
            cross = tc;
          }
        }
      }
      hist.push([t, x]);
      while (hist.length && hist[0][0] < t - WIN) hist.shift();

      const T0 = TAU * Math.sqrt(S.sm / S.sk);
      const crit = 2 * Math.sqrt(S.sm * S.sk);
      const wd2 = S.sk / S.sm - Math.pow(S.sc / (2 * S.sm), 2);
      const Td = wd2 > 0 ? TAU / Math.sqrt(wd2) : Infinity;
      const Tm = ep.Ts.length ? ep.Ts[ep.Ts.length - 1] : null;

      g.clear();
      // 左：弹簧振子（竖直，向上为正）
      g.rect(8, 8, sw - 16, 8, { fill: C.faint });
      for (let i = 0; i < 6; i++) g.line(14 + i * (sw - 28) / 5, 8, 8 + i * (sw - 28) / 5, 2, { color: C.dim, width: 1 });
      const by = ys.Y(x), bh = blockH(), bw = 34 + 14 * Math.sqrt(S.sm);
      const y0 = 16, y1 = by - bh / 2, coils = 12;
      const pts = [[bx, y0], [bx, y0 + 6]];
      for (let i = 0; i < coils; i++) {
        const yy = y0 + 6 + (y1 - y0 - 12) * (i + 0.5) / coils;
        pts.push([bx + (i % 2 ? -12 : 12), yy]);
      }
      pts.push([bx, y1 - 6], [bx, y1]);
      g.polyline(pts, { color: C.muted, width: 2 });
      g.line(4, ys.Y(0), sw - 4, ys.Y(0), { color: C.dim, width: 1, dash: [4, 4] });
      g.text(narrow ? 'x=0' : '平衡位置 x=0', 6, ys.Y(0) - 8, { size: 10, color: C.dim });
      g.rect(bx - bw / 2, by - bh / 2, bw, bh, { fill: '#334155', stroke: dragging ? C.amber : '#f8fafc', width: 2, radius: 4 });
      g.text(`${S.sm} kg`, bx, by, { size: 10, color: C.text, align: 'center', weight: 700 });
      // 回复力箭头 F = −kx
      const Fv = -S.sk * x, fl = api.clamp(Fv * 6, -90, 90);
      if (Math.abs(fl) > 3) {
        const ax = bx + bw / 2 + 10;
        g.arrow(ax, by, ax, by - fl, { color: C.rose, width: 2.5 });
        g.text('F', ax + 6, by - fl / 2, { size: 11, color: C.rose, weight: 700 });
      }
      // 右：x(t) 曲线
      const tc = g.coords({ xmin: Math.max(0, t - WIN), xmax: Math.max(WIN, t), ymin: -1.25, ymax: 1.25, left: gx0, top, width: W - gx0 - 10, height: H - top - bottom });
      tc.grid(null, { xstep: 1, ystep: 0.5 });
      g.line(tc.left, tc.Y(0), tc.left + tc.width, tc.Y(0), { color: C.axis, width: 1 });
      g.line(tc.left, tc.top, tc.left, tc.top + tc.height, { color: C.axis, width: 1 });
      [1, -1].forEach(yv => g.text(minus(String(yv)), tc.left - 5, tc.Y(yv), { size: 10, color: C.dim, align: 'right', mono: true }));
      g.text('x (m)', tc.left + 4, top - 10, { size: 10, color: C.muted });
      g.text('t (s) →', tc.left + tc.width, tc.Y(0) + 12, { size: 10, color: C.muted, align: 'right' });
      g.line(bx + bw / 2, by, tc.X(t), tc.Y(x), { color: C.sky, width: 1, dash: [3, 4], alpha: 0.5 });
      tc.clip(() => g.polyline(hist.map(p => [tc.X(p[0]), tc.Y(p[1])]), { color: C.sky, width: 2.2 }));
      g.dot(tc.X(t), tc.Y(x), 4, C.sky);
      if (S.sc === 0 && Number.isFinite(T0)) g.text(`T₀ = 2π√(m/k) = ${api.fmt(T0, 2)} s`, W - 12, 16, { size: 11, color: C.amber, align: 'right', weight: 700 });

      api.readout([
        { k: '位移 x', v: `${minus(api.fmt(x, 2))} m`, c: C.sky },
        { k: '回复力 F = −kx', v: `${minus(api.fmt(Fv, 2))} N`, c: C.rose },
        { k: '测得周期', v: Tm ? `${api.fmt(Tm, 3)} s` : '测量中…', c: C.emerald },
        { k: '理论 T₀ = 2π√(m/k)', v: `${api.fmt(T0, 3)} s`, c: C.amber },
        { k: '有阻尼时周期', v: S.sc === 0 ? '同 T₀' : (Number.isFinite(Td) ? `${api.fmt(Td, 3)} s` : '不振荡'), c: C.violet }
      ]);

      // —— 闯关判定
      const M = S.meas.filter(r => r.c === 0);
      let massPair = null, ampPair = null;
      for (let i = 0; i < M.length; i++) for (let j = 0; j < M.length; j++) {
        const a = M[i], b = M[j];
        if (a.k === b.k && Math.abs(b.m - 4 * a.m) < 1e-9 && Math.abs(b.T / a.T - 2) < 0.08) massPair = [a, b];
        if (a.k === b.k && a.m === b.m && b.A >= 2 * a.A && Math.abs(b.T / a.T - 1) < 0.02) ampPair = [a, b];
      }
      if (massPair) api.complete('s_mass');
      if (ampPair) api.complete('s_amp');

      if (dragging) {
        api.insight(`你把物块拉到 x = ${minus(api.fmt(x, 2))} m：弹簧的回复力 <b style="color:#fb7185">F = −kx = ${minus(api.fmt(Fv, 2))} N</b>，方向总指向平衡位置，拉得越远拉力越大。松手看它怎么动。`);
      } else if (S.sc >= crit) {
        api.insight(`阻尼 c = ${api.fmt(S.sc, 1)} ≥ 2√(mk) = ${api.fmt(crit, 2)}：<b>过阻尼</b>，物块慢慢爬回平衡位置，不再来回振荡（汽车减震器就是这样设计的）。`, 'warn');
      } else if (S.sc > 0) {
        api.insight(`有阻尼：m·x″ = −kx − c·x′。振幅按 e<sup>−ct/(2m)</sup> 指数衰减，周期略长于 T₀（${Number.isFinite(Td) ? api.fmt(Td, 2) : '—'} s vs ${api.fmt(T0, 2)} s）。把 c 调回 0 再做周期实验。`);
      } else if (massPair && S.sm === massPair[1].m) {
        api.insight(`质量从 ${massPair[0].m} kg 变成 ${massPair[1].m} kg（4 倍），周期从 ${api.fmt(massPair[0].T, 2)} s 变成 ${api.fmt(massPair[1].T, 2)} s（约 <b>2 倍</b>）：T = 2π√(m/k) ∝ √m，√4 = 2。越重越“懒”，摆得越慢。`, 'good');
      } else if (ampPair && ep.Ts.length) {
        api.insight('振幅差了一倍多，周期却几乎一样——<b>周期与振幅无关</b>（等时性）。原因：F = −kx 是线性的，拉远一倍，力也大一倍，跑一圈的时间不变。', 'good');
      } else {
        api.insight(`牛顿第二定律 F = ma 加上胡克定律 F = −kx，得到微分方程 <b>m·x″ = −kx</b>。它的解是 x = A·cos(ωt)，ω = √(k/m)，周期 T₀ = 2π√(m/k) = ${api.fmt(T0, 2)} s${Tm ? `；实测 ${api.fmt(Tm, 3)} s` : ''}。`);
      }
    });
  }

  defineLab('physics', {
    title: '牛顿第二定律实验台：抛体与弹簧',
    intro: '物理定律几乎都写成<b>微分方程</b>。牛顿第二定律 <b>F = ma</b> 说：力决定加速度（位置的二阶导数）。知道了力，一步步“积分”就能算出物体未来的整个运动——抛出的球画出抛物线，弹簧上的物块做正弦振动。',
    modes: [
      { id: 'projectile', label: '抛体运动' },
      { id: 'spring', label: '弹簧振子' }
    ],
    steps: {
      projectile: [
        '拖动<b style="color:#fbbf24">黄色箭头</b>尖端（或滑块）设定初速度 v₀ 和角度 θ，点「发射」',
        '观察<b style="color:#38bdf8">蓝色 vₓ</b> 不变、<b style="color:#fb7185">红色 v_y</b> 均匀变化',
        '换不同角度、换到月球再发射，比较落点与<b style="color:#fbbf24">理论射程</b>'
      ],
      spring: [
        '上下拖动<b>物块</b>拉开弹簧，松手让它振动',
        '右边<b style="color:#38bdf8">蓝色曲线</b>记录 x(t)；读数里比较<b style="color:#34d399">测得周期</b>与<b style="color:#fbbf24">理论 T₀</b>',
        '改变 m、k、拉开的距离，看周期怎么变；加阻尼 c 看振幅衰减'
      ]
    },
    missions: [
      { id: 'p_max', text: '找到射程最远的发射角，并真的发射一次（无空气阻力）' },
      { id: 'p_same', text: '用同样的 v₀ 发射两个不同角度，让它们射程相同（各发射一次）' },
      { id: 'p_moon', text: '同样的 v₀、θ 在地球和月球各发射一次，比较射程（约 6 倍）' },
      { id: 's_mass', text: '弹簧振子（c = 0）：把 m 变成原来的 4 倍，测得周期约变为 2 倍' },
      { id: 's_amp', text: '弹簧振子（c = 0）：用相差 2 倍以上的振幅各测一次周期，发现周期不变' }
    ],
    setup(api) {
      if (api.mode === 'spring') return spring(api);
      return projectile(api);
    }
  });
  /* =============================================================================
   * 3. 数学化学与生物数学 biology_chem
   * ========================================================================== */
  const NICE_T = [30, 60, 90, 120, 150, 200, 250, 300, 365, 450, 600, 800, 1000, 1500];

  function sirMode(api) {
    const { g, C, W, H, store: S } = api;
    if (S.r0 == null) { S.r0 = 2.5; S.dur = 10; S.vac = 0; S.i0 = 0.1; S.cursor = null; }
    const narrow = W < 520;
    api.slider({ label: '基本再生数 R₀', min: 0.5, max: 6, step: 0.1, value: S.r0, onInput: v => { S.r0 = v; run(); } });
    api.slider({ label: '平均病程 1/γ', min: 3, max: 21, step: 1, value: S.dur, unit: ' 天', onInput: v => { S.dur = v; run(); } });
    api.slider({ label: '疫苗接种率 v', min: 0, max: 95, step: 1, value: S.vac, unit: '%', onInput: v => { S.vac = v; run(); } });
    api.slider({ label: '初始感染', min: 0.1, max: 5, step: 0.1, value: S.i0, unit: '%', onInput: v => { S.i0 = v; run(); } });
    const note = api.note('');

    let res = null;
    function run() {
      const gam = 1 / S.dur, bet = S.r0 * gam, i0 = S.i0 / 100, vac = S.vac / 100;
      let s = (1 - i0) * (1 - vac), i = i0, r = (1 - i0) * vac;
      const S0 = s, dt = 0.1, every = 5;
      const T = [0], SS = [s], II = [i], RR = [r];
      let t = 0, peakI = i, peakT = 0, tVis = null;
      const fs = (s_, i_) => -bet * s_ * i_, fi = (s_, i_) => bet * s_ * i_ - gam * i_;
      for (let n = 1; n <= 15000; n++) {
        // 四阶龙格–库塔（RK4）
        const a1 = fs(s, i), b1 = fi(s, i);
        const a2 = fs(s + a1 * dt / 2, i + b1 * dt / 2), b2 = fi(s + a1 * dt / 2, i + b1 * dt / 2);
        const a3 = fs(s + a2 * dt / 2, i + b2 * dt / 2), b3 = fi(s + a2 * dt / 2, i + b2 * dt / 2);
        const a4 = fs(s + a3 * dt, i + b3 * dt), b4 = fi(s + a3 * dt, i + b3 * dt);
        const ds = (a1 + 2 * a2 + 2 * a3 + a4) * dt / 6, di = (b1 + 2 * b2 + 2 * b3 + b4) * dt / 6;
        s += ds; i += di; r = 1 - s - i; t = n * dt;
        if (i > peakI) { peakI = i; peakT = t; }
        if (n % every === 0) { T.push(t); SS.push(s); II.push(i); RR.push(r); }
        if (tVis == null && ((peakT > 0 && t > peakT && i < peakI * 0.02) || (peakT === 0 && i < i0 * 0.05))) tVis = t;
        if (tVis != null && t > tVis * 1.6 && i < 1e-7) break;
      }
      if (tVis == null) tVis = t;
      let win = NICE_T.find(x => x >= tVis * 1.05) || 1500;
      if (peakT === 0) win = Math.min(win, 365);
      res = { T, SS, II, RR, S0, peakI, peakT, win, ever: i0 + (S0 - s), sEnd: s, Reff: S.r0 * S0 };
      const thr = 1 - 1 / S.r0;
      note.html = S.r0 > 1
        ? `群体免疫阈值 1 − 1/R₀ = <b style="color:#34d399">${api.fmt(thr * 100, 0)}%</b>：接种率超过它，有效再生数 R₀·S₀ < 1，疫情无法爆发。`
        : 'R₀ ≤ 1：即使没人接种，疫情也爆发不起来。';
    }
    run();

    const left = narrow ? 34 : 40;
    const cs = () => g.coords({ xmin: 0, xmax: res.win, ymin: 0, ymax: 1, left, top: 26, width: W - left - 12, height: H - 26 - 26 });
    let drag = false;
    api.pointer({
      down(p) { const c = cs(); if (c.inside(p.x, p.y)) { drag = true; S.cursor = api.clamp(Math.round(c.fromX(p.x)), 0, res.win); } },
      move(p) {
        const c = cs();
        api.setCursor(c.inside(p.x, p.y) ? 'ew-resize' : 'default');
        if (drag) S.cursor = api.clamp(Math.round(c.fromX(p.x)), 0, res.win);
      },
      up() { drag = false; }
    });
    const at = (arr, day) => {
      const k = api.clamp(day / (res.T[1] - res.T[0] || 0.5), 0, arr.length - 1);
      const k0 = Math.floor(k), k1 = Math.min(arr.length - 1, k0 + 1);
      return api.lerp(arr[k0], arr[k1], k - k0);
    };

    api.frame(() => {
      const c = cs();
      g.clear();
      c.grid(null, { xstep: api.niceStep(res.win, narrow ? 4 : 8), ystep: 0.25 });
      c.axes({ xstep: api.niceStep(res.win, narrow ? 4 : 8), ystep: 0.25, yfmt: y => `${Math.round(y * 100)}%`, xlabel: narrow ? '' : '天数', origin: false });
      // S = 1/R₀ 参考线
      if (S.r0 > 1) {
        const yl = 1 / S.r0;
        c.line(0, yl, res.win, yl, { color: C.blue, width: 1, dash: [5, 5], alpha: 0.7 });
        g.text('S = 1/R₀', c.X(res.win) - 4, c.Y(yl) - 8, { size: 10, color: C.blue, align: 'right' });
      }
      const n = res.T.length;
      const toPts = arr => { const out = []; for (let k = 0; k < n; k++) { if (res.T[k] > res.win) break; out.push([c.X(res.T[k]), c.Y(arr[k])]); } return out; };
      c.clip(() => {
        g.polyline(toPts(res.RR), { color: C.emerald, width: 2.2 });
        g.polyline(toPts(res.SS), { color: C.blue, width: 2.2 });
        g.polyline(toPts(res.II), { color: C.rose, width: 2.8 });
      });
      // 峰值
      const outbreak = res.peakT > 0;
      if (outbreak) {
        g.circle(c.X(res.peakT), c.Y(res.peakI), 4.5, { fill: C.rose, stroke: '#fff', width: 1.5 });
        const lx = c.X(res.peakT) + 8, alignR = lx > W - 120;
        g.text(`峰值 ${api.fmt(res.peakI * 100, 1)}%（第 ${Math.round(res.peakT)} 天）`, alignR ? c.X(res.peakT) - 8 : lx, c.Y(res.peakI) - 10, { size: 10, color: C.rose, align: alignR ? 'right' : 'left', bg: C.bg, bgAlpha: 0.7 });
      }
      // 图例
      const lg = [['S 易感', C.blue], ['I 感染', C.rose], ['R 康复/免疫', C.emerald]];
      let lx = left + 6;
      lg.forEach(([s, col]) => { g.line(lx, 12, lx + 14, 12, { color: col, width: 3 }); g.text(s, lx + 18, 12, { size: 10.5, color: col }); lx += g.measure(s, { size: 10.5 }) + 30; });
      // 时间游标
      const day = S.cursor == null ? Math.round(outbreak ? res.peakT : 0) : Math.min(S.cursor, res.win);
      const sv = at(res.SS, day), iv = at(res.II, day), rv = at(res.RR, day);
      g.line(c.X(day), c.top, c.X(day), c.top + c.height, { color: C.amber, width: 1.5, dash: [4, 3] });
      handle(g, c.X(day), c.top + c.height, C.amber, 6);
      const box = `第 ${day} 天  S ${api.fmt(sv * 100, 1)}%  I ${api.fmt(iv * 100, 1)}%  R ${api.fmt(rv * 100, 1)}%`;
      const bw = g.measure(box, { size: 10, mono: true });
      const bx = api.clamp(c.X(day) + 8, left, W - bw - 18);
      g.text(box, bx, c.top + c.height - 14, { size: 10, mono: true, color: C.text, bg: C.panel });

      const thr = 1 - 1 / S.r0;
      api.readout([
        { k: 'R₀ = β/γ', v: api.fmt(S.r0, 1), c: C.amber },
        { k: '有效再生数 R₀·S₀', v: api.fmt(res.Reff, 2), c: res.Reff < 1 ? C.emerald : C.rose },
        { k: '感染峰值', v: outbreak ? `${api.fmt(res.peakI * 100, 1)}% · 第 ${Math.round(res.peakT)} 天` : '不爆发', c: C.rose },
        { k: '最终累计感染', v: `${api.fmt(res.ever * 100, 1)}%`, c: C.violet },
        { k: '群体免疫阈值', v: S.r0 > 1 ? `${api.fmt(thr * 100, 0)}%` : '—', c: C.emerald }
      ]);

      if (S.r0 < 1 && !outbreak) api.complete('b_r0');
      if (S.r0 >= 2 && S.vac > 0 && !outbreak) api.complete('b_herd');
      const flat = S.r0 > 1.5 && outbreak && res.peakI < 0.10 && res.peakI > 1.5 * S.i0 / 100;
      if (flat) api.complete('b_flat');

      if (!outbreak && S.r0 < 1) {
        api.insight(`R₀ = ${api.fmt(S.r0, 1)} < 1：每个病人在康复前平均传染不到 1 个人，感染人数<b>从一开始就下降</b>——疫情无法爆发。`, 'good');
      } else if (!outbreak) {
        api.insight(`接种率 ${S.vac}% ≥ 阈值 ${api.fmt(thr * 100, 0)}%：易感者只剩 S₀ = ${api.fmt(res.S0 * 100, 0)}%，有效再生数 R₀·S₀ = ${api.fmt(res.Reff, 2)} < 1，病毒找不到足够的新宿主。这就是<b>群体免疫</b>：没接种的人也被保护了。`, 'good');
      } else if (flat) {
        api.insight(`峰值被压到 <b>${api.fmt(res.peakI * 100, 1)}%</b>、推迟到第 ${Math.round(res.peakT)} 天——同时生病的人少了，医院就不会被挤爆。这就是「<b>压平曲线</b>」：降低传染率（戴口罩、减少接触 → R₀ 变小）或部分接种都能做到。`, 'good');
      } else {
        api.insight(`I 在 S 降到 <b style="color:#60a5fa">1/R₀ = ${api.fmt(100 / S.r0, 0)}%</b>（蓝色虚线）的那一刻达到峰值：dI/dt = (βS − γ)I，S < γ/β = 1/R₀ 后 dI/dt < 0，每个病人平均传染不到 1 人，曲线开始回落。最终约 <b>${api.fmt(res.ever * 100, 0)}%</b> 的人被感染过。`);
      }
    });
  }

  const GS_PRESETS = {
    spots: { label: '斑点', F: 0.035, k: 0.065 },
    stripes: { label: '条纹', F: 0.029, k: 0.057 },
    holes: { label: '孔洞', F: 0.039, k: 0.058 },
    coral: { label: '珊瑚', F: 0.0545, k: 0.062 }
  };
  const GS_DU = 0.2097, GS_DV = 0.105;

  function turing(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.gs) S.gs = { F: 0.039, k: 0.058, preset: 'holes', speed: 16 };   // 默认孔洞：斑点、条纹留给学习者自己调出来
    const P = S.gs;
    const nx = Math.round(Math.sqrt(11000 * W / H)), ny = Math.round(11000 / nx), N = nx * ny;
    let U, V, U2 = new Float32Array(N), V2 = new Float32Array(N);
    const Lx = new Int32Array(nx), Rx = new Int32Array(nx);
    for (let i = 0; i < nx; i++) { Lx[i] = (i - 1 + nx) % nx; Rx[i] = (i + 1) % nx; }

    function seed(nSeeds) {
      U.fill(1); V.fill(0);
      for (let s = 0; s < nSeeds; s++) {
        const cxx = api.randInt(0, nx - 1), cyy = api.randInt(0, ny - 1);
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
          const id = ((cyy + dy + ny) % ny) * nx + (cxx + dx + nx) % nx;
          U[id] = 0.5; V[id] = 0.25 + 0.05 * Math.random();
        }
      }
      P.grid.steps = 0;
      cls = null;
    }
    let cls = null;
    if (P.grid && P.grid.nx === nx && P.grid.ny === ny) { U = P.grid.U; V = P.grid.V; }
    else { U = new Float32Array(N); V = new Float32Array(N); P.grid = { nx, ny, U, V, steps: 0 }; seed(14); }

    function step() {
      const F = P.F, K = P.k;
      for (let j = 0; j < ny; j++) {
        const row = j * nx, up = ((j - 1 + ny) % ny) * nx, dn = ((j + 1) % ny) * nx;
        for (let i = 0; i < nx; i++) {
          const id = row + i, u = U[id], v = V[id];
          const lu = U[row + Lx[i]] + U[row + Rx[i]] + U[up + i] + U[dn + i] - 4 * u;
          const lv = V[row + Lx[i]] + V[row + Rx[i]] + V[up + i] + V[dn + i] - 4 * v;
          const uvv = u * v * v;
          U2[id] = u + GS_DU * lu - uvv + F * (1 - u);
          V2[id] = v + GS_DV * lv + uvv - (F + K) * v;
        }
      }
      let t = U; U = U2; U2 = t; t = V; V = V2; V2 = t;
      P.grid.U = U; P.grid.V = V;
      P.grid.steps++;
    }

    // 图案分类：把 v > 0.2 的格子连成块，看块的个数与“圆度”
    const lab = new Int32Array(N), stack = new Int32Array(N);
    function classify() {
      lab.fill(-1);
      let on = 0, nComp = 0, sumA = 0, wq = 0;
      for (let k = 0; k < N; k++) if (V[k] > 0.2) on++;
      for (let k = 0; k < N; k++) {
        if (V[k] <= 0.2 || lab[k] >= 0) continue;
        let sp = 0, area = 0, per = 0;
        stack[sp++] = k; lab[k] = nComp;
        while (sp) {
          const c = stack[--sp]; area++;
          const x = c % nx, y = (c - x) / nx;
          const nb0 = y * nx + Lx[x], nb1 = y * nx + Rx[x], nb2 = ((y - 1 + ny) % ny) * nx + x, nb3 = ((y + 1) % ny) * nx + x;
          for (const nb of [nb0, nb1, nb2, nb3]) {
            if (V[nb] <= 0.2) per++;
            else if (lab[nb] < 0) { lab[nb] = nComp; stack[sp++] = nb; }
          }
        }
        sumA += area;
        wq += area * Math.min(1, 4 * Math.PI * area / Math.max(1, per * per));
        nComp++;
      }
      const frac = on / N, roundness = sumA ? wq / sumA : 0, meanA = nComp ? sumA / nComp : 0;
      let type = 'forming';
      if (frac < 0.003) type = 'empty';
      else if (P.grid.steps < 1500) type = 'forming';
      else if (nComp >= 12 && roundness >= 0.45 && meanA <= 150 && frac < 0.4) type = 'spots';
      else if (frac >= 0.2 && frac <= 0.62 && roundness <= 0.15) type = 'stripes';
      else if (frac > 0.62 && roundness <= 0.15) type = 'holes';
      else type = 'mixed';
      cls = { type, frac, nComp };
    }

    const sF = api.slider({ label: '补料率 F', min: 0.01, max: 0.08, step: 0.0005, value: P.F, format: v => v.toFixed(4), onInput: v => { P.F = v; P.preset = null; } });
    const sK = api.slider({ label: '衰减率 k', min: 0.045, max: 0.07, step: 0.0005, value: P.k, format: v => v.toFixed(4), onInput: v => { P.k = v; P.preset = null; } });
    api.choice({
      label: '预设', value: P.preset || '',
      options: Object.keys(GS_PRESETS).map(id => ({ value: id, label: GS_PRESETS[id].label })),
      onChange: id => { const pr = GS_PRESETS[id]; P.preset = id; P.F = pr.F; P.k = pr.k; sF.value = pr.F; sK.value = pr.k; seed(14); }
    });
    api.slider({ label: '速度', min: 2, max: 40, step: 2, value: P.speed, unit: ' 步/帧', onInput: v => { P.speed = v; } });
    api.button('重新播种', () => seed(14));
    api.button('清空', () => seed(0));

    const off = api.offscreen(nx, ny);
    const img = off.ctx.createImageData(nx, ny);
    const LUT = new Uint8Array(256 * 3);
    const stops = [[0, [7, 11, 20]], [0.3, [13, 74, 110]], [0.6, [45, 212, 191]], [0.85, [250, 204, 21]], [1, [255, 251, 235]]];
    for (let k = 0; k < 256; k++) {
      const x = k / 255;
      let s = 0;
      while (s < stops.length - 2 && x > stops[s + 1][0]) s++;
      const [x0, c0] = stops[s], [x1, c1] = stops[s + 1], tt = (x - x0) / (x1 - x0);
      for (let ch = 0; ch < 3; ch++) LUT[k * 3 + ch] = Math.round(c0[ch] + (c1[ch] - c0[ch]) * tt);
    }

    let painting = false;
    const paint = p => {
      const gx = Math.floor(p.x / W * nx), gy = Math.floor(p.y / H * ny);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (dx * dx + dy * dy > 5) continue;
        const id = ((gy + dy + ny * 4) % ny) * nx + (gx + dx + nx * 4) % nx;
        U[id] = 0.5; V[id] = 0.25;
      }
    };
    api.pointer({
      down(p) { painting = true; paint(p); },
      move(p) { api.setCursor('crosshair'); if (painting) paint(p); },
      up() { painting = false; }
    });

    let fc = 0;
    api.frame(() => {
      for (let s = 0; s < P.speed; s++) step();
      if (fc++ % 20 === 0) classify();
      const d = img.data;
      for (let k = 0; k < N; k++) {
        const li = Math.min(255, Math.max(0, (V[k] * 560) | 0)) * 3;
        d[k * 4] = LUT[li]; d[k * 4 + 1] = LUT[li + 1]; d[k * 4 + 2] = LUT[li + 2]; d[k * 4 + 3] = 255;
      }
      off.ctx.putImageData(img, 0, 0);
      g.clear();
      const ctx = g.ctx;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off.canvas, 0, 0, W, H);
      ctx.restore();

      const NAMES = { forming: '形成中…', empty: '消失（均匀）', spots: '斑点', stripes: '条纹 / 迷宫', holes: '孔洞', mixed: '混合 / 过渡' };
      const type = cls ? cls.type : 'forming';
      g.text(`F = ${P.F.toFixed(4)}   k = ${P.k.toFixed(4)}   第 ${P.grid.steps} 步`, 8, 14, { size: 11, mono: true, color: C.text, bg: C.bg, bgAlpha: 0.75 });
      g.text(`图案：${NAMES[type]}`, 8, 36, { size: 12, weight: 700, color: type === 'spots' || type === 'stripes' ? C.amber : C.text, bg: C.bg, bgAlpha: 0.75 });

      api.readout([
        { k: '补料率 F', v: P.F.toFixed(4), c: C.teal },
        { k: '衰减率 k', v: P.k.toFixed(4), c: C.teal },
        { k: '已模拟步数', v: String(P.grid.steps), c: C.muted },
        { k: '图案', v: NAMES[type], c: C.amber },
        { k: 'v 覆盖率', v: cls ? `${api.fmt(cls.frac * 100, 0)}%` : '—', c: C.yellow }
      ]);

      if (type === 'spots') api.complete('t_spots');
      if (type === 'stripes' && P.grid.steps >= 2000) api.complete('t_stripes');

      if (type === 'spots') api.insight('<b>斑点</b>（像猎豹）：亮色的 v 能自我复制（uv² 项：v 越多，造 v 越快），但它消耗的原料 u 扩散得比 v 快一倍——周围的原料被“抢光”，近处长不出新的 v。<b>局部激活、远程抑制</b>，于是 v 只能聚成一个个分开的斑点，还会不断分裂。', 'good');
      else if (type === 'stripes') api.insight('<b>条纹 / 迷宫</b>（像斑马）：方程一字未改，只是 F、k 稍有不同，斑点就连成了弯弯曲曲的条纹。图灵 1952 年的洞见：两种互相反应、扩散快慢不同的化学物质，会<b>自发</b>打破均匀、长出斑纹。', 'good');
      else if (type === 'holes') api.insight('<b>孔洞</b>：和斑点正好相反——v 占满了大部分区域，只留下一个个圆孔。同一类方程，参数一变，图案就“反色”。');
      else if (type === 'empty') api.insight('v 全部消失了：k 太大（v 衰减太快）或 F 太小（原料补充太慢）时，斑纹活不下来。点「重新播种」或选个预设，也可以直接在画布上画几笔。', 'warn');
      else if (type === 'mixed') api.insight('处于斑点与条纹之间的过渡状态——这个区域的 (F, k) 很敏感。再等等，或微调 F、k 看看它最终变成什么。');
      else api.insight('Gray–Scott 反应–扩散模型：u 是原料，v 是催化剂（u + 2v → 3v），两者都在扩散，u 扩散得快一倍。从几个小方块开始，看它们如何自己长成图案。在画布上拖动可以“滴入”更多 v。');
    });
  }

  defineLab('biology_chem', {
    title: '传染病 SIR 模型 · 图灵斑图',
    intro: '把“变化的速度”写成方程，就能预测生命现象。<b>SIR 模型</b>把人群分成易感 S、感染 I、康复 R 三组，用三个微分方程预测疫情曲线；<b>反应–扩散方程</b>则解释了斑马的条纹和猎豹的斑点如何从均匀的化学物质中自己长出来。',
    modes: [
      { id: 'sir', label: '传染病 SIR' },
      { id: 'turing', label: '图灵斑图' }
    ],
    steps: {
      sir: [
        '拖动 <b style="color:#fbbf24">R₀</b>（一个病人平均传染几人）和病程，观察<b style="color:#fb7185">感染曲线 I</b> 的峰值和日期',
        '把疫苗接种率调过<b style="color:#34d399">群体免疫阈值 1 − 1/R₀</b>，看疫情还能否爆发',
        '在图上拖动<b style="color:#fbbf24">黄色时间游标</b>查看某一天的 S、I、R'
      ],
      turing: [
        '选择预设或微调 F、k，等待图案长成（右下读数显示步数）',
        '在画布上按住拖动，可以“滴入”新的催化剂 v',
        '对比「斑点」和「条纹」：同一个方程，参数一变图案全变'
      ]
    },
    missions: [
      { id: 'b_r0', text: '把 R₀ 调到 1 以下：感染人数从一开始就下降，疫情不爆发' },
      { id: 'b_herd', text: '在 R₀ ≥ 2 时，把接种率调到群体免疫阈值以上，阻止爆发' },
      { id: 'b_flat', text: '压平曲线：在 R₀ > 1.5 时仍有疫情，但把峰值感染压到 10% 以下' },
      { id: 't_spots', text: '「图灵斑图」：长出斑点图案（像猎豹）' },
      { id: 't_stripes', text: '「图灵斑图」：长出条纹/迷宫图案（像斑马），至少模拟 2000 步' }
    ],
    setup(api) {
      if (api.mode === 'turing') return turing(api);
      return sirMode(api);
    }
  });

  /* =============================================================================
   * 4. 工程学与控制论 engineering
   * ========================================================================== */
  function pidLab(api) {
    const { g, C, W, H, store: S } = api;
    const M = 1, GR = 9.8, DRAG = 1.2, UMAX = 25, YMAX = 11, WIN = 20;
    if (S.kp == null) { S.kp = 8; S.ki = 0; S.kd = 0; S.r = 5; }
    const narrow = W < 520;
    const dw = narrow ? Math.max(118, Math.round(W * 0.36)) : Math.max(170, Math.round(W * 0.3));
    const top = 12, bottom = 22, ph = H - top - bottom;
    const ycs = g.coords({ xmin: 0, xmax: 1, ymin: -0.3, ymax: YMAX, left: 0, top, width: dw, height: ph });
    const gx0 = dw + 30;

    const skp = api.slider({ label: '比例 Kp', min: 0, max: 30, step: 0.5, value: S.kp, onInput: v => { S.kp = v; } });
    const ski = api.slider({ label: '积分 Ki', min: 0, max: 15, step: 0.5, value: S.ki, onInput: v => { S.ki = v; if (v === 0) Iterm = 0; } });
    const skd = api.slider({ label: '微分 Kd', min: 0, max: 12, step: 0.5, value: S.kd, onInput: v => { S.kd = v; } });
    const preset = (kp, ki, kd) => { S.kp = kp; S.ki = ki; S.kd = kd; skp.value = kp; ski.value = ki; skd.value = kd; reset(); };
    api.button('只用 P', () => preset(8, 0, 0));
    api.button('PI', () => preset(10, 3, 0));
    api.button('PID 调好的', () => preset(24, 5, 8), { primary: true });
    api.button('阵风', () => { gustT = 0.4; gustAt = t; });
    api.button('重置', reset);

    let y, v, Iterm, t, hist, ep, gustT = 0, gustAt = -99, last = { P: 0, I: 0, D: 0, u: 0 }, nextRec;
    function newEpisode(byUser = false) { ep = { t0: t, y0: y, r: S.r, maxOver: 0, lastOut: 0, byUser }; }
    function reset() { y = 0; v = 0; Iterm = 0; t = 0; hist = []; nextRec = 0; gustT = 0; gustAt = -99; newEpisode(); }
    reset();

    let drag = false;
    const nearTarget = p => Math.abs(p.y - ycs.Y(S.r)) < 14 && p.x < W - 8;
    const setTarget = p => {
      const r = api.clamp(Math.round(ycs.fromY(p.y) * 10) / 10, 1, 8);
      if (r !== S.r) { S.r = r; newEpisode(true); }
    };
    api.pointer({
      down(p) { if (nearTarget(p) || p.x < dw) { drag = true; setTarget(p); } },
      move(p) {
        if (drag) { setTarget(p); api.setCursor('grabbing'); }
        else api.setCursor(nearTarget(p) ? 'grab' : p.x < dw ? 'pointer' : 'default');
      },
      up() { drag = false; }
    });

    function stepSim(h) {
      const e = S.r - y;
      const P = S.kp * e, D = S.kd * (-v);              // 目标不变时 de/dt = −dy/dt
      const uRaw = P + Iterm + D;
      const u = api.clamp(uRaw, 0, UMAX);
      // 积分抗饱和：推力已顶到上限/下限且误差还在往同一方向推时，暂停积分
      if (!((uRaw > UMAX && e > 0) || (uRaw < 0 && e < 0))) Iterm = api.clamp(Iterm + S.ki * e * h, -UMAX, UMAX);
      const dist = gustT > 0 ? -14 : 0;
      if (gustT > 0) gustT -= h;
      const a = (u - M * GR - DRAG * v + dist) / M;
      v += a * h; y += v * h;
      if (y <= 0) { y = 0; if (v < 0) v = 0; }
      if (y >= YMAX) { y = YMAX; if (v > 0) v = 0; }
      t += h;
      last = { P, I: Iterm, D, u };
      const step = ep.r - ep.y0, dir = Math.sign(step) || 1;
      ep.maxOver = Math.max(ep.maxOver, (y - ep.r) * dir);
      if (Math.abs(y - ep.r) > 0.05 * Math.abs(step)) ep.lastOut = t - ep.t0;
    }

    api.frame(dt => {
      const h = 1 / 240, n = Math.max(1, Math.round(dt / h));
      for (let i = 0; i < n; i++) stepSim(h);
      if (t >= nextRec) { hist.push([t, y, S.r]); nextRec = t + 1 / 30; }
      while (hist.length && hist[0][0] < t - WIN - 1) hist.shift();

      // 稳定判定：最近 2 秒高度变化 < 3 cm
      let steady = false;
      if (t > 2.5) {
        let lo = Infinity, hi = -Infinity;
        for (let k = hist.length - 1; k >= 0 && hist[k][0] >= t - 2; k--) { lo = Math.min(lo, hist[k][1]); hi = Math.max(hi, hist[k][1]); }
        steady = hi - lo < 0.03 && y > 0.3;
      }
      const e = S.r - y;
      const stepSize = Math.abs(ep.r - ep.y0);
      const settled = stepSize >= 0.2 && (t - ep.t0) - ep.lastOut >= 1.5;
      const os = stepSize >= 0.2 ? Math.max(0, ep.maxOver) / stepSize * 100 : 0;

      g.clear();
      // —— 左：无人机
      g.rect(0, 0, dw, H, { fill: '#0b1426' });
      for (let m = 0; m <= 10; m += 2) g.line(0, ycs.Y(m), dw, ycs.Y(m), { color: C.grid, width: 1 });
      g.rect(0, ycs.Y(0), dw, H - ycs.Y(0), { fill: '#1c1917' });
      g.line(0, ycs.Y(0), dw, ycs.Y(0), { color: '#78716c', width: 2 });
      // 目标线（贯穿两侧）
      g.line(0, ycs.Y(S.r), W - 10, ycs.Y(S.r), { color: C.amber, width: 1.5, dash: [6, 5] });
      handle(g, dw - 14, ycs.Y(S.r), C.amber, 7);
      g.text(`目标 ${api.fmt(S.r, 1)} m`, dw - 26, ycs.Y(S.r) - 11, { size: 10, color: C.amber, align: 'right' });
      // 无人机
      const dx = dw * 0.58, dyp = ycs.Y(y) - 8;
      const flame = 4 + 26 * last.u / UMAX;
      [-1, 1].forEach(s => {
        const rx = dx + s * 22;
        g.poly([[rx - 4, dyp + 4], [rx + 4, dyp + 4], [rx, dyp + 4 + flame]], { fill: api.alpha(C.orange, 0.85) });
        g.line(rx - 11, dyp - 5, rx + 11, dyp - 5, { color: C.sky, width: 2.5 });
        g.line(rx, dyp - 5, rx, dyp, { color: C.muted, width: 1.5 });
      });
      g.line(dx - 22, dyp, dx + 22, dyp, { color: C.muted, width: 3 });
      g.rect(dx - 11, dyp - 4, 22, 9, { fill: C.sky, stroke: '#fff', width: 1.2, radius: 3 });
      if (gustT > 0) for (let k = 0; k < 3; k++) g.arrow(dx - 30 + k * 30, dyp - 46, dx - 30 + k * 30, dyp - 24, { color: '#e2e8f0', width: 1.5, alpha: 0.7 });
      // PID 各项推力条
      const bxL = 6, bwid = dw - 12, by0 = top + 4, rowH = 12;
      g.rect(bxL - 2, by0 - 2, bwid + 4, rowH * 4 + 6, { fill: C.bg, radius: 5, alpha: 0.75 });
      const mid = bxL + 14 + (bwid - 14) / 2, half = (bwid - 18) / 2;
      [['P', last.P, C.sky], ['I', last.I, C.violet], ['D', last.D, C.rose], ['u', last.u, C.amber]].forEach(([lb, val, col], k) => {
        const yy = by0 + k * rowH + 5;
        g.text(lb, bxL + 2, yy, { size: 10, color: col, weight: 700 });
        const len = api.clamp(val / UMAX, -1, 1) * half;
        g.rect(Math.min(mid, mid + len), yy - 4, Math.abs(len), 8, { fill: col, alpha: 0.85 });
      });
      g.line(mid, by0, mid, by0 + rowH * 4, { color: C.dim, width: 1 });
      const mgx = mid + GR / UMAX * half;
      g.line(mgx, by0, mgx, by0 + rowH * 4, { color: '#fff', width: 1, dash: [2, 2] });
      g.text('mg', mgx + 2, by0 + rowH * 4 + 6, { size: 10, color: C.muted });

      // —— 右：高度–时间曲线
      const t0 = Math.max(0, t - WIN);
      const tc = g.coords({ xmin: t0, xmax: t0 + WIN, ymin: -0.3, ymax: YMAX, left: gx0, top, width: W - gx0 - 10, height: ph });
      tc.grid(null, { xstep: 5, ystep: 2 });
      g.line(tc.left, tc.Y(0), tc.left + tc.width, tc.Y(0), { color: C.axis, width: 1 });
      g.line(tc.left, tc.top, tc.left, tc.top + tc.height, { color: C.axis, width: 1 });
      for (let m = 2; m <= 10; m += 2) g.text(String(m), tc.left - 4, tc.Y(m), { size: 10, color: C.dim, align: 'right', mono: true });
      g.text('高度 (m)', tc.left + 4, tc.top + 6, { size: 10, color: C.muted });
      g.text(`t = ${api.fmt(t, 0)} s`, tc.left + tc.width - 2, tc.Y(0) + 12, { size: 10, color: C.muted, align: 'right' });
      tc.clip(() => {
        g.polyline(hist.map(p => [tc.X(p[0]), tc.Y(p[2])]), { color: C.amber, width: 1.2, dash: [4, 4], alpha: 0.8 });
        g.polyline(hist.map(p => [tc.X(p[0]), tc.Y(p[1])]), { color: C.sky, width: 2.2 });
      });
      g.dot(tc.X(t), tc.Y(y), 4, C.sky);
      if (gustAt > t - WIN && gustAt > 0) g.text('阵风', tc.X(gustAt), tc.top + 18, { size: 10, color: '#e2e8f0', align: 'center' });
      if (steady && Math.abs(e) > 0.08) {
        const xx = tc.X(t) - 6;
        g.line(xx, tc.Y(y), xx, tc.Y(S.r), { color: C.rose, width: 2 });
        g.text(`稳态误差 ${api.fmt(e, 2)} m`, xx - 4, (tc.Y(y) + tc.Y(S.r)) / 2, { size: 10, color: C.rose, align: 'right', bg: C.bg, bgAlpha: 0.75 });
      }

      api.readout([
        { k: '高度 / 目标', v: `${api.fmt(y, 2)} / ${api.fmt(S.r, 1)} m`, c: C.sky },
        { k: '误差 e = r − y', v: `${minus(api.fmt(e, 2))} m`, c: C.rose },
        { k: '推力 u', v: `${api.fmt(last.u, 1)} N（mg = 9.8）`, c: C.amber },
        { k: '超调量', v: stepSize >= 0.2 ? `${api.fmt(os, 1)}%` : '—', c: C.violet },
        { k: '调节时间(±5%)', v: settled ? `${api.fmt(ep.lastOut, 1)} s` : '—', c: C.emerald },
        { k: '稳态误差', v: steady ? `${minus(api.fmt(e, 2))} m` : '未稳定', c: C.text }
      ]);

      if (S.ki === 0 && S.kd === 0 && S.kp >= 20 && steady && e > 0.25) api.complete('e_p');
      if (S.ki > 0 && steady && Math.abs(e) < 0.02) api.complete('e_i');
      const tuned = ep.byUser && settled && stepSize >= 2 && os < 5 && ep.lastOut < 5;
      if (tuned) api.complete('e_tune');

      if (t - gustAt < 3) {
        api.insight(`一阵向下的风把无人机往下压！误差 e 变大 → P 项立刻加推力，${S.kd > 0 ? 'D 项抑制下坠速度，' : ''}${S.ki > 0 ? 'I 项把累计的误差也补回来。' : '但只用 P 时它会回到原来那个“差一点”的高度。'}控制器不需要知道风有多大，只看误差就能纠正——这就是<b>反馈控制</b>。`);
      } else if (S.kp === 0 && S.ki === 0) {
        api.insight('所有增益都是 0：控制器不输出推力，无人机趴在地上。先把 Kp 调大。', 'warn');
      } else if (tuned) {
        api.insight(`调得好！目标变化 ${api.fmt(stepSize, 1)} m，超调只有 ${api.fmt(os, 1)}%、${api.fmt(ep.lastOut, 1)} 秒内稳定在 ±5% 内。<b>P</b> 管“现在差多少”，<b>I</b> 管“过去累计差多少”，<b>D</b> 管“正在以多快的速度接近”——三者配合，又快又稳。`, 'good');
      } else if (S.ki === 0 && steady && e > 0.05) {
        api.insight(`只用 P：推力 u = Kp·e。要悬停必须 u = mg = 9.8 N，所以误差不能是 0：<b>e = mg/Kp = 9.8/${api.fmt(S.kp, 1)} = ${api.fmt(GR / S.kp, 2)} m</b>。Kp 越大误差越小，但永远消不掉——这叫<b>稳态误差</b>。试试加一点积分 Ki。`, 'warn');
      } else if (S.ki > 0 && steady && Math.abs(e) < 0.02) {
        api.insight(`积分项 Ki∫e 把过去的误差一直累加，直到它独自提供约 mg = 9.8 N 的推力（看左上角紫色 <b style="color:#a78bfa">I</b> 条停在 mg 虚线处）——这时误差为 0 也能悬停，<b>稳态误差被消除</b>。`, 'good');
      } else if (!steady && S.kd < 2 && hist.length > 60) {
        api.insight('无人机在目标附近上下振荡：P 只看“现在差多少”，冲过头了才开始往回拉。加大 <b>Kd</b>：D 项看“正在多快地接近目标”，提前刹车，振荡就被抑制。Kp 太大也会让振荡更剧烈。');
      } else {
        api.insight('拖动<b style="color:#fbbf24">黄色目标线</b>改变目标高度。左上角是推力的构成：u = <b style="color:#38bdf8">P</b> + <b style="color:#a78bfa">I</b> + <b style="color:#fb7185">D</b>，要悬停，总推力必须等于重力 mg。');
      }
    });
  }

  defineLab('engineering', {
    title: '无人机定高：PID 控制器',
    intro: '控制论的核心是<b>反馈</b>：传感器测出“离目标还差多少”（误差 e），控制器据此实时调整输出。最常用的 <b>PID 控制器</b>把三种修正加起来：<b>P</b> 与当前误差成正比，<b>I</b> 累计过去的误差，<b>D</b> 看误差变化的快慢。定速巡航、无人机悬停、火箭姿态都靠它。',
    steps: [
      '先用「只用 P」：无人机停在目标<b>下方</b>一点——读出<b style="color:#fb7185">稳态误差</b>',
      '逐步加大 <b>Ki</b>：误差被消除，但可能振荡；再加大 <b>Kd</b> 抑制振荡',
      '上下拖动<b style="color:#fbbf24">黄色目标线</b>，看<b style="color:#38bdf8">高度曲线</b>如何跟踪；点「阵风」测试抗干扰'
    ],
    missions: [
      { id: 'e_p', text: '只用 P（Ki = Kd = 0）：把 Kp 调到 20 以上，稳定后无人机仍停在目标下方（稳态误差 > 0.25 m）' },
      { id: 'e_i', text: '加入积分 Ki > 0：让无人机稳定悬停且误差 |e| < 0.02 m' },
      { id: 'e_tune', text: '把目标改变至少 2 m，做到超调 < 5% 且 5 秒内稳定（±5% 范围）' }
    ],
    setup: pidLab
  });
  /* =============================================================================
   * 5. 数值分析 numerical_analysis
   * ========================================================================== */
  const SIG_MC = Math.sqrt((Math.PI / 4) * (1 - Math.PI / 4)) * 4;  // 单个点的标准差 ≈ 1.642
  const fmtN = n => (n >= 1e4 ? `${+(n / 1e4).toFixed(2)} 万` : String(n));

  function monteCarlo(api) {
    const { g, C, W, H, store: S } = api;
    const PB = 4000, MAXN = 1e7;
    if (!S.mc) S.mc = { n: 0, inside: 0, hist: [], nextRec: 1, auto: true, cap: 2000, buf: new Float32Array(PB * 2), bin: new Uint8Array(PB) };
    const M = S.mc;
    const narrow = W < 520;
    const sq = Math.min(H - 30, W * (narrow ? 0.45 : 0.4));
    const sqTop = (H - sq) / 2, sqLeft = 8;
    const cs = g.coords({ xmin: -1, xmax: 1, ymin: -1, ymax: 1, left: sqLeft, top: sqTop, width: sq, height: sq });
    const gx0 = sqLeft + sq + (narrow ? 34 : 50);
    const gc = g.coords({ xmin: 0, xmax: 7, ymin: 2.6, ymax: 3.7, left: gx0, top: 22, width: W - gx0 - 12, height: H - 22 - 26 });

    function add(k) {
      for (let i = 0; i < k && M.n < MAXN; i++) {
        const x = Math.random() * 2 - 1, y = Math.random() * 2 - 1;
        const inC = x * x + y * y <= 1;
        const slot = M.n % PB;
        M.buf[slot * 2] = x; M.buf[slot * 2 + 1] = y; M.bin[slot] = inC ? 1 : 0;
        M.n++;
        if (inC) M.inside++;
        if (M.n >= M.nextRec) {
          M.hist.push([Math.log10(M.n), 4 * M.inside / M.n]);
          M.nextRec = Math.max(M.n + 1, Math.ceil(M.n * Math.pow(10, 0.01)));
        }
      }
    }
    const tg = api.toggle({ label: '自动撒点', value: M.auto, onChange: v => { M.auto = v; if (v) M.cap = MAXN; } });
    api.button('+100', () => add(100));
    api.button('+1000', () => add(1000));
    api.button('+10 万', () => add(100000));
    api.button('清空', () => { M.n = 0; M.inside = 0; M.hist = []; M.nextRec = 1; M.cap = MAXN; });

    api.frame(() => {
      const lim = Math.min(MAXN, M.cap || MAXN);   // 开场演示只撒到 2000 个点，之后由学习者接着撒
      if (M.auto && M.n < lim) add(api.clamp(Math.min(Math.round(M.n / 100), lim - M.n), 1, 20000));
      if (M.n >= lim && M.auto) { M.auto = false; tg.value = false; }
      const n = M.n, est = n ? 4 * M.inside / n : NaN, err = Math.abs(est - Math.PI), sig2 = n ? 2 * SIG_MC / Math.sqrt(n) : NaN;

      g.clear();
      // —— 左：正方形与内切圆
      g.rect(cs.X(-1), cs.Y(1), sq, sq, { fill: '#0b1222', stroke: C.muted, width: 1.5 });
      const ctx = g.ctx, cnt = Math.min(n, PB);
      ctx.save();
      ctx.globalAlpha = 0.85;
      for (const pass of [0, 1]) {
        ctx.fillStyle = pass ? C.green : C.red;
        ctx.beginPath();
        for (let k = 0; k < cnt; k++) if (M.bin[k] === pass) ctx.rect(cs.X(M.buf[k * 2]) - 1, cs.Y(M.buf[k * 2 + 1]) - 1, 2, 2);
        ctx.fill();
      }
      ctx.restore();
      g.circle(cs.X(0), cs.Y(0), sq / 2, { stroke: '#f8fafc', width: 2 });
      g.text('边长 2，面积 4', cs.X(0), cs.Y(1) - 8, { size: 10, color: C.muted, align: 'center' });
      if (n > PB) g.text(`只画最近 ${PB} 个点`, cs.X(0), cs.Y(-1) + 9, { size: 10, color: C.dim, align: 'center' });

      // —— 右：估计值随 N 变化（对数横轴）
      gc.grid(null, { xstep: 1, ystep: 0.2 });
      g.line(gc.left, gc.top + gc.height, gc.left + gc.width, gc.top + gc.height, { color: C.axis, width: 1 });
      g.line(gc.left, gc.top, gc.left, gc.top + gc.height, { color: C.axis, width: 1 });
      const LBL = ['1', '10', '100', '1千', '1万', '10万', '100万', '1千万'];
      for (let k = 0; k <= 7; k++) if (!narrow || k % 2 === 1) g.text(LBL[k], gc.X(k), gc.top + gc.height + 12, { size: 10, color: C.dim, align: 'center', mono: true });
      [2.8, 3.0, 3.2, 3.4, 3.6].forEach(yv => g.text(yv.toFixed(1), gc.left - 4, gc.Y(yv), { size: 10, color: C.dim, align: 'right', mono: true }));
      g.text('N（对数刻度）', gc.left + gc.width, gc.top + gc.height - 10, { size: 10, color: C.muted, align: 'right' });
      // 误差带 π ± 2σ
      const up = [], dn = [];
      for (let k = 0; k <= 70; k++) {
        const lx = k / 10, s2 = 2 * SIG_MC / Math.sqrt(Math.pow(10, lx));
        up.push([gc.X(lx), gc.Y(Math.min(3.7, Math.PI + s2))]);
        dn.push([gc.X(lx), gc.Y(Math.max(2.6, Math.PI - s2))]);
      }
      g.poly(up.concat(dn.reverse()), { fill: api.alpha(C.amber, 0.12) });
      g.line(gc.left, gc.Y(Math.PI), gc.left + gc.width, gc.Y(Math.PI), { color: C.amber, width: 1.5, dash: [6, 4] });
      g.text('π', gc.left + gc.width - 4, gc.Y(Math.PI) - 9, { size: 12, color: C.amber, align: 'right', weight: 700 });
      g.text('π ± 2σ', gc.X(1.2), gc.Y(3.62), { size: 10, color: C.amber, alpha: 0.8 });
      gc.clip(() => g.polyline(M.hist.map(h => [gc.X(h[0]), gc.Y(api.clamp(h[1], 2.55, 3.75))]), { color: C.sky, width: 1.8 }));
      if (n) g.dot(gc.X(Math.log10(n)), gc.Y(api.clamp(est, 2.6, 3.7)), 4, C.sky);
      g.text('估计值 π̂', gc.left + 6, gc.top - 10, { size: 10.5, color: C.sky, weight: 700 });

      api.readout([
        { k: '总点数 N', v: n.toLocaleString ? n.toLocaleString('en-US') : String(n), c: C.text },
        { k: '圆内', v: String(M.inside), c: C.green },
        { k: 'π̂ = 4 × 圆内/N', v: n ? est.toFixed(5) : '—', c: C.sky },
        { k: '误差 |π̂ − π|', v: n ? err.toFixed(5) : '—', c: C.rose },
        { k: '理论误差 2σ ≈ 3.28/√N', v: n ? sig2.toFixed(5) : '—', c: C.amber }
      ]);
      if (n >= 1e4 && err < 0.05) api.complete('mc1');
      if (n >= 1e5 && err < 0.002) api.complete('mc2');

      if (!n) api.insight('点「自动撒点」或「+100」，往正方形里随机撒点。');
      else if (n < 300) api.insight('每个随机点落在圆内的概率 = 圆面积 ÷ 正方形面积 = π·1² ÷ 2² = <b>π/4</b>。所以 π ≈ 4 × 圆内点数 ÷ 总点数。点还少，估计值上下乱跳。');
      else if (n < 1e4 && M.cap < MAXN && !M.auto) api.insight(`演示先撒到这里：N = ${fmtN(n)}，π̂ = ${est.toFixed(4)}，误差 ${err.toFixed(4)}。再打开「自动撒点」或点 +1000 / +10 万继续撒——误差会怎样缩小？`);
      else if (n < 1e5) api.insight(`误差大约按 <b>1/√N</b> 缩小：N 变成 100 倍，误差只缩小到 1/10——看黄色误差带像漏斗一样慢慢收窄。现在 N = ${fmtN(n)}，2σ ≈ ${sig2.toFixed(3)}，π̂ 有约 95% 的机会落在 π ± 2σ 内。`);
      else if (err < 0.002) api.insight(`N = ${fmtN(n)} 时误差 ${err.toFixed(4)} < 0.002。从 1 万点到 100 万点，点数多了 100 倍，精度才多 1 位小数。蒙特卡洛法简单通用，但收敛慢；它的真正威力在高维问题里——误差 1/√N 与维数无关。`, 'good');
      else api.insight(`N = ${fmtN(n)}，理论误差 2σ ≈ ${sig2.toFixed(4)}。想再多 1 位有效数字，得再多撒 <b>100 倍</b>的点——这就是 1/√N 收敛的代价。`);
    });
  }

  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  /** 科学计数法：0.000123 → 1.2×10⁻⁴ */
  const sci = x => {
    if (x === 0) return '0';
    if (x >= 0.01 && x < 100) return x.toFixed(4);
    let e = Math.floor(Math.log10(x)), m = x / Math.pow(10, e);
    if (m >= 9.95) { m /= 10; e++; }
    return `${m.toFixed(1)}×10${String(e).split('').map(c => SUP[c]).join('')}`;
  };

  function newton(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.nw) S.nw = { a: 2, x0: 3, n: 0 };
    const P = S.nw;
    const narrow = W < 520;
    const gr = narrow ? { left: 30, top: 10, width: W - 40, height: Math.round(H * 0.5) } : { left: 32, top: 12, width: Math.round(W * 0.56) - 40, height: H - 34 };
    const tb = narrow ? { x: 6, y: gr.top + gr.height + 22, w: W - 12 } : { x: Math.round(W * 0.56) + 6, y: 14, w: W - Math.round(W * 0.56) - 14 };
    let cs;
    const mkCs = () => { cs = g.coords({ xmin: -1.3, xmax: 5.8, ymin: -P.a - 1, ymax: 27 - P.a, ...gr }); };
    mkCs();

    api.slider({ label: '求 √a：a', min: 2, max: 10, step: 1, value: P.a, onInput: v => { P.a = v; P.n = 0; mkCs(); } });
    const next = api.button('下一步 ▶', () => { if (canStep()) P.n++; }, { primary: true });
    api.button('重来', () => { P.n = 0; });

    const iters = () => {
      const xs = [P.x0];
      let fail = false;
      for (let i = 0; i < P.n; i++) {
        const x = xs[i];
        if (x === 0) { fail = true; break; }
        xs.push((x + P.a / x) / 2);   // xₙ₊₁ = xₙ − f(xₙ)/f′(xₙ) = xₙ − (xₙ² − a)/(2xₙ)
      }
      return { xs, fail: fail || xs[xs.length - 1] === 0 };
    };
    const rootOf = x => (x < 0 ? -1 : 1) * Math.sqrt(P.a);
    const digits = x => {
      const s1 = x.toFixed(12), s2 = rootOf(x).toFixed(12);
      let k = 0, d = 0;
      while (k < s1.length && s1[k] === s2[k]) { if (s1[k] >= '0' && s1[k] <= '9') d++; k++; }
      return { d, k, s: s1 };
    };
    const bisect = x => {
      const e = Math.max(Math.abs(x - rootOf(x)), 1e-15);
      return Math.max(0, Math.ceil(Math.log2(P.a / e) - 1));
    };
    function canStep() { const it = iters(); const x = it.xs[it.xs.length - 1]; return !it.fail && P.n < 8 && Math.abs(x - rootOf(x)) > 0; }

    let drag = false;
    api.pointer({
      down(p) { if (Math.abs(p.x - cs.X(P.x0)) < 16 && Math.abs(p.y - cs.Y(0)) < 22) drag = true; else if (cs.inside(p.x, p.y) && Math.abs(p.y - cs.Y(0)) < 30) { drag = true; } if (drag) setX0(p); },
      move(p) {
        if (drag) { setX0(p); api.setCursor('grabbing'); }
        else api.setCursor(Math.abs(p.x - cs.X(P.x0)) < 16 && Math.abs(p.y - cs.Y(0)) < 22 ? 'grab' : 'default');
      },
      up() { drag = false; }
    });
    function setX0(p) { P.x0 = api.clamp(Math.round(cs.fromX(p.x) * 100) / 100, -1, 5); P.n = 0; }

    api.frame(() => {
      const { xs, fail } = iters(), a = P.a, f = x => x * x - a;
      next.disabled = !canStep();
      g.clear();
      cs.grid(1);
      cs.axes({ xstep: 1, ystep: 5, xlabel: 'x' });
      cs.plot(f, { color: C.sky, width: 2.4 });
      g.text('y = x² − a', cs.X(4.2), cs.Y(Math.min(f(4.2), cs.ymax - 1.5)) - 4, { size: 11, color: C.sky, weight: 700, align: 'right' });
      const r = Math.sqrt(a);
      g.dot(cs.X(r), cs.Y(0), 4.5, C.emerald);
      g.text(`√${a}`, cs.X(r), cs.Y(0) + 24, { size: 10, color: C.emerald, align: 'center', weight: 700 });
      // 每一步的切线
      cs.clip(() => {
        for (let i = 0; i < xs.length - 1; i++) {
          const x = xs[i], y = f(x), m = 2 * x, last = i === xs.length - 2;
          const xa = cs.xmin, xb = cs.xmax;
          g.line(cs.X(xa), cs.Y(y + m * (xa - x)), cs.X(xb), cs.Y(y + m * (xb - x)), { color: C.amber, width: last ? 2 : 1, alpha: last ? 0.95 : 0.35 });
          g.line(cs.X(x), cs.Y(0), cs.X(x), cs.Y(y), { color: C.dim, width: 1, dash: [3, 3] });
          g.dot(cs.X(x), cs.Y(y), 3.5, C.amber);
        }
      });
      let lastLabelX = -1e9;
      xs.forEach((x, i) => {
        const px = cs.X(x);
        if (x > cs.xmax || x < cs.xmin) {
          const right = x > cs.xmax;
          const ex = right ? cs.left + cs.width - 4 : cs.left + 4;
          g.arrow(ex + (right ? -26 : 26), cs.Y(0) - 16, ex, cs.Y(0) - 16, { color: C.rose, width: 2 });
          g.text(`x${sub(i)} = ${api.fmt(x, 2)}`, ex + (right ? -30 : 30), cs.Y(0) - 30, { size: 10.5, color: C.rose, align: right ? 'right' : 'left', bg: C.panel });
          return;
        }
        g.circle(px, cs.Y(0), i === 0 ? 0 : 3.5, { fill: C.amber });
        if (Math.abs(px - lastLabelX) > 16 && i > 0) { g.text(`x${sub(i)}`, px, cs.Y(0) + 12, { size: 10, color: C.amber, align: 'center' }); lastLabelX = px; }
      });
      handle(g, cs.X(P.x0), cs.Y(0), C.amber, 7);
      g.text('x₀', cs.X(P.x0), cs.Y(0) - 15, { size: 11, color: C.amber, align: 'center', weight: 700 });

      // —— 表格
      const fs = narrow ? 10.5 : 11, rh = fs + 6;
      const c1 = tb.x + 4, c2 = tb.x + 26, c3 = tb.x + tb.w - 70, c4 = tb.x + tb.w - 4;
      g.text('n', c1, tb.y, { size: 10, color: C.muted });
      g.text('xₙ（绿色 = 与真值相同的数字）', c2, tb.y, { size: 10, color: C.muted });
      g.text('位数', c3, tb.y, { size: 10, color: C.muted, align: 'right' });
      g.text('二分法需', c4, tb.y, { size: 10, color: C.muted, align: 'right' });
      g.line(tb.x, tb.y + 9, tb.x + tb.w, tb.y + 9, { color: C.faint, width: 1 });
      const maxRows = Math.max(3, Math.floor((H - tb.y - 18) / rh));
      const start = Math.max(0, xs.length - maxRows);
      const digs = xs.map(digits);
      for (let i = start; i < xs.length; i++) {
        const yy = tb.y + 9 + rh * (i - start + 0.5) + 3;
        const dg = digs[i];
        g.text(String(i), c1, yy, { size: fs, mono: true, color: C.muted });
        const good = dg.s.slice(0, dg.k), rest = dg.s.slice(dg.k);
        g.text(good, c2, yy, { size: fs, mono: true, color: C.emerald, weight: 700 });
        g.text(rest, c2 + g.measure(good, { size: fs, mono: true, weight: 700 }), yy, { size: fs, mono: true, color: C.dim });
        g.text(String(dg.d), c3, yy, { size: fs, mono: true, color: C.text, align: 'right' });
        g.text(`${bisect(xs[i])} 步`, c4, yy, { size: fs, mono: true, color: C.violet, align: 'right' });
      }
      g.text(`真值 √${a} = ${Math.sqrt(a).toFixed(12)}`, tb.x + 4, Math.min(H - 8, tb.y + 9 + rh * (Math.min(xs.length, maxRows) + 0.5) + 10), { size: 10, mono: true, color: C.emerald });

      const xn = xs[xs.length - 1], dn = digs[digs.length - 1];
      api.readout([
        { k: 'a', v: String(a), c: C.sky },
        { k: '初值 x₀', v: api.fmt(P.x0, 2), c: C.amber },
        { k: `当前 x${sub(xs.length - 1)}`, v: Number.isFinite(xn) ? xn.toFixed(10) : '—', c: C.amber },
        { k: '误差', v: Number.isFinite(xn) ? sci(Math.abs(xn - rootOf(xn))) : '—', c: C.rose },
        { k: '正确位数', v: String(dn.d), c: C.emerald }
      ]);

      if (a === 2 && digs.some((d, i) => i <= 3 && d.d >= 6)) api.complete('n_sqrt2');
      if (xs.length > 1 && Math.abs(xs[1]) > 10) api.complete('n_fly');

      const seq = digs.map(d => d.d).join(' → ');
      if (P.x0 === 0) api.insight('x₀ = 0 处切线是<b>水平</b>的（f′(0) = 0），和 x 轴根本没有交点——牛顿法当场失败。', 'bad');
      else if (xs.length > 1 && Math.abs(xs[1]) > 10) api.insight(`初值太靠近 0：那里切线几乎水平，交点被“甩”到了 x₁ = ${api.fmt(xs[1], 2)}，离根很远。<b>牛顿法并不总是可靠</b>——初值选得不好，它会飞走甚至发散；所以实际中常先用二分法缩小范围，再交给牛顿法。`, 'warn');
      else if (xs.length === 1) api.insight('牛顿法：在 xₙ 处作曲线的<b>切线</b>，切线与 x 轴的交点就是下一个近似值：xₙ₊₁ = xₙ − f(xₙ)/f′(xₙ) = (xₙ + a/xₙ)/2。点「下一步」，也可以拖动黄色的 x₀。');
      else if (P.x0 < 0) api.insight(`初值为负，切线一步步把点引向<b>另一个根 −√${a}</b>：牛顿法找到哪个根，取决于从哪里出发。正确位数：${seq}。`);
      else if (dn.d >= 12) api.insight(`正确位数 ${seq}：大约<b>每步翻一倍</b>（二次收敛），几步就到了计算机双精度的极限。二分法每步只把区间减半（约多 0.3 位十进制），要 ${bisect(xn)} 步左右才能达到同样精度。`, 'good');
      else api.insight(`正确位数：${seq}。一旦接近根，每一步误差大约变成上一步误差的<b>平方</b>——正确位数大约翻倍。对比右栏：二分法要多得多的步数。`);
    });
  }

  defineLab('numerical_analysis', {
    title: '蒙特卡洛估 π · 牛顿法求根',
    intro: '很多方程没法用公式精确求解，<b>数值分析</b>研究怎样用计算机又快又准地求出近似值，并估计误差有多大。随机撒点能估算 π，但精度提升很慢；牛顿法用切线逼近根，正确位数每步大约翻倍。',
    modes: [
      { id: 'montecarlo', label: '蒙特卡洛 π' },
      { id: 'newton', label: '牛顿法' }
    ],
    steps: {
      montecarlo: [
        '打开「自动撒点」或点 +100 / +1000：<b style="color:#4ade80">绿点</b>在圆内，<b style="color:#f87171">红点</b>在圆外',
        '右图：<b style="color:#38bdf8">估计值 π̂</b> 随点数 N 的变化，<b style="color:#fbbf24">黄色漏斗</b>是理论误差带 π ± 2σ',
        '注意横轴是对数刻度：每前进一格，点数 ×10'
      ],
      newton: [
        '拖动 x 轴上的<b style="color:#fbbf24">黄点 x₀</b> 选择初值，选择要开方的 a',
        '点「下一步」：在当前点作切线，切线与 x 轴的交点就是下一个近似值',
        '看表格里<b style="color:#34d399">绿色的正确数字</b>每步增加多少，并和二分法比较'
      ]
    },
    missions: [
      { id: 'mc1', text: '撒满至少 10000 个点，让 π̂ 的误差 < 0.05' },
      { id: 'mc2', text: '把误差压到 0.002 以下（N ≥ 10 万）——体会要多少点才能多一位精度' },
      { id: 'n_sqrt2', text: '求 √2：用牛顿法在 3 步内得到 6 位正确数字（初值要选好）' },
      { id: 'n_fly', text: '把初值放在 0 附近，看牛顿法“飞走”（|x₁| > 10）' }
    ],
    setup(api) {
      if (api.mode === 'newton') return newton(api);
      return monteCarlo(api);
    }
  });

  /* =============================================================================
   * 6. 博弈论 game_theory
   * ========================================================================== */
  const GAMES = {
    pd: { name: '囚徒困境', rows: ['合作', '背叛'], A: [[3, 0], [5, 1]], B: [[3, 5], [0, 1]] },
    stag: { name: '猎鹿博弈', rows: ['猎鹿', '猎兔'], A: [[4, 0], [2, 2]], B: [[4, 2], [0, 2]] },
    chicken: { name: '斗鸡博弈', rows: ['转向', '直行'], A: [[2, 1], [3, 0]], B: [[2, 3], [1, 0]] },
    mp: { name: '硬币匹配', rows: ['正面', '反面'], A: [[1, -1], [-1, 1]], B: [[-1, 1], [1, -1]] }
  };
  const isNE = (G, i, j) => G.A[i][j] >= G.A[1 - i][j] && G.B[i][j] >= G.B[i][1 - j];
  const cmpWord = (a, b) => (b > a ? '<b style="color:#4ade80">更好</b>' : b < a ? '更差' : '一样');

  function matrixGame(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.gm) S.gm = { game: 'pd', p: 1, q: 1, stag: {} };
    const M = S.gm;
    const narrow = W < 520;
    const mx = narrow ? { x: 4, y: 4, w: W - 8, h: Math.round(H * 0.56) } : { x: 6, y: 8, w: Math.round(W * 0.56), h: H - 16 };
    const bp = narrow ? { x: 8, y: mx.y + mx.h + 8, w: W - 16, h: H - mx.h - 16 } : { x: mx.x + mx.w + 14, y: 14, w: W - mx.w - 30, h: H - 28 };
    const hw = narrow ? 52 : 66, hh = narrow ? 26 : 32;
    const cw = (mx.w - hw - 6) / 2, ch = (mx.h - hh - 6) / 2;
    const cellX = j => mx.x + hw + j * cw, cellY = i => mx.y + hh + i * ch;

    api.choice({
      label: '博弈', value: M.game,
      options: Object.keys(GAMES).map(k => ({ value: k, label: GAMES[k].name })),
      onChange: v => { M.game = v; }
    });
    const sp = api.slider({ label: '甲选第 1 行的概率 p', min: 0, max: 1, step: 0.05, value: M.p, onInput: v => { M.p = v; } });
    const sq = api.slider({ label: '乙选第 1 列的概率 q', min: 0, max: 1, step: 0.05, value: M.q, onInput: v => { M.q = v; } });

    api.pointer({
      down(p) {
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
          if (p.x >= cellX(j) && p.x <= cellX(j) + cw && p.y >= cellY(i) && p.y <= cellY(i) + ch) {
            M.p = i === 0 ? 1 : 0; M.q = j === 0 ? 1 : 0; sp.value = M.p; sq.value = M.q;
          }
        }
      },
      move(p) { api.setCursor(p.x >= cellX(0) && p.x <= cellX(1) + cw && p.y >= cellY(0) && p.y <= cellY(1) + ch ? 'pointer' : 'default'); }
    });

    api.frame(() => {
      const G = GAMES[M.game], cols = G.rows;
      const pr = [M.p, 1 - M.p], qr = [M.q, 1 - M.q];
      const pure = (M.p === 0 || M.p === 1) && (M.q === 0 || M.q === 1);
      const pi = M.p === 1 ? 0 : 1, pj = M.q === 1 ? 0 : 1;
      g.clear();
      // —— 收益矩阵
      g.text('乙 →', mx.x + hw - 6, mx.y + 7, { size: 11, color: C.rose, weight: 700, align: 'right' });
      g.text('甲 ↓', mx.x + 4, mx.y + hh - 6, { size: 11, color: C.sky, weight: 700 });
      for (let j = 0; j < 2; j++) g.text(cols[j], cellX(j) + cw / 2, mx.y + hh / 2, { size: narrow ? 12 : 13, color: C.rose, weight: 700, align: 'center' });
      for (let i = 0; i < 2; i++) g.text(G.rows[i], mx.x + 4, cellY(i) + ch / 2, { size: narrow ? 12 : 13, color: C.sky, weight: 700 });
      const fsz = narrow ? 14 : 17;
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const x = cellX(j), y = cellY(i), prob = pr[i] * qr[j];
        g.rect(x + 2, y + 2, cw - 4, ch - 4, { fill: api.alpha(C.amber, 0.05 + 0.4 * prob), stroke: pure && i === pi && j === pj ? C.amber : C.faint, width: pure && i === pi && j === pj ? 3 : 1, radius: 8 });
        const a = minus(String(G.A[i][j])), b = minus(String(G.B[i][j]));
        const parts = [['(', C.muted], [a, C.sky], [', ', C.muted], [b, C.rose], [')', C.muted]];
        const tw = parts.reduce((s, [t]) => s + g.measure(t, { size: fsz, weight: 700, mono: true }), 0);
        let tx = x + cw / 2 - tw / 2;
        parts.forEach(([t, col]) => { g.text(t, tx, y + ch * 0.45, { size: fsz, weight: 700, mono: true, color: col }); tx += g.measure(t, { size: fsz, weight: 700, mono: true }); });
        if (!pure || prob > 0) g.text(`概率 ${api.fmt(prob * 100, 0)}%`, x + cw / 2, y + ch * 0.45 + fsz, { size: 10, color: C.muted, align: 'center' });
        if (isNE(G, i, j)) { star(g, x + cw - 16, y + 16, 9, C.amber); if (!narrow) g.text('纳什均衡', x + cw - 30, y + 16, { size: 10, color: C.amber, align: 'right', weight: 700 }); }
      }
      // 单方面偏离更划算的箭头
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        if (G.A[1 - i][j] > G.A[i][j]) {
          const x = cellX(j) + cw * 0.14, y1 = cellY(i) + ch / 2, y2 = cellY(1 - i) + ch / 2, d = y2 > y1 ? 1 : -1;
          g.arrow(x, y1 + d * ch * 0.12, x, y2 - d * ch * 0.12, { color: C.sky, width: 2.5 });
        }
      }
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        if (G.B[i][1 - j] > G.B[i][j]) {
          const y = cellY(i) + ch * 0.84, x1 = cellX(j) + cw / 2, x2 = cellX(1 - j) + cw / 2, d = x2 > x1 ? 1 : -1;
          g.arrow(x1 + d * cw * 0.12, y, x2 - d * cw * 0.12, y, { color: C.rose, width: 2.5 });
        }
      }

      // —— 混合策略：期望收益
      const E = [0, 1].map(i => qr[0] * G.A[i][0] + qr[1] * G.A[i][1]);   // 甲选第 i 行
      const F = [0, 1].map(j => pr[0] * G.B[0][j] + pr[1] * G.B[1][j]);   // 乙选第 j 列
      const EA = pr[0] * E[0] + pr[1] * E[1], EB = qr[0] * F[0] + qr[1] * F[1];
      let vmin = Infinity, vmax = -Infinity;
      [G.A, G.B].forEach(T => T.forEach(r => r.forEach(v => { vmin = Math.min(vmin, v); vmax = Math.max(vmax, v); })));
      vmin = Math.min(0, vmin);
      const lw = narrow ? 92 : 104, bx0 = bp.x + lw, bwid = bp.w - lw - 34;
      const X = v => bx0 + (v - vmin) / (vmax - vmin) * bwid;
      const rowH = Math.max(15, Math.min(22, (bp.h - 34) / 6));
      let yy = bp.y + 8;
      g.text('混合策略下的期望收益', bp.x, yy, { size: 11, color: C.muted, weight: 700 });
      yy += rowH;
      const bar = (label, v, col, best) => {
        g.text(label, bp.x, yy, { size: 10.5, color: col });
        g.rect(X(Math.min(0, v)), yy - 5, Math.abs(X(v) - X(0)), 10, { fill: col, alpha: best ? 0.95 : 0.45, radius: 2 });
        g.text(minus(api.fmt(v, 2)), X(Math.max(0, v)) + 4, yy, { size: 10, mono: true, color: C.text });
        yy += rowH;
      };
      g.line(X(0), bp.y + rowH - 2, X(0), bp.y + rowH * 6, { color: C.dim, width: 1 });
      g.text(`甲（已知乙 q = ${api.fmt(M.q, 2)}）`, bp.x, yy, { size: 10.5, color: C.sky, weight: 700 }); yy += rowH;
      [0, 1].forEach(i => bar(`  选「${G.rows[i]}」`, E[i], C.sky, E[i] >= E[1 - i] - 1e-9));
      g.text(`乙（已知甲 p = ${api.fmt(M.p, 2)}）`, bp.x, yy, { size: 10.5, color: C.rose, weight: 700 }); yy += rowH;
      [0, 1].forEach(j => bar(`  选「${cols[j]}」`, F[j], C.rose, F[j] >= F[1 - j] - 1e-9));

      // —— 是否为纳什均衡：每个人的混合都是对对方的最优回应
      const tol = 1e-9;
      const bestA = EA >= Math.max(E[0], E[1]) - tol, bestB = EB >= Math.max(F[0], F[1]) - tol;
      const ne = bestA && bestB;
      api.readout([
        { k: '博弈', v: G.name, c: C.amber },
        { k: '甲 p / 乙 q', v: `${api.fmt(M.p, 2)} / ${api.fmt(M.q, 2)}`, c: C.text },
        { k: '甲期望收益', v: minus(api.fmt(EA, 2)), c: C.sky },
        { k: '乙期望收益', v: minus(api.fmt(EB, 2)), c: C.rose },
        { k: '纳什均衡？', v: ne ? '是 ★' : '否', c: ne ? C.amber : C.muted }
      ]);

      if (M.game === 'pd' && pure && pi === 1 && pj === 1) api.complete('g_pd');
      if (M.game === 'stag' && pure && pi === pj) { M.stag[pi] = true; if (M.stag[0] && M.stag[1]) api.complete('g_stag'); }
      if (M.game === 'mp' && Math.abs(M.p - 0.5) < 1e-9 && Math.abs(M.q - 0.5) < 1e-9) api.complete('g_mixed');

      if (pure) {
        const a = G.A[pi][pj], a2 = G.A[1 - pi][pj], b = G.B[pi][pj], b2 = G.B[pi][1 - pj];
        const dev = `如果<b style="color:#38bdf8">甲</b>单方面改成「${G.rows[1 - pi]}」，收益 ${minus(String(a))} → ${minus(String(a2))}（${cmpWord(a, a2)}）；如果<b style="color:#fb7185">乙</b>单方面改成「${cols[1 - pj]}」，收益 ${minus(String(b))} → ${minus(String(b2))}（${cmpWord(b, b2)}）。`;
        if (ne) {
          let extra = '谁都没有动机单方面改变——这就是<b>纳什均衡</b>。';
          if (M.game === 'pd') extra += '可是双方都合作能各得 3 分，比现在的 1 分好！个人理性导致集体的坏结果，这正是「囚徒困境」。';
          if (M.game === 'stag') extra += M.stag[0] && M.stag[1] ? '猎鹿博弈有<b>两个</b>纳什均衡：一起猎鹿收益高，但要信任对方；一起猎兔收益低，却很安全。' : (pi === 0 ? '一起猎鹿收益最高——但前提是相信对方也会来。再找找另一个均衡。' : '一起猎兔很安全，但收益低。再找找另一个均衡。');
          if (M.game === 'chicken') extra += '斗鸡博弈的两个纯均衡都是“一方让步、一方强硬”——谁让步，就看谁先示弱。';
          api.insight(dev + extra, 'good');
        } else if (M.game === 'mp') {
          api.insight(dev + '硬币匹配里箭头绕成一个圈：甲想和乙一样，乙想和甲不一样，永远有人想改——<b>没有纯策略纳什均衡</b>。试试用滑块让两人随机出招。');
        } else {
          api.insight(dev + '有人能通过单方面改变获益，所以这个格子不稳定，顺着箭头走，最后会停在<b>没有箭头指出去</b>的格子（★）。');
        }
      } else {
        const wA = Math.abs(E[0] - E[1]) < tol ? '甲选哪行期望都一样（<b>无所谓</b>）' : `甲选「${E[0] > E[1] ? G.rows[0] : G.rows[1]}」更划算`;
        const wB = Math.abs(F[0] - F[1]) < tol ? '乙选哪列期望都一样（<b>无所谓</b>）' : `乙选「${F[0] > F[1] ? cols[0] : cols[1]}」更划算`;
        if (ne) api.insight(`${wA}，${wB}。双方都已经在做最优回应，谁改概率都占不到便宜——这是<b>混合策略纳什均衡</b>。纳什 1950 年证明：任何有限博弈至少存在一个纳什均衡（可能是混合的）。`, 'good');
        else api.insight(`混合策略：甲以概率 p 选第 1 行，乙以概率 q 选第 1 列。现在${wA}，${wB}——至少有一方想调整概率，所以还不是均衡。提示：让<b>对方</b>“无所谓”的概率才是均衡概率。`);
      }
    });
  }

  const OPP = {
    tft: { name: '以牙还牙', desc: '第一轮合作，之后每轮都照抄你上一轮的选择' },
    alld: { name: '总是背叛', desc: '无论你怎么做，它都背叛' },
    allc: { name: '总是合作', desc: '无论你怎么做，它都合作' },
    rand: { name: '随机', desc: '每轮抛硬币：一半概率合作，一半概率背叛' },
    grim: { name: '冷酷', desc: '一直合作，但只要你背叛过一次，它就永远背叛' }
  };
  const PAY = { CC: [3, 3], CD: [0, 5], DC: [5, 0], DD: [1, 1] };

  function repeated(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.rp) S.rp = { opp: 'tft', hist: [] };
    const R = S.rp;
    const narrow = W < 520;
    api.choice({ label: '对手', value: R.opp, options: Object.keys(OPP).map(k => ({ value: k, label: OPP[k].name })), onChange: v => { R.opp = v; R.hist = []; } });
    const bC = api.button('合作', () => play('C'), { primary: true });
    const bD = api.button('背叛', () => play('D'));
    api.button('重开', () => { R.hist = []; });

    function oppMove() {
      const h = R.hist;
      switch (R.opp) {
        case 'tft': return h.length ? h[h.length - 1].me : 'C';
        case 'alld': return 'D';
        case 'allc': return 'C';
        case 'grim': return h.some(x => x.me === 'D') ? 'D' : 'C';
        default: return Math.random() < 0.5 ? 'C' : 'D';
      }
    }
    function play(me) {
      if (R.hist.length >= 10) return;
      const op = oppMove(), pay = PAY[me + op];
      R.hist.push({ me, op, ms: pay[0], os: pay[1] });
    }
    // 固定策略对当前对手的得分（随机对手取期望）
    function scoreOf(myRule) {
      if (R.opp === 'rand') return myRule === 'C' ? 15 : 30;
      const h = [];
      let tot = 0;
      for (let k = 0; k < 10; k++) {
        const op = R.opp === 'tft' ? (h.length ? h[h.length - 1] : 'C') : R.opp === 'alld' ? 'D' : R.opp === 'allc' ? 'C' : (h.includes('D') ? 'D' : 'C');
        tot += PAY[myRule + op][0];
        h.push(myRule);
      }
      return tot;
    }

    api.frame(() => {
      const h = R.hist, n = h.length, done = n >= 10;
      bC.disabled = done; bD.disabled = done;
      const myTot = h.reduce((s, x) => s + x.ms, 0), opTot = h.reduce((s, x) => s + x.os, 0);
      g.clear();
      const lw = narrow ? 40 : 64, spc = (W - lw - 12) / 10, r = Math.min(12, spc * 0.36);
      const yH = 14, yMe = 40, yOp = 84;
      const cxr = k => lw + spc * (k + 0.5);
      g.text('第', 6, yH, { size: 10, color: C.dim });
      for (let k = 0; k < 10; k++) g.text(String(k + 1), cxr(k), yH, { size: 10, color: k === n && !done ? C.amber : C.dim, align: 'center', mono: true, weight: k === n ? 800 : 500 });
      g.text('你', 6, yMe, { size: 12, color: C.sky, weight: 700 });
      g.text(narrow ? '对手' : OPP[R.opp].name, 6, yOp, { size: narrow ? 11 : 11.5, color: C.amber, weight: 700 });
      for (let k = 0; k < 10; k++) {
        const x = cxr(k);
        if (k < n) {
          [[h[k].me, yMe, h[k].ms], [h[k].op, yOp, h[k].os]].forEach(([mv, yy, pts]) => {
            g.circle(x, yy, r, { fill: mv === 'C' ? C.emerald : C.rose, stroke: '#0b1220', width: 1.5 });
            if (r >= 10) g.text(mv === 'C' ? '合' : '背', x, yy, { size: 10, color: '#0b1220', align: 'center', weight: 800 });
            g.text(`+${pts}`, x, yy + r + 9, { size: 10, color: C.muted, align: 'center', mono: true });
          });
        } else {
          g.circle(x, yMe, r, { stroke: k === n ? C.amber : C.faint, width: 1.2, dash: [3, 3] });
          g.circle(x, yOp, r, { stroke: C.faint, width: 1.2, dash: [3, 3] });
        }
      }
      // 累计得分曲线
      const top = yOp + r + 22;
      const cs = g.coords({ xmin: 0, xmax: 10, ymin: 0, ymax: 50, left: lw, top, width: W - lw - 12, height: H - top - 20 });
      cs.grid(null, { xstep: 1, ystep: 10 });
      g.line(cs.left, cs.Y(0), cs.left + cs.width, cs.Y(0), { color: C.axis, width: 1 });
      [10, 20, 30, 40, 50].forEach(v => g.text(String(v), cs.left - 4, cs.Y(v), { size: 10, color: C.dim, align: 'right', mono: true }));
      g.text('累计得分', cs.left + 4, cs.top + 6, { size: 10, color: C.muted });
      cs.line(0, 0, 10, 30, { color: C.emerald, width: 1, dash: [4, 4], alpha: 0.6 });
      g.text('双方一直合作 = 30', cs.X(10) - 4, cs.Y(30) + 12, { size: 10, color: C.emerald, align: 'right', alpha: 0.8 });
      let a = 0, b = 0;
      const pm = [[cs.X(0), cs.Y(0)]], po = [[cs.X(0), cs.Y(0)]];
      h.forEach((x, k) => { a += x.ms; b += x.os; pm.push([cs.X(k + 1), cs.Y(a)]); po.push([cs.X(k + 1), cs.Y(b)]); });
      g.polyline(po, { color: C.amber, width: 2 });
      g.polyline(pm, { color: C.sky, width: 2.6 });
      if (n) { g.dot(cs.X(n), cs.Y(myTot), 4, C.sky); g.dot(cs.X(n), cs.Y(opTot), 4, C.amber); }

      api.readout([
        { k: '轮次', v: `${n} / 10`, c: C.text },
        { k: '你的总分', v: String(myTot), c: C.sky },
        { k: '对手总分', v: String(opTot), c: C.amber },
        { k: '对手策略', v: OPP[R.opp].name, c: C.amber },
        { k: '收益', v: '合合 3/3 · 背合 5/0 · 背背 1/1', c: C.muted }
      ]);

      if (done && R.opp === 'tft' && myTot >= 30) api.complete('g_tft');

      const last = n ? h[n - 1] : null;
      if (done) {
        const sc = scoreOf('C'), sd = scoreOf('D');
        let msg = `10 轮结束：你 ${myTot} 分，对手 ${opTot} 分。对「${OPP[R.opp].name}」${R.opp === 'rand' ? '（期望值）' : ''}：一直合作得 ${sc} 分，一直背叛得 ${sd} 分。`;
        if (R.opp === 'tft' || R.opp === 'grim') msg += `和会报复的对手打交道，<b>持续合作</b>远胜背叛。（若你知道第 10 轮是最后一轮，只在最后一轮背叛可得 32 分——有限次重复博弈的“倒推”难题。）`;
        else if (R.opp === 'alld') msg += '对永远背叛的人，合作只会被利用。';
        else if (R.opp === 'allc') msg += '对“老好人”背叛最占便宜——但现实中会报复的对手才是常态。';
        else msg += '对随机对手，背叛的期望收益更高（3 vs 1.5）：你的选择影响不了它的未来。';
        api.insight(msg, R.opp === 'tft' && myTot >= 30 ? 'good' : 'info');
      } else if (!n) {
        api.insight(`对手是「${OPP[R.opp].name}」：${OPP[R.opp].desc}。只玩一次时背叛永远更划算；但重复玩 10 次，今天的背叛会影响明天对方的选择。`);
      } else if (R.opp === 'tft' && last.me === 'D') {
        api.insight('你背叛了！这一轮你可能多拿了分，但「以牙还牙」下一轮会<b>照抄</b>你的背叛来报复。重复博弈里，“未来的影子”让合作变得理性。');
      } else if (R.opp === 'tft') {
        api.insight('以牙还牙：善良（从不先背叛）、会报复、也会原谅（你回到合作它就合作）。在阿克塞尔罗德 1980 年组织的计算机锦标赛中，这个最简单的策略拿了冠军。');
      } else if (R.opp === 'grim' && h.some(x => x.me === 'D')) {
        api.insight('你背叛过一次，「冷酷」策略从此<b>永远背叛</b>——一次背叛毁掉了之后所有合作的收益。', 'warn');
      } else {
        api.insight(`第 ${n} 轮：你${last.me === 'C' ? '合作' : '背叛'}、对手${last.op === 'C' ? '合作' : '背叛'}，你得 ${last.ms} 分。${OPP[R.opp].desc}。`);
      }
    });
  }

  defineLab('game_theory', {
    title: '纳什均衡 · 重复囚徒困境',
    intro: '博弈论研究“我的最佳选择取决于你怎么选”的局面。<b>纳什均衡</b>是这样一种局面：在对方策略不变的前提下，<b>谁单方面改变都得不到更多</b>。它不一定对大家最好——囚徒困境就是例子。',
    modes: [
      { id: 'matrix', label: '2×2 博弈' },
      { id: 'repeated', label: '重复囚徒困境' }
    ],
    steps: {
      matrix: [
        '每格写着（<b style="color:#38bdf8">甲的收益</b>, <b style="color:#fb7185">乙的收益</b>）；甲选行，乙选列',
        '<b style="color:#38bdf8">蓝箭头</b>：甲单方面换行更划算；<b style="color:#fb7185">红箭头</b>：乙单方面换列更划算',
        '点击格子“站上去”看双方动机；没有箭头指出去的格子（<b style="color:#fbbf24">★</b>）就是纳什均衡',
        '用 p、q 滑块让双方随机出招，观察右侧期望收益'
      ],
      repeated: [
        '选一个对手策略，点「合作」或「背叛」，一共 10 轮',
        '<b style="color:#34d399">绿色</b> = 合作，<b style="color:#fb7185">红色</b> = 背叛；下方曲线是累计得分',
        '比较：和不同对手打，什么策略得分最高？'
      ]
    },
    missions: [
      { id: 'g_pd', text: '在囚徒困境中站到纳什均衡（双方背叛）' },
      { id: 'g_stag', text: '找到猎鹿博弈的两个纳什均衡（分别点到）' },
      { id: 'g_mixed', text: '在硬币匹配中把双方的混合概率都调到 50%（混合策略均衡）' },
      { id: 'g_tft', text: '对战「以牙还牙」10 轮，总分 ≥ 30' }
    ],
    setup(api) {
      if (api.mode === 'repeated') return repeated(api);
      return matrixGame(api);
    }
  });
})();
