// B 离散数学
M.safe('d-bits', () => {
  const row = M.$('bit-row'), bits = [0, 1, 0, 1, 1, 0, 1, 0];
  const render = focus => {
    row.innerHTML = bits.map((b, i) => `<button class="bit" data-i="${i}" aria-pressed="${!!b}" aria-label="权值 ${2 ** (7 - i)} 的位，当前 ${b}"><b>${b}</b><span>${2 ** (7 - i)}</span></button>`).join('');
    const v = bits.reduce((a, b) => a * 2 + b, 0);
    M.$('bit-dec').textContent = v;
    const parts = bits.map((b, i) => b ? 2 ** (7 - i) : 0).filter(Boolean);
    M.$('bit-expr').textContent = `${bits.join('')}₂ = ${parts.length ? parts.join(' + ') : '0'} = ${v}`;
    if (focus != null) row.querySelector(`[data-i="${focus}"]`).focus();
  };
  row.onclick = e => { const b = e.target.closest('.bit'); if (!b) return; const i = +b.dataset.i; bits[i] ^= 1; render(i); };
  M.$('bit-inc').onclick = () => { for (let i = 7; i >= 0; i--) { if (bits[i]) bits[i] = 0; else { bits[i] = 1; break; } } render(); };
  M.$('bit-clr').onclick = () => { bits.fill(0); render(); };
  render();
});

M.safe('d-graph', () => {
  const svg = M.$('g-svg');
  const names = ['阿杰', '小美', '大伟', '婷婷', '小林', '佳佳', '老王'];
  const n = names.length;
  const E = new Set(['0-1', '0-2', '1-2', '2-3', '4-5']);
  let sel = 0;
  const key = (a, b) => a < b ? `${a}-${b}` : `${b}-${a}`;
  const nb = () => { const A = names.map(() => []); E.forEach(k => { const [a, b] = k.split('-').map(Number); A[a].push(b); A[b].push(a); }); return A; };
  const bfs = (s, A) => { const seen = new Set([s]), q = [s]; while (q.length) { const u = q.shift(); for (const v of A[u]) if (!seen.has(v)) { seen.add(v); q.push(v); } } return seen; };
  const draw = () => {
    const [w, h] = M.svgSize(svg, w => M.clamp(w * 0.7, 300, 400));
    const R = Math.min(w, h) / 2 - 46, cx = w / 2, cy = h / 2;
    const P = i => [cx + R * Math.sin(2 * Math.PI * i / n), cy - R * Math.cos(2 * Math.PI * i / n)];
    const A = nb(), reach = sel != null ? bfs(sel, A) : new Set();
    let s = '';
    E.forEach(k => {
      const [a, b] = k.split('-').map(Number), [x1, y1] = P(a), [x2, y2] = P(b);
      const on = sel != null && (a === sel || b === sel);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${on ? 's-red' : 's-ink'}" stroke-width="${on ? 3 : 2}"/>`;
    });
    names.forEach((nm, i) => {
      const [x, y] = P(i), d = A[i].length;
      const sn = Math.sin(2 * Math.PI * i / n), cs = Math.cos(2 * Math.PI * i / n);
      const lx = cx + (R + 30) * sn, ly = cy - (R + 32) * cs + 5;
      const an = sn > 0.3 ? 'start' : sn < -0.3 ? 'end' : 'middle';
      const isSel = i === sel, inR = reach.has(i) && !isSel;
      s += `<g class="nd" data-i="${i}" tabindex="0" role="button" aria-label="${nm}，度数 ${d}" style="cursor:pointer">
        <circle cx="${x}" cy="${y}" r="26" class="hit"/>
        ${inR ? `<circle cx="${x}" cy="${y}" r="24" class="f-no s-red" stroke-width="3"/>` : ''}
        <circle cx="${x}" cy="${y}" r="18" class="${isSel ? 'f-red s-red' : 'f-card s-ink'}" stroke-width="2"/>
        <text x="${x}" y="${y + 5}" text-anchor="middle" class="tb ${isSel ? 'tw' : ''}">${d}</text>
        <text x="${lx}" y="${ly}" text-anchor="${an}" class="halo ${isSel ? 'tb tr' : ''}">${nm}</text></g>`;
    });
    svg.innerHTML = s;
    // 读数
    const deg = A.map(a => a.length), sum = deg.reduce((a, b) => a + b, 0);
    M.$('g-e').textContent = E.size;
    M.$('g-sum').textContent = sum;
    M.$('g-odd').textContent = deg.filter(d => d % 2).length;
    const seen = new Set(); let comp = 0;
    for (let i = 0; i < n; i++) if (!seen.has(i)) { comp++; bfs(i, A).forEach(v => seen.add(v)); }
    M.$('g-comp').textContent = comp;
    M.$('g-calc').textContent = `度数之和 ${deg.join(' + ')} = ${sum} = 2 × ${E.size}`;
    if (sel == null) M.$('g-msg').textContent = '点一个人，看他能联系到谁。';
    else {
      const o = [...reach].filter(v => v !== sel).map(v => names[v]);
      M.$('g-msg').textContent = o.length ? `${names[sel]} 通过好友链能联系到：${o.join('、')}（共 ${o.length} 人）` : `${names[sel]} 目前谁也联系不到。`;
    }
  };
  svg.addEventListener('click', e => {
    const g = e.target.closest('.nd'); if (!g) return;
    const i = +g.dataset.i;
    if (sel == null) sel = i;
    else if (sel === i) sel = null;
    else { const k = key(sel, i); E.has(k) ? E.delete(k) : E.add(k); }
    draw();
    if (e.detail === 0) { const nd = svg.querySelector(`.nd[data-i="${i}"]`); if (nd) nd.focus(); }
  });
  M.keyClick(svg, '.nd');
  M.$('g-rand').onclick = () => { E.clear(); for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (Math.random() < 0.28) E.add(key(a, b)); draw(); };
  M.$('g-clear').onclick = () => { E.clear(); draw(); };
  M.watch(svg.parentElement, draw);
  draw();
});

