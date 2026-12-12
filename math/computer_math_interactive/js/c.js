// C 算法分析
M.safe('d-grow', () => {
  const NS = [1, 2, 5, 10, 20, 30, 40, 50, 100, 1000, 1e4, 1e5, 1e6, 1e9];
  const NL = ['1', '2', '5', '10', '20', '30', '40', '50', '100', '1000', '1 万', '10 万', '100 万', '10 亿'];
  const lg = Math.log10, L2 = x => Math.max(1, Math.log2(x));
  const lfact = n => {
    if (n < 2) return 0;
    if (n <= 1000) { let s = 0; for (let i = 2; i <= n; i++) s += lg(i); return s; }
    return (n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n)) / Math.LN10;
  };
  const rows = [
    ['O(1)', '哈希表查找', () => 0],
    ['O(log n)', '二分查找', n => lg(L2(n))],
    ['O(n)', '逐个扫描', n => lg(n)],
    ['O(n log n)', '归并排序', n => lg(n) + lg(L2(n))],
    ['O(n²)', '两两比较', n => 2 * lg(n)],
    ['O(2ⁿ)', '枚举所有子集', n => n * lg(2)],
    ['O(n!)', '枚举所有排列', n => lfact(n)],
  ];
  const ops = L => L < 6 ? M.fmt(10 ** L, 0) + ' 次' : `${(10 ** (L % 1)).toFixed(1)} × 10<sup>${M.fmt(Math.floor(L), 0)}</sup> 次`;
  const pos = L => M.clamp((L + 9) / 29, 0.004, 1) * 100;   // 1 纳秒 … 10²⁰ 秒
  const box = M.$('gr-rows');
  const render = i => {
    const n = NS[i];
    box.innerHTML = rows.map(([o, ex, f]) => {
      const L = f(n), Ls = L - 9, hot = Ls > Math.log10(3.156e7);
      return `<div class="gr"><div class="nm"><b>${o}</b><span>${ex}</span></div><div><span class="tt ${hot ? 'hot' : ''}">${M.time(Ls)}</span> <span class="small">· ${ops(L)}</span><div class="trk"><i class="${hot ? 'hot' : ''}" style="width:${pos(Ls).toFixed(2)}%"></i></div></div></div>`;
    }).join('');
  };
  M.$('gr-scale').innerHTML = [['1 纳秒', -9], ['1 秒', 0], ['1 年', Math.log10(3.156e7)], ['宇宙年龄', Math.log10(4.35e17)]]
    .map(([t, L], i) => `<span style="left:${pos(L).toFixed(1)}%${i === 3 ? ';transform:translateX(-100%);border-left:0;border-right:1px solid var(--mute);padding:0 4px 0 0' : ''}">${t}</span>`).join('');
  M.range('gr-n', (v, out) => { out.textContent = NL[v]; render(v); });
  render(5);
});

