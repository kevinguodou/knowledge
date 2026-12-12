// N02 物理层与通信介质：d-signal（比特变信号 + 噪声）、d-media（介质与距离）
{
const { $, safe, svgSize, watch, fmt, esc, seg, range } = M;

M.term('spectrum', { n: '频谱 / 频段', d: '一段连续的频率范围。无线电、Wi-Fi、手机信号各用一段频谱，频段越宽，能塞进去的数据越多；同一频段里的设备会互相干扰。', a: '马路的宽度：越宽能并排跑的车越多。', m: 'N02' });
M.term('crosstalk', { n: '串扰', d: '相邻线路里的信号互相“串门”：一对线上的电信号在旁边那对线上感应出干扰。双绞线把每对线绞起来，就是为了让干扰互相抵消。', a: '隔壁房间说话声透过墙传过来。', m: 'N02' });
M.term('mqam', { n: '多进制调制（QAM 等）', d: '让一个信号状态同时代表好几个比特：比如 16 种不同的振幅和相位组合，一次就能表示 4 个比特。状态分得越细传得越快，但需要更高的信噪比才不会看错。', a: '手电筒不只亮和灭，还分出 16 种亮度和颜色，一闪就能说 4 个比特。', m: 'N02' });
M.term('autoneg', { n: '自动协商', d: '网线两端的网卡插上后，自动商量用多快的速率（如 1 Gbps）、全双工还是半双工。协商失败或不一致时，会出现速度很慢、丢包很多的怪问题。', a: '两个人见面先确认用普通话还是方言交流。', m: 'N02' });
M.term('nrz', { n: 'NRZ（不归零编码）', d: '最直观的线路编码：高电平代表 1，低电平代表 0，一个比特期间电平保持不变。简单，但一长串相同的比特会变成一条平线，接收方难以对准节拍。', a: '手电筒亮着代表 1，灭着代表 0；连续好几个 0 时，对方只能数着时间猜。', m: 'N02' });
M.term('manchester', { n: '曼彻斯特编码', d: '每个比特的中间都有一次跳变：由低到高表示 1，由高到低表示 0（IEEE 802.3 约定）。跳变本身就是时钟，接收方永远不会数错节拍；代价是信号变化快一倍，占用带宽更多。早期 10 Mbps 以太网使用它。', a: '每打一个信号都“闪一下”，节拍一目了然。', m: 'N02' });
M.term('ber', { n: '误码率（BER）', d: '传输中出错的比特占总比特数的比例。光纤链路通常低到 10⁻¹² 以下，无线链路高得多，所以 Wi-Fi 自己还要做重传和纠错。', a: '打字一万个字里打错几个。', m: 'N02' });

// ---------------- d-signal ----------------
safe('d-signal', () => {
  const svg = $('sg-svg'), fig = svg.parentElement, inp = $('sg-text');
  const SPB = 20;
  let enc = 'nrz', noise = 0.4, seed = 1, maxBytes = 4;
  const rng = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const gauss = r => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  const level = (b, i) => enc === 'nrz' ? (b ? 1 : -1) : (i < SPB / 2 ? (b ? -1 : 1) : (b ? 1 : -1));

  const compute = () => {
    const all = [...new TextEncoder().encode(inp.value || ' ')];
    const bytes = all.slice(0, maxBytes);
    const bits = bytes.flatMap(b => [...b.toString(2).padStart(8, '0')].map(Number));
    const clean = [], rx = [];
    const r = rng(seed * 7919 + 101);
    const sig = noise * 2.2;
    bits.forEach(b => { for (let i = 0; i < SPB; i++) { const v = level(b, i); clean.push(v); rx.push(v + gauss(r) * sig); } });
    const dec = bits.map((_, k) => {
      const o = k * SPB;
      if (enc === 'nrz') return avg(rx.slice(o + 9, o + 12)) > 0 ? 1 : 0;
      return avg(rx.slice(o + 14, o + 17)) > avg(rx.slice(o + 4, o + 7)) ? 1 : 0;
    });
    // 最长一段没有跳变（以比特计）
    let run = 1, best = 1;
    for (let k = 1; k < bits.length; k++) { if (bits[k] === bits[k - 1]) run++; else run = 1; best = Math.max(best, run); }
    let bs = 0, be = 0;
    if (enc === 'nrz') { run = 1; for (let k = 1; k <= bits.length; k++) { if (k < bits.length && bits[k] === bits[k - 1]) run++; else { if (run === best && !be) { bs = k - run; be = k; } run = 1; } } }
    return { all, bytes, bits, clean, rx, dec, best, bs, be };
  };

  const draw = () => {
    const [w, H] = svgSize(svg, 262);
    maxBytes = Math.max(1, Math.min(4, Math.floor((w - 16) / 13 / 8)));
    const c = compute(), n = c.bits.length;
    const x0 = 8, bw = (w - 16) / n, sw = bw / SPB;
    const T1 = [44, 86], T2 = [138, 200];
    const yv = (v, [a, b], k = 1.05) => { const m = (a + b) / 2, h = (b - a) / 2; return m - Math.max(-k, Math.min(k, v)) * h / k; };
    let s = '';
    // 比特边界
    for (let k = 0; k <= n; k++) { const x = x0 + k * bw; s += `<line x1="${x}" y1="24" x2="${x}" y2="${T2[1] + 6}" class="s-rule" stroke-width="${k % 8 ? 0.6 : 1.4}"/>`; }
    // 最长无跳变段
    if (enc === 'nrz' && c.best >= 4) s += `<rect x="${x0 + c.bs * bw}" y="${T1[0] - 6}" width="${(c.be - c.bs) * bw}" height="${T1[1] - T1[0] + 12}" class="f-rs" opacity=".7"/>`;
    // 发送比特
    const big = bw >= 12;
    c.bits.forEach((b, k) => { if (big) s += `<text x="${x0 + (k + .5) * bw}" y="18" text-anchor="middle" class="tb">${b}</text>`; });
    s += `<text x="${x0}" y="${T1[0] - 10}" class="tm">发出的信号${enc === 'nrz' ? '（NRZ）' : '（曼彻斯特）'}</text>`;
    // 干净波形（阶梯）
    let d = '';
    c.clean.forEach((v, i) => { const xa = x0 + i * sw, xb = xa + sw, y = yv(v, T1); d += (i ? 'L' : 'M') + xa.toFixed(1) + ',' + y.toFixed(1) + 'L' + xb.toFixed(1) + ',' + y.toFixed(1); });
    s += `<path d="${d}" class="f-no s-ink" stroke-width="2"/>`;
    // 跳变点（接收方对时钟的机会）
    for (let i = 1; i < c.clean.length; i++) if (c.clean[i] !== c.clean[i - 1]) s += `<circle cx="${x0 + i * sw}" cy="${(T1[0] + T1[1]) / 2}" r="2.6" class="f-slate"/>`;
    if (enc === 'nrz' && c.best >= 4 && (c.be - c.bs) * bw > 110) s += `<text x="${x0 + (c.bs + c.be) / 2 * bw}" y="${T1[1] + 20}" text-anchor="middle" class="tr tb halo">${c.best} 个比特没有跳变</text>`;
    // 接收波形
    s += `<text x="${x0}" y="${T2[0] - 12}" class="tm">接收到的信号（含噪声）· 虚线为判决门限</text>`;
    const mid = (T2[0] + T2[1]) / 2;
    s += `<line x1="${x0}" y1="${mid}" x2="${w - 8}" y2="${mid}" class="s-mute" stroke-dasharray="4 3"/>`;
    let d2 = '';
    c.rx.forEach((v, i) => { d2 += (i ? 'L' : 'M') + (x0 + (i + .5) * sw).toFixed(1) + ',' + yv(v, T2, 1.8).toFixed(1); });
    s += `<path d="${d2}" class="f-no s-slate" stroke-width="1.3"/>`;
    // 判决出的比特
    const yb = T2[1] + 30;
    s += `<text x="${x0}" y="${yb + 26}" class="tm">接收端判断出的比特</text>`;
    c.dec.forEach((b, k) => {
      const bad = b !== c.bits[k], x = x0 + k * bw;
      if (bad) s += `<rect x="${x + 1}" y="${yb - 15}" width="${bw - 2}" height="21" class="f-red"/>`;
      if (big) s += `<text x="${x + bw / 2}" y="${yb}" text-anchor="middle" class="${bad ? 'tw tb' : ''}">${b}</text>`;
      else s += `<rect x="${x + 1}" y="${yb - 10}" width="${Math.max(1, bw - 2)}" height="12" class="${bad ? 'f-red' : b ? 'f-ink' : 'f-pale'}"/>`;
    });
    svg.innerHTML = s;

    // 侧栏
    const errs = c.dec.filter((b, k) => b !== c.bits[k]).length;
    $('sg-bits').textContent = n + ' 个';
    $('sg-run').textContent = enc === 'nrz' ? c.best + ' 个比特' : '不超过 1 个比特';
    $('sg-err').textContent = errs + ' / ' + n;
    const sent = new TextDecoder().decode(new Uint8Array(c.bytes));
    const out = [];
    for (let i = 0; i < c.dec.length; i += 8) out.push(parseInt(c.dec.slice(i, i + 8).join(''), 2));
    const got = new TextDecoder().decode(new Uint8Array(out));
    const cut = c.all.length > c.bytes.length ? `（为了看清，只画出前 ${c.bytes.length} 个字节）` : '';
    $('sg-out').innerHTML = errs
      ? `接收端还原出「<b>${esc(got)}</b>」，而发出的是「${esc(sent)}」。${errs} 个比特错了，链路层的 CRC 会发现这一帧不对，整帧丢弃，等上层重传。${esc(cut)}`
      : `接收端还原出「<b>${esc(got)}</b>」，全部正确。${noise > 0 ? '把噪声再调大一点试试。' : ''}${esc(cut)}`;
  };

  inp.addEventListener('input', draw);
  $('sg-pre').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; inp.value = b.dataset.t; draw(); });
  seg('sg-enc', d => { enc = d.e; draw(); });
  range('sg-noise', (v, o) => { noise = v / 100; o.textContent = v + '%'; draw(); })();
  $('sg-again').addEventListener('click', () => { seed++; draw(); });
  watch(fig, draw);
});