// Java 的 String.hashCode
const jhash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; };

M.safe('d-hash', () => {
  const pool = ['apple', 'banana', 'cherry', 'grape', 'lemon', 'mango', 'orange', 'peach', 'pear', 'plum', 'kiwi', 'melon', 'lime', 'fig', 'date', 'guava', 'papaya', 'berry', 'coconut', 'olive', 'apricot', 'durian', 'lychee', 'pomelo'];
  let keys = ['apple', 'banana', 'cherry', 'grape', 'lemon', 'mango'];
  let m = 8, bad = false, last = null, hit = null;
  const hv = s => bad ? s.length : jhash(s);
  const idx = s => ((hv(s) % m) + m) % m;
  const calc = s => {
    const h = hv(s), b = idx(s);
    return bad ? `长度("${s}") = ${h}，${h} mod ${m} = ${b} → ${b} 号桶`
      : `hashCode("${s}") = ${h}，${h} mod ${m} = ${b} → ${b} 号桶`;
  };
  const render = () => {
    const B = Array.from({ length: m }, () => []);
    keys.forEach(k => B[idx(k)].push(k));
    M.$('h-buckets').innerHTML = B.map((b, i) => `<div class="bk ${hit && hit.b === i ? 'on' : ''}"><span class="bi">${i}</span><div class="ch">${b.map((k, j) => `<span class="kp ${k === last ? 'new' : ''} ${hit && hit.b === i && j <= hit.j ? 'cmp' : ''}">${M.esc(k)}</span>`).join('<i>→</i>') || '<i>空</i>'}</div></div>`).join('');
    const n = keys.length, mx = Math.max(0, ...B.map(b => b.length)), coll = B.filter(b => b.length > 1).length;
    M.$('h-n').textContent = n; M.$('h-a').textContent = (n / m).toFixed(2); M.$('h-max').textContent = mx;
    return { n, coll };
  };
  const status = () => {
    const { n, coll } = render();
    M.$('h-msg').textContent = n > m ? `键（${n}）比桶（${m}）多：鸽巢原理保证至少有一个桶装了 2 个以上的键。`
      : coll ? `键不比桶多，仍有 ${coll} 个桶发生了冲突（生日悖论）。` : '目前没有冲突，每个桶最多一个键。';
  };
  const add = s => {
    if (!s) return;
    if (keys.includes(s)) { hit = null; last = s; render(); M.$('h-msg').textContent = `「${s}」已经在表里了。`; return; }
    if (keys.length >= 40) { M.$('h-msg').textContent = '最多放 40 个键，先清空吧。'; return; }
    keys.push(s); last = s; hit = null;
    M.$('h-calc').textContent = calc(s);
    status();
  };
  M.$('h-add').onclick = () => add(M.$('h-key').value.trim());
  M.$('h-key').addEventListener('keydown', e => { if (e.key === 'Enter') add(M.$('h-key').value.trim()); });
  M.$('h-find').onclick = () => {
    const s = M.$('h-key').value.trim(); if (!s) return;
    const b = idx(s), chain = keys.filter(k => idx(k) === b), j = chain.indexOf(s);
    hit = { b, j: j >= 0 ? j : chain.length - 1 }; last = null;
    M.$('h-calc').textContent = calc(s);
    render();
    M.$('h-msg').textContent = j >= 0 ? `在 ${b} 号桶里比较了 ${j + 1} 次就找到了，不用看其他 ${m - 1} 个桶。`
      : `${b} 号桶里比较了 ${chain.length} 次，确定「${s}」不存在。`;
  };
  M.$('h-rand').onclick = () => {
    for (let t = 0; t < 5; t++) {
      const left = pool.filter(k => !keys.includes(k));
      const s = left.length ? left[Math.floor(Math.random() * left.length)] : 'key' + Math.floor(Math.random() * 1000);
      if (keys.length < 40 && !keys.includes(s)) { keys.push(s); last = s; }
    }
    hit = null; M.$('h-calc').textContent = last ? calc(last) : ''; status();
  };
  M.$('h-bad').onclick = e => { bad = !bad; e.currentTarget.setAttribute('aria-pressed', bad); hit = null; M.$('h-calc').textContent = last ? calc(last) : ''; status(); };
  M.$('h-clear').onclick = () => { keys = []; last = hit = null; M.$('h-calc').textContent = ''; status(); };
  M.range('h-m', (v, out) => { m = v; out.textContent = v; hit = null; M.$('h-calc').textContent = last ? calc(last) : ''; status(); M.$('h-msg').textContent += ' 桶数一变，所有键都要重新计算位置（rehash）。'; });
  last = 'mango'; M.$('h-calc').textContent = calc('mango');
  status();
});