M.safe('d-bs', () => {
  const svg = M.$('bs-bar');
  let N = 1000, target = 0, lo = 1, hi = N, hist = [], done = false, timer = 0;
  const maxK = () => Math.ceil(Math.log2(N + 1));
  const msg = t => { M.$('bs-msg').textContent = t; };
  const stop = () => { clearTimeout(timer); timer = 0; M.$('bs-auto').textContent = '让二分查找来猜'; };
  const draw = () => {
    const [w, h] = M.svgSize(svg, 70);
    const X = M.lin(1, N, 10, w - 10);
    let s = `<rect x="10" y="16" width="${w - 20}" height="22" class="f-pale"/>`;
    if (!done) s += `<rect x="${X(lo) - 1}" y="16" width="${Math.max(2, X(hi) - X(lo) + 2)}" height="22" class="f-rs"/>`;
    hist.forEach((g, i) => {
      const cur = i === hist.length - 1;
      s += `<line x1="${X(g)}" y1="10" x2="${X(g)}" y2="44" class="${cur ? 's-red' : 's-mute'}" stroke-width="${cur ? 3 : 1.5}"/>`;
    });
    if (done) s += `<circle cx="${X(target)}" cy="27" r="7" class="f-red"/>`;
    s += `<text x="10" y="62" class="tm">1</text><text x="${w - 10}" y="62" text-anchor="end" class="tm">${M.fmt(N, 0)}</text>`;
    if (!done && hist.length) s += `<text x="${M.clamp((X(lo) + X(hi)) / 2, 40, w - 40)}" y="62" text-anchor="middle" class="tr tb">还剩 ${M.fmt(lo, 0)}～${M.fmt(hi, 0)}</text>`;
    svg.innerHTML = s;
  };
  const read = () => {
    M.$('bs-cnt').textContent = hist.length + ' 次';
    M.$('bs-left').textContent = done ? 1 : M.fmt(hi - lo + 1, 0);
    M.$('bs-max').textContent = maxK() + ' 次';
    M.$('bs-log').innerHTML = hist.map(g => `<span class="${g === target ? 'ok' : g > target ? 'hi' : 'lo'}">${M.fmt(g, 0)} ${g === target ? '中' : g > target ? '大了' : '小了'}</span>`).join('');
    draw();
  };
  const guess = g => {
    if (done) return;
    g = Math.round(g);
    if (!(g >= 1 && g <= N)) { msg(`请输入 1 到 ${M.fmt(N, 0)} 之间的整数。`); return; }
    hist.push(g);
    if (g === target) { done = true; stop(); msg(`猜中了，就是 ${M.fmt(target, 0)}！用了 ${hist.length} 次，二分查找保证最多 ${maxK()} 次。`); }
    else if (g > target) { hi = Math.min(hi, g - 1); msg(`${M.fmt(g, 0)} 大了。`); }
    else { lo = Math.max(lo, g + 1); msg(`${M.fmt(g, 0)} 小了。`); }
    read();
  };
  const reset = () => { stop(); target = 1 + Math.floor(Math.random() * N); lo = 1; hi = N; hist = []; done = false; msg(`我想好了一个 1 到 ${M.fmt(N, 0)} 之间的数。`); read(); };
  const auto = () => {
    if (timer) { stop(); return; }
    if (done) reset();
    M.$('bs-auto').textContent = '暂停';
    const go = () => { guess(Math.floor((lo + hi) / 2)); if (!done) timer = setTimeout(go, M.RM() ? 0 : 700); };
    go();
  };
  M.$('bs-go').onclick = () => { guess(+M.$('bs-in').value); M.$('bs-in').select(); };
  M.$('bs-in').addEventListener('keydown', e => { if (e.key === 'Enter') M.$('bs-go').click(); });
  M.$('bs-auto').onclick = auto;
  M.$('bs-new').onclick = reset;
  M.$('bs-N').onchange = e => { N = +e.target.value; reset(); };
  M.watch(svg.parentElement, draw);
  reset();
  // 开场先猜两次，让演示处于「进行中」
  guess(500); guess(hist[0] > target ? 250 : 750);
});

M.safe('d-btree', () => {
  const svg = M.$('bt-svg');
  const NL = { 3: '1000', 4: '1 万', 5: '10 万', 6: '100 万', 7: '1000 万', 8: '1 亿', 9: '10 亿', 10: '100 亿' };
  let e = 9, b = 1000;
  const H = (e, b) => Math.ceil(e / Math.log10(b) - 1e-9);
  const draw = () => {
    const h = H(e, b), N = 10 ** e;
    const shown = h <= 7 ? [...Array(h).keys()] : [0, 1, 2, -1, h - 2, h - 1];
    const [w, Hh] = M.svgSize(svg, shown.length * 38 + 24);
    const maxBox = Math.max(3, Math.floor((w - 190) / 26));
    let s = '';
    shown.forEach((lv, r) => {
      const y = 14 + r * 38;
      if (lv < 0) { s += `<text x="${w / 2}" y="${y + 20}" text-anchor="middle" class="tm">⋮ 中间还有 ${h - 5} 层</text>`; return; }
      const cnt = Math.min(b ** lv, Math.ceil(N / b));
      const nb = Math.min(cnt, maxBox), x0 = 70;
      for (let i = 0; i < nb; i++) s += `<rect x="${x0 + i * 26}" y="${y}" width="22" height="22" class="${lv === h - 1 ? 'f-ss' : 'f-slate'}"/>`;
      if (cnt > nb) s += `<text x="${x0 + nb * 26 + 2}" y="${y + 16}" class="tm">…</text>`;
      s += `<text x="8" y="${y + 16}" class="tb">第 ${lv + 1} 层</text>`;
      s += `<text x="${w - 8}" y="${y + 16}" text-anchor="end" class="tm">${lv === h - 1 ? '叶子 ' : ''}${M.cn(cnt).replace(/<[^>]+>/g, '')} 个</text>`;
    });
    svg.innerHTML = s;
    const h2 = H(e, 2);
    M.$('bt-h').textContent = h + ' 层';
    M.$('bt-h2').textContent = h2 + ' 层';
    M.$('bt-ms').textContent = `${h * 10} 毫秒`;
    M.$('bt-f').innerHTML = `h = ⌈lg N ÷ lg b⌉ = ⌈${e} ÷ ${Math.log10(b).toFixed(2)}⌉ = ⌈${(e / Math.log10(b)).toFixed(2)}⌉ = ${h}<br>二叉树则要读 ${h2} 次，约 ${h2 * 10} 毫秒。`;
  };
  M.range('bt-N', (v, out) => { e = v; out.textContent = NL[v]; draw(); });
  M.seg('bt-b', d => { b = +d.b; draw(); });
  M.watch(svg.parentElement, draw);
  draw();
});

