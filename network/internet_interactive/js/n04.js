// N04 网络层与路由体系：d-cidr（子网计算）、d-lpm（最长前缀匹配）、d-trace（TTL 与 traceroute）、d-bgp（BGP 与前缀劫持）
{
const { $, safe, svgSize, watch, RM, fmt, esc } = M;

M.term('rpki', { n: 'RPKI（资源公钥基础设施）', d: '给 IP 地址段的分配关系配上数字证书：地址的合法主人签发一份 ROA，写明“哪个 AS 有权宣告这段前缀、最长宣告到多细”。启用路由源校验的 AS 会丢弃对不上的 BGP 宣告，用来挡住前缀劫持。', a: '房产证：谁能对外出租这套房子，要看登记在谁名下。', m: 'N04' });
M.term('loopback', { n: '回环地址（127.0.0.1）', d: '发给“本机自己”的地址，数据不会真正离开网卡。localhost 就指向它，常用来在本机测试服务。', a: '给自己寄信，信在家门口就转回来了。', m: 'N04' });
M.term('icmpte', { n: 'ICMP 超时报文（Time Exceeded）', d: '路由器把 TTL 减到 0、丢弃数据包时，回给发送方的 ICMP 报错消息，里面带着这台路由器自己的地址。traceroute 就靠收集这些报文认出沿途每一跳。', a: '中转站退回包裹时附的一张“到我这儿超期了”的回执。', m: 'N04' });

// ---------- 工具：IP 字符串 ⇄ 32 位无符号整数 ----------
const ip2n = s => {
  const m = String(s).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const o = m.slice(1).map(Number);
  if (o.some(x => x > 255)) return null;
  return ((o[0] << 24) >>> 0) + (o[1] << 16) + (o[2] << 8) + o[3];
};
const n2ip = n => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
const maskOf = p => p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0;
const bitAt = (n, i) => (n >>> (31 - i)) & 1;
const inNet = (n, net, p) => ((n & maskOf(p)) >>> 0) === ((ip2n(net) & maskOf(p)) >>> 0);

const KINDS = [
  ['127.0.0.0', 8, '回环地址', '发给本机自己，数据不会离开网卡。'],
  ['10.0.0.0', 8, '私有地址', '只在内网使用，可在无数个内网重复使用；上互联网要经过 NAT。'],
  ['172.16.0.0', 12, '私有地址', '只在内网使用，可在无数个内网重复使用；上互联网要经过 NAT。'],
  ['192.168.0.0', 16, '私有地址', '家用路由器最常用的私有网段，上互联网要经过 NAT。'],
  ['100.64.0.0', 10, '运营商共享地址', '运营商级 NAT（CGNAT）内部使用，说明你前面还有一层运营商的 NAT。'],
  ['169.254.0.0', 16, '链路本地地址', '没拿到 DHCP 地址时系统自己配的地址，只能在本链路通信。'],
  ['192.0.2.0', 24, '文档示例地址', '专门留给书和文档举例用，不会出现在真实互联网上。'],
  ['198.51.100.0', 24, '文档示例地址', '专门留给书和文档举例用，不会出现在真实互联网上。'],
  ['203.0.113.0', 24, '文档示例地址', '专门留给书和文档举例用，不会出现在真实互联网上。'],
  ['224.0.0.0', 4, '组播地址', '发给订阅了这个组的一群接收者，不是某一台主机。'],
  ['0.0.0.0', 8, '特殊地址', '表示“本网络 / 未指定”，不能当通信目标。'],
  ['240.0.0.0', 4, '保留地址', '保留未分配，正常网络里不会用到。'],
];
const kindOf = n => {
  if (n === 0xFFFFFFFF) return ['受限广播', '发给本网段所有设备，路由器不会转发它。'];
  const k = KINDS.find(([net, p]) => inNet(n, net, p));
  return k ? [k[2], k[3]] : ['公网地址', '全球唯一，可以在互联网上被路由到。'];
};

// ---------------- d-cidr ----------------
safe('d-cidr', () => {
  const ipIn = $('cd-ip'), pIn = $('cd-p'), ip2In = $('cd-ip2'), out = document.querySelector('output[for="cd-p"]');
  const draw = () => {
    const n = ip2n(ipIn.value), p = +pIn.value;
    out.textContent = '/' + p;
    $('cd-nb').textContent = p; $('cd-hb').textContent = 32 - p;
    ipIn.setAttribute('aria-invalid', n == null);
    if (n == null) {
      $('cd-bits').innerHTML = '<p class="msg">请输入形如 192.168.1.37 的 IPv4 地址，每段 0–255。</p>';
      ['cd-mask', 'cd-net', 'cd-bc', 'cd-n'].forEach(id => $(id).textContent = '—');
      $('cd-calc').textContent = ''; $('cd-range').textContent = ''; $('cd-same').textContent = '';
      return;
    }
    const m = maskOf(p), net = (n & m) >>> 0, bc = (net | (~m >>> 0)) >>> 0;
    $('cd-bits').innerHTML = [0, 1, 2, 3].map(o => {
      const v = (n >>> (24 - 8 * o)) & 255;
      const cells = [...Array(8)].map((_, j) => {
        const i = o * 8 + j;
        return `<i class="${i < p ? 'ln' : 'n04-hi'}${i === p ? ' n04-cut' : ''}">${bitAt(n, i)}</i>`;
      }).join('');
      return `<div class="n04-oct"><b>${v}</b><div>${cells}</div></div>`;
    }).join('');
    const hosts = p <= 30 ? 2 ** (32 - p) - 2 : p === 31 ? 2 : 1;
    $('cd-mask').textContent = n2ip(m);
    $('cd-net').textContent = n2ip(net) + '/' + p;
    $('cd-bc').textContent = p >= 31 ? '无' : n2ip(bc);
    $('cd-n').textContent = M.cn(hosts);
    $('cd-range').textContent = p <= 30 ? `可分配给设备：${n2ip(net + 1)} – ${n2ip(bc - 1)}（网络地址和广播地址不能给设备用）`
      : p === 31 ? `点对点链路：${n2ip(net)} 和 ${n2ip(bc)} 两个地址都能用`
      : `只代表 ${n2ip(n)} 这一台主机`;
    $('cd-calc').innerHTML = `<code>${esc(n2ip(n))}</code> 按位与 <code>${esc(n2ip(m))}</code> = <b>${esc(n2ip(net))}</b>，前缀每长 1 位，网络就小一半。`;
    const [k, kd] = kindOf(n);
    $('cd-kind').textContent = k; $('cd-kind').className = 'pill' + (k === '公网地址' ? ' on' : '');
    $('cd-kd').textContent = kd;
    const n2 = ip2n(ip2In.value);
    ip2In.setAttribute('aria-invalid', n2 == null);
    $('cd-same').textContent = n2 == null ? '第二个地址格式不对。'
      : n2 === n ? '两个地址一样，就是同一台设备。'
      : ((n2 & m) >>> 0) === net
        ? `同一子网：直接用 ARP 问出 ${n2ip(n2)} 的 MAC，帧直接发过去，不经过路由器。`
        : `不在同一子网：包要交给默认网关（路由器）转发，ARP 问的是网关的 MAC，而不是 ${n2ip(n2)} 的。`;
  };
  ipIn.addEventListener('input', draw);
  ip2In.addEventListener('input', draw);
  pIn.addEventListener('input', draw);
  $('cd-pre').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    ipIn.value = b.dataset.ip; pIn.value = b.dataset.p; draw();
  });
  draw();
});