M.safe('d-bloom', () => {
  let m = 32, k = 3;
  const set = ['alice', 'bob', 'carol', 'dave', 'erin'];
  let bits = [], mark = [];
  const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
  const pos = s => { const a = fnv(s), b = (jhash(s) >>> 0) | 1; return Array.from({ length: k }, (_, i) => (a + i * b) % m); };
  const rebuild = () => { bits = Array(m).fill(0); set.forEach(s => pos(s).forEach(p => { bits[p] = 1; })); };
  const maybe = s => pos(s).every(p => bits[p]);
  const render = () => {
    M.$('bl-bits').innerHTML = bits.map((b, i) => `<span class="bb ${b ? 'one' : ''} ${mark.includes(i) ? 'mk' : ''}">${b}<small>${i}</small></span>`).join('');
    M.$('bl-set').textContent = set.join('、');
    const n = set.length, ones = bits.filter(Boolean).length;
    M.$('bl-n').textContent = n;
    M.$('bl-fill').textContent = `${ones}/${m}`;
    M.$('bl-th').textContent = M.pct((1 - Math.exp(-k * n / m)) ** k);
    let fp = 0; for (let i = 0; i < 2000; i++) if (maybe('#test' + i)) fp++;
    M.$('bl-emp').textContent = M.pct(fp / 2000);
  };
  const msg = t => { M.$('bl-msg').textContent = t; };
  const query = s => {
    if (!s) return;
    mark = pos(s); render();
    const zero = mark.filter(p => !bits[p]);
    if (zero.length) msg(`第 ${zero[0]} 格是 0 → 「${s}」一定没有加入过。`);
    else if (set.includes(s)) msg(`第 ${mark.join('、')} 格都是 1 → 可能存在（它确实加入过）。`);
    else msg(`第 ${mark.join('、')} 格都是 1 → 「可能存在」……但「${s}」从没加入过：这是一次假阳性！`);
  };
  M.$('bl-add').onclick = () => {
    const s = M.$('bl-key').value.trim(); if (!s) return;
    if (set.includes(s)) { query(s); return; }
    if (set.length >= 30) { msg('最多加入 30 个词。'); return; }
    set.push(s); mark = pos(s); rebuild(); render();
    msg(`「${s}」→ 把第 ${[...new Set(mark)].join('、')} 格置为 1。`);
  };
  M.$('bl-q').onclick = () => query(M.$('bl-key').value.trim());
  M.$('bl-key').addEventListener('keydown', e => { if (e.key === 'Enter') query(M.$('bl-key').value.trim()); });
  M.$('bl-fp').onclick = () => {
    const cand = ['frank', 'grace', 'heidi', 'ivan', 'judy', 'mallory', 'oscar', 'peggy', 'trent', 'victor', 'walter'];
    for (let i = 0; i < 5000; i++) {
      const s = i < cand.length ? cand[i] : 'user' + (i - cand.length + 1);
      if (!set.includes(s) && maybe(s)) { M.$('bl-key').value = s; query(s); return; }
    }
    msg('试了 5000 个名字都没有假阳性：格子很空，误判率很低。');
  };
  M.range('bl-m', (v, out) => { m = v; out.textContent = v; mark = []; rebuild(); render(); msg(`格子数改为 ${m}，重新放入全部 ${set.length} 个词。`); });
  M.range('bl-k', (v, out) => { k = v; out.textContent = v; mark = []; rebuild(); render(); msg(`每个词现在占 ${k} 个格子。`); });
  rebuild(); query('frank');
});

