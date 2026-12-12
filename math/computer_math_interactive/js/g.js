// G 信息论
M.safe('d-ent', () => {
  const svg = M.$('en-svg');
  const H2 = p => p <= 0 || p >= 1 ? 0 : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
  const NS = [2, 4, 8, 16, 32, 64, 100, 1000, 1e4, 1e6];
  let p = 0.9;
  const draw = () => {
    const [w, h] = M.svgSize(svg, w => M.clamp(w * 0.56, 230, 330));
    const X = M.lin(0, 1, 44, w - 14), Y = M.lin(0, 1.08, h - 28, 12);
    let s = '';
    for (const v of [0, 0.25, 0.5, 0.75, 1]) {
      s += `<line x1="44" y1="${Y(v)}" x2="${w - 14}" y2="${Y(v)}" class="s-rule" stroke-width=".6"/><text x="38" y="${Y(v) + 4}" text-anchor="end" class="tm">${v}</text>`;
      s += `<text x="${X(v)}" y="${h - 8}" text-anchor="middle" class="tm">${v}</text>`;
    }
    const pts = []; for (let i = 0; i <= 200; i++) { const q = i / 200; pts.push([X(q), Y(H2(q))]); }
    s += `<path d="${M.poly(pts)}" class="f-no s-ink" stroke-width="2.5"/>`;
    const hv = H2(p);
    s += `<line x1="${X(p)}" y1="${Y(0)}" x2="${X(p)}" y2="${Y(hv)}" class="s-red" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    s += `<circle cx="${X(p)}" cy="${Y(hv)}" r="7" class="f-red"/>`;
    const right = p < 0.6;
    s += `<text x="${X(p) + (right ? 12 : -12)}" y="${Math.max(26, Y(hv) - 10)}" text-anchor="${right ? 'start' : 'end'}" class="tr tb">H = ${hv.toFixed(3)} 比特</text>`;
    s += `<text x="${w - 14}" y="${h - 24}" text-anchor="end" class="tm">正面概率 p</text><text x="50" y="24" class="tm">熵（比特）</text>`;
    svg.innerHTML = s;
    M.$('en-H').textContent = hv.toFixed(3);
    const info = q => q <= 0 ? '∞' : (-Math.log2(q)).toFixed(3);
    M.$('en-ih').textContent = info(p);
    M.$('en-it').textContent = info(1 - p);
  };
  M.range('en-p', (v, out) => { p = v; out.textContent = v.toFixed(2); draw(); });
  M.range('en-N', (v, out) => {
    const N = NS[v], b = Math.log2(N);
    out.textContent = M.cn(N).replace(/<[^>]+>/g, '');
    M.$('en-bits').textContent = `${M.cn(N).replace(/<[^>]+>/g, '')} 个等可能的结果：熵 = log₂ N = ${Number.isInteger(b) ? b : b.toFixed(2)} 比特，用是 / 否问题至少要问 ${Math.ceil(b - 1e-9)} 次。`;
  })();
  M.watch(svg.parentElement, draw);
  draw();
});

M.safe('d-huff', () => {
  const ta = M.$('hf-text'), svg = M.$('hf-tree');
  const show = c => c === ' ' ? '␣' : c === '\n' ? '↵' : c === '\t' ? '⇥' : c;
  let res = null;
  const build = s => {
    const chars = [...s];
    if (!chars.length) return null;
    const freq = new Map(); chars.forEach(c => freq.set(c, (freq.get(c) || 0) + 1));
    let id = 0;
    let nodes = [...freq].map(([c, w]) => ({ c, w, id: id++ }));
    const leaves = nodes.slice();
    let root;
    if (nodes.length === 1) root = { w: nodes[0].w, l: nodes[0], r: null, id: id++ };
    else {
      while (nodes.length > 1) {
        nodes.sort((a, b) => a.w - b.w || a.id - b.id);
        const a = nodes.shift(), b = nodes.shift();
        nodes.push({ w: a.w + b.w, l: a, r: b, id: id++ });
      }
      root = nodes[0];
    }
    const walk = (n, code, d) => { n.d = d; if (n.c != null) { n.code = code || '0'; return; } if (n.l) walk(n.l, code + '0', d + 1); if (n.r) walk(n.r, code + '1', d + 1); };
    walk(root, '', 0);
    return { chars, leaves, root };
  };
  const drawTree = () => {
    if (!res) { svg.innerHTML = ''; return; }
    const { root, leaves } = res;
    const maxD = Math.max(...leaves.map(l => l.d));
    const box = M.$('hf-wrap').parentElement;
    const avail = Math.round(box.getBoundingClientRect().width) || 600;
    const w = Math.max(avail, leaves.length * 46 + 20), h = maxD * 60 + 76;
    M.$('hf-wrap').style.width = w + 'px';
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('height', h); svg.style.width = w + 'px';
    let k = 0;
    const lay = n => { if (n.c != null) { n.x = 10 + (k++ + 0.5) * (w - 20) / leaves.length; } else { const ch = [n.l, n.r].filter(Boolean); ch.forEach(lay); n.x = ch.reduce((a, c) => a + c.x, 0) / ch.length; } n.y = 26 + n.d * 60; };
    lay(root);
    let s = '';
    const edge = n => {
      [[n.l, '0'], [n.r, '1']].forEach(([c, b]) => {
        if (!c) return;
        s += `<line x1="${n.x}" y1="${n.y}" x2="${c.x}" y2="${c.y}" class="${b === '1' ? 's-red' : 's-slate'}" stroke-width="2"/>`;
        s += `<text x="${(n.x + c.x) / 2 + (b === '1' ? 8 : -8)}" y="${(n.y + c.y) / 2}" text-anchor="middle" class="tb ${b === '1' ? 'tr' : 'ts'}">${b}</text>`;
        edge(c);
      });
    };
    edge(root);
    const node = n => {
      if (n.c != null) {
        s += `<rect x="${n.x - 18}" y="${n.y - 16}" width="36" height="32" class="f-ink"/><text x="${n.x}" y="${n.y + 6}" text-anchor="middle" class="tw tb" style="font-size:16px">${M.esc(show(n.c))}</text>`;
        s += `<text x="${n.x}" y="${n.y + 32}" text-anchor="middle" class="tm">${n.w}</text>`;
      } else {
        s += `<circle cx="${n.x}" cy="${n.y}" r="13" class="f-card s-ink" stroke-width="1.5"/><text x="${n.x}" y="${n.y + 5}" text-anchor="middle" class="tm">${n.w}</text>`;
        [n.l, n.r].forEach(c => c && node(c));
      }
    };
    node(root);
    svg.innerHTML = s;
  };
  const render = () => {
    const txt = ta.value.slice(0, 400);
    res = build(txt);
    drawTree();
    if (!res) { M.$('hf-tab').innerHTML = ''; M.$('hf-bars').innerHTML = ''; M.$('hf-avg').textContent = '输入一些文字吧。'; M.$('hf-bits').innerHTML = ''; return; }
    const { chars, leaves } = res, n = chars.length, K = leaves.length;
    const code = new Map(leaves.map(l => [l.c, l.code]));
    const sorted = leaves.slice().sort((a, b) => b.w - a.w || a.code.length - b.code.length);
    M.$('hf-tab').innerHTML = `<thead><tr><th>字</th><th>次数</th><th>编码</th><th>码长</th></tr></thead><tbody>${sorted.map(l => `<tr><td>${M.esc(show(l.c))}</td><td>${l.w}</td><td class="mono">${l.code}</td><td>${l.code.length}</td></tr>`).join('')}</tbody>`;
    const huff = leaves.reduce((a, l) => a + l.w * l.code.length, 0);
    const fixed = n * Math.max(1, Math.ceil(Math.log2(K)));
    const utf8 = new TextEncoder().encode(chars.join('')).length * 8;
    const H = -leaves.reduce((a, l) => a + l.w / n * Math.log2(l.w / n), 0);
    const ent = n * H;
    const mx = Math.max(utf8, fixed, huff, 1);
    const bar = (lab, v, cls) => `<div><span>${lab}</span><em class="${cls}" style="width:${Math.max(1, v / mx * 100).toFixed(1)}%">${M.fmt(v, 1)} 比特</em></div>`;
    M.$('hf-bars').innerHTML = bar('原文 UTF-8', utf8, 'lo') + bar(`定长编码（每字 ${Math.max(1, Math.ceil(Math.log2(K)))} 位）`, fixed, '') + bar('哈夫曼编码', huff, 'hot') + bar('熵的下限 n×H', ent, 'lo');
    M.$('hf-avg').textContent = `${n} 个字、${K} 种字。平均码长 ${(huff / n).toFixed(3)} 比特/字 ≥ 熵 H = ${H.toFixed(3)} 比特/字。`;
    const show40 = chars.slice(0, 60);
    M.$('hf-bits').innerHTML = show40.map(c => `<span title="${M.esc(show(c))}">${code.get(c)}</span>`).join('') + (chars.length > 60 ? ' …' : '');
  };
  let tm = 0;
  ta.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(render, 120); });
  M.$('d-huff').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { ta.value = b.dataset.t; render(); });
  M.watch(M.$('hf-wrap').parentElement.parentElement, drawTree);
  render();
});

M.safe('d-ham', () => {
  const svg = M.$('hm-svg');
  let data = [1, 0, 1, 1], code, recv;
  const NM = ['p₁', 'p₂', 'd₁', 'p₄', 'd₂', 'd₃', 'd₄'];
  const enc = ([d1, d2, d3, d4]) => [d1 ^ d2 ^ d4, d1 ^ d3 ^ d4, d1, d2 ^ d3 ^ d4, d2, d3, d4];
  const syn = r => { const s1 = r[0] ^ r[2] ^ r[4] ^ r[6], s2 = r[1] ^ r[2] ^ r[5] ^ r[6], s4 = r[3] ^ r[4] ^ r[5] ^ r[6]; return [s1, s2, s4, s1 + 2 * s2 + 4 * s4]; };
  const groups = [[0, 2, 4, 6], [1, 2, 5, 6], [3, 4, 5, 6]];
  const setData = () => { code = enc(data); recv = code.slice(); };
  const draw = () => {
    const [w, h] = M.svgSize(svg, w => M.clamp(w * 0.86, 300, 430));
    const R = Math.min(w / 3.5, h / 3.4), cx = w / 2, cy = h / 2 + R * 0.04;
    const C = [[cx - 0.55 * R, cy - 0.35 * R], [cx + 0.55 * R, cy - 0.35 * R], [cx, cy + 0.6 * R]];
    const BP = [[-1.0, -0.62], [1.0, -0.62], [0, -0.75], [0, 1.15], [-0.5, 0.35], [0.5, 0.35], [0, -0.03]].map(([x, y]) => [cx + x * R, cy + y * R]);
    const sy = syn(recv);
    let s = '';
    const lab = ['组 1', '组 2', '组 3'];
    C.forEach(([x, y], i) => {
      const bad = sy[i];
      s += `<circle cx="${x}" cy="${y}" r="${R}" class="${bad ? 'f-rs s-red' : 'f-no s-slate'}" fill-opacity="${bad ? .55 : 1}" stroke-width="${bad ? 3 : 2}"/>`;
    });
    C.forEach((_, i) => {
      const ones = groups[i].filter(j => recv[j]).length;
      const [lx, ly, an] = i === 0 ? [8, 20, 'start'] : i === 1 ? [w - 8, 20, 'end'] : [8, h - 10, 'start'];
      s += `<text x="${lx}" y="${ly}" text-anchor="${an}" class="${sy[i] ? 'tr tb' : 'ts tb'}">${lab[i]}：${ones} 个 1</text>`;
    });
    BP.forEach(([x, y], j) => {
      const flip = recv[j] !== code[j], par = [0, 1, 3].includes(j);
      s += `<g class="hbit" data-j="${j}" tabindex="0" role="button" aria-label="第 ${j + 1} 位 ${NM[j]}，当前 ${recv[j]}" style="cursor:pointer">
        <circle cx="${x}" cy="${y}" r="22" class="hit"/>
        <circle cx="${x}" cy="${y}" r="17" class="${flip ? 'f-red s-red' : 'f-card ' + (par ? 's-slate' : 's-ink')}" stroke-width="2.5"/>
        <text x="${x}" y="${y + 6}" text-anchor="middle" class="tb ${flip ? 'tw' : ''}" style="font-size:17px">${recv[j]}</text>
        <text x="${x}" y="${y + 33}" text-anchor="middle" class="tm">${j + 1}·${NM[j]}</text></g>`;
    });
    svg.innerHTML = s;
  };
  const panel = () => {
    M.$('hm-data').innerHTML = data.map((b, i) => `<button class="hb" data-i="${i}" aria-pressed="${!!b}"><b>${b}</b><span>d${'₁₂₃₄'[i]}</span></button>`).join('');
    M.$('hm-cells').innerHTML = recv.map((b, j) => `<button class="hb ${[0, 1, 3].includes(j) ? 'par' : ''} ${b !== code[j] ? 'flip' : ''}" data-j="${j}"><b>${b}</b><span>${j + 1}·${NM[j]}</span></button>`).join('');
    const [s1, s2, s4, pos] = syn(recv), errs = recv.filter((b, j) => b !== code[j]).length;
    let t = `校验结果 s₃s₂s₁ = ${s4}${s2}${s1}（二进制）= ${pos}：`;
    t += pos ? `第 ${pos} 位（${NM[pos - 1]}）出错了。` : '没有发现错误。';
    if (errs >= 2) t += pos ? ` 注意：实际翻转了 ${errs} 位，超出了汉明码的纠错能力，这里会纠错纠到错误的位置。` : ` 注意：实际翻转了 ${errs} 位，却没被发现。`;
    M.$('hm-msg').textContent = t;
    M.$('hm-fix').disabled = !pos;
  };
  const all = () => { draw(); panel(); };
  M.$('hm-data').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i; data[i] ^= 1; setData(); all(); M.$('hm-data').querySelector(`[data-i="${i}"]`).focus(); };
  const flipBit = j => { recv[j] ^= 1; all(); };
  M.$('hm-cells').onclick = e => { const b = e.target.closest('[data-j]'); if (!b) return; const j = +b.dataset.j; flipBit(j); M.$('hm-cells').querySelector(`[data-j="${j}"]`).focus(); };
  svg.addEventListener('click', e => { const g = e.target.closest('.hbit'); if (!g) return; const j = +g.dataset.j; flipBit(j); if (e.detail === 0) svg.querySelector(`.hbit[data-j="${j}"]`).focus(); });
  M.keyClick(svg, '.hbit');
  M.$('hm-fix').onclick = () => {
    const pos = syn(recv)[3]; if (!pos) return;
    recv[pos - 1] ^= 1; all();
    const ok = recv.every((b, j) => b === code[j]);
    M.$('hm-msg').textContent = ok ? `已把第 ${pos} 位翻回来，数据恢复为 ${recv[2]}${recv[4]}${recv[5]}${recv[6]}，和发送的一样。` : `把第 ${pos} 位翻了过来，但码字仍和发送的不同：两位以上的错误无法纠正。`;
  };
  M.$('hm-reset').onclick = () => { recv = code.slice(); all(); };
  M.watch(svg.parentElement, draw);
  setData(); recv[4] ^= 1; all();
});
