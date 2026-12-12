// M04 存储器与存储体系：存储金字塔、Cache 模拟器、虚拟地址翻译
{
const { $, safe, seg, svgSize, watch, visible, keyClick, fmt, pct, esc } = M;

M.term('asid', { n: 'ASID / PCID（地址空间标识）', d: '给 TLB 里的每一项贴上“属于哪个进程”的标签。有了它，切换进程时不必清空整个 TLB。', m: 'M04' });
M.term('segfault', { n: '段错误（SIGSEGV）', d: '程序访问了不属于它、或没有权限访问的内存时，操作系统发给它的信号，默认结果是进程被终止。', a: '拿着自家门禁卡去刷别人家的门，保安直接把你请出小区。', m: 'M04' });
M.term('amat', { n: '平均访存时间（AMAT）', d: '平均每次访问内存要等多久 = 命中时间 + 缺失率 × 缺失代价。命中率从 95% 掉到 90%，缺失次数就翻倍，平均时间可能接近翻倍。', m: 'M04' });

/* ---------------- d-pyramid：存储金字塔 ---------------- */
safe('d-pyramid', () => {
  const L = [
    { n: '寄存器', s: 3e-10, lat: '约 0.3 ns', hu: '约 0.3 秒', cap: '几百字节', te: '触发器 · 易失', ty: 'sram', d: 'CPU 核心内部的几十个“手边格子”，指令直接点名使用（如 RISC-V 的 x1、x86 的 rax），和运算单元在同一个时钟节拍里读写。编译器的一项重要工作，就是决定哪些变量放进寄存器。' },
    { n: 'L1 Cache', s: 1e-9, lat: '约 1 ns', hu: '约 1 秒', cap: '每核几十 KB', te: 'SRAM · 易失', ty: 'sram', d: '用 SRAM 做成：每一位由 6 个晶体管组成的小锁存电路保存，只要通电就一直保持，读写极快；但一位就要 6 个晶体管，面积大、成本高，所以只有几十 KB。通常指令和数据各有一个（L1i、L1d）。' },
    { n: 'L2 Cache', s: 4e-9, lat: '约 4 ns', hu: '约 4 秒', cap: '每核约 1 MB', te: 'SRAM · 易失', ty: 'sram', d: '同样是 SRAM，更大也更远一点，多数 CPU 每个核心独享一个。L1 没找到时先来这里找。' },
    { n: 'L3 Cache', s: 1.5e-8, lat: '约 10–20 ns', hu: '约 10–20 秒', cap: '几 MB–上百 MB', te: 'SRAM · 易失', ty: 'sram', d: '多个核心共享的最后一级缓存（LLC）。核心之间交换数据可以在这里完成，不必绕到内存；但它离每个核心都更远，所以更慢。' },
    { n: '内存 DRAM', s: 9e-8, lat: '约 80–100 ns', hu: '约 1.5 分钟', cap: '几 GB–几 TB', te: 'DRAM · 易失', ty: 'dram', d: '每一位只用 1 个晶体管加 1 个微小电容：电容里有电荷算 1，没有算 0。密度高、便宜，但电容会漏电，必须定期刷新（典型做法是每 64 毫秒把所有行刷一遍），断电数据就没了。' },
    { n: '固态硬盘 SSD', s: 8e-5, lat: '约 50–100 µs', hu: '约 1 天', cap: '几百 GB–几十 TB', te: '闪存 · 非易失', ty: 'disk', d: '用 NAND 闪存：把电荷关进被绝缘层包围的“小笼子”里，断电也跑不掉。只能按页读写、按块擦除，所以 SSD 里有控制器负责地址映射、垃圾回收和磨损均衡。没有机械部件，随机读比机械硬盘快约 100 倍。' },
    { n: '机械硬盘 HDD', s: 8e-3, lat: '约 5–10 ms', hu: '约 2–4 个月', cap: '几 TB–二十多 TB', te: '磁盘 · 非易失', ty: 'disk', d: '磁头在每分钟几千转的盘片上读写磁化方向。随机访问要等磁头移到目标磁道（寻道）、再等盘片转到位，约几毫秒；一旦定位好，顺序读写其实不慢，所以备份、归档这类顺序写场景仍常用它。' }
  ];
  const NET = { n: '跨大洲网络往返', s: 0.15, lat: '约 150 ms', hu: '约 4.8 年' };
  let sel = 4, hum = 0;
  const svg = $('py-svg');
  const W = s => Math.max(1.5, (Math.log10(s) + 10) * 10);

  function draw() {
    const n = L.length, rh = 48, top = 30;
    const [w] = svgSize(svg, () => top + n * rh + 34);
    const pw = Math.min(w * 0.6, 460), cx = pw / 2 + 4;
    let s = `<text class="tm" x="4" y="16">越往上：越快、越小、每 GB 越贵</text>`;
    L.forEach((l, i) => {
      const y0 = top + i * rh, y1 = y0 + rh - 3, a = pw / 2 * (0.22 + 0.78 * i / n), b = pw / 2 * (0.22 + 0.78 * (i + 1) / n);
      s += `<g class="m04-ly ${l.ty}${i === sel ? ' on' : ''}" data-i="${i}" tabindex="0" role="button" aria-pressed="${i === sel}" aria-label="${l.n}，延迟${l.lat}，容量${l.cap}">`
        + `<path d="M${cx - a},${y0}L${cx + a},${y0}L${cx + b},${y1}L${cx - b},${y1}Z"/>`
        + `<text class="m04-nm" x="${cx}" y="${y0 + rh / 2 + 4}" text-anchor="middle">${l.n}</text>`
        + `<text class="m04-cp" x="${pw + 16}" y="${y0 + 19}">${l.cap}</text><text class="tm" x="${pw + 16}" y="${y0 + 37}">${l.te}</text></g>`;
    });
    const dy = top + 5 * rh - 1.5;
    s += `<line x1="0" x2="${w}" y1="${dy}" y2="${dy}" class="s-mute" stroke-dasharray="4 4"/>`;
    s += `<text class="tm" x="4" y="${top + n * rh + 20}">越往下：越大、越慢、每 GB 越便宜</text>`;
    svg.innerHTML = s;
  }
  function side() {
    $('py-bars').innerHTML = [...L, NET].map((l, i) =>
      `<button class="m04-bar${i === sel ? ' on' : ''}${i === L.length ? ' net' : ''}" data-i="${i}"${i === L.length ? ' disabled' : ''}><b>${l.n}</b><i style="width:${W(l.s)}%"></i><em>${hum ? l.hu : l.lat}</em></button>`).join('');
    const tk = hum ? ['1 秒', '17 分钟', '12 天', '32 年'] : ['1 ns', '1 µs', '1 ms', '1 s'];
    $('py-axis').innerHTML = '<span></span><div>' + tk.map((t, i) => `<span style="left:${10 + 30 * i}%">${t}</span>`).join('') + '</div>';
    const l = L[sel];
    $('py-info').innerHTML = `<b>${l.n}</b><p class="m04-kv">延迟 ${l.lat}${hum ? `（换算后 ${l.hu}）` : ''} · 容量 ${l.cap} · ${l.te}</p><p>${l.d}</p>`;
  }
  const pick = i => { if (i >= 0 && i < L.length) { sel = i; draw(); side(); } };
  svg.addEventListener('click', e => { const g = e.target.closest('.m04-ly'); if (g) pick(+g.dataset.i); });
  keyClick(svg, '.m04-ly');
  $('py-bars').addEventListener('click', e => { const b = e.target.closest('.m04-bar'); if (b) pick(+b.dataset.i); });
  seg('py-mode', d => { hum = +d.m; side(); });
  watch(svg, draw);
  draw(); side();
});

/* ---------------- d-cache：Cache 模拟器 ---------------- */
safe('d-cache', () => {
  const HIT = 1, MISS = 80, WAYS = [1, 2, 8];
  const PAT = [
    () => { const a = []; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) a.push(i * 8 + j); return a; },
    () => { const a = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) a.push(i * 8 + j); return a; },
    sd => { let s = sd >>> 0; const a = []; for (let n = 0; n < 64; n++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; a.push((s >>> 9) % 128); } return a; },
    () => { const a = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 16; k++) a.push(k); return a; }
  ];
  const CODE = [
    'for (int i = 0; i < 8; i++)\n    for (int j = 0; j < 8; j++)\n        sum += a[i][j];   // 一行一行走',
    'for (int j = 0; j < 4; j++)\n    for (int i = 0; i < 16; i++)\n        sum += a[i][j];   // 一列一列走',
    'for (int n = 0; n < 64; n++)\n    sum += a[rnd(16)][rnd(8)];   // 东一下西一下',
    'for (int r = 0; r < 4; r++)\n    for (int k = 0; k < 16; k++)\n        sum += a[k / 8][k % 8];   // 反复用前两行'
  ];
  let pat = 0, map = 0, sd = 7, seq, pos, sets, out, hits, last, tk, timer = null;
  const nS = () => 8 / WAYS[map], ib = () => Math.log2(nS()), tb = () => 5 - ib();
  const lineName = L => `a[${L >> 1}][${(L & 1) * 4}–${(L & 1) * 4 + 3}]`;
  const tagOf = L => Math.floor(L / nS()).toString(2).padStart(tb(), '0');

  function reset() {
    seq = PAT[pat](sd); pos = 0; hits = 0; tk = 0; last = null;
    sets = Array.from({ length: nS() }, () => Array(WAYS[map]).fill(null));
    out = new Array(128).fill(0);
  }
  function access() {
    if (pos >= seq.length) return false;
    const k = seq[pos++], L = k >> 2, si = L % nS(), set = sets[si];
    tk++;
    let wi = set.findIndex(e => e && e.L === L), ev = null;
    const hit = wi >= 0;
    if (hit) { set[wi].t = tk; hits++; }
    else {
      wi = set.findIndex(e => !e);
      if (wi < 0) { wi = set.reduce((b, e, i) => e.t < set[b].t ? i : b, 0); ev = set[wi].L; }
      set[wi] = { L, t: tk };
    }
    out[k] = hit ? 1 : 2;
    last = { k, L, si, wi, hit, ev };
    return true;
  }
  function draw() {
    const inC = new Set(sets.flat().filter(Boolean).map(e => e.L));
    let h = '<span></span>' + Array.from({ length: 8 }, (_, j) => `<b class="${j % 4 ? '' : 'l0'}">${j}</b>`).join('');
    for (let i = 0; i < 16; i++) {
      h += `<span>a[${i}]</span>`;
      for (let j = 0; j < 8; j++) {
        const k = i * 8 + j, o = out[k];
        h += `<i class="${o === 1 ? 'h' : o === 2 ? 'm' : inC.has(k >> 2) ? 'in' : ''}${j % 4 ? '' : ' l0'}${last && last.k === k ? ' cur' : ''}"></i>`;
      }
    }
    $('ca-arr').innerHTML = h;
    if (last) {
      const a = last.k * 4, bits = a.toString(2).padStart(9, '0'), t = tb(), x = ib();
      const tg = bits.slice(0, t), ix = bits.slice(t, t + x), of = bits.slice(5);
      $('ca-addr').innerHTML = `a[${last.k >> 3}][${last.k & 7}] → 字节地址 ${a} = <span class="m04-tg">${tg}</span>${x ? ` <span class="m04-ix">${ix}</span>` : ''} <span class="m04-of">${of}</span>　`
        + `<span class="m04-tg">tag ${tg}</span> · ${x ? `<span class="m04-ix">组 ${parseInt(ix, 2)}</span>` : '只有 1 组'} · <span class="m04-of">行内第 ${parseInt(of, 2)} 字节</span> → <b class="${last.hit ? 'm04-hit' : 'm04-miss'}">${last.hit ? '命中' : '缺失'}</b>`
        + (last.ev != null ? `，挤走了 ${lineName(last.ev)}` : last.hit ? '' : '，从内存搬入这一行');
    } else $('ca-addr').textContent = '还没有访问。地址拆分：最低 4 位是行内偏移（每行 16 字节），中间几位选“组”，剩下的高位是 tag。';
    const w = WAYS[map], lines = $('ca-lines');
    lines.style.gridTemplateColumns = w === 8 ? 'minmax(0,1fr)' : `repeat(auto-fill,minmax(min(100%,${w === 1 ? 130 : 220}px),1fr))`;
    lines.innerHTML = sets.map((set, si) => `<div class="m04-set"><span>${w === 8 ? '只有 1 组：任何一行都可以放进 8 个位置中的任意一个' : `组 ${si}（${w} 个位置）`}</span><div style="grid-template-columns:repeat(${w === 8 ? 'auto-fill,minmax(110px' : w + ',minmax(0'},1fr))">`
      + set.map((e, wi) => `<div class="m04-slot${last && last.si === si && last.wi === wi ? (last.hit ? ' h' : ' m') : ''}">${e ? lineName(e.L) : '空'}<small>${e ? 'tag ' + tagOf(e.L) : '—'}</small></div>`).join('') + '</div></div>').join('');
    $('ca-n').textContent = `${pos} / ${seq.length}`;
    $('ca-hr').textContent = pos ? pct(hits / pos, 1) : '—';
    $('ca-amat').textContent = pos ? `约 ${fmt(HIT + (1 - hits / pos) * MISS, 1)} ns` : '—';
  }
  const play = $('ca-play');
  const stop = () => { clearInterval(timer); timer = null; play.setAttribute('aria-pressed', 'false'); play.textContent = '播放'; };
  $('ca-step').addEventListener('click', () => { stop(); if (pos >= seq.length) reset(); access(); draw(); });
  $('ca-all').addEventListener('click', () => { stop(); while (access()); draw(); });
  $('ca-reset').addEventListener('click', () => { stop(); if (pat === 2) sd++; reset(); draw(); });
  play.addEventListener('click', () => {
    if (timer) { stop(); return; }
    if (pos >= seq.length) reset();
    play.setAttribute('aria-pressed', 'true'); play.textContent = '暂停';
    timer = setInterval(() => { if (!access()) stop(); draw(); }, M.RM() ? 500 : 220);
  });
  seg('ca-pat', d => { stop(); pat = +d.p; $('ca-code').textContent = CODE[pat]; reset(); draw(); });
  seg('ca-map', d => { stop(); map = +d.m; reset(); draw(); });
  visible($('d-cache'), v => { if (!v) stop(); });
  $('ca-code').textContent = CODE[0];
  reset();
  for (let i = 0; i < 20; i++) access();
  draw();
});

