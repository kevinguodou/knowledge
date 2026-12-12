// M08 系统性能、功耗、可靠性与安全
{
  M.term('aintensity', { n: '算术强度（Arithmetic Intensity）', d: '程序每从内存搬 1 字节数据，能做多少次计算，单位 FLOP/Byte。数越大，越不怕内存慢。', a: '厨师每从冰箱拿一趟食材，能炒出几道菜。', m: 'M08' });
  M.term('ridge', { n: '拐点（Ridge Point）', d: 'Roofline 图上斜坡和平顶的交点，等于峰值算力 ÷ 内存带宽。程序的算术强度低于它就受内存带宽限制，高于它就受算力限制。', m: 'M08' });
  M.term('hamming', { n: '汉明码（Hamming Code）', d: '在数据里按固定位置插入几位校验位，每个校验位负责检查一组位置；出错时各组的检查结果拼起来，正好是出错那一位的编号。', a: '几个小组分别点名，看哪几组少了人，交叉一下就知道缺的是谁。', m: 'M08' });
  M.term('secded', { n: 'SECDED', d: 'Single Error Correction, Double Error Detection：能纠正 1 位错误、能发现 2 位错误。服务器 ECC 内存最常用的方案。', m: 'M08' });
  M.term('flops', { n: 'FLOP/s', d: '每秒能做多少次浮点运算（加法、乘法等），衡量算力的常用单位；GFLOP/s 是每秒十亿次。', m: 'M08' });

  const lg = Math.log10;

  /* ---------- Roofline ---------- */
  M.safe('d-roof', () => {
    const svg = M.$('rf-svg'), IS = M.$('rf-i'), PS = M.$('rf-p'), BS = M.$('rf-b');
    const btns = [...M.$('rf-seg').querySelectorAll('button')];
    const W = [
      { n: '向量加法', i: 0.083, mem: true, adv: '每做 1 次加法要搬 12 字节，算力再强也在等数据。能做的是把几个循环合并成一次遍历（循环融合），少搬几趟。' },
      { n: '稀疏矩阵×向量', i: 0.25, mem: true, adv: '访问不规则、几乎没有数据复用。可以换更紧凑的存储格式、重排行列来改善局部性。' },
      { n: '模板计算', i: 0.5, mem: true, adv: '相邻格子被反复读取。按 Cache 大小分块（tiling），让数据进一次 Cache 多用几次，强度就会往右移。' },
      { n: 'FFT', i: 1.6, mem: true, adv: '强度中等，常在拐点附近徘徊。优化访存顺序、用 SIMD 一次处理多个数，都能往上推。' },
      { n: '稠密矩阵乘', i: 30, mem: false, adv: '分块后每个元素被复用很多次，已经越过拐点。瓶颈变成算力：用 SIMD、FMA 指令和多核把计算单元喂满。' }
    ];
    let sel = 0, I = W[0].i;
    const fi = x => x < 0.995 ? x.toFixed(2) : x < 9.95 ? x.toFixed(1) : M.fmt(x, 0);
    const fp = x => x < 10 ? x.toFixed(1) : M.fmt(x, 0);

    const draw = () => {
      const p = +PS.value, b = +BS.value, ridge = p / b, roof = x => Math.min(p, b * x);
      const [w, h] = M.svgSize(svg, w => M.clamp(w * 0.68, 250, 420));
      const L = 46, R = 14, T = 28, y0 = h - 44;
      const X = M.lin(-2, 2, L, w - R), Y = M.lin(-1, 4, y0, T);
      const ly = x => Y(lg(roof(x)));
      const lr = M.clamp(lg(ridge), -2, 2), xr = X(lr), yp = Y(lg(p));
      let s = `<path class="m08-mem" d="M${L},${y0}L${L},${ly(0.01)}L${xr},${ly(10 ** lr)}L${xr},${y0}Z"/>`;
      if (lr < 2) s += `<path class="m08-cmp" d="M${xr},${y0}L${xr},${yp}L${w - R},${yp}L${w - R},${y0}Z"/>`;
      ['0.01', '0.1', '1', '10', '100'].forEach((t, k) => {
        const x = X(k - 2);
        s += `<line x1="${x}" x2="${x}" y1="${T}" y2="${y0}" class="s-rule"/><text x="${x}" y="${y0 + 18}" text-anchor="middle" class="tm">${t}</text>`;
      });
      ['0.1', '1', '10', '100', '1000', '1万'].forEach((t, k) => {
        const y = Y(k - 1);
        s += `<line x1="${L}" x2="${w - R}" y1="${y}" y2="${y}" class="s-rule"/><text x="${L - 6}" y="${y + 4}" text-anchor="end" class="tm">${t}</text>`;
      });
      s += `<text x="${w - R}" y="${h - 6}" text-anchor="end" class="tm">算术强度 FLOP/Byte（对数刻度）</text><text x="4" y="16" class="tm">性能上限 GFLOP/s（对数刻度）</text>`;
      const px = X(lg(I)), py = ly(I), lab = (sel >= 0 ? W[sel].n : '你的程序') + ' · ' + fp(roof(I));
      let an, lx, ty;
      if (I < ridge && px + 12 + lab.length * 14 < w - R) { an = 'start'; lx = px + 12; ty = py + 24; }
      else if (I < ridge) { an = 'end'; lx = px - 12; ty = py - 12; }
      else { an = px > w * 0.62 ? 'end' : px < w * 0.3 ? 'start' : 'middle'; lx = px + (an === 'end' ? 8 : an === 'start' ? -8 : 0); ty = py - 14 < T + 16 ? py + 26 : py - 14; }
      if (xr - L > 96 && Math.abs(ty - (y0 - 10)) > 20) s += `<text x="${(L + xr) / 2}" y="${y0 - 10}" text-anchor="middle" class="ts tb">内存瓶颈区</text>`;
      if (w - R - xr > 96) s += `<text x="${(xr + w - R) / 2}" y="${Math.min(yp + 24, y0 - 10)}" text-anchor="middle" class="tr tb">计算瓶颈区</text>`;
      // 斜坡标注（沿斜线旋转）
      if (xr - L > 190 && (I >= ridge || px - L > 200)) {
        const ang = Math.atan2(Y(1) - Y(0), X(1) - X(0)) * 180 / Math.PI;
        const x0 = L + 14, xl = -2 + (x0 - L) / (X(1) - X(0)), yy = Y(lg(b) + xl) - 8;
        s += `<text x="${x0}" y="${yy}" transform="rotate(${ang.toFixed(1)} ${x0} ${yy})" class="tm halo">带宽 ${b} GB/s × 强度</text>`;
      }
      s += `<path d="M${L},${ly(0.01)}L${xr},${ly(10 ** lr)}L${w - R},${ly(100)}" class="f-no s-ink" stroke-width="3" stroke-linejoin="round"/>`;
      if (lr > -2 && lr < 2) {
        const an = xr > w - R - 70 ? 'end' : xr < L + 50 ? 'start' : 'middle';
        s += `<line x1="${xr}" x2="${xr}" y1="${yp}" y2="${y0}" class="s-ink" stroke-dasharray="4 4"/><text x="${xr}" y="${yp - 9}" text-anchor="${an}" class="tb halo">拐点 ${fi(ridge)}</text>`;
      }
      if (w - R - xr > 170) s += `<text x="${w - R - 4}" y="${yp - 9}" text-anchor="end" class="tm halo">峰值算力 ${p}</text>`;
      W.forEach((o, k) => {
        if (k === sel) return;
        const x = X(lg(o.i)), y = ly(o.i);
        s += `<g data-k="${k}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="14" class="hit"/><circle cx="${x}" cy="${y}" r="5" class="f-slate s-card" stroke-width="1.5"/><title>${o.n}</title></g>`;
      });
      s += `<circle cx="${px}" cy="${py}" r="7" class="f-red s-card" stroke-width="2"/><text x="${lx}" y="${ty}" text-anchor="${an}" class="tb tr halo">${lab}</text>`;
      svg.innerHTML = s;
    };

    const upd = () => {
      const p = +PS.value, b = +BS.value, ridge = p / b, perf = Math.min(p, b * I), mem = I < ridge;
      document.querySelector('output[for="rf-i"]').textContent = fi(I);
      document.querySelector('output[for="rf-p"]').textContent = p;
      document.querySelector('output[for="rf-b"]').textContent = b;
      M.$('rf-perf').textContent = fp(perf);
      M.$('rf-pct').textContent = M.pct(perf / p, perf / p < 0.1 ? 1 : 0);
      M.$('rf-ridge').textContent = fi(ridge);
      const o = sel >= 0 ? W[sel] : null;
      const name = o ? o.n : '你的程序';
      let adv = o && o.mem === mem ? o.adv : mem
        ? '提高数据复用（分块、循环融合）、改善访问的局部性，或换带宽更高的内存（如 HBM）。'
        : '用 SIMD 向量化、多线程把所有核心用起来，或者换算力更强的硬件。';
      const dbl = mem ? '此时把峰值算力翻倍，性能纹丝不动；把内存带宽翻倍，性能跟着翻倍。' : '此时再加内存带宽没用，提高算力才有效。';
      M.$('rf-msg').textContent = `${name}：算术强度 ${fi(I)} ${mem ? '低于' : '高于'}拐点 ${fi(ridge)}，${mem ? '受内存带宽限制' : '受计算能力限制'}。${dbl}优化方向：${adv}`;
      draw();
    };

    const pick = k => {
      sel = k; I = W[k].i; IS.value = lg(I);
      btns.forEach((b, j) => b.setAttribute('aria-pressed', j === k));
      upd();
    };
    M.seg('rf-seg', d => pick(+d.i));
    M.range('rf-i', v => { I = 10 ** v; sel = -1; btns.forEach(b => b.setAttribute('aria-pressed', false)); upd(); });
    M.range('rf-p', upd);
    M.range('rf-b', upd);
    svg.addEventListener('click', e => { const g = e.target.closest('[data-k]'); if (g) pick(+g.dataset.k); });
    M.watch(svg, draw);
    upd();
  });

  /* ---------- 频率、电压与功耗 ---------- */
  M.safe('d-power', () => {
    const svg = M.$('pw-svg'), FS = M.$('pw-f'), NS = M.$('pw-n');
    const K = 4.34, LK = 3, TDP = 65, YM = 160;           // 示意常数：αC、漏电系数、散热上限、纵轴上限
    const V = f => 0.6 + 0.15 * f;                       // 示意的电压-频率关系
    const sta = f => LK * V(f), core = f => K * V(f) ** 2 * f + sta(f);
    const fmax = n => {
      if (n * core(5) <= TDP) return 5;
      let a = 0.5, b = 5;
      for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (n * core(m) > TDP) b = m; else a = m; }
      return a;
    };
    const cmp = [[1, 4, 'pw-c1'], [2, 2, 'pw-c2'], [4, 1, 'pw-c4']].map(([n, f, id]) => [n * core(f), id]);
    const cm = Math.max(...cmp.map(c => c[0]));
    cmp.forEach(([v, id]) => { const e = M.$(id); e.style.width = (v / cm * 100).toFixed(1) + '%'; e.textContent = v.toFixed(1) + ' W'; });
    M.$('pw-r').textContent = (core(4) / core(2)).toFixed(1);

    const draw = () => {
      const f = +FS.value, n = +NS.value, P = n * core(f), fm = fmax(n);
      const [w, h] = M.svgSize(svg, w => M.clamp(w * 0.62, 240, 380));
      const L = 44, R = 14, T = 26, y0 = h - 40;
      const X = M.lin(0.5, 5, L, w - R), Y = M.lin(0, YM, y0, T);
      let s = `<defs><clipPath id="pw-clip"><rect x="${L}" y="${T}" width="${w - R - L}" height="${y0 - T}"/></clipPath></defs>`;
      s += `<rect x="${L}" y="${T}" width="${w - R - L}" height="${Y(TDP) - T}" class="f-rs"/>`;
      [1, 2, 3, 4, 5].forEach(g => { const x = X(g); s += `<line x1="${x}" x2="${x}" y1="${T}" y2="${y0}" class="s-rule"/><text x="${x}" y="${y0 + 18}" text-anchor="middle" class="tm">${g}</text>`; });
      [0, 40, 80, 120, 160].forEach(g => { const y = Y(g); s += `<line x1="${L}" x2="${w - R}" y1="${y}" y2="${y}" class="s-rule"/><text x="${L - 6}" y="${y + 4}" text-anchor="end" class="tm">${g}</text>`; });
      s += `<text x="${w - R}" y="${h - 4}" text-anchor="end" class="tm">每核频率 GHz</text><text x="4" y="16" class="tm">芯片总功耗 W</text>`;
      const ps = [], pt = [];
      for (let i = 0; i <= 60; i++) { const ff = 0.5 + 4.5 * i / 60; ps.push([X(ff), Y(n * sta(ff))]); pt.push([X(ff), Y(n * core(ff))]); }
      s += `<g clip-path="url(#pw-clip)"><path d="${M.poly(ps)}L${X(5)},${y0}L${X(0.5)},${y0}Z" class="f-ss"/><path d="${M.poly(pt)}" class="f-no s-ink" stroke-width="3"/></g>`;
      if (y0 - Y(n * sta(5)) >= 22) s += `<text x="${w - R - 6}" y="${(y0 + Y(n * sta(5))) / 2 + 5}" text-anchor="end" class="ts">漏电（静态功耗）</text>`;
      s += `<line x1="${L}" x2="${w - R}" y1="${Y(TDP)}" y2="${Y(TDP)}" class="s-red" stroke-width="2" stroke-dasharray="6 4"/>`;
      s += `<text x="${L + 6}" y="${Y(TDP) - 7}" class="tr tb halo">散热上限 TDP ${TDP} W</text><text x="${L + 8}" y="${T + 20}" class="tr tb">过热区</text>`;
      if (fm < 5) {
        const x = X(fm), right = x > w * 0.68;
        s += `<line x1="${x}" x2="${x}" y1="${Y(TDP)}" y2="${y0}" class="s-slate" stroke-width="2" stroke-dasharray="3 4"/><text x="${x + (right ? -5 : 5)}" y="${y0 - 8}" text-anchor="${right ? 'end' : 'start'}" class="ts tb halo">最高约 ${fm.toFixed(1)} GHz</text>`;
      }
      const x = X(f), yy = Y(Math.min(P, YM)), right = x > w * 0.7;
      s += `<circle cx="${x}" cy="${yy}" r="7" class="f-red s-card" stroke-width="2"/>`;
      let ly = P > YM ? yy + 18 : yy < Y(TDP) ? yy - 10 : yy + 22;
      if (ly > y0 - 4) ly = yy - 10;
      s += `<text x="${x + (right ? -12 : 12)}" y="${ly}" text-anchor="${right ? 'end' : 'start'}" class="tb halo">${P.toFixed(1)} W${P > YM ? '（超出图表）' : ''}</text>`;
      svg.innerHTML = s;
    };

    const upd = () => {
      const f = +FS.value, n = +NS.value, P = n * core(f), fm = fmax(n);
      document.querySelector('output[for="pw-f"]').textContent = f.toFixed(1) + ' GHz';
      document.querySelector('output[for="pw-n"]').textContent = n + ' 个';
      M.$('pw-v').textContent = V(f).toFixed(2) + ' V';
      M.$('pw-p').textContent = P.toFixed(1) + ' W';
      M.$('pw-t').textContent = (n * f).toFixed(1);
      M.$('pw-e').textContent = (n * f * 10 / P).toFixed(1);
      M.$('pw-msg').textContent = P > TDP
        ? `总功耗 ${P.toFixed(1)} W，超过 ${TDP} W 的散热上限：芯片会越来越烫，最终被迫降频保护自己。${n} 个核同时工作时，频率最多约 ${fm.toFixed(1)} GHz。`
        : `在散热上限之内。${n} 个核同时工作时，频率还能升到约 ${fm.toFixed(1)} GHz${fm >= 5 ? '（已到本图上限）' : ''}。活跃的核越少，单核能跑得越快，这就是睿频（Turbo）的思路。`;
      draw();
    };
    M.range('pw-f', upd);
    M.range('pw-n', upd);
    M.watch(svg, draw);
    upd();
  });

  /* ---------- 奇偶校验与 ECC ---------- */
  M.safe('d-ecc', () => {
    const bitsEl = M.$('ec-bits'), origEl = M.$('ec-orig'), tab = M.$('ec-tab'), fix = M.$('ec-fix');
    const ROLE = { 0: 'P0', 1: 'p1', 2: 'p2', 3: 'd1', 4: 'p4', 5: 'd2', 6: 'd3', 7: 'd4' };
    const ORDER = [1, 2, 3, 4, 5, 6, 7, 0];                 // 汉明码显示顺序：位置 1–7，最后是总校验位
    const CHK = [['p1', 1, [1, 3, 5, 7]], ['p2', 2, [2, 3, 6, 7]], ['p4', 4, [4, 5, 6, 7]]];
    let mode = 'ham', orig = [], cur = [], hov = null;
    const rnd = n => Math.floor(Math.random() * n);
    const xor = a => a.reduce((x, y) => x ^ y, 0);

    const make = () => {
      if (mode === 'par') {
        let v = 0; while (v === 0 || v === 255) v = rnd(256);
        const d = [...Array(8)].map((_, i) => (v >> (7 - i)) & 1);
        orig = [...d, xor(d)];
      } else {
        const d = [...Array(4)].map(() => rnd(2));
        if (!d.some(Boolean)) d[0] = 1;
        const c = [0, 0, 0, d[0], 0, d[1], d[2], d[3]];
        c[1] = c[3] ^ c[5] ^ c[7]; c[2] = c[3] ^ c[6] ^ c[7]; c[4] = c[5] ^ c[6] ^ c[7];
        c[0] = xor(c.slice(1));
        orig = c;
      }
      cur = orig.slice();
    };

    // 解码：返回结论
    const decode = () => {
      const flips = cur.reduce((n, b, i) => n + (b !== orig[i]), 0);
      if (mode === 'par') {
        const ones = xor(cur.slice(0, 8)), bad = ones !== cur[8];
        return { flips, bad };
      }
      const c = CHK.map(([, , ps]) => xor(ps.map(p => cur[p])));
      const syn = c[0] + 2 * c[1] + 4 * c[2], all = xor(cur);
      return { flips, c, syn, all, single: all === 1, double: all === 0 && syn !== 0, ok: all === 0 && syn === 0 };
    };

    const cellsIdx = () => mode === 'par' ? [...Array(9).keys()] : ORDER;

    const render = () => {
      const r = decode(), idx = cellsIdx(), n = idx.length;
      bitsEl.style.gridTemplateColumns = origEl.style.gridTemplateColumns = `repeat(${n},minmax(0,1fr))`;
      origEl.innerHTML = idx.map(i => `<span>${orig[i]}</span>`).join('');
      const loc = mode === 'ham' && r.single ? r.syn : -1;
      const cov = hov === null ? [] : hov === 'all' ? idx : CHK[hov][2];
      bitsEl.innerHTML = idx.map(i => {
        const flip = cur[i] !== orig[i];
        const par = mode === 'par' ? i === 8 : [0, 1, 2, 4].includes(i);
        const role = mode === 'par' ? (i === 8 ? 'P' : 'd' + (7 - i)) : ROLE[i];
        const top = mode === 'par' ? '' : `<span>${i === 0 ? '总' : '位' + i}</span>`;
        const cls = ['hb', par ? 'par' : '', flip ? 'flip' : '', i === loc ? 'm08-loc' : '', cov.includes(i) ? 'm08-cov' : ''].join(' ');
        return `<button class="${cls}" data-i="${i}" aria-label="${role}，当前 ${cur[i]}${flip ? '，已翻转' : ''}">${top}<b>${cur[i]}</b><span>${role}</span></button>`;
      }).join('');

      let msg, res, hot = false;
      if (mode === 'par') {
        const ones = cur.slice(0, 8).filter(Boolean).length;
        tab.innerHTML = `<tbody><tr><th scope="row">数据位里 1 的个数</th><td>${ones} 个（${ones % 2 ? '奇数' : '偶数'}）</td></tr>`
          + `<tr><th scope="row">按数据算出的校验位</th><td>${ones % 2}</td></tr>`
          + `<tr><th scope="row">实际读出的校验位 P</th><td>${cur[8]}</td></tr>`
          + `<tr><th scope="row">两者是否一致</th><td class="${r.bad ? 'm08-bad' : ''}">${r.bad ? '不一致' : '一致'}</td></tr></tbody>`;
        M.$('ec-syn').textContent = '奇偶校验只能回答「1 的个数对不对」，回答不了「哪一位错了」。';
        if (!r.flips) { res = '数据完好'; msg = `8 个数据位里有 ${xor(orig.slice(0, 8)) ? '奇数' : '偶数'}个 1，校验位 P = ${orig[8]}，让 9 位里 1 的总数凑成偶数。点下排任意一位试试。`; }
        else if (r.bad) { res = '发现错误'; msg = `${r.flips} 位翻转，1 的个数奇偶性变了，校验不通过。但奇偶校验只知道「有错」，不知道错在哪一位，只能报错、重读或重传。`; }
        else { res = '漏检'; hot = true; msg = `${r.flips} 位同时翻转，1 的个数奇偶性没变，校验照样通过，可数据其实已经错了。这就是奇偶校验的盲区。`; }
        fix.disabled = true;
      } else {
        const rows = CHK.map(([nm, , ps], k) => `<tr data-r="${k}"><td>${nm}</td><td>${ps.join('、')}</td><td>${r.c[k] ? '不通过' : '通过'}</td></tr>`).join('')
          + `<tr data-r="all"><td>总校验 P0</td><td>全部 8 位</td><td>${r.all ? '不通过' : '通过'}</td></tr>`;
        tab.innerHTML = `<thead><tr><th>校验位</th><th>负责的位置</th><th>结果</th></tr></thead><tbody>${rows}</tbody>`;
        tab.querySelectorAll('tbody tr').forEach(tr => {
          const k = tr.dataset.r, bad = k === 'all' ? r.all : r.c[+k];
          if (bad) tr.lastElementChild.className = 'm08-bad';
        });
        M.$('ec-syn').textContent = `校验子 = p4 p2 p1 的结果 = ${r.c[2]}${r.c[1]}${r.c[0]}（二进制）= ${r.syn}` + (r.single ? (r.syn ? ` → 指向第 ${r.syn} 位（${ROLE[r.syn]}）` : ' → 只有总校验位 P0 自己错了') : r.double ? ' → 但总校验通过，说明错了偶数位' : '');
        const dbits = [3, 5, 6, 7].map(i => cur[i]).join(''), obits = [3, 5, 6, 7].map(i => orig[i]).join('');
        if (!r.flips) { res = '数据完好'; msg = `4 位数据 ${obits} 配上 4 位校验位，所有检查都通过。把鼠标放到表格的某一行上，看那个校验位负责哪些位置。`; }
        else if (r.ok) { res = '漏检'; hot = true; msg = `${r.flips} 位同时出错，碰巧凑成了另一个合法编码，所有检查都通过，读出的数据 ${dbits} 却不是原来的 ${obits}。SECDED 只保证 2 位以内。`; }
        else if (r.double) { res = '发现 2 位错'; msg = '总校验通过（错了偶数位），校验子却不为 0，两者矛盾，说明至少错了 2 位。SECDED 只能报警，不能纠正：服务器会记录这次不可纠正错误，必要时把相关进程或内存页下线（RAS）。'; }
        else if (r.flips === 1) { res = '可纠正 1 位'; msg = `总校验不通过，说明错了奇数位；p1、p2、p4 的结果拼成校验子 ${r.syn}，${r.syn ? `正好指向第 ${r.syn} 位` : '为 0，说明错的是 P0 自己'}。点「按校验子纠正」把它翻回来。`; }
        else { res = '会纠错'; hot = true; msg = `其实错了 ${r.flips} 位，看起来却像单个位错误：按校验子纠正会改错地方。SECDED 的保证只到 2 位。`; }
        fix.disabled = !r.single;
      }
      M.$('ec-n').textContent = r.flips;
      const re = M.$('ec-res');
      re.textContent = res;
      re.parentElement.classList.toggle('hot', hot);
      M.$('ec-msg').textContent = msg;
    };

    bitsEl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; cur[i] ^= 1; render(); bitsEl.querySelector(`[data-i="${i}"]`).focus(); });
    const setHov = e => { const tr = e.target.closest('tr[data-r]'); const v = tr ? (tr.dataset.r === 'all' ? 'all' : +tr.dataset.r) : null; if (v !== hov) { hov = v; render(); } };
    tab.addEventListener('mouseover', setHov);
    tab.addEventListener('mouseleave', () => { if (hov !== null) { hov = null; render(); } });
    M.$('ec-rand').addEventListener('click', () => {
      const idx = cellsIdx().filter(i => cur[i] === orig[i]);
      if (idx.length) cur[idx[rnd(idx.length)]] ^= 1;
      render();
    });
    fix.addEventListener('click', () => { const r = decode(); if (mode === 'ham' && r.single) { cur[r.syn] ^= 1; render(); M.$('ec-msg').textContent = decode().flips ? '按校验子改了一位，但数据仍然不对：错误超过了 1 位，纠错反而帮了倒忙。' : `纠正成功：把${r.syn ? `第 ${r.syn} 位（${ROLE[r.syn]}）` : '总校验位 P0'}翻回来，数据恢复原样，程序完全察觉不到出过错。`; } });
    M.$('ec-reset').addEventListener('click', () => { cur = orig.slice(); render(); });
    M.$('ec-new').addEventListener('click', () => { make(); render(); });
    M.seg('ec-mode', d => { mode = d.m; hov = null; make(); render(); });
    make();
    cur[5] ^= 1;                                           // 打开时就是「一位已经翻转」的使用中画面
    render();
  });

  /* ---------- 缓存计时侧信道（概念示意） ---------- */
  M.safe('d-spectre', () => {
    const lines = [...M.$('sp-code').children], slots = M.$('sp-slots'), bars = M.$('sp-bars'), next = M.$('sp-next');
    let step = 1, mit = 0, secret = 7, times = null;
    const HL = [null, 1, 2, 3, 1, 5];                      // 每一步高亮的代码行
    const T = [null, '训练分支预测器，清空 Cache', '传入越界的 x，CPU 先猜后算', '拿秘密当下标，访问 probe', '猜错了，撤销，但没撤干净', '攻击者计时，读出秘密'];
    const D = s => [
      [null,
        '攻击者先用合法的 x 反复调用这段代码，分支预测器学会「这个条件通常成立」。然后把 probe 数组的 16 行全部清出 Cache，让它们都变「冷」。',
        `这次 x 越界了，但「数组长度」不在 Cache 里，边界检查要等上百个周期。CPU 不愿干等，按预测先往下执行（推测执行），越界读到了秘密 s = ${s}。`,
        `推测执行继续：读取 probe[s × 4096]。乘 4096 是为了让每个可能的值落在不同的缓存行上。于是 probe[${s}] 这一行被带进 Cache，变「热」了。`,
        `边界检查终于算完：x 越界，条件为假。CPU 丢弃推测执行算出的寄存器结果，程序看起来什么都没发生。可 Cache 里 probe[${s}] 已经是热的，这一点没有被恢复。`,
        '攻击者逐个读取 probe[0]…probe[15] 并计时：在 Cache 里的那一行只要几十个周期，其余要两三百个周期。最快那根柱子的编号，就是秘密。'],
      [null,
        '和不设防时一样：攻击者训练分支预测器，并把 probe 的 16 行清出 Cache。',
        '代码里加了推测屏障（例如编译器插入的防护指令）：边界检查算完之前，不许继续执行后面的读内存指令。CPU 只能干等，秘密没有被读出。',
        'probe 没有被访问，Cache 里没有任何一行变热。代价是每次都要等边界检查，这段代码变慢了。',
        '边界检查的结果是越界，正常跳过。既没有推测，也没有残留。',
        '16 次读取都要两三百个周期，看不出差别，攻击者只能瞎猜。'],
      [null,
        '和不设防时一样：攻击者训练分支预测器，并把 probe 的 16 行清出 Cache。',
        '秘密被放进另一个进程或地址空间（浏览器的站点隔离、内核页表隔离都是这个思路）。这里的地址根本映射不到秘密，推测执行读到的只是无关的 0。',
        '推测执行照样访问了 probe，但用的是无关值 0，于是 probe[0] 变热，和秘密没有关系。',
        '推测被撤销。Cache 里热的是 probe[0]，不含任何秘密信息。',
        '攻击者测出 probe[0] 最快，可那只是无关数据，秘密没有泄漏。']
    ][mit];
    const hotIdx = () => step >= 3 ? (mit === 0 ? secret : mit === 2 ? 0 : -1) : -1;

    const measure = () => { const h = hotIdx(); times = [...Array(16)].map((_, i) => i === h ? 35 + Math.random() * 25 : 190 + Math.random() * 70); };

    const render = () => {
      lines.forEach((l, i) => l.classList.toggle('m08-on', i === HL[step]));
      M.$('sp-bp').textContent = '已训练：猜「条件成立」';
      const sx = [null, '尚未开始',
        ['进行中：越界读到 s = ' + secret + '（结果未提交）', '被屏障挡住，等待边界检查', '进行中：读到无关值 0'][mit],
        ['进行中：访问 probe[' + secret + ']', '没有发生', '进行中：访问 probe[0]'][mit],
        ['已撤销，寄存器结果全部丢弃', '没有发生', '已撤销'][mit],
        '已结束'][step];
      M.$('sp-sx').textContent = sx;
      M.$('sp-st').textContent = `第 ${step} / 5 步　${T[step]}`;
      M.$('sp-desc').textContent = D(secret)[step];
      const h = hotIdx();
      slots.innerHTML = [...Array(16)].map((_, i) => `<i class="${i === h ? 'hot' : ''}">${i}</i>`).join('');
      M.$('sp-real').textContent = secret;
      const wait = M.$('sp-wait');
      let cols = '';
      if (step === 5 && times) {
        const mn = Math.min(...times), g = times.indexOf(mn), second = Math.min(...times.filter((_, i) => i !== g));
        cols = times.map((t, i) => `<div><i class="${i === g ? 'hot' : ''}" style="height:${(t / 280 * 100).toFixed(1)}%" title="probe[${i}]：约 ${Math.round(t)} 周期"></i></div>`).join('');
        const clear = second - mn > 60;
        M.$('sp-guess').textContent = !clear ? '猜不出' : mit === 2 ? g + '（无关）' : g;
        wait.hidden = true;
      } else {
        cols = [...Array(16)].map(() => '<div><i style="height:0"></i></div>').join('');
        M.$('sp-guess').textContent = '—';
        wait.hidden = false;
      }
      bars.querySelectorAll('div').forEach(d => d.remove());
      bars.insertAdjacentHTML('beforeend', cols);
      M.$('sp-prev').disabled = step === 1;
      next.textContent = step === 5 ? '再测一次' : '下一步';
    };

    next.addEventListener('click', () => { if (step < 5) step++; if (step === 5) measure(); render(); });
    M.$('sp-prev').addEventListener('click', () => { if (step > 1) step--; render(); });
    M.$('sp-new').addEventListener('click', () => { let s = secret; while (s === secret) s = 1 + Math.floor(Math.random() * 15); secret = s; step = 1; times = null; render(); });
    M.seg('sp-mit', d => { mit = +d.m; step = 1; times = null; render(); });
    secret = 1 + Math.floor(Math.random() * 15);
    step = 3;                                              // 打开时停在第 3 步：秘密刚被带进 Cache
    render();
  });
}
