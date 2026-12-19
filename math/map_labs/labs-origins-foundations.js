/* 实验室：起源与数学基础
 * counting（史前计数）· ancient_math（古代文明数学）· logic（数理逻辑）
 * set_theory（集合论）· category_theory（范畴论）· computation（计算理论）
 */
(() => {
  'use strict';

  /* ============================================================ 通用小工具 */
  const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹', SUBS = '₀₁₂₃₄₅₆₇₈₉';
  const sup = n => String(n).replace(/\d/g, d => SUPS[d]).replace('-', '⁻');
  const sub = n => String(n).replace(/\d/g, d => SUBS[d]);
  const clamp01 = x => Math.min(1, Math.max(0, x));
  const easeOut = x => 1 - Math.pow(1 - clamp01(x), 3);
  const easeBack = x => { x = clamp01(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };

  /** 按宽度自动换行（逐字切分，适合中文），带缓存 */
  function makeWrap(g) {
    const cache = new Map();
    return (text, maxW, size, weight = 500) => {
      const key = text + '|' + Math.round(maxW) + '|' + size + '|' + weight;
      const hit = cache.get(key);
      if (hit) return hit;
      const out = [];
      String(text).split('\n').forEach(par => {
        let line = '';
        for (const ch of par) {
          const t = line + ch;
          if (line && !/[，。、；：！？）”’,.;:!?)]/.test(ch) && g.measure(t, { size, weight }) > maxW) { out.push(line); line = ch; }
          else line = t;
        }
        out.push(line);
      });
      if (cache.size > 300) cache.clear();
      cache.set(key, out);
      return out;
    };
  }

  /* ================================================================
   * 1. counting —— 史前计数与算术起源
   * ================================================================ */
  const SHEEP_MAX = 30;

  /** 简笔羊：(x,y) 为身体中心，s 为身体宽度 */
  function drawSheep(g, x, y, s, o = {}) {
    const dark = '#64748b', wool = o.wool || '#e5e7eb';
    const lw = Math.max(1.5, s * 0.07);
    if (o.ring) g.circle(x, y, s * 0.64, { fill: o.ring });
    [-0.26, -0.1, 0.1, 0.26].forEach(dx => g.line(x + dx * s, y + 0.08 * s, x + dx * s, y + 0.4 * s, { color: dark, width: lw }));
    const r = s * 0.19;
    [[-0.24, 0.02], [-0.08, -0.1], [0.1, -0.1], [0.24, 0.02], [-0.1, 0.1], [0.1, 0.1], [0, 0]].forEach(([dx, dy]) =>
      g.circle(x + dx * s, y + dy * s, r, { fill: wool }));
    g.circle(x + 0.46 * s, y - 0.1 * s, s * 0.13, { fill: dark });
    g.circle(x + 0.37 * s, y - 0.21 * s, s * 0.055, { fill: dark });
    g.circle(x + 0.5 * s, y - 0.13 * s, Math.max(1, s * 0.03), { fill: '#f8fafc' });
  }

  function countingTally(api) {
    const { g, C, W, H, store: S } = api;
    const intro = S.n == null;
    if (intro) S.n = 0;
    const wide = W >= 520;
    const BONE = '#d9ccaa', CUT = '#6b4423', WOOL = '#e5e7eb';
    let t = 0, hover = -1;
    let queue = intro ? [0.5, 1.1, 1.7] : [];   // 打开时自动放出 3 只羊
    const born = [];
    for (let i = 0; i < S.n; i++) born[i] = -9;

    const addRaw = k => {
      let d = 0;
      for (let j = 0; j < k && S.n < SHEEP_MAX; j++) { born[S.n] = t + d; S.n++; d += 0.12; }
    };
    const add = k => { queue = []; addRaw(k); };
    api.button('+1 只羊', () => add(1), { primary: true });
    api.button('+5', () => add(5));
    api.button('−1', () => { queue = []; if (S.n > 0) S.n--; });
    api.button('清空', () => { queue = []; S.n = 0; });

    // —— 布局：羊群区 SR、骨头区
    const SR = wide ? { x: 12, y: 30, w: W * 0.5 - 20, h: H - 40 } : { x: 8, y: 26, w: W - 16, h: H * 0.6 - 30 };
    const GN = SHEEP_MAX / 5;
    const cA = Math.min(SR.w / GN, SR.h / 5), cB = Math.min(SR.w / 5, SR.h / GN);
    const byCol = cA >= cB, cell = Math.max(cA, cB);
    const cols = byCol ? GN : 5, rows = byCol ? 5 : GN;
    const ox = SR.x + (SR.w - cols * cell) / 2, oy = SR.y + (SR.h - rows * cell) / 2;
    const sheepXY = i => {
      const grp = Math.floor(i / 5), k = i % 5;
      const c = byCol ? grp : k, r = byCol ? k : grp;
      return [ox + (c + 0.5) * cell, oy + (r + 0.5) * cell];
    };

    const NB = wide ? 2 : 1;                      // 宽屏用两根骨头（每根 3 组）
    const GPB = GN / NB;
    const BX = wide ? W * 0.53 : 10, BW = wide ? W * 0.47 - 16 : W - 20;
    const BH = wide ? 64 : 52, BR = wide ? 14 : 12;
    const boneY = NB === 2 ? [H / 2 - 58, H / 2 + 58] : [H * 0.8];
    const markL = BX + 2 * BR + 6, markW = BW - 4 * BR - 12;
    const gw = markW / GPB, gap = gw * 0.16, mh = BH * 0.52;
    const markSeg = i => {
      const grp = Math.floor(i / 5), k = i % 5;
      const by = boneY[Math.floor(grp / GPB)], gx = markL + (grp % GPB) * gw + gw * 0.2;
      if (k < 4) return [gx + k * gap, by - mh / 2, gx + k * gap, by + mh / 2];
      return [gx - gap * 0.7, by + mh * 0.42, gx + 3 * gap + gap * 0.7, by - mh * 0.42];
    };
    const segMid = s => [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2];

    function drawBone(by) {
      g.rect(BX + BR, by - BH * 0.34, BW - 2 * BR, BH * 0.68, { fill: BONE, radius: 8 });
      [BX + BR, BX + BW - BR].forEach(x => {
        g.circle(x, by - BH * 0.24, BR, { fill: BONE });
        g.circle(x, by + BH * 0.24, BR, { fill: BONE });
      });
    }

    function pick(p) {
      for (let i = 0; i < S.n; i++) {
        const [x, y] = sheepXY(i);
        if (Math.hypot(p.x - x, p.y - y) < cell * 0.45) return i;
      }
      let best = -1, bd = Math.max(8, gap * 0.8);
      for (let i = 0; i < S.n; i++) {
        const [x, y] = segMid(markSeg(i));
        const d = Math.hypot(p.x - x, (p.y - y) * 0.35);
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    }

    api.pointer({
      down() { add(1); },
      move(p) { hover = pick(p); api.setCursor('pointer'); },
      leave() { hover = -1; }
    });

    api.frame(dt => {
      t += dt;
      while (queue.length && t >= queue[0]) { queue.shift(); addRaw(1); }
      const n = S.n, q = Math.floor(n / 5), r = n % 5;
      const newest = n > 0 && t - born[n - 1] < 1.6 ? n - 1 : -1;
      const hl = hover >= 0 && hover < n ? hover : newest;
      g.clear();

      // —— 羊群
      g.text(wide ? '羊群：每只羊 ↔ 一道刻痕' : '羊群（每只羊 ↔ 一道刻痕）', SR.x + 2, 14, { size: 12, color: C.muted, weight: 600 });
      for (let grp = 0; grp < q; grp++) {
        const [x1, y1] = sheepXY(grp * 5), [x2, y2] = sheepXY(grp * 5 + 4);
        g.rect(Math.min(x1, x2) - cell * 0.47, Math.min(y1, y2) - cell * 0.47, Math.abs(x2 - x1) + cell * 0.94, Math.abs(y2 - y1) + cell * 0.94,
          { stroke: api.alpha(C.amber, 0.45), width: 1.2, dash: [4, 4], radius: 8 });
      }
      for (let i = 0; i < n; i++) {
        const k = easeBack((t - born[i]) / 0.35);
        if (k <= 0.01) continue;
        const [x, y] = sheepXY(i);
        drawSheep(g, x, y, cell * 0.7 * k, { wool: WOOL, ring: i === hl ? api.alpha(C.amber, 0.22) : null });
      }
      if (!n) g.text('（点击画布放出第一只羊）', SR.x + SR.w / 2, SR.y + SR.h / 2, { size: 12, color: C.dim, align: 'center' });

      // —— 骨头与刻痕
      g.text('骨头上的刻痕（每 5 道一组）', BX + 4, boneY[0] - BH / 2 - 16, { size: 12, color: C.muted, weight: 600 });
      boneY.forEach(drawBone);
      for (let i = 0; i < n; i++) {
        const k = easeOut((t - born[i] - 0.12) / 0.25);
        if (k <= 0) continue;
        const s = markSeg(i);
        g.line(s[0], s[1], s[0] + (s[2] - s[0]) * k, s[1] + (s[3] - s[1]) * k,
          { color: i === hl ? C.amber : CUT, width: i === hl ? 3.6 : 2.8 });
      }
      g.text(`${n} 道 = ${q} 组 × 5 + ${r} 道`, BX + BW / 2, boneY[NB - 1] + BH / 2 + 16, { size: 12, color: C.amber, align: 'center', weight: 600 });

      // —— 一一对应连线
      if (hl >= 0) {
        const [sx, sy] = sheepXY(hl), [mx, my] = segMid(markSeg(hl));
        const fade = hl === hover ? 0.9 : 0.9 * (1 - clamp01((t - born[hl] - 0.6) / 1.0));
        g.line(sx, sy, mx, my, { color: C.amber, width: 1.6, dash: [5, 4], alpha: fade });
        g.text(`第 ${hl + 1} 只 ↔ 第 ${hl + 1} 道`, (sx + mx) / 2, (sy + my) / 2 - 8, { size: 11, color: C.amber, align: 'center', bg: C.panel, alpha: Math.max(0.15, fade) });
      }

      api.readout([
        { k: '羊', v: `${n} 只`, c: WOOL },
        { k: '刻痕', v: `${n} 道`, c: BONE },
        { k: '分组', v: `${q} 组 + ${r} 道`, c: C.amber },
        { k: '读数要数', v: `逐道 ${n} 次 → 按组 ${q + r} 次`, c: C.emerald }
      ]);

      if (n === 0) api.insight('在发明“数字”之前，牧人每放出一只羊，就在骨头或木棒上刻一道痕。<b>点击画布</b>或按「+1 只羊」开始。');
      else if (n === SHEEP_MAX) api.insight('骨头刻满了！要记更大的数，就得把“5 道一组”再成组地打包……这就走向了<b>进位制</b>——切换到「进位制」看看。', 'warn');
      else if (n === 10) api.insight('10 只羊 = 2 组 = 两只手的手指。人们普遍认为<b>十进制来自十根手指</b>（英语 digit 一词既指“手指”也指“数字”）。', 'good');
      else if (n === 5) api.insight('第 5 道刻痕<b>斜着划过</b>前 4 道，把它们捆成一组——从“一道一道地数”走向“一组一组地数”，这是抽象出数字的第一步。', 'good');
      else if (r === 0) api.insight(`正好 ${q} 组：读数只要数 ${q} 次再乘 5，不必逐道数 ${n} 次。分组让“读数”变快了。`, 'good');
      else if (n < 5) api.insight(`第 ${n} 只羊 ↔ 第 ${n} 道刻痕：这就是<b>一一对应</b>。牧人不需要会“数数”：傍晚羊回圈时每进来一只就摸过一道刻痕，羊和刻痕刚好对完，就说明一只都没丢。`);
      else api.insight(`共 ${n} 道 = ${q} 组 + ${r} 道，分组后只需数 ${q + r} 次。非洲出土的<b>伊尚戈骨</b>（约两万年前）上也刻有成组的刻痕——不过它们究竟是在计数、记月相还是别的，学者们至今仍有争议。`);

      if (n === 10) api.complete('ten');
    });
  }

  /* —— 进位制 */
  const BASES = [2, 5, 10, 12, 20, 60];
  const PLACE_COL = ['#38bdf8', '#34d399', '#fbbf24', '#fb7185', '#a78bfa', '#fb923c', '#2dd4bf', '#f472b6', '#a3e635'];
  function nDigits(N, b) { let m = 1, p = b; while (p <= N) { m++; p *= b; } return m; }
  function digitsOf(N, b, m) { const d = []; for (let k = 0; k < m; k++) { d.push(N % b); N = Math.floor(N / b); } return d; }
  function baseStr(N, b) {
    const d = digitsOf(N, b, nDigits(N, b)).reverse();
    return (b > 10 ? d.map(x => '[' + x + ']').join('') : d.join('')) + sub(b);
  }
  /** 一捆 b^k 个点排成 [行, 列] */
  function blockDims(b, k, tall) {
    if (k === 0) return [1, 1];
    if (k === 1) return b <= 12 ? [b, 1] : b === 20 ? [10, 2] : [10, 6];
    if (k % 2 === 0) { const s = Math.pow(b, k / 2); return [s, s]; }
    const lo = Math.pow(b, (k - 1) / 2), hi = Math.pow(b, (k + 1) / 2);
    return tall ? [hi, lo] : [lo, hi];
  }
  const BASE_NOTE = {
    2: '<b>二进制</b>只有 0、1 两个数字，正好对应电路的“关/开”，所以计算机内部都用它。位值依次是 1, 2, 4, 8, 16, …（每左移一位翻一倍）。',
    5: '<b>五进制</b>：满 5 进 1，就像数完一只手的五根手指，换下一只手。',
    10: '<b>十进制</b>：满 10 进 1，人们普遍认为它来自十根手指。我们太熟悉 “234 = 2×100 + 3×10 + 4” 了，反而忘了这是一项了不起的发明。',
    12: '<b>十二进制</b>：12 能被 2、3、4、6 整除，分东西特别方便——一打 = 12 个、一年 12 个月、钟面 12 小时都是它的影子。',
    20: '<b>二十进制</b>：手指加脚趾。玛雅人用它计数（历法计数中有一位改为满 18 进 1）；法语的 80 叫 quatre-vingts，字面就是“4 个 20”。',
    60: '<b>六十进制</b>：古巴比伦人使用。今天 1 小时 = 60 分、1 分 = 60 秒、圆周 = 360°（6×60），都是它的遗产。一种说法认为它来自用拇指点数另外四指的 12 个指节，再用另一只手的 5 根手指记录（12 × 5 = 60）。'
  };

  function countingBase(api) {
    const { g, C, W, H, store: S } = api;
    if (S.N == null) S.N = 234;
    if (S.b == null) S.b = 10;
    let t = 0, lastAct = '', prev = null, prevB = 0, hoverK = -1, plan = null, planKey = '', overT = -9;
    const flash = [];
    const sN = api.slider({ label: '数 N', min: 0, max: 400, step: 1, value: S.N, onInput: v => { S.N = v; lastAct = 'slide'; } });
    api.choice({ label: '进制 b', options: BASES.map(b => ({ value: b, label: String(b) })), value: S.b, onChange: v => { S.b = v; lastAct = 'base'; } });
    const setN = (v, act) => { S.N = api.clamp(v, 0, 400); sN.value = S.N; lastAct = act; };
    api.button('−1', () => setN(S.N - 1, 'dec'));
    api.button('+1', () => setN(S.N + 1, 'inc'), { primary: true });

    const geo = () => {
      const b = S.b, m = nDigits(400, b);
      const colW = Math.min(130, (W - 20) / m);
      const x0 = (W - colW * m) / 2;
      const box = Math.min(colW - 10, 48);
      const yBox = 42, yBlk0 = yBox + box + 12, yBlk1 = H - 50;
      return { b, m, colW, x0, box, yBox, yBlk0, yBlk1, colX: k => x0 + (m - 1 - k + 0.5) * colW };
    };

    function solve(G, d) {
      const regionH = G.yBlk1 - G.yBlk0;
      for (let p = 9; p >= 1; p -= 0.25) {
        const out = [];
        let ok = true;
        for (let k = 0; k < G.m && ok; k++) {
          if (!d[k]) { out.push(null); continue; }
          let best = null;
          for (const tall of [false, true]) {
            const [r, c] = blockDims(G.b, k, tall);
            const gp = Math.max(2, p * 1.2), bw = c * p, bh = r * p;
            if (bw > G.colW - 6) continue;
            const bpr = Math.max(1, Math.floor((G.colW - 6 + gp) / (bw + gp)));
            const h = Math.ceil(d[k] / bpr) * (bh + gp) - gp;
            if (h <= regionH && (!best || h < best.h)) best = { r, c, bw, bh, gp, bpr, h };
          }
          if (!best) ok = false; else out.push(best);
        }
        if (ok) return { p, cols: out };
      }
      return null;
    }

    function drawBlock(x, y, r, c, p, col) {
      const ctx = g.ctx;
      ctx.save();
      if (p >= 2.4) {
        ctx.fillStyle = col;
        const s = p * 0.72, o = p * 0.14;
        for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) ctx.fillRect(x + j * p + o, y + i * p + o, s, s);
      } else {
        ctx.fillStyle = api.alpha(col, 0.6);
        ctx.fillRect(x, y, c * p, r * p);
      }
      if (r * c > 1) { ctx.strokeStyle = api.alpha(col, 0.7); ctx.lineWidth = 1; ctx.strokeRect(x - 1, y - 1, c * p + 2, r * p + 2); }
      ctx.restore();
    }

    api.pointer({
      move(p) {
        const G = geo();
        hoverK = -1;
        if (p.y >= G.yBox - 4 && p.y <= G.yBox + G.box + 4) {
          const i = Math.floor((p.x - G.x0) / G.colW);
          if (i >= 0 && i < G.m) hoverK = G.m - 1 - i;
        }
        api.setCursor(hoverK >= 0 ? 'pointer' : 'default');
      },
      down(p) {
        this.move(p);
        if (hoverK < 0) return;
        const pv = Math.pow(S.b, hoverK);
        if (S.N + pv <= 400) setN(S.N + pv, 'click'); else overT = t;
      },
      leave() { hoverK = -1; }
    });

    api.frame(dt => {
      t += dt;
      const G = geo(), b = G.b, N = S.N, m = G.m;
      const d = digitsOf(N, b, m);
      const top = nDigits(N, b) - 1;
      if (prev && prevB === b) d.forEach((x, k) => { if (x !== prev[k]) flash[k] = t; });
      if (prevB !== b) flash.length = 0;
      prev = d.slice(); prevB = b;
      const key = N + '|' + b;
      if (key !== planKey) { plan = solve(G, d); planKey = key; }

      g.clear();
      for (let k = 0; k < m; k++) {
        const cx = G.colX(k), col = PLACE_COL[k], lead = k > top;
        const pv = Math.pow(b, k);
        const small = G.colW < 46;
        // 位值
        g.text(`${b}${sup(k)}`, cx, 13, { size: small ? 11 : 13, color: lead ? C.dim : col, align: 'center', weight: 700 });
        g.text(`=${pv}`, cx, 29, { size: 10, color: C.dim, align: 'center', mono: true });
        // 数字方框
        const fl = clamp01(1 - (t - (flash[k] ?? -9)) / 0.7);
        g.rect(cx - G.box / 2, G.yBox, G.box, G.box, {
          fill: api.alpha(col, lead ? 0.04 : 0.12 + 0.35 * fl), stroke: lead ? C.faint : col,
          width: k === hoverK ? 3 : 2, radius: 8
        });
        g.text(String(d[k]), cx, G.yBox + G.box / 2 + 1, {
          size: Math.min(26, G.box * (d[k] >= 10 ? 0.46 : 0.58)), weight: 800, mono: true,
          color: lead ? C.faint : '#f8fafc', align: 'center'
        });
        if (k === hoverK) g.text(`+${pv}`, cx, G.yBox + G.box + 2, { size: 10, color: col, align: 'center', bg: C.panel, baseline: 'top' });
        // 捆
        const P = plan && plan.cols[k];
        if (P && d[k]) {
          const rowW = Math.min(d[k], P.bpr) * (P.bw + P.gp) - P.gp;
          for (let j = 0; j < d[k]; j++) {
            const rr = Math.floor(j / P.bpr), cc = j % P.bpr;
            drawBlock(cx - rowW / 2 + cc * (P.bw + P.gp), G.yBlk0 + rr * (P.bh + P.gp), P.r, P.c, plan.p, col);
          }
        } else if (d[k]) {
          g.text(`${d[k]} 捆`, cx, (G.yBlk0 + G.yBlk1) / 2, { size: 11, color: col, align: 'center' });
        }
        // 小计
        const s1 = `${d[k]}×${pv}`;
        const subTxt = g.measure(s1, { size: 10, mono: true }) <= G.colW - 4 ? s1 : String(d[k] * pv);
        g.text(subTxt, cx, H - 36, { size: 10, mono: true, color: lead ? C.faint : col, align: 'center' });
      }
      // 展开式
      const term = (k, compact) => {
        const dk = d[k];
        if (k === 0) return String(dk);
        const pw = k === 1 ? String(b) : `${b}${sup(k)}`;
        return compact && dk === 1 ? pw : `${dk}×${pw}`;
      };
      let ks = [];
      for (let k = top; k >= 0; k--) ks.push(k);
      let exp = `${N} = ` + ks.map(k => term(k, false)).join(' + ');
      let fs = 12;
      if (g.measure(exp, { size: fs, mono: true }) > W - 16) {
        const nz = ks.filter(k => d[k]);
        exp = `${N} = ` + (nz.length ? nz.map(k => term(k, true)).join(' + ') : '0');
        if (g.measure(exp, { size: fs, mono: true }) > W - 16) fs = 10;
      }
      g.text(exp, W / 2, H - 14, { size: fs, mono: true, color: C.text, align: 'center', weight: 600 });
      if (t - overT < 1.2) g.text(`超过 400 了`, W / 2, G.yBlk0 + 10, { size: 12, color: C.rose, align: 'center', bg: C.panel });

      const bs = baseStr(N, b);
      api.readout([
        { k: 'N（十进制）', v: String(N), c: C.text },
        { k: `${b} 进制写法`, v: bs, c: C.amber },
        { k: '位数', v: String(top + 1), c: C.sky },
        { k: '最高位的位值', v: `${b}${sup(top)} = ${Math.pow(b, top)}`, c: PLACE_COL[top] }
      ]);

      let pw = 1; while (pw < N) pw *= b;
      const isPow = N >= b && pw === N;
      const trailing = (() => { let c = 0; for (let k = 0; k < m && d[k] === 0 && N > 0; k++) c++; return c; })();
      if (b === 60 && N === 60) api.insight('第一次进位：<b>60 = [1][0]₆₀</b>——满 60 就在左边一位记 1，右边归 0。正如 60 秒 = 1 分钟、60 分钟 = 1 小时：巴比伦的六十进制至今活在钟表里。', 'good');
      else if (b === 2 && N === 16) api.insight('<b>16 = 2⁴ = 10000₂</b>：1 后面跟 4 个 0。在二进制里，2 的幂都长这样，就像十进制里的 10、100、1000。', 'good');
      else if (b === 5 && N === 23) api.insight('<b>23 = 4×5 + 3 = 43₅</b>：4 只完整的“手”（每只 5 根手指）再加 3 根手指。同一个数，换一种“打包”方式就换一种写法。', 'good');
      else if (isPow) api.insight(`${N} = ${b}${sup(top)}：在 ${b} 进制里写作 1 后面跟 ${top} 个 0。每一位的位值都是右边一位的 ${b} 倍——左移一位 = 乘以 ${b}。`, 'good');
      else if (lastAct === 'inc' && trailing > 0) api.insight(`<b>进位！</b>最右边一位满 ${b} 了，归 0 并向左边进 1${trailing > 1 ? `，而且连续进了 ${trailing} 位` : ''}。这就是“满 ${b} 进 1”——${b} 个一捆，捆满就换成左边一位的一个。`, 'good');
      else api.insight(BASE_NOTE[b] + ` 现在：${exp}。`);

      if (b === 2 && N === 16) api.complete('bin16');
      if (b === 60 && N === 60) api.complete('carry60');
      if (b === 5 && N === 23) api.complete('b5_23');
    });
  }

  defineLab('counting', {
    title: '刻痕与进位制',
    intro: '在发明数字之前，人们靠<b>一一对应</b>来“数”：每有一只羊就刻一道痕，羊和刻痕一样多，就说明一只都没丢。后来刻痕被<b>分组</b>，分组再发展成<b>进位制</b>：满 b 个就捆成一捆、进到左边一位——我们的十进制只是 b = 10 的一种选择。',
    modes: [
      { id: 'tally', label: '刻痕计数' },
      { id: 'base', label: '进位制' }
    ],
    steps: {
      tally: [
        '<b>点击画布</b>或按「+1 只羊」：左边多一只羊，右边骨头上多一道刻痕',
        '把鼠标移到任意一只羊或一道刻痕上，<b style="color:#fbbf24">黄色虚线</b>会连出它的“搭档”',
        '每到第 5 道，刻痕会斜着划过前 4 道——观察读数里“逐道数”和“按组数”的次数差'
      ],
      base: [
        '拖动滑块改变 N，点按钮切换进制 b（2、5、10、12、20、60）',
        '每一列是一位：上方是位值 b^k，方框里是这一位的数字，下面画出对应的“捆”',
        '<b>点击某一位的方框</b> = 加上一个 b^k；连续按「+1」观察“满 b 进 1”'
      ]
    },
    missions: [
      { id: 'ten', text: '在「刻痕计数」中数到 10 只羊，看刻痕怎样 5 道一组' },
      { id: 'bin16', text: '在「进位制」中把 16 写成二进制（应为 10000₂）' },
      { id: 'carry60', text: '在 60 进制下找到第一次进位的数（写成 [1][0]₆₀）' },
      { id: 'b5_23', text: '用 5 进制表示 23（应为 43₅）' }
    ],
    setup(api) {
      if (api.mode === 'base') return countingBase(api);
      return countingTally(api);
    }
  });

  /* ================================================================
   * 2. ancient_math —— 古代文明数学演进
   * ================================================================ */
  const ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  const romanTokens = n => { const out = []; for (const [v, s] of ROMAN) while (n >= v) { out.push(s); n -= v; } return out; };
  const base60 = N => { const ds = []; let n = N; do { ds.unshift(n % 60); n = Math.floor(n / 60); } while (n > 0); return ds; };

  // —— 古埃及象形数字（x 为中心，yb 为底线，s 为高度）
  function eStroke(g, x, yb, s, col) { g.line(x, yb, x, yb - s * 0.9, { color: col, width: Math.max(2, s * 0.11) }); }
  function eHeel(g, x, yb, s, col) {
    const ctx = g.ctx, r = s * 0.28;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, s * 0.1); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - r, yb); ctx.lineTo(x - r, yb - s * 0.6); ctx.arc(x, yb - s * 0.6, r, Math.PI, 0); ctx.lineTo(x + r, yb);
    ctx.stroke(); ctx.restore();
  }
  function eCoil(g, x, yb, s, col) {
    const ctx = g.ctx, cy = yb - s * 0.52, R = s * 0.34;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.6, s * 0.08); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    const n = 44, turns = 2.25;
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = u * turns * Math.PI * 2, r = R * (0.12 + 0.88 * u);
      const px = x + r * Math.cos(a), py = cy + r * Math.sin(a);
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.quadraticCurveTo(x + R * 0.1, cy + R * 1.2, x + R * 0.35, yb);
    ctx.stroke(); ctx.restore();
  }
  function eLotus(g, x, yb, s, col) {
    const ctx = g.ctx;
    ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(1.6, s * 0.08); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, yb); ctx.quadraticCurveTo(x - s * 0.1, yb - s * 0.3, x, yb - s * 0.56); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, yb - s * 0.08);
    ctx.quadraticCurveTo(x + s * 0.3, yb - s * 0.04, x + s * 0.34, yb - s * 0.32);
    ctx.quadraticCurveTo(x + s * 0.1, yb - s * 0.3, x, yb - s * 0.08); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, yb - s * 0.55);
    ctx.quadraticCurveTo(x - s * 0.3, yb - s * 0.62, x - s * 0.27, yb - s * 0.92);
    ctx.quadraticCurveTo(x - s * 0.08, yb - s * 0.76, x, yb - s);
    ctx.quadraticCurveTo(x + s * 0.08, yb - s * 0.76, x + s * 0.27, yb - s * 0.92);
    ctx.quadraticCurveTo(x + s * 0.3, yb - s * 0.62, x, yb - s * 0.55);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function drawEgypt(g, N, x0, w, yT, h, col) {
    const cnt = [Math.floor(N / 1000), Math.floor(N / 100) % 10, Math.floor(N / 10) % 10, N % 10];
    const kinds = [{ w: 0.76, f: eLotus }, { w: 0.8, f: eCoil }, { w: 0.72, f: eHeel }, { w: 0.3, f: eStroke }];
    const cl = [];
    cnt.forEach((n, i) => { if (n) { const rows = n <= 4 ? 1 : 2; cl.push({ n, rows, cols: Math.ceil(n / rows), k: kinds[i] }); } });
    const IN = 0.14, BT = 0.55;
    const unit = cl.reduce((a, c) => a + c.cols * c.k.w + (c.cols - 1) * IN, 0) + Math.max(0, cl.length - 1) * BT;
    let s = Math.min(h / 2.15, 26);
    if (unit * s > w) s = w / unit;
    let x = x0;
    cl.forEach(c => {
      const blockTop = yT + (h - (c.rows === 2 ? 2.15 : 1) * s) / 2;
      for (let j = 0; j < c.n; j++) {
        const row = c.rows === 1 || j < c.cols ? 0 : 1;
        const inRow = row === 0 ? Math.min(c.cols, c.n) : c.n - c.cols;
        const ci = row === 0 ? j : j - c.cols;
        const off = (c.cols - inRow) / 2;
        const gx = x + (ci + off) * (c.k.w + IN) * s + c.k.w * s / 2;
        const yb = blockTop + s + row * 1.15 * s;
        c.k.f(g, gx, yb, s, col);
      }
      x += (c.cols * c.k.w + (c.cols - 1) * IN + BT) * s;
    });
  }

  // —— 古巴比伦楔形数字
  function wedge(g, cx, ty, s, col) {
    const ctx = g.ctx;
    ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - s * 0.17, ty); ctx.lineTo(cx + s * 0.17, ty); ctx.lineTo(cx, ty + s * 0.3); ctx.closePath(); ctx.fill();
    ctx.lineWidth = Math.max(1.5, s * 0.07);
    ctx.beginPath(); ctx.moveTo(cx, ty + s * 0.15); ctx.lineTo(cx, ty + s * 0.75); ctx.stroke();
    ctx.restore();
  }
  function chevron(g, cx, cy, s, col) {
    const ctx = g.ctx;
    ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, s * 0.07); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + s * 0.2, cy - s * 0.24); ctx.lineTo(cx - s * 0.2, cy); ctx.lineTo(cx + s * 0.2, cy + s * 0.24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - s * 0.2, cy); ctx.lineTo(cx - s * 0.02, cy - s * 0.1); ctx.lineTo(cx - s * 0.02, cy + s * 0.1); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawBabylon(g, C, N, x0, w, yT, h, col) {
    const ds = base60(N);
    const gwid = d => { if (!d) return 0.9; const tt = Math.floor(d / 10), u = d % 10; return Math.min(3, tt) * 0.5 + Math.min(3, u) * 0.42 + (tt && u ? 0.12 : 0); };
    const BT = 0.9;
    const unit = ds.reduce((a, d) => a + gwid(d), 0) + (ds.length - 1) * BT;
    let s = Math.min(h / 1.95, 28);
    if (unit * s > w) s = w / unit;
    let x = x0;
    const cy = yT + h / 2;
    ds.forEach(d => {
      const gwd = gwid(d) * s;
      if (!d) {
        g.rect(x + 0.04 * s, yT + h * 0.16, gwd - 0.08 * s, h * 0.68, { stroke: C.dim, width: 1.2, dash: [3, 3], radius: 4 });
        g.text('空', x + gwd / 2, cy, { size: 10, color: C.dim, align: 'center' });
      } else {
        const tt = Math.floor(d / 10), u = d % 10;
        let xx = x;
        if (tt) {
          const hT = (tt > 3 ? 1 : 0) * 0.55 * s;
          for (let j = 0; j < tt; j++) {
            const r = j < 3 ? 0 : 1, c = j < 3 ? j : j - 3;
            chevron(g, xx + (c + 0.5) * 0.5 * s, cy - hT / 2 + r * 0.55 * s, s, col);
          }
          xx += Math.min(3, tt) * 0.5 * s + (u ? 0.12 * s : 0);
        }
        if (u) {
          const rowsU = Math.ceil(u / 3);
          const hU = (rowsU - 1) * 0.6 * s + 0.75 * s;
          for (let j = 0; j < u; j++) wedge(g, xx + (j % 3 + 0.5) * 0.42 * s, cy - hU / 2 + Math.floor(j / 3) * 0.6 * s, s, col);
        }
      }
      x += gwd + BT * s;
    });
    return ds;
  }

  // —— 中国算筹：纵式（个、百位）与横式（十、千位）
  function rodDigit(g, cx, top, Gh, n, vertical, col) {
    const o = { color: col, width: Math.max(2.2, Gh * 0.085) };
    const sp = Gh * 0.22;
    if (vertical) {
      if (n <= 5) {
        for (let i = 0; i < n; i++) { const x = cx + (i - (n - 1) / 2) * sp; g.line(x, top, x, top + Gh, o); }
      } else {
        const v = n - 5, half = Math.max(Gh * 0.34, (v - 1) * sp / 2 + sp * 0.5);
        g.line(cx - half, top, cx + half, top, o);                    // 上面一横 = 5
        for (let i = 0; i < v; i++) { const x = cx + (i - (v - 1) / 2) * sp; g.line(x, top, x, top + Gh, o); }
      }
    } else {
      const L = Gh * 0.42;
      if (n <= 5) {
        for (let i = 0; i < n; i++) { const y = top + Gh / 2 + (i - (n - 1) / 2) * sp; g.line(cx - L, y, cx + L, y, o); }
      } else {
        const v = n - 5, yb = top + Gh;
        for (let i = 0; i < v; i++) { const y = yb - i * sp; g.line(cx - L, y, cx + L, y, o); }
        g.line(cx, yb - (v - 1) * sp, cx, top, o);                    // 上面一竖 = 5
      }
    }
  }
  const rodCount = d => (d <= 5 ? d : d - 4);
  function drawRods(g, C, N, x0, w, yT, h, col, labels) {
    const s10 = String(N), L = s10.length;
    let Gh = Math.min(h * (labels ? 0.66 : 0.8), 34);
    const unit = L + (L - 1) * 0.36;
    if (unit * Gh > w) Gh = w / unit;
    const top = yT + (h - Gh) / 2 - (labels ? 6 : 0);
    const POS = ['个', '十', '百', '千'];
    for (let i = 0; i < L; i++) {
      const k = L - 1 - i, d = +s10[i];
      const cx = x0 + (i * 1.36 + 0.5) * Gh;
      if (!d) {
        g.rect(cx - Gh * 0.45, top, Gh * 0.9, Gh, { stroke: C.dim, width: 1.2, dash: [3, 3], radius: 4 });
        g.text('空', cx, top + Gh / 2, { size: 10, color: C.dim, align: 'center' });
      } else rodDigit(g, cx, top, Gh, d, k % 2 === 0, col);
      if (labels) g.text(`${POS[k]}·${k % 2 ? '横' : '纵'}`, cx, top + Gh + 11, { size: 10, color: C.dim, align: 'center' });
    }
  }

  function drawRoman(g, C, N, x0, w, yT, h) {
    const toks = romanTokens(N), ctx = g.ctx;
    let size = Math.min(h * 0.62, 28);
    const font = sz => `600 ${sz}px 'Times New Roman',Georgia,serif`;
    ctx.save();
    ctx.font = font(size);
    const tw = ctx.measureText(toks.join('')).width + (toks.length - 1) * 2;
    if (tw > w) { size = Math.max(10, size * w / tw); ctx.font = font(size); }
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    let x = x0;
    const cy = yT + h / 2;
    toks.forEach(tk => {
      const tw2 = ctx.measureText(tk).width;
      ctx.fillStyle = tk.length === 2 ? C.rose : C.text;
      ctx.fillText(tk, x, cy);
      if (tk.length === 2) ctx.fillRect(x, cy + size * 0.5, tw2, 1.5);
      x += tw2 + 2;
    });
    ctx.restore();
    return toks;
  }

  function ancientNumerals(api) {
    const { g, C, W, H, store: S } = api;
    if (S.N == null) S.N = 365;
    const wide = W >= 520;
    const sN = api.slider({ label: 'N', min: 1, max: 3999, step: 1, value: S.N, onInput: v => { S.N = v; } });
    [105, 2025, 3888, 60].forEach(v => api.button(String(v), () => { S.N = v; sN.value = v; }));
    const ROWS = [
      { name: '古埃及', desc: wide ? '十进制 · 无位值' : '无位值', col: C.amber },
      { name: '古巴比伦', desc: wide ? '六十进制 · 位值' : '60进制位值', col: C.violet },
      { name: '中国算筹', desc: wide ? '十进制 · 位值' : '10进制位值', col: C.cyan },
      { name: '古罗马', desc: wide ? '加减规则 · 无 0' : '加减·无0', col: C.rose },
      { name: '印度–阿拉伯', desc: wide ? '十进制 · 位值 · 有 0' : '位值 + 0', col: C.emerald }
    ];
    const labelW = wide ? 112 : 72;
    const rowH = (H - 6) / 5;
    const gx0 = labelW + 8, gw = W - gx0 - 10;
    let digitBoxes = [];

    api.pointer({
      move(p) { api.setCursor(digitBoxes.some(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) ? 'pointer' : 'default'); },
      down(p) {
        const b = digitBoxes.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
        if (!b) return;
        const pk = Math.pow(10, b.k), d = Math.floor(S.N / pk) % 10;
        let v = S.N + (d === 9 ? -9 * pk : pk);
        if (v > 3999) v -= d * pk;
        S.N = api.clamp(v, 1, 3999);
        sN.value = S.N;
      }
    });

    api.frame(() => {
      const N = S.N;
      g.clear();
      let ds60 = [], toks = [];
      ROWS.forEach((R, i) => {
        const y0 = 3 + i * rowH;
        if (i) g.line(8, y0, W - 8, y0, { color: C.faint, width: 1 });
        g.text(R.name, 10, y0 + rowH * 0.38, { size: wide ? 13 : 11, weight: 700, color: R.col });
        g.text(R.desc, 10, y0 + rowH * 0.66, { size: 10, color: C.dim });
        const yT = y0 + 6, h = rowH - 12;
        if (i === 0) drawEgypt(g, N, gx0, gw, yT, h, R.col);
        else if (i === 1) ds60 = drawBabylon(g, C, N, gx0, gw, yT, h, R.col);
        else if (i === 2) drawRods(g, C, N, gx0, gw, yT, h, R.col, rowH >= 70);
        else if (i === 3) toks = drawRoman(g, C, N, gx0, gw, yT, h);
        else {
          const s10 = String(N), size = Math.min(h * 0.72, 34), pitch = size * 0.68;
          digitBoxes = [];
          for (let j = 0; j < s10.length; j++) {
            const x = gx0 + j * pitch, z = s10[j] === '0';
            g.text(s10[j], x + pitch / 2, yT + h / 2, { size, weight: 800, mono: true, color: z ? C.emerald : C.text, align: 'center' });
            if (z) g.line(x + pitch * 0.15, yT + h / 2 + size * 0.48, x + pitch * 0.85, yT + h / 2 + size * 0.48, { color: C.emerald, width: 2 });
            digitBoxes.push({ x, y: yT, w: pitch, h, k: s10.length - 1 - j });
          }
          if (wide) g.text('（点数字可 +1）', gx0 + s10.length * pitch + 10, yT + h / 2, { size: 10, color: C.dim });
        }
      });

      const s10 = String(N);
      const eg = s10.split('').reduce((a, c) => a + +c, 0);
      const bw = ds60.reduce((a, d) => a + Math.floor(d / 10) + d % 10, 0);
      const rc = s10.split('').reduce((a, c) => a + rodCount(+c), 0);
      const roman = toks.join('');
      api.readout([
        { k: 'N', v: s10, c: C.text },
        { k: '埃及', v: `${eg} 个符号`, c: C.amber },
        { k: '巴比伦', v: `${bw} 个楔`, c: C.violet },
        { k: '算筹', v: `${rc} 根`, c: C.cyan },
        { k: '罗马', v: `${roman.length} 个字母`, c: C.rose },
        { k: '印–阿', v: `${s10.length} 个数字`, c: C.emerald }
      ]);

      const midZero = /[1-9]0+[1-9]/.test(s10);
      const b60mid = ds60.length >= 3 && ds60.slice(1, -1).some(d => d === 0);
      const b60str = ds60.map(d => `[${d}]`).join('') + '₆₀';
      if (N === 60) api.insight('60 = [1][0]₆₀：在 60 进制里，60 就是“进了一位”。可古巴比伦人<b>没有 0</b>，末位的空位在泥板上根本看不出来——于是 60 写出来只是<b>一个竖楔，和 1 一模一样</b>！读的人只能靠上下文猜。后来（约公元前 300 年起）巴比伦人才用一个占位符号标出中间的空位。', 'warn');
      else if (N % 60 === 0) api.insight(`${N} = ${b60str}：末位是空的，泥板上它和 ${N / 60} 的写法完全一样——没有 0 的位值制会产生歧义。`, 'warn');
      else if (b60mid) api.insight(`${N} = ${b60str}：中间那一位是空的，只能靠“留得宽一点”来表示，抄写时稍不注意就会读错。`, 'warn');
      else if (midZero) api.insight(`${N} 中间有 0：埃及写法<b>不需要 0</b>（没有十位，就不画“脚跟骨”）；算筹只能<b>留一个空位</b>，空隙稍大或稍小，${N} 就可能被看成别的数；印度人发明了专门的符号 <b style="color:#34d399">0</b> 来占位，位置一目了然。这就是“位值制 + 0”的威力。`, 'good');
      else if (roman.length > 10) api.insight(`罗马数字要写 ${roman.length} 个字母！它没有位值，只能把 M、D、C、L、X、V、I 一个个堆起来（4、9、40… 用 <b style="color:#fb7185">IV、IX、XL</b> 这种减法规则）；也没有 0，列竖式计算极其麻烦。而印度–阿拉伯数字只要 ${s10.length} 个符号。`, 'warn');
      else if (/0$/.test(s10)) api.insight(`末尾的 0：算筹在末位留空几乎看不出来（${N} 和 ${s10.replace(/0+$/, '')} 只差在位置上）。后来（南宋）中国数学书里也开始用圆圈“〇”表示空位。`);
      else api.insight('<b style="color:#fbbf24">埃及</b>：每种符号的值固定（竖线 1、脚跟骨 10、卷绳 100、莲花 1000），全部加起来——放在哪都一样（无位值），所以要很多个。<b style="color:#a78bfa">巴比伦</b>、<b style="color:#22d3ee">算筹</b>、<b style="color:#34d399">印度–阿拉伯</b>都是<b>位值制</b>：同一个符号放在不同位置，大小不同。');

      if (roman.length > 10) api.complete('roman10');
      if (midZero) api.complete('gap');
      if (N === 60) api.complete('sixty');
    });
  }

  function ancientEgyptMul(api) {
    const { g, C, W, H, store: S } = api;
    if (S.a == null) { S.a = 21; S.b = 17; }
    if (S.manual == null) S.manual = false;
    if (!S.sel) S.sel = [];
    let t = 0, tStart = 0;
    const restart = () => { S.manual = false; tStart = t; };
    api.slider({ label: 'a', min: 1, max: 99, step: 1, value: S.a, onInput: v => { S.a = v; restart(); } });
    api.slider({ label: 'b', min: 1, max: 99, step: 1, value: S.b, onInput: v => { S.b = v; restart(); } });
    api.button('▶ 重新演示', restart, { primary: true });
    api.button('清空勾选', () => { S.manual = true; S.sel = []; });

    const wide = W >= 520;
    const xs = wide
      ? { chk: W * 0.14, L: W * 0.3, R: W * 0.52, bit: W * 0.76 }
      : { chk: 24, L: W * 0.28, R: W * 0.56, bit: W - 30 };
    let geo = null;

    api.pointer({
      move(p) { api.setCursor(geo && p.y >= geo.y0 && p.y < geo.y0 + geo.R * geo.rh ? 'pointer' : 'default'); },
      down(p) {
        if (!geo) return;
        const k = Math.floor((p.y - geo.y0) / geo.rh);
        if (k < 0 || k >= geo.R || p.y < geo.y0) return;
        if (!S.manual) { S.sel = geo.cur.slice(); S.manual = true; }
        S.sel[k] = !S.sel[k];
      }
    });

    api.frame(dt => {
      t += dt;
      const a = S.a, b = S.b;
      let R = 1; while (Math.pow(2, R) <= a) R++;
      const el = t - tStart;
      const shown = S.manual ? R : Math.min(R, Math.floor(el / 0.4) + 1);
      let cur = [], remain = a, steps = 0;
      if (S.manual) {
        for (let k = 0; k < R; k++) cur[k] = !!S.sel[k];
      } else {
        const el2 = el - R * 0.4 - 0.2;
        steps = el2 < 0 ? 0 : Math.min(R, Math.floor(el2 / 0.55) + 1);
        for (let k = R - 1; k >= R - steps; k--) { const p = Math.pow(2, k); if (remain >= p) { cur[k] = true; remain -= p; } }
      }
      const rh = Math.min(30, (H - 34 - 88) / R), y0 = 34;
      geo = { y0, rh, R, cur };
      g.clear();
      g.text('左列：从 1 开始加倍', xs.L, 14, { size: wide ? 12 : 10, color: C.sky, align: 'center', weight: 700 });
      g.text(`右列：从 ${b} 开始加倍`, xs.R, 14, { size: wide ? 12 : 10, color: C.rose, align: 'center', weight: 700 });
      g.text(wide ? `${a} 的二进制位` : '二进制', xs.bit, 14, { size: wide ? 12 : 10, color: C.amber, align: 'center', weight: 700 });
      let L = 0, Rs = 0;
      const lt = [], rt = [];
      for (let k = 0; k < R; k++) {
        const y = y0 + (k + 0.5) * rh;
        if (k >= shown) continue;
        const appear = S.manual ? 1 : easeOut((el - k * 0.4) / 0.3);
        const on = !!cur[k];
        if (on) { L += Math.pow(2, k); Rs += b * Math.pow(2, k); lt.push(Math.pow(2, k)); rt.push(b * Math.pow(2, k)); }
        if (on) g.rect(8, y - rh / 2 + 2, W - 16, rh - 4, { fill: api.alpha(C.amber, 0.14), radius: 6 });
        if (on) g.line(xs.chk - 7, y - 8, xs.chk + 7, y + 8, { color: C.amber, width: 3 });
        else g.circle(xs.chk, y, 5, { stroke: C.faint, width: 1.4 });
        const sz = Math.min(16, rh * 0.6);
        g.text(String(Math.pow(2, k)), xs.L, y, { size: sz, mono: true, weight: 700, color: C.sky, align: 'center', alpha: appear });
        g.text(String(b * Math.pow(2, k)), xs.R, y, { size: sz, mono: true, weight: 700, color: C.rose, align: 'center', alpha: appear });
        if (k > 0 && !S.manual && el - k * 0.4 < 0.45) g.text('×2', (xs.L + xs.R) / 2, y - rh / 2, { size: 10, color: C.dim, align: 'center' });
        const bit = (a >> k) & 1;
        g.text(String(bit), xs.bit, y, { size: sz, mono: true, weight: 800, color: bit ? C.amber : C.faint, align: 'center', alpha: appear });
      }
      const ySum = y0 + R * rh + 6;
      g.line(12, ySum, W - 12, ySum, { color: C.faint });
      g.text('合计', xs.chk, ySum + 14, { size: 11, color: C.muted, align: 'center' });
      g.text(String(L), xs.L, ySum + 14, { size: 15, mono: true, weight: 800, color: L === a ? C.emerald : C.sky, align: 'center' });
      g.text(String(Rs), xs.R, ySum + 14, { size: 15, mono: true, weight: 800, color: L === a ? C.emerald : C.rose, align: 'center' });
      const bin = a.toString(2);
      const line1 = `${a} = ${lt.length ? lt.slice().reverse().join(' + ') : '…'}   二进制 ${bin}₂`;
      const line2 = `${a} × ${b} = ${rt.length ? rt.slice().reverse().join(' + ') : '…'} = ${Rs}`;
      const fit = s => { let z = 12; while (z > 10 && g.measure(s, { size: z, mono: true }) > W - 16) z--; return z; };
      g.text(line1, W / 2, ySum + 38, { size: fit(line1), mono: true, color: C.amber, align: 'center' });
      g.text(line2, W / 2, ySum + 58, { size: fit(line2), mono: true, color: L === a ? C.emerald : C.muted, align: 'center' });

      api.readout([
        { k: 'a', v: String(a), c: C.sky },
        { k: 'b', v: String(b), c: C.rose },
        { k: '勾选行左列之和', v: String(L), c: C.sky },
        { k: '勾选行右列之和', v: String(Rs), c: C.rose },
        { k: 'a × b', v: String(a * b), c: C.emerald }
      ]);
      if (!S.manual && shown < R) api.insight('第一步只做<b>加倍</b>：左列 1, 2, 4, 8, …，右列 b, 2b, 4b, …（每一行都是上一行自己加自己）。古埃及书吏不需要背乘法表。');
      else if (!S.manual && steps < R) api.insight(`第二步从最大的一行往上挑：放得下就勾上（打一道斜杠），还剩 <b>${remain}</b>。`);
      else if (L === a) api.insight(`勾选行的左列加起来正好是 a = ${lt.slice().reverse().join(' + ')} = ${a}，而右列每一行都是左列 × ${b}，所以右列之和就是 <b>${a} × ${b} = ${Rs}</b>。被勾的行正好是 ${a} 的二进制 <b>${bin}₂</b> 中的 1——约 3500 多年前《莱因德纸草书》里的乘法，其实就是二进制！`, 'good');
      else if (L > a) api.insight(`勾多了：左列之和 ${L} > ${a}。去掉一些行再试。`, 'warn');
      else api.insight(`左列之和 ${L}，还差 ${a - L}。点击表格中的行来勾选/取消，直到左列之和恰好等于 ${a}。`);

      if (a === 13 && b === 24 && L === 13) api.complete('egypt13');
    });
  }

  defineLab('ancient_math', {
    title: '五种文明的数字',
    intro: '同一个数，不同文明写法不同。最关键的区别是<b>位值制</b>：符号的大小取决于它所在的位置（222 里的三个 2 分别是 200、20、2）。印度人再加上一个专门表示“这一位是空的”的符号 <b>0</b>，就得到了今天全世界通用的 0–9 十个数字。',
    modes: [
      { id: 'numerals', label: '同一个数，五种写法' },
      { id: 'egypt', label: '埃及倍乘法' }
    ],
    steps: {
      numerals: [
        '拖动滑块或点预设按钮（105、2025、3888、60）改变 N',
        '对比五行：哪些靠<b>堆符号</b>（无位值），哪些靠<b>位置</b>（位值制）？虚线框“空”表示该位为 0 时只能留空',
        '点最下面一行的<b style="color:#34d399">某个数字</b>可让它 +1；看读数里各系统要用多少个符号'
      ],
      egypt: [
        '调 a、b：左列 <b style="color:#38bdf8">1, 2, 4, 8…</b>，右列 <b style="color:#fb7185">b, 2b, 4b…</b> 逐行加倍',
        '书吏挑出左列加起来等于 a 的行（打斜杠）；<b>点击表格的行</b>可自己勾选或取消',
        '把勾选行的右列加起来就是 a × b；对照最右列的<b style="color:#fbbf24">二进制位</b>'
      ]
    },
    missions: [
      { id: 'roman10', text: '找一个罗马数字超过 10 个字母的数' },
      { id: 'gap', text: '找一个中间带 0 的数（如 105），看算筹如何“留空”、印度–阿拉伯数字如何用 0 占位' },
      { id: 'sixty', text: '把 N 调到 60，看巴比伦 60 进制的进位（以及它为什么和 1 长得一样）' },
      { id: 'egypt13', text: '在「埃及倍乘法」中算 13 × 24，发现被勾的行对应 13 的二进制 1101' }
    ],
    setup(api) {
      if (api.mode === 'egypt') return ancientEgyptMul(api);
      return ancientNumerals(api);
    }
  });

  /* ================================================================
   * 3. logic —— 数理逻辑与哥德尔不完备定理
   * ================================================================ */
  const OPS = {
    and: { sym: '∧', name: '且', f: (p, q) => p && q, P: '带了身份证', Q: '买了机票', out: '能登机' },
    or: { sym: '∨', name: '或', f: (p, q) => p || q, P: '有现金', Q: '能手机支付', out: '能付款' },
    not: { sym: '¬', name: '非', f: p => !p, P: '下雨', Q: '', out: '没下雨', unary: true },
    imp: { sym: '→', name: '若…则', f: (p, q) => !p || q, P: '下雨', Q: '地湿', out: '“下雨⇒地湿”成立' },
    iff: { sym: '↔', name: '当且仅当', f: (p, q) => p === q, P: '开关打开', Q: '灯亮', out: '“开关开⇔灯亮”成立' },
    xor: { sym: '⊕', name: '异或', f: (p, q) => p !== q, P: '楼下开关向上', Q: '楼上开关向上', out: '楼梯灯亮' }
  };
  const OP_KEYS = ['and', 'or', 'not', 'imp', 'iff', 'xor'];
  const opExpr = k => (OPS[k].unary ? '¬P' : `P ${OPS[k].sym} Q`);
  const TF = v => (v ? '真' : '假');

  function explainOp(k, P, Q, out) {
    switch (k) {
      case 'and':
        return out ? ['两个条件<b>都</b>成立（带了身份证<b>且</b>买了机票），P ∧ Q 才为真：能登机。4 种组合里只有这 1 种为真。', 'good']
          : [`P ∧ Q 要求<b>两个都真</b>。现在${!P && !Q ? ' P、Q 都' : !P ? ' P ' : ' Q '}为假，所以结果为假：不能登机。`, 'info'];
      case 'or':
        return out ? [P && Q ? '两个都真也算真：数学里的“或”是<b>可兼的</b>（至少一个为真即可）。日常“要么…要么…”的意思其实是另一种运算——异或 ⊕。' : '只要<b>至少一个</b>为真，P ∨ Q 就为真：有一种付款方式就能付款。', 'good']
          : ['P、Q <b>都假</b>时，P ∨ Q 才为假——这是 4 种组合里唯一为假的一种。', 'info'];
      case 'not':
        return [`¬ 把真假翻转：P 为${TF(P)}，¬P 就为${TF(!P)}。否定两次又回到原样：¬¬P = P。`, 'info'];
      case 'imp':
        if (P && !Q) return ['下雨了，地却没湿——承诺被打破，“如果下雨，那么地会湿”这句话就是<b>假</b>的。这是 P → Q <b>唯一为假</b>的情况。', 'warn'];
        if (P) return ['下雨了，地也湿了——承诺兑现，P → Q 为真。', 'good'];
        return ['没下雨（P 为假）时，“如果下雨，地会湿”这句话<b>并没有被违反</b>——它没说不下雨时会怎样，没说谎，所以约定整句为<b>真</b>，不管地湿不湿。也因此 P → Q 与 ¬P ∨ Q 永远同真同假。', 'info'];
      case 'iff':
        return out ? ['P、Q <b>同真或同假</b>，P ↔ Q 为真：开关开着灯就亮，关着灯就灭。数学定义里的“当且仅当”就是两个方向的 → 同时成立。', 'good']
          : ['一真一假，P ↔ Q 为假：开关和灯“对不上”了（比如灯泡坏了）。', 'warn'];
      default:
        return [(out ? '恰好<b>一个</b>开关向上，灯亮。' : (P ? '两个开关都向上，灯灭。' : '两个开关都向下，灯灭。')) +
          ' 这正是楼梯的双控灯：<b>拨动任意一个开关，灯都会翻转</b>。P ⊕ Q 恰好是 P ↔ Q 的否定。', out ? 'good' : 'info'];
    }
  }

  function logicGates(api) {
    const { g, C, W, H, store: S } = api;
    if (S.P == null) { S.P = true; S.Q = false; }
    if (!S.op) S.op = 'and';
    if (!S.vis) S.vis = {};
    const wide = W >= 520;
    api.choice({ label: '运算', options: OP_KEYS.map(k => ({ value: k, label: `${OPS[k].sym} ${OPS[k].name}` })), value: S.op, onChange: v => { S.op = v; } });
    api.button('切换 P', () => { S.P = !S.P; });
    api.button('切换 Q', () => { S.Q = !S.Q; });
    const note = api.note('');
    let lastNote = '';
    const PC = C.sky, QC = C.violet, OC = C.amber;

    const CR = wide ? { x: 0, y: 0, w: W * 0.58, h: H } : { x: 0, y: 0, w: W, h: H * 0.54 };
    const TR = wide ? { x: W * 0.6, y: 22, w: W * 0.4 - 14, h: H - 44 } : { x: 10, y: H * 0.56, w: W - 20, h: H * 0.44 - 6 };
    const sw = 52, sh = 26;
    const swP = { x: CR.x + 16, y: CR.y + CR.h * 0.32 - sh / 2 }, swQ = { x: CR.x + 16, y: CR.y + CR.h * 0.72 - sh / 2 };
    const box = { x: CR.x + CR.w * 0.52, y: CR.y + CR.h * 0.52, w: Math.min(96, CR.w * 0.26), h: Math.min(70, CR.h * 0.36) };
    const lamp = { x: CR.x + CR.w * 0.85, y: box.y, r: wide ? 20 : 16 };
    const rh = Math.min(30, TR.h / 5.2);
    const inRect = (p, r, m = 4) => p.x >= r.x - m && p.x <= r.x + sw + m && p.y >= r.y - m && p.y <= r.y + sh + m;
    const rowHit = p => {
      if (p.x < TR.x || p.x > TR.x + TR.w) return -1;
      const i = Math.floor((p.y - TR.y) / rh) - 1;
      const nRows = OPS[S.op].unary ? 2 : 4;
      return i >= 0 && i < nRows ? i : -1;
    };

    api.pointer({
      move(p) { api.setCursor(inRect(p, swP) || (!OPS[S.op].unary && inRect(p, swQ)) || rowHit(p) >= 0 ? 'pointer' : 'default'); },
      down(p) {
        if (inRect(p, swP)) S.P = !S.P;
        else if (!OPS[S.op].unary && inRect(p, swQ)) S.Q = !S.Q;
        else {
          const i = rowHit(p);
          if (i < 0) return;
          if (OPS[S.op].unary) S.P = i === 0;
          else { S.P = i < 2; S.Q = i % 2 === 0; }
        }
      }
    });

    function drawSwitch(r, on, col, name, label, faded) {
      const a = faded ? 0.3 : 1;
      g.text(`${name}：${label}`, r.x, r.y - 11, { size: 11, color: col, weight: 700, alpha: a });
      g.rect(r.x, r.y, sw, sh, { fill: on ? api.alpha(col, 0.85) : '#1e293b', stroke: on ? col : C.dim, width: 1.5, radius: sh / 2, alpha: a });
      g.circle(r.x + (on ? sw - sh / 2 : sh / 2), r.y + sh / 2, sh / 2 - 3, { fill: '#f8fafc', alpha: a });
      g.text(TF(on), r.x + (on ? (sw - sh) / 2 + 2 : sw - (sw - sh) / 2 - 2), r.y + sh / 2 + 1, { size: 11, weight: 800, color: on ? '#0b1220' : C.muted, align: 'center', alpha: a });
    }

    api.frame(() => {
      const k = S.op, op = OPS[k], P = S.P, Q = S.Q;
      const out = op.unary ? op.f(P) : op.f(P, Q);
      const rows = op.unary ? [[true], [false]] : [[true, true], [true, false], [false, true], [false, false]];
      const ri = op.unary ? (P ? 0 : 1) : (P ? 0 : 2) + (Q ? 0 : 1);
      (S.vis[k] = S.vis[k] || [])[ri] = true;
      const nt = op.unary ? `例：P =「${op.P}」，¬P =「${op.out}」` : `例：P =「${op.P}」，Q =「${op.Q}」，${opExpr(k)} =「${op.out}」`;
      if (nt !== lastNote) { note.html = nt; lastNote = nt; }
      g.clear();

      // —— 电路
      const bl = box.x - box.w / 2;
      const wire = (x1, y1, x2, y2, on, col, faded) => {
        const mx = (x1 + x2) / 2;
        const o = { color: on ? col : C.faint, width: on ? 3 : 2, alpha: faded ? 0.3 : 1 };
        g.line(x1, y1, mx, y1, o); g.line(mx, y1, mx, y2, o); g.line(mx, y2, x2, y2, o);
      };
      wire(swP.x + sw, swP.y + sh / 2, bl, op.unary ? box.y : box.y - 14, P, PC, false);
      if (!op.unary) wire(swQ.x + sw, swQ.y + sh / 2, bl, box.y + 14, Q, QC, false);
      drawSwitch(swP, P, PC, 'P', op.P, false);
      drawSwitch(swQ, Q, QC, 'Q', op.unary ? '（不用）' : op.Q, op.unary);
      g.rect(bl, box.y - box.h / 2, box.w, box.h, { fill: C.panel, stroke: C.muted, width: 2, radius: 12 });
      g.text(op.sym, box.x, box.y - 8, { size: 28, weight: 800, color: '#f8fafc', align: 'center' });
      g.text(op.name, box.x, box.y + box.h / 2 - 12, { size: 11, color: C.muted, align: 'center' });
      g.line(box.x + box.w / 2, box.y, lamp.x - lamp.r, lamp.y, { color: out ? OC : C.faint, width: out ? 3 : 2 });
      if (out) {
        g.circle(lamp.x, lamp.y, lamp.r * 2.1, { fill: api.alpha(OC, 0.1) });
        g.circle(lamp.x, lamp.y, lamp.r * 1.5, { fill: api.alpha(OC, 0.2) });
      }
      g.circle(lamp.x, lamp.y, lamp.r, { fill: out ? OC : '#1e293b', stroke: out ? '#fde68a' : C.dim, width: 2 });
      g.text(TF(out), lamp.x, lamp.y + 1, { size: 13, weight: 800, color: out ? '#0b1220' : C.muted, align: 'center' });
      g.text(opExpr(k), lamp.x, lamp.y - lamp.r - 14, { size: 12, weight: 700, color: OC, align: 'center', mono: true });
      g.text(op.out, Math.min(lamp.x, W - 8 - g.measure(op.out, { size: 11 }) / 2), lamp.y + lamp.r + 16, { size: 11, color: out ? OC : C.dim, align: 'center' });

      // —— 真值表
      const head = op.unary ? ['P', '¬P'] : ['P', 'Q', opExpr(k)];
      const hcol = op.unary ? [PC, OC] : [PC, QC, OC];
      const nc = head.length;
      const cx = j => TR.x + TR.w * (j + 0.5) / nc;
      g.text('真值表（点一行可直接切换）', TR.x, TR.y - 10, { size: 10, color: C.dim });
      head.forEach((h, j) => g.text(h, cx(j), TR.y + rh / 2, { size: 12, weight: 800, color: hcol[j], align: 'center', mono: true }));
      g.line(TR.x, TR.y + rh, TR.x + TR.w, TR.y + rh, { color: C.faint });
      rows.forEach((r, i) => {
        const y = TR.y + (i + 1.5) * rh;
        const v = op.unary ? op.f(r[0]) : op.f(r[0], r[1]);
        if (i === ri) g.rect(TR.x, y - rh / 2 + 1, TR.w, rh - 2, { fill: api.alpha(OC, 0.16), stroke: api.alpha(OC, 0.6), width: 1.2, radius: 6 });
        const vals = op.unary ? [r[0], v] : [r[0], r[1], v];
        vals.forEach((x, j) => g.text(TF(x), cx(j), y, { size: 13, weight: 700, color: hcol[j], alpha: x ? 1 : 0.45, align: 'center' }));
        if (S.vis[k][i]) g.circle(TR.x + TR.w - 5, y, 2.5, { fill: C.emerald });
      });

      api.readout([
        { k: 'P', v: TF(P), c: PC },
        ...(op.unary ? [] : [{ k: 'Q', v: TF(Q), c: QC }]),
        { k: opExpr(k), v: TF(out), c: OC },
        { k: '本运算已试', v: `${S.vis[k].filter(Boolean).length} / ${rows.length} 行`, c: C.emerald }
      ]);
      const [msg, tone] = explainOp(k, P, Q, out);
      api.insight(msg, tone);

      if (k === 'imp' && P && !Q) api.complete('impF');
      if (k === 'and' && [0, 1, 2, 3].every(i => S.vis.and && S.vis.and[i])) api.complete('andAll');
    });
  }

  const LIAR = {
    card: '“这句话是假的。”',
    chains: [
      { head: '假设它为真', steps: ['那么它说的内容成立', '它说的是：“这句话是假的”', '所以它是假的', '与“它为真”矛盾！'], vals: [true, true, true, false, false] },
      { head: '假设它为假', steps: ['那么它说的内容不成立', '也就是说，“这句话是假的”不对', '所以它是真的', '与“它为假”矛盾！'], vals: [false, false, false, true, true] }
    ]
  };
  const GODEL = {
    card: 'G：“G 在这个系统里无法被证明。”',
    chains: [
      { head: '假设 G 能被证明', steps: ['证明能被机械地检查，所以系统也能证出“G 可证”', '可 G 说的正是“G 不可证”：证出 G，就等于证出了这句话', '“G 可证”与“G 不可证”同时被证出', '系统自相矛盾（不一致）'] },
      { head: '假设 G 不能被证明', steps: ['那么 G 说的“G 不可证”恰好是事实', '所以 G 是一个真命题', 'G 为真，却在系统里证不出来', '系统不完备：真 ≠ 可证'] }
    ]
  };
  const STEP_T = 0.75;

  function logicGodel(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.gv) S.gv = 'liar';
    if (!S.lp) S.lp = [-1, -1];
    if (!S.gp) S.gp = [-1, -1];
    let t = 0, heads = [];
    const wrap = makeWrap(g);
    api.choice({ options: [{ value: 'liar', label: '说谎者悖论' }, { value: 'godel', label: '哥德尔句 G' }], value: S.gv, onChange: v => { S.gv = v; relabel(); } });
    const start = i => { (S.gv === 'liar' ? S.lp : S.gp)[i] = 0; };
    const bA = api.button('', () => start(0), { primary: true });
    const bB = api.button('', () => start(1), { primary: true });
    api.button('重来', () => { S.lp = [-1, -1]; S.gp = [-1, -1]; });
    function relabel() {
      bA.label = S.gv === 'liar' ? '假设它为真' : '假设 G 能被证明';
      bB.label = S.gv === 'liar' ? '假设它为假' : '假设 G 不能被证明';
    }
    relabel();
    const done = arr => arr.map(x => x >= 4 * STEP_T + 0.3);

    api.pointer({
      move(p) { api.setCursor(heads.some(h => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) ? 'pointer' : 'default'); },
      down(p) { heads.forEach((h, i) => { if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) start(i); }); }
    });

    api.frame(dt => {
      t += dt;
      [S.lp, S.gp].forEach(a => a.forEach((x, i) => { if (x >= 0 && x < 20) a[i] = x + dt; }));
      const liar = S.gv === 'liar';
      const D = liar ? LIAR : GODEL, prog = liar ? S.lp : S.gp;
      const fin = done(prog);
      const both = fin[0] && fin[1];
      const banner = liar ? (both ? '两种假设都走进矛盾 ⇒ 它既不能为真、也不能为假' : '')
        : (both ? '一致的系统只能走右边：存在“真却证不出”的命题' : '前提：系统一致 · 能表达基本算术 · 公理能被机械地列出');

      // —— 自适应字号布局
      let L = null;
      const colW = (W - 36) / 2, pad = 6, gapY = 10;
      for (const size of (W >= 520 ? [13, 12, 11, 10] : [12, 11, 10])) {
        const lh = size + 4;
        const cardW = Math.min(W - 24, 460);
        const cardLines = wrap(D.card, cardW - (liar ? 72 : 24), size + 3, 700);
        const cardH = cardLines.length * (size + 8) + 14;
        const cols = D.chains.map((ch, ci) => {
          const nodes = [ch.head, ...ch.steps].map((s, ni) => { const lines = wrap(s, colW - 2 * pad - 2, size, ni ? 500 : 700); return { lines, h: lines.length * lh + 2 * pad }; });
          return { nodes, total: nodes.reduce((a, n) => a + n.h, 0) + (nodes.length - 1) * gapY, x: 12 + ci * (colW + 12) };
        });
        const bLines = banner ? wrap(banner, W - 40, 11, 600) : [];
        const bannerH = bLines.length ? bLines.length * 15 + 10 : 0;
        L = { size, lh, cardW, cardLines, cardH, cols, bLines, bannerH };
        if (8 + cardH + 12 + Math.max(cols[0].total, cols[1].total) + bannerH + 8 <= H) break;
      }

      g.clear();
      // 卡片
      const cx0 = (W - L.cardW) / 2;
      g.rect(cx0, 8, L.cardW, L.cardH, { fill: C.panel, stroke: C.muted, width: 1.5, radius: 12 });
      L.cardLines.forEach((ln, j) => g.text(ln, liar ? cx0 + (L.cardW - 52) / 2 : W / 2, 8 + 7 + (j + 0.5) * (L.size + 8), { size: L.size + 3, weight: 700, color: '#f8fafc', align: 'center' }));
      if (liar) {
        // 真假灯：跟随最近推进的那条推理；两条都走完后不停翻转
        let val = null;
        if (both) val = Math.floor(t / 0.6) % 2 === 0;
        else {
          let best = -1;
          prog.forEach((x, i) => { if (x >= 0 && (best < 0 || x < prog[best])) best = i; });
          if (best >= 0) val = D.chains[best].vals[Math.min(4, Math.floor(prog[best] / STEP_T))];
        }
        const lx = cx0 + L.cardW - 28, ly = 8 + L.cardH / 2;
        g.circle(lx, ly, 15, { fill: val === null ? '#1e293b' : val ? C.amber : '#334155', stroke: val === null ? C.dim : val ? '#fde68a' : C.muted, width: 2 });
        g.text(val === null ? '?' : TF(val), lx, ly + 1, { size: 12, weight: 800, color: val ? '#0b1220' : C.text, align: 'center' });
      }
      // 两条推理链
      heads = [];
      const headCol = liar ? [C.emerald, C.rose] : [C.sky, C.violet];
      const endCol = liar ? [C.amber, C.amber] : [C.rose, C.emerald];
      const y0 = 8 + L.cardH + 12;
      L.cols.forEach((col, ci) => {
        let y = y0;
        const pr = prog[ci];
        col.nodes.forEach((nd, ni) => {
          const isHead = ni === 0, isEnd = ni === col.nodes.length - 1;
          const a = isHead ? 1 : pr < 0 ? 0 : clamp01((pr - (ni - 1) * STEP_T - 0.15) / 0.3);
          if (a > 0) {
            const c = isHead ? headCol[ci] : isEnd ? endCol[ci] : C.muted;
            if (ni > 0) g.arrow(col.x + colW / 2, y - gapY + 1, col.x + colW / 2, y - 1, { color: C.dim, width: 1.4, head: 6, alpha: a });
            g.rect(col.x, y, colW, nd.h, {
              fill: isHead ? api.alpha(c, pr < 0 ? 0.08 : 0.2) : isEnd ? api.alpha(c, 0.18) : C.panel,
              stroke: c, width: isHead || isEnd ? 1.8 : 1, radius: 8, alpha: a, dash: isHead && pr < 0 ? [5, 4] : null
            });
            nd.lines.forEach((ln, j) => g.text(ln, col.x + pad + 1, y + pad + (j + 0.5) * L.lh, {
              size: L.size, weight: isHead || isEnd ? 700 : 500, color: isHead || isEnd ? c : C.text, alpha: a
            }));
            if (isHead) heads.push({ x: col.x, y, w: colW, h: nd.h });
          }
          y += nd.h + gapY;
        });
        if (pr < 0) g.text('（点这里或下方按钮）', col.x + colW / 2, y0 + col.nodes[0].h + 16, { size: 10, color: C.dim, align: 'center' });
      });
      if (L.bLines.length) {
        const by = H - L.bannerH - 4;
        g.rect(14, by, W - 28, L.bannerH, { fill: api.alpha(liar ? C.amber : both ? C.emerald : C.violet, 0.12), stroke: api.alpha(liar ? C.amber : both ? C.emerald : C.violet, 0.5), radius: 8 });
        L.bLines.forEach((ln, j) => g.text(ln, W / 2, by + 5 + (j + 0.5) * 15, { size: 11, weight: 600, color: liar ? C.amber : both ? C.emerald : C.violet, align: 'center' }));
      }

      const dLiar = done(S.lp), dGod = done(S.gp);
      api.readout([
        { k: '说谎者：假设为真', v: dLiar[0] ? '→ 矛盾' : S.lp[0] >= 0 ? '推理中…' : '未试', c: C.emerald },
        { k: '假设为假', v: dLiar[1] ? '→ 矛盾' : S.lp[1] >= 0 ? '推理中…' : '未试', c: C.rose },
        { k: 'G：假设可证', v: dGod[0] ? '→ 不一致' : S.gp[0] >= 0 ? '推理中…' : '未走', c: C.sky },
        { k: '假设不可证', v: dGod[1] ? '→ 真但不可证' : S.gp[1] >= 0 ? '推理中…' : '未走', c: C.violet }
      ]);

      if (liar) {
        if (both) api.insight('两条路都走进矛盾：这句话<b>无法被赋予真假</b>——这就是两千多年前就有的“说谎者悖论”（灯在真、假之间不停翻转）。哥德尔的妙招是把“假”换成“<b>不可证</b>”：切换到「哥德尔句 G」看看会发生什么。', 'warn');
        else if (fin[0]) api.insight('假设它为真 ⇒ 推出它为假：矛盾。再试试另一种假设？');
        else if (fin[1]) api.insight('假设它为假 ⇒ 推出它为真：矛盾。再试试另一种假设？');
        else api.insight('这句话在谈论<b>它自己</b>。分别<b>假设它为真</b>、<b>假设它为假</b>，沿着推理一步步走下去，看右上角的真假灯会怎样。');
      } else {
        if (both) api.insight('这就是<b>哥德尔第一不完备定理</b>（1931）：任何<b>一致</b>、能表达基本算术、公理能被机械列出的形式系统里，都有像 G 这样<b>真却证不出</b>的命题；而且 ¬G 也证不出（哥德尔原证明要求略强的“ω-一致”，1936 年罗瑟改进为只需一致）。和说谎者不同，这里<b>没有悖论</b>——只是“真”比“可证”更多。第二不完备定理还说：这样的系统无法在内部证明自身的一致性。', 'good');
        else if (fin[0]) api.insight('假设 G 可证 ⇒ 系统自相矛盾。所以只要系统是<b>一致</b>的，G 就<b>不可能</b>被证明。再走另一条分支看看。');
        else if (fin[1]) api.insight('假设 G 不可证 ⇒ G 说的恰好是事实 ⇒ G 是<b>真</b>的却证不出。再走另一条分支看看。');
        else api.insight('哥德尔用“给公式编号”的办法，在算术内部造出一句谈论自己的命题 G：<b>“G 在这个系统里无法被证明”</b>。它和说谎者句只差一个词：“假”换成了“不可证”。分别走两条分支。');
      }
      if (dLiar[0] && dLiar[1]) api.complete('liar');
      if (dGod[0] && dGod[1]) api.complete('godel');
    });
  }

  defineLab('logic', {
    title: '真值表与自指',
    intro: '数理逻辑把“且、或、非、如果…那么”变成可以像算术一样计算的<b>真值运算</b>，从而精确地定义什么是有效推理。哥德尔进一步证明：任何<b>一致</b>、能表达基本算术、公理可被机械列出的形式系统，都存在<b>它自己既证明不了、也否证不了</b>的命题。',
    modes: [
      { id: 'gates', label: '逻辑运算' },
      { id: 'godel', label: '自指与不完备' }
    ],
    steps: {
      gates: [
        '点画布上的开关 <b style="color:#38bdf8">P</b>、<b style="color:#a78bfa">Q</b>（或按钮）切换真假，<b style="color:#fbbf24">输出灯</b>亮 = 结果为真',
        '在下方选择运算：∧ 且、∨ 或、¬ 非、→ 若…则、↔ 当且仅当、⊕ 异或',
        '右侧真值表高亮当前一行，点表中任意一行可直接跳到那种组合；绿点表示已试过'
      ],
      godel: [
        '先选「说谎者悖论」，分别点「假设它为真」「假设它为假」，看推理怎样走进矛盾',
        '再选「哥德尔句 G」，走一遍两条分支：一条通向矛盾，一条通向“真但不可证”',
        '对比两者：只把“假”换成“不可证”，悖论就变成了定理'
      ]
    },
    missions: [
      { id: 'impF', text: '找到让「若…则 →」为假的唯一情况' },
      { id: 'andAll', text: '在「且 ∧」下把 P、Q 的 4 种组合都试一遍，发现只有一种输出真' },
      { id: 'liar', text: '把说谎者句的两种假设（真 / 假）都推一遍' },
      { id: 'godel', text: '把哥德尔句 G 的两条分支都走一遍' }
    ],
    setup(api) {
      if (api.mode === 'godel') return logicGodel(api);
      return logicGates(api);
    }
  });

  /* ================================================================
   * 4. set_theory —— 集合论与无穷大的等级
   * ================================================================ */
  // 康托尔之字形枚举正有理数：第 s 条斜线上 p + q = s；奇数斜线 p 递减，偶数斜线 p 递增；跳过未约分的
  const RAT = (() => {
    const list = [], path = [], at = new Map();
    for (let s = 2; list.length < 60; s++) {
      for (let i = 1; i < s; i++) {
        const p = s % 2 ? s - i : i, q = s - p, red = gcd(p, q) === 1;
        at.set(p * 1000 + q, path.length);
        path.push({ p, q, red });
        if (red) list.push({ p, q, pi: path.length - 1 });
      }
    }
    return { list, path, at };
  })();
  const SET_INFO = {
    even: { name: '偶数', short: '偶数', f: 'n ↦ 2n' },
    int: { name: '整数 ℤ', short: 'ℤ', f: '0, 1, −1, 2, −2, …' },
    rat: { name: '正有理数', short: 'ℚ⁺', f: '沿之字形编号' }
  };
  const intOf = n => (n % 2 === 0 ? n / 2 : -(n - 1) / 2);
  const setLab = (set, n) => {
    if (set === 'rat') { const r = RAT.list[n - 1]; return r.q === 1 ? String(r.p) : r.p + '/' + r.q; }
    const v = set === 'even' ? 2 * n : intOf(n);
    return v < 0 ? '−' + (-v) : String(v);
  };

  function setPair(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.set) S.set = 'even';
    if (S.cnt == null) S.cnt = 1;
    if (S.play == null) S.play = true;
    if (S.speed == null) S.speed = 2;
    const MAXC = 40;
    if (S.cap == null) S.cap = 8;   // 开场自动演示只配到第 8 对，之后由学习者接手
    let t = 0, acc = 0, lastAdd = -9, startSm = Math.max(1, S.cnt - 6);
    api.choice({
      label: '下排', options: [{ value: 'even', label: '偶数' }, { value: 'int', label: '整数 ℤ' }, { value: 'rat', label: '正有理数' }],
      value: S.set, onChange: v => { S.set = v; S.cnt = 1; sC.value = 1; S.play = true; S.cap = MAXC; startSm = 1; lastAdd = t; }
    });
    const sC = api.slider({ label: '已配对', min: 1, max: MAXC, step: 1, value: S.cnt, onInput: v => { S.cnt = v; S.play = false; S.cap = MAXC; lastAdd = t; } });
    const bPlay = api.button('', () => {
      S.cap = MAXC;
      if (S.cnt >= MAXC) { S.cnt = 1; sC.value = 1; startSm = 1; S.play = true; } else S.play = !S.play;
    }, { primary: true });
    api.slider({ label: '速度', min: 0.5, max: 8, step: 0.5, value: S.speed, unit: ' 对/秒', onInput: v => { S.speed = v; } });
    const compact = W < 520;

    api.frame(dt => {
      t += dt;
      if (S.play) {
        acc += dt * S.speed;
        while (acc >= 1) {
          acc -= 1;
          if (S.cnt < Math.min(MAXC, S.cap)) { S.cnt++; lastAdd = t; sC.value = S.cnt; } else { S.play = false; acc = 0; }
        }
      } else acc = 0;
      bPlay.label = S.play ? '⏸ 暂停' : S.cnt >= MAXC ? '↺ 从头再配' : '▶ 自动配对';
      const set = S.set, n = S.cnt, info = SET_INFO[set];
      g.clear();

      // —— 配对带
      const x0 = 50, itemW = set === 'rat' ? 42 : 36;
      const vis = Math.max(3, Math.floor((W - x0 - 22) / itemW));
      const start = Math.max(1, n - vis + 1);
      startSm += (start - startSm) * Math.min(1, dt * 8);
      if (Math.abs(start - startSm) < 0.01) startSm = start;
      const yN = 34, yS = yN + (compact ? 52 : 60);
      g.text('ℕ', 16, yN, { size: 17, weight: 800, color: C.sky });
      g.text(info.short, 16, yS, { size: info.short.length > 1 ? 13 : 16, weight: 800, color: C.emerald });
      g.text(info.f, W - 10, 11, { size: 11, color: C.amber, align: 'right', mono: true });
      const ctx = g.ctx;
      ctx.save(); ctx.beginPath(); ctx.rect(x0 - 2, 0, W - x0 - 4, yS + 20); ctx.clip();
      for (let i = Math.max(1, Math.floor(startSm)); i <= n; i++) {
        const x = x0 + (i - startSm + 0.5) * itemW;
        const isNew = i === n, k = isNew ? easeOut((t - lastAdd) / 0.45) : 1;
        g.line(x, yN + 12, x, yN + 12 + (yS - yN - 24) * k, { color: C.amber, width: isNew ? 2.4 : 1.4, alpha: isNew ? 1 : 0.55 });
        g.rect(x - itemW / 2 + 3, yN - 11, itemW - 6, 22, { fill: api.alpha(C.sky, 0.15), stroke: C.sky, width: 1.2, radius: 6 });
        g.text(String(i), x, yN, { size: 12, mono: true, weight: 700, color: C.sky, align: 'center' });
        const a = isNew ? clamp01((k - 0.5) * 2) : 1;
        if (a > 0) {
          g.rect(x - itemW / 2 + 3, yS - 11, itemW - 6, 22, { fill: api.alpha(C.emerald, 0.15), stroke: C.emerald, width: 1.2, radius: 6, alpha: a });
          const lab = setLab(set, i);
          g.text(lab, x, yS, { size: lab.length > 4 ? 10 : 12, mono: true, weight: 700, color: C.emerald, align: 'center', alpha: a });
        }
      }
      ctx.restore();
      const xe = x0 + (n - startSm + 1.5) * itemW;
      if (xe < W - 6) { g.text('…', xe, yN, { size: 14, color: C.dim, align: 'center' }); g.text('…', xe, yS, { size: 14, color: C.dim, align: 'center' }); }
      if (startSm > 1.05) g.text('…', x0 - 6, (yN + yS) / 2, { size: 14, color: C.dim, align: 'center' });

      // —— 下方示意
      const R2 = { x: 10, y: yS + 22, w: W - 20, h: H - (yS + 22) - 8 };
      g.line(10, R2.y - 8, W - 10, R2.y - 8, { color: C.faint });
      if (set === 'even') {
        const L = Math.min(Math.max(12, 2 * n + 2), Math.max(12, Math.floor((R2.w - 40) / 7)));
        const X = v => R2.x + 34 + v / L * (R2.w - 44);
        const y1 = R2.y + 24, y2 = R2.y + R2.h - 26;
        g.text('ℕ', R2.x + 2, y1, { size: 13, weight: 800, color: C.sky });
        g.text('偶数', R2.x + 2, y2, { size: 12, weight: 800, color: C.emerald });
        g.line(X(0), y1, X(L), y1, { color: C.axis, width: 1.2 });
        g.line(X(0), y2, X(L), y2, { color: C.axis, width: 1.2 });
        const st = L <= 24 ? 2 : L <= 60 ? 10 : 20;
        for (let v = 0; v <= L; v += st) {
          g.text(String(v), X(v), y1 - 12, { size: 10, color: C.dim, align: 'center', mono: true });
          g.text(String(v), X(v), y2 + 13, { size: 10, color: C.dim, align: 'center', mono: true });
        }
        for (let k2 = 1; k2 <= n && 2 * k2 <= L; k2++) g.line(X(k2), y1, X(2 * k2), y2, { color: C.amber, width: k2 === n ? 2.2 : 1, alpha: k2 === n ? 1 : 0.45 });
        for (let v = 1; v <= L; v++) {
          if (v <= n) g.circle(X(v), y1, 3.5, { fill: C.sky });
          else g.circle(X(v), y1, 2.2, { stroke: C.faint, width: 1 });
          if (v % 2 === 0 && v / 2 <= n) g.circle(X(v), y2, 3.5, { fill: C.emerald });
          else g.circle(X(v), y2, 2.2, { stroke: C.faint, width: 1 });
        }
        g.text(2 * n > L ? '（更多配对在右边继续…）' : '每个 n 连到 2n：上面一个不缺，下面一个不重', W - 12, (y1 + y2) / 2, { size: 10, color: C.muted, align: 'right', bg: C.bg });
      } else if (set === 'int') {
        const K = Math.min(Math.max(5, Math.ceil(n / 2) + 1), Math.max(4, Math.floor((R2.w - 20) / 2 / 13)));
        const X = v => R2.x + R2.w / 2 + v / K * (R2.w / 2 - 14);
        const yl = R2.y + R2.h * 0.72;
        g.line(X(-K), yl, X(K), yl, { color: C.axis, width: 1.2 });
        const st = K <= 10 ? 1 : 5;
        for (let v = -K; v <= K; v++) {
          g.line(X(v), yl - 3, X(v), yl + 3, { color: C.axis, width: 1 });
          if (v % st === 0) g.text(v < 0 ? '−' + (-v) : String(v), X(v), yl + 14, { size: 10, color: C.dim, align: 'center', mono: true });
        }
        for (let i = 1; i < n; i++) {
          const a = intOf(i), b = intOf(i + 1);
          if (Math.abs(a) > K || Math.abs(b) > K) continue;
          const xa = X(a), xb = X(b), hgt = Math.min(R2.h * 0.6, Math.abs(xb - xa) * 0.45 + 6);
          ctx.save(); ctx.strokeStyle = api.alpha(C.amber, i === n - 1 ? 1 : 0.45); ctx.lineWidth = i === n - 1 ? 2 : 1.2;
          ctx.beginPath(); ctx.moveTo(xa, yl); ctx.quadraticCurveTo((xa + xb) / 2, yl - 2 * hgt, xb, yl); ctx.stroke(); ctx.restore();
        }
        for (let i = 1; i <= n; i++) { const v = intOf(i); if (Math.abs(v) <= K) g.circle(X(v), yl, i === n ? 5.5 : 4, { fill: C.emerald, stroke: i === n ? '#fff' : null, width: 1.5 }); }
        g.text('左右来回跳：每个整数迟早被叫到', R2.x + 2, R2.y + 10, { size: 10, color: C.muted });
      } else {
        const cur = RAT.list[n - 1], pi = cur.pi;
        const nG = Math.min(11, Math.max(5, cur.p + cur.q));
        const cell = Math.min((R2.w - 34) / nG, (R2.h - 18) / nG, 44);
        const gx = R2.x + 26, gy = R2.y + 16;
        const P = (p, q) => [gx + (p - 0.5) * cell, gy + (q - 0.5) * cell];
        for (let p = 1; p <= nG; p++) g.text(String(p), P(p, 1)[0], gy - 8, { size: 10, color: C.dim, align: 'center', mono: true });
        for (let q = 1; q <= nG; q++) g.text(String(q), gx - 8, P(1, q)[1], { size: 10, color: C.dim, align: 'right', mono: true });
        g.text('p →', gx + nG * cell + 4, gy - 8, { size: 10, color: C.muted });
        g.text('q', gx - 20, gy - 8, { size: 10, color: C.muted });
        const pts = RAT.path.slice(0, pi + 1).map(o => P(o.p, o.q));
        g.polyline(pts, { color: C.amber, width: 2, alpha: 0.75 });
        const showLab = cell >= 25;
        for (let p = 1; p <= nG; p++) for (let q = 1; q <= nG; q++) {
          const [x, y] = P(p, q);
          const idx = RAT.at.has(p * 1000 + q) ? RAT.at.get(p * 1000 + q) : 1e9;
          const visited = idx <= pi, red = gcd(p, q) === 1;
          if (visited && red) {
            if (showLab) {
              g.rect(x - cell * 0.42, y - 9, cell * 0.84, 18, { fill: api.alpha(C.emerald, 0.22), stroke: C.emerald, width: 1, radius: 5 });
              g.text(`${p}/${q}`, x, y, { size: 10, mono: true, weight: 700, color: C.emerald, align: 'center' });
            } else g.circle(x, y, Math.min(5, cell * 0.2), { fill: C.emerald });
          } else if (visited) {
            if (showLab) g.text(`${p}/${q}`, x, y, { size: 10, mono: true, color: C.dim, align: 'center' });
            g.line(x - cell * 0.3, y - 5, x + cell * 0.3, y + 5, { color: C.rose, width: 1.4 });
          } else if (showLab) g.text(`${p}/${q}`, x, y, { size: 10, mono: true, color: C.faint, align: 'center' });
          else g.circle(x, y, 1.6, { fill: C.faint });
        }
        const [cxp, cyp] = P(cur.p, cur.q);
        g.circle(cxp, cyp, Math.min(14, cell * 0.48), { stroke: C.amber, width: 2.2 });
        const tx = gx + nG * cell + 16;
        if (W - tx > 130) {
          g.text(`当前：第 ${n} 个 = ${cur.p}/${cur.q}`, tx, gy + 14, { size: 12, color: C.emerald, weight: 700 });
          g.text(`在第 ${cur.p + cur.q - 1} 条斜线上（p + q = ${cur.p + cur.q}）`, tx, gy + 34, { size: 11, color: C.amber });
          g.text('红色斜杠：未约分，跳过', tx, gy + 54, { size: 11, color: C.rose });
          g.text('（如 2/2 = 1/1）', tx, gy + 72, { size: 11, color: C.dim });
        }
      }

      api.readout([
        { k: '已配对', v: `${n} 对`, c: C.amber },
        { k: '最新一对', v: `${n} ↔ ${setLab(set, n)}`, c: C.emerald },
        { k: '下排是', v: info.name, c: C.emerald },
        { k: '两边大小', v: '都是 ℵ₀（可数无穷）', c: C.sky }
      ]);
      if (set === 'even') {
        if (n >= 20) api.insight(`已经配了 ${n} 对，而且可以永远配下去。偶数“看起来只有自然数的一半”，但每个 n 都配上 2n，每个偶数 2n 也都配回唯一的 n——一个不多、一个不少。对无穷集合来说，<b>一一对应</b>才是比较“多少”的标准，所以 |偶数| = |ℕ| = <b>ℵ₀</b>。“部分和整体一样多”正是无穷集合的标志（伽利略就曾为平方数的同样现象困惑）。`, 'good');
        else api.insight('上排每个 n 配下排的 2n。看下方的数轴：偶数在 ℕ 中只占“一半的位置”，可每条连线都一一对应、没有谁落单。继续配下去，看看会不会有谁配不上？');
      } else if (set === 'int') {
        api.insight(`整数向两边无限延伸，似乎无从“数起”。但按 0, 1, −1, 2, −2, … 左右来回排队，任何整数都会在有限步内被叫到：正整数 m 排在第 2m 位，−m 排在第 2m+1 位。所以 |ℤ| = ℵ₀。`, n >= 9 ? 'good' : 'info');
      } else {
        const reached = n >= 7;
        api.insight(`有理数是<b>稠密</b>的（任意两个之间还有无穷多个），看起来比 ℕ 多得多。可是把 p/q 排进方格、沿斜线<b>之字形</b>走，每个分数 p/q 都会在第 p + q − 1 条斜线上被走到；遇到 2/2、2/4 这种没约分的就跳过（它们和 1/1、1/2 是同一个数）。${reached ? '<b>3/2 排在第 7 位</b>。' : ''}所以 |ℚ| = ℵ₀。`, reached ? 'good' : 'info');
      }

      if (set === 'even' && n >= 20) api.complete('even20');
      if (set === 'rat' && n >= 7) api.complete('q32');
    });
  }

  const FAMOUS = [['5000000000', '1/2'], ['3333333333', '1/3'], ['1415926535', 'π − 3'], ['7182818284', 'e − 2'],
    ['4142135623', '√2 − 1'], ['1428571428', '1/7'], ['6180339887', 'φ − 1'], ['0000000000', '0']];
  const flipDigit = d => (d === 5 ? 4 : 5);

  function setDiag(api) {
    const { g, C, W, H, store: S } = api;
    const loadFamous = () => { S.rows = FAMOUS.map(r => r[0].split('').map(Number)); S.names = FAMOUS.map(r => r[1]); S.modified = false; S.k = 0; S.building = false; S.auto = 0.6; };
    if (!S.rows) { loadFamous(); S.sel = -1; }
    let t = 0, hoverRow = -1, flash = null;
    api.button('▶ 构造对角线新数', () => { S.k = 0; S.building = true; S.auto = null; }, { primary: true });
    api.button('🎲 随机列表', () => {
      S.rows = Array.from({ length: 8 }, () => Array.from({ length: 10 }, () => api.randInt(0, 9)));
      S.names = S.names.map(() => null); S.modified = true; S.k = 0; S.building = false; S.auto = 0.5;
    });
    api.button('经典列表', () => { loadFamous(); });

    const wide = W >= 520;
    const lw = wide ? 66 : 50, rw = wide ? 76 : 0;
    const cw = Math.min(34, (W - lw - rw - 20) / 11);
    const rh = Math.min(30, (H - 30) / 11.3);
    const x0 = (W - (lw + 11 * cw + rw)) / 2 + lw;
    const y0 = 22 + (H - 30 - 11.3 * rh) / 2;
    const rowY = i => y0 + (i + 0.5) * rh;
    const newY = y0 + 10.6 * rh;

    const hit = p => {
      for (let i = 0; i < 8; i++) {
        if (Math.abs(p.y - rowY(i)) > rh / 2) continue;
        if (p.x >= x0 && p.x < x0 + 10 * cw) return { i, j: Math.floor((p.x - x0) / cw) };
        if (p.x < x0 && p.x >= x0 - lw) return { i, j: -1 };
        return null;
      }
      return null;
    };
    api.pointer({
      move(p) { const h = hit(p); hoverRow = h ? h.i : -1; api.setCursor(h ? 'pointer' : 'default'); },
      down(p) {
        const h = hit(p);
        if (!h) return;
        if (h.j >= 0) {
          S.rows[h.i][h.j] = (S.rows[h.i][h.j] + 1) % 10;
          S.names[h.i] = null; S.modified = true; S.sel = h.i;
          S.k = 0; S.building = false; S.auto = 0.8;
          flash = { i: h.i, j: h.j, t };
        } else S.sel = S.sel === h.i ? -1 : h.i;
      },
      leave() { hoverRow = -1; }
    });

    api.frame(dt => {
      t += dt;
      if (S.auto != null) { S.auto -= dt; if (S.auto <= 0) { S.auto = null; S.k = 0; S.building = true; } }
      if (S.building) { S.k = Math.min(8, S.k + dt / 0.45); if (S.k >= 8) S.building = false; }
      const done = S.k >= 8 && !S.building;
      const newD = S.rows.map((r, i) => flipDigit(r[i]));
      const shownN = done ? 8 : S.building ? Math.floor(S.k + 0.4) : 0;
      const active = S.building ? Math.min(7, Math.floor(S.k)) : -1;
      const cmp = S.sel >= 0 ? S.sel : hoverRow;
      g.clear();

      g.text('一张（假想的）列出 0~1 之间所有实数的表：', x0 - lw, y0 - 2, { size: 10, color: C.dim, baseline: 'bottom' });
      for (let i = 0; i < 8; i++) {
        const y = rowY(i);
        if (i === hoverRow && i !== S.sel) g.rect(x0 - lw, y - rh / 2 + 1, lw + 10 * cw, rh - 2, { fill: 'rgba(148,163,184,0.08)', radius: 5 });
        if (i === S.sel) g.rect(x0 - lw, y - rh / 2 + 1, lw + 10 * cw, rh - 2, { stroke: C.rose, width: 1.5, radius: 5 });
        g.text(`r${sub(i + 1)} = 0.`, x0 - 3, y, { size: wide ? 13 : 12, mono: true, color: i === S.sel ? C.rose : C.sky, align: 'right', weight: 700 });
        for (let j = 0; j < 10; j++) {
          const x = x0 + j * cw;
          if (i === j) g.rect(x + 1, y - rh / 2 + 2, cw - 2, rh - 4, { fill: api.alpha(C.amber, j === active ? 0.45 + 0.2 * Math.sin(t * 10) : 0.22), stroke: C.amber, width: 1.2, radius: 4 });
          if (flash && flash.i === i && flash.j === j && t - flash.t < 0.6) g.rect(x + 1, y - rh / 2 + 2, cw - 2, rh - 4, { fill: api.alpha(C.sky, 0.5 * (1 - (t - flash.t) / 0.6)), radius: 4 });
          g.text(String(S.rows[i][j]), x + cw / 2, y, { size: Math.min(15, cw * 0.6), mono: true, weight: i === j ? 800 : 500, color: i === j ? C.amber : j >= 8 ? C.dim : C.text, align: 'center' });
        }
        g.text('…', x0 + 10 * cw + 6, y, { size: 12, color: C.dim });
        if (rw && S.names[i]) g.text(`= ${S.names[i]}`, x0 + 11 * cw + 4, y, { size: 11, color: C.dim });
      }
      g.text('⋮', x0 - lw / 2, rowY(8), { size: 14, color: C.dim, align: 'center' });
      g.text('（表还可以无限长）', x0 + 5 * cw, rowY(8), { size: 10, color: C.dim, align: 'center' });
      g.line(x0 - lw, y0 + 9.4 * rh, x0 + 11 * cw, y0 + 9.4 * rh, { color: C.faint });
      // 新数
      g.text('x = 0.', x0 - 3, newY, { size: wide ? 13 : 12, mono: true, color: C.emerald, align: 'right', weight: 800 });
      if (active >= 0) g.rect(x0 + active * cw + 1, rowY(active) + rh / 2, cw - 2, newY - rowY(active) - rh / 2 - rh / 2 + 2, { fill: api.alpha(C.amber, 0.08) });
      for (let j = 0; j < 8; j++) {
        const x = x0 + j * cw;
        if (j < shownN) {
          g.rect(x + 1, newY - rh / 2 + 2, cw - 2, rh - 4, { fill: api.alpha(C.emerald, 0.2), stroke: j === cmp && done ? C.rose : C.emerald, width: j === cmp && done ? 2 : 1.2, radius: 4 });
          g.text(String(newD[j]), x + cw / 2, newY, { size: Math.min(15, cw * 0.6), mono: true, weight: 800, color: C.emerald, align: 'center' });
        } else g.rect(x + 1, newY - rh / 2 + 2, cw - 2, rh - 4, { stroke: C.faint, width: 1, dash: [3, 3], radius: 4 });
      }
      g.text('…', x0 + 8 * cw + 6, newY, { size: 12, color: C.dim });
      if (done && cmp >= 0) {
        const xc = x0 + cmp * cw + cw / 2;
        g.line(xc, rowY(cmp) + rh / 2 - 2, xc, newY - rh / 2 + 2, { color: C.rose, width: 1.5, dash: [4, 3] });
        g.text(`${newD[cmp]} ≠ ${S.rows[cmp][cmp]}`, x0 + 8 * cw + 22, newY, { size: 12, weight: 800, color: C.rose, mono: true });
      } else if (done) g.text(wide ? '≠ 表中每一行' : '≠ 每行', x0 + 8 * cw + 22, newY, { size: 11, color: C.emerald, weight: 700 });

      api.readout([
        { k: '新数 x', v: '0.' + newD.slice(0, shownN).join('') + (shownN < 8 ? '_'.repeat(8 - shownN) : '') + '…', c: C.emerald },
        { k: '已构造', v: `${shownN} / 8 位`, c: C.amber },
        ...(cmp >= 0 && done ? [{ k: `与 r${sub(cmp + 1)} 比第 ${cmp + 1} 位`, v: `${newD[cmp]} ≠ ${S.rows[cmp][cmp]}`, c: C.rose }] : []),
        { k: '列表', v: S.modified ? '已修改' : '经典数', c: C.sky }
      ]);

      if (S.building) {
        const d = S.rows[active][active];
        api.insight(`第 ${active + 1} 步：看第 ${active + 1} 行的第 ${active + 1} 位——对角线上的 <b style="color:#fbbf24">${d}</b>。新数的第 ${active + 1} 位就取 <b style="color:#34d399">${flipDigit(d)}</b>（规则：不是 5 就写 5，是 5 就写 4），保证新数和第 ${active + 1} 行<b>在这一位不同</b>。`);
      } else if (!done) api.insight(S.auto != null ? '表格变了，新数马上重新构造……' : '点「构造对角线新数」，沿着<b style="color:#fbbf24">对角线</b>一位一位地造一个新的小数。');
      else if (S.sel >= 0) {
        const i = S.sel;
        api.insight(`x 的第 ${i + 1} 位是 ${newD[i]}，而 r${sub(i + 1)} 的第 ${i + 1} 位是 ${S.rows[i][i]}：<b>${newD[i]} ≠ ${S.rows[i][i]}</b>，所以 x ≠ r${sub(i + 1)}。换成任何一行都一样——x 与第 k 行一定在第 k 位不同。`, 'good');
      } else api.insight(`新数 x = 0.${newD.join('')}… 和表中<b>每一行</b>都至少差一位（与第 k 行差在第 k 位），所以它<b>不在这张表里</b>。不管表怎么排、排多长——哪怕有无穷多行——都能这样造出一个漏掉的数。所以实数排不成一列，无法与 ℕ 一一配对：<b>|ℝ| > ℵ₀</b>，是更大的“不可数”无穷。（只用 4、5 两个数字，是为了避开 0.4999… = 0.5000… 这种“一个数两种写法”的麻烦。）`, 'good');

      if (done && S.sel === 4) api.complete('diag5');
      if (done && S.modified) api.complete('diagEdit');
    });
  }

  defineLab('set_theory', {
    title: '无穷有多大',
    intro: '比较两个集合谁大，最原始的办法是<b>一一配对</b>（就像羊和刻痕）。对无穷集合也用这个标准：能和 ℕ = {1, 2, 3, …} 一一配对的集合叫<b>可数无穷</b>，大小记作 ℵ₀。康托尔用<b>对角线论证</b>证明实数做不到这一点——无穷也有大小之分。',
    modes: [
      { id: 'pair', label: '一一对应' },
      { id: 'diag', label: '对角线论证' }
    ],
    steps: {
      pair: [
        '选择下排的集合：偶数、整数 ℤ 或正有理数；<b style="color:#fbbf24">黄线</b>把上排的 <b style="color:#38bdf8">n</b> 与下排的<b style="color:#34d399">第 n 个元素</b>配成一对',
        '点「自动配对」或拖动「已配对」滑块；看下方示意图：偶数的“伸缩”、整数的左右来回、有理数的之字形',
        '思考：每个元素是否都<b>迟早</b>会被配到？有没有谁被用了两次？'
      ],
      diag: [
        '假设有人声称列出了 0~1 之间<b>所有</b>实数（每行一个无限小数），表格就是这张清单的开头',
        '点「构造对角线新数」，沿<b style="color:#fbbf24">对角线</b>逐位造出新数 <b style="color:#34d399">x</b>',
        '点某行左边的标签 r₁…r₈ 对比；点任意数字格可修改它（+1），或「随机列表」，新数总会重新构造'
      ]
    },
    missions: [
      { id: 'even20', text: '让偶数与自然数配对到第 20 对' },
      { id: 'q32', text: '在正有理数的之字形中数到 3/2（它排第几？）' },
      { id: 'diag5', text: '构造出对角线新数，并点 r₅ 验证它与第 5 行不同' },
      { id: 'diagEdit', text: '修改表格（改数字或随机列表）后重新构造，新数仍然不在表中' }
    ],
    setup(api) {
      if (api.mode === 'diag') return setDiag(api);
      return setPair(api);
    }
  });

  /* ================================================================
   * 5. category_theory —— 范畴论
   * ================================================================ */
  const CA = ['1', '2', '3'], CB = ['a', 'b', 'c'], CC = ['x', 'y', 'z'], CP = ['p', 'q', 'r'], CD = ['x', 'y', 'z'];
  const isInj = f => new Set(f).size === f.length;
  const mapStr = (dom, cod, f) => dom.map((d, i) => `${d}↦${cod[f[i]]}`).join(', ');
  function edgeArrow(g, x1, y1, x2, y2, r1, r2, o) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    g.arrow(x1 + dx / L * r1, y1 + dy / L * r1, x2 - dx / L * (r2 + 2), y2 - dy / L * (r2 + 2), o);
  }

  function catCompose(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.f) { S.f = [0, 1, 1]; S.g = [2, 0, 1]; S.showId = false; }
    api.toggle({ label: '显示恒等箭头 id_B', value: S.showId, onChange: v => { S.showId = v; } });
    const FC = C.sky, GC = C.rose, KC = C.amber, IC = C.violet;
    const wide = W >= 520;
    const M = wide ? { x: 8, y: 6, w: W * 0.6 - 8, h: H - 12 } : { x: 4, y: 4, w: W - 8, h: H * 0.57 };
    const side = wide ? { x: W * 0.62, y: 6, w: W * 0.38 - 10, h: H - 12 } : { x: 4, y: H * 0.6, w: W - 8, h: H * 0.4 - 6 };
    const MINI = wide ? { x: side.x, y: side.y, w: side.w, h: side.h * 0.42 } : { x: side.x, y: side.y, w: side.w * 0.46, h: side.h };
    const COMP = wide ? { x: side.x, y: side.y + side.h * 0.47, w: side.w, h: side.h * 0.53 } : { x: side.x + side.w * 0.5, y: side.y, w: side.w * 0.5, h: side.h };
    const er = wide ? 13 : 11;
    const colX = [M.x + M.w / 6, M.x + M.w / 2, M.x + M.w * 5 / 6];
    const sTop = M.y + 30, sBot = M.y + M.h - 6;
    const elY = i => sTop + (i + 0.5) * (sBot - sTop) / 3;
    const cTop = COMP.y + 36, cBot = COMP.y + COMP.h - 4;
    const cX = [COMP.x + COMP.w * 0.25, COMP.x + COMP.w * 0.75];
    const cY = i => cTop + (i + 0.5) * (cBot - cTop) / 3;
    const cer = Math.min(er, (cBot - cTop) / 6 - 1);

    let drag = null, hoverA = -1, ptr = null;
    const findEl = p => {
      for (let s = 0; s < 3; s++) for (let i = 0; i < 3; i++) if (Math.hypot(p.x - colX[s], p.y - elY(i)) <= er + 6) return { s, i };
      return null;
    };
    const findComp = p => { for (let i = 0; i < 3; i++) if (Math.hypot(p.x - cX[0], p.y - cY(i)) <= cer + 5) return i; return -1; };
    api.pointer({
      down(p) { const e = findEl(p); drag = e && e.s < 2 ? { s: e.s, i: e.i, x0: p.x, y0: p.y } : null; ptr = p; },
      move(p) {
        ptr = p;
        const e = findEl(p);
        hoverA = drag ? (drag.s === 0 ? drag.i : -1) : e && e.s === 0 ? e.i : findComp(p);
        api.setCursor(drag ? 'grabbing' : e && e.s < 2 ? 'grab' : 'default');
      },
      up(p) {
        if (!drag) return;
        const e = findEl(p);
        const arr = drag.s === 0 ? S.f : S.g;
        if (e && e.s === drag.s + 1) arr[drag.i] = e.i;
        else if (Math.hypot(p.x - drag.x0, p.y - drag.y0) < 8) arr[drag.i] = (arr[drag.i] + 1) % 3;
        drag = null;
      },
      leave() { hoverA = -1; }
    });

    api.frame(() => {
      const f = S.f, gg = S.g, comp = f.map(b => gg[b]);
      const dimOf = hl => (hoverA >= 0 && !hl ? 0.3 : 1);
      g.clear();
      // —— 主图：三个集合与箭头
      const sw = Math.min(62, M.w / 5);
      ['A', 'B', 'C'].forEach((nm, s) => {
        g.rect(colX[s] - sw / 2, sTop - 10, sw, sBot - sTop + 12, { fill: 'rgba(148,163,184,0.05)', stroke: C.faint, width: 1.2, radius: 14 });
        g.text(nm, colX[s], M.y + 12, { size: 14, weight: 800, color: C.text, align: 'center' });
      });
      g.text('f', (colX[0] + colX[1]) / 2, M.y + 12, { size: 14, weight: 800, color: FC, align: 'center' });
      g.text('g', (colX[1] + colX[2]) / 2, M.y + 12, { size: 14, weight: 800, color: GC, align: 'center' });
      for (let i = 0; i < 3; i++) {
        const hl = hoverA === i;
        edgeArrow(g, colX[0], elY(i), colX[1], elY(f[i]), er, er, { color: FC, width: hl ? 3.2 : 2, alpha: dimOf(hl) });
      }
      for (let j = 0; j < 3; j++) {
        const hl = hoverA >= 0 && f[hoverA] === j;
        edgeArrow(g, colX[1], elY(j), colX[2], elY(gg[j]), er, er, { color: GC, width: hl ? 3.2 : 2, alpha: dimOf(hl) });
      }
      if (S.showId) for (let j = 0; j < 3; j++) {
        g.circle(colX[1], elY(j) - er - 6, 7, { stroke: IC, width: 1.6 });
        if (j === 0) g.text('id_B', colX[1] + 10, elY(0) - er - 8, { size: 10, color: IC, weight: 700 });
      }
      [CA, CB, CC].forEach((els, s) => els.forEach((nm, i) => {
        const on = (s === 0 && hoverA === i) || (drag && drag.s === s && drag.i === i);
        g.circle(colX[s], elY(i), er, { fill: C.panel, stroke: on ? KC : C.muted, width: on ? 2.6 : 2 });
        g.text(nm, colX[s], elY(i) + 1, { size: 13, weight: 700, mono: true, color: '#f8fafc', align: 'center' });
      }));
      if (drag && ptr) g.line(colX[drag.s], elY(drag.i), ptr.x, ptr.y, { color: drag.s === 0 ? FC : GC, width: 1.5, dash: [5, 4] });

      // —— 复合 g∘f
      g.rect(COMP.x, COMP.y, COMP.w, COMP.h, { stroke: api.alpha(KC, 0.35), width: 1, radius: 10 });
      g.text('g∘f：A → C（先 f 后 g）', COMP.x + COMP.w / 2, COMP.y + 11, { size: wide ? 12 : 11, weight: 700, color: KC, align: 'center' });
      g.text('A', cX[0], COMP.y + 26, { size: 11, weight: 800, color: C.muted, align: 'center' });
      g.text('C', cX[1], COMP.y + 26, { size: 11, weight: 800, color: C.muted, align: 'center' });
      for (let i = 0; i < 3; i++) {
        const hl = hoverA === i;
        edgeArrow(g, cX[0], cY(i), cX[1], cY(comp[i]), cer, cer, { color: KC, width: hl ? 3 : 2, dash: [5, 4], alpha: dimOf(hl) });
      }
      for (let i = 0; i < 3; i++) {
        g.circle(cX[0], cY(i), cer, { fill: C.panel, stroke: hoverA === i ? KC : C.muted, width: 2 });
        g.text(CA[i], cX[0], cY(i) + 1, { size: 12, weight: 700, mono: true, color: '#f8fafc', align: 'center' });
        g.circle(cX[1], cY(i), cer, { fill: C.panel, stroke: C.muted, width: 2 });
        g.text(CC[i], cX[1], cY(i) + 1, { size: 12, weight: 700, mono: true, color: '#f8fafc', align: 'center' });
      }

      // —— 范畴视角：只剩对象与箭头
      const mA = [MINI.x + 24, MINI.y + MINI.h - 22], mB = [MINI.x + MINI.w / 2, MINI.y + 48], mC = [MINI.x + MINI.w - 24, MINI.y + MINI.h - 22];
      g.text('范畴视角：只看对象和箭头', MINI.x + MINI.w / 2, MINI.y + 10, { size: wide ? 11 : 10, color: C.muted, align: 'center' });
      edgeArrow(g, mA[0], mA[1], mB[0], mB[1], 12, 12, { color: FC, width: 2.2 });
      edgeArrow(g, mB[0], mB[1], mC[0], mC[1], 12, 12, { color: GC, width: 2.2 });
      edgeArrow(g, mA[0], mA[1], mC[0], mC[1], 12, 12, { color: KC, width: 2.2, dash: [5, 4] });
      g.text('f', (mA[0] + mB[0]) / 2 - 10, (mA[1] + mB[1]) / 2 - 6, { size: 13, weight: 800, color: FC, align: 'center' });
      g.text('g', (mB[0] + mC[0]) / 2 + 10, (mB[1] + mC[1]) / 2 - 6, { size: 13, weight: 800, color: GC, align: 'center' });
      g.text('g∘f', (mA[0] + mC[0]) / 2, mA[1] + 13, { size: 12, weight: 800, color: KC, align: 'center' });
      if (S.showId) { g.circle(mB[0], mB[1] - 20, 8, { stroke: IC, width: 1.6 }); g.text('id_B', mB[0] + 12, mB[1] - 24, { size: 10, color: IC, weight: 700 }); }
      [[mA, 'A'], [mB, 'B'], [mC, 'C']].forEach(([pt, nm]) => {
        g.circle(pt[0], pt[1], 12, { fill: C.panel, stroke: '#f8fafc', width: 2 });
        g.text(nm, pt[0], pt[1] + 1, { size: 12, weight: 800, color: '#f8fafc', align: 'center' });
      });

      const compInj = isInj(comp), compConst = new Set(comp).size === 1;
      api.readout([
        { k: 'f', v: mapStr(CA, CB, f), c: FC },
        { k: 'g', v: mapStr(CB, CC, gg), c: GC },
        { k: 'g∘f', v: mapStr(CA, CC, comp), c: KC },
        { k: 'g∘f 一一对应？', v: compInj ? '是' : '否', c: C.emerald }
      ]);
      const read = `g∘f 读作“g 圈 f”，意思是<b>先做 f、再做 g</b>（从右往左读）：${CA[0]} →f→ ${CB[f[0]]} →g→ ${CC[comp[0]]}，所以 (g∘f)(${CA[0]}) = ${CC[comp[0]]}。`;
      const idTxt = S.showId ? ' 紫色小圈是恒等箭头 id_B（把 B 的每个元素送回自己）：先 f 再 id_B，结果和 f 一模一样，即 <b>id_B ∘ f = f</b>——它就像乘法里的 1。' : '';
      if (compInj) api.insight('f 和 g 都是一一对应，复合 g∘f 也是一一对应，而且能“倒着走回来”：(g∘f)⁻¹ = f⁻¹∘g⁻¹——就像先穿袜子（f）再穿鞋（g），脱的时候要先脱鞋、再脱袜子。' + idTxt, 'good');
      else if (compConst) {
        const fConst = new Set(f).size === 1;
        api.insight((fConst ? `f 已经把 A 全部压到 ${CB[f[0]]} 这一点，后面的 g 只剩一个去处：` : `f 的像是 {${[...new Set(f)].sort().map(j => CB[j]).join(', ')}}，而 g 恰好把它们都送到 ${CC[comp[0]]}：`) +
          `g∘f 是<b>常值函数</b>，A 全部到了 ${CC[comp[0]]}。` + idTxt, 'good');
      } else if (!isInj(f)) {
        let i1 = 0, i2 = 1;
        for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (f[i] === f[j]) { i1 = i; i2 = j; }
        api.insight(read + ` 注意 f 把 ${CA[i1]}、${CA[i2]} 都送到了 ${CB[f[i1]]}——信息在第一步就丢了，后面的 g 再也分不开它们，所以 g∘f 不可能是一一对应。` + idTxt);
      } else {
        let j1 = 0, j2 = 1;
        for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (gg[i] === gg[j]) { j1 = i; j2 = j; }
        api.insight(read + ` f 是一一对应，但 g 把 ${CB[j1]}、${CB[j2]} 送到同一点 ${CC[gg[j1]]}——信息在第二步丢失，所以 g∘f 不是一一对应。` + idTxt);
      }
      if (compConst) api.complete('const');
      if (compInj) api.complete('bij');
    });
  }

  function catCommute(api) {
    const { g, C, W, H, store: S } = api;
    if (!S.cf) { S.cf = [0, 1, 2]; S.cg = [0, 1, 1]; S.ch = [0, 1, 1]; S.ck = [0, 0, 2]; }
    api.button('随机打乱', () => {
      do { ['cf', 'cg', 'ch', 'ck'].forEach(k => { S[k] = [0, 1, 2].map(() => api.randInt(0, 2)); }); }
      while (S.cf.every((b, i) => S.cg[b] === S.ck[S.ch[i]]));
    });
    const wide = W >= 520;
    const CR = wide ? { x: 6, y: 4, w: W * 0.6, h: H - 8 } : { x: 4, y: 2, w: W - 8, h: H * 0.64 };
    const SD = wide ? { x: W * 0.63, y: 6, w: W * 0.37 - 12, h: H - 12 } : { x: 4, y: H * 0.66, w: W - 8, h: H * 0.34 - 4 };
    const MS = wide ? { x: SD.x, y: SD.y, w: SD.w, h: SD.h * 0.46 } : { x: SD.x, y: SD.y, w: SD.w * 0.45, h: SD.h };
    const TB = wide ? { x: SD.x, y: SD.y + SD.h * 0.52, w: SD.w, h: SD.h * 0.48 } : { x: SD.x + SD.w * 0.48, y: SD.y, w: SD.w * 0.52, h: SD.h };
    const CH = [
      { sets: [CA, CB, CD], names: ['A', 'B', 'D'], maps: ['cf', 'cg'], fn: ['f', 'g'], cols: [C.sky, C.rose], tag: '上路' },
      { sets: [CA, CP, CD], names: ['A', 'C', 'D'], maps: ['ch', 'ck'], fn: ['h', 'k'], cols: [C.orange, C.violet], tag: '下路' }
    ];
    const chH = CR.h / 2, er = wide ? 12 : 9;
    const colX = [CR.x + CR.w / 6, CR.x + CR.w / 2, CR.x + CR.w * 5 / 6];
    const elY = (c, i) => CR.y + c * chH + 24 + (i + 0.5) * (chH - 30) / 3;

    let drag = null, hoverA = -1, ptr = null;
    const findEl = p => {
      for (let c = 0; c < 2; c++) for (let s = 0; s < 3; s++) for (let i = 0; i < 3; i++)
        if (Math.hypot(p.x - colX[s], p.y - elY(c, i)) <= er + 5) return { c, s, i };
      return null;
    };
    api.pointer({
      down(p) { const e = findEl(p); drag = e && e.s < 2 ? { c: e.c, s: e.s, i: e.i, x0: p.x, y0: p.y } : null; ptr = p; },
      move(p) {
        ptr = p;
        const e = findEl(p);
        hoverA = drag ? (drag.s === 0 ? drag.i : -1) : e && e.s === 0 ? e.i : -1;
        api.setCursor(drag ? 'grabbing' : e && e.s < 2 ? 'grab' : 'default');
      },
      up(p) {
        if (!drag) return;
        const e = findEl(p), arr = S[CH[drag.c].maps[drag.s]];
        if (e && e.c === drag.c && e.s === drag.s + 1) arr[drag.i] = e.i;
        else if (Math.hypot(p.x - drag.x0, p.y - drag.y0) < 8) arr[drag.i] = (arr[drag.i] + 1) % 3;
        drag = null;
      },
      leave() { hoverA = -1; }
    });

    api.frame(() => {
      const top = S.cf.map(b => S.cg[b]), bot = S.ch.map(c => S.ck[c]);
      const eq = top.map((v, i) => v === bot[i]);
      const comm = eq.every(Boolean), bij = comm && isInj(top);
      g.clear();
      // —— 两条路径
      CH.forEach((ch, c) => {
        const y0 = CR.y + c * chH;
        if (c) g.line(CR.x, y0, CR.x + CR.w, y0, { color: C.faint, dash: [4, 4] });
        g.text(ch.tag, CR.x + 2, y0 + 12, { size: 10, color: C.dim });
        ch.names.forEach((nm, s) => g.text(nm, colX[s], y0 + 12, { size: 13, weight: 800, color: C.text, align: 'center' }));
        g.text(ch.fn[0], (colX[0] + colX[1]) / 2, y0 + 12, { size: 13, weight: 800, color: ch.cols[0], align: 'center' });
        g.text(ch.fn[1], (colX[1] + colX[2]) / 2, y0 + 12, { size: 13, weight: 800, color: ch.cols[1], align: 'center' });
        const m0 = S[ch.maps[0]], m1 = S[ch.maps[1]];
        for (let i = 0; i < 3; i++) {
          const hl = hoverA === i;
          edgeArrow(g, colX[0], elY(c, i), colX[1], elY(c, m0[i]), er, er, { color: ch.cols[0], width: hl ? 3 : 1.8, alpha: hoverA >= 0 && !hl ? 0.3 : 1, head: 7 });
        }
        for (let j = 0; j < 3; j++) {
          const hl = hoverA >= 0 && m0[hoverA] === j;
          edgeArrow(g, colX[1], elY(c, j), colX[2], elY(c, m1[j]), er, er, { color: ch.cols[1], width: hl ? 3 : 1.8, alpha: hoverA >= 0 && !hl ? 0.3 : 1, head: 7 });
        }
        ch.sets.forEach((els, s) => els.forEach((nm, i) => {
          const on = (s === 0 && hoverA === i) || (drag && drag.c === c && drag.s === s && drag.i === i);
          g.circle(colX[s], elY(c, i), er, { fill: C.panel, stroke: on ? C.amber : C.muted, width: on ? 2.4 : 1.8 });
          g.text(nm, colX[s], elY(c, i) + 1, { size: wide ? 12 : 11, weight: 700, mono: true, color: '#f8fafc', align: 'center' });
        }));
      });
      if (drag && ptr) g.line(colX[drag.s], elY(drag.c, drag.i), ptr.x, ptr.y, { color: CH[drag.c].cols[drag.s], width: 1.5, dash: [5, 4] });

      // —— 交换方块（范畴视角）
      const pa = [MS.x + 26, MS.y + 32], pb = [MS.x + MS.w - 26, MS.y + 32], pc = [MS.x + 26, MS.y + MS.h - 18], pd = [MS.x + MS.w - 26, MS.y + MS.h - 18];
      const okC = comm ? C.emerald : C.rose;
      g.text('范畴视角', MS.x + MS.w / 2, MS.y + 10, { size: 10, color: C.muted, align: 'center' });
      g.rect(pa[0], pa[1], pd[0] - pa[0], pd[1] - pa[1], { fill: api.alpha(okC, comm ? 0.16 : 0.06) });
      edgeArrow(g, pa[0], pa[1], pb[0], pb[1], 11, 11, { color: C.sky, width: 2 });
      edgeArrow(g, pb[0], pb[1], pd[0], pd[1], 11, 11, { color: C.rose, width: 2 });
      edgeArrow(g, pa[0], pa[1], pc[0], pc[1], 11, 11, { color: C.orange, width: 2 });
      edgeArrow(g, pc[0], pc[1], pd[0], pd[1], 11, 11, { color: C.violet, width: 2 });
      g.text('f', (pa[0] + pb[0]) / 2, pa[1] - 9, { size: 12, weight: 800, color: C.sky, align: 'center' });
      g.text('g', pb[0] + 9, (pb[1] + pd[1]) / 2, { size: 12, weight: 800, color: C.rose });
      g.text('h', pa[0] - 9, (pa[1] + pc[1]) / 2, { size: 12, weight: 800, color: C.orange, align: 'right' });
      g.text('k', (pc[0] + pd[0]) / 2, pc[1] + 11, { size: 12, weight: 800, color: C.violet, align: 'center' });
      g.text(comm ? '交换！' : '不交换', (pa[0] + pd[0]) / 2, (pa[1] + pd[1]) / 2, { size: 12, weight: 800, color: okC, align: 'center' });
      [[pa, 'A'], [pb, 'B'], [pc, 'C'], [pd, 'D']].forEach(([pt, nm]) => {
        g.circle(pt[0], pt[1], 11, { fill: C.panel, stroke: '#f8fafc', width: 1.8 });
        g.text(nm, pt[0], pt[1] + 1, { size: 11, weight: 800, color: '#f8fafc', align: 'center' });
      });

      // —— 逐元素比较
      const rh = Math.min(26, (TB.h - 6) / 4.3);
      const tx = [0.12, 0.42, 0.72, 0.93].map(fr => TB.x + TB.w * fr);
      const hy = TB.y + rh / 2 + 2;
      g.text('元素', tx[0], hy, { size: 10, color: C.muted, align: 'center' });
      g.text(wide ? '上路 g∘f' : '上 g∘f', tx[1], hy, { size: 10, color: C.rose, align: 'center', weight: 700 });
      g.text(wide ? '下路 k∘h' : '下 k∘h', tx[2], hy, { size: 10, color: C.violet, align: 'center', weight: 700 });
      for (let i = 0; i < 3; i++) {
        const y = TB.y + (i + 1.5) * rh + 2;
        if (hoverA === i) g.rect(TB.x, y - rh / 2 + 1, TB.w, rh - 2, { fill: api.alpha(C.amber, 0.12), radius: 5 });
        g.text(CA[i], tx[0], y, { size: 12, mono: true, weight: 700, color: C.text, align: 'center' });
        g.text(CD[top[i]], tx[1], y, { size: 12, mono: true, weight: 700, color: C.rose, align: 'center' });
        g.text(CD[bot[i]], tx[2], y, { size: 12, mono: true, weight: 700, color: C.violet, align: 'center' });
        g.text(eq[i] ? '=' : '≠', tx[3], y, { size: 14, weight: 800, color: eq[i] ? C.emerald : C.rose, align: 'center' });
      }

      api.readout([
        { k: 'g∘f（上路）', v: mapStr(CA, CD, top), c: C.rose },
        { k: 'k∘h（下路）', v: mapStr(CA, CD, bot), c: C.violet },
        { k: '一致的元素', v: `${eq.filter(Boolean).length} / 3`, c: okC },
        { k: '图', v: comm ? '交换' : '不交换', c: okC }
      ]);
      if (bij) api.insight('图交换，而且两条路径都是一一对应。这要求 f、g、h、k 四支箭头<b>全都</b>是一一对应——任何一支在半路丢了信息，复合就不可能再是一一对应。', 'good');
      else if (comm) api.insight('<b>图交换了</b>：从 A 到 D，走上路（先 f 后 g）和走下路（先 h 后 k）结果完全一样：<b>g∘f = k∘h</b>。数学里大量定理都可以说成“某个图交换”。例如函子要求 F(g∘f) = F(g)∘F(f)：“先复合再搬过去”和“先搬过去再复合”殊途同归。', 'good');
      else {
        const i = eq.indexOf(false);
        api.insight(`元素 ${CA[i]}：走上路到 ${CD[top[i]]}，走下路到 ${CD[bot[i]]}——两条路结果不同，图<b>不交换</b>。拖动或点击元素改一支箭头，让每个元素都“殊途同归”。同样的箭头图也适用于群、拓扑空间等：把“函数”换成同态、连续映射即可。`);
      }
      if (comm) api.complete('comm');
      if (bij) api.complete('commBij');
    });
  }

  defineLab('category_theory', {
    title: '箭头的复合',
    intro: '函数 f: A → B 可以画成一支<b>箭头</b>。范畴论不再关心集合里有哪些元素，只研究“对象”和它们之间的箭头怎样<b>首尾相接（复合）</b>：g∘f 表示“先做 f，再做 g”。复合满足结合律，每个对象还有一支“什么也不做”的恒等箭头 id，于是 id ∘ f = f = f ∘ id。',
    modes: [
      { id: 'compose', label: '箭头的复合' },
      { id: 'commute', label: '交换图' }
    ],
    steps: {
      compose: [
        '<b>点击</b> A 中的元素可轮换它在 <b style="color:#38bdf8">f</b> 下的去处，点击 B 中的元素轮换 <b style="color:#fb7185">g</b>；也可以把元素<b>拖到</b>下一个集合的某个元素上',
        '右侧自动画出复合 <b style="color:#fbbf24">g∘f</b>（虚线）；鼠标移到 A 的元素上可高亮它的整条路线',
        '打开「显示恒等箭头 id_B」，验证 id_B ∘ f = f'
      ],
      commute: [
        '上路：A →<b style="color:#38bdf8">f</b>→ B →<b style="color:#fb7185">g</b>→ D；下路：A →<b style="color:#fb923c">h</b>→ C →<b style="color:#a78bfa">k</b>→ D',
        '点击或拖动元素修改任意一支箭头',
        '看右侧表格：每个元素走两条路，终点相同（=）才算图“交换”'
      ]
    },
    missions: [
      { id: 'const', text: '让 g∘f 把 A 的三个元素全部送到 C 的同一点' },
      { id: 'bij', text: '让 g∘f 成为一一对应（A 的三个元素去往 C 的三个不同元素）' },
      { id: 'comm', text: '在「交换图」中修改箭头，让图交换（g∘f = k∘h）' },
      { id: 'commBij', text: '让交换图交换，并且两条路径的复合都是一一对应' }
    ],
    setup(api) {
      if (api.mode === 'commute') return catCommute(api);
      return catCompose(api);
    }
  });

  /* ================================================================
   * 6. computation —— 计算理论与计算复杂度
   * ================================================================ */
  // 二进制加一：先右移到个位右边的空格，再从右往左进位
  const TM_RULES = [
    { s: 'R', r: '0', w: '0', m: 1, n: 'R' },
    { s: 'R', r: '1', w: '1', m: 1, n: 'R' },
    { s: 'R', r: '_', w: '_', m: -1, n: 'C' },
    { s: 'C', r: '1', w: '0', m: -1, n: 'C' },
    { s: 'C', r: '0', w: '1', m: 0, n: 'H' },
    { s: 'C', r: '_', w: '1', m: 0, n: 'H' }
  ];
  const TM_ST = { R: { name: '右移', col: '#38bdf8' }, C: { name: '进位', col: '#fb923c' }, H: { name: '停机', col: '#34d399' } };
  const symName = s => (s === '_' ? '空格' : s);
  const moveName = m => (m > 0 ? '→ 右' : m < 0 ? '← 左' : '停');

  function compTuring(api) {
    const { g, C, W, H, store: S } = api;
    const TL = 24, OFF = 8;
    if (S.init == null) { S.init = '101'; S.run = true; S.speed = 1.5; }
    const reset = init => {
      const tape = new Array(TL).fill('_');
      for (let i = 0; i < init.length; i++) tape[OFF + i] = init[i];
      S.tm = { tape, head: OFF, state: 'R', steps: 0, last: -1, init, wpos: -1, wt: -9 };
    };
    if (!S.tm) reset(S.init);
    let t = 0, acc = 0, hx = S.tm.head;
    const tapeStr = M => {
      const a = M.tape.findIndex(s => s !== '_');
      let b = TL - 1;
      while (b >= 0 && M.tape[b] === '_') b--;
      return a < 0 ? '' : M.tape.slice(a, b + 1).join('');
    };
    const sV = api.slider({
      label: '起始值', min: 0, max: 31, step: 1, value: Math.min(31, parseInt(S.init, 2) || 0),
      format: v => `${v} = ${v.toString(2)}₂`, onInput: v => { S.init = v.toString(2); reset(S.init); S.run = false; }
    });
    const bRun = api.button('', () => { if (S.tm.state === 'H') { reset(S.tm.init); S.run = true; } else S.run = !S.run; }, { primary: true });
    api.button('单步', () => { S.run = false; if (S.tm.state === 'H') reset(S.tm.init); else step(); });
    api.button('重置', () => { S.run = false; reset(S.tm.init); });
    api.slider({ label: '速度', min: 0.5, max: 8, step: 0.5, value: S.speed, unit: ' 步/秒', onInput: v => { S.speed = v; } });

    function step() {
      const M = S.tm;
      if (M.state === 'H') return;
      const idx = TM_RULES.findIndex(r => r.s === M.state && r.r === M.tape[M.head]);
      if (idx < 0) { M.state = 'H'; return; }
      const r = TM_RULES[idx];
      M.tape[M.head] = r.w; M.wpos = M.head; M.wt = t;
      M.head = api.clamp(M.head + r.m, 0, TL - 1);
      M.state = r.n; M.steps++; M.last = idx;
      if (M.state === 'H') {
        const res = tapeStr(M);
        if (M.init === '1011' && res === '1100') api.complete('tm1011');
        if (M.init === '111' && res === '1000') api.complete('tm111');
      }
    }
    const geo = () => {
      const M = S.tm;
      let a = M.tape.findIndex(s => s !== '_');
      if (a < 0) a = OFF;
      let b = TL - 1;
      while (b > 0 && M.tape[b] === '_') b--;
      const lo = Math.max(0, Math.min(OFF - 2, a - 1, M.head - 1)), hi = Math.min(TL - 1, Math.max(OFF + 7, b + 2, M.head + 1));
      const n = hi - lo + 1, cw = Math.min(46, (W - 24) / n), ch = Math.min(44, cw * 1.1);
      return { lo, hi, n, cw, ch, x0: (W - n * cw) / 2, ty: 50 };
    };

    api.pointer({
      move(p) {
        const G = geo();
        const pos = G.lo + Math.floor((p.x - G.x0) / G.cw);
        const ok = p.y >= G.ty && p.y <= G.ty + G.ch && pos >= G.lo && pos <= G.hi && S.tm.tape[pos] !== '_';
        api.setCursor(ok ? 'pointer' : 'default');
      },
      down(p) {
        const G = geo(), M = S.tm;
        if (p.y < G.ty || p.y > G.ty + G.ch) return;
        const pos = G.lo + Math.floor((p.x - G.x0) / G.cw);
        if (pos < G.lo || pos > G.hi || M.tape[pos] === '_') return;
        const str = tapeStr(M), first = M.tape.findIndex(s => s !== '_');
        if (str.length > 7) return;
        const i = pos - first;
        const nw = str.slice(0, i) + (str[i] === '1' ? '0' : '1') + str.slice(i + 1);
        S.init = nw; reset(nw); S.run = false;
        const v = parseInt(nw, 2);
        if (v <= 31) sV.value = v;
      }
    });

    api.frame(dt => {
      t += dt;
      if (S.run && S.tm.state !== 'H') {
        acc += dt * S.speed;
        while (acc >= 1 && S.tm.state !== 'H') { acc -= 1; step(); }
      } else acc = 0;
      const M = S.tm;
      if (M.state === 'H') S.run = false;
      bRun.label = M.state === 'H' ? '↺ 再运行一次' : S.run ? '⏸ 暂停' : '▶ 运行';
      const G = geo();
      hx += (M.head - hx) * Math.min(1, dt * 10);
      const st = TM_ST[M.state];
      g.clear();

      // —— 读写头与纸带
      const hp = G.x0 + (hx - G.lo + 0.5) * G.cw;
      g.text(`状态：${st.name}`, api.clamp(hp, 50, W - 50), 15, { size: 12, weight: 800, color: st.col, align: 'center', bg: C.panel });
      g.line(hp, 27, hp, G.ty - 14, { color: st.col, width: 2 });
      g.poly([[hp - 8, G.ty - 15], [hp + 8, G.ty - 15], [hp, G.ty - 3]], { fill: st.col });
      for (let k = 0; k < G.n; k++) {
        const pos = G.lo + k, x = G.x0 + k * G.cw, s = M.tape[pos];
        const fl = pos === M.wpos ? clamp01(1 - (t - M.wt) / 0.6) : 0;
        const here = pos === M.head;
        g.rect(x + 1, G.ty, G.cw - 2, G.ch, {
          fill: fl > 0 ? api.alpha(C.amber, 0.15 + 0.4 * fl) : s === '_' ? '#0b1220' : C.panel,
          stroke: here ? st.col : C.faint, width: here ? 2.2 : 1, radius: 5
        });
        if (s !== '_') g.text(s, x + G.cw / 2, G.ty + G.ch / 2 + 1, { size: Math.min(22, G.cw * 0.6), weight: 800, mono: true, color: '#f8fafc', align: 'center' });
      }
      g.text('…', G.x0 - 8, G.ty + G.ch / 2, { size: 13, color: C.dim, align: 'center' });
      g.text('…', G.x0 + G.n * G.cw + 8, G.ty + G.ch / 2, { size: 13, color: C.dim, align: 'center' });
      const str = tapeStr(M), val = str ? parseInt(str, 2) : 0;
      g.text(`纸带上的数：${str || '（空）'}₂ = ${val}`, W / 2, G.ty + G.ch + 15, { size: 12, color: C.text, align: 'center', mono: true });

      // —— 规则表 δ(状态, 读到) = (写入, 移动, 新状态)
      const tyT = G.ty + G.ch + 30, rhT = Math.min(24, (H - 4 - tyT) / 7);
      const tw = Math.min(W - 20, 520), tx0 = (W - tw) / 2;
      const cxs = [0.1, 0.3, 0.5, 0.7, 0.9].map(fr => tx0 + tw * fr);
      const nextIdx = M.state === 'H' ? -1 : TM_RULES.findIndex(r => r.s === M.state && r.r === M.tape[M.head]);
      ['状态', '读到', '写入', '移动', '新状态'].forEach((h, j) => g.text(h, cxs[j], tyT + rhT / 2, { size: 11, color: C.muted, align: 'center', weight: 700 }));
      g.line(tx0, tyT + rhT, tx0 + tw, tyT + rhT, { color: C.faint });
      TM_RULES.forEach((r, i) => {
        const y = tyT + (i + 1.5) * rhT;
        if (i === nextIdx) g.rect(tx0, y - rhT / 2 + 1, tw, rhT - 2, { fill: api.alpha(C.amber, 0.18), stroke: api.alpha(C.amber, 0.7), width: 1.2, radius: 5 });
        else if (i === M.last) g.rect(tx0, y - rhT / 2 + 1, tw, rhT - 2, { fill: 'rgba(148,163,184,0.08)', radius: 5 });
        const sz = Math.min(12, rhT * 0.55);
        g.text(TM_ST[r.s].name, cxs[0], y, { size: sz, weight: 700, color: TM_ST[r.s].col, align: 'center' });
        g.text(symName(r.r), cxs[1], y, { size: sz, mono: true, color: C.text, align: 'center' });
        g.text(symName(r.w), cxs[2], y, { size: sz, mono: true, color: C.text, align: 'center' });
        g.text(moveName(r.m), cxs[3], y, { size: sz, color: C.text, align: 'center' });
        g.text(TM_ST[r.n].name, cxs[4], y, { size: sz, weight: 700, color: TM_ST[r.n].col, align: 'center' });
      });
      if (nextIdx >= 0 && W >= 520) g.text('下一步', tx0 - 4, tyT + (nextIdx + 1.5) * rhT, { size: 10, color: C.amber, align: 'right' });

      api.readout([
        { k: '状态', v: st.name, c: st.col },
        { k: '步数', v: String(M.steps), c: C.amber },
        { k: '起始', v: `${M.init}₂ = ${parseInt(M.init, 2)}`, c: C.muted },
        { k: '纸带', v: `${str || '—'}₂ = ${val}`, c: C.text }
      ]);
      if (M.state === 'H') {
        const grew = str.length > M.init.length;
        api.insight(`<b>停机！</b> ${M.init}₂ + 1 = ${str}₂（${parseInt(M.init, 2)} + 1 = ${val}），共 ${M.steps} 步。${grew ? '进位一路传到最左边，数字多出了一位。' : ''}整台机器只有 2 个工作状态、6 条规则，每步只会“读一格、写一格、移一格”。<b>丘奇–图灵论题</b>认为：任何能机械地一步步完成的计算，都能由这样的机器完成。但也有它做不到的事——图灵证明了，没有任何程序能判定“任意一个程序会不会停机”（停机问题）。`, 'good');
      } else if (M.state === 'R') api.insight('状态「<b style="color:#38bdf8">右移</b>」：读写头只能看见脚下这一格。读到 0 或 1 就原样写回、右移一格，直到碰到空格——这样就找到了个位（最右边）。');
      else api.insight(`状态「<b style="color:#fb923c">进位</b>」：读到 1 ⇒ 1 + 1 = 10，写 0 并继续向左进位；读到 0 或空格 ⇒ 写 1，进位结束、停机。这和你列竖式“满二进一”完全一样。`);
    });
  }

  const YEAR_S = 31557600;  // 儒略年 365.25 天
  function fmtTime(s) {
    const f3 = v => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2));
    if (s < 1e-6) return f3(s * 1e9) + ' 纳秒';
    if (s < 1e-3) return f3(s * 1e6) + ' 微秒';
    if (s < 1) return f3(s * 1e3) + ' 毫秒';
    if (s < 60) return f3(s) + ' 秒';
    if (s < 3600) return f3(s / 60) + ' 分钟';
    if (s < 86400) return f3(s / 3600) + ' 小时';
    if (s < YEAR_S) return f3(s / 86400) + ' 天';
    const y = s / YEAR_S;
    if (y < 1e4) return f3(y) + ' 年';
    if (y < 1e8) return f3(y / 1e4) + ' 万年';
    return f3(y / 1e8) + ' 亿年';
  }
  function fmtBig(x) {
    if (x < 1e9) return String(Math.round(x));
    let e = Math.floor(Math.log10(x)), m = x / Math.pow(10, e);
    if (m >= 9.995) { m /= 10; e++; }
    return `${m.toFixed(2)}×10${sup(e)}`;
  }

  function compPNP(api) {
    const { g, C, W, H, store: S } = api;
    const newProblem = nc => {
      const set = new Set();
      while (set.size < nc) set.add(api.randInt(5, 99));
      const vals = [...set];
      const idx = api.shuffle([...Array(nc).keys()]).slice(0, api.randInt(2, Math.max(2, Math.floor(nc / 2))));
      S.nc = nc; S.cards = vals; S.T = idx.reduce((a, i) => a + vals[i], 0);
      S.sel = new Array(nc).fill(false);
      S.bf = { on: false, mask: 0, tried: 0, found: 0 };
      S.focus = 'cards';
    };
    if (!S.cards) { newProblem(8); S.n = 30; }
    let t = 0, bfAcc = 0, dragN = false;
    api.choice({ label: '卡片数', options: [6, 8, 10, 12].map(v => ({ value: v, label: String(v) })), value: S.nc, onChange: v => newProblem(v) });
    const bBF = api.button('', () => {
      S.focus = 'cards';
      if (S.bf.on) S.bf.on = false;
      else if (S.bf.found || S.bf.mask >= Math.pow(2, S.nc) - 1) S.bf = { on: true, mask: 0, tried: 0, found: 0 };
      else S.bf.on = true;
    }, { primary: true });
    api.button('🎲 换一题', () => newProblem(S.nc));
    const sN = api.slider({ label: '假想卡片数 n', min: 10, max: 80, step: 1, value: S.n, onInput: v => { S.n = v; S.focus = 'growth'; } });

    const wide = W >= 520;
    const topH = Math.round(H * (wide ? 0.42 : 0.46));
    const cardRect = i => {
      const nc = S.nc, per = (W - 20) / nc >= 46 ? nc : Math.ceil(nc / 2), rows = Math.ceil(nc / per);
      const cw = Math.min(62, (W - 20) / per - 6), ch = Math.min(42, (topH - 52) / rows - 6);
      const x0 = (W - (per * (cw + 6) - 6)) / 2;
      return { x: x0 + (i % per) * (cw + 6), y: 28 + Math.floor(i / per) * (ch + 6), w: cw, h: ch };
    };
    const cleft = wide ? 50 : 40;
    const cs = g.coords({ xmin: 0, xmax: 80, ymin: 0, ymax: 28, left: cleft, top: topH + 14, width: W - cleft - 14, height: H - topH - 34 });
    const sumMask = m => { let s = 0; for (let i = 0; i < S.nc; i++) if ((m >> i) & 1) s += S.cards[i]; return s; };
    const setN = p => { S.n = api.clamp(Math.round(cs.fromX(p.x)), 10, 80); sN.value = S.n; S.focus = 'growth'; };
    const LOG2 = Math.log10(2);

    api.pointer({
      down(p) {
        for (let i = 0; i < S.nc; i++) {
          const r = cardRect(i);
          if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) { S.sel[i] = !S.sel[i]; S.bf.on = false; S.focus = 'cards'; return; }
        }
        if (cs.inside(p.x, p.y)) { dragN = true; setN(p); }
      },
      move(p) {
        let over = cs.inside(p.x, p.y);
        for (let i = 0; i < S.nc && !over; i++) { const r = cardRect(i); over = p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
        api.setCursor(over ? 'pointer' : 'default');
        if (dragN && p.down) setN(p);
      },
      up() { dragN = false; }
    });

    api.frame(dt => {
      t += dt;
      const total = Math.pow(2, S.nc) - 1;
      if (S.bf.on) {
        bfAcc += dt * Math.max(25, (total + 1) / 9);
        while (bfAcc >= 1 && S.bf.on) {
          bfAcc -= 1;
          S.bf.mask++; S.bf.tried++;
          if (sumMask(S.bf.mask) === S.T) { S.bf.on = false; S.bf.found = S.bf.mask; }
          else if (S.bf.mask >= total) S.bf.on = false;
        }
      } else bfAcc = 0;
      bBF.label = S.bf.on ? '⏸ 暂停搜索' : S.bf.found ? '↺ 重新暴力搜索' : S.bf.tried ? '▶ 继续暴力搜索' : '▶ 暴力搜索';
      const k = S.sel.filter(Boolean).length;
      const sum = S.cards.reduce((a, v, i) => a + (S.sel[i] ? v : 0), 0);
      const solved = k > 0 && sum === S.T;
      g.clear();

      // —— 卡片
      g.text(`目标 T = ${S.T}`, 12, 13, { size: 14, weight: 800, color: C.amber });
      g.text(`已选之和 = ${sum}`, W - 12, 13, { size: 14, weight: 800, color: solved ? C.emerald : C.sky, align: 'right' });
      const showBF = S.bf.on || S.bf.found;
      for (let i = 0; i < S.nc; i++) {
        const r = cardRect(i), on = S.sel[i];
        g.rect(r.x, r.y, r.w, r.h, { fill: on ? api.alpha(solved ? C.emerald : C.sky, 0.3) : C.panel, stroke: on ? (solved ? C.emerald : C.sky) : C.faint, width: on ? 2 : 1.2, radius: 8 });
        if (showBF && (S.bf.mask >> i) & 1) g.rect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, { stroke: C.violet, width: 2, radius: 10, dash: S.bf.found ? null : [4, 3] });
        g.text(String(S.cards[i]), r.x + r.w / 2, r.y + r.h / 2 + 1, { size: Math.min(18, r.h * 0.45), weight: 800, mono: true, color: on ? '#f8fafc' : C.text, align: 'center' });
      }
      if (S.bf.tried) {
        const msg = S.bf.found ? `暴力搜索：试到第 ${S.bf.tried} 个子集时找到答案（虚线框）` : `暴力搜索：已试 ${S.bf.tried} / ${total} 个子集，当前和 ${sumMask(S.bf.mask)}`;
        g.text(msg, W / 2, topH - 4, { size: 11, color: C.violet, align: 'center' });
      }

      // —— 增长对比图（对数刻度）
      cs.grid(null, { xstep: 10, ystep: 5 });
      g.line(cs.left, cs.Y(0), cs.left + cs.width, cs.Y(0), { color: C.axis, width: 1.2 });
      g.line(cs.left, cs.top, cs.left, cs.Y(0), { color: C.axis, width: 1.2 });
      for (let x = 0; x <= 80; x += 10) g.text(String(x), cs.X(x), cs.Y(0) + 10, { size: 10, color: C.dim, align: 'center', mono: true });
      for (let y = 0; y <= 25; y += 5) g.text('10' + sup(y), cs.left - 4, cs.Y(y), { size: 10, color: C.dim, align: 'right' });
      [[9, '1 秒'], [Math.log10(YEAR_S * 1e9), '1 年'], [Math.log10(1.38e10 * YEAR_S * 1e9), '宇宙年龄']].forEach(([y, lab]) => {
        g.line(cs.left, cs.Y(y), cs.left + cs.width, cs.Y(y), { color: C.dim, width: 1, dash: [3, 4], alpha: 0.7 });
        g.text(lab, cs.left + 4, cs.Y(y) - 7, { size: 10, color: C.dim });
      });
      g.text(wide ? '运算次数（按每秒 10⁹ 次估算耗时，对数刻度）' : '运算次数（对数刻度）', cs.left + cs.width - 2, cs.top - 7, { size: 10, color: C.muted, align: 'right' });
      g.text('n', cs.left + cs.width - 2, cs.Y(0) - 8, { size: 11, color: C.muted, align: 'right' });
      cs.plot(x => (x >= 1 ? 2 * Math.log10(x) : NaN), { color: C.sky, width: 2.2 });
      cs.plot(x => x * LOG2, { color: C.rose, width: 2.2 });
      g.text('n²', cs.X(76), cs.Y(2 * Math.log10(76)) - 9, { size: 12, weight: 800, color: C.sky, align: 'center' });
      g.text('2ⁿ', cs.X(68) - 10, cs.Y(68 * LOG2) - 4, { size: 12, weight: 800, color: C.rose, align: 'right' });
      const n = S.n, xn = cs.X(n), p2 = Math.pow(2, n);
      g.line(xn, cs.top, xn, cs.Y(0), { color: C.amber, width: 1.4, dash: [5, 4] });
      g.circle(xn, cs.Y(2 * Math.log10(n)), 5, { fill: C.sky, stroke: '#fff', width: 1.5 });
      g.circle(xn, cs.Y(n * LOG2), 6, { fill: C.rose, stroke: '#fff', width: 2 });
      const tag = (s, y, col, wt) => {
        const w = g.measure(s, { size: 10, weight: wt }) + 10;
        const right = xn + 9 + w <= W - 4;
        g.text(s, right ? xn + 9 : Math.max(cs.left + w, xn - 9), y, { size: 10, color: col, align: right ? 'left' : 'right', bg: C.panel, weight: wt });
      };
      tag(`n² = ${n * n} 次 → ${fmtTime(n * n / 1e9)}`, cs.Y(2 * Math.log10(n)) + 13, C.sky, 500);
      tag(`2ⁿ ≈ ${fmtBig(p2)} 次 → ${fmtTime(p2 / 1e9)}`, cs.Y(n * LOG2) - 13, C.rose, 700);

      api.readout([
        { k: '目标 T', v: String(S.T), c: C.amber },
        { k: '已选之和', v: String(sum), c: solved ? C.emerald : C.sky },
        { k: '验证代价', v: `${Math.max(0, k - 1)} 次加法 + 1 次比较`, c: C.emerald },
        { k: '暴力已试', v: `${S.bf.tried} / ${total}`, c: C.violet },
        { k: `n = ${n}`, v: `2ⁿ 需 ${fmtTime(p2 / 1e9)}`, c: C.rose }
      ]);

      const pnp = '子集和问题是 <b>NP 完全</b>问题：答案很好验证，但目前已知最好的通用算法仍需指数时间（例如“折半搜索”约 2<sup>n/2</sup> 步）。是否存在多项式时间的算法？没人知道——这就是悬而未决的 <b>P vs NP</b>（千禧年七大难题之一）。';
      if (S.focus === 'growth') {
        api.insight(`n = ${n}：多项式级的 n² 只要 ${n * n} 次运算（${fmtTime(n * n / 1e9)}）；暴力枚举 2ⁿ ≈ ${fmtBig(p2)} 个子集则要 <b>${fmtTime(p2 / 1e9)}</b>。${p2 / 1e9 < 1 ? 'n 还小时两者都很快，但' : ''}n 每加 1，2ⁿ 就翻一倍${p2 / 1e9 >= 3600 ? '——再快的计算机也追不上' : ''}。${pnp}`, n === 60 ? 'good' : 'info');
      } else if (solved) {
        api.insight(`找到了！<b>验证</b>它只需把 ${k} 个数加起来、和 T 比一下——这种“给出答案后能快速核对”的问题属于 <b>NP</b>。可要<b>找</b>出这组卡片，${S.nc} 张卡片共有 2${sup(S.nc)} = ${total + 1} 个子集，每多一张卡片就翻一倍。把下方的 n 拖到 60 看看。`, 'good');
      } else if (S.bf.on) api.insight(`暴力搜索：按顺序逐个检查子集（<b style="color:#a78bfa">紫色虚线框</b>是正在试的组合），每试一个都要做一次加法验证。`);
      else if (S.bf.found) api.insight(`暴力搜索在第 ${S.bf.tried} 个子集找到了答案；${S.nc} 张卡片最坏要试 2${sup(S.nc)} − 1 = ${total} 个。卡片一多，这种方法立刻失控。${pnp}`, 'warn');
      else api.insight('<b>点卡片</b>把它选上，让所选数字之和恰好等于目标 T。上方的和会立刻更新——<b>验证</b>一个答案只需几次加法。再试试「暴力搜索」，看计算机要试多少个子集才能<b>找到</b>答案。');

      if (solved) api.complete('subset');
      if (n === 60) api.complete('n60');
    });
  }

  defineLab('computation', {
    title: '图灵机与 P vs NP',
    intro: '图灵机是“算法”的数学定义：一条无限长的纸带、一个读写头、一张有限的规则表，每一步只<b>读一格、写一格、移一格、换状态</b>。有了它就能精确地问：哪些问题<b>能</b>算？要算<b>多久</b>？P vs NP 问的是：答案能被快速<b>验证</b>的问题（NP），是否都能被快速<b>求解</b>（P）？',
    modes: [
      { id: 'turing', label: '图灵机：二进制加一' },
      { id: 'pnp', label: '验证 vs 求解' }
    ],
    steps: {
      turing: [
        '用「起始值」滑块选一个二进制数（或<b>点击纸带上的数字</b>翻转 0/1）',
        '按「▶ 运行」或「单步」：读写头先<b style="color:#38bdf8">右移</b>到个位，再从右往左<b style="color:#fb923c">进位</b>',
        '下方规则表中<b style="color:#fbbf24">高亮</b>的是下一步要用的规则——机器只会查表'
      ],
      pnp: [
        '<b>点卡片</b>选择数字，让它们之和恰好等于目标 <b style="color:#fbbf24">T</b>——体会“验证”有多快',
        '点「暴力搜索」：计算机按顺序试遍所有子集，看看要试多少个',
        '拖动「假想卡片数 n」或在下方图上拖动，对比 <b style="color:#38bdf8">n²</b> 与 <b style="color:#fb7185">2ⁿ</b> 的增长和耗时'
      ]
    },
    missions: [
      { id: 'tm1011', text: '用图灵机把 1011 加 1，得到 1100' },
      { id: 'tm111', text: '从 111 开始，看进位一路传到最左边变成 1000' },
      { id: 'subset', text: '手动选出和恰好为 T 的卡片组合' },
      { id: 'n60', text: '把 n 调到 60，看暴力搜索要多少年' }
    ],
    setup(api) {
      if (api.mode === 'pnp') return compPNP(api);
      return compTuring(api);
    }
  });
})();