M.safe('d-gcd', () => {
  const svg = M.$('gc-svg');
  const get = id => M.clamp(Math.round(+M.$(id).value) || 1, 1, 500);
  const draw = () => {
    const a = get('gc-a'), b = get('gc-b');
    const A = Math.max(a, b), B = Math.min(a, b);
    const steps = []; let x = A, y = B;
    while (y > 0) { steps.push([x, Math.floor(x / y), y, x % y]); [x, y] = [y, x % y]; }
    const g = x;
    M.$('gc-steps').innerHTML = steps.map(([x, q, y, r]) => `<li>${x} = ${q} × ${y} + ${r}</li>`).join('') + `<li>最大公约数 gcd(${a}, ${b}) = ${g}</li>`;
    const w0 = Math.round(svg.getBoundingClientRect().width) || 600;
    const sc = Math.min((w0 - 24) / A, 300 / B);
    const [w, h] = M.svgSize(svg, B * sc + 24);
    const ox = (w - A * sc) / 2, oy = 12;
    let s = '', rx = 0, ry = 0, rw = A, rh = B, st = 0;
    const cls = ['f-ss', 'f-pale', 'f-rs'];
    const sqr = (X, Y, S, last) => {
      const px = S * sc;
      s += `<rect x="${ox + X * sc}" y="${oy + Y * sc}" width="${px}" height="${px}" class="${last ? 'f-red' : cls[st % 3]} s-ink" stroke-width="1"/>`;
      if (px > 30) s += `<text x="${ox + (X + S / 2) * sc}" y="${oy + (Y + S / 2) * sc + 5}" text-anchor="middle" class="${last ? 'tw tb' : 'tb'}">${S}</text>`;
    };
    let guard = 0;
    while (rw > 0 && rh > 0 && guard++ < 2000) {
      const last = Math.max(rw, rh) % Math.min(rw, rh) === 0;
      if (rw >= rh) { const q = Math.floor(rw / rh); for (let i = 0; i < q; i++) sqr(rx + i * rh, ry, rh, last); rx += q * rh; rw -= q * rh; }
      else { const q = Math.floor(rh / rw); for (let i = 0; i < q; i++) sqr(rx, ry + i * rw, rw, last); ry += q * rw; rh -= q * rw; }
      st++;
    }
    s += `<rect x="${ox}" y="${oy}" width="${A * sc}" height="${B * sc}" class="f-no s-ink" stroke-width="2"/>`;
    svg.innerHTML = s;
  };
  ['gc-a', 'gc-b'].forEach(id => M.$(id).addEventListener('input', draw));
  M.watch(svg.parentElement, draw);
  draw();
});