// ---------------- d-lpm ----------------
safe('d-lpm', () => {
  const ROUTES = [
    { net: '0.0.0.0', p: 0, nh: '198.51.100.1', ifc: 'wan0', d: '默认路由：其余地址都交给运营商' },
    { net: '10.0.0.0', p: 8, nh: '10.255.0.1', ifc: 'vpn0', d: '所有分支机构，走 VPN 隧道' },
    { net: '10.1.0.0', p: 16, nh: '10.0.0.2', ifc: 'dc1', d: '北京机房' },
    { net: '10.1.2.0', p: 24, nh: '10.0.0.6', ifc: 'dc2', d: '北京机房里的 Redis 集群，走专线' },
    { net: '172.16.0.0', p: 12, nh: '10.255.0.9', ifc: 'vpn1', d: '合作方网络' },
    { net: '192.168.1.0', p: 24, nh: '直连', ifc: 'lan0', d: '办公室局域网，接口直接相连' },
  ];
  const ipIn = $('lp-ip');
  const bits = (n, p) => [...Array(32)].map((_, i) => (i < p ? bitAt(n, i) : '·') + (i % 8 === 7 && i < 31 ? '.' : '')).join('');
  const draw = () => {
    const d = ip2n(ipIn.value);
    ipIn.setAttribute('aria-invalid', d == null);
    if (d == null) {
      $('lp-dbits').textContent = '格式不对';
      $('lp-msg').textContent = '请输入形如 10.1.2.37 的 IPv4 地址。';
      return;
    }
    $('lp-dbits').textContent = bits(d, 32);
    let best = null, cnt = 0;
    const rows = ROUTES.map(r => {
      const nn = ip2n(r.net), m = maskOf(r.p), hit = ((d & m) >>> 0) === nn;
      if (hit) { cnt++; if (!best || r.p > best.p) best = r; }
      let f = -1;
      if (!hit) for (let i = 0; i < r.p; i++) if (bitAt(d, i) !== bitAt(nn, i)) { f = i; break; }
      // 前缀位：对上的蓝，第一个对不上的红，之后的灰
      let html = '';
      for (let i = 0; i < 32; i++) {
        const ch = i < r.p ? bitAt(nn, i) : '·';
        const cls = i >= r.p ? 'n04-dim' : hit || i < f ? 'n04-ok' : i === f ? 'n04-x' : 'n04-dim';
        html += `<span class="${cls}">${ch}</span>` + (i % 8 === 7 && i < 31 ? '.' : '');
      }
      return { r, hit, html };
    });
    $('lp-rts').innerHTML = rows.map(({ r, hit, html }) =>
      `<div class="n04-rt${hit ? ' m' : ''}${r === best ? ' best' : ''}"><code class="n04-pf">${r.net}/${r.p}</code><code class="n04-pb">${html}</code><span class="n04-nh">→ ${esc(r.nh)} · ${esc(r.ifc)}</span><small>${esc(r.d)}${r === best ? ' ← 选中' : hit ? ' ← 也匹配' : ''}</small></div>`).join('');
    $('lp-cnt').textContent = cnt + ' 条';
    $('lp-best').textContent = best ? `${best.net}/${best.p}` : '无';
    $('lp-nh').textContent = best ? best.nh : '—';
    $('lp-if').textContent = best ? best.ifc : '—';
    $('lp-msg').textContent = !best ? '没有匹配：路由器丢弃数据包，并回 ICMP“网络不可达”。'
      : best.p === 0 ? '只有默认路由能装下它：交给运营商，让上游去操心。'
      : best.nh === '直连' ? `目的地就在 ${best.ifc} 接口所在的网段：直接 ARP 问出它的 MAC，不再经过别的路由器。`
      : `${cnt} 条都匹配，选前缀最长的 /${best.p}：交给 ${best.nh}，从 ${best.ifc} 发出。`;
  };
  ipIn.addEventListener('input', draw);
  $('lp-pre').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ipIn.value = b.dataset.ip; draw(); });
  draw();
});

