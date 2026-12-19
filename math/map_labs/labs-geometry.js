/* 实验室：欧氏几何与三角学（geometry）—— 也是其他实验室的参考写法 */
(() => {
  const TAU = Math.PI * 2;

  // 特殊角的精确值（让学习者把小数和熟悉的根式对上号）
  const EXACT = {
    0: ['0', '1'], 30: ['1/2', '√3/2'], 45: ['√2/2', '√2/2'], 60: ['√3/2', '1/2'], 90: ['1', '0'],
    120: ['√3/2', '−1/2'], 135: ['√2/2', '−√2/2'], 150: ['1/2', '−√3/2'], 180: ['0', '−1'],
    210: ['−1/2', '−√3/2'], 225: ['−√2/2', '−√2/2'], 240: ['−√3/2', '−1/2'], 270: ['−1', '0'],
    300: ['−√3/2', '1/2'], 315: ['−√2/2', '√2/2'], 330: ['−1/2', '√3/2'], 360: ['0', '1']
  };

  /* ------------------------------------------------ 模式 1：单位圆 */
  function unitCircle(api) {
    const { g, C, W, H, store: S } = api;
    if (S.deg == null) S.deg = 40;
    if (S.showCos == null) S.showCos = false;

    const bs = Math.min(H - 30, W * (W < 520 ? 0.5 : 0.44));
    const top = (H - bs) / 2;
    const cs = g.coords({ xmin: -1.3, xmax: 1.3, ymin: -1.3, ymax: 1.3, left: 12, top, width: bs, height: bs, equal: true });
    const gx0 = 12 + bs + 24;
    const gc = g.coords({ xmin: 0, xmax: TAU, ymin: -1.3, ymax: 1.3, left: gx0, top, width: W - gx0 - 14, height: bs });

    const slider = api.slider({
      label: '角度 θ', min: 0, max: 360, step: 1, value: S.deg, unit: '°',
      onInput: v => setDeg(v, false)
    });
    api.toggle({ label: '同时画 cos 曲线', value: S.showCos, onChange: v => { S.showCos = v; } });
    api.button('30°', () => setDeg(30));
    api.button('45°', () => setDeg(45));
    api.button('135°', () => setDeg(135));

    function setDeg(d, syncSlider = true) {
      d = ((Math.round(d) % 360) + 360) % 360;
      if (d === 0 && S.deg > 300) d = 360;
      S.deg = d;
      if (syncSlider) slider.value = d;
    }

    let drag = null;
    const fromPointer = p => {
      if (drag === 'circle') {
        let a = Math.atan2(cs.fromY(p.y), cs.fromX(p.x));
        if (a < 0) a += TAU;
        let d = api.deg(a);
        const snap = Math.round(d / 15) * 15;
        if (Math.abs(d - snap) < 2) d = snap;   // 靠近特殊角时自动吸附
        setDeg(d);
      } else if (drag === 'graph') {
        setDeg(api.deg(api.clamp(gc.fromX(p.x), 0, TAU)));
      }
    };
    api.pointer({
      down(p) {
        drag = p.x < gx0 - 10 ? 'circle' : (gc.inside(p.x, p.y) ? 'graph' : null);
        fromPointer(p);
      },
      move(p) {
        api.setCursor(p.x < gx0 - 10 || gc.inside(p.x, p.y) ? 'pointer' : 'default');
        if (drag) fromPointer(p);
      },
      up() { drag = null; }
    });

    api.frame(() => {
      const deg = S.deg, th = api.rad(deg);
      const c = Math.cos(th), s = Math.sin(th);
      const O = [cs.X(0), cs.Y(0)], R = cs.sx;
      g.clear();

      // —— 左：单位圆
      cs.grid(0.5);
      g.line(cs.left, O[1], cs.left + cs.width, O[1], { color: C.axis, width: 1.2 });
      g.line(O[0], cs.top, O[0], cs.top + cs.height, { color: C.axis, width: 1.2 });
      g.circle(O[0], O[1], R, { stroke: C.dim, width: 1.6 });
      g.text('x', cs.left + cs.width - 6, O[1] - 10, { color: C.muted, size: 11, align: 'right' });
      g.text('y', O[0] + 8, cs.top + 6, { color: C.muted, size: 11 });
      g.text('1', cs.X(1) + 4, O[1] + 12, { color: C.dim, size: 10, mono: true });
      g.text('-1', cs.X(-1) - 14, O[1] + 12, { color: C.dim, size: 10, mono: true });

      g.arc(O[0], O[1], 24, 0, th, { color: C.amber, width: 2 });
      g.text('θ', O[0] + 30 * Math.cos(th / 2), O[1] - 30 * Math.sin(th / 2), { color: C.amber, size: 13, weight: 700, align: 'center' });
      g.line(O[0], O[1], cs.X(c), O[1], { color: C.sky, width: 4 });
      g.line(cs.X(c), O[1], cs.X(c), cs.Y(s), { color: C.rose, width: 4 });
      g.line(O[0], O[1], cs.X(c), cs.Y(s), { color: C.amber, width: 2.5 });
      g.text('cos θ', cs.X(c / 2), O[1] + (s >= 0 ? 14 : -14), { color: C.sky, size: 11, weight: 700, align: 'center' });
      g.text('sin θ', cs.X(c) + (c >= 0 ? 8 : -8), cs.Y(s / 2), { color: C.rose, size: 11, weight: 700, align: c >= 0 ? 'left' : 'right' });
      g.text('斜边=1', cs.X(c * 0.55) - 8 * s, cs.Y(s * 0.55) - 8 * c, { color: C.amber, size: 10, align: 'center' });
      g.circle(cs.X(c), cs.Y(s), 8, { fill: C.amber, stroke: '#fff', width: 2 });
      g.text(`(${api.fmt(c, 2)}, ${api.fmt(s, 2)})`, cs.X(c) + (c >= 0 ? 12 : -12), cs.Y(s) + (s >= 0 ? -14 : 14),
        { color: C.text, size: 11, mono: true, align: c >= 0 ? 'left' : 'right', bg: C.panel });

      // —— 右：把纵坐标随角度的变化“展开”成正弦曲线
      gc.grid(null, { xstep: Math.PI / 2, ystep: 0.5 });
      g.line(gc.left, gc.Y(0), gc.left + gc.width, gc.Y(0), { color: C.axis, width: 1.2 });
      g.line(gc.left, gc.top, gc.left, gc.top + gc.height, { color: C.axis, width: 1.2 });
      for (let k = 1; k <= 4; k++) if (gc.width > 220 || k % 2 === 0) g.text(`${k * 90}°`, gc.X(k * Math.PI / 2), gc.Y(0) + 12, { size: 10, color: C.dim, align: 'center', mono: true });
      g.text('1', gc.left - 5, gc.Y(1), { size: 10, color: C.dim, align: 'right', mono: true });
      g.text('-1', gc.left - 5, gc.Y(-1), { size: 10, color: C.dim, align: 'right', mono: true });
      if (S.showCos) {
        gc.plot(Math.cos, { color: C.sky, width: 1.6, dash: [6, 4], alpha: 0.8 });
        gc.point(th, c, { color: C.sky, r: 4 });
      }
      gc.plot(Math.sin, { color: C.rose, width: 1.4, alpha: 0.35 });
      gc.plot(Math.sin, { color: C.rose, width: 3, from: 0, to: th });
      g.line(cs.X(c), cs.Y(s), gc.X(th), gc.Y(s), { color: C.rose, width: 1, dash: [4, 4], alpha: 0.7 });
      gc.point(th, s, { color: C.rose, r: 5.5 });
      g.text('y = sin θ', gc.left + gc.width - 4, gc.top + 10, { color: C.rose, size: 12, weight: 700, align: 'right' });
      if (S.showCos) g.text('y = cos θ', gc.left + gc.width - 4, gc.top + 28, { color: C.sky, size: 12, weight: 700, align: 'right' });

      // —— 读数与发现
      const tanUndef = deg === 90 || deg === 270;
      api.readout([
        { k: 'θ', v: `${deg}° = ${api.fmt(th, 3)} rad`, c: C.amber },
        { k: 'cos θ', v: api.fmt(c, 3), c: C.sky },
        { k: 'sin θ', v: api.fmt(s, 3), c: C.rose },
        { k: 'tan θ = sin/cos', v: tanUndef ? '不存在' : api.fmt(Math.tan(th), 3), c: C.violet },
        { k: 'sin²θ + cos²θ', v: api.fmt(s * s + c * c, 3), c: C.emerald }
      ]);

      const quad = deg > 0 && deg < 90 ? 1 : deg > 90 && deg < 180 ? 2 : deg > 180 && deg < 270 ? 3 : deg > 270 && deg < 360 ? 4 : 0;
      if (EXACT[deg]) {
        const [es, ec] = EXACT[deg];
        api.insight(`特殊角：<b>sin ${deg}° = ${es}</b>，<b>cos ${deg}° = ${ec}</b>。` +
          (tanUndef ? '此时 cos θ = 0，tan θ = sin θ / cos θ 的分母为 0，所以 <b>tan θ 不存在</b>。' : '这些就是课本表格里要背的值——在圆上一眼就能看出来。'), 'good');
      } else if (quad) {
        const sx = ['', '+', '−', '−', '+'][quad], sy = ['', '+', '+', '−', '−'][quad];
        api.insight(`点在<b>第 ${quad} 象限</b>：横坐标 ${sx === '+' ? '为正' : '为负'} ⇒ cos θ ${sx === '+' ? '> 0' : '< 0'}；纵坐标 ${sy === '+' ? '为正' : '为负'} ⇒ sin θ ${sy === '+' ? '> 0' : '< 0'}。` +
          ' 不论 θ 多大，sin²θ + cos²θ 永远等于 1——这正是斜边为 1 的勾股定理。');
      }

      if (deg === 30) api.complete('deg30');
      if (deg === 45 || deg === 225) api.complete('equal');
      if (quad === 2) api.complete('q2');
    });
  }

  /* ------------------------------------------------ 模式 2：勾股定理 */
  function pythag(api) {
    const { g, C, store: S } = api;
    if (S.a == null) { S.a = 3; S.b = 2; }
    const cs = g.coords({ xmin: -5.6, xmax: 10.6, ymin: -5.6, ymax: 10.6, pad: 12, equal: true });
    const snap = v => {
      v = Math.round(api.clamp(v, 1, 5) * 10) / 10;
      return Math.abs(v - Math.round(v)) < 0.15 ? Math.round(v) : v;
    };
    const sa = api.slider({ label: '直角边 a', min: 1, max: 5, step: 0.1, value: S.a, onInput: v => { S.a = v; } });
    const sb = api.slider({ label: '直角边 b', min: 1, max: 5, step: 0.1, value: S.b, onInput: v => { S.b = v; } });
    api.button('3-4-5', () => { S.a = 3; S.b = 4; sa.value = 3; sb.value = 4; });

    let drag = null;
    api.pointer({
      down(p) {
        const da = Math.hypot(p.x - cs.X(S.a), p.y - cs.Y(0));
        const db = Math.hypot(p.x - cs.X(0), p.y - cs.Y(S.b));
        drag = da < 18 && da <= db ? 'a' : db < 18 ? 'b' : null;
      },
      move(p) {
        const near = Math.hypot(p.x - cs.X(S.a), p.y - cs.Y(0)) < 18 || Math.hypot(p.x - cs.X(0), p.y - cs.Y(S.b)) < 18;
        api.setCursor(drag ? 'grabbing' : near ? 'grab' : 'default');
        if (drag === 'a') { S.a = snap(cs.fromX(p.x)); sa.value = S.a; }
        if (drag === 'b') { S.b = snap(cs.fromY(p.y)); sb.value = S.b; }
      },
      up() { drag = null; }
    });

    // 在正方形内部画单位网格，方便“数格子”
    function squareGrid(P0, u, v, n, color) {
      for (let k = 1; k < n; k++) {
        cs.line(P0[0] + u[0] * k, P0[1] + u[1] * k, P0[0] + u[0] * k + v[0] * n, P0[1] + u[1] * k + v[1] * n, { color, width: 1, alpha: 0.5 });
        cs.line(P0[0] + v[0] * k, P0[1] + v[1] * k, P0[0] + v[0] * k + u[0] * n, P0[1] + v[1] * k + u[1] * n, { color, width: 1, alpha: 0.5 });
      }
    }

    api.frame(() => {
      const a = S.a, b = S.b, c2 = a * a + b * b, c = Math.sqrt(c2);
      g.clear();
      cs.grid(1);
      // 三个正方形
      cs.poly([[0, 0], [a, 0], [a, -a], [0, -a]], { fill: api.alpha(C.sky, 0.18), stroke: C.sky, width: 2 });
      cs.poly([[0, 0], [0, b], [-b, b], [-b, 0]], { fill: api.alpha(C.rose, 0.18), stroke: C.rose, width: 2 });
      const hq = [[a, 0], [0, b], [b, a + b], [a + b, a]];
      cs.poly(hq, { fill: api.alpha(C.amber, 0.16), stroke: C.amber, width: 2 });
      squareGrid([0, 0], [1, 0], [0, -1], a, C.sky);
      squareGrid([0, 0], [0, 1], [-1, 0], b, C.rose);
      // 斜边正方形的网格：沿两条边方向，步长 1
      const u = [-a / c, b / c], v = [b / c, a / c];
      cs.clip(() => {
        const ctx = g.ctx;
        ctx.save();
        ctx.beginPath();
        hq.forEach((p, i) => (i ? ctx.lineTo(cs.X(p[0]), cs.Y(p[1])) : ctx.moveTo(cs.X(p[0]), cs.Y(p[1]))));
        ctx.closePath();
        ctx.clip();
        for (let k = 1; k < c; k++) {
          cs.line(a + u[0] * k, u[1] * k, a + u[0] * k + v[0] * c, u[1] * k + v[1] * c, { color: C.amber, width: 1, alpha: 0.45 });
          cs.line(a + v[0] * k, v[1] * k, a + v[0] * k + u[0] * c, v[1] * k + u[1] * c, { color: C.amber, width: 1, alpha: 0.45 });
        }
        ctx.restore();
      });
      // 直角三角形
      cs.poly([[0, 0], [a, 0], [0, b]], { fill: '#1e293b', stroke: '#f8fafc', width: 2.5 });
      const m = 0.35;
      cs.poly([[m, 0], [m, m], [0, m]], { stroke: '#f8fafc', width: 1.2, close: false });
      // 标签
      cs.text(`a² = ${api.trim(a * a, 2)}`, a / 2, -a / 2, { color: C.sky, size: 13, weight: 800, align: 'center', bg: C.panel });
      cs.text(`b² = ${api.trim(b * b, 2)}`, -b / 2, b / 2, { color: C.rose, size: 13, weight: 800, align: 'center', bg: C.panel });
      cs.text(`c² = ${api.trim(c2, 2)}`, (a + b) / 2, (a + b) / 2, { color: C.amber, size: 13, weight: 800, align: 'center', bg: C.panel });
      cs.text('a', a / 2, 0.35, { color: C.sky, size: 12, weight: 700, align: 'center' });
      cs.text('b', 0.3, b / 2, { color: C.rose, size: 12, weight: 700 });
      cs.text('c', a / 2 + 0.35, b / 2 + 0.35, { color: C.amber, size: 12, weight: 700 });
      // 把手
      g.circle(cs.X(a), cs.Y(0), 9, { fill: C.sky, stroke: '#fff', width: 2 });
      g.circle(cs.X(0), cs.Y(b), 9, { fill: C.rose, stroke: '#fff', width: 2 });

      api.readout([
        { k: 'a', v: api.trim(a, 2), c: C.sky },
        { k: 'b', v: api.trim(b, 2), c: C.rose },
        { k: 'c', v: api.fmt(c, 3), c: C.amber },
        { k: 'a² + b²', v: api.trim(a * a + b * b, 2), c: C.emerald },
        { k: 'c²', v: api.trim(c * c, 2), c: C.amber }
      ]);
      const integerTriple = Number.isInteger(a) && Number.isInteger(b) && Number.isInteger(Math.round(c * 1e9) / 1e9);
      if (integerTriple) {
        api.insight(`<b>${a}² + ${b}² = ${a * a} + ${b * b} = ${c2} = ${Math.round(c)}²</b>：三条边都是整数，这样的组合叫「勾股数」。《周髀算经》里的“勾三股四弦五”说的就是它。`, 'good');
      } else {
        api.insight(`a² + b² = ${api.trim(a * a, 2)} + ${api.trim(b * b, 2)} = <b>${api.trim(c2, 2)}</b>，正好等于斜边上正方形的面积 c²。所以斜边 c = √${api.trim(c2, 2)} ≈ ${api.fmt(c, 3)}。换任何直角三角形都成立。`);
      }
      if ((a === 3 && b === 4) || (a === 4 && b === 3)) api.complete('t345');
    });
  }

  /* ------------------------------------------------ 模式 3：拼图证明 */
  function proof(api) {
    const { g, C, store: S } = api;
    if (S.a == null) { S.a = 3; S.b = 2; }
    if (S.t == null) S.t = 0;
    let anim = null;

    const st = api.slider({ label: '拼图进度', min: 0, max: 1, step: 0.01, value: S.t, onInput: v => { S.t = v; anim = null; } });
    const play = api.button('▶ 播放拼图', () => {
      anim = { from: S.t, to: S.t < 0.5 ? 1 : 0, k: 0 };
    }, { primary: true });
    api.slider({ label: 'a', min: 1, max: 5, step: 0.5, value: S.a, onInput: v => { S.a = v; } });
    api.slider({ label: 'b', min: 1, max: 5, step: 0.5, value: S.b, onInput: v => { S.b = v; } });

    const ease = x => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;

    api.frame(dt => {
      if (anim) {
        anim.k = Math.min(1, anim.k + dt / 2.2);
        S.t = anim.from + (anim.to - anim.from) * ease(anim.k);
        st.value = S.t;
        if (anim.k >= 1) anim = null;
      }
      play.label = S.t < 0.5 ? '▶ 播放拼图' : '◀ 倒放回去';
      const a = S.a, b = S.b, s = a + b, t = S.t;
      const cs = g.coords({ xmin: -0.6, xmax: s + 0.6, ymin: -0.9, ymax: s + 0.6, pad: 14, equal: true });
      g.clear();
      // 整个大正方形先涂成“空白色”，三角形盖在上面，没被盖住的就是空白
      cs.poly([[0, 0], [s, 0], [s, s], [0, s]], { fill: api.alpha(C.amber, 0.38), stroke: '#f8fafc', width: 2 });
      // 4 个全等直角三角形：只平移，不旋转
      const tris = [
        { r: 0, from: [0, 0], to: [b, 0] },
        { r: 1, from: [s, 0], to: [b, b] },
        { r: 2, from: [s, s], to: [s, b] },
        { r: 3, from: [0, s], to: [0, s] }
      ];
      const rot = (r, x, y) => [[x, y], [-y, x], [-x, -y], [y, -x]][r];
      tris.forEach((T, i) => {
        const ox = api.lerp(T.from[0], T.to[0], t), oy = api.lerp(T.from[1], T.to[1], t);
        const pts = [[0, 0], [a, 0], [0, b]].map(([x, y]) => { const [rx, ry] = rot(T.r, x, y); return [ox + rx, oy + ry]; });
        cs.poly(pts, { fill: api.alpha([C.sky, C.teal, C.blue, C.cyan][i], 0.85), stroke: '#0b1220', width: 2 });
      });
      // 底边刻度：开始时底边被分成 a | b，结束时变成 b | a（跟着三角形走）
      const split = api.lerp(a, b, t);
      const [l1, l2, c1, c2] = t < 0.5 ? ['a', 'b', C.sky, C.rose] : ['b', 'a', C.rose, C.sky];
      cs.line(0, -0.35, split, -0.35, { color: c1, width: 2 });
      cs.line(split, -0.35, s, -0.35, { color: c2, width: 2 });
      cs.text(l1, split / 2, -0.62, { color: c1, size: 12, weight: 700, align: 'center' });
      cs.text(l2, (split + s) / 2, -0.62, { color: c2, size: 12, weight: 700, align: 'center' });

      if (t < 0.03) cs.text(`空白 = c² = ${api.trim(a * a + b * b, 2)}`, s / 2, s / 2, { color: C.amber, size: 14, weight: 800, align: 'center', bg: C.panel });
      if (t > 0.97) {
        cs.text(`b² = ${api.trim(b * b, 2)}`, b / 2, b / 2, { color: C.amber, size: 13, weight: 800, align: 'center', bg: C.panel });
        cs.text(`a² = ${api.trim(a * a, 2)}`, b + a / 2, b + a / 2, { color: C.amber, size: 13, weight: 800, align: 'center', bg: C.panel });
      }

      api.readout([
        { k: '大正方形 (a+b)²', v: api.trim(s * s, 2), c: '#f8fafc' },
        { k: '4 个三角形 4×ab/2', v: api.trim(2 * a * b, 2), c: C.sky },
        { k: '空白面积', v: api.trim(s * s - 2 * a * b, 2), c: C.amber },
        { k: 'a² + b²', v: api.trim(a * a + b * b, 2), c: C.emerald }
      ]);
      if (t < 0.03) api.insight('开始状态：4 个三角形贴着大正方形的四个角，中间空出一个<b>边长为 c 的正方形</b>，空白面积 = c²。');
      else if (t > 0.97) api.insight('结束状态：同样 4 个三角形重新摆放，空白变成<b>边长 a 和 b 的两个正方形</b>。大正方形和三角形都没变，空白面积也没变 ⇒ <b>c² = a² + b²</b>。', 'good');
      else api.insight('三角形只是<b>平移</b>（没有旋转、没有变形），所以它们的总面积始终是 2ab，空白面积始终是 (a+b)² − 2ab。');

      if (t >= 0.999) api.complete('proof');
    });
  }

  defineLab('geometry', {
    title: '单位圆 · 勾股定理实验台',
    intro: '三角函数其实就是<b>单位圆上一个点的坐标</b>：点从 x 轴出发转过角度 θ，它的<b>横坐标叫 cos θ、纵坐标叫 sin θ</b>。勾股定理 a² + b² = c² 则是说：直角三角形两条直角边上的正方形面积之和，正好等于斜边上的正方形面积。',
    modes: [
      { id: 'circle', label: '单位圆' },
      { id: 'pythag', label: '勾股定理' },
      { id: 'proof', label: '拼图证明' }
    ],
    steps: {
      circle: [
        '拖动圆上的<b>黄色点</b>（或在右侧曲线上拖动）改变角度 θ',
        '<b style="color:#38bdf8">蓝色线段</b> = cos θ（横坐标），<b style="color:#fb7185">红色线段</b> = sin θ（纵坐标）',
        '看右边：点转一圈，纵坐标的起伏被“展开”成了正弦曲线'
      ],
      pythag: [
        '拖动两个<b>圆形把手</b>（或滑块）改变直角边 a、b',
        '数一数每个正方形里有几个单位小方格',
        '对比读数里的 a² + b² 和 c²：它们永远相等'
      ],
      proof: [
        '点「播放拼图」或拖动滑块，移动 4 个相同的直角三角形',
        '大正方形面积不变、三角形面积不变 ⇒ 空白面积也不变',
        '空白从一个 c² 正方形变成 a² 和 b² 两个正方形 —— 定理得证'
      ]
    },
    missions: [
      { id: 'deg30', text: '把角度调到 30°，确认 sin 30° = 0.5' },
      { id: 'equal', text: '找到一个让 sin θ = cos θ 的角度' },
      { id: 'q2', text: '把点转到第二象限（90°~180°），发现 cos θ 变成负数' },
      { id: 't345', text: '在「勾股定理」里拼出 3-4-5 直角三角形' },
      { id: 'proof', text: '在「拼图证明」里把拼图从 c² 完整变换成 a² + b²' }
    ],
    setup(api) {
      if (api.mode === 'pythag') return pythag(api);
      if (api.mode === 'proof') return proof(api);
      return unitCircle(api);
    }
  });
})();
