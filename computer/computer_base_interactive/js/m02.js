// M02 数字电路与硬件实现：NAND 搭门与 CMOS、4 位加法器、触发器与时钟
{
  const { $, safe } = M;

  M.term('ripple', { n: '行波进位（ripple carry）', d: '把多个一位全加器首尾串起来做多位加法，每一位都要等右边那一位的进位算好才能定下结果，进位像波浪一样从低位传到高位。结构最简单，但位数越多越慢。', a: '像一排多米诺骨牌，最后一块要等前面所有骨牌倒完。', m: 'M02' });
  M.term('critpath', { n: '关键路径（critical path）', d: '电路里从输入到输出最慢的那条信号路径。时钟周期不能短于它的延迟，所以它直接决定芯片最高能跑多快。', a: '像流水线上最慢的那道工序，决定了整条线的节奏。', m: 'M02' });
  M.term('metastable', { n: '亚稳态（metastability）', d: '触发器在采样瞬间输入恰好在变化，输出既不是稳定的 0 也不是稳定的 1，要过一段不确定的时间才落到某一边。设计上靠满足建立 / 保持时间来避免。', a: '像把硬币竖着立在桌上，最终会倒向一边，但不知道哪边、多久。', m: 'M02' });

  const SUB = '₀₁₂₃₄';

  // ---------- 只用 NAND 搭出所有门 ----------
  safe('d-nand', () => {
    const svg = $('n-svg'), fig = svg.parentNode, msg = $('n-msg');
    const CIR = {
      not: { one: 1, ins: { A: 120 }, gates: [{ id: 'g1', c: 1, y: 120, a: 'A', b: 'A' }], f: a => !a, ex: 'Y = ¬A = NAND(A, A)' },
      and: { ins: { A: 76, B: 164 }, gates: [{ id: 'g1', c: 1, y: 120, a: 'A', b: 'B' }, { id: 'g2', c: 2, y: 120, a: 'g1', b: 'g1' }], f: (a, b) => a && b, ex: 'Y = A ∧ B = NOT(NAND(A, B))' },
      or: { ins: { A: 60, B: 180 }, gates: [{ id: 'g1', c: 1, y: 60, a: 'A', b: 'A' }, { id: 'g2', c: 1, y: 180, a: 'B', b: 'B' }, { id: 'g3', c: 2, y: 120, a: 'g1', b: 'g2' }], f: (a, b) => a || b, ex: 'Y = A ∨ B = NAND(¬A, ¬B)' },
      xor: { ins: { A: 50, B: 190 }, gates: [{ id: 'g1', c: 1, y: 120, a: 'A', b: 'B' }, { id: 'g2', c: 2, y: 60, a: 'A', b: 'g1' }, { id: 'g3', c: 2, y: 180, a: 'g1', b: 'B' }, { id: 'g4', c: 3, y: 120, a: 'g2', b: 'g3' }], f: (a, b) => a !== b, ex: 'Y = A ⊕ B（相同为 0，不同为 1）' },
      nor: { ins: { A: 60, B: 180 }, gates: [{ id: 'g1', c: 1, y: 60, a: 'A', b: 'A' }, { id: 'g2', c: 1, y: 180, a: 'B', b: 'B' }, { id: 'g3', c: 2, y: 120, a: 'g1', b: 'g2' }, { id: 'g4', c: 3, y: 120, a: 'g3', b: 'g3' }], f: (a, b) => !(a || b), ex: 'Y = ¬(A ∨ B) = NOT(OR)' }
    };
    let g = 'xor', view = 'gate', A = 0, B = 1;
    const GW = 58;

    const gateSVG = (x, y, on) =>
      `<path class="m02-g${on ? ' on' : ''}" d="M${x},${y - 22}H${x + 26}A22,22 0 0 1 ${x + 26},${y + 22}H${x}Z"/>` +
      `<circle class="m02-g" cx="${x + 53}" cy="${y}" r="5"/>` +
      `<text x="${x + 24}" y="${y + 5}" text-anchor="middle" class="tm">NAND</text>` +
      `<text x="${x + GW - 2}" y="${y - 12}" class="tb ${on ? 'tr' : 'tm'}">${on}</text>`;

    const drawGate = () => {
      const [w] = M.svgSize(svg, 245);
      const C = CIR[g], maxC = Math.max(...C.gates.map(q => q.c));
      const inX = 44, outX = w - 30, left = inX + 50, right = outX - 44 - GW;
      const colX = c => (maxC === 1 ? (left + right) / 2 : left + (c - 1) * (right - left) / (maxC - 1));
      const byId = {}; C.gates.forEach(q => { byId[q.id] = q; });
      const v = { A, B };
      C.gates.forEach(q => { v[q.id] = +!(v[q.a] && v[q.b]); });
      const src = id => (id in C.ins ? [inX + 14, C.ins[id]] : [colX(byId[id].c) + GW, byId[id].y]);
      const fan = {};
      C.gates.forEach(q => [q.a, q.b].forEach(s => { fan[s] = (fan[s] || 0) + 1; }));
      const ws = [], ds = [];
      C.gates.forEach(q => {
        const gx = colX(q.c);
        [[q.a, q.y - 10], [q.b, q.y + 10]].forEach(([s, py]) => {
          const [sx, sy] = src(s), on = v[s];
          if (sy === py) ws.push([on, `M${sx},${sy}H${gx}`]);
          else {
            const mx = Math.round((sx + gx) / 2);
            ws.push([on, `M${sx},${sy}H${mx}V${py}H${gx}`]);
            if (fan[s] > 1) ds.push(`<circle cx="${mx}" cy="${sy}" r="3.5" class="m02-d${on}"/>`);
          }
        });
      });
      const last = C.gates[C.gates.length - 1], y = v[last.id];
      ws.push([y, `M${colX(last.c) + GW},${last.y}H${outX - 16}`]);
      ws.sort((p, q) => p[0] - q[0]);
      const inp = id => {
        const yy = C.ins[id], on = v[id];
        return `<g class="m02-hit" data-in="${id}" tabindex="0" role="button" aria-label="输入 ${id}，当前 ${on}，点击切换">` +
          `<rect x="${inX - 14}" y="${yy - 14}" width="28" height="28" class="${on ? 'f-red s-red' : 'f-card s-ink'}" stroke-width="1.8"/>` +
          `<text x="${inX}" y="${yy + 5}" text-anchor="middle" class="tb${on ? ' tw' : ''}">${on}</text>` +
          `<text x="${inX - 22}" y="${yy + 6}" text-anchor="end" class="tb tser" style="font-size:18px">${id}</text></g>`;
      };
      svg.innerHTML =
        ws.map(([on, d]) => `<path class="m02-w${on}" d="${d}"/>`).join('') + ds.join('') +
        C.gates.map(q => gateSVG(colX(q.c), q.y, v[q.id])).join('') +
        Object.keys(C.ins).map(inp).join('') +
        `<circle cx="${outX}" cy="${last.y}" r="16" class="${y ? 'f-red s-red' : 'f-card s-ink'}" stroke-width="1.8"/>` +
        `<text x="${outX}" y="${last.y + 5}" text-anchor="middle" class="tb${y ? ' tw' : ''}">${y}</text>` +
        `<text x="${outX}" y="${last.y - 24}" text-anchor="middle" class="tb tser" style="font-size:18px">Y</text>`;
      msg.innerHTML = `${C.ex}。现在 A = ${A}${C.one ? '' : `，B = ${B}`}，输出 <b style="color:var(--red)">Y = ${y}</b>。`;
    };

    // 单个 CMOS NAND：两个 PMOS 并联接电源，两个 NMOS 串联接地
    const drawCmos = () => {
      const [w] = M.svgSize(svg, 290);
      const dx = Math.max(70, Math.min(90, w * 0.18)), cx = w / 2 - 12;
      const yV = 40, yN = 124, yM = 192, yG = 258, lampX = cx + dx + 64;
      const pa = !A, pb = !B, na = !!A, nb = !!B;
      const up = pa || pb, down = na && nb, Y = up ? 1 : 0;
      const nodeCls = Y ? 'm02-w1' : 'm02-wg';
      const midCls = nb ? 'm02-wg' : na ? nodeCls : 'm02-w0';
      // mir：栅极画在右边（PB），让两个 PMOS 的标签各占一侧
      const tr = (x, y1, y2, isP, nm, on, topCls, botCls, hot, mir) => {
        const m = (y1 + y2) / 2, c1 = m - 17, c2 = m + 17, val = nm === 'A' ? A : B, k = mir ? 1 : -1;
        const lead = isP
          ? `<circle cx="${x + k * 15}" cy="${m}" r="4.5" class="f-card s-ink" stroke-width="1.6"/><path class="m02-w${val}" d="M${x + k * 19.5},${m}H${x + k * 40}"/>`
          : `<path class="m02-w${val}" d="M${x + k * 10},${m}H${x + k * 40}"/>`;
        return `<path class="${topCls}" d="M${x},${y1}V${c1}"/><path class="${botCls}" d="M${x},${c2}V${y2}"/>` +
          `<path class="m02-ch${on ? ' on' : ''}${hot ? ' hot' : ''}" d="M${x},${c1}V${c2}"/>` +
          `<path class="s-ink" stroke-width="2.5" d="M${x + k * 10},${c1 + 2}V${c2 - 2}"/>` + lead +
          `<text x="${x + k * 44}" y="${m + 5}" text-anchor="${mir ? 'start' : 'end'}" class="tb${val ? ' tr' : ''}">${nm}=${val}</text>` +
          `<text x="${x - k * 9}" y="${m + 5}" text-anchor="${mir ? 'end' : 'start'}" class="${on ? 'tb' : 'tm'}">${isP ? 'P' : 'N'}${nm} ${on ? '导通' : '断开'}</text>`;
      };
      svg.innerHTML =
        `<text x="${cx}" y="${yV - 12}" text-anchor="middle" class="tr tb">电源 VDD = 1</text>` +
        `<path class="m02-w1" d="M${cx - dx - 24},${yV}H${cx + dx + 24}"/>` +
        tr(cx - dx, yV, yN, true, 'A', pa, 'm02-w1', pa ? 'm02-w1' : nodeCls, true) +
        tr(cx + dx, yV, yN, true, 'B', pb, 'm02-w1', pb ? 'm02-w1' : nodeCls, true, true) +
        `<path class="${nodeCls}" d="M${cx - dx},${yN}H${lampX - 16}"/>` +
        [cx - dx, cx, cx + dx].map(x => `<circle cx="${x}" cy="${yN}" r="3.5" class="${Y ? 'f-red' : 'f-slate'}"/>`).join('') +
        tr(cx, yN, yM, false, 'A', na, nodeCls, midCls, false) +
        tr(cx, yM, yG, false, 'B', nb, midCls, 'm02-wg', false) +
        `<path class="s-ink" stroke-width="2" d="M${cx - 16},${yG}H${cx + 16}M${cx - 10},${yG + 6}H${cx + 10}M${cx - 4},${yG + 12}H${cx + 4}"/>` +
        `<text x="${cx + 22}" y="${yG + 10}" class="ts tb">地 GND = 0</text>` +
        `<circle cx="${lampX}" cy="${yN}" r="16" class="${Y ? 'f-red s-red' : 'f-card s-ink'}" stroke-width="1.8"/>` +
        `<text x="${lampX}" y="${yN + 5}" text-anchor="middle" class="tb${Y ? ' tw' : ''}">${Y}</text>` +
        `<text x="${lampX + 22}" y="${yN + 6}" class="tb tser" style="font-size:18px">Y</text>`;
      msg.innerHTML = down
        ? 'A、B 都是 1：下面串联的两个 NMOS 都导通，Y 被接到地，<b style="color:var(--red)">Y = 0</b>；上面两个 PMOS 都断开，电源那条路不通。'
        : `${[!A ? 'A = 0 让 PA 导通' : '', !B ? 'B = 0 让 PB 导通' : ''].filter(Boolean).join('，')}（PMOS 在输入为 0 时导通），Y 被接到电源，<b style="color:var(--red)">Y = 1</b>；下面串联的 NMOS 至少有一个断开，通往地的路被切断。`;
    };

    const drawTT = () => {
      const C = view === 'cmos' ? null : CIR[g], one = C && C.one;
      const f = C ? C.f : (a, b) => !(a && b);
      const rows = one ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
      $('n-tt').innerHTML = `<thead><tr><th>A</th>${one ? '' : '<th>B</th>'}<th>Y</th></tr></thead><tbody>` +
        rows.map(r => {
          const y = +!!f(!!r[0], !!r[1]), cur = r[0] === A && (one || r[1] === B);
          return `<tr class="${cur ? 'cur' : ''}" data-a="${r[0]}" data-b="${one ? B : r[1]}" tabindex="0"><td>${r[0]}</td>${one ? '' : `<td>${r[1]}</td>`}<td class="${y ? 'y' : ''}">${y}</td></tr>`;
        }).join('') + '</tbody>';
      const n = C ? C.gates.length : 1;
      $('n-cnt').textContent = n;
      $('n-tr').textContent = n * 4;
      const nb = $('n-b');
      nb.disabled = !!one;
      nb.style.opacity = one ? 0.4 : '';
    };
    const sync = () => {
      [['n-a', A], ['n-b', B]].forEach(([id, x]) => { const b = $(id); b.setAttribute('aria-pressed', !!x); b.querySelector('em').textContent = x; });
    };
    const draw = () => { sync(); drawTT(); if (view === 'cmos') drawCmos(); else drawGate(); };

    svg.addEventListener('click', e => {
      const t = e.target.closest('[data-in]'); if (!t) return;
      if (t.dataset.in === 'A') A ^= 1; else B ^= 1;
      draw();
      const again = svg.querySelector(`[data-in="${t.dataset.in}"]`); if (again && document.activeElement === document.body) again.focus();
    });
    M.keyClick(svg, '[data-in]');
    $('n-tt').addEventListener('click', e => {
      const r = e.target.closest('tr[data-a]'); if (!r) return;
      A = +r.dataset.a; B = +r.dataset.b; draw();
    });
    M.keyClick($('n-tt'), 'tr[data-a]');
    $('n-a').onclick = () => { A ^= 1; draw(); };
    $('n-b').onclick = () => { B ^= 1; draw(); };
    M.seg('n-gate', d => { g = d.g; if (view === 'cmos') { view = 'gate'; $('n-view').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === 'gate')); } draw(); });
    M.seg('n-view', d => { view = d.v; draw(); });
    M.watch(fig, draw);
    draw();
  });

  // ---------- 4 位行波进位加法器 ----------
  safe('d-adder', () => {
    const svg = $('a-svg'), fig = svg.parentNode, msg = $('a-msg');
    let A = 7, B = 1, lvl = 3, sel = 1, timer = null;

    const mkBits = (id, nm) => {
      $(id).innerHTML = `<b>${nm}</b>` + [3, 2, 1, 0].map(i =>
        `<button class="bit" data-i="${i}" aria-pressed="false" aria-label="${nm} 的第 ${i} 位"><b>0</b><span>${nm.toLowerCase()}${SUB[i]}</span></button>`).join('') +
        `<output id="${id}-v">0</output>`;
    };
    mkBits('a-A', 'A'); mkBits('a-B', 'B');

    const calc = () => {
      const c = [0], s = [], dep = [0];
      for (let i = 0; i < 4; i++) {
        const a = (A >> i) & 1, b = (B >> i) & 1;
        s[i] = a ^ b ^ c[i];
        c[i + 1] = (a & b) | (c[i] & (a ^ b));
        dep[i + 1] = a !== b ? dep[i] + 1 : 1;   // 只有“传递”位要等右边的进位
      }
      return { c, s, chain: Math.max(...dep) };
    };

    const draw = () => {
      const [w] = M.svgSize(svg, 250);
      const narrow = w < 480, lm = narrow ? 46 : 66, rm = narrow ? 40 : 60;
      const slot = (w - lm - rm) / 4, bw = Math.min(100, slot * 0.62), bh = 64, by = 76, wy = by + 36;
      const cx = i => w - rm - slot * (i + 0.5);
      const { c, s, chain } = calc();
      const kn = i => i <= lvl;              // 第 i 个全加器已算出
      const ckn = i => i === 0 || kn(i - 1); // 进位 c_i 已就绪
      let o = '';
      for (let i = 0; i <= 4; i++) {
        const x1 = i === 0 ? w - 4 : cx(i - 1) - bw / 2, x2 = i === 4 ? 4 : cx(i) + bw / 2, k = ckn(i);
        o += `<path class="${k ? 'm02-w' + c[i] : 'm02-wq'}" d="M${x1},${wy}H${x2}"/>`;
        const gap = Math.abs(x1 - x2), t = gap >= 44 ? `c${SUB[i]}=${k ? c[i] : '?'}` : (k ? c[i] : '?');
        o += `<text x="${(x1 + x2) / 2}" y="${wy - 8}" text-anchor="middle" class="tb ${k && c[i] ? 'tr' : 'tm'}">${t}</text>`;
        if (i === 4 && k && c[4]) o += `<text x="6" y="${wy + 22}" class="tr tb">溢出</text>`;
      }
      for (let i = 0; i < 4; i++) {
        const x = cx(i), a = (A >> i) & 1, b = (B >> i) & 1, k = kn(i);
        [[a, x - bw / 4, 'a'], [b, x + bw / 4, 'b']].forEach(([v, xx, nm]) => {
          o += `<path class="m02-w${v}" d="M${xx},${34}V${by}"/><text x="${xx}" y="26" text-anchor="middle" class="tb ${v ? 'tr' : 'tm'}">${v}</text>`;
        });
        o += `<g class="m02-hit" data-fa="${i}" tabindex="0" role="button" aria-label="全加器 ${i}，查看内部计算">` +
          `<rect x="${x - bw / 2}" y="${by}" width="${bw}" height="${bh}" class="f-card ${sel === i ? 's-red' : 's-ink'}" stroke-width="${sel === i ? 3 : 1.6}" ${k ? '' : 'stroke-dasharray="5 4"'}/>` +
          `<text x="${x}" y="${by + 42}" text-anchor="middle" class="tb tser" style="font-size:16px">FA${SUB[i]}</text>` +
          `<text x="${x - bw / 4}" y="${by + 17}" text-anchor="middle" class="tm">a</text><text x="${x + bw / 4}" y="${by + 17}" text-anchor="middle" class="tm">b</text>` +
          (bw >= 84 ? `<text x="${x}" y="${by + 58}" text-anchor="middle" class="tm">全加器</text>` : '') + '</g>';
        const sv = k ? s[i] : '?';
        o += `<path class="${k ? 'm02-w' + s[i] : 'm02-wq'}" d="M${x},${by + bh}V${by + bh + 32}"/>` +
          `<circle cx="${x}" cy="${by + bh + 48}" r="15" class="${k && s[i] ? 'f-red s-red' : k ? 'f-card s-ink' : 'f-pale s-rule'}" stroke-width="1.8"/>` +
          `<text x="${x}" y="${by + bh + 53}" text-anchor="middle" class="tb${k && s[i] ? ' tw' : ''}">${sv}</text>` +
          `<text x="${x}" y="${by + bh + 84}" text-anchor="middle" class="tm">s${SUB[i]}</text>`;
      }
      svg.innerHTML = o;

      // 侧栏
      [['a-A', A], ['a-B', B]].forEach(([id, v]) => {
        $(id).querySelectorAll('button').forEach(b => { const on = (v >> +b.dataset.i) & 1; b.setAttribute('aria-pressed', !!on); b.querySelector('b').textContent = on; });
        $(id + '-v').textContent = '= ' + v;
      });
      const sum = A + B, r4 = sum & 15;
      $('a-sum').innerHTML = c[4] ? `1 ${r4.toString(2).padStart(4, '0')} = ${sum}` : `${r4.toString(2).padStart(4, '0')} = ${sum}`;
      $('a-chain').textContent = `${chain} 级`;
      const a = (A >> sel) & 1, b = (B >> sel) & 1, ci = c[sel], x = a ^ b;
      $('a-fa').innerHTML = `<b>FA${SUB[sel]}</b>：a = ${a}，b = ${b}，c<sub>in</sub> = ${ci}<br>s = a ⊕ b ⊕ c<sub>in</sub> = ${a} ⊕ ${b} ⊕ ${ci} = <b>${s[sel]}</b><br>c<sub>out</sub> = a·b + c<sub>in</sub>·(a ⊕ b) = ${a}·${b} + ${ci}·${x} = <b>${c[sel + 1]}</b>`;
      if (lvl >= 3 && !timer) msg.innerHTML = c[4] ? `<span style="color:var(--red)">结果超过 15，4 位装不下：第 5 位进位 c₄ = 1，即溢出。</span>` : (chain >= 3 ? `进位一路从 FA₀ 传到了高位，这次要等 ${chain} 级。最坏情况（如 1111 + 0001）要等满 4 级。` : '最坏情况（如 1111 + 0001）进位要从最低位一路传到最高位，等满 4 级。');
    };

    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    const go = () => {
      stop();
      if (M.RM()) { lvl = 3; draw(); msg.textContent = '（已关闭动画）每一级都要等右边的进位，4 级依次算完。'; return; }
      lvl = -1; draw();
      msg.textContent = '只有 c₀ = 0 就绪，4 个全加器的输入 a、b 都到了，但它们都在等右边的进位…';
      timer = setInterval(() => {
        lvl++;
        const { c, s } = calc();
        if (lvl >= 3) { stop(); lvl = 3; }
        draw();
        msg.innerHTML = lvl < 3 ? `FA${SUB[lvl]} 拿到 c${SUB[lvl]} = ${c[lvl]}，算出 s${SUB[lvl]} = ${s[lvl]}，把 c${SUB[lvl + 1]} = ${c[lvl + 1]} 交给左边。` : `FA₃ 最后算完：一共等了 4 级。位数是 64 的话，就要等 64 级。`;
      }, 750);
    };

    const flip = (id, e) => {
      const b = e.target.closest('button'); if (!b) return;
      const m = 1 << +b.dataset.i;
      if (id === 'A') A ^= m; else B ^= m;
      stop(); lvl = 3; draw();
    };
    $('a-A').addEventListener('click', e => flip('A', e));
    $('a-B').addEventListener('click', e => flip('B', e));
    svg.addEventListener('click', e => { const t = e.target.closest('[data-fa]'); if (!t) return; sel = +t.dataset.fa; draw(); });
    M.keyClick(svg, '[data-fa]');
    $('a-go').onclick = go;
    M.watch(fig, draw);
    draw();
  });

  // ---------- 时钟、触发器与寄存器 ----------
  safe('d-ff', () => {
    const cv = $('ff-cv'), fig = cv.parentNode, msg = $('ff-msg'), autoB = $('ff-auto');
    const STEP = 6, LBL = 84, RH = 42, TOP = 6;
    const ROWS = [['clk', 'CLK 时钟'], ['d', 'D 输入'], ['nd', '¬D 组合'], ['q', 'Q 触发器'], ['cnt', '计数器']];
    const H = TOP + RH * ROWS.length + 4;
    const S = { clk: 1, d: 1, q: 0, cnt: 0, tick: 0, auto: true, hi: 0, lastD: -99, lastEdge: -99, msgT: -99 };
    const hist = [];
    let timer = null, shown = false;

    const say = (t, red) => { msg.textContent = t; msg.style.color = red ? 'var(--red)' : ''; S.msgT = S.tick; };
    const step = () => {
      S.tick++;
      const prev = S.clk;
      if (S.auto) S.clk = S.tick % 10 < 5 ? 1 : 0;
      else { S.clk = S.hi > 0 ? 1 : 0; if (S.hi > 0) S.hi--; }
      let edge = false, viol = null;
      if (!prev && S.clk) {
        edge = true;
        if (S.tick - S.lastD <= 1) viol = 'setup';
        S.q = S.d; S.cnt = (S.cnt + 1) & 15; S.lastEdge = S.tick;
        if (viol && shown) say('D 在上升沿前一刻才变：违反建立时间。真实电路里 Q 可能进入亚稳态，演示中仍按边沿时的 D 采样。', true);
      }
      hist.push({ clk: S.clk, d: S.d, nd: 1 - S.d, q: S.q, cnt: S.cnt, edge, viol });
      if (hist.length > 400) hist.shift();
      if (shown && S.tick - S.msgT > 40 && msg.textContent) msg.textContent = '';
    };
    const toggleD = () => {
      S.d ^= 1;
      if (S.lastEdge === S.tick && hist.length) {
        hist[hist.length - 1].viol = 'hold';
        if (shown) say('D 在上升沿刚过就变：违反保持时间。真实电路里 Q 可能出错，演示中仍按边沿时的 D 采样。', true);
      }
      S.lastD = S.tick;
    };

    // 预先跑一段：自动时钟下 D 变了几次，Q 在下一个上升沿才跟上
    const script = { 6: 1, 23: 1, 36: 1, 47: 1, 63: 1, 76: 1 };
    for (let t = 0; t < 95; t++) { if (script[S.tick]) toggleD(); step(); }
    shown = true;

    const draw = () => {
      const [ctx, w] = M.canvas(cv, H);
      const ink = M.col('--ink'), mute = M.col('--mute'), red = M.col('--red'), slate = M.col('--slate'), rule = M.col('--rule'), rs = M.col('--rs');
      const cols = Math.max(10, Math.floor((w - LBL - 10) / STEP)), data = hist.slice(-cols);
      const x0 = w - 10 - data.length * STEP;
      ctx.font = '13px Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ROWS.forEach(([, nm], r) => {
        const y = TOP + r * RH;
        ctx.fillStyle = r === 3 ? red : mute;
        ctx.fillText(nm, 4, y + RH / 2);
        ctx.strokeStyle = rule; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(LBL - 4, y + RH - 1); ctx.lineTo(w - 4, y + RH - 1); ctx.stroke();
      });
      data.forEach((s, i) => {
        const x = x0 + i * STEP;
        if (s.viol) { ctx.fillStyle = rs; ctx.fillRect(x - 9, TOP + RH + 2, 18, RH * 3 - 6); }
        if (s.edge) {
          ctx.strokeStyle = rule; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
          ctx.beginPath(); ctx.moveTo(x, TOP); ctx.lineTo(x, TOP + RH * 4); ctx.stroke(); ctx.setLineDash([]);
        }
      });
      const wave = (k, r, col, lw) => {
        const hi = TOP + r * RH + 9, lo = TOP + r * RH + RH - 9;
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'miter';
        ctx.beginPath();
        data.forEach((s, i) => { const x = x0 + i * STEP, y = s[k] ? hi : lo; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); ctx.lineTo(x + STEP, y); });
        ctx.stroke();
      };
      wave('clk', 0, ink, 2); wave('d', 1, slate, 2.5); wave('nd', 2, mute, 2); wave('q', 3, red, 3);
      // 计数器：总线画法，每段写上数值
      const yt = TOP + 4 * RH + 9, yb = TOP + 5 * RH - 9, ym = (yt + yb) / 2;
      let i0 = 0;
      ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.fillStyle = ink;
      for (let i = 1; i <= data.length; i++) {
        if (i < data.length && data[i].cnt === data[i0].cnt) continue;
        const xs = x0 + i0 * STEP, xe = x0 + i * STEP;
        ctx.beginPath();
        ctx.moveTo(xs, ym); ctx.lineTo(xs + 3, yt); ctx.lineTo(xe - 3, yt); ctx.lineTo(xe, ym); ctx.lineTo(xe - 3, yb); ctx.lineTo(xs + 3, yb); ctx.closePath();
        ctx.stroke();
        if (xe - xs >= 20) { ctx.textAlign = 'center'; ctx.fillText(String(data[i0].cnt), (xs + xe) / 2, ym + 1); ctx.textAlign = 'start'; }
        i0 = i;
      }
      // 读数
      const b = $('ff-d');
      b.setAttribute('aria-pressed', !!S.d); b.querySelector('em').textContent = S.d;
      $('ff-nd').textContent = 1 - S.d;
      $('ff-q').textContent = S.q;
      $('ff-c').textContent = `${S.cnt.toString(2).padStart(4, '0')} = ${S.cnt}`;
      autoB.setAttribute('aria-pressed', S.auto);
    };

    const tick = () => { step(); draw(); };
    const run = on => {
      if (timer) { clearInterval(timer); timer = null; }
      if (on && !M.RM()) timer = setInterval(tick, 100);
    };
    const burst = n => { for (let i = 0; i < n; i++) step(); draw(); };   // 减少动态效果时：一次走完

    $('ff-d').onclick = () => { toggleD(); if (M.RM()) burst(3); else draw(); };
    $('ff-tick').onclick = () => {
      if (S.auto) { S.auto = false; S.clk = 0; }
      if (S.clk === 0 && S.hi === 0) S.hi = 3;
      if (M.RM()) burst(8); else draw();
    };
    autoB.onclick = () => {
      if (M.RM()) { S.auto = true; burst(20); S.auto = false; say('（已关闭动画）自动时钟一次走了两个周期。'); draw(); return; }
      S.auto = !S.auto; if (!S.auto) S.hi = 0; draw();
    };
    $('ff-reset').onclick = () => { S.cnt = 0; if (M.RM()) burst(1); else draw(); };
    if (M.RM()) S.auto = false;
    M.visible(fig, v => run(v));
    M.watch(fig, draw);
    M.onTheme(draw);
    draw();
  });
}