/* ---------------- d-vm：虚拟地址翻译 ---------------- */
safe('d-vm', () => {
  const H4 = v => '0x' + v.toString(16).toUpperCase().padStart(4, '0');
  const H3 = v => '0x' + v.toString(16).toUpperCase().padStart(3, '0');
  const H1 = v => '0x' + v.toString(16).toUpperCase();
  const base = () => ({
    pt: {
      A: { 0: { u: '代码', p: 1, f: 2, w: 0 }, 1: { u: '全局数据', p: 1, f: 5, w: 1 }, 2: { u: '堆', p: 0, f: null, w: 1 }, 8: { u: '共享库 libc', p: 1, f: 0, w: 0 }, 15: { u: '栈', p: 1, f: 3, w: 1 } },
      B: { 0: { u: '代码', p: 1, f: 4, w: 0 }, 1: { u: '全局数据', p: 1, f: 6, w: 1 }, 8: { u: '共享库 libc', p: 1, f: 0, w: 0 }, 15: { u: '栈', p: 1, f: 1, w: 1 } }
    },
    tlb: [{ pr: 'A', v: 0, f: 2, w: 0, t: 1 }, { pr: 'A', v: 1, f: 5, w: 1, t: 2 }, { pr: 'B', v: 15, f: 1, w: 1, t: 3 }, null],
    fr: ['共享 libc', 'B 栈', 'A 代码', 'A 栈', 'B 代码', 'A 全局数据', 'B 全局数据', '空闲'],
    disk: 1, t: 3
  });
  const PRE = [
    { pr: 'A', va: 0x1234, w: 0 }, { pr: 'A', va: 0xF0A8, w: 0 }, { pr: 'A', va: 0x2010, w: 0 },
    { pr: 'A', va: 0x0100, w: 1 }, { pr: 'B', va: 0x1234, w: 0 }
  ];
  let S = base(), snap, req = { pr: 'A', va: 0xF0A8, w: 0 }, steps = [], idx = 0, timer = null;
  const clone = o => JSON.parse(JSON.stringify(o));

  function fill(pr, v, f, w) {
    if (S.tlb.some(e => e && e.pr === pr && e.v === v)) return;
    let i = S.tlb.findIndex(e => !e);
    if (i < 0) i = S.tlb.reduce((b, e, j) => e.t < S.tlb[b].t ? j : b, 0);
    S.tlb[i] = { pr, v, f, w, t: ++S.t };
  }
  function plan({ pr, va, w: wr }) {
    const vpn = va >> 12, off = va & 0xFFF, st = [], pte = S.pt[pr][vpn], op = wr ? '写' : '读';
    st.push({ t: `<b>拆地址</b>：一页 4 KB = 2<sup>12</sup> 字节，所以低 12 位（3 个十六进制位）是页内偏移 ${H3(off)}，剩下的高 4 位是虚拟页号 ${H1(vpn)}。`, hl: { va: 1 } });
    const ti = S.tlb.findIndex(e => e && e.pr === pr && e.v === vpn);
    let f, canW, cost;
    if (ti >= 0) {
      f = S.tlb[ti].f; canW = S.tlb[ti].w; cost = '几乎为 0';
      st.push({ t: `<b>查 TLB</b>：找到「进程 ${pr}，页号 ${H1(vpn)} → 页框 ${f}」，命中！TLB 就在 MMU 里，一两个周期就查完。`, hl: { tlb: [pr, vpn] }, fx: () => { const e = S.tlb.find(x => x && x.pr === pr && x.v === vpn); if (e) e.t = ++S.t; } });
    } else {
      st.push({ t: `<b>查 TLB</b>：没有「进程 ${pr}，页号 ${H1(vpn)}」这一项，未命中，只好去查页表。`, hl: { tlbMiss: 1 } });
      if (!pte) {
        st.push({ t: `<b>页表遍历</b>：进程 ${pr} 的页表里没有页号 ${H1(vpn)}，说明这段地址从没分配给它（例如野指针、越界）。`, hl: { pt: -1, bad: 1 } });
        st.push({ t: `<b>异常</b>：CPU 触发异常，交给操作系统；操作系统判定为非法访问，给进程发 <span class="t" data-k="segfault">SIGSEGV（段错误）</span>，进程被终止。`, hl: { os: 1, bad: 1 }, res: ['段错误', '进程被终止'] });
        return st;
      }
      st.push({ t: `<b>页表遍历</b>：MMU 到内存里读进程 ${pr} 页表的 ${H1(vpn)} 号项：${pte.p ? `有效，页框 ${pte.f}，${pte.w ? '可读写' : '只读'}。` : '「在内存」标记是 0，这一页现在不在物理内存里。'}真实 x86-64 要逐级查 4 层页表，最多多出 4 次访存。`, hl: { pt: vpn } });
      canW = pte.w; cost = '几次额外访存，约几十至上百 ns';
      if (!pte.p) {
        let fi = S.fr.indexOf('空闲');
        const vic = fi < 0;
        if (vic) fi = 7;
        st.push({ t: `<b>缺页异常</b>：CPU 暂停这条指令，跳进操作系统的缺页处理程序（从用户态切到内核态）。`, hl: { pt: vpn, os: 1 } });
        st.push({ t: `<b>找页框</b>：${vic ? `没有空闲页框，按<span class="t" data-k="pagereplace">置换</span>策略挑中页框 ${fi}，先把它原来的内容腾出去。` : `物理内存里页框 ${fi} 空着，就用它。没有空闲时，要按置换策略挑一个不常用的旧页腾出来。`}`, hl: { pm: fi, os: 1 } });
        st.push({ t: `<b>读磁盘</b>：把这一页的 4 KB 从磁盘（交换区或文件）读进页框 ${fi}。这是最慢的一步：SSD 约几十微秒，机械硬盘约几毫秒，这期间 CPU 会先去跑别的进程。`, hl: { pm: fi, disk: 1, os: 1 }, fx: () => { S.fr[fi] = `${pr} ${pte.u}`; S.disk = 0; } });
        st.push({ t: `<b>更新页表</b>：页号 ${H1(vpn)} → 页框 ${fi}，「在内存」标记置 1。`, hl: { pt: vpn, os: 1 }, fx: () => { const e = S.pt[pr][vpn]; e.p = 1; e.f = fi; } });
        st.push({ t: `<b>重新执行</b>：回到用户程序，把刚才那条指令再执行一遍，这次页表有效了。`, hl: { pt: vpn } });
        f = fi; cost = '一次磁盘读，微秒到毫秒级';
      } else f = pte.f;
      st.push({ t: `<b>填 TLB</b>：把「进程 ${pr}，页号 ${H1(vpn)} → 页框 ${f}」存进 TLB（满了就挤掉最久没用的一项），下次访问同一页就能直接命中。`, hl: { tlb: [pr, vpn] }, fx: () => fill(pr, vpn, f, canW) });
    }
    const ok = !wr || canW;
    st.push({ t: `<b>权限检查</b>：${op}操作，${ok ? '允许。' : '但这一页是只读的代码页 → 违规！'}`, hl: { tlb: ti >= 0 ? [pr, vpn] : null, pt: ti >= 0 ? null : vpn, bad: !ok } });
    if (!ok) {
      st.push({ t: `<b>保护异常</b>：CPU 拒绝写入并触发异常，操作系统给进程发 <span class="t" data-k="segfault">SIGSEGV</span>。代码页设成只读，可以防止程序意外（或被攻击时）改写自己的指令。`, hl: { os: 1, bad: 1 }, res: ['段错误', '写只读页被拦下'] });
      return st;
    }
    const pa = f << 12 | off;
    st.push({ t: `<b>拼物理地址</b>：页框号 ${f} 作为高位，接上原来的偏移 ${H3(off)}，得到物理地址 ${H4(pa)}。接下来拿它去查 Cache、读内存。`, hl: { pa: 1, pm: f }, res: [H4(pa), cost], pa });
    return st;
  }

  function render() {
    const s = steps[idx] || { hl: {} }, hl = s.hl, done = steps.slice(0, idx + 1), r = done.find(x => x.res), vpn = req.va >> 12, off = req.va & 0xFFF;
    const fin = done.find(x => x.pa !== undefined);
    $('vm-addr').innerHTML = `<div class="m04-addr"><small>虚拟地址（进程 ${req.pr}，${req.w ? '写' : '读'}）</small><span class="m04-vpn">${H1(vpn)}</span><span class="m04-off">${off.toString(16).toUpperCase().padStart(3, '0')}</span><em>页号 ${H1(vpn)} · 偏移 ${H3(off)}</em></div>`
      + `<div class="m04-addr"><small>物理地址</small>${fin ? `<span class="m04-pfn">${H1(fin.pa >> 12)}</span><span class="m04-off">${off.toString(16).toUpperCase().padStart(3, '0')}</span><em>页框 ${fin.pa >> 12} · 偏移 ${H3(off)}</em>` : `<span class="m04-unk">${r ? '无' : '？'}</span><em>${r ? '翻译失败' : '还没算出来'}</em>`}</div>`;
    $('vm-os').hidden = !hl.os;
    $('vm-vab').classList.toggle('on', !!(hl.va || hl.pa));
    const tk = hl.tlb ? hl.tlb : null;
    $('vm-tlbb').classList.toggle('on', !!(tk || hl.tlbMiss));
    $('vm-tlb').innerHTML = (hl.tlbMiss ? '<caption class="m04-cap">未命中：表里没有这一项</caption>' : '') + '<thead><tr><th>进程</th><th>页号</th><th>页框</th><th>可写</th></tr></thead><tbody>' + S.tlb.map(e => e
      ? `<tr class="${tk && e.pr === tk[0] && e.v === tk[1] ? (hl.bad ? 'bad' : 'on') : ''}"><td>${e.pr}</td><td>${H1(e.v)}</td><td>${e.f}</td><td>${e.w ? '是' : '否'}</td></tr>`
      : '<tr><td colspan="4" class="m04-mute">空</td></tr>').join('') + '</tbody>';
    const P = S.pt[req.pr], keys = Object.keys(P).map(Number).sort((a, b) => a - b);
    $('vm-pth').textContent = `进程 ${req.pr} 的页表`;
    $('vm-ptb').classList.toggle('on', hl.pt !== undefined && hl.pt !== null);
    $('vm-pt').innerHTML = '<thead><tr><th>页号</th><th>用途</th><th>在内存</th><th>页框</th><th>可写</th></tr></thead><tbody>' + keys.map(v => {
      const e = P[v];
      return `<tr class="${hl.pt === v ? (hl.bad ? 'bad' : 'on') : ''}"><td>${H1(v)}</td><td>${e.u}</td><td>${e.p ? '是' : '否'}</td><td>${e.p ? e.f : '—'}</td><td>${e.w ? '是' : '否'}</td></tr>`;
    }).join('') + `<tr class="${hl.pt === -1 ? 'bad' : ''}"><td colspan="5" class="m04-mute">其余页号：未分配</td></tr></tbody>`;
    $('vm-pmb').classList.toggle('on', hl.pm !== undefined);
    $('vm-pm').innerHTML = S.fr.map((o, i) => `<div class="${hl.pm === i ? 'on' : o[0] === 'A' ? 'a' : o[0] === 'B' ? 'b' : o === '空闲' ? 'free' : 'sh'}"><b>页框 ${i}</b>${o}</div>`).join('');
    const dk = $('vm-disk');
    dk.textContent = S.disk ? '磁盘（交换区）：进程 A 的堆页 0x2 暂时存放在这里' : '磁盘（交换区）：进程 A 的堆页已调入内存';
    dk.classList.toggle('on', !!hl.disk);
    $('vm-steps').innerHTML = done.map((x, i) => `<li class="${i === idx ? 'on' : ''}">${x.t}</li>`).join('');
    $('vm-res').textContent = r ? r.res[0] : '…';
    $('vm-cost').textContent = r ? r.res[1] : '…';
    $('vm-next').disabled = idx >= steps.length - 1;
  }
  const auto = $('vm-auto');
  const stop = () => { clearInterval(timer); timer = null; auto.setAttribute('aria-pressed', 'false'); auto.textContent = '自动播放'; };
  const enter = i => { idx = i; if (steps[i].fx) steps[i].fx(); render(); };
  function start(r) {
    stop(); req = r; snap = clone(S); steps = plan(r); enter(0);
  }
  const setSeg = (id, attr, val) => document.querySelectorAll(`#${id} button`).forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] === String(val)));
  function load(r) {
    setSeg('vm-pr', 'p', r.pr); setSeg('vm-op', 'w', r.w);
    $('vm-in').value = H4(r.va);
    start({ ...r });
  }
  $('vm-next').addEventListener('click', () => { stop(); if (idx < steps.length - 1) enter(idx + 1); });
  $('vm-again').addEventListener('click', () => { stop(); S = clone(snap); steps = plan(req); enter(0); });
  $('vm-reset').addEventListener('click', () => { S = base(); start(req); });
  auto.addEventListener('click', () => {
    if (timer) { stop(); return; }
    if (idx >= steps.length - 1) { S = clone(snap); steps = plan(req); enter(0); }
    auto.setAttribute('aria-pressed', 'true'); auto.textContent = '暂停';
    timer = setInterval(() => { if (idx < steps.length - 1) enter(idx + 1); if (idx >= steps.length - 1) stop(); }, 1400);
  });
  seg('vm-pre', d => load(PRE[+d.i]));
  const custom = () => {
    const v = $('vm-in').value.trim();
    if (!/^(0x)?[0-9a-f]{1,4}$/i.test(v)) { $('vm-steps').innerHTML = `<li class="on">“${esc(v)}”不是 0x0000–0xFFFF 之间的十六进制地址，请重新输入，例如 0x8040。</li>`; return; }
    document.querySelectorAll('#vm-pre button').forEach(b => b.setAttribute('aria-pressed', 'false'));
    const pr = document.querySelector('#vm-pr [aria-pressed=true]').dataset.p, w = +document.querySelector('#vm-op [aria-pressed=true]').dataset.w;
    start({ pr, va: parseInt(v.replace(/^0x/i, ''), 16), w });
  };
  seg('vm-pr', () => {});
  seg('vm-op', () => {});
  $('vm-go').addEventListener('click', custom);
  $('vm-in').addEventListener('keydown', e => { if (e.key === 'Enter') custom(); });
  visible($('d-vm'), v => { if (!v) stop(); });

  // 初始画面：「TLB 未命中」情景走到页表遍历
  start(PRE[1]);
  enter(1); enter(2);
});
}