// ---------------- d-media ----------------
safe('d-media', () => {
  const MD = [
    { n: '双绞线 Cat6', r: 100, sp: '1 Gbps（10 Gbps 时约 55 m）', wk: '铜线衰减快、怕电磁干扰；靠绞合和屏蔽抵消串扰' },
    { n: '多模光纤 OM3', r: 300, sp: '10 Gbps', wk: '光在粗纤芯里多条路径散开，距离短，多用在机房内部' },
    { n: '单模光纤', r: 80000, sp: '10–400 Gbps', wk: '10 km（LR 模块）到 80 km（ZR 模块）一段；怕弯折和接头脏污' },
    { n: 'Wi-Fi 5 GHz', r: 25, sp: '几百 Mbps 到 1 Gbps 以上', wk: '穿墙衰减大；所有设备共享信道，轮流说话' },
    { n: 'Wi-Fi 2.4 GHz', r: 45, sp: '几十到几百 Mbps', wk: '传得更远但信道少，蓝牙、微波炉也挤在这个频段' },
  ];
  const LOG = 5; // 1 m … 100 km
  const xp = m => Math.max(0, Math.min(100, Math.log10(m) / LOG * 100));
  const fd = m => m < 1000 ? fmt(m, m < 10 ? 1 : 0) + ' m' : fmt(m / 1000, m < 1e4 ? 1 : 0) + ' km';
  $('md-ax').innerHTML = [1, 10, 100, 1000, 1e4, 1e5].map(m => `<span style="left:${xp(m)}%">${fd(m)}</span>`).join('');
  range('md-d', (v, o) => {
    const d = 10 ** (v / 100 * LOG);
    o.textContent = fd(d);
    $('md-rows').innerHTML = MD.map(m => {
      const ok = d <= m.r;
      return `<div class="n02-r"><div class="nm"><b>${m.n}</b><span>${m.sp}</span></div><div><div class="n02-tk"><i style="width:${xp(m.r)}%"></i><em style="left:${xp(d)}%"></em></div><p class="ws"><span class="pill ${ok ? 'ok' : 'on'}">${ok ? '够得着' : '超出单段距离'}</span> 单段约 ${fd(m.r)}。${m.wk}</p></div></div>`;
    }).join('');
    const can = MD.filter(m => d <= m.r).map(m => m.n);
    $('md-msg').textContent = can.length === MD.length ? `${fd(d)}：五种介质都够得着。` : can.length ? `${fd(d)}：还能直接到达的只剩 ${can.join('、')}。` : `${fd(d)}：单段都够不着了，需要中继、放大或多段转发。`;
  })();
});
}