M.safe('d-dij', () => {
  const svg = M.$('dj-svg');
  const V = [['北京', .5, .06], ['天津', .78, .17], ['济南', .66, .38], ['西安', .08, .5], ['郑州', .4, .5], ['武汉', .34, .9], ['南京', .72, .7], ['上海', .94, .88]];
  const E = [[0, 1, 2], [0, 2, 6], [0, 4, 9], [1, 2, 3], [2, 4, 5], [2, 6, 7], [3, 4, 6], [3, 5, 9], [4, 5, 5], [5, 6, 7], [6, 7, 3], [5, 7, 12], [0, 3, 14]];
  const adj = V.map(() => []);
  E.forEach(([a, b, w]) => { adj[a].push([b, w]); adj[b].push([a, w]); });
  const sel = M.$('dj-src');
  sel.innerHTML = V.map((v, i) => `<option value="${i}">${v[0]}</option>`).join('');
  let src = 0, dist, done, prev, cur, upd, fin, target, timer = 0;
  const log = t => { M.$('dj-log').textContent = t; };
  const stop = () => { clearInterval(timer); timer = 0; M.$('dj-auto').textContent = '自动执行'; };
  const reset = () => {
    stop();
    dist = V.map(() => Infinity); dist[src] = 0;
    done = V.map(() => false); prev = V.map(() => -1); cur = null; upd = []; fin = false; target = null;
    log(`起点 ${V[src][0]} 的距离是 0，其他城市暂时未知（∞）。点「下一步」开始。`);
    draw();
  };
  const step = () => {
    if (fin) return;
    let u = -1;
    for (let i = 0; i < V.length; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0) { fin = true; stop(); draw(); return; }
    done[u] = true; cur = u; upd = [];
    const parts = [];
    for (const [v, w] of adj[u]) if (!done[v]) {
      const nd = dist[u] + w;
      if (nd < dist[v]) { parts.push(`${V[v][0]} ${dist[v] === Infinity ? '∞' : dist[v]} → ${nd}`); dist[v] = nd; prev[v] = u; upd.push(v); }
    }
    let t = `确定 ${V[u][0]}：最短距离 ${dist[u]}。` + (parts.length ? `经由它更新了：${parts.join('，')}。` : '它没能让任何邻居变近。');
    if (done.every(Boolean)) { fin = true; stop(); cur = null; target = src === 7 ? 0 : 7; t += ' 全部确定！点任意城市查看最短路线。'; }
    log(t); draw();
  };
  const pathTo = t => { const p = []; for (let v = t; v >= 0; v = prev[v]) p.unshift(v); return p; };
  const draw = () => {
    const [w, h] = M.svgSize(svg, w => M.clamp(w * 0.68, 320, 440));
    const P = i => [34 + V[i][1] * (w - 68), 30 + V[i][2] * (h - 64)];
    const path = fin && target != null ? pathTo(target) : [];
    const onPath = (a, b) => { for (let i = 1; i < path.length; i++) if ((path[i - 1] === a && path[i] === b) || (path[i - 1] === b && path[i] === a)) return true; return false; };
    let s = '';
    E.forEach(([a, b, wt]) => {
      const [x1, y1] = P(a), [x2, y2] = P(b);
      const tree = prev[a] === b || prev[b] === a, red = onPath(a, b), fresh = !fin && cur != null && ((a === cur && upd.includes(b)) || (b === cur && upd.includes(a)));
      const cls = red || fresh ? 's-red' : tree ? 's-slate' : 's-rule';
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" stroke-width="${red ? 6 : tree || fresh ? 3.5 : 2}" ${fresh && !red ? 'stroke-dasharray="6 4"' : ''}/>`;
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      s += `<rect x="${mx - 11}" y="${my - 10}" width="22" height="19" class="f-card"/><text x="${mx}" y="${my + 5}" text-anchor="middle" class="tm">${wt}</text>`;
    });
    V.forEach(([nm], i) => {
      const [x, y] = P(i), d = dist[i];
      const cls = i === cur ? 'f-red s-red' : done[i] ? 'f-slate s-slate' : d < Infinity ? 'f-card s-slate' : 'f-card s-rule';
      const tc = i === cur || done[i] ? 'tw tb' : 'tb';
      s += `<g class="ct" data-i="${i}" tabindex="0" role="button" aria-label="${nm}，距离 ${d === Infinity ? '未知' : d}" style="cursor:pointer">
        <circle cx="${x}" cy="${y}" r="24" class="hit"/>
        <circle cx="${x}" cy="${y}" r="19" class="${cls}" stroke-width="2.5"/>
        <text x="${x}" y="${y + 5}" text-anchor="middle" class="${tc}">${d === Infinity ? '∞' : d}</text>
        <text x="${x}" y="${y - 25}" text-anchor="middle" class="halo ${path.includes(i) ? 'tr tb' : ''}">${nm}</text></g>`;
    });
    svg.innerHTML = s;
    M.$('dj-tab').innerHTML = `<thead><tr><th>城市</th><th>距离</th><th>上一站</th><th>状态</th></tr></thead><tbody>${V.map(([nm], i) => `<tr><td>${nm}</td><td>${dist[i] === Infinity ? '∞' : dist[i]}</td><td>${prev[i] >= 0 ? V[prev[i]][0] : '—'}</td><td>${done[i] ? '已确定' : dist[i] < Infinity ? '待定' : '未知'}</td></tr>`).join('')}</tbody>`;
    if (fin && target != null) {
      const p = pathTo(target);
      log(`从 ${V[src][0]} 到 ${V[target][0]} 的最短路线：${p.map(i => V[i][0]).join(' → ')}，总延迟 ${dist[target]}。点其他城市换终点。`);
    }
  };
  svg.addEventListener('click', e => {
    const g = e.target.closest('.ct'); if (!g) return;
    if (!fin) { log('先把算法执行完（点「下一步」或「自动执行」），再查看路线。'); return; }
    target = +g.dataset.i; draw();
  });
  M.keyClick(svg, '.ct');
  M.$('dj-step').onclick = () => { stop(); step(); };
  M.$('dj-auto').onclick = () => {
    if (timer) { stop(); return; }
    if (fin) reset();
    M.$('dj-auto').textContent = '暂停';
    step(); timer = setInterval(step, M.RM() ? 50 : 900);
  };
  M.$('dj-reset').onclick = reset;
  sel.onchange = () => { src = +sel.value; reset(); };
  M.watch(svg.parentElement, draw);
  reset(); step(); step();
});