// ---------------- d-trace ----------------
safe('d-trace', () => {
  const svg = $('tr-svg'), fig = svg.parentElement, out = $('tr-out');
  const NODES = [
    { n: '你的 Mac', ip: '192.168.1.10' },
    { n: '家用路由器', ip: '192.168.1.1', ms: 1.2 },
    { n: '运营商接入', ip: '100.64.0.1', ms: 6.5 },
    { n: '城域网', ip: '198.51.100.1', ms: 9.8 },
    { n: '骨干网', ip: '198.51.100.77', ms: 14.6 },
    { n: '国际出口', ip: '192.0.2.10', ms: 41.3 },
    { n: '对方机房', ip: '203.0.113.1', ms: 162.4 },
    { n: 'example.com', ip: '203.0.113.80', ms: 163.1 },
  ];
  const LAST = NODES.length - 1, SILENT = 3;
  let sent = 0, silent = false, busy = false, found = [], lines = [], hot = -1, P = [], W = 600, H = 160;
  let probe = null; // {x, y, ttl, back}

  const layout = w => {
    const one = w >= 620;
    if (one) {
      const pad = 44;
      return { H: 150, one, pts: NODES.map((_, i) => [pad + i * (w - 2 * pad) / LAST, 58]) };
    }
    const pad = Math.max(36, w * 0.1), step = (w - 2 * pad) / 3;
    return { H: 236, one, pts: NODES.map((_, i) => i < 4 ? [pad + i * step, 52] : [pad + (7 - i) * step, 160]) };
  };
  const draw = () => {
    let L;
    [W] = svgSize(svg, w => { L = layout(w); return L.H; });
    L = L || layout(W); H = L.H; P = L.pts;
    let s = `<polyline points="${P.map(p => p.join(',')).join(' ')}" class="f-no s-rule" stroke-width="3"/>`;
    NODES.forEach((nd, i) => {
      const [x, y] = P[i], end = i === 0 || i === LAST;
      const st = i === hot ? 'f-red' : found[i] === 'ok' ? 'f-slate' : found[i] === 'star' ? 'f-rs' : 'f-card';
      s += end
        ? `<rect x="${x - 26}" y="${y - 15}" width="52" height="30" class="${i === LAST && found[i] ? 'f-slate' : 'f-ink'}"/><text x="${x}" y="${y + 5}" text-anchor="middle" class="tb ${i === LAST && found[i] ? 'n04-on' : 'n04-inv'}">${i === 0 ? 'Mac' : '服务器'}</text>`
        : `<circle cx="${x}" cy="${y}" r="16" class="${st} s-ink" stroke-width="1.5"/><text x="${x}" y="${y + 5}" text-anchor="middle" class="tb${st === 'f-red' ? ' tw' : st === 'f-slate' ? ' n04-on' : ''}">${found[i] === 'star' ? '*' : i}</text>`;
      const below = L.one || i < 4 ? y + 36 : y + 36;
      s += `<text x="${x}" y="${below}" text-anchor="middle" class="tm">${nd.n}</text>`;
      if (L.one && found[i] === 'ok') s += `<text x="${x}" y="${below + 17}" text-anchor="middle" class="tm">${nd.ip}</text>`;
    });
    if (probe) {
      const c = probe.back ? 'f-red' : 'f-hw2';
      s += `<circle cx="${probe.x}" cy="${probe.y}" r="7" class="${c}"/>`;
      s += `<text x="${probe.x}" y="${probe.y - 13}" text-anchor="middle" class="tb ${probe.back ? 'tr' : ''} halo">${probe.back ? 'ICMP 超时' : 'TTL=' + probe.ttl}</text>`;
    }
    svg.innerHTML = s;
  };
  watch(fig, draw);

  const ms = b => (b * (0.9 + Math.random() * 0.2)).toFixed(b < 10 ? 2 : 1) + ' ms';
  const header = 'traceroute to example.com (203.0.113.80), 30 hops max, 40 byte packets';
  const render = () => {
    out.textContent = [header, ...lines].join('\n');
    $('tr-k1').textContent = found.filter(Boolean).length;
    $('tr-next').textContent = sent >= LAST ? '已到终点' : `发 TTL=${sent + 1} 的探测包`;
    $('tr-next').disabled = sent >= LAST || busy;
    $('tr-all').disabled = sent >= LAST || busy;
  };
  const step = (n, h, d) => { $('tr-sn').textContent = n; $('tr-h').textContent = h; $('tr-d').textContent = d; };

  // 沿折线从节点 a 走到节点 b，回调 onHop(i) 在经过节点 i 时触发
  const move = (a, b, back, ttl0) => new Promise(done => {
    const segs = [];
    for (let i = a; back ? i > b : i < b; back ? i-- : i++) segs.push([i, back ? i - 1 : i + 1]);
    if (RM()) { probe = null; draw(); return done(); }
    const per = 260; let t0 = 0;
    const tick = t => {
      if (!t0) t0 = t;
      const k = (t - t0) / per, si = Math.floor(k);
      if (si >= segs.length) { probe = null; draw(); return done(); }
      const [i, j] = segs[si], f = k - si;
      const x = P[i][0] + (P[j][0] - P[i][0]) * f, y = P[i][1] + (P[j][1] - P[i][1]) * f;
      probe = { x, y, back, ttl: back ? 0 : Math.max(0, ttl0 - si) };
      draw();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  const send = async () => {
    if (busy || sent >= LAST) return;
    busy = true; const ttl = ++sent; render();
    step(`第 ${ttl} 个探测包`, `发出 TTL=${ttl}`, ttl === 1 ? '第一台路由器收到后把 TTL 减到 0，于是丢掉它并回报。' : `前 ${ttl - 1} 台路由器各减 1，到第 ${ttl} 跳时减到 0。`);
    await move(0, ttl, false, ttl);
    const nd = NODES[ttl];
    if (ttl === SILENT && silent) {
      found[ttl] = 'star'; hot = -1;
      lines.push(` ${ttl}  * * *`);
      step(`第 ${ttl} 跳`, '没有回应', `${nd.n}的路由器丢掉了包，但出于安全或减负的考虑不回 ICMP。traceroute 等不到回音，只能打三个星号，然后接着发 TTL=${ttl + 1}。`);
      draw();
    } else {
      hot = ttl; draw();
      await move(ttl, 0, true);
      hot = -1; found[ttl] = 'ok';
      const t3 = [ms(nd.ms), ms(nd.ms), ms(nd.ms)];
      lines.push(` ${ttl}  ${nd.ip.padEnd(15)} ${t3.join('  ')}`);
      if (ttl === LAST) {
        $('tr-k2').textContent = t3[0];
        step(`第 ${ttl} 跳`, '到达终点', '这次 TTL 够用，探测包到了服务器。服务器没有在 UDP 探测端口上运行任何程序，于是回“端口不可达”。traceroute 看到这个回应，就知道已经到终点了。');
      } else {
        step(`第 ${ttl} 跳`, `${nd.n}回了 ICMP 超时`, `ICMP 报文的源地址就是这台路由器：${nd.ip}。发出到收到回报之间的时间就是这一跳的往返时延 RTT。每个 TTL 默认发 3 个探测包，所以有三个时间。${ttl === 6 ? '延迟从上一跳的约 41 ms 跳到 160 多 ms：信号刚刚跨过大洋，光在光纤里每走 1 万公里单程就要约 50 ms。' : ''}`);
      }
      draw();
    }
    busy = false; render();
  };
  const reset = () => {
    sent = 0; found = []; lines = []; hot = -1; probe = null; busy = false;
    $('tr-k2').textContent = '—';
    step('还没发包', 'TTL 是“最多还能走几站”', 'IP 头里有个 TTL 字段，每台路由器转发前都把它减 1，减到 0 就把包扔掉，并用 ICMP 告诉发送方“超时了”。它本来是防止数据包在环路里永远打转的，traceroute 借它来探路。');
    render(); draw();
  };
  $('tr-next').addEventListener('click', send);
  $('tr-all').addEventListener('click', async () => { while (sent < LAST) { await send(); if (!RM()) await new Promise(r => setTimeout(r, 250)); } });
  $('tr-reset').addEventListener('click', () => { if (!busy) reset(); });
  $('tr-silent').addEventListener('click', e => {
    if (busy) return;
    silent = !silent; e.currentTarget.setAttribute('aria-pressed', silent); reset();
  });
  reset();
});

// ---------------- d-bgp ----------------
safe('d-bgp', () => {
  const svg = $('bg-svg'), fig = svg.parentElement;
  const ORIGIN = 64500, USER = 64505, ROGUE = 64510;
  const AS = [
    { id: 64500, n: '源站 AS', fx: 0, fy: .5 },
    { id: 64501, n: '运营商 A', fx: .3, fy: 0 },
    { id: 64502, n: '运营商 B', fx: .3, fy: 1 },
    { id: 64503, n: '骨干网', fx: .64, fy: 0 },
    { id: 64504, n: '运营商 C', fx: .64, fy: 1 },
    { id: 64505, n: '你的 ISP', fx: 1, fy: .36 },
    { id: 64510, n: '恶意 AS', fx: 1, fy: 1 },
  ];
  const EDGES = [[64500, 64501], [64500, 64502], [64501, 64503], [64502, 64504], [64503, 64504], [64503, 64505], [64504, 64510], [64505, 64510]];
  const nb = id => EDGES.filter(e => e.includes(id)).map(e => e[0] === id ? e[1] : e[0]);
  let mode = 'ok', rpki = false, shown = Infinity, timer = 0;

  // 路径向量：每轮每个 AS 从邻居的最优路径里挑最短的（等长时保留已有的），只把最优路径转告邻居
  const converge = (best, reject) => {
    for (let round = 0; round < 12; round++) {
      const next = { ...best };
      let changed = false;
      AS.forEach(({ id }) => {
        if (best[id] && best[id].length === 1) return; // 始发者不变
        // 已有路径只有在邻居仍在宣告同一条路时才继续有效（否则相当于被撤销或替换）
        const cur = best[id];
        let cand = cur && best[cur[1]] && best[cur[1]].join() === cur.slice(1).join() && !reject(id, cur.slice(1)) ? cur : null;
        nb(id).sort((a, b) => a - b).forEach(y => {
          const p = best[y];
          if (!p || p.includes(id) || reject(id, p)) return;
          const np = [id, ...p];
          if (!cand || np.length < cand.length) cand = np;
        });
        if (cand && (!best[id] || cand.join() !== best[id].join())) { next[id] = cand; changed = true; }
      });
      Object.assign(best, next);
      if (!changed) break;
    }
    return best;
  };
  const rej = (id, p) => rpki && p[p.length - 1] === ROGUE && id !== ROGUE;
  const solve = () => {
    const t24 = converge({ [ORIGIN]: [ORIGIN] }, () => false);
    let t25 = {};
    if (mode === 'same') { t24[ROGUE] = [ROGUE]; converge(t24, rej); }
    if (mode === 'more') { t25 = converge({ [ROGUE]: [ROGUE] }, rej); }
    // 每个 AS 去 203.0.113.10 的实际选择：有 /25 用 /25，否则 /24
    const eff = {};
    AS.forEach(({ id }) => { eff[id] = t25[id] ? { p: t25[id], pf: '/25' } : t24[id] ? { p: t24[id], pf: '/24' } : null; });
    return eff;
  };

  const draw = () => {
    const eff = solve();
    const [w, H] = svgSize(svg, w => w < 520 ? 300 : 280);
    const bw = Math.min(104, Math.max(70, w * 0.17)), bh = 42;
    const px = bw / 2 + 6, py = bh / 2 + 8;
    const pos = {};
    AS.forEach(a => { pos[a.id] = [px + a.fx * (w - 2 * px), py + a.fy * (H - 2 * py)]; });
    const learned = id => eff[id] && eff[id].p.length - 1 <= shown;
    const bad = id => eff[id] && eff[id].p[eff[id].p.length - 1] === ROGUE && id !== ROGUE;
    // 流量路径：从你的 ISP 沿选中的 AS_PATH 走
    const tp = eff[USER] && learned(USER) ? eff[USER].p : [];
    const onPath = (a, b) => tp.some((x, i) => i && ((tp[i - 1] === a && x === b) || (tp[i - 1] === b && x === a)));
    let s = '';
    EDGES.forEach(([a, b]) => {
      const [x1, y1] = pos[a], [x2, y2] = pos[b];
      const use = (eff[a] && eff[a].p[1] === b && learned(a)) || (eff[b] && eff[b].p[1] === a && learned(b));
      const cls = onPath(a, b) ? (bad(USER) ? 's-red' : 's-slate') : use ? 's-mute' : 's-rule';
      const sw = onPath(a, b) ? 6 : use ? 2.5 : 1.5;
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" stroke-width="${sw}"${use || onPath(a, b) ? '' : ' stroke-dasharray="4 4"'}/>`;
    });
    AS.forEach(a => {
      const [x, y] = pos[a.id];
      const fill = a.id === ORIGIN ? 'f-ink' : a.id === ROGUE ? (mode === 'ok' ? 'f-card' : 'f-red') : !learned(a.id) ? 'f-pale' : bad(a.id) ? 'f-rs' : 'f-ss';
      const tc = fill === 'f-ink' ? 'n04-inv' : fill === 'f-red' ? 'tw' : '';
      s += `<rect x="${x - bw / 2}" y="${y - bh / 2}" width="${bw}" height="${bh}" class="${fill} s-ink" stroke-width="${a.id === USER ? 3 : 1.5}"/>`;
      s += `<text x="${x}" y="${y - 3}" text-anchor="middle" class="tb ${tc}">${a.n}</text><text x="${x}" y="${y + 14}" text-anchor="middle" class="${tc || 'tm'}">AS${a.id}</text>`;
    });
    const [ux, uy] = pos[USER];
    s += `<text x="${ux + bw / 2}" y="${uy + bh / 2 + 18}" text-anchor="end" class="tm halo">用户访问 203.0.113.10</text>`;
    const [ox, oy] = pos[ORIGIN];
    s += `<text x="${ox - bw / 2}" y="${oy - bh / 2 - 8}" class="tm halo">宣告 203.0.113.0/24</text>`;
    if (mode !== 'ok') { const [rx, ry] = pos[ROGUE]; s += `<text x="${rx + bw / 2}" y="${ry - bh / 2 - 8}" text-anchor="end" class="tr tb halo">宣告 203.0.113.0/${mode === 'more' ? 25 : 24}</text>`; }
    svg.innerHTML = s;

    // 每个 AS 的选择
    const rows = AS.filter(a => a.id !== ORIGIN && a.id !== ROGUE).map(a => {
      const e = eff[a.id];
      if (!learned(a.id) || !e) return `<div><b>AS${a.id} ${a.n}</b><span>还没收到宣告</span></div>`;
      return `<div class="${bad(a.id) ? 'bad' : ''}"><b>AS${a.id} ${a.n}</b><span>${e.pf} 经 AS_PATH <code>${e.p.slice(1).join(' ')}</code> → ${bad(a.id) ? '被引到恶意 AS' : '到达源站'}</span></div>`;
    });
    $('bg-rib').innerHTML = rows.join('');
    const nBad = AS.filter(a => a.id !== ORIGIN && a.id !== ROGUE && learned(a.id) && bad(a.id)).length;
    $('bg-bad').textContent = `${nBad} / 5`;
    $('bg-path').textContent = eff[USER] && learned(USER) ? eff[USER].p.slice(1).join(' ') : '—';
    $('bg-msg').textContent = shown !== Infinity ? `第 ${shown} 轮：离始发者 ${shown} 跳以内的 AS 已经收到宣告。`
      : mode === 'ok' ? '一切正常：每个 AS 都选了一条通往源站的路，你的用户的流量到达真正的 203.0.113.10。'
      : rpki ? '恶意宣告的源 AS 和 ROA 登记的不符，各 AS 校验后直接丢弃，流量没被带偏。'
      : mode === 'same' ? '同一个 /24 有两个源：离恶意 AS 更近的 AS 觉得它的路更短，就被带偏了；离源站近的不受影响。'
      : '/25 比 /24 更具体：只要收到它，最长前缀匹配就会选它，几乎所有 AS 都被带偏，包括离源站很近的。';
  };
  watch(fig, draw);
  M.seg('bg-mode', d => { mode = d.m; clearInterval(timer); shown = Infinity; draw(); });
  $('bg-rpki').addEventListener('click', e => { rpki = !rpki; e.currentTarget.setAttribute('aria-pressed', rpki); clearInterval(timer); shown = Infinity; draw(); });
  $('bg-play').addEventListener('click', () => {
    clearInterval(timer);
    if (RM()) { shown = Infinity; return draw(); }
    shown = 0; draw();
    timer = setInterval(() => { shown++; if (shown > 6) { clearInterval(timer); shown = Infinity; } draw(); }, 800);
  });
  draw();
});
}
