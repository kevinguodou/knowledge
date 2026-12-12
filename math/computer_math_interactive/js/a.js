// A 数学语言与逻辑
M.safe('d-truth', () => {
  let p = true, q = false;
  const bp = M.$('t-p'), bq = M.$('t-q'), res = M.$('t-res'), tab = M.$('t-tab');
  const ops = [
    ['p ∧ q', 'p 且 q', (p, q) => p && q, 'p && q'],
    ['p ∨ q', 'p 或 q', (p, q) => p || q, 'p || q'],
    ['¬p', '非 p', p => !p, '!p'],
    ['p → q', '若 p 则 q', (p, q) => !p || q, '!p || q'],
    ['¬q → ¬p', '逆否命题', (p, q) => q || !p, 'q || !p'],
    ['q → p', '逆命题', (p, q) => !q || p, '!q || p'],
  ];
  const T = v => v ? '真' : '假';
  const rows = [[true, true], [true, false], [false, true], [false, false]];
  const render = () => {
    bp.setAttribute('aria-pressed', p); bq.setAttribute('aria-pressed', q);
    bp.querySelector('em').textContent = T(p); bq.querySelector('em').textContent = T(q);
    res.innerHTML = ops.map(([f, n, fn, code]) => {
      const v = fn(p, q);
      return `<div class="tv ${v ? 'y' : ''}"><span>${n}</span><b>${f}</b><code>${code}</code><i>${T(v)}</i></div>`;
    }).join('');
    tab.innerHTML = `<thead><tr><th>p</th><th>q</th>${ops.map((o, i) => `<th class="${i === 3 || i === 4 ? 'eq' : ''}">${o[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(([a, b], i) => `<tr data-i="${i}" class="${a === p && b === q ? 'cur' : ''}"><td>${T(a)}</td><td>${T(b)}</td>${ops.map(o => { const v = o[2](a, b); return `<td class="${v ? 'y' : ''}">${T(v)}</td>`; }).join('')}</tr>`).join('')}</tbody>`;
  };
  bp.onclick = () => { p = !p; render(); };
  bq.onclick = () => { q = !q; render(); };
  tab.onclick = e => { const tr = e.target.closest('tr[data-i]'); if (!tr) return; [p, q] = rows[+tr.dataset.i]; render(); };
  render();
});

M.safe('d-venn', () => {
  const svg = M.$('v-svg');
  const names = ['阿杰', '小美', '大伟', '婷婷', '小林', '佳佳', '阿峰', '子豪', '老王', '小雨', '思思', '浩然'];
  // 0 都不在，1 只在 F，2 同时在 F 和 B，3 只在 B
  const mem = [1, 1, 1, 2, 2, 1, 3, 3, 0, 0, 0, 0];
  const inF = i => mem[i] === 1 || mem[i] === 2, inB = i => mem[i] === 2 || mem[i] === 3;
  const OPS = {
    u: ['F ∪ B', '好友或在黑名单里的人', (f, b) => f || b, 'Set<String> r = new HashSet<>(F);\nr.addAll(B);     // 并集'],
    i: ['F ∩ B', '既是好友又被拉黑的人', (f, b) => f && b, 'Set<String> r = new HashSet<>(F);\nr.retainAll(B);  // 交集'],
    d: ['F − B', '能看到我动态的好友', (f, b) => f && !b, 'Set<String> r = new HashSet<>(F);\nr.removeAll(B);  // 差集'],
    e: ['B − F', '被拉黑的非好友', (f, b) => b && !f, 'Set<String> r = new HashSet<>(B);\nr.removeAll(F);  // 差集'],
    c: ['∁F', '不是好友的人（U 中 F 的补集）', f => !f, 'Set<String> r = new HashSet<>(U);\nr.removeAll(F);  // 补集'],
  };
  let op = 'd';
  const draw = () => {
    const [w, h] = M.svgSize(svg, w => M.clamp(w * 0.68, 300, 400));
    const top = 30, bot = 62, ch = h - top - bot;
    const cy = top + ch / 2, r = Math.min(w * 0.22, ch / 2 - 2), d = r * 1.1;
    const fx = w / 2 - d / 2, bx = w / 2 + d / 2;
    const cF = a => `<circle cx="${fx}" cy="${cy}" r="${r}" ${a}/>`, cB = a => `<circle cx="${bx}" cy="${cy}" r="${r}" ${a}/>`;
    const U = a => `<rect x="4" y="4" width="${w - 8}" height="${h - 8}" ${a}/>`;
    const W = 'fill="#fff"', K = 'fill="#000"';
    const mk = { u: cF(W) + cB(W), d: cF(W) + cB(K), e: cB(W) + cF(K), c: U(W) + cF(K) };
    let s = `<defs><clipPath id="v-cf">${cF('')}</clipPath>${op !== 'i' ? `<mask id="v-mk">${mk[op]}</mask>` : ''}</defs>`;
    s += U('class="f-card s-rule" stroke-width="1"');
    s += op === 'i' ? cB('class="f-rs" clip-path="url(#v-cf)"') : U('class="f-rs" mask="url(#v-mk)"');
    s += cF('class="f-no s-ink" stroke-width="2"') + cB('class="f-no s-slate" stroke-width="2"');
    s += `<text x="12" y="22" class="tm">U 全体用户</text>`;
    s += `<text x="${fx - r * 0.55}" y="${cy - r - 6}" text-anchor="middle" class="tb">F 好友</text>`;
    s += `<text x="${bx + r * 0.55}" y="${cy - r - 6}" text-anchor="middle" class="tb ts">B 黑名单</text>`;
    // 每个区域里的人
    const groups = [[], [], [], []];
    mem.forEach((m, i) => groups[m].push(i));
    const place = [];
    const col = (list, x, spread) => {
      const two = list.length > 4, rows = two ? Math.ceil(list.length / 2) : list.length;
      list.forEach((i, j) => {
        const c = two ? j % 2 : 0, rr = two ? Math.floor(j / 2) : j;
        place[i] = [x + (two ? (c ? spread : -spread) : 0), cy + (rr - (rows - 1) / 2) * 28];
      });
    };
    col(groups[1], fx - r * 0.5, r * 0.26);
    col(groups[2], w / 2, r * 0.2);
    col(groups[3], bx + r * 0.5, r * 0.26);
    const g0 = groups[0], per = Math.max(1, Math.ceil(g0.length / 2)), rowsN = Math.ceil(g0.length / per);
    g0.forEach((i, j) => {
      const rr = Math.floor(j / per), c = j % per, n = Math.min(per, g0.length - rr * per);
      place[i] = [(c + 1) * w / (n + 1), h - bot + 18 + rr * 26 + (rowsN === 1 ? 10 : 0)];
    });
    const fn = OPS[op][2];
    names.forEach((nm, i) => {
      const [x, y] = place[i], on = fn(inF(i), inB(i));
      s += `<g class="usr" data-i="${i}" tabindex="0" role="button" aria-label="${nm}，点击换区域" style="cursor:pointer">
        <rect x="${x - 26}" y="${y - 13}" width="52" height="26" class="hit"/>
        <circle cx="${x - 17}" cy="${y}" r="5" class="${on ? 'f-red' : 'f-mute'}"/>
        <text x="${x - 9}" y="${y + 5}" class="${on ? 'tb tr' : ''}">${nm}</text></g>`;
    });
    svg.innerHTML = s;
  };
  const info = () => {
    const [sym, what, fn, code] = OPS[op];
    const r = names.filter((_, i) => fn(inF(i), inB(i)));
    const nF = names.filter((_, i) => inF(i)).length, nB = names.filter((_, i) => inB(i)).length;
    const nI = names.filter((_, i) => inF(i) && inB(i)).length;
    M.$('v-count').textContent = r.length;
    M.$('v-what').textContent = `|${sym}|：${what}`;
    M.$('v-out').textContent = `${sym} = { ${r.join('、') || '空集'} }`;
    M.$('v-code').textContent = code;
    M.$('v-ie').textContent = `|F ∪ B| = ${nF} + ${nB} − ${nI} = ${nF + nB - nI}`;
  };
  const all = () => { draw(); info(); };
  M.seg('v-ops', dset => { op = dset.op; all(); });
  svg.addEventListener('click', e => {
    const g = e.target.closest('.usr'); if (!g) return;
    const i = +g.dataset.i; mem[i] = (mem[i] + 1) % 4; all();
    const n = svg.querySelector(`.usr[data-i="${i}"]`); if (n && e.detail === 0) n.focus();
  });
  M.keyClick(svg, '.usr');
  M.watch(svg.parentElement, draw);
  all();
});

M.safe('d-ind', () => {
  const svg = M.$('i-svg'), msg = M.$('i-msg');
  const N = 12;
  let ang = Array(N).fill(0), started = Array(N).fill(false), raf = 0, last = 0, geo = null;
  const brk = () => +M.$('i-step').value;   // 0 表示没有断点
  const base = () => M.$('i-base').getAttribute('aria-pressed') === 'true';
  const layout = w => {
    const k = brk(), units = N + (k ? 1.6 : 0), sp = (w - 40) / units;
    const dw = M.clamp(sp * 0.26, 7, 16), dh = M.clamp(sp * 1.55, 46, 108);
    const xs = Array.from({ length: N }, (_, i) => 20 + sp * (i + 0.5 + (k && i >= k ? 1.6 : 0)));
    const maxA = xs.map((x, i) => {
      if (i === N - 1 || (k && i === k - 1)) return 84;
      const gap = xs[i + 1] - x - dw;
      return Math.asin(M.clamp(gap / dh, 0, 1)) * 180 / Math.PI;
    });
    return { sp, dw, dh, xs, maxA };
  };
  const draw = () => {
    const [w, h] = M.svgSize(svg, w => M.clamp((w - 40) / N * 1.55, 46, 108) + 62);
    geo = layout(w);
    const { dw, dh, xs } = geo, g = h - 34;
    let s = `<line x1="8" y1="${g}" x2="${w - 8}" y2="${g}" class="s-ink" stroke-width="2"/>`;
    const k = brk();
    if (k) s += `<text x="${(xs[k - 1] + xs[k]) / 2}" y="${g + 26}" text-anchor="middle" class="tr tb">断了</text>`;
    xs.forEach((x, i) => {
      const a = ang[i], fallen = a > 1;
      s += `<rect x="${x - dw / 2}" y="${g - dh}" width="${dw}" height="${dh}" transform="rotate(${a.toFixed(2)} ${x + dw / 2} ${g})" class="${fallen ? 'f-red' : 'f-ink'}"/>`;
      if (!(k && (i === k - 1 || i === k))) s += `<text x="${x}" y="${g + 20}" text-anchor="middle" class="tm">${i + 1}</text>`;
    });
    svg.innerHTML = s;
  };
  const finish = () => {
    const k = brk(), n = ang.filter(a => a > 1).length;
    if (!base()) msg.textContent = '第 1 块根本没被推倒：后面排得再好，也一块都不会倒。只有归纳步，证明不成立。';
    else if (k) msg.textContent = `前 ${n} 块倒了，但第 ${k} 块够不着第 ${k + 1} 块：归纳步在 k = ${k} 处失效，结论只对 n ≤ ${k} 成立。`;
    else msg.textContent = '全部倒下！基础情形 + 归纳步 ⇒ 对所有 n 都成立（这里只画了 12 块，真正的证明覆盖无穷多块）。';
  };
  const tick = t => {
    const dt = Math.min(40, t - (last || t)); last = t;
    let moving = false;
    for (let i = 0; i < N; i++) {
      if (!started[i]) continue;
      const m = geo.maxA[i];
      if (ang[i] < m) { ang[i] = Math.min(m, ang[i] + dt * (0.05 + ang[i] * 0.004)); moving = true; }
      const k = brk(), next = i + 1;
      if (next < N && !started[next] && ang[i] >= m * 0.92 && !(k && i === k - 1)) started[next] = true;
    }
    draw();
    if (moving || started.some((s, i) => s && ang[i] < geo.maxA[i])) raf = requestAnimationFrame(tick);
    else { raf = 0; finish(); }
  };
  const reset = () => { cancelAnimationFrame(raf); raf = 0; ang.fill(0); started.fill(false); draw(); msg.textContent = '两个条件都满足时，会发生什么？'; };
  const go = () => {
    reset();
    if (!base()) { finish(); return; }
    if (M.RM()) {
      const k = brk(), n = k || N;
      for (let i = 0; i < n; i++) { started[i] = true; ang[i] = geo.maxA[i]; }
      draw(); finish(); return;
    }
    started[0] = true; last = 0; raf = requestAnimationFrame(tick);
  };
  M.$('i-go').onclick = go;
  M.$('i-reset').onclick = reset;
  M.$('i-base').onclick = e => { const b = e.currentTarget; b.setAttribute('aria-pressed', !base()); b.textContent = base() ? '基础情形：推第 1 块' : '基础情形：不推第 1 块'; reset(); };
  M.$('i-step').onchange = reset;
  M.watch(svg.parentElement, () => { if (!raf) draw(); });
  draw();

  // 奇数和 = 平方数
  const sq = M.$('i-sq');
  const drawSq = n => {
    const [w] = M.svgSize(sq, w => w);
    const c = (w - 4) / n;
    let s = '';
    for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
      const L = Math.max(r, q);   // 第 L+1 层 L 形
      const cls = L === n - 1 ? 'f-red' : (L % 2 ? 'f-ss' : 'f-slate');
      s += `<rect x="${2 + q * c}" y="${2 + (n - 1 - r) * c}" width="${c - 2}" height="${c - 2}" class="${cls}"/>`;
    }
    sq.innerHTML = s;
    const odds = Array.from({ length: n }, (_, i) => 2 * i + 1);
    M.$('i-sum').innerHTML = `${n > 5 ? odds.slice(0, 3).join(' + ') + ' + … + ' + odds[n - 1] : odds.join(' + ')} = ${n * n} = ${n}²<br><span class="small">最新的一层（红）有 2×${n}−1 = ${2 * n - 1} 格</span>`;
  };
  let n = 4;
  M.range('i-n', (v, out) => { n = v; out.textContent = v; drawSq(n); });
  M.watch(sq.parentElement, () => drawSq(n));
  drawSq(n);
});