M.safe('d-np', () => {
  const nums = [12, 7, 33, 19, 5, 41, 26, 14, 8, 21], T = 100;
  const pick = new Set([1, 3]);
  const box = M.$('np-nums');
  const render = () => {
    box.innerHTML = nums.map((v, i) => `<button class="b" data-i="${i}" aria-pressed="${pick.has(i)}">${v}</button>`).join('');
    const sel = [...pick].sort((a, b) => a - b).map(i => nums[i]), sum = sel.reduce((a, b) => a + b, 0);
    const expr = sel.length ? `${sel.join(' + ')} = ${sum}` : '还没选';
    M.$('np-msg').textContent = sum === T ? `${expr}，正好 100！验证只用了 ${Math.max(0, sel.length - 1)} 次加法。`
      : sum > T ? `${expr}，超出 ${sum - T}。` : `${expr}，还差 ${T - sum}。`;
  };
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const i = +b.dataset.i; pick.has(i) ? pick.delete(i) : pick.add(i); render();
    box.querySelector(`[data-i="${i}"]`).focus();
  };
  M.$('np-clr').onclick = () => { pick.clear(); render(); };
  M.$('np-brute').onclick = () => {
    const sols = [];
    for (let mask = 0; mask < 1 << nums.length; mask++) {
      let s = 0; for (let i = 0; i < nums.length; i++) if (mask >> i & 1) s += nums[i];
      if (s === T) sols.push(nums.filter((_, i) => mask >> i & 1));
    }
    M.$('np-res').textContent = `电脑逐个检查了全部 2¹⁰ = 1024 个子集，找到 ${sols.length} 组解，例如：${sols.slice(0, 3).map(s => s.join('+')).join('；')}。10 个数还很快，数字一多就不行了（看右边）。`;
  };
  M.range('np-n', (v, out) => {
    out.textContent = v;
    M.$('np-c').innerHTML = M.cn(2 ** v);
    M.$('np-t').innerHTML = M.time(v * Math.log10(2) - 9);
  })();
  render();
});
