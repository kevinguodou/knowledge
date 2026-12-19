/* 实验室：数论 / 组合数学与图论 / 群论 / 序理论 / 分形几何 / 拓扑学（labs-structures.js） */
(() => {
  const TAU = Math.PI * 2;
  const SUPD = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' };
  const sup = n => String(n).split('').map(c => SUPD[c] || c).join('');
  const mod = (a, n) => ((a % n) + n) % n;
  const ease = x => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

  /** 多段彩色文字：parts = [[文字, 颜色], ...]，align 'left' | 'center' */
  function rich(g, parts, x, y, o = {}) {
    const size = o.size || 13;
    const opt = c => ({ size, color: c, weight: o.weight || 700, mono: o.mono !== false });
    const total = parts.reduce((s, p) => s + g.measure(p[0], opt(p[1])), 0);
    let cx = o.align === 'center' ? x - total / 2 : o.align === 'right' ? x - total : x;
    parts.forEach(p => {
      g.text(p[0], cx, y, opt(p[1]));
      cx += g.measure(p[0], opt(p[1]));
    });
    return total;
  }

  /* ======================================================================
   * 1. 数论 number_theory
   * ==================================================================== */

  /** 在圆周上第 i 个刻度（共 n 个，0 在正上方，顺时针）对应的角度（数学约定） */
  const clockAng = (p, n) => Math.PI / 2 - p * TAU / n;

  function ntClock(api) {
    const { g, C, W, H, store: S } = api;
    if (S.n == null) { S.n = 12; S.a = 11; S.b = 7; S.op = '+'; }
    const compact = W < 520;
    let R, cx, cy;
    if (compact) {
      R = Math.max(56, Math.min((H - 126) / 2 - 12, W / 2 - 34));
      cx = W / 2; cy = 28 + R;
    } else {
      R = Math.min((H - 60) / 2, W * 0.25);
      cx = 34 + R; cy = H / 2;
    }
    const tx = cx + R + 44;          // 宽屏：右侧文字区左边界

    let pc = 0, done = false;
    const total = () => (S.op === '+' ? S.a + S.b : S.a * S.b);
    function restart() { pc = 0; done = total() === 0; }
    restart();

    api.slider({ label: '模数 n', min: 2, max: 24, step: 1, value: S.n, onInput: v => { S.n = v; restart(); } });
    const sa = api.slider({ label: 'a', min: 0, max: 50, step: 1, value: S.a, onInput: v => { S.a = v; restart(); } });
    api.slider({ label: 'b', min: 0, max: 50, step: 1, value: S.b, onInput: v => { S.b = v; restart(); } });
    api.choice({
      label: '运算', value: S.op,
      options: [{ value: '+', label: 'a + b' }, { value: '*', label: 'a × b' }],
      onChange: v => { S.op = v; restart(); }
    });
    api.button('▶ 再走一遍', restart, { primary: true });

    const labelPos = (i, n) => {
      const th = clockAng(i, n);
      return [cx + (R + 14) * Math.cos(th), cy - (R + 14) * Math.sin(th)];
    };
    const tickAt = p => {
      for (let i = 0; i < S.n; i++) {
        const [x, y] = labelPos(i, S.n);
        if (Math.hypot(p.x - x, p.y - y) < 14) return i;
      }
      return -1;
    };
    api.pointer({
      down(p) {
        const i = tickAt(p);
        if (i >= 0) { S.a = i; sa.value = i; restart(); }
      },
      move(p) { api.setCursor(tickAt(p) >= 0 ? 'pointer' : 'default'); }
    });

    api.frame(dt => {
      const n = S.n, a = S.a, b = S.b, plus = S.op === '+';
      const s = total(), q = Math.floor(s / n), r = s % n;
      if (!done) {
        const speed = plus ? Math.max(5, s / 2.5) : a / api.clamp(2.8 / Math.max(1, b), 0.12, 0.7);
        pc = Math.min(s, pc + dt * speed);
        if (pc >= s) done = true;
      }
      g.clear();

      // —— 钟面
      g.circle(cx, cy, R, { fill: C.panel, stroke: C.dim, width: 2 });
      const cur = done ? r : mod(Math.floor(pc + 1e-9), n);
      for (let i = 0; i < n; i++) {
        const th = clockAng(i, n), c = Math.cos(th), sn = Math.sin(th);
        g.line(cx + (R - 7) * c, cy - (R - 7) * sn, cx + R * c, cy - R * sn, { color: C.muted, width: 2 });
        const [lx, ly] = labelPos(i, n);
        const hit = i === cur;
        if (hit) g.circle(lx, ly, 11, { fill: done ? C.amber : api.alpha(C.amber, 0.35) });
        g.text(String(i), lx, ly, { size: n > 16 ? 10 : 12, color: hit && done ? '#0b1220' : C.text, weight: hit ? 800 : 600, align: 'center', mono: true });
      }

      // —— 螺旋轨迹：每绕一圈半径缩小一点，圈数 = 商 q
      const laps = Math.max(1, s / n);
      const dR = Math.min(R * 0.1, (R * 0.55) / laps);
      const rho = p => R * 0.84 - (p / n) * dR;
      const P = p => { const th = clockAng(p, n), rr = rho(p); return [cx + rr * Math.cos(th), cy - rr * Math.sin(th)]; };
      const ds = Math.max(0.2, s / 700);
      const seg = (p0, p1, color, w) => {
        const e = Math.min(p1, pc);
        if (e <= p0) return;
        const pts = [];
        for (let p = p0; p < e; p += ds) pts.push(P(p));
        pts.push(P(e));
        g.polyline(pts, { color, width: w });
      };
      if (plus) {
        seg(0, a, C.sky, 3);
        seg(a, a + b, C.rose, 3);
      } else {
        for (let k = 0; k < b; k++) {
          if (k * a > pc) break;
          seg(k * a, (k + 1) * a, k % 2 ? C.blue : C.sky, 3);
          if ((k + 1) * a <= pc && b <= 50) { const [x, y] = P((k + 1) * a); g.circle(x, y, 3, { fill: '#fff' }); }
        }
      }
      // 指针
      const th = clockAng(pc, n);
      g.line(cx, cy, cx + (R - 12) * Math.cos(th), cy - (R - 12) * Math.sin(th), { color: C.amber, width: 3.5 });
      g.circle(cx, cy, 5, { fill: C.amber });
      const [hx, hy] = P(pc);
      g.circle(hx, hy, 5, { fill: C.amber, stroke: '#fff', width: 1.5 });

      // —— 文字推导
      const opS = plus ? ' + ' : ' × ';
      const walked = Math.floor(pc + 1e-9);
      if (compact) {
        const y0 = cy + R + 34;
        rich(g, [[String(a), C.sky], [opS, C.muted], [String(b), C.rose], [' = ', C.muted], [String(s), C.violet], [' = ', C.muted],
          [String(q), C.teal], ['×', C.muted], [String(n), C.emerald], [' + ', C.muted], [String(r), C.amber]], W / 2, y0, { size: 14, align: 'center' });
        rich(g, [[String(s), C.violet], [' ≡ ', C.text], [String(r), C.amber], ['  (mod ', C.muted], [String(n), C.emerald], [')', C.muted]], W / 2, y0 + 24, { size: 16, align: 'center' });
        g.text(done ? `绕了 ${q} 整圈，又多走 ${r} 格` : `已走 ${walked} 格……`, W / 2, y0 + 46, { size: 11, color: C.muted, align: 'center' });
      } else {
        let y = cy - 78;
        const big = Math.min(19, Math.max(13, (W - tx - 12) / 12));
        g.text(plus ? '先走 a 格，再走 b 格' : `每次走 a 格，一共走 b 次`, tx, y, { size: 12, color: C.muted });
        y += 32;
        rich(g, [[String(a), C.sky], [opS, C.muted], [String(b), C.rose], [' = ', C.muted], [String(s), C.violet]], tx, y, { size: big });
        y += 34;
        rich(g, [[String(s), C.violet], [' = ', C.muted], [String(q), C.teal], [' × ', C.muted], [String(n), C.emerald], [' + ', C.muted], [String(r), C.amber]], tx, y, { size: big });
        y += 34;
        rich(g, [[String(s), C.violet], [' ≡ ', C.text], [String(r), C.amber], ['  (mod ', C.muted], [String(n), C.emerald], [')', C.muted]], tx, y, { size: big + 2 });
        y += 34;
        g.text(done ? `绕 ${q} 整圈（每圈 ${n} 格）再走 ${r} 格` : `已走 ${walked} 格……`, tx, y, { size: 12, color: C.muted });
        g.text('点钟面上的数字可直接设为 a', tx, H - 16, { size: 11, color: C.dim });
      }

      api.readout([
        { k: '模数 n', v: n, c: C.emerald },
        { k: plus ? 's = a + b' : 's = a × b', v: s, c: C.violet },
        { k: '整圈数 q', v: q, c: C.teal },
        { k: '余数 r', v: r, c: C.amber },
        { k: '结论', v: `${s} ≡ ${r} (mod ${n})`, c: C.text }
      ]);

      if (!done) {
        api.insight(`指针每走 1 格转过 360° ÷ ${n} = ${api.trim(360 / n, 2)}°，走满 <b style="color:#34d399">${n}</b> 格正好回到 0。所以不管走多少格，最后停在哪里<b>只由余数决定</b>。`);
      } else if (n === 12 && plus && ((a === 10 && b === 5) || (a === 5 && b === 10))) {
        api.insight('<b>10 点再过 5 小时是 3 点</b>：10 + 5 = 15 = 1 × 12 + 3，所以 <b>15 ≡ 3 (mod 12)</b>。钟面上的 0 就是 12 点——钟表每天都在做模 12 的加法。', 'good');
      } else if (!plus && r === 0 && a % n !== 0 && b % n !== 0) {
        api.insight(`<b>${a}</b> 和 <b>${b}</b> 都不是 ${n} 的倍数，乘积却 ≡ 0 (mod ${n})！这只会在 n 是合数时发生（${n} 能拆成更小因数的乘积）。若 n 是素数，两个非零余数相乘绝不会得 0。`, 'warn');
      } else if (s > 0 && r === 0) {
        api.insight(`${s} = ${q} × ${n}，正好是 ${n} 的倍数（整除），指针回到 0：<b>${s} ≡ 0 (mod ${n})</b>。`, 'good');
      } else {
        api.insight(`${s} = ${q} × ${n} + ${r}：先绕 ${q} 整圈，再多走 ${r} 格。在“模 ${n}”的世界里，${s} 和 ${r} 停在同一个位置，记作 <b>${s} ≡ ${r} (mod ${n})</b>——这就是带余除法换了个说法。`);
      }
      if (done && n === 12 && plus && ((a === 10 && b === 5) || (a === 5 && b === 10))) api.complete('clock');
    });
  }

  function ntStar(api) {
    const { g, C, W, H, store: S } = api;
    if (S.sn == null) { S.sn = 30; S.sk = 2; }
    const small = W < 520;
    const R = Math.min(W, H) / 2 - (small ? 34 : 24), cx = W / 2, cy = H / 2 + (small ? 14 : 6);
    let prog = 0, hover = -1, autoI = 1, autoT = 0;
    const restart = () => { prog = 0; autoI = 1; };
    api.slider({ label: '点数 n', min: 10, max: 300, step: 1, value: S.sn, onInput: v => { S.sn = v; restart(); } });
    const sk = api.slider({ label: '乘数 k', min: 2, max: 60, step: 1, value: S.sk, onInput: v => { S.sk = v; restart(); } });
    api.button('k − 1', () => { if (S.sk > 2) { S.sk--; sk.value = S.sk; restart(); } });
    api.button('k + 1', () => { if (S.sk < 60) { S.sk++; sk.value = S.sk; restart(); } });

    const pt = (i, n, rr = R) => { const th = clockAng(i, n); return [cx + rr * Math.cos(th), cy - rr * Math.sin(th)]; };
    const onMove = p => {
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d > R * 0.7 && d < R + 26) {
        const phi = Math.atan2(cy - p.y, p.x - cx);
        hover = mod(Math.round((Math.PI / 2 - phi) / TAU * S.sn), S.sn);
        api.setCursor('pointer');
      } else { hover = -1; api.setCursor('default'); }
    };
    api.pointer({ move: onMove, down: onMove, leave() { hover = -1; } });

    const BUCK = 12;
    api.frame(dt => {
      const n = S.sn, k = S.sk, km = k % n;
      prog = Math.min(1, prog + dt / 1.6);
      const m = Math.floor(prog * n);
      g.clear();
      g.circle(cx, cy, R, { stroke: C.dim, width: 1.5 });
      const ctx = g.ctx;
      ctx.save();
      ctx.lineWidth = n > 150 ? 0.8 : n > 60 ? 1 : 1.4;
      for (let bkt = 0; bkt < BUCK; bkt++) {
        ctx.beginPath();
        let any = false;
        for (let i = bkt; i < m; i += BUCK) {
          const j = (k * i) % n;
          if (j === i) continue;
          const [x1, y1] = pt(i, n), [x2, y2] = pt(j, n);
          ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); any = true;
        }
        if (!any) continue;
        ctx.strokeStyle = api.hsl(190 + bkt * 12, 85, 62, n > 150 ? 0.55 : 0.75);
        ctx.stroke();
      }
      ctx.restore();
      if (n <= 72) for (let i = 0; i < n; i++) { const [x, y] = pt(i, n); g.circle(x, y, 2.4, { fill: C.muted }); }
      if (n <= 36) for (let i = 0; i < n; i++) { const [x, y] = pt(i, n, R + 12); g.text(String(i), x, y, { size: 10, color: C.dim, align: 'center', mono: true }); }

      // 高亮一条弦：悬停的点，或自动轮播
      if (prog >= 1) {
        autoT += dt;
        if (autoT > 0.6) { autoT = 0; autoI = (autoI + 1) % n; }
      }
      const hi = hover >= 0 ? hover : (prog < 1 ? Math.max(0, m - 1) : autoI);
      const hj = (k * hi) % n;
      const [ax, ay] = pt(hi, n), [bx, by] = pt(hj, n);
      if (hj !== hi) g.line(ax, ay, bx, by, { color: C.amber, width: 3 });
      g.circle(ax, ay, 6, { fill: C.sky, stroke: '#fff', width: 1.5 });
      g.circle(bx, by, 6, { fill: C.rose, stroke: '#fff', width: 1.5 });
      const ly = small ? [12, 28, 44] : [14, 34, 54];
      g.text('把每个点 i 连到 k·i mod n', 10, ly[0], { size: small ? 11 : 12, color: C.muted });
      rich(g, [['i = ' + hi, C.sky], [' → ', C.muted], [`${k}×${hi} = ${k * hi}`, C.text]], 10, ly[1], { size: small ? 11 : 13 });
      rich(g, [['≡ ', C.muted], [String(hj), C.rose], [`  (mod ${n})`, C.dim]], 10, ly[2], { size: small ? 11 : 13 });

      const cusps = km === 0 || km === 1 ? '—' : String(k - 1);
      api.readout([
        { k: '点数 n', v: n, c: C.emerald },
        { k: '乘数 k', v: k, c: C.violet },
        { k: '示例', v: `${hi} → ${hj}`, c: C.amber },
        { k: '包络的尖点数 k − 1', v: cusps, c: C.sky }
      ]);
      if (km === 1) api.insight(`k = ${k} ≡ 1 (mod ${n})：每个点都连回自己（k·i ≡ i），所以一条线也没有。`, 'warn');
      else if (km === 0) api.insight(`k = ${k} ≡ 0 (mod ${n})：k·i 全都 ≡ 0，所有线都射向 0 号点。`, 'warn');
      else if (km === n - 1) api.insight(`k ≡ −1 (mod ${n})：i 连到 −i，也就是关于竖直直径的对称点——所有弦都是平行线。`, 'info');
      else if (n < 80) api.insight(`点还太少，只能看到一根根弦。<b>把点数 n 调大</b>（≥ 100），弦会密到连成一条光滑的“包络曲线”。`);
      else if (k === 2) api.insight('这就是<b>心形线</b>（1 个尖点）。为什么会有曲线？点 i 位于圆周的 i/n 圈处，它连向 2i/n 圈处——取模 n 恰好就是“绕满一圈归零”，所以“乘 2 再取模”等于<b>把角度加倍</b>。无数条“θ 连到 2θ”的弦，就围出了心形。', 'good');
      else if (k === 3) api.insight('这是<b>肾形线</b>（2 个尖点）：每条弦连接角度 θ 和 3θ。一般地，乘数 k 给出一条有 <b>k − 1 个尖点</b>的曲线（外摆线）。', 'good');
      else api.insight(`每条弦连接角度 θ 和 ${k}θ（“乘 k 再取模 n”= 把角度放大 k 倍，绕满一圈就归零）。这样的弦族围出一条有 <b>${k - 1} 个尖点</b>的曲线——数一数花瓣的尖角。`);
      if (k === 2 && n >= 100 && prog >= 1) api.complete('cardioid');
    });
  }

  function ntPower(api) {
    const { g, C, W, H, store: S } = api;
    if (S.pp == null) { S.pp = 7; S.pa = 2; }
    const compact = W < 520;
    let R, cx, cy;
    if (compact) {
      R = Math.max(56, Math.min((H - 84) / 2 - 30, W / 2 - 44));
      cx = W / 2; cy = 40 + R;
    } else {
      R = Math.min((H - 96) / 2, W * 0.24);
      cx = 48 + R; cy = H / 2;
    }
    let jf = 0;
    const restart = () => { jf = 0; };
    api.choice({ label: '素数 p', value: S.pp, options: [5, 7, 11, 13, 17], onChange: v => { S.pp = v; restart(); } });
    api.slider({ label: '底数 a', min: 1, max: 20, step: 1, value: S.pa, onInput: v => { S.pa = v; restart(); } });
    api.button('▶ 再走一遍', restart, { primary: true });

    const CYC = [C.sky, C.violet, C.emerald, C.orange, C.pink, C.lime, C.indigo, C.yellow];
    const P = (i, p, rr) => { const th = clockAng(i, p); return [cx + rr * Math.cos(th), cy - rr * Math.sin(th)]; };

    api.frame(dt => {
      const p = S.pp, a = S.pa, am = a % p;
      const pw = [1];
      for (let k = 1; k <= p - 1; k++) pw.push((pw[k - 1] * am) % p);
      let ord = 0;
      for (let k = 1; k <= p - 1; k++) if (pw[k] === 1) { ord = k; break; }
      jf = Math.min(p - 1, jf + dt / 0.6);
      const kDone = Math.floor(jf + 1e-9), frac = jf - kDone;
      const fin = kDone >= p - 1;

      g.clear();
      g.circle(cx, cy, R, { stroke: C.faint, width: 1.5 });
      // 已访问的点（第一次到达的指数）
      const first = {};
      for (let k = 0; k <= kDone; k++) if (first[pw[k]] == null) first[pw[k]] = k;
      // 弦：从 a^(k-1) 跳到 a^k；同一圈画同一色，第二圈起稍微往里收
      for (let k = 1; k <= Math.min(p - 1, kDone + 1); k++) {
        const f = k <= kDone ? 1 : frac;
        if (f <= 0) continue;
        const cyc = ord ? Math.floor((k - 1) / ord) : 0;
        const rr = R - Math.min(R * 0.4, cyc * 7);
        const col = CYC[cyc % CYC.length];
        const [x1, y1] = P(pw[k - 1], p, rr), [x2, y2] = P(pw[k], p, rr);
        if (pw[k] === pw[k - 1]) {
          const [lx, ly] = P(pw[k], p, rr - 12);
          g.circle(lx, ly, 10, { stroke: col, width: 2, alpha: f });
        } else {
          g.arrow(x1, y1, x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, { color: col, width: 2.2, head: 9 });
        }
      }
      for (let i = 0; i < p; i++) {
        const [x, y] = P(i, p, R);
        const vis = first[i] != null, isCur = i === pw[kDone];
        g.circle(x, y, isCur ? 8 : 6, { fill: vis ? (i === 1 ? C.amber : C.sky) : C.panel, stroke: isCur ? '#fff' : C.dim, width: isCur ? 2 : 1.2 });
        const [lx, ly] = P(i, p, R + 15);
        g.text(String(i), lx, ly, { size: 12, color: vis ? C.text : C.dim, align: 'center', weight: 700, mono: true });
        if (vis) {
          const [ex, ey] = P(i, p, R + 32);
          g.text(`${am}${sup(first[i])}`, ex, ey, { size: 10, color: C.violet, align: 'center', weight: 700, mono: true });
        }
      }

      // 序列
      if (compact) {
        const y0 = cy + R + 44;
        const seq = pw.slice(1, kDone + 1).join(', ');
        g.text(`${am} 的幂 (mod ${p})：${seq || '…'}`, W / 2, y0, { size: p > 11 ? 10 : 11, color: C.text, align: 'center', mono: true });
        g.text(fin ? (am === 0 ? '回不到 1' : `阶 = ${ord}，${am}${sup(p - 1)} ≡ ${pw[p - 1]} (mod ${p})`) : `正在计算 ${am}${sup(kDone + 1)} …`, W / 2, y0 + 18, { size: 11, color: fin ? C.amber : C.muted, align: 'center', mono: true });
      } else {
        const x0 = cx + R + 60, rows = p - 1;
        const rh = Math.min(22, (H - 64) / rows);
        const fs = rh < 17 ? 11 : 12;
        g.text('每一步：上一个余数 × a，再取模', x0, 18, { size: 11, color: C.muted });
        for (let k = 1; k <= kDone; k++) {
          const y = 40 + (k - 1) * rh;
          const cyc = ord ? Math.floor((k - 1) / ord) : 0;
          rich(g, [[`${am}${sup(k)}`, CYC[cyc % CYC.length]], [` ≡ ${pw[k - 1]}×${am} = ${pw[k - 1] * am} ≡ `, C.muted], [String(pw[k]), pw[k] === 1 ? C.amber : C.text]], x0, y, { size: fs });
        }
      }

      api.readout([
        { k: '素数 p', v: p, c: C.emerald },
        { k: 'a mod p', v: am, c: C.sky },
        { k: `a${sup(kDone)} mod p`, v: pw[kDone], c: C.amber },
        { k: '阶（最小 k 使 aᵏ≡1）', v: am === 0 ? '不存在' : (fin || kDone >= ord ? ord : '?'), c: C.violet },
        { k: `a${sup(p - 1)} mod p`, v: fin ? pw[p - 1] : '?', c: C.rose }
      ]);

      if (am === 0) {
        api.insight(`p = ${p} 整除 a = ${a}，所以 a¹ ≡ 0，之后永远是 0，<b>回不到 1</b>。这正是费马小定理要加上前提 <b>p ∤ a</b>（p 不整除 a）的原因。`, 'warn');
      } else if (!fin) {
        api.insight(`从 a⁰ = 1 出发，每一步把当前余数乘以 ${am} 再对 ${p} 取余。只有 ${p - 1} 个非零余数可去，所以迟早会重复——会回到 1 吗？`);
      } else if (am === 1) {
        api.insight('a ≡ 1，每一步都原地不动：阶 = 1。', 'info');
      } else if (ord === p - 1) {
        api.insight(`<b>${am} 是模 ${p} 的原根</b>：它的幂走遍了 1 ~ ${p - 1} 全部 ${p - 1} 个数，直到第 ${p - 1} 步才回到 1。费马小定理 <b>${am}${sup(p - 1)} ≡ 1 (mod ${p})</b> 成立。`, 'good');
      } else {
        api.insight(`${am} 的幂只在 ${ord} 个数之间打转（阶 = ${ord}），走满 ${p - 1} 步正好绕了 ${(p - 1) / ord} 圈。阶总是 p − 1 = ${p - 1} 的因数，所以无论 a 取什么（只要 p ∤ a），都有 <b>a${sup(p - 1)} ≡ 1 (mod ${p})</b>——这就是费马小定理。`, 'good');
      }
      if (fin && p === 7 && am === 3) api.complete('fermat');
      if (fin && p === 7 && am === 5) api.complete('primroot');
    });
  }

  defineLab('number_theory', {
    title: '时钟算术 · 模运算实验台',
    intro: '把整数轴绕成一个钟面：<b>走满 n 格就回到 0</b>。“a ≡ b (mod n)”的意思是 a 和 b 除以 n 的<b>余数相同</b>，在钟面上停在同一个位置。数论就是研究整数在这种“绕圈”世界里的规律，例如费马小定理：p 是素数且 p ∤ a 时，a^(p−1) ≡ 1 (mod p)。',
    modes: [
      { id: 'clock', label: '时钟算术' },
      { id: 'star', label: '乘法星图' },
      { id: 'power', label: '幂的循环' }
    ],
    steps: {
      clock: [
        '拖动滑块设置<b style="color:#34d399">模数 n</b>、<b style="color:#38bdf8">a</b>、<b style="color:#fb7185">b</b>，选择加法或乘法',
        '看指针从 0 出发：先走 <b style="color:#38bdf8">a</b> 格（蓝），再走 <b style="color:#fb7185">b</b> 格（红）；每绕一圈轨迹就往里缩一点',
        '对照右边：s = <b style="color:#2dd4bf">q</b> × n + <b style="color:#fbbf24">r</b>，指针最终停在余数 <b style="color:#fbbf24">r</b>',
        '试试 a × b：取 n = 12、a = 3、b = 4，会发生什么？'
      ],
      star: [
        '圆周上均匀放 n 个点（0 在正上方，顺时针编号），把每个点 i 连到 k·i mod n',
        '先在 n = 30 时把鼠标移到圆周上，看<b style="color:#38bdf8">点 i</b> 连向哪个<b style="color:#fb7185">点</b>',
        '把 n 调到 100 以上，看心形线浮现；再改变 k 数一数尖点'
      ],
      power: [
        '选一个素数 p 和底数 a，看 a⁰=1, a¹, a², … 在模 p 钟面上的跳跃路径',
        '每一圈用一种颜色；观察序列<b style="color:#fbbf24">一定回到 1</b>，而且第 p − 1 步一定停在 1',
        '把 a 调成 p 的倍数（如 p = 7、a = 7），看费马小定理的前提为什么不能少'
      ]
    },
    missions: [
      { id: 'clock', text: '时钟算术：在 n = 12 的钟面上算 10 + 5，看指针停在 3（10 + 5 ≡ 3 mod 12）' },
      { id: 'cardioid', text: '乘法星图：取 k = 2、点数 n ≥ 100，画出心形线' },
      { id: 'fermat', text: '幂的循环：取 p = 7、a = 3，验证 3⁶ ≡ 1 (mod 7)' },
      { id: 'primroot', text: '3 的幂走遍了 1~6，叫做模 7 的“原根”。再找出模 7 的另一个原根' }
    ],
    setup(api) {
      if (api.mode === 'star') return ntStar(api);
      if (api.mode === 'power') return ntPower(api);
      return ntClock(api);
    }
  });

  /* ======================================================================
   * 2. 组合数学与图论 combinatorics
   * ==================================================================== */

  const pentagon = [0, 1, 2, 3, 4].map(i => {
    const a = Math.PI / 2 + i * TAU / 5;
    return [0.5 + 0.47 * Math.cos(a), 0.53 - 0.47 * Math.sin(a)];
  });
  const GRAPHS = {
    bridges: {
      label: '柯尼斯堡七桥',
      names: ['A', 'B', 'C', 'D'],
      sub: ['小岛', '北岸', '南岸', '东岛'],
      pos: [[0.3, 0.5], [0.45, 0.05], [0.45, 0.95], [0.93, 0.5]],
      edges: [[0, 1, 0.24], [0, 1, -0.24], [0, 2, 0.24], [0, 2, -0.24], [0, 3, 0], [1, 3, 0], [2, 3, 0]]
    },
    house: {
      label: '小房子',
      names: ['A', 'B', 'C', 'D', 'E'],
      pos: [[0.15, 0.96], [0.85, 0.96], [0.15, 0.42], [0.85, 0.42], [0.5, 0.04]],
      edges: [[0, 1, 0], [0, 2, 0], [1, 3, 0], [2, 3, 0], [0, 3, 0], [1, 2, 0], [2, 4, 0], [3, 4, 0]]
    },
    star: {
      label: '五边形 + 五角星',
      names: ['A', 'B', 'C', 'D', 'E'],
      pos: pentagon,
      edges: [[0, 1, 0], [1, 2, 0], [2, 3, 0], [3, 4, 0], [4, 0, 0], [0, 2, 0], [0, 3, 0], [1, 3, 0], [1, 4, 0], [2, 4, 0]]
    },
    square: {
      label: '正方形 + 两条对角线',
      names: ['A', 'B', 'C', 'D'],
      pos: [[0.1, 0.1], [0.9, 0.1], [0.9, 0.9], [0.1, 0.9]],
      edges: [[0, 1, 0], [1, 2, 0], [2, 3, 0], [3, 0, 0], [0, 2, 0], [1, 3, 0]]
    }
  };

  function cbEuler(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.gid) S.gid = 'house';
    if (!S.walk) S.walk = { verts: [], edges: [] };
    let flash = null;

    api.choice({
      label: '图', value: S.gid,
      options: [{ value: 'house', label: '小房子' }, { value: 'bridges', label: '七桥' }, { value: 'star', label: '五角星' }, { value: 'square', label: '方框+对角线' }],
      onChange: v => { S.gid = v; S.walk = { verts: [], edges: [] }; flash = null; }
    });
    api.button('↶ 撤销', () => {
      const w = S.walk;
      if (w.edges.length) { w.edges.pop(); w.verts.pop(); } else w.verts.length = 0;
      flash = null;
    });
    api.button('↺ 重来', () => { S.walk = { verts: [], edges: [] }; flash = null; });

    const L = Math.max(120, Math.min(W - 80, H - 104));
    const left = (W - L) / 2, top = 72 + (H - 104 - L) / 2;
    const VR = 14;
    const geo = () => {
      const G = GRAPHS[S.gid];
      const P = G.pos.map(([x, y]) => [left + x * L, top + y * L]);
      const curves = G.edges.map(([u, v, bend]) => {
        const [x1, y1] = P[u], [x2, y2] = P[v];
        const dx = x2 - x1, dy = y2 - y1;
        const qx = (x1 + x2) / 2 - dy * bend, qy = (y1 + y2) / 2 + dx * bend;
        const pts = [];
        for (let i = 0; i <= 16; i++) {
          const t = i / 16, s = 1 - t;
          pts.push([s * s * x1 + 2 * s * t * qx + t * t * x2, s * s * y1 + 2 * s * t * qy + t * t * y2]);
        }
        return pts;
      });
      const deg = G.pos.map(() => 0);
      G.edges.forEach(([u, v]) => { deg[u]++; deg[v]++; });
      return { G, P, curves, deg };
    };
    const hitV = p => {
      const { P } = geo();
      let best = -1, bd = VR + 10;
      P.forEach(([x, y], i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = i; } });
      return best;
    };
    function tap(v, loud) {
      const { G } = geo(), w = S.walk;
      if (!w.verts.length) { w.verts.push(v); flash = null; return; }
      const c = w.verts[w.verts.length - 1];
      if (v === c) return;
      const used = new Set(w.edges);
      const e = G.edges.findIndex((ed, i) => !used.has(i) && ((ed[0] === c && ed[1] === v) || (ed[0] === v && ed[1] === c)));
      if (e < 0) {
        if (loud) {
          const linked = G.edges.some(ed => (ed[0] === c && ed[1] === v) || (ed[0] === v && ed[1] === c));
          flash = { t: 2.2, html: linked ? `${G.names[c]} 和 ${G.names[v]} 之间的边已经走过了——每条边只能走一次。` : `${G.names[c]} 和 ${G.names[v]} 之间没有边，只能沿着边走到相邻的顶点。` };
        }
        return;
      }
      w.edges.push(e); w.verts.push(v); flash = null;
    }
    let dragging = false;
    api.pointer({
      down(p) { const v = hitV(p); if (v < 0) return; dragging = true; tap(v, true); },
      move(p) {
        const v = hitV(p);
        api.setCursor(v >= 0 ? 'pointer' : 'default');
        if (dragging && v >= 0) tap(v, false);
      },
      up() { dragging = false; },
      leave() { dragging = false; }
    });

    api.frame((dt, t) => {
      const { G, P, curves, deg } = geo(), w = S.walk;
      const E = G.edges.length, used = new Set(w.edges);
      const cur = w.verts.length ? w.verts[w.verts.length - 1] : -1;
      const start = w.verts.length ? w.verts[0] : -1;
      const odd = deg.map((d, i) => (d % 2 ? i : -1)).filter(i => i >= 0);
      const avail = cur < 0 ? [] : G.edges.map((ed, i) => i).filter(i => !used.has(i) && (G.edges[i][0] === cur || G.edges[i][1] === cur));
      const finished = w.edges.length === E;
      const stuck = cur >= 0 && !finished && !avail.length;
      if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null; }

      g.clear();
      const verdict = odd.length === 0 ? '可以一笔画回到起点' : odd.length === 2 ? '可以一笔画（奇点出发）' : '不可能一笔画';
      const compact = W < 520;
      rich(g, [[G.label + '：', C.text], [`奇点 ${odd.length} 个`, C.rose], [' → ' + verdict, odd.length > 2 ? C.amber : C.emerald]], 10, 14, { size: compact ? 12 : 13, mono: false });
      g.text('点一个顶点作起点，再依次点（或拖到）相邻顶点；每条边只能走一次', 10, 33, { size: compact ? 10 : 11, color: C.dim });
      if (S.gid === 'bridges' && !compact) g.text('顶点 = 陆地，边 = 桥', W - 10, 33, { size: 11, color: C.dim, align: 'right' });

      // 边
      curves.forEach((pts, i) => {
        if (used.has(i)) return;
        const hint = avail.includes(i);
        g.polyline(pts, { color: hint ? C.sky : C.faint, width: hint ? 3.5 : 3, alpha: hint ? 0.55 + 0.35 * Math.sin(t * 5) : 1 });
      });
      w.edges.forEach(i => g.polyline(curves[i], { color: C.amber, width: 4.5 }));
      w.edges.forEach((i, k) => {
        const [mx, my] = curves[i][8];
        g.circle(mx, my, 8, { fill: C.panel, stroke: C.amber, width: 1.5 });
        g.text(String(k + 1), mx, my, { size: 10, color: C.amber, align: 'center', weight: 800, mono: true });
      });
      // 顶点
      const ctr = [left + L / 2, top + L / 2];
      P.forEach(([x, y], i) => {
        const isOdd = deg[i] % 2 === 1;
        if (i === cur) g.circle(x, y, VR + 6 + 2 * Math.sin(t * 6), { stroke: C.amber, width: 2.5 });
        g.circle(x, y, VR, { fill: i === start ? '#3b2f0b' : C.panel, stroke: isOdd ? C.rose : C.emerald, width: 2.5 });
        g.text(G.names[i], x, y, { size: 13, color: C.text, align: 'center', weight: 800 });
        let dx = x - ctr[0], dy = y - ctr[1];
        const dl = Math.hypot(dx, dy) || 1;
        dx /= dl; dy /= dl;
        const lab = `度 ${deg[i]}` + (G.sub && !compact ? ` · ${G.sub[i]}` : '');
        const tw = g.measure(lab, { size: 10.5, weight: 700 });
        const bx = x + dx * (24 + tw / 2), by = y + dy * 26;
        g.text(lab, api.clamp(bx, tw / 2 + 6, W - tw / 2 - 6), api.clamp(by, 46, H - 8), { size: 10.5, color: isOdd ? C.rose : C.emerald, align: 'center', weight: 700, bg: C.panel });
        if (i === start) g.text('起点', x - dx * (VR + 16), y - dy * (VR + 12), { size: 10, color: C.amber, align: 'center', weight: 800, bg: C.panel });
      });

      const nm = i => G.names[i];
      api.readout([
        { k: '顶点 V', v: G.pos.length, c: C.text },
        { k: '边 E', v: E, c: C.text },
        { k: '已走', v: `${w.edges.length} / ${E}`, c: C.amber },
        { k: '奇点（度为奇数）', v: odd.length ? `${odd.length} 个：${odd.map(nm).join(' ')}` : '0 个', c: C.rose },
        { k: '当前位置', v: cur >= 0 ? nm(cur) : '—', c: C.sky }
      ]);

      if (flash) api.insight(flash.html, 'warn');
      else if (finished) {
        api.insight(cur === start
          ? `完成！走完全部 ${E} 条边并<b>回到起点 ${nm(start)}</b>：这是一条“欧拉回路”。所有顶点都是偶数度，所以从哪个顶点出发都能做到。`
          : `完成！从奇点 <b>${nm(start)}</b> 出发、在奇点 <b>${nm(cur)}</b> 结束——正如欧拉的规则：恰有 2 个奇点时，一笔画必须从一个奇点走到另一个奇点。`, 'good');
      } else if (stuck) {
        let why;
        if (odd.length > 2) why = `这张图有 ${odd.length} 个奇点：一个奇点每次“进来又出去”用掉 2 条边，最后总会剩一条，所以它只能当起点或终点；可起点、终点一共只有 2 个——<b>无论怎么走都不可能</b>。`;
        else if (odd.length === 2 && !odd.includes(start)) why = `这张图的奇点是 ${odd.map(nm).join(' 和 ')}，起点必须选其中之一。点「重来」换个起点再试。`;
        else why = '不过这张图是可以一笔画的：起点没问题，只是走法不对。点「撤销」退几步换条路（窍门：先别走那条“走过去就回不来”的边）。';
        api.insight(`卡住了！还剩 <b>${E - w.edges.length}</b> 条边没走，可 ${nm(cur)} 已经没有没走过的边了。${why}`, 'warn');
      } else if (cur < 0) {
        const pre = S.gid === 'bridges' ? '欧拉（1736）的洞见：只看陆地（顶点）和桥（边）怎么连，与桥的长短、位置都无关。' : '';
        if (odd.length === 0) api.insight(pre + '所有顶点的度都是偶数（<b>0 个奇点</b>）⇒ 可以从任意顶点出发一笔画完，并且<b>回到起点</b>。点一个顶点开始吧。');
        else if (odd.length === 2) api.insight(pre + `恰有 <b>2 个奇点</b>（${odd.map(nm).join('、')}）⇒ 能一笔画，但必须<b>从一个奇点出发、在另一个奇点结束</b>。`);
        else api.insight(pre + `有 <b>${odd.length} 个奇点</b>（度为奇数的顶点）⇒ 不可能一笔画！不信就试试——你一定会卡住。`, 'warn');
      } else {
        api.insight(`中途每经过一个顶点，都要“走进去一次、走出来一次”，用掉 2 条边。所以<b>除了起点和终点，每个顶点的度都必须是偶数</b>——这就是判断能否一笔画的秘诀。（闪烁的蓝边是现在可以走的边）`);
      }
      if (finished && S.gid === 'house') api.complete('house');
      if (stuck && S.gid === 'bridges') api.complete('stuck');
      if (finished && cur === start) api.complete('circuit');
    });
  }

  function binom(n, k) {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let i = 1; i <= k; i++) r = r * (n - k + i) / i;
    return Math.round(r);
  }
  const fact = n => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
  function kSubsets(n, k) {
    const out = [], cur = [];
    (function rec(s) {
      if (cur.length === k) { out.push(cur.slice()); return; }
      for (let i = s; i <= n; i++) { cur.push(i); rec(i + 1); cur.pop(); }
    })(1);
    return out;
  }
  const BALL = ['#38bdf8', '#fb7185', '#fbbf24', '#34d399', '#a78bfa', '#fb923c', '#f472b6', '#2dd4bf', '#a3e635', '#818cf8', '#facc15', '#22d3ee'];

  function cbPascal(api) {
    const { g, C, W, H, store: S } = api;
    if (S.pn == null) { S.pn = 4; S.pk = 2; }
    const compact = W < 520;
    const sn = api.slider({ label: 'n（球数）', min: 0, max: 12, step: 1, value: S.pn, onInput: v => { S.pn = v; if (S.pk > v) { S.pk = v; sk.value = v; } } });
    const sk = api.slider({ label: 'k（选几个）', min: 0, max: 12, step: 1, value: S.pk, onInput: v => { S.pk = Math.min(v, S.pn); if (v > S.pn) sk.value = S.pn; } });

    // 杨辉三角布局
    let ax, ty, cw, ch, gx, gy, gw, gh;
    if (compact) {
      cw = Math.min((W - 16) / 13, 34); ch = Math.min((H * 0.5) / 13, 22);
      ax = W / 2; ty = 8;
      gx = 8; gy = ty + 13 * ch + 10; gw = W - 16; gh = H - gy - 4;
    } else {
      const tw = W * 0.55;
      cw = Math.min((tw - 20) / 13, 40); ch = Math.min((H - 24) / 13, 28);
      ax = 10 + tw / 2; ty = 12;
      gx = W * 0.57; gy = 10; gw = W - gx - 10; gh = H - 20;
    }
    const cellXY = (r, j) => [ax + (j - r / 2) * cw, ty + r * ch + ch / 2];
    const fs = Math.max(10, Math.min(12, cw / 2.1, ch * 0.7));
    const hitCell = p => {
      const r = Math.round((p.y - ty - ch / 2) / ch);
      if (r < 0 || r > 12) return null;
      const j = Math.round((p.x - ax) / cw + r / 2);
      if (j < 0 || j > r) return null;
      const [x, y] = cellXY(r, j);
      return Math.abs(p.x - x) < cw / 2 && Math.abs(p.y - y) < ch / 2 ? [r, j] : null;
    };
    api.pointer({
      down(p) { const c = hitCell(p); if (c) { S.pn = c[0]; S.pk = c[1]; sn.value = c[0]; sk.value = c[1]; } },
      move(p) { api.setCursor(hitCell(p) ? 'pointer' : 'default'); }
    });

    api.frame(() => {
      const n = S.pn, k = Math.min(S.pk, n);
      const val = binom(n, k), Lp = binom(n - 1, k - 1), Rp = binom(n - 1, k);
      g.clear();
      // —— 三角形
      for (let r = 0; r <= 12; r++) {
        for (let j = 0; j <= r; j++) {
          const [x, y] = cellXY(r, j);
          const isT = r === n && j === k, isL = n > 0 && r === n - 1 && j === k - 1, isR = n > 0 && r === n - 1 && j === k;
          const col = isT ? C.amber : isL ? C.sky : isR ? C.rose : null;
          if (col) g.rect(x - cw / 2 + 1, y - ch / 2 + 1, cw - 2, ch - 2, { fill: api.alpha(col, 0.25), stroke: col, width: 1.5, radius: 4 });
          g.text(String(binom(r, j)), x, y, { size: fs, color: col || (r === n ? C.text : C.dim), align: 'center', weight: col ? 800 : 500, mono: true });
        }
      }
      if (n > 0) {
        const [tx, tyy] = cellXY(n, k);
        if (k > 0) { const [lx, ly] = cellXY(n - 1, k - 1); g.arrow(lx + cw * 0.15, ly + ch * 0.3, tx - cw * 0.15, tyy - ch * 0.3, { color: C.sky, width: 1.6, head: 6 }); }
        if (k < n) { const [rx, ry] = cellXY(n - 1, k); g.arrow(rx - cw * 0.15, ry + ch * 0.3, tx + cw * 0.15, tyy - ch * 0.3, { color: C.rose, width: 1.6, head: 6 }); }
      }

      // —— 组合列表
      let y = gy + 10;
      const hs = compact || gw < 250 ? 11.5 : 13;
      rich(g, [[`C(${n},${k})`, C.amber], [` = ${n}!/(${k}!·${n - k}!) = `, C.muted], [String(val), C.amber]], gx, y, { size: hs });
      y += compact ? 18 : 22;
      if (!compact) {
        if (k > 0 && n > 0) {
          const num = []; for (let i = 0; i < k; i++) num.push(n - i);
          const den = []; for (let i = k; i >= 1; i--) den.push(i);
          const sNum = num.length > 4 ? `${num.slice(0, 3).join('×')}×…×${num[num.length - 1]}` : num.join('×');
          const sDen = den.length > 4 ? `${den.slice(0, 3).join('×')}×…×1` : den.join('×');
          g.text(`= (${sNum}) / (${sDen})`, gx, y, { size: gw < 250 ? 11 : 12, color: C.muted, mono: true });
        } else g.text(k === 0 ? '什么都不选：只有 1 种' : '', gx, y, { size: 12, color: C.muted });
        y += 24;
      }
      if (n > 0 && k > 0 && k < n) {
        rich(g, [[`含 ${n} 号球：${Lp} 种`, C.sky], ['   ', C.muted], [`不含：${Rp} 种`, C.rose]], gx, y, { size: compact ? 11 : 12, mono: false });
        y += compact ? 14 : 18;
      }
      if (n === 0) {
        g.text('（空集：什么都不选，只有这 1 种）', gx, y + 12, { size: 11, color: C.dim });
      } else if (val <= 20) {
        const subs = kSubsets(n, k);
        subs.sort((A, B) => (A.includes(n) ? 1 : 0) - (B.includes(n) ? 1 : 0));
        const ah = gy + gh - y;
        let r = 2.5, cols = 1, iw = 0, ih = 0;
        for (let rr = 7; rr >= 2.5; rr -= 0.5) {
          iw = Math.max(1, n) * (2 * rr + 2) + 8; ih = 2 * rr + 8;
          cols = Math.max(1, Math.floor((gw + 5) / (iw + 5)));
          r = rr;
          if (Math.ceil(subs.length / cols) * (ih + 4) <= ah) break;
        }
        subs.forEach((sb, idx) => {
          const cx0 = gx + (idx % cols) * (iw + 5), cy0 = y + Math.floor(idx / cols) * (ih + 4);
          const withN = n > 0 && sb.includes(n);
          g.rect(cx0, cy0, iw, ih, { stroke: k > 0 && k < n ? (withN ? C.sky : C.rose) : C.dim, width: 1.2, radius: 5, fill: C.panel });
          for (let b = 1; b <= n; b++) {
            const bx = cx0 + 4 + (b - 0.5) * (2 * r + 2), by = cy0 + ih / 2;
            if (sb.includes(b)) g.circle(bx, by, r, { fill: BALL[b - 1] });
            else g.circle(bx, by, r * 0.55, { stroke: C.faint, width: 1 });
          }
        });
      } else {
        g.text(`共 ${val} 种，太多了不逐一列出`, gx, y + 10, { size: 12, color: C.muted });
        g.text('（C(n,k) ≤ 20 时会把每种选法都画出来）', gx, y + 30, { size: 11, color: C.dim });
      }

      api.readout([
        { k: 'C(n,k)', v: val, c: C.amber },
        { k: '左上 + 右上', v: n > 0 ? `${Lp} + ${Rp} = ${Lp + Rp}` : '—', c: C.sky },
        { k: 'n!/(k!(n−k)!)', v: `${fact(n)}/(${fact(k)}×${fact(n - k)})`, c: C.muted },
        { k: `第 ${n} 行之和`, v: `2${sup(n)} = ${Math.pow(2, n)}`, c: C.emerald }
      ]);
      if (n === 0) api.insight('C(0,0) = 1：从 0 个球里选 0 个，只有“什么都不选”这 1 种。三角形的顶端就是它。');
      else if (k === 0 || k === n) api.insight(`C(${n},${k}) = 1：${k === 0 ? '一个都不选' : '全部都选'}只有 1 种选法，所以三角形两条斜边上全是 1。`);
      else {
        const why = `为什么等于左上加右上？盯住 ${n} 号球：<b style="color:#38bdf8">选它</b>，剩下 ${k - 1} 个从前 ${n - 1} 个里选，有 C(${n - 1},${k - 1}) = ${Lp} 种（左上）；<b style="color:#fb7185">不选它</b>，${k} 个全从前 ${n - 1} 个里选，有 C(${n - 1},${k}) = ${Rp} 种（右上）。两类不重不漏，加起来就是 ${val}。`;
        const sym = k > n / 2 ? ` 另外 C(${n},${k}) = C(${n},${n - k})：选出 ${k} 个，等于决定留下哪 ${n - k} 个。` : '';
        api.insight((n === 5 && k === 2 ? '<b>5 选 2 共 10 种</b>，上面一种不差全画出来了。' : '') + why + sym, n === 5 && k === 2 ? 'good' : 'info');
      }
      if (n === 5 && k === 2) api.complete('c52');
    });
  }

  defineLab('combinatorics', {
    title: '一笔画 · 杨辉三角实验台',
    intro: '图论只关心<b>“谁和谁相连”</b>：把陆地看成点、桥看成边，七桥问题就变成“能否一笔画”。欧拉发现答案只取决于<b>奇数度顶点的个数</b>。组合数 C(n,k) 则回答“从 n 个东西里选 k 个有几种选法”，它们排成的杨辉三角里，每个数等于左上与右上两数之和。',
    modes: [
      { id: 'euler', label: '一笔画' },
      { id: 'pascal', label: '组合数与杨辉三角' }
    ],
    steps: {
      euler: [
        '选一张图，点一个顶点作为起点，再依次点相邻的顶点（也可以按住拖过去）',
        '走过的边变成<b style="color:#fbbf24">黄色</b>并标上顺序；闪烁的<b style="color:#38bdf8">蓝边</b>是此刻能走的边',
        '顶点旁的“度”= 连着几条边：<b style="color:#fb7185">红色是奇数</b>，<b style="color:#34d399">绿色是偶数</b>。数一数奇点，再预测能否一笔画',
        '走不通就点「撤销」或「重来」'
      ],
      pascal: [
        '拖动滑块（或直接点三角形里的数）选择 n 和 k',
        '<b style="color:#fbbf24">黄色</b>格 = C(n,k)，它等于<b style="color:#38bdf8">左上</b>与<b style="color:#fb7185">右上</b>两格之和',
        '右边把每一种选法都画了出来：<b style="color:#38bdf8">蓝框</b>含最后一号球，<b style="color:#fb7185">红框</b>不含——数一数两类各有几种'
      ]
    },
    missions: [
      { id: 'house', text: '一笔画完“小房子”的全部 8 条边' },
      { id: 'stuck', text: '在七桥图上一直走到无路可走（还有边没走，却已没有可走的边）' },
      { id: 'circuit', text: '找一张能“回到起点”的图，完成一条起点 = 终点的一笔画回路' },
      { id: 'c52', text: '在杨辉三角里找到“5 选 2”，数出共 10 种选法' }
    ],
    setup(api) {
      if (api.mode === 'pascal') return cbPascal(api);
      return cbEuler(api);
    }
  });

  /* ======================================================================
   * 3. 群论 group_theory —— 正三角形的 6 个对称
   *    约定：XY（或 X·Y）= 先做 X，再做 Y（从左往右读，与按按钮的顺序一致）
   *    元素用“位置置换”表示：p[i] = 原来在位置 i 的顶点被移到的位置
   *    位置 0 = 上，1 = 左下，2 = 右下（逆时针编号）
   * ==================================================================== */
  const compP = (X, Y) => [Y[X[0]], Y[X[1]], Y[X[2]]];   // 先 X 后 Y
  const GEL = (() => {
    const e = [0, 1, 2], r = [1, 2, 0], s = [0, 2, 1], r2 = compP(r, r);
    const list = [
      { name: 'e', p: e, rot: 0, desc: '不动' },
      { name: 'r', p: r, rot: 1, desc: '逆时针转 120°' },
      { name: 'r²', p: r2, rot: 2, desc: '逆时针转 240°' },
      { name: 's', p: s, refl: true, desc: '沿竖直轴翻折' },
      { name: 'rs', p: compP(r, s), refl: true, desc: '沿过左下角的轴翻折' },
      { name: 'r²s', p: compP(r2, s), refl: true, desc: '沿过右下角的轴翻折' }
    ];
    list.forEach(el => { if (el.refl) el.fix = el.p.findIndex((v, i) => v === i); });
    return list;
  })();
  const gIdx = p => GEL.findIndex(el => el.p[0] === p[0] && el.p[1] === p[1] && el.p[2] === p[2]);
  const gMul = (x, y) => gIdx(compP(GEL[x].p, GEL[y].p));
  const SLOT = [0, 1, 2].map(i => Math.PI / 2 + i * TAU / 3);
  const arrOf = st => { const p = GEL[st].p, arr = []; for (let i = 0; i < 3; i++) arr[p[i]] = i + 1; return arr; };
  /** 三个顶点（编号 1,2,3）的位置（单位圆上，数学坐标）；motion 为正在进行的操作，u ∈ [0,1] */
  function triPos(st, motion, u) {
    const arr = arrOf(st), pos = [];
    for (let slot = 0; slot < 3; slot++) {
      let x = Math.cos(SLOT[slot]), y = Math.sin(SLOT[slot]);
      if (motion != null && u > 0) {
        const el = GEL[motion], k = ease(Math.min(1, u));
        if (el.refl) {
          const dx = Math.cos(SLOT[el.fix]), dy = Math.sin(SLOT[el.fix]);
          const dp = x * dx + y * dy, c = Math.cos(Math.PI * k);
          x = dp * dx + (x - dp * dx) * c; y = dp * dy + (y - dp * dy) * c;
        } else {
          const a = el.rot * TAU / 3 * k, ca = Math.cos(a), sa = Math.sin(a);
          [x, y] = [x * ca - y * sa, x * sa + y * ca];
        }
      }
      pos[arr[slot] - 1] = [x, y];
    }
    return pos;
  }
  const VCOL = ['#fbbf24', '#34d399', '#a78bfa'];   // 顶点 1、2、3 的颜色
  const elColor = (C, i) => (GEL[i].refl ? C.rose : C.sky);

  function drawTri(api, cx, cy, Rt, pos, o = {}) {
    const { g, C } = api;
    const P = pos.map(([x, y]) => [cx + x * Rt, cy - y * Rt]);
    // 固定的“轮廓”：对称操作后三角形总是占据同样的位置
    if (o.slots !== false) {
      g.poly(SLOT.map(a => [cx + Math.cos(a) * Rt, cy - Math.sin(a) * Rt]), { stroke: C.faint, width: 1.5, dash: [5, 5], close: true });
    }
    const [a, b, c] = pos;
    const area = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    const area0 = 3 * Math.sqrt(3) / 4;
    const front = area >= 0;
    g.poly(P, { fill: api.alpha(front ? C.sky : C.rose, 0.12 + 0.2 * Math.abs(area) / area0), stroke: '#e2e8f0', width: 2 });
    // 转向箭头：1→2→3 是逆时针（正面）还是顺时针（反面）
    if (Math.abs(area) > area0 * 0.35 && o.arrow !== false) {
      const gx = (P[0][0] + P[1][0] + P[2][0]) / 3, gy = (P[0][1] + P[1][1] + P[2][1]) / 3;
      const r = Rt * 0.26, a0 = Math.PI / 2, a1 = front ? a0 + 4.4 : a0 - 4.4;
      g.arc(gx, gy, r, a0, a1, { color: front ? C.sky : C.rose, width: 2 });
      const ex = gx + r * Math.cos(a1), ey = gy - r * Math.sin(a1);
      const tx = front ? -Math.sin(a1) : Math.sin(a1), ty = front ? -Math.cos(a1) : Math.cos(a1);
      g.arrow(ex - tx * 6, ey - ty * 6, ex + tx * 2, ey + ty * 2, { color: front ? C.sky : C.rose, width: 2, head: 7 });
    }
    const vr = Math.max(8, Math.min(14, Rt * 0.14));
    P.forEach(([x, y], i) => {
      g.circle(x, y, vr, { fill: VCOL[i], stroke: '#0b1220', width: 2 });
      g.text(String(i + 1), x, y + 0.5, { size: vr > 10 ? 12 : 10, color: '#0b1220', align: 'center', weight: 900 });
    });
    return front;
  }

  function gtTriangle(api) {
    const { g, C, W, H, store: S } = api;
    if (S.cur == null) { S.cur = 0; S.hist = []; S.visited = [0]; S.target = null; }
    const compact = W < 520;
    let Rt, tcx, tcy, x0, cell;
    if (compact) {
      Rt = Math.max(44, Math.min(W * 0.47, H - 110) / 2 - 12);
      tcx = W * 0.24; tcy = H / 2 + 14;
      x0 = W * 0.5; cell = Math.min((W - x0 - 6) / 7, (H - 74) / 7, 42);
    } else {
      Rt = Math.min(H - 120, W * 0.4) / 2;
      tcx = 30 + Rt + 10; tcy = H / 2 + 14;
      x0 = tcx + Rt + 70; cell = Math.min((W - x0 - 12) / 7, (H - 74) / 7, 46);
    }
    const ty0 = 46;
    let anim = null, lastCell = null, msg = null;
    const queue = [];
    const busy = () => !!anim || queue.length > 0;

    api.button('旋转 120°（r）', () => { if (queue.length < 3) queue.push(1); }, { primary: true });
    api.button('竖直翻折（s）', () => { if (queue.length < 3) queue.push(3); }, { primary: true });
    api.button('↶ 撤销', () => {
      if (busy() || !S.hist.length) return;
      const h = S.hist.pop();
      S.cur = h.from; lastCell = null; msg = null;
    });
    api.button('↺ 重置', () => { if (busy()) return; S.cur = 0; S.hist = []; lastCell = null; msg = null; S.target = null; });
    api.button('🎯 随机目标', () => {
      if (busy()) return;
      const cand = [0, 1, 2, 3, 4, 5].filter(i => i !== S.cur);
      const tg = cand[api.randInt(0, cand.length - 1)];
      // 用 r、s 两个按钮从当前状态到目标的最少步数（广度优先搜索）
      const dist = { [S.cur]: 0 }, q = [S.cur];
      while (q.length) { const x = q.shift(); [1, 3].forEach(m => { const y = gMul(x, m); if (dist[y] == null) { dist[y] = dist[x] + 1; q.push(y); } }); }
      S.target = { el: tg, moves: 0, min: dist[tg], cheat: false };
      msg = null;
    });

    const cellAt = p => {
      const c = Math.floor((p.x - x0) / cell) - 1, r = Math.floor((p.y - ty0) / cell) - 1;
      if (c < -1 || c > 5 || r < -1 || r > 5 || p.x < x0 || p.y < ty0) return null;
      return [r, c];
    };
    api.pointer({
      down(p) {
        if (busy()) return;
        const rc = cellAt(p);
        if (rc) {
          const [r, c] = rc;
          if (r >= 0 && c >= 0) {        // 表格内：先跳到 X 再做 Y
            if (S.cur !== r) { S.hist.push({ from: S.cur, m: null, to: r }); S.cur = r; }
            queue.push(c);
            if (S.target) S.target.cheat = true;
          } else if (r === -1 && c >= 0) { // 列标题：对当前状态做这个操作
            queue.push(c);
            if (S.target && c !== 1 && c !== 3) S.target.cheat = true;
          }
          return;
        }
        if (Math.hypot(p.x - tcx, p.y - tcy) < Rt) queue.push(1);   // 点三角形 = 旋转
      },
      move(p) {
        const rc = cellAt(p);
        api.setCursor((rc && rc[1] >= 0) || Math.hypot(p.x - tcx, p.y - tcy) < Rt ? 'pointer' : 'default');
      }
    });

    function finishMove(from, m) {
      const to = gMul(from, m);
      S.hist.push({ from, m, to });
      S.cur = to;
      lastCell = [from, m];
      if (!S.visited.includes(to)) S.visited.push(to);
      const H3 = S.hist.slice(-3);
      const N = i => GEL[i].name;
      if (to === 0 && H3.length === 3 && H3.every(h => h.m === 1) && H3[0].from === 0) {
        msg = { tone: 'good', html: '<b>r · r · r = e</b>：连转三次 120° 回到原样（r³ = e）。所以 <b>r 的逆元是 r²</b>：r · r² = e，转 120° 之后再转 240° 就抵消了。' };
        api.complete('inverse');
      } else if (to === 0 && m === 3 && from === 3) {
        msg = { tone: 'good', html: '<b>s · s = e</b>：翻两次回到原样，翻折的逆元就是它自己。' };
      } else if (S.visited.length === 6 && !S.shown6) {
        S.shown6 = true;
        msg = { tone: 'good', html: '<b>6 种状态全部找到了！</b>无论怎样组合 r 和 s，结果都跳不出这 6 种（<b>封闭性</b>）：这个群的“阶”是 6（它叫二面体群 D₃，也就是 1、2、3 的全部 3! = 6 种排列）。魔方的所有转法也构成一个群，只不过有约 4.3×10¹⁹ 个元素。' };
      } else {
        msg = { tone: 'info', html: `${N(from)} · ${N(m)} = <b>${N(to)}</b>：先 ${N(from)}，再 ${N(m)}（${GEL[m].desc}），对应右表第 <b>${N(from)}</b> 行、第 <b>${N(m)}</b> 列。` };
      }
      if (S.visited.length === 6) api.complete('all6');
      if (S.target) {
        if (m === 1 || m === 3) S.target.moves++;
        if (to === S.target.el) {
          const T = S.target;
          if (!T.cheat && T.moves === T.min) {
            msg = { tone: 'good', html: `🎯 到达目标 <b>${N(to)}</b>，只用了 ${T.moves} 步——正是最少步数！` };
            api.complete('target');
          } else {
            msg = { tone: 'warn', html: `到达目标 ${N(to)}，${T.cheat ? '但用了表格跳转' : `但用了 ${T.moves} 步`}；只用 r、s 按钮最少只要 ${T.min} 步。再点「随机目标」挑战一次。` };
          }
          S.target = null;
        }
      }
    }

    api.frame(dt => {
      if (!anim && queue.length) anim = { from: S.cur, m: queue.shift(), u: 0 };
      if (anim) {
        anim.u += dt / 0.75;
        if (anim.u >= 1) { const a = anim; anim = null; finishMove(a.from, a.m); }
      }
      g.clear();
      // —— 左：三角形
      const st = anim ? anim.from : S.cur;
      g.line(tcx, tcy - Rt - 16, tcx, tcy + Rt * 0.5 + 16, { color: C.rose, width: 1.2, dash: [4, 5], alpha: 0.7 });
      g.text('s 的翻折轴', tcx + 6, tcy - Rt - 14, { size: 10, color: C.rose, alpha: 0.8 });
      if (anim && GEL[anim.m].refl && anim.m !== 3) {
        const a = SLOT[GEL[anim.m].fix];
        g.line(tcx + Math.cos(a) * (Rt + 16), tcy - Math.sin(a) * (Rt + 16), tcx - Math.cos(a) * (Rt * 0.5 + 14), tcy + Math.sin(a) * (Rt * 0.5 + 14), { color: C.rose, width: 1.5, dash: [4, 4] });
      }
      const front = drawTri(api, tcx, tcy, Rt, triPos(st, anim ? anim.m : null, anim ? anim.u : 0));
      const name = anim ? '…' : GEL[S.cur].name;
      rich(g, [['当前 = ', C.muted], [name, anim ? C.muted : elColor(C, S.cur)]], 10, 16, { size: compact ? 14 : 16, mono: false });
      g.text(front ? '正面（1→2→3 逆时针）' : '反面（1→2→3 顺时针）', 10, H - 12, { size: compact ? 10 : 11, color: front ? C.sky : C.rose });
      if (S.target) {
        const gx = compact ? W * 0.44 : tcx + Rt + 6, gy = compact ? 24 : 34, gr = 15;
        drawTri(api, gx - gr, gy, gr, triPos(S.target.el), { slots: false, arrow: false });
        g.text('目标', gx - gr, gy + gr + 6, { size: 10, color: C.amber, align: 'center', weight: 700 });
      }

      // —— 右：凯莱表（第 X 行、第 Y 列 = X·Y = 先 X 后 Y）
      g.text(compact ? 'X·Y = 先 X 后 Y' : '第 X 行、第 Y 列 = X·Y = 先 X 后 Y', x0, 16, { size: compact ? 10.5 : 11.5, color: C.muted });
      if (!compact) g.text('点格子演示；点列标题 = 对当前状态做该操作', x0, 33, { size: 10.5, color: C.dim });
      else g.text('点格子可演示', x0, 32, { size: 10, color: C.dim });
      const fsz = cell < 30 ? 10 : 12;
      g.rect(x0, ty0, cell, cell, { fill: C.panel });
      g.text('X\\Y', x0 + cell / 2, ty0 + cell / 2, { size: 10, color: C.dim, align: 'center' });
      for (let i = 0; i < 6; i++) {
        const hx = x0 + (i + 1) * cell, hy = ty0 + (i + 1) * cell;
        g.rect(hx + 1, ty0 + 1, cell - 2, cell - 2, { fill: C.panel });
        g.text(GEL[i].name, hx + cell / 2, ty0 + cell / 2, { size: fsz + 1, color: elColor(C, i), align: 'center', weight: 800 });
        g.rect(x0 + 1, hy + 1, cell - 2, cell - 2, { fill: C.panel, stroke: !anim && i === S.cur ? C.amber : null, width: 2 });
        g.text(GEL[i].name, x0 + cell / 2, hy + cell / 2, { size: fsz + 1, color: elColor(C, i), align: 'center', weight: 800 });
        for (let j = 0; j < 6; j++) {
          const v = gMul(i, j), cx0 = x0 + (j + 1) * cell, cy0 = ty0 + (i + 1) * cell;
          const isLast = lastCell && lastCell[0] === i && lastCell[1] === j;
          g.rect(cx0 + 1, cy0 + 1, cell - 2, cell - 2, { fill: api.alpha(elColor(C, v), isLast ? 0.4 : 0.1), stroke: isLast ? C.amber : null, width: 2, radius: 3 });
          g.text(GEL[v].name, cx0 + cell / 2, cy0 + cell / 2, { size: fsz, color: isLast ? '#fff' : C.text, align: 'center', weight: isLast ? 800 : 500 });
        }
      }

      api.readout([
        { k: '当前状态', v: anim ? '…' : GEL[S.cur].name, c: C.amber },
        { k: '顶点排列（上, 左下, 右下）', v: arrOf(anim ? anim.from : S.cur).join(', '), c: C.text },
        { k: '已发现的状态', v: `${S.visited.length} / 6`, c: C.emerald },
        { k: '操作步数', v: S.hist.length, c: C.muted }
      ]);
      if (S.target && !msg) {
        api.insight(`🎯 目标：把三角形变成左上角小图的样子（${GEL[S.target.el].name}）。只用 r、s 按钮，最少几步能到？`, 'info');
      } else if (msg) api.insight(msg.html, msg.tone);
      else api.insight('每个按钮都是一个“对称操作”：做完后三角形仍占据原来的位置（虚线轮廓），只是顶点的编号换了位置。<b style="color:#38bdf8">旋转</b>保持 1→2→3 的转向（正面），<b style="color:#fb7185">翻折</b>把它反过来（反面）。试着找出全部不同的状态。');
    });
  }

  function gtCompare(api) {
    const { g, C, W, H, store: S } = api;
    if (S.cx == null) { S.cx = 1; S.cy = 2; }
    let tl = 0;
    const opts = GEL.map((el, i) => ({ value: i, label: el.name }));
    api.choice({ label: '操作 X', options: opts, value: S.cx, onChange: v => { S.cx = v; tl = 0; } });
    api.choice({ label: '操作 Y', options: opts, value: S.cy, onChange: v => { S.cy = v; tl = 0; } });
    api.button('▶ 重播', () => { tl = 0; });
    const PER = 4.8;
    const Rt = Math.max(36, Math.min(W / 4 - 26, (H - 130) / 2));
    api.frame(dt => {
      tl = (tl + dt) % PER;
      const X = S.cx, Y = S.cy;
      const XY = gMul(X, Y), YX = gMul(Y, X);
      // 时间轴：0–0.5 静止；0.5–1.4 第一步；1.4–1.8 停顿；1.8–2.7 第二步；之后展示结果
      const phase = tl < 0.5 ? 0 : tl < 1.4 ? 1 : tl < 1.8 ? 2 : tl < 2.7 ? 3 : 4;
      const u1 = api.clamp((tl - 0.5) / 0.9, 0, 1), u2 = api.clamp((tl - 1.8) / 0.9, 0, 1);
      g.clear();
      const compact = W < 520;
      [[X, Y, W / 4], [Y, X, W * 3 / 4]].forEach(([A, B, cx], side) => {
        const cy = H / 2 + 12;
        let pos;
        if (phase <= 2) pos = triPos(0, A, u1);
        else pos = triPos(gMul(0, A), B, u2);
        drawTri(api, cx, cy, Rt, pos);
        rich(g, [['先 ', C.muted], [GEL[A].name, elColor(C, A)], [' 后 ', C.muted], [GEL[B].name, elColor(C, B)]], cx, 18, { size: compact ? 13 : 15, align: 'center', mono: false });
        const stepEl = phase <= 2 ? A : B;
        const stepTxt = phase === 0 ? '从原样 e 出发' : `第 ${phase <= 2 ? 1 : 2} 步：${GEL[stepEl].name}` + (compact ? '' : `（${GEL[stepEl].desc}）`);
        g.text(stepTxt, cx, 38, { size: compact ? 10 : 11, color: C.dim, align: 'center' });
        if (phase === 4) {
          const res = side === 0 ? XY : YX;
          rich(g, [[`${GEL[A].name}·${GEL[B].name} = `, C.muted], [GEL[res].name, elColor(C, res)]], cx, H - 18, { size: compact ? 14 : 16, align: 'center' });
        }
      });
      if (phase === 4) g.text(XY === YX ? '=' : '≠', W / 2, H / 2 + 12, { size: 30, color: XY === YX ? C.emerald : C.amber, align: 'center', weight: 900 });

      api.readout([
        { k: 'X·Y（先 X 后 Y）', v: GEL[XY].name, c: elColor(C, XY) },
        { k: 'Y·X（先 Y 后 X）', v: GEL[YX].name, c: elColor(C, YX) },
        { k: '结果相同？', v: XY === YX ? '相同' : '不同', c: XY === YX ? C.emerald : C.amber }
      ]);
      const NX = GEL[X].name, NY = GEL[Y].name;
      if (XY !== YX) {
        api.insight(`<b>顺序一换，结果就变了！</b>${NX}·${NY} = ${GEL[XY].name}，而 ${NY}·${NX} = ${GEL[YX].name}。群的运算一般<b>不满足交换律</b>（这样的群叫“非交换群”）。生活里也一样：先穿袜子再穿鞋 ≠ 先穿鞋再穿袜子；魔方的转动也不能随意交换顺序。`, 'good');
      } else if (X === 0 || Y === 0) {
        api.insight('e 是<b>单位元</b>（什么都不做），和谁组合都不改变结果：e·a = a·e = a。换一对试试，特别是一个旋转配一个翻折。');
      } else if (X === Y) {
        api.insight('同一个操作和自己组合，顺序当然无所谓。换两个不同的操作试试。');
      } else {
        api.insight('两个旋转可以交换：先转 120° 再转 240°，和先转 240° 再转 120°，都是转了 360°。那旋转和翻折呢？');
      }
      if (XY !== YX && phase === 4) api.complete('noncomm');
    });
  }

  defineLab('group_theory', {
    title: '三角形的对称 · 群运算实验台',
    intro: '“对称”就是<b>做完之后看起来没变的操作</b>。正三角形有 6 个对称操作：3 个旋转（含“不动” e）和 3 个翻折。把两个操作接连做，结果还是这 6 个之一（封闭）；“不动” e 是单位元；每个操作都能撤回（逆元）；再加上结合律——满足这些公理的集合与运算就叫<b>群</b>。',
    modes: [
      { id: 'triangle', label: '三角形的对称' },
      { id: 'compare', label: '先后顺序' }
    ],
    steps: {
      triangle: [
        '点<b>「旋转 120°（r）」</b>或<b>「竖直翻折（s）」</b>（也可以直接点三角形来旋转），看顶点 1、2、3 怎样换位置',
        '记号约定：<b>rs 表示先做 r、再做 s</b>（从左往右读）。右边运算表第 X 行第 Y 列就是“先 X 后 Y”的结果',
        '点表格里的任意格子，动画会演示“先 X 后 Y”；黄框标出刚刚做的那一步',
        '<b style="color:#38bdf8">蓝色</b>是旋转（正面朝上），<b style="color:#fb7185">红色</b>是翻折（翻到反面）'
      ],
      compare: [
        '选两个操作 X 和 Y',
        '左边演示“先 X 后 Y”，右边演示“先 Y 后 X”，最后比较两个结果',
        '先看两个旋转，再试一个旋转配一个翻折'
      ]
    },
    missions: [
      { id: 'inverse', text: '从原样出发连续旋转，找出转几次回到原样——从而找到 r 的逆元' },
      { id: 'all6', text: '用 r 和 s 组合，走遍全部 6 种不同的状态（群的阶 = 6）' },
      { id: 'noncomm', text: '在「先后顺序」里找到一对操作，使“先 X 后 Y”与“先 Y 后 X”结果不同' },
      { id: 'target', text: '点「随机目标」，只用 r、s 按钮、以最少步数到达目标状态' }
    ],
    setup(api) {
      if (api.mode === 'compare') return gtCompare(api);
      return gtTriangle(api);
    }
  });

  /* ======================================================================
   * 4. 序理论 order_theory
   * ==================================================================== */
  const expo235 = d => [2, 3, 5].map(p => { let e = 0; while (d % p === 0) { d /= p; e++; } return e; });

  function otDivisors(api) {
    const { g, C, W, H, store: S } = api;
    if (S.dn == null) { S.dn = 12; S.sel = []; }
    const compact = W < 520;
    api.choice({ label: 'n =', value: S.dn, options: [12, 18, 24, 30, 36, 60], onChange: v => { S.dn = v; S.sel = []; } });
    api.button('清除选择', () => { S.sel = []; });

    const layout = () => {
      const n = S.dn, ds = [];
      for (let i = 1; i <= n; i++) if (n % i === 0) ds.push(i);
      const raw = ds.map(d => { const [a, b, c] = expo235(d); return [-a + b + 0.3 * c, a + b + c]; });
      const xs = raw.map(p => p[0]), ys = raw.map(p => p[1]);
      const xmin = Math.min(...xs), xmax = Math.max(...xs), ymax = Math.max(...ys);
      const top = compact ? 52 : 56, bot = H - 26;
      const sx = Math.min(120, (W - 70) / Math.max(1, xmax - xmin));
      const sy = Math.min(92, (bot - top) / Math.max(1, ymax));
      const cx = W / 2 - ((xmin + xmax) / 2) * sx;
      const pos = raw.map(([x, y]) => [cx + x * sx, bot - y * sy]);
      const edges = [];
      ds.forEach((d, i) => [2, 3, 5].forEach(p => { const j = ds.indexOf(d * p); if (j >= 0) edges.push([i, j, p]); }));
      return { n, ds, pos, edges };
    };
    const RN = 15;
    const hit = p => { const L = layout(); return L.ds.findIndex((d, i) => Math.hypot(p.x - L.pos[i][0], p.y - L.pos[i][1]) < RN + 4); };
    api.pointer({
      down(p) {
        const i = hit(p);
        if (i < 0) return;
        const d = layout().ds[i];
        if (S.sel.includes(d)) S.sel = S.sel.filter(x => x !== d);
        else if (S.sel.length >= 2) S.sel = [d];
        else S.sel.push(d);
      },
      move(p) { api.setCursor(hit(p) >= 0 ? 'pointer' : 'default'); }
    });
    const chain = (a, b) => {   // a | b：从 a 一步步乘素数走到 b
      const out = [];
      let c = a;
      while (c !== b) { const p = [2, 3, 5].find(q => (b / c) % q === 0); out.push([c, c * p]); c *= p; }
      return out;
    };

    api.frame((dt, t) => {
      const { n, ds, pos, edges } = layout();
      const [A, B] = S.sel;
      const two = S.sel.length === 2;
      const gcd = two ? api.gcd(A, B) : null, lcm = two ? A * B / gcd : null;
      const comparable = two && (B % A === 0 || A % B === 0);
      const hiE = new Map();   // "a-b" → color
      if (two) {
        chain(gcd, A).concat(chain(gcd, B)).forEach(([a, b]) => hiE.set(a + '-' + b, C.emerald));
        chain(A, lcm).concat(chain(B, lcm)).forEach(([a, b]) => hiE.set(a + '-' + b, C.violet));
      }
      g.clear();
      g.text(`n = ${n} 的全部因数，按“整除”排序`, 10, 14, { size: compact ? 12 : 13, color: C.text, weight: 700 });
      g.text(compact ? '下面的数沿线向上走得到 ⇔ 它整除上面的数' : '每条线 = 乘一个素数。a 沿线向上能走到 b ⇔ a 整除 b（记作 a | b）', 10, 33, { size: compact ? 10 : 11, color: C.dim });

      edges.forEach(([i, j, p]) => {
        const key = ds[i] + '-' + ds[j], col = hiE.get(key);
        g.line(pos[i][0], pos[i][1], pos[j][0], pos[j][1], { color: col || (p === 2 ? '#475569' : p === 3 ? '#3f4a5e' : '#4b5563'), width: col ? 4 : 2, alpha: col ? 1 : 0.9 });
        if (!compact && !col) {
          const mx = (pos[i][0] + pos[j][0]) / 2, my = (pos[i][1] + pos[j][1]) / 2;
          g.text('×' + p, mx + 6, my, { size: 10, color: C.dim, alpha: 0.6 });
        }
      });
      ds.forEach((d, i) => {
        const [x, y] = pos[i];
        let fill = C.panel, stroke = C.dim, tc = C.text;
        if (two) {
          if (gcd % d === 0) { fill = api.alpha(C.emerald, 0.18); stroke = api.alpha(C.emerald, 0.6); }
          if (d % lcm === 0) { fill = api.alpha(C.violet, 0.18); stroke = api.alpha(C.violet, 0.6); }
          if (d === gcd) { fill = C.emerald; stroke = '#fff'; tc = '#0b1220'; }
          if (d === lcm) { fill = C.violet; stroke = '#fff'; tc = '#0b1220'; }
        } else if (S.sel.length === 1) {
          if (A % d === 0 && d !== A) stroke = C.emerald;
          if (d % A === 0 && d !== A) stroke = C.violet;
        }
        const isA = d === A, isB = d === B;
        if (isA || isB) {
          g.circle(x, y, RN + 5 + Math.sin(t * 5) * 1.5, { stroke: isA ? C.sky : C.rose, width: 3 });
        }
        g.circle(x, y, RN, { fill, stroke, width: 2 });
        g.text(String(d), x, y + 0.5, { size: d >= 10 ? 11.5 : 13, color: tc, align: 'center', weight: 800, mono: true });
      });

      const fmtSet = arr => arr.join(', ');
      api.readout([
        { k: '选中', v: S.sel.length ? S.sel.join(' 和 ') : '—', c: C.sky },
        { k: '可比较？', v: two ? (comparable ? `是（${Math.min(A, B)} | ${Math.max(A, B)}）` : '否') : '—', c: C.amber },
        { k: '下确界 = gcd', v: two ? gcd : '—', c: C.emerald },
        { k: '上确界 = lcm', v: two ? lcm : '—', c: C.violet },
        { k: '因数个数', v: ds.length, c: C.muted }
      ]);

      if (!S.sel.length) {
        if (n === 30) api.insight('30 = 2·3·5：每个因数都对应 {2, 3, 5} 的一个子集（选哪几个素数相乘），“整除”恰好就是“子集包含”，所以哈斯图是一个<b>立方体</b>——与集合 {2,3,5} 的 8 个子集按包含排序一模一样。', 'good');
        else api.insight('这张“哈斯图”里，下面的数沿线向上能走到上面的数 ⇔ 它整除上面的数。整除满足<b>自反</b>（a | a）、<b>反对称</b>（a | b 且 b | a ⇒ a = b）、<b>传递</b>（a | b、b | c ⇒ a | c），所以是一个<b>偏序</b>。2 → 12 不必单独画线：2 → 4 → 12 已经推出来了。点两个数比一比。');
      } else if (!two) {
        const dn = ds.filter(d => A % d === 0 && d !== A), up = ds.filter(d => d % A === 0 && d !== A);
        api.insight(`${A} 下方能走到的（<b style="color:#34d399">它的因数</b>）：${fmtSet(dn) || '无'}；上方能走到的（<b style="color:#a78bfa">它在 ${n} 以内的倍数</b>）：${fmtSet(up) || '无'}。其余的数和 ${A} <b>不可比较</b>。再点一个数。`);
      } else if (comparable) {
        const lo = Math.min(A, B), hi = Math.max(A, B);
        api.insight(`${lo} | ${hi}：从 ${lo} 沿线一路向上能走到 ${hi}，它们<b>可比较</b>。这时下确界就是 ${lo}，上确界就是 ${hi}。找一对“谁也走不到谁”的数试试。`);
      } else {
        const is46 = (A === 4 && B === 6) || (A === 6 && B === 4);
        const comp = n === 30 && gcd === 1 && lcm === 30;
        let html = `${A} 和 ${B} <b>不可比较</b>：谁也不整除谁（沿线走不到对方）——这正是偏序和全序（如实数的大小）的区别。但它们仍有<b style="color:#34d399">最大下界 ${gcd}</b>（最大公约数，浅绿色是全部公因数）和<b style="color:#a78bfa">最小上界 ${lcm}</b>（最小公倍数，浅紫色是全部公倍数）。`;
        if (is46) html = `${A} 和 ${B} 不可比较，但它们的公倍数（浅紫色）里，<b style="color:#a78bfa">12</b> 整除其余所有公倍数——它就是<b>最小上界</b>；公因数里 <b style="color:#34d399">2</b> 是最大下界。任意两个元素都有上、下确界的偏序叫做“格”。`;
        if (comp) html = `${A} 与 ${B}：最大下界 1、最小上界 30，就像集合和它的补集（{${expo235(A).map((e, i) => (e ? [2, 3, 5][i] : null)).filter(Boolean).join(',')}} 与 {${expo235(B).map((e, i) => (e ? [2, 3, 5][i] : null)).filter(Boolean).join(',')}}）：交集为空、并集是全体。`;
        api.insight(html, 'good');
      }
      if (two && !comparable) api.complete('incomp');
      if (two && ((A === 4 && B === 6) || (A === 6 && B === 4))) api.complete('lub46');
      if (two && n === 30 && gcd === 1 && lcm === 30 && A !== 1 && B !== 1) api.complete('cube');
    });
  }

  const CLOTHES = [
    { name: '内裤', col: 0, y: 0.36 },
    { name: '裤子', col: 1, y: 0.45 },
    { name: '皮带', col: 2, y: 0.34 },
    { name: '衬衫', col: 0, y: 0.06 },
    { name: '领带', col: 1, y: 0.06 },
    { name: '外套', col: 3, y: 0.2 },
    { name: '袜子', col: 0, y: 0.66 },
    { name: '鞋', col: 2, y: 0.66 },
    { name: '手表', col: 0, y: 0.94 }
  ];
  // 覆盖关系（哈斯图的边）；“内裤 → 鞋”可由 内裤 → 裤子 → 鞋 推出，不必画
  const DEPS = [[0, 1], [1, 7], [1, 2], [3, 2], [3, 4], [4, 5], [2, 5], [6, 7]];
  const PRE = CLOTHES.map((c, i) => DEPS.filter(d => d[1] === i).map(d => d[0]));
  const LIN_EXT = (() => {   // 线性扩展（合法穿衣顺序）的个数：对“已穿集合”做动态规划
    const N = CLOTHES.length, cnt = new Array(1 << N).fill(0);
    cnt[0] = 1;
    for (let m = 0; m < 1 << N; m++) {
      if (!cnt[m]) continue;
      for (let i = 0; i < N; i++) if (!(m & (1 << i)) && PRE[i].every(j => m & (1 << j))) cnt[m | (1 << i)] += cnt[m];
    }
    return cnt[(1 << N) - 1];
  })();

  function otDress(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.worn) { S.worn = []; S.orders = []; }
    const compact = W < 520;
    let flash = null;
    api.button('↶ 脱掉上一件', () => { S.worn.pop(); flash = null; });
    api.button('↺ 全部重来', () => { S.worn = []; flash = null; });

    const top = 50, bot = H - 64;
    const colW = (W - 40) / 4;
    const bw = Math.min(74, colW * 0.7), bh = 28;
    const P = CLOTHES.map(c => [20 + colW * (c.col + 0.5), top + c.y * (bot - top)]);
    const hit = p => P.findIndex(([x, y]) => Math.abs(p.x - x) < bw / 2 + 3 && Math.abs(p.y - y) < bh / 2 + 3);
    api.pointer({
      down(p) {
        const i = hit(p);
        if (i < 0) return;
        if (S.worn.includes(i)) { flash = { t: 2, tone: 'info', html: `${CLOTHES[i].name}已经穿上了。`, miss: [] }; return; }
        const miss = PRE[i].filter(j => !S.worn.includes(j));
        if (miss.length) {
          flash = { t: 2.6, tone: 'warn', miss, html: `还不能穿<b>${CLOTHES[i].name}</b>：要先穿 <b>${miss.map(j => CLOTHES[j].name).join('、')}</b>。` };
          return;
        }
        S.worn.push(i);
        flash = null;
        if (S.worn.length === CLOTHES.length) {
          const key = S.worn.join(',');
          if (!S.orders.includes(key)) S.orders.push(key);
          api.complete('dress1');
          if (S.orders.length >= 2) api.complete('dress2');
        }
      },
      move(p) { api.setCursor(hit(p) >= 0 ? 'pointer' : 'default'); }
    });

    api.frame((dt, t) => {
      if (flash) { flash.t -= dt; if (flash.t <= 0) flash = null; }
      const worn = S.worn, done = worn.length === CLOTHES.length;
      const avail = CLOTHES.map((c, i) => i).filter(i => !worn.includes(i) && PRE[i].every(j => worn.includes(j)));
      g.clear();
      g.text('箭头 A → B：必须先穿 A，才能穿 B', 10, 14, { size: compact ? 12 : 13, color: C.text, weight: 700 });
      g.text(compact ? '点衣服把它“穿上”' : '点一件衣服把它“穿上”；没有箭头相连的衣服之间没有先后要求（不可比）', 10, 32, { size: compact ? 10 : 11, color: C.dim });
      DEPS.forEach(([a, b]) => {
        const [x1, y1] = P[a], [x2, y2] = P[b];
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
        // 从框的边缘出发、到框的边缘结束
        const cut = (ux, uy) => Math.min(Math.abs((bw / 2 + 2) / (ux || 1e-9)), Math.abs((bh / 2 + 2) / (uy || 1e-9)));
        const ux = dx / len, uy = dy / len, c1 = cut(ux, uy);
        const ok = worn.includes(a);
        g.arrow(x1 + ux * c1, y1 + uy * c1, x2 - ux * c1, y2 - uy * c1, { color: ok ? C.emerald : C.dim, width: ok ? 2.4 : 1.8, head: 8 });
      });
      CLOTHES.forEach((c, i) => {
        const [x, y] = P[i];
        const isW = worn.includes(i), isA = avail.includes(i), isMiss = flash && flash.miss.includes(i);
        const k = worn.indexOf(i);
        let fill = C.panel, stroke = C.faint, tc = C.muted;
        if (isW) { fill = api.alpha(C.emerald, 0.25); stroke = C.emerald; tc = C.text; }
        else if (isA) { stroke = C.sky; tc = C.text; }
        if (isMiss) { stroke = C.rose; fill = api.alpha(C.rose, 0.2 + 0.15 * Math.sin(t * 10)); }
        g.rect(x - bw / 2, y - bh / 2, bw, bh, { fill, stroke, width: isA || isMiss ? 2.2 : 1.6, radius: 8, alpha: isA && !isMiss ? 0.75 + 0.25 * Math.sin(t * 4) : 1 });
        g.text(c.name, x, y + 0.5, { size: 13, color: tc, align: 'center', weight: 700 });
        if (isW) {
          g.circle(x + bw / 2 - 2, y - bh / 2 + 2, 8, { fill: C.emerald });
          g.text(String(k + 1), x + bw / 2 - 2, y - bh / 2 + 2.5, { size: 10, color: '#0b1220', align: 'center', weight: 900, mono: true });
        }
      });
      // 底部：已形成的顺序
      const yb = H - 26;
      g.text('顺序：', 10, yb, { size: 12, color: C.muted });
      const cw = Math.min(50, (W - 60) / 9);
      for (let k = 0; k < CLOTHES.length; k++) {
        const x = 52 + k * cw;
        if (k < worn.length) {
          g.rect(x, yb - 12, cw - 4, 24, { fill: api.alpha(C.emerald, 0.2), stroke: C.emerald, width: 1.2, radius: 5 });
          g.text(CLOTHES[worn[k]].name, x + (cw - 4) / 2, yb, { size: cw < 40 ? 10 : 12, color: C.text, align: 'center', weight: 700 });
        } else {
          g.rect(x, yb - 12, cw - 4, 24, { stroke: C.faint, width: 1, radius: 5, dash: [3, 3] });
        }
      }

      api.readout([
        { k: '已穿', v: `${worn.length} / ${CLOTHES.length}`, c: C.emerald },
        { k: '现在可以穿', v: avail.length ? avail.map(i => CLOTHES[i].name).join('、') : '—', c: C.sky },
        { k: '合法顺序总数', v: LIN_EXT, c: C.amber },
        { k: '你完成的不同顺序', v: S.orders.length, c: C.violet }
      ]);
      if (flash) api.insight(flash.html, flash.tone);
      else if (done) {
        const second = S.orders.length >= 2;
        api.insight(`穿好了！你把“只规定部分先后”的<b>偏序</b>排成了“每两件都分出先后”的<b>全序</b>——这叫一个<b>线性扩展</b>（计算机里叫拓扑排序）。这张图一共有 <b>${LIN_EXT}</b> 种合法顺序。` +
          (second ? ` 你已经找到 ${S.orders.length} 种不同的顺序，它们都合法：偏序本身并不决定唯一的排法。` : ' 点「全部重来」，换一种顺序再穿一次？'), 'good');
      } else if (!worn.length) {
        api.insight('这是一个<b>偏序</b>：箭头规定了某些衣服的先后，但很多对衣服之间<b>没有先后</b>（不可比），比如衬衫和袜子；手表和任何衣服都不可比。另外“内裤 → 鞋”没有画出来，因为 内裤 → 裤子 → 鞋 已经推出了它（<b>传递性</b>）。');
      } else {
        api.insight(`闪烁的<b style="color:#38bdf8">蓝框</b>是现在可以穿的：它们的前置都已完成。此刻有 ${avail.length} 件可选——每一步都可以有不同的选择，所以合法顺序不止一种。`);
      }
    });
  }

  defineLab('order_theory', {
    title: '偏序 · 哈斯图实验台',
    intro: '“≤”不一定能比较所有元素。<b>全序</b>里任意两个都能比（如实数的大小）；<b>偏序</b>只规定部分元素的先后，比如“整除”：2 | 6，但 4 和 6 谁也不整除谁。偏序只需满足<b>自反、反对称、传递</b>三条规则，可以画成从下往上的“哈斯图”。',
    modes: [
      { id: 'divisors', label: '因数格' },
      { id: 'dress', label: '穿衣顺序' }
    ],
    steps: {
      divisors: [
        '选一个 n；图中按“素因子个数”从下往上分层，每条线表示乘一个素数',
        '点两个数：看它们是否<b>可比较</b>（一个整除另一个）',
        '<b style="color:#34d399">绿色</b>是最大下界（最大公约数），<b style="color:#a78bfa">紫色</b>是最小上界（最小公倍数），粗线是到达它们的路径',
        '试试 n = 30，看看图的形状'
      ],
      dress: [
        '点一件衣服把它“穿上”；如果前置的衣服还没穿，会被拒绝并提示缺哪件',
        '<b style="color:#38bdf8">闪烁的蓝框</b>是此刻可以穿的；底部记录你的穿衣顺序',
        '穿完后点「全部重来」，换一种顺序再穿一次'
      ]
    },
    missions: [
      { id: 'incomp', text: '在因数格里找到两个<b>不可比较</b>的数（谁也不整除谁）' },
      { id: 'lub46', text: '选中 4 和 6，找到它们的最小上界 12' },
      { id: 'cube', text: '在 n = 30 的“立方体”里选一对数（不含 1 和 30），使下确界为 1、上确界为 30' },
      { id: 'dress1', text: '完成一次合法的穿衣顺序' },
      { id: 'dress2', text: '再完成一种<b>不同的</b>合法顺序' }
    ],
    setup(api) {
      if (api.mode === 'dress') return otDress(api);
      return otDivisors(api);
    }
  });

  /* ======================================================================
   * 5. 分形几何 fractal_geometry
   * ==================================================================== */
  const SQ3 = Math.sqrt(3);
  /** 科赫雪花顶点（单位边长、中心在原点、数学坐标）；最后一层凸起高度按 h ∈ [0,1] 生长 */
  function kochSnowflake(level, h = 1) {
    let pts = [[0, 1 / SQ3], [-0.5, -0.5 / SQ3], [0.5, -0.5 / SQ3]];   // 逆时针
    for (let L = 1; L <= level; L++) {
      const hh = L === level ? h : 1, out = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
        const nx = dy / len, ny = -dx / len;           // 逆时针多边形的外法向
        const k = len * SQ3 / 6 * hh;
        out.push([ax, ay], [ax + dx / 3, ay + dy / 3], [ax + dx / 2 + nx * k, ay + dy / 2 + ny * k], [ax + dx * 2 / 3, ay + dy * 2 / 3]);
      }
      pts = out;
    }
    return pts;
  }
  /** 在屏幕上递归画一段科赫曲线（凸起朝 A→B 方向的左侧/屏幕上方），段长 < minLen 时停止；超出 clipR 的部分直接连线 */
  function kochPath(ctx, ax, ay, bx, by, minLen, clipR) {
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    if (len < minLen || Math.min(ax, bx) - len * 0.3 > clipR) { ctx.lineTo(bx, by); return; }
    const nx = dy / len, ny = -dx / len, k = len * SQ3 / 6;
    const p1x = ax + dx / 3, p1y = ay + dy / 3, p3x = ax + dx * 2 / 3, p3y = ay + dy * 2 / 3;
    const p2x = ax + dx / 2 + nx * k, p2y = ay + dy / 2 + ny * k;
    kochPath(ctx, ax, ay, p1x, p1y, minLen, clipR);
    kochPath(ctx, p1x, p1y, p2x, p2y, minLen, clipR);
    kochPath(ctx, p2x, p2y, p3x, p3y, minLen, clipR);
    kochPath(ctx, p3x, p3y, bx, by, minLen, clipR);
  }

  function frKoch(api) {
    const { g, C, W, H, store: S } = api;
    if (S.kl == null) { S.kl = 2; S.zoom = false; }
    const compact = W < 520;
    let grow = 1, logz = 0, cycles = 0, dirty = true;
    api.slider({
      label: '迭代层数 n', min: 0, max: 6, step: 1, value: S.kl,
      onInput: v => { const up = v > S.kl; S.kl = v; grow = up && v <= 5 ? 0 : 1; dirty = true; }
    });
    api.toggle({ label: '放大看自相似', value: S.zoom, onChange: v => { S.zoom = v; logz = 0; cycles = 0; } });

    // 布局
    let R, cx, cy, ch;   // ch: 小图表区域 {x,y,w,h}
    if (compact) {
      R = Math.min(W / 2 - 14, (H - 118) / 2);
      cx = W / 2; cy = 10 + R;
      ch = { x: 34, y: cy + R + 20, w: W - 50, h: H - (cy + R + 20) - 22 };
    } else {
      R = Math.min(H / 2 - 14, W * 0.27);
      cx = 16 + R; cy = H / 2;
      const x0 = cx + R + 50;
      ch = { x: x0, y: 120, w: W - x0 - 20, h: H - 120 - 34 };
    }
    const off = api.offscreen(Math.max(1, Math.round(W * api.dpr)), Math.max(1, Math.round(H * api.dpr)));
    const side = R * SQ3;
    const toScr = ([x, y]) => [cx + x * side, cy - y * side];
    function drawFlake(ctx, pts) {
      ctx.beginPath();
      pts.forEach((p, i) => { const [x, y] = toScr(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.closePath();
      ctx.fillStyle = api.alpha(C.sky, 0.16);
      ctx.fill();
      ctx.strokeStyle = C.sky;
      ctx.lineWidth = S.kl >= 5 ? 1 : 1.6;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    const perim = n => 3 * Math.pow(4 / 3, n);
    const areaR = n => 1 + 0.6 * (1 - Math.pow(4 / 9, n));

    function chart(n) {
      if (ch.w < 60 || ch.h < 40) return;
      const cs = g.coords({ xmin: -0.4, xmax: 6.4, ymin: 0, ymax: 6, left: ch.x, top: ch.y, width: ch.w, height: ch.h });
      g.line(cs.X(-0.4), cs.Y(0), cs.X(6.4), cs.Y(0), { color: C.axis, width: 1 });
      for (let k = 0; k <= 6; k++) g.text(String(k), cs.X(k), cs.Y(0) + 10, { size: 10, color: k === n ? C.text : C.dim, align: 'center', mono: true });
      cs.line(-0.4, 1.6, 6.4, 1.6, { color: C.emerald, width: 1, dash: [4, 4], alpha: 0.8 });
      g.text('1.6', cs.X(-0.4) - 4, cs.Y(1.6), { size: 10, color: C.emerald, align: 'right', mono: true });
      g.text('1', cs.X(-0.4) - 4, cs.Y(1), { size: 10, color: C.dim, align: 'right', mono: true });
      const pp = [], ap = [];
      for (let k = 0; k <= 6; k++) { pp.push([cs.X(k), cs.Y(perim(k) / 3)]); ap.push([cs.X(k), cs.Y(areaR(k))]); }
      g.polyline(pp, { color: C.amber, width: 2 });
      g.polyline(ap, { color: C.emerald, width: 2 });
      g.circle(pp[n][0], pp[n][1], 5, { fill: C.amber, stroke: '#fff', width: 1.5 });
      g.circle(ap[n][0], ap[n][1], 5, { fill: C.emerald, stroke: '#fff', width: 1.5 });
      g.text('周长 / 原周长', ch.x + 4, ch.y + 2, { size: 10.5, color: C.amber, weight: 700 });
      g.text('面积 / 原面积', ch.x + 4, ch.y + 18, { size: 10.5, color: C.emerald, weight: 700 });
      g.text('层数 n', ch.x + ch.w, cs.Y(0) + 10, { size: 10, color: C.dim, align: 'right' });
    }

    api.frame(dt => {
      const n = S.kl;
      g.clear();
      if (S.zoom) {
        // —— 连续放大：理想科赫曲线左端 1/3 段放大 3 倍 = 整条曲线，所以每放大 3 倍画面就重复一次
        logz += dt * Math.log(3) / 3.5;
        if (logz >= Math.log(3)) { logz -= Math.log(3); cycles++; }
        const z = Math.exp(logz);
        const vw = Math.min(W - 40, (H - 56) / 0.6), vx = (W - vw) / 2, by = H - 18;
        const ctx = g.ctx;
        ctx.save();
        ctx.beginPath(); ctx.rect(vx, 0, vw, H); ctx.clip();
        ctx.beginPath(); ctx.moveTo(vx, by);
        kochPath(ctx, vx, by, vx + vw * z, by, 2.2, vx + vw + 4);
        ctx.strokeStyle = C.sky; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.stroke();
        ctx.restore();
        const bw = vw * z / 3, bh = vw * z / 3 * 0.32;
        g.rect(vx - 2, by - bh, bw + 4, bh + 6, { stroke: C.amber, width: 1.5, dash: [5, 4] });
        g.text('这一段放大 3 倍 = 整条曲线', vx + 2, by - bh - 10, { size: 11, color: C.amber, weight: 700 });
        g.line(vx + vw, 10, vx + vw, H - 10, { color: C.faint, width: 1, dash: [3, 5] });
        const totalLog = cycles * Math.log10(3) + Math.log10(z);
        const mag = totalLog < 6 ? '×' + api.fmt(Math.pow(10, totalLog), totalLog < 2 ? 1 : 0) : `×10^${api.fmt(totalLog, 1)}`;
        g.text(`已放大 ${mag}`, 12, 16, { size: 14, color: C.text, weight: 800 });
        api.readout([
          { k: '累计放大倍数', v: mag, c: C.amber },
          { k: '本轮放大', v: '×' + api.fmt(z, 2) + ' / 3', c: C.sky },
          { k: '画面重复次数', v: cycles, c: C.emerald }
        ]);
        api.insight('这是理想的（无限层）科赫曲线。它的<b style="color:#fbbf24">左边 1/3 段</b>放大 3 倍后与整条曲线<b>完全相同</b>，所以每放大 3 倍，画面就回到原样——无论放大多少倍，都看到同样的精细结构。这就是<b>自相似</b>。', cycles >= 1 ? 'good' : 'info');
        if (cycles >= 3) api.complete('zoom');
        return;
      }
      // —— 雪花
      if (grow < 1) {
        grow = Math.min(1, grow + dt / 0.8);
        drawFlake(g.ctx, kochSnowflake(n, ease(grow)));
        dirty = true;
      } else {
        if (dirty) {
          const oc = off.ctx;
          oc.setTransform(api.dpr, 0, 0, api.dpr, 0, 0);
          oc.clearRect(0, 0, W, H);
          drawFlake(oc, kochSnowflake(n));
          dirty = false;
        }
        g.ctx.drawImage(off.canvas, 0, 0, W, H);
      }
      // 原三角形（虚线）
      g.poly(kochSnowflake(0).map(toScr), { stroke: C.muted, width: 1, dash: [4, 4], close: true });
      const P = perim(n), A = areaR(n);
      const lines = [
        [['边数 3·4ⁿ = ', C.muted], [String(3 * Math.pow(4, n)), C.text]],
        [['周长 3·(4/3)ⁿ = ', C.muted], [api.fmt(P, 3), C.amber]],
        [['= 原周长的 ', C.muted], [api.fmt(P / 3, 3) + ' 倍', C.amber]],
        [['面积 = 原面积的 ', C.muted], [api.fmt(A, 4) + ' 倍', C.emerald]]
      ];
      if (compact) {
        g.text(`第 ${n} 层`, 10, 14, { size: 13, color: C.text, weight: 800 });
        rich(g, [['周长×', C.muted], [api.fmt(P / 3, 2), C.amber]], 10, 34, { size: 11 });
        rich(g, [['面积×', C.muted], [api.fmt(A, 3), C.emerald]], W - 10, 34, { size: 11, align: 'right' });
      } else {
        const x0 = cx + R + 50;
        g.text(`第 ${n} 层（初始边长 1）`, x0, 18, { size: 14, color: C.text, weight: 800 });
        lines.forEach((ln, i) => rich(g, ln, x0, 42 + i * 19, { size: 12 }));
      }
      chart(n);
      api.readout([
        { k: '层数 n', v: n, c: C.text },
        { k: '边数 3·4ⁿ', v: 3 * Math.pow(4, n), c: C.sky },
        { k: '每条边长 (1/3)ⁿ', v: n ? `1/${Math.pow(3, n)}` : '1', c: C.sky },
        { k: '周长', v: `${api.fmt(P, 3)}（×${api.fmt(P / 3, 3)}）`, c: C.amber },
        { k: '面积 Aₙ/A₀', v: api.fmt(A, 4), c: C.emerald }
      ]);
      if (n === 0) api.insight('从边长为 1 的正三角形出发。每迭代一层：把每条边三等分，在中间一段上向外长出一个小正三角形（再去掉它的底边）。拖动滑块看看。');
      else if (n < 5) api.insight(`每一层，边数 ×4、每条边长 ÷3，所以<b style="color:#fbbf24">周长 ×4/3</b>：第 ${n} 层周长 = 3·(4/3)${sup(n)} ≈ ${api.fmt(P, 3)}。而新增的小三角形越来越小，<b style="color:#34d399">面积</b>的增量是一个公比 4/9 的等比数列。`);
      else if (n === 5) api.insight(`第 5 层：周长 = 3·(4/3)⁵ ≈ ${api.fmt(P, 3)}，已是原来的 <b>${api.fmt(P / 3, 2)}</b> 倍，并且每层还要再乘 4/3，<b>趋于无穷</b>；面积却只有原来的 ${api.fmt(A, 4)} 倍。`, 'good');
      else api.insight(`<b>无限周长、有限面积</b>：周长 3·(4/3)ⁿ → ∞，面积 Aₙ = A₀·(1 + 3/5·(1 − (4/9)ⁿ)) → <b>8/5·A₀ = 1.6 A₀</b>（A₀ = √3/4 是原三角形面积）。第 6 层面积 ≈ ${api.fmt(A, 4)}·A₀，越来越接近但永远不超过 1.6 倍。`, 'good');
      if (n === 5) api.complete('k5');
      if (n === 6) api.complete('karea');
    });
  }

  /* —— 分形维数：放大 S 倍 → 得到 N 份 ⇒ N = S^D */
  const AFF = {
    id: [1, 0, 0, 1, 0, 0],
    mul: (T, F) => [T[0] * F[0] + T[2] * F[1], T[1] * F[0] + T[3] * F[1], T[0] * F[2] + T[2] * F[3], T[1] * F[2] + T[3] * F[3], T[0] * F[4] + T[2] * F[5] + T[4], T[1] * F[4] + T[3] * F[5] + T[5]],
    ap: (T, [x, y]) => [T[0] * x + T[2] * y + T[4], T[1] * x + T[3] * y + T[5]],
    sim: (s, th, tx, ty) => [s * Math.cos(th), s * Math.sin(th), -s * Math.sin(th), s * Math.cos(th), tx, ty]
  };
  const SHAPES = {
    line: { label: '线段', S: 2, N: 2, c: [0.5, 0], box: [0, 1, 0, 0], maps: [AFF.sim(0.5, 0, 0, 0), AFF.sim(0.5, 0, 0.5, 0)], detail: 0 },
    square: { label: '正方形', S: 2, N: 4, c: [0.5, 0.5], box: [0, 1, 0, 1], maps: [AFF.sim(0.5, 0, 0, 0), AFF.sim(0.5, 0, 0.5, 0), AFF.sim(0.5, 0, 0, 0.5), AFF.sim(0.5, 0, 0.5, 0.5)], detail: 0 },
    cube: { label: '立方体', S: 2, N: 8 },
    koch: { label: '科赫曲线', S: 3, N: 4, c: [0.5, 0.14], box: [0, 1, 0, 0.29], maps: [AFF.sim(1 / 3, 0, 0, 0), AFF.sim(1 / 3, Math.PI / 3, 1 / 3, 0), AFF.sim(1 / 3, -Math.PI / 3, 0.5, SQ3 / 6), AFF.sim(1 / 3, 0, 2 / 3, 0)], detail: 5 },
    sierp: { label: '谢尔宾斯基三角形', S: 2, N: 3, c: [0.5, SQ3 / 6], box: [0, 1, 0, SQ3 / 2], maps: [AFF.sim(0.5, 0, 0, 0), AFF.sim(0.5, 0, 0.5, 0), AFF.sim(0.5, 0, 0.25, SQ3 / 4)], detail: 6 }
  };

  function frDimension(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.shape) { S.shape = 'square'; S.lv = 1; }
    const compact = W < 520;
    api.choice({
      label: '图形', value: S.shape,
      options: [{ value: 'line', label: '线段' }, { value: 'square', label: '正方形' }, { value: 'cube', label: '立方体' }, { value: 'koch', label: '科赫曲线' }, { value: 'sierp', label: '谢尔宾斯基' }],
      onChange: v => { S.shape = v; }
    });
    api.choice({ label: '细分', value: S.lv, options: [{ value: 1, label: '一层' }, { value: 2, label: '两层' }], onChange: v => { S.lv = v; } });

    const area = compact ? { x: 14, y: 14, w: W - 28, h: H - 118 } : { x: 18, y: 18, w: W * 0.56 - 18, h: H - 36 };
    const tx = compact ? 12 : W * 0.6, tyy = compact ? H - 92 : 40;

    function drawIFS(sh, m, gap, map) {
      const ctx = g.ctx, base = sh.c;
      const copies = [];
      (function rec(T, lev, idx) {
        if (lev === 0) { copies.push({ T, idx }); return; }
        sh.maps.forEach((f, i) => {
          const fc = AFF.ap(f, base);
          const E = AFF.mul([1, 0, 0, 1, (fc[0] - base[0]) * gap, (fc[1] - base[1]) * gap], f);
          rec(AFF.mul(T, E), lev - 1, idx.concat(i));
        });
      })(AFF.id, m, []);
      copies.forEach(({ T, idx }) => {
        const hue = 195 + idx[0] * 360 / sh.N, lt = idx.length > 1 ? 52 + 14 * (idx[1] % 2) : 60;
        const col = api.hsl(hue % 360, 80, lt);
        const dd = Math.max(0, sh.detail - m);
        ctx.save();
        ctx.beginPath();
        if (S.shape === 'koch') {
          let first = true;
          (function kr(TT, d) {
            if (d === 0) {
              const a = map(AFF.ap(TT, [0, 0])), b = map(AFF.ap(TT, [1, 0]));
              if (first) { ctx.moveTo(a[0], a[1]); first = false; }
              ctx.lineTo(b[0], b[1]);
              return;
            }
            sh.maps.forEach(f => kr(AFF.mul(TT, f), d - 1));
          })(T, dd);
          ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
        } else if (S.shape === 'sierp') {
          (function sr(TT, d) {
            if (d === 0) {
              const p = [[0, 0], [1, 0], [0.5, SQ3 / 2]].map(q => map(AFF.ap(TT, q)));
              ctx.moveTo(p[0][0], p[0][1]); ctx.lineTo(p[1][0], p[1][1]); ctx.lineTo(p[2][0], p[2][1]); ctx.closePath();
              return;
            }
            sh.maps.forEach(f => sr(AFF.mul(TT, f), d - 1));
          })(T, dd);
          ctx.fillStyle = col; ctx.fill();
        } else if (S.shape === 'line') {
          const a = map(AFF.ap(T, [0, 0])), b = map(AFF.ap(T, [1, 0]));
          ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
          ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.stroke();
        } else {
          const p = [[0, 0], [1, 0], [1, 1], [0, 1]].map(q => map(AFF.ap(T, q)));
          p.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])));
          ctx.closePath();
          ctx.fillStyle = col; ctx.globalAlpha = 0.85; ctx.fill();
          ctx.globalAlpha = 1; ctx.strokeStyle = '#0b1220'; ctx.lineWidth = 1.5; ctx.stroke();
        }
        ctx.restore();
      });
    }

    function drawCube(m, gap) {
      const s = 1 / Math.pow(2, m), cubes = [];
      const nPer = Math.pow(2, m);
      for (let i = 0; i < nPer; i++) for (let j = 0; j < nPer; j++) for (let k = 0; k < nPer; k++) {
        const o = [i * s, j * s, k * s];
        // 爆炸视图：第一层按所在八分体外移，第二层再按子八分体外移
        const oc = [(i + 0.5) * s - 0.5, (j + 0.5) * s - 0.5, (k + 0.5) * s - 0.5];
        const top = [Math.sign(oc[0]) * 0.25, Math.sign(oc[1]) * 0.25, Math.sign(oc[2]) * 0.25];
        const off = m === 1 ? oc.map(v => v * gap) : oc.map((v, q) => top[q] * gap + (v - top[q]) * gap * 0.6);
        const oct = (i >= nPer / 2 ? 1 : 0) + (j >= nPer / 2 ? 2 : 0) + (k >= nPer / 2 ? 4 : 0);
        cubes.push({ o: [o[0] + off[0], o[1] + off[1], o[2] + off[2]], d: i + j + k, oct });
      }
      cubes.sort((a, b) => a.d - b.d);
      const ext = 1 + gap * 1.2;
      const sc = Math.min(area.w / (1.75 * ext), area.h / (2.05 * ext));
      const cx = area.x + area.w / 2, cy = area.y + area.h / 2 - sc * 0.0;
      const pr = ([x, y, z]) => [cx + (x - y) * 0.866 * sc, cy + ((x + y) * 0.5 - z) * sc + sc * 0.05];
      cubes.forEach(({ o, oct }) => {
        const [x, y, z] = o, h = 195 + oct * 45;
        const F = [
          [[x, y, z + s], [x + s, y, z + s], [x + s, y + s, z + s], [x, y + s, z + s], 72],
          [[x + s, y, z], [x + s, y + s, z], [x + s, y + s, z + s], [x + s, y, z + s], 56],
          [[x, y + s, z], [x + s, y + s, z], [x + s, y + s, z + s], [x, y + s, z + s], 42]
        ];
        F.forEach(f => g.poly(f.slice(0, 4).map(pr), { fill: api.hsl(h % 360, 70, f[4]), stroke: '#0b1220', width: 1 }));
      });
    }

    // “N = S” 后面跟一个上标 D
    const powD = (txt, x, y, size) => {
      const w = g.measure(txt, { size, weight: 700, mono: true });
      g.text(txt, x, y, { size, color: C.text, weight: 700, mono: true });
      g.text('D', x + w + 1, y - size * 0.38, { size: Math.round(size * 0.72), color: C.violet, weight: 800, mono: true });
    };

    api.frame((dt, t) => {
      const sh = SHAPES[S.shape], m = S.lv;
      const Sm = Math.pow(sh.S, m), Nm = Math.pow(sh.N, m);
      const gap = 0.09 * (0.5 - 0.5 * Math.cos(t * 1.6));
      g.clear();
      if (S.shape === 'cube') drawCube(m, gap * 1.4);
      else {
        const [bx0, bx1, by0, by1] = sh.box;
        const ext = 1 + gap * 2.2;
        const bw = (bx1 - bx0) * ext + 0.08, bh = Math.max(0.12, (by1 - by0) * ext + 0.08);
        const sc = Math.min(area.w / bw, area.h / bh);
        const cx = area.x + area.w / 2, cy = area.y + area.h / 2;
        const mx = (bx0 + bx1) / 2, my = (by0 + by1) / 2;
        const map = ([x, y]) => [cx + (x - mx) * sc, cy - (y - my) * sc];
        drawIFS(sh, m, gap, map);
      }
      const D = Math.log(sh.N) / Math.log(sh.S);
      const Dint = Math.abs(D - Math.round(D)) < 1e-9;
      const Dtxt = Dint ? String(Math.round(D)) : '≈ ' + api.fmt(D, 3);
      const fsz = compact ? 12 : 14;
      if (compact) {
        rich(g, [[sh.label + '：放大 ', C.muted], [String(Sm), C.sky], [' 倍 → ', C.muted], [String(Nm), C.amber], [' 份', C.muted]], tx, tyy + 10, { size: fsz, mono: false });
        powD(`${Nm} = ${Sm}`, tx, tyy + 32, fsz);
        rich(g, [['D = log ', C.muted], [String(Nm), C.amber], [' / log ', C.muted], [String(Sm), C.sky], [' = ', C.muted], [Dint ? String(Math.round(D)) : api.fmt(D, 3), C.violet]], tx, tyy + 54, { size: fsz });
      } else {
        g.text(sh.label, tx, tyy, { size: 17, color: C.text, weight: 800 });
        rich(g, [['边长放大 ', C.muted], [String(Sm), C.sky], [' 倍', C.muted]], tx, tyy + 34, { size: fsz, mono: false });
        rich(g, [['→ 得到 ', C.muted], [String(Nm), C.amber], [' 个原来的图形', C.muted]], tx, tyy + 58, { size: fsz, mono: false });
        powD(`${Nm} = ${Sm}`, tx, tyy + 98, 18);
        rich(g, [['D = log ', C.muted], [String(Nm), C.amber], [' / log ', C.muted], [String(Sm), C.sky]], tx, tyy + 132, { size: fsz });
        rich(g, [['  = ', C.muted], [Dtxt, C.violet]], tx, tyy + 158, { size: 18 });
        g.text('每种颜色 = 一个缩小的副本', tx, H - 22, { size: 11, color: C.dim });
      }
      api.readout([
        { k: '放大倍数 S', v: Sm, c: C.sky },
        { k: '得到的份数 N', v: Nm, c: C.amber },
        { k: 'D = log N / log S', v: Dint ? String(Math.round(D)) : api.fmt(D, 4), c: C.violet }
      ]);
      const two = m === 2 ? ` 细分两层：放大 ${Sm} = ${sh.S}² 倍得到 ${Nm} = ${sh.N}² 份，log(${sh.N}²)/log(${sh.S}²) 中的 2 约掉了，<b>维数不变</b>。` : '';
      const msgs = {
        line: '线段放大 2 倍，正好是 2 条原来的线段：2 = 2¹，所以 D = 1。',
        square: '正方形边长放大 2 倍，得到 4 个原来的正方形（面积 ×4）：4 = 2²，所以 D = 2。',
        cube: '立方体边长放大 2 倍，得到 8 个原来的立方体（体积 ×8）：8 = 2³，所以 D = 3。维数就是 N = Sᴰ 里的那个指数。',
        koch: '科赫曲线放大 3 倍得到 4 份：3¹ = 3 < 4 < 9 = 3²，所以 1 < D < 2，<b>D = log 4 / log 3 ≈ 1.262</b>。它比线“多”（长度无穷），又比面“少”（面积为 0）。',
        sierp: '谢尔宾斯基三角形放大 2 倍只得到 <b>3</b> 份（实心三角形会得到 4 份）：2 < 3 < 4，所以 <b>D = log 3 / log 2 ≈ 1.585</b>——介于线（1 维）和面（2 维）之间。'
      };
      api.insight(msgs[S.shape] + two, Dint ? 'info' : 'good');
      if (S.shape === 'sierp' && m === 2) api.complete('sierp');
    });
  }

  function frChaos(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.speed) S.speed = 'auto';
    const COL = [C.sky, C.rose, C.amber];
    const defV = () => {
      const sd = Math.min((H - 48) / (SQ3 / 2), W - 40), h = sd * SQ3 / 2;
      const top = (H - h) / 2 + 2;
      return [[W / 2 / W, top / H], [(W / 2 - sd / 2) / W, (top + h) / H], [(W / 2 + sd / 2) / W, (top + h) / H]];
    };
    if (!S.cv) S.cv = defV();
    const V = () => S.cv.map(([x, y]) => [x * W, y * H]);
    const off = api.offscreen(Math.max(1, Math.round(W * api.dpr)), Math.max(1, Math.round(H * api.dpr)));
    let pt, count, last, anim, paused = false, acc = 0;
    function reset(start) {
      const v = V();
      if (start) pt = start;
      else { const a = Math.random(), b = Math.random() * (1 - a); pt = [v[0][0] * a + v[1][0] * b + v[2][0] * (1 - a - b), v[0][1] * a + v[1][1] * b + v[2][1] * (1 - a - b)]; }
      count = 0; last = -1; anim = null; acc = 0;
      off.ctx.setTransform(api.dpr, 0, 0, api.dpr, 0, 0);
      off.ctx.clearRect(0, 0, W, H);
    }
    reset();
    api.choice({
      label: '速度', value: S.speed,
      options: [{ value: 'auto', label: '自动' }, { value: 'slow', label: '逐步' }, { value: 'mid', label: '快' }, { value: 'fast', label: '极速' }],
      onChange: v => { S.speed = v; anim = null; }
    });
    const pb = api.button('⏸ 暂停', () => { paused = !paused; pb.label = paused ? '▶ 继续' : '⏸ 暂停'; });
    api.button('↺ 清空重来', () => reset());
    api.button('三角形复原', () => { S.cv = defV(); reset(); });

    function plot(p, v) {
      const oc = off.ctx;
      oc.fillStyle = COL[v];
      oc.fillRect(p[0] - 0.6, p[1] - 0.6, 1.3, 1.3);
    }
    function step() {
      const v = Math.floor(Math.random() * 3), q = V()[v];
      const np = [(pt[0] + q[0]) / 2, (pt[1] + q[1]) / 2];
      return { v, np };
    }
    let drag = -1;
    api.pointer({
      down(p) {
        const v = V();
        drag = v.findIndex(([x, y]) => Math.hypot(p.x - x, p.y - y) < 16);
        if (drag < 0) reset([p.x, p.y]);
      },
      move(p) {
        const v = V();
        api.setCursor(drag >= 0 ? 'grabbing' : v.some(([x, y]) => Math.hypot(p.x - x, p.y - y) < 16) ? 'grab' : 'crosshair');
        if (drag >= 0) { S.cv[drag] = [api.clamp(p.x, 8, W - 8) / W, api.clamp(p.y, 8, H - 8) / H]; reset(); }
      },
      up() { drag = -1; }
    });

    api.frame(dt => {
      const sp = S.speed === 'auto' ? (count < 6 ? 'slow' : 'mid') : S.speed;
      if (!paused && count < 200000) {
        if (sp === 'slow') {
          if (!anim) { const s = step(); anim = { from: pt, ...s, u: 0 }; }
          anim.u += dt / 0.7;
          if (anim.u >= 1) { pt = anim.np; last = anim.v; plot(pt, last); count++; anim = null; }
        } else {
          anim = null;
          acc += dt * (sp === 'mid' ? 250 : 6000);
          const k = Math.min(400, Math.floor(acc));
          acc -= k;
          for (let i = 0; i < k; i++) { const s = step(); pt = s.np; last = s.v; plot(pt, last); count++; }
        }
      }
      g.clear();
      g.ctx.drawImage(off.canvas, 0, 0, W, H);
      const v = V();
      g.poly(v, { stroke: C.faint, width: 1, close: true, dash: [4, 5] });
      if (anim) {
        const q = v[anim.v];
        g.line(anim.from[0], anim.from[1], q[0], q[1], { color: COL[anim.v], width: 1.5, dash: [5, 4] });
        const k = ease(Math.min(1, anim.u));
        const cx = api.lerp(anim.from[0], anim.np[0], k), cy = api.lerp(anim.from[1], anim.np[1], k);
        g.circle(anim.np[0], anim.np[1], 4, { stroke: COL[anim.v], width: 1.5 });
        g.text('中点', anim.np[0] + 8, anim.np[1] - 8, { size: 10, color: COL[anim.v] });
        g.circle(cx, cy, 5, { fill: '#fff' });
      } else g.circle(pt[0], pt[1], 3.5, { fill: '#fff' });
      v.forEach(([x, y], i) => {
        g.circle(x, y, 9, { fill: COL[i], stroke: '#fff', width: 2 });
        if (anim && anim.v === i) g.circle(x, y, 15, { stroke: COL[i], width: 2 });
      });
      g.text(`已画 ${count} 个点`, 10, 16, { size: 13, color: C.text, weight: 700 });
      if (W >= 520) g.text('拖动顶点可改变三角形；点空白处换一个起点', 10, H - 12, { size: 11, color: C.dim });

      api.readout([
        { k: '点数', v: count, c: C.text },
        { k: '刚选中的顶点', v: last < 0 ? '—' : ['蓝', '红', '黄'][last], c: last < 0 ? C.muted : COL[last] },
        { k: '速度', v: { slow: '逐步', mid: '250 点/秒', fast: '6000 点/秒' }[sp], c: C.muted }
      ]);
      if (count < 30) api.insight('规则只有一条：<b>随机</b>挑一个顶点（像掷骰子），从当前点朝它走<b>一半</b>的路，落下一个点；然后重复。这样乱跳，会画出一团乱点吗？');
      else if (count < 3000) api.insight('图案开始浮现了……注意中间的大空洞：除了最开始的几个点，<b>再也没有点落进去</b>。把速度调快看看。');
      else api.insight('<b>谢尔宾斯基三角形！</b>原因：“朝某个顶点走一半”等于把整个平面以该顶点为中心<b>缩小一半</b>；而谢尔宾斯基三角形恰好由自己的 3 个“缩小一半”的副本拼成（三种颜色 = 最后一步朝哪个顶点跳 = 落在哪个副本里）。每跳一次，点离这个图形的距离就减半，很快就贴在上面了——它是这个随机过程的“吸引子”。', 'good');
      if (count >= 5000) api.complete('chaos');
    });
  }

  defineLab('fractal_geometry', {
    title: '科赫雪花 · 分形维数实验台',
    intro: '分形是<b>局部放大后与整体相似</b>的图形。科赫雪花每一步都在每条边上长出小三角形：周长无限增长，面积却有上限。用“放大 S 倍得到 N 份”来定义维数 D（N = Sᴰ），线段是 1 维、正方形是 2 维，而分形的维数可以是<b>非整数</b>。',
    modes: [
      { id: 'koch', label: '科赫雪花' },
      { id: 'dimension', label: '分形维数' },
      { id: 'chaos', label: '混沌游戏' }
    ],
    steps: {
      koch: [
        '拖动「迭代层数」，看每条边如何长出新的小三角形（虚线是原三角形）',
        '右侧小图：<b style="color:#fbbf24">周长</b>一路飙升，<b style="color:#34d399">面积</b>却被 1.6 倍这条线挡住',
        '打开「放大看自相似」，观察画面每放大 3 倍就重复一次'
      ],
      dimension: [
        '选择一个图形：每种颜色是一个缩小的副本，它们正好拼成整体（轻微“呼吸”分开方便你数）',
        '数一数：边长放大 <b style="color:#38bdf8">S</b> 倍，得到 <b style="color:#fbbf24">N</b> 个原来的图形',
        '由 N = S<sup>D</sup> 解出维数 <b style="color:#a78bfa">D = log N / log S</b>；再切到“两层”看看 D 变不变'
      ],
      chaos: [
        '白点每次随机选一个顶点，跳到与它连线的中点（开始几步会放慢演示）',
        '点会按最后跳向的顶点上色；之后自动加速，也可选「极速」',
        '拖动顶点改变三角形，或点空白处换一个起点：结果都一样'
      ]
    },
    missions: [
      { id: 'k5', text: '把雪花迭代到第 5 层，看周长变成原来的约 4.21 倍' },
      { id: 'karea', text: '迭代到第 6 层：确认面积约为原三角形的 1.595 倍——永远到不了 1.6 倍' },
      { id: 'zoom', text: '打开「放大看自相似」，连续放大到 27 倍以上，图案依然相同' },
      { id: 'sierp', text: '在「分形维数」里把谢尔宾斯基三角形细分两层（放大 4 倍得 9 份），验证维数仍 ≈ 1.585' },
      { id: 'chaos', text: '用混沌游戏点出 5000 个点，看谢尔宾斯基三角形浮现' }
    ],
    setup(api) {
      if (api.mode === 'dimension') return frDimension(api);
      if (api.mode === 'chaos') return frChaos(api);
      return frKoch(api);
    }
  });

  /* ======================================================================
   * 6. 拓扑学 topology
   * ==================================================================== */
  function resampleLoop(pts, N) {
    const L = [0];
    for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const tot = L[pts.length], out = [];
    let j = 0;
    for (let k = 0; k < N; k++) {
      const s = tot * k / N;
      while (L[j + 1] < s) j++;
      const a = pts[j], b = pts[(j + 1) % pts.length], f = (s - L[j]) / (L[j + 1] - L[j] || 1);
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
    return out;
  }
  // 杯子：圆角矩形杯身 ∪ 圆形把手（把手中间的圆是洞）；甜甜圈：大圆 + 中心小圆
  const CUP = { hw: 0.62, hh: 0.75, cr: 0.16, hc: [0.95, 0.05], hr: 0.47, ir: 0.22 };
  const DONUT = { c: [0.4, 0], R: 0.95, r: 0.38 };
  const MORPH_N = 240;
  const MORPH = (() => {
    // 杯身与把手都是凸集，且都包含点 c，所以两者并集的边界可以从 c 出发沿射线求得（取两者中更远的交点）
    const c = [0.55, 0.05];
    const inBody = (x, y) => {
      const qx = Math.abs(x) - (CUP.hw - CUP.cr), qy = Math.abs(y) - (CUP.hh - CUP.cr);
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - CUP.cr <= 0;
    };
    const dense = [], M = 1440;
    for (let j = 0; j < M; j++) {
      const ph = Math.PI / 2 + j * TAU / M, ux = Math.cos(ph), uy = Math.sin(ph);
      let lo = 0, hi = 3;
      for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (inBody(c[0] + m * ux, c[1] + m * uy)) lo = m; else hi = m; }
      const dx = c[0] - CUP.hc[0], dy = c[1] - CUP.hc[1], b = ux * dx + uy * dy;
      const td = -b + Math.sqrt(b * b - (dx * dx + dy * dy - CUP.hr * CUP.hr));
      const r = Math.max(lo, td);
      dense.push([c[0] + r * ux, c[1] + r * uy]);
    }
    const cup = resampleLoop(dense, MORPH_N);   // 从正上方开始、逆时针、按弧长等分
    const donut = [];
    for (let k = 0; k < MORPH_N; k++) { const ph = Math.PI / 2 + k * TAU / MORPH_N; donut.push([DONUT.c[0] + DONUT.R * Math.cos(ph), DONUT.c[1] + DONUT.R * Math.sin(ph)]); }
    return { cup, donut };
  })();

  function tpMorph(api) {
    const { g, C, W, H, store: S } = api;
    if (S.mt == null) { S.mt = 0; S.torn = false; S.intro = true; }
    let anim = S.intro ? { k: 0, intro: true } : null, user = false, tearU = S.torn ? 1 : 0;
    S.intro = false;
    const st = api.slider({ label: '变形进度 t', min: 0, max: 1, step: 0.01, value: S.mt, onInput: v => { S.mt = v; anim = null; user = true; } });
    const play = api.button('▶ 播放', () => { anim = { from: S.mt, to: S.mt < 0.5 ? 1 : 0, k: 0 }; user = true; }, { primary: true });
    const tb = api.button(S.torn ? '🩹 粘回去' : '✂ 撕开把手', () => { S.torn = !S.torn; tb.label = S.torn ? '🩹 粘回去' : '✂ 撕开把手'; });
    const cs = g.coords({ xmin: -0.75, xmax: 1.55, ymin: -1.02, ymax: 1.02, left: 10, top: 34, width: W - 20, height: H - 44, equal: true });
    let drag = null;
    api.pointer({
      down(p) { drag = { x: p.x, t: S.mt }; anim = null; },
      move(p) {
        api.setCursor(drag ? 'grabbing' : 'ew-resize');
        if (drag) { S.mt = api.clamp(drag.t + (p.x - drag.x) / (W * 0.6), 0, 1); st.value = Math.round(S.mt * 100) / 100; user = true; }
      },
      up() { drag = null; }
    });

    api.frame(dt => {
      if (anim) {
        if (anim.intro) {
          anim.k += dt / 6;
          S.mt = 0.5 - 0.5 * Math.cos(Math.min(1, anim.k) * TAU);   // 0 → 1 → 0 演示一次
        } else {
          anim.k = Math.min(1, anim.k + dt / 2.4);
          S.mt = anim.from + (anim.to - anim.from) * ease(anim.k);
        }
        st.value = Math.round(S.mt * 100) / 100;
        if (anim.k >= 1) { if (anim.intro) S.mt = 0; anim = null; }
      }
      play.label = S.mt < 0.5 ? '▶ 变成甜甜圈' : '◀ 变回咖啡杯';
      tearU = S.torn ? Math.min(1, tearU + dt / 0.5) : Math.max(0, tearU - dt / 0.5);
      const t = S.mt;
      const outer = MORPH.cup.map((p, i) => [api.lerp(p[0], MORPH.donut[i][0], t), api.lerp(p[1], MORPH.donut[i][1], t)]);
      const hc = [api.lerp(CUP.hc[0], DONUT.c[0], t), api.lerp(CUP.hc[1], DONUT.c[1], t)], hr = api.lerp(CUP.ir, DONUT.r, t);
      const hole = [];
      for (let k = 0; k < 96; k++) hole.push([hc[0] + hr * Math.cos(k * TAU / 96), hc[1] + hr * Math.sin(k * TAU / 96)]);

      g.clear();
      const ctx = g.ctx;
      ctx.save();
      ctx.beginPath();
      outer.forEach((p, i) => (i ? ctx.lineTo(cs.X(p[0]), cs.Y(p[1])) : ctx.moveTo(cs.X(p[0]), cs.Y(p[1]))));
      ctx.closePath();
      hole.forEach((p, i) => (i ? ctx.lineTo(cs.X(p[0]), cs.Y(p[1])) : ctx.moveTo(cs.X(p[0]), cs.Y(p[1]))));
      ctx.closePath();
      ctx.fillStyle = 'rgba(217,119,6,0.55)';
      ctx.fill('evenodd');
      ctx.restore();
      g.poly(outer.map(p => [cs.X(p[0]), cs.Y(p[1])]), { stroke: C.amber, width: 2.5, close: true });
      g.poly(hole.map(p => [cs.X(p[0]), cs.Y(p[1])]), { stroke: C.rose, width: 2.5, close: true, dash: tearU > 0.5 ? [5, 4] : null });
      if (tearU > 0) {
        // 沿洞的右侧把环剪断：洞与外部连通
        const x1 = cs.X(hc[0] + hr * 0.9), x2 = cs.X(hc[0] + 1.3), y = cs.Y(hc[1]);
        g.line(x1, y, x2, y, { color: C.bg, width: 4 + 12 * tearU, cap: 'butt' });
        g.text('剪断', cs.X(hc[0] + hr) + 22, y - 16, { size: 11, color: C.rose, weight: 700, alpha: tearU });
      }
      if (t < 0.05) g.text('把手', cs.X(CUP.hc[0] + CUP.hr) + 8, cs.Y(CUP.hc[1] + 0.3), { size: 11, color: C.muted });
      g.text(tearU > 0.5 ? '撕开了：不再是连续变形' : t < 0.02 ? '咖啡杯（侧面剪影）' : t > 0.98 ? '甜甜圈（俯视）' : '连续变形中……', 12, 16, { size: 13, color: tearU > 0.5 ? C.rose : C.text, weight: 800 });
      g.text('左右拖动画布也能变形', W - 10, 16, { size: 10.5, color: C.dim, align: 'right' });
      g.text('（二维示意）', W - 10, H - 10, { size: 10, color: C.dim, align: 'right' });

      const holes = tearU > 0.5 ? 0 : 1;
      api.readout([
        { k: '进度 t', v: api.fmt(t, 2), c: C.sky },
        { k: '洞的个数', v: holes, c: C.rose },
        { k: '边界曲线', v: holes ? '2 条（外圈 + 洞）' : '1 条', c: C.amber },
        { k: '操作', v: tearU > 0.5 ? '撕裂（不允许）' : '连续变形', c: tearU > 0.5 ? C.rose : C.emerald }
      ]);
      if (tearU > 0.5) api.insight('撕开之后，洞和外面连通了：<b>洞的个数从 1 变成 0</b>，边界也从 2 条变成 1 条。撕裂（以及把两处粘起来）都不是连续变形，拓扑学不允许——所以咖啡杯和实心球不是“同一种形状”。点「粘回去」恢复。', 'warn');
      else if (t < 0.02) api.insight('咖啡杯的侧面剪影：<b style="color:#fbbf24">杯身 + 把手</b>，把手中间的<b style="color:#fb7185">洞</b>是关键。把它想成一团橡皮泥：允许拉伸、弯曲、压扁，但<b>不许撕裂、不许粘合</b>。拖动滑块试试。');
      else if (t < 0.98) api.insight('变形过程中只有拉伸、弯曲和压扁：杯身的“肉”慢慢流进环里，把手的洞越变越大、移到中间。任何时刻都<b>恰好有 1 个洞</b>（外圈和洞两条边界曲线）——洞的个数在连续变形下不会改变。');
      else api.insight('变成甜甜圈了！在拓扑学家眼里，<b>咖啡杯 ≅ 甜甜圈</b>（同胚）：把手的洞就是甜甜圈中间的洞。这里画的是二维剪影示意；真实的三维杯子和甜甜圈同样同胚，它们的表面都是亏格 g = 1 的环面。', 'good');
      if (user && t >= 0.99 && !S.torn) api.complete('morph');
    });
  }

  const HOLES = { A: 1, B: 2, D: 1, O: 1, P: 1, Q: 1, R: 1 };
  const holesOf = ch => HOLES[ch] || 0;
  const LETTER_NOTE = {
    A: 'A 的上半部分围成一个三角形的洞', B: 'B 上下各围成一个洞，共 2 个', D: 'D 围成一个洞', O: 'O 本身就是一个环',
    P: 'P 的上半部分围成一个洞', Q: 'Q 是带尾巴的 O：尾巴只是多出的一截，不会多出洞', R: 'R 的上半部分围成一个洞，两条腿不围住任何区域',
    C: 'C 是没有封口的 O，没有洞', G: 'G 的开口没有封闭，所以没有洞', E: 'E 的三横都没有围成封闭区域', H: 'H 的横杠两侧都是敞开的'
  };
  function newRound() {
    const ones = 'ADOPQR'.split(''), zeros = 'CEFGHIJKLMNSTUVWXYZ'.split('');
    const pick = (arr, k) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, k); };
    const nOne = 3 + Math.floor(Math.random() * 2);
    const letters = ['B'].concat(pick(ones, nOne), pick(zeros, 9 - nOne));
    for (let i = letters.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [letters[i], letters[j]] = [letters[j], letters[i]]; }
    return { tiles: letters.map(ch => ({ ch, h: holesOf(ch), placed: -1 })), wrong: 0 };
  }

  function tpLetters(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.round) S.round = newRound();
    const compact = W < 520;
    let msg = null, sel = -1, drag = null;
    api.button('🔀 新一轮', () => { S.round = newRound(); msg = null; sel = -1; drag = null; }, { primary: true });

    const perRow = compact ? 5 : 10;
    const ts = Math.min(56, (W - 24) / perRow - 8);
    const rowsY = compact ? [22 + ts / 2, 30 + ts * 1.5] : [24 + ts / 2];
    const tilesBottom = rowsY[rowsY.length - 1] + ts / 2;
    const bh = Math.min(170, H - tilesBottom - 22), by = H - bh - 8;
    const bw = (W - 32) / 3;
    const baskets = [0, 1, 2].map(b => ({ x: 8 + b * (bw + 8), y: by, w: bw, h: bh }));
    const home = i => {
      const r = Math.floor(i / perRow), c = i % perRow;
      const x0 = (W - perRow * (ts + 8) + 8) / 2;
      return [x0 + c * (ts + 8) + ts / 2, rowsY[r]];
    };
    const tileAt = p => S.round.tiles.findIndex((tl, i) => {
      if (tl.placed >= 0) return false;
      const [x, y] = drag && drag.i === i ? [drag.x, drag.y] : home(i);
      return Math.abs(p.x - x) < ts / 2 && Math.abs(p.y - y) < ts / 2;
    });
    const basketAt = p => baskets.findIndex(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    const EXAMPLE = ['I（一根棍）', 'O（一个环）', '数字 8'];
    function place(i, b) {
      const tl = S.round.tiles[i];
      if (tl.h === b) {
        tl.placed = b;
        msg = { tone: 'good', html: `<b>${tl.ch}</b> 有 ${b} 个洞，和 ${EXAMPLE[b]} 同胚：可以连续地捏成它。${LETTER_NOTE[tl.ch] ? '（' + LETTER_NOTE[tl.ch] + '）' : ''}` };
      } else {
        S.round.wrong++;
        msg = { tone: 'warn', html: `<b>${tl.ch}</b> 不是 ${b} 个洞。${LETTER_NOTE[tl.ch] || `${tl.ch} 没有任何被完全围住的区域，可以掰直成一根棍（像 I），所以是 0 个洞`}。` };
      }
      sel = -1;
      if (S.round.tiles.every(x => x.placed >= 0)) {
        if (S.round.wrong === 0) {
          msg = { tone: 'good', html: '<b>满分！</b>10 个字母全部分对。对实心的粗字母来说，“洞的个数”完全决定了它能被捏成什么：0 个洞的都 ≅ 实心圆片，1 个洞的都 ≅ 圆环，2 个洞的 ≅ 数字 8。这种连续变形下不变的量叫<b>拓扑不变量</b>。' };
          api.complete('letters');
        } else {
          msg = { tone: 'info', html: `本轮完成，放错了 ${S.round.wrong} 次。点「新一轮」再来一次，争取一次都不放错。` };
        }
      }
    }
    api.pointer({
      down(p) {
        const i = tileAt(p);
        if (i >= 0) { const [x, y] = home(i); drag = { i, x, y, ox: p.x - x, oy: p.y - y, sx: p.x, sy: p.y, moved: false }; return; }
        const b = basketAt(p);
        if (b >= 0 && sel >= 0) place(sel, b);
      },
      move(p) {
        api.setCursor(drag ? 'grabbing' : tileAt(p) >= 0 ? 'grab' : (sel >= 0 && basketAt(p) >= 0) ? 'pointer' : 'default');
        if (!drag) return;
        drag.x = p.x - drag.ox; drag.y = p.y - drag.oy;
        if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 6) drag.moved = true;
      },
      up(p) {
        if (!drag) return;
        const d = drag;
        drag = null;
        if (!d.moved) { sel = sel === d.i ? -1 : d.i; return; }
        const b = basketAt(p);
        if (b >= 0) place(d.i, b);
      },
      leave() { drag = null; }
    });

    api.frame(() => {
      g.clear();
      const R = S.round;
      // 篮子
      baskets.forEach((b, k) => {
        const hot = (drag && drag.moved) || sel >= 0;
        g.rect(b.x, b.y, b.w, b.h, { fill: api.alpha([C.sky, C.amber, C.violet][k], 0.08), stroke: hot ? [C.sky, C.amber, C.violet][k] : C.faint, width: hot ? 2 : 1.5, radius: 12, dash: hot ? null : [6, 4] });
        g.text(`${k} 个洞`, b.x + b.w / 2, b.y + 16, { size: compact ? 13 : 15, color: [C.sky, C.amber, C.violet][k], align: 'center', weight: 800 });
        g.text(`≅ ${['I', 'O', '8'][k]}`, b.x + b.w / 2, b.y + 34, { size: 11, color: C.dim, align: 'center' });
        const inB = R.tiles.filter(x => x.placed === k);
        const per = Math.max(1, Math.floor((b.w - 12) / 24));
        inB.forEach((x, j) => {
          const lx = b.x + 10 + (j % per) * 24 + 10, ly = b.y + 58 + Math.floor(j / per) * 26;
          g.text(x.ch, lx, ly, { size: 20, color: C.text, align: 'center', weight: 900 });
        });
      });
      // 字母卡片
      R.tiles.forEach((tl, i) => {
        if (tl.placed >= 0 || (drag && drag.i === i)) return;
        const [x, y] = home(i);
        g.rect(x - ts / 2, y - ts / 2, ts, ts, { fill: C.panel, stroke: sel === i ? C.amber : C.dim, width: sel === i ? 2.5 : 1.5, radius: 9 });
        g.text(tl.ch, x, y + 1, { size: ts * 0.62, color: C.text, align: 'center', weight: 900 });
      });
      if (drag) {
        const tl = R.tiles[drag.i];
        g.rect(drag.x - ts / 2, drag.y - ts / 2, ts, ts, { fill: '#1e293b', stroke: C.amber, width: 2.5, radius: 9 });
        g.text(tl.ch, drag.x, drag.y + 1, { size: ts * 0.62, color: '#fff', align: 'center', weight: 900 });
      }
      const left = R.tiles.filter(x => x.placed < 0).length;
      if (!left && !compact) g.text('本轮完成！', W / 2, rowsY[0], { size: 16, color: R.wrong ? C.muted : C.emerald, align: 'center', weight: 800 });

      api.readout([
        { k: '已分对', v: `${10 - left} / 10`, c: C.emerald },
        { k: '放错次数', v: R.wrong, c: R.wrong ? C.rose : C.muted },
        { k: '本轮各类', v: `0洞 ${R.tiles.filter(x => !x.h).length} · 1洞 ${R.tiles.filter(x => x.h === 1).length} · 2洞 ${R.tiles.filter(x => x.h === 2).length}`, c: C.muted }
      ]);
      if (msg) api.insight(msg.html, msg.tone);
      else api.insight('把每个字母想成用橡皮泥捏的<b>实心粗字母</b>：可以拉长、弯曲、压扁，但不能撕开或粘合。数一数它有几个“洞”（被完全围住的空白），把它拖进对应的篮子（也可以先点字母、再点篮子）。');
    });
  }

  /* —— 莫比乌斯带 */
  const MB = { NU: 64, NV: 4, W: 0.42 };
  const mbP = (u, v, plain) => {
    if (plain) return [Math.cos(u), Math.sin(u), v];
    const r = 1 + v * Math.cos(u / 2);
    return [r * Math.cos(u), r * Math.sin(u), v * Math.sin(u / 2)];
  };
  /** 蚂蚁“头顶”方向（沿中线连续移动的法向量）；U 不取模：莫比乌斯带走一圈后它会反向 */
  const antN = (U, plain) => (plain ? [Math.cos(U), Math.sin(U), 0] : [-Math.sin(U / 2) * Math.cos(U), -Math.sin(U / 2) * Math.sin(U), Math.cos(U / 2)]);

  function tpMobius(api) {
    const { g, C, W, H, store: S } = api;
    if (S.plain == null) { S.plain = false; }
    let U = 0, run = false, paint = [], pauseMsg = null;
    let yaw = -0.6, pitch = 0.95, drag = null;
    const resetAnt = () => { U = 0; run = false; pauseMsg = null; paint = Array.from({ length: MB.NU }, () => [false, false]); paintAt(0); };
    const rb = api.button('▶ 让蚂蚁爬', () => { run = !run; pauseMsg = null; }, { primary: true });
    api.button('↺ 重来', () => resetAnt());
    api.toggle({ label: '对比：普通圆环带（不扭转）', value: S.plain, onChange: v => { S.plain = v; resetAnt(); } });
    const sc = Math.min(W, H) * (W < 520 ? 0.34 : 0.36), cx = W / 2, cy = H / 2 + 8;
    function paintAt(Uv) {
      const u = mod(Uv, TAU), i = Math.min(MB.NU - 1, Math.floor(u / TAU * MB.NU));
      // 蚂蚁所在的面 = 它的头顶方向与该处参数法向同侧(+)还是异侧(−)
      const um = (i + 0.5) * TAU / MB.NU, a = mbP(um, 0, S.plain), b = mbP(um + 0.01, 0, S.plain), c = mbP(um, 0.01, S.plain);
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const an = antN(Uv, S.plain), side = n[0] * an[0] + n[1] * an[1] + n[2] * an[2] >= 0 ? 0 : 1;
      paint[i][side] = true;
    }
    resetAnt();
    api.pointer({
      down(p) { drag = { x: p.x, y: p.y, yaw, pitch }; },
      move(p) {
        api.setCursor(drag ? 'grabbing' : 'grab');
        if (drag) { yaw = drag.yaw + (p.x - drag.x) * 0.01; pitch = api.clamp(drag.pitch + (p.y - drag.y) * 0.01, 0.1, 1.5); }
      },
      up() { drag = null; }
    });
    const L = (() => { const v = [-0.35, -0.75, 0.55], l = Math.hypot(...v); return v.map(x => x / l); })();

    api.frame(dt => {
      const plain = S.plain;
      if (!drag) yaw += dt * 0.22;
      if (run) {
        const prev = U;
        U += dt * TAU / 9;
        const lapB = Math.floor(prev / TAU + 1e-9), lapA = Math.floor(U / TAU + 1e-9);
        if (lapA > lapB && lapA <= 2) {   // 回到起点：自动暂停，看看蚂蚁在哪一面
          U = lapA * TAU; run = false;
          pauseMsg = lapA;
        }
        for (let s = prev; s < U; s += TAU / MB.NU / 2) paintAt(s);
        paintAt(U - 1e-6);
      }
      rb.label = run ? '⏸ 暂停' : U > 0 ? '▶ 继续爬' : '▶ 让蚂蚁爬';
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const cam = ([x, y, z]) => { const x1 = x * cyw - y * syw, y1 = x * syw + y * cyw; return [x1, y1 * cp - z * sp, y1 * sp + z * cp]; };
      const scr = q => [cx + q[0] * sc, cy - q[2] * sc];
      const items = [];
      const dv = 2 * MB.W / MB.NV;
      for (let i = 0; i < MB.NU; i++) {
        const u0 = i * TAU / MB.NU, u1 = (i + 1) * TAU / MB.NU;
        for (let j = 0; j < MB.NV; j++) {
          const v0 = -MB.W + j * dv, v1 = v0 + dv;
          const q = [mbP(u0, v0, plain), mbP(u1, v0, plain), mbP(u1, v1, plain), mbP(u0, v1, plain)].map(cam);
          const e1 = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], e2 = [q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]];
          const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
          const nl = Math.hypot(n[0], n[1], n[2]) || 1;
          const facing = -n[1] >= 0;          // 观察者在 −y 方向
          const shade = Math.abs(n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / nl;
          const painted = paint[i][facing ? 0 : 1];
          items.push({ d: (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, kind: 'q', pts: q.map(scr), painted, shade, edgeLo: j === 0, edgeHi: j === MB.NV - 1 });
        }
      }
      // 蚂蚁与起点旗子（参与深度排序，背面时会被挡住）
      const antU = U, an = antN(antU, plain), ap = mbP(antU, 0, plain);
      const antPos = cam([ap[0] + an[0] * 0.06, ap[1] + an[1] * 0.06, ap[2] + an[2] * 0.06]);
      const antTip = cam([ap[0] + an[0] * 0.34, ap[1] + an[1] * 0.34, ap[2] + an[2] * 0.34]);
      items.push({ d: antPos[1] - 0.02, kind: 'ant', p: scr(antPos), tip: scr(antTip) });
      const f0 = antN(0, plain), fp = mbP(0, 0, plain);
      const poleA = cam([fp[0] + f0[0] * 0.04, fp[1] + f0[1] * 0.04, fp[2] + f0[2] * 0.04]);
      const poleB = cam([fp[0] + f0[0] * 0.42, fp[1] + f0[1] * 0.42, fp[2] + f0[2] * 0.42]);
      items.push({ d: Math.min(poleA[1], poleB[1]) - 0.02, kind: 'flag', a: scr(poleA), b: scr(poleB) });
      items.sort((A, B) => B.d - A.d);

      g.clear();
      items.forEach(it => {
        if (it.kind === 'q') {
          const l = it.painted ? 34 + 34 * it.shade : 20 + 30 * it.shade;
          g.poly(it.pts, { fill: it.painted ? api.hsl(36, 92, l) : api.hsl(188, 45, l), stroke: api.hsl(it.painted ? 36 : 188, 40, l * 0.8), width: 0.6 });
          if (it.edgeLo) g.line(it.pts[0][0], it.pts[0][1], it.pts[1][0], it.pts[1][1], { color: C.rose, width: 2.2 });
          if (it.edgeHi) g.line(it.pts[3][0], it.pts[3][1], it.pts[2][0], it.pts[2][1], { color: C.rose, width: 2.2 });
        } else if (it.kind === 'flag') {
          g.line(it.a[0], it.a[1], it.b[0], it.b[1], { color: '#f8fafc', width: 2 });
          g.poly([it.b, [it.b[0] + 16, it.b[1] + 5], [it.b[0], it.b[1] + 10]], { fill: C.emerald, stroke: '#0b1220', width: 1 });
        } else {
          g.arrow(it.p[0], it.p[1], it.tip[0], it.tip[1], { color: '#f8fafc', width: 2, head: 7 });
          g.circle(it.p[0], it.p[1], 6.5, { fill: '#b91c1c', stroke: '#fff', width: 2 });
        }
      });
      // 蚂蚁的“幽灵”标记：即使被带子挡住也能知道它在哪
      const ag = items.find(it => it.kind === 'ant');
      g.circle(ag.p[0], ag.p[1], 11, { stroke: '#fca5a5', width: 1.2, dash: [3, 3], alpha: 0.7 });

      const laps = U / TAU;
      const cover = paint.reduce((s, p) => s + (p[0] ? 1 : 0) + (p[1] ? 1 : 0), 0) / (2 * MB.NU);
      const lapsDone = Math.floor(laps + 1e-9);
      g.text(plain ? '普通圆环带（不扭转）' : '莫比乌斯带（扭转半圈）', 12, 16, { size: 13, color: C.text, weight: 800 });
      g.text('拖动可旋转', W - 10, 16, { size: 10.5, color: C.dim, align: 'right' });
      g.text('旗子 = 起点（插在出发时蚂蚁所在的一面）', 12, H - 12, { size: W < 520 ? 10 : 11, color: C.emerald });
      api.readout([
        { k: '已爬圈数', v: api.fmt(laps, 2), c: C.text },
        { k: '回到起点时', v: lapsDone < 1 ? '—' : (!plain && lapsDone % 2 === 1 ? '在旗子的背面' : '和旗子同一面'), c: C.amber },
        { k: '涂色覆盖（正反合计）', v: Math.round(cover * 100) + '%', c: C.orange },
        { k: '边界曲线', v: plain ? '2 条' : '1 条', c: C.rose }
      ]);
      if (plain) {
        if (lapsDone >= 1) api.insight(`普通圆环带：蚂蚁爬了 ${lapsDone} 圈，始终在<b>外侧</b>，内侧永远涂不到（覆盖最多 50%）。它有<b>两个面</b>，也有<b>两条边界</b>（上下两个红圈）。再关掉对比，看看莫比乌斯带有什么不同。`, 'info');
        else api.insight('普通圆环带没有扭转：一面朝外、一面朝内。蚂蚁在外侧出发，猜猜它爬一圈后在哪一面？');
      } else if (lapsDone >= 2) {
        api.insight('两圈后回到原位，而整条带子的“正反两面”<b>全部被涂满</b>（覆盖 100%）——原来它们本来就是同一个面。莫比乌斯带也只有<b>一条边界</b>：沿红色边缘走，要绕两圈才回到出发点。', 'good');
      } else if (lapsDone === 1) {
        api.insight('爬完一圈回到起点，蚂蚁却在<b>旗子的背面</b>（它头顶的白色箭头反过来了）！它从没翻越边界（红线），却从“这一面”走到了“那一面”——<b>莫比乌斯带只有一个面</b>。继续爬第二圈。', 'good');
      } else if (U > 0) {
        api.insight('蚂蚁沿中线爬，滚筒把它脚下的这一面涂成橙色。它始终贴着带子走，从不翻越边缘（红线）。留意它头顶的白色箭头。');
      } else {
        api.insight('莫比乌斯带：把纸条<b>扭转半圈</b>再首尾粘起来。绿色旗子插在蚂蚁所在的这一面。点「▶ 让蚂蚁爬」——它爬一圈后会在哪一面？');
      }
      if (!plain && U >= TAU - 1e-6) api.complete('mob1');
      if (!plain && U >= 2 * TAU - 1e-6) api.complete('mob2');
    });
  }

  defineLab('topology', {
    title: '橡皮泥几何 · 拓扑实验台',
    intro: '拓扑学把图形看成<b>橡皮泥</b>：可以拉伸、弯曲、压扁，但<b>不能撕裂、不能粘合</b>。在这种变形下不变的性质（比如“有几个洞”）才是拓扑性质。所以有 1 个洞的咖啡杯和甜甜圈是“同一种形状”（同胚）。',
    modes: [
      { id: 'morph', label: '咖啡杯 → 甜甜圈' },
      { id: 'letters', label: '字母按洞分类' },
      { id: 'mobius', label: '莫比乌斯带' }
    ],
    steps: {
      morph: [
        '拖动「变形进度 t」（或在画布上左右拖动），把咖啡杯连续地揉成甜甜圈',
        '盯住<b style="color:#fb7185">红色的洞</b>：它从把手移到中心，但始终只有 1 个',
        '点「✂ 撕开把手」，看看撕裂为什么会改变拓扑性质'
      ],
      letters: [
        '把字母想成实心粗字母，数一数它被完全围住的“洞”',
        '把字母卡片拖进 0 / 1 / 2 个洞的篮子（或先点字母、再点篮子）',
        '一轮 10 个字母，争取一次都不放错'
      ],
      mobius: [
        '拖动画布旋转带子；<b style="color:#fb7185">红线</b>是边界',
        '点「▶ 让蚂蚁爬」：蚂蚁沿中线爬，把脚下的一面涂成<b style="color:#fbbf24">橙色</b>；每爬完一圈会自动停一下',
        '比较它回到起点时与<b style="color:#34d399">旗子</b>的位置；再打开“普通圆环带”对比'
      ]
    },
    missions: [
      { id: 'morph', text: '亲手把咖啡杯完整地变成甜甜圈（t = 1，不撕裂）' },
      { id: 'letters', text: '把一轮 10 个字母全部放进正确的篮子，一次都不放错' },
      { id: 'mob1', text: '让蚂蚁在莫比乌斯带上爬完一圈，发现它到了旗子的“背面”' },
      { id: 'mob2', text: '让蚂蚁爬完第二圈：回到原处，整条带子的“两面”都被涂满' }
    ],
    setup(api) {
      if (api.mode === 'letters') return tpLetters(api);
      if (api.mode === 'mobius') return tpMobius(api);
      return tpMorph(api);
    }
  });
})();
