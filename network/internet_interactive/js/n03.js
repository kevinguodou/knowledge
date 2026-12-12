// N03 数据链路层与局域网：d-frame（以太网帧）、d-switch（MAC 学习）、d-arp（ARP 解析）
{
const { $, safe, svgSize, watch, RM, esc, seg, keyClick } = M;

M.term('lag', { n: '链路聚合', d: '把两条或多条物理链路捆成一条逻辑链路使用（LACP），带宽叠加，断了一条也不影响通信。', a: '两车道并成四车道，一条车道封了车照样能走。', m: 'N03' });
M.term('bstorm', { n: '广播风暴', d: '交换机之间连成环路时，广播帧被一圈圈复制转发、永不消失，很快占满带宽和交换机 CPU，整个局域网瘫痪。STP 就是为了防止它。', a: '回声在山谷里越传越多，最后吵得谁也听不见谁。', m: 'N03' });
M.term('jumbo', { n: '巨型帧（Jumbo Frame）', d: '数据部分超过 1500 字节（常见 9000 字节）的以太网帧，能减少头部开销和 CPU 处理次数，多用于数据中心和存储网络。链路上所有设备都要开启，否则大帧会被丢弃。', a: '换成加长货车，一趟多拉点；可沿途的桥都得够高。', m: 'N03' });

// ---------------- d-frame ----------------
safe('d-frame', () => {
  let vlan = false, cur = 'dst';
  const F = () => [
    { k: 'pre', c: 'lp', n: '前导码', b: 8, h: '前导码 + 帧起始符（8 字节）', d: '7 个字节的 10101010，加 1 个字节的 10101011。它让接收方的时钟对准节拍，并标出“帧从这里开始”（帧定界）。严格说它属于物理层，抓包工具通常看不到。' },
    { k: 'dst', c: 'll', n: '目的 MAC', b: 6, h: '目的 MAC 地址（6 字节）', d: '这一跳交给谁。全 F（FF:FF:FF:FF:FF:FF）表示广播；第一个字节最低位为 1 表示组播。交换机靠它决定往哪个端口转发；网卡发现不是自己、也不是广播或已订阅的组播，就直接丢弃。' },
    { k: 'src', c: 'll', n: '源 MAC', b: 6, h: '源 MAC 地址（6 字节）', d: '谁发的。交换机靠它学习“这个地址在哪个端口”；ARP 应答也靠它知道该回给谁。' },
    ...(vlan ? [{ k: 'tag', c: 'ls', n: 'VLAN 标签', b: 4, h: '802.1Q VLAN 标签（4 字节）', d: '2 字节的 0x8100 表示“后面有 VLAN 标签”，接着是 3 位优先级和 12 位 VLAN 编号（1–4094）。交换机据此把帧限制在同一个 VLAN 里。它通常只出现在交换机之间的 Trunk 链路上，送到主机之前会被摘掉。' }] : []),
    { k: 'type', c: 'll', n: '类型', b: 2, h: '类型字段（2 字节）', d: '告诉接收方，数据部分该交给哪个上层协议：0x0800 是 IPv4，0x86DD 是 IPv6，0x0806 是 ARP。这就是“每一层如何确定下一层的处理方式”。' },
    { k: 'data', c: 'ln', n: '数据（IP 数据报）', b: 1500, h: '数据（46–1500 字节）', d: '通常是一个完整的 IP 数据报。最多 1500 字节，这就是以太网的 MTU；更大的数据得由上层切小。不足 46 字节时要补零填充，凑够最小帧长 64 字节，否则对方会当成碎片丢掉。' },
    { k: 'fcs', c: 'll', n: 'FCS', b: 4, h: '帧校验序列 FCS（4 字节）', d: '根据整个帧算出的 CRC-32 校验值。接收方重算一遍，对不上就悄悄丢弃整帧，不会通知发送方。发现丢失并重传，是上层（比如 TCP）的事。' },
  ];
  const render = () => {
    const fs = F();
    if (!fs.find(f => f.k === cur)) cur = 'type';
    $('fr-pkt').innerHTML = fs.map(f => `<button class="${f.c}" data-k="${f.k}" aria-pressed="${f.k === cur}" style="flex:${f.k === 'data' ? 60 : Math.max(f.b, 5)} 1 auto">${f.n}<small>${f.k === 'data' ? '46–1500 B' : f.b + ' B'}</small></button>`).join('');
    const f = fs.find(x => x.k === cur), i = fs.indexOf(f);
    $('fr-n').textContent = `第 ${i + 1} 段，共 ${fs.length} 段`;
    $('fr-h').textContent = f.h;
    $('fr-d').textContent = f.d;
    const hdr = vlan ? 18 : 14;
    $('fr-sum').textContent = `装满时：帧头 ${hdr} 字节 + 数据 1500 字节 + FCS 4 字节 = ${hdr + 1504} 字节（不含前导码）。${vlan ? '多出的 4 字节就是 VLAN 标签。' : ''}`;
  };
  $('fr-pkt').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cur = b.dataset.k; render(); });
  $('fr-vlan').addEventListener('click', () => {
    vlan = !vlan; $('fr-vlan').setAttribute('aria-pressed', vlan); $('fr-vlan').textContent = vlan ? '去掉 VLAN 标签' : '加上 VLAN 标签';
    if (vlan) cur = 'tag';
    render();
  });
  render();
});

// ---------------- d-switch ----------------
safe('d-switch', () => {
  const svg = $('sw-svg'), fig = svg.parentElement;
  const H6 = ['A', 'B', 'C', 'D', 'E', 'F'];
  const MAC = h => '02:00:00:00:00:0' + h;
  const PORT = h => H6.indexOf(h) + 1;
  const AGE = 300;
  let src = 'A', dst = 'C', vlan = false, now = 0, table = [], floods = 0, res = {}, fresh = null, dots = [], raf = 0, geo = null;
  const vl = h => vlan ? (PORT(h) <= 3 ? 10 : 20) : 1;

  const pos = (w, H) => {
    const sy = H / 2, xs = [w * .18, w * .5, w * .82];
    const P = {};
    H6.forEach((h, i) => { P[h] = [xs[i % 3], i < 3 ? 40 : H - 40]; });
    P.sw = [w / 2, sy];
    P.port = h => { const i = H6.indexOf(h), sw = Math.min(w * .78, 360), px = w / 2 - sw / 2 + sw * ((i % 3) + .5) / 3; return [px, i < 3 ? sy - 17 : sy + 17]; };
    return P;
  };
  const draw = () => {
    const [w, H] = svgSize(svg, 290);
    const P = pos(w, H); geo = { w, H, P };
    const sww = Math.min(w * .78, 360);
    let s = '';
    if (vlan) {
      s += `<rect x="4" y="4" width="${w - 8}" height="${H / 2 - 30}" class="f-ss"/><text x="10" y="${H / 2 - 32}" class="ts tb">VLAN 10</text>`;
      s += `<rect x="4" y="${H / 2 + 26}" width="${w - 8}" height="${H / 2 - 30}" class="f-rs"/><text x="10" y="${H / 2 + 42}" class="tr tb">VLAN 20</text>`;
    }
    H6.forEach(h => { const [x, y] = P[h], [px, py] = P.port(h); s += `<line x1="${x}" y1="${y}" x2="${px}" y2="${py}" class="s-mute" stroke-width="2"/>`; });
    s += `<rect x="${w / 2 - sww / 2}" y="${H / 2 - 17}" width="${sww}" height="34" class="f-slate"/><text x="${w / 2}" y="${H / 2 + 5}" text-anchor="middle" class="tw tb">交换机</text>`;
    H6.forEach(h => {
      const [px, py] = P.port(h);
      s += `<rect x="${px - 9}" y="${py - 7}" width="18" height="14" class="f-card s-ink"/><text x="${px}" y="${py + 5}" text-anchor="middle" style="font-size:13px" class="tb">${PORT(h)}</text>`;
    });
    H6.forEach(h => {
      const [x, y] = P[h], r = res[h];
      const cls = r === 'ok' ? 'f-red s-red' : h === src ? 'f-ink s-ink' : 'f-card s-ink';
      s += `<rect x="${x - 22}" y="${y - 16}" width="44" height="32" rx="3" class="${cls}" stroke-width="1.5"/>`;
      s += `<text x="${x}" y="${y + 6}" text-anchor="middle" class="tb ${r === 'ok' || h === src ? 'tw' : ''}" style="font-size:17px">${h}</text>`;
      const top = y < H / 2, ly = top ? y - 22 : y + 32;
      const lab = r === 'ok' ? '收下' : r === 'drop' ? '丢弃' : '…:0' + h;
      s += `<text x="${x}" y="${ly}" text-anchor="middle" class="halo ${r === 'ok' ? 'tr tb' : 'tm'}">${lab}</text>`;
    });
    s += '<g id="sw-dots"></g>';
    svg.innerHTML = s;
  };
  const renderTable = () => {
    $('sw-tb').innerHTML = table.length ? table.map(e => `<tr${e.mac === fresh ? ' class="new"' : ''}><td><code>${e.mac}</code></td><td>${e.port}</td><td>${vlan ? e.vlan : 1}</td><td>${Math.max(0, AGE - (now - e.t))} 秒</td></tr>`).join('') : '<tr><td colspan="4">（空：交换机刚上电，什么都不知道）</td></tr>';
    $('sw-k1').textContent = table.length;
    $('sw-k2').textContent = floods;
  };
  const anim = (outs, done) => {
    cancelAnimationFrame(raf);
    if (RM()) return done();
    const t0 = performance.now(), D1 = 380, D2 = 480;
    const tick = t => {
      const e = Math.max(0, t - t0), g = $('sw-dots'); if (!g) return;
      const { P } = geo, [sx, sy] = P[src], [cx, cy] = P.sw;
      let html = '';
      if (e < D1) { const f = e / D1; html = `<circle cx="${sx + (cx - sx) * f}" cy="${sy + (cy - sy) * f}" r="7" class="f-red s-card" stroke-width="2"/>`; }
      else { const f = Math.min(1, (e - D1) / D2); html = outs.map(h => { const [hx, hy] = P[h]; return `<circle cx="${cx + (hx - cx) * f}" cy="${cy + (hy - cy) * f}" r="7" class="f-red s-card" stroke-width="2"/>`; }).join(''); }
      g.innerHTML = html;
      if (e < D1 + D2) raf = requestAnimationFrame(tick); else { g.innerHTML = ''; done(); }
    };
    raf = requestAnimationFrame(tick);
  };
  const send = () => {
    if (dst === src) { $('sw-msg').textContent = '发送方和接收方是同一台，换一个接收方。'; return; }
    now += 20;
    table = table.filter(e => now - e.t < AGE);
    res = {}; draw();
    const v = vl(src);
    // 学习源地址
    const old = table.find(e => e.mac === MAC(src) && e.vlan === v);
    const learned = !old;
    if (old) old.t = now; else table.push({ mac: MAC(src), port: PORT(src), vlan: v, t: now });
    fresh = MAC(src);
    const same = H6.filter(h => h !== src && vl(h) === v);
    let outs, msg;
    const learnTxt = learned ? `同时学到：${src} 在端口 ${PORT(src)}。` : `${src} 的表项已存在，老化计时重置。`;
    if (dst === '*') {
      outs = same; floods++;
      msg = `广播帧 → 从${vlan ? ` VLAN ${v} 内` : ''}除来源外的所有端口发出（端口 ${outs.map(PORT).join('、')}），每台都收下。${learnTxt}`;
    } else {
      const hit = table.find(e => e.mac === MAC(dst) && e.vlan === v);
      if (hit) { outs = [dst]; msg = `查表：${dst} 在端口 ${hit.port} → 只从端口 ${hit.port} 发出，其他端口一个比特都看不到。${learnTxt}`; }
      else {
        outs = same; floods++;
        const cross = vlan && vl(dst) !== v;
        msg = cross
          ? `${src} 在 VLAN ${v}，${dst} 在 VLAN ${vl(dst)}：交换机只在 VLAN ${v} 里找，找不到就在 VLAN ${v} 内泛洪，${dst} 永远收不到。不同 VLAN 之间要经过路由器。${learnTxt}`
          : `表里没有 ${dst} 的地址 → 泛洪到端口 ${outs.map(PORT).join('、')}，只有 ${dst} 收下，其余丢弃。${learnTxt}`;
      }
    }
    $('sw-msg').textContent = '';
    renderTable();
    anim(outs, () => {
      outs.forEach(h => { res[h] = dst === '*' || h === dst ? 'ok' : 'drop'; });
      draw();
      $('sw-msg').textContent = msg;
    });
  };
  seg('sw-src', d => { src = d.h; res = {}; draw(); });
  seg('sw-dst', d => { dst = d.h; });
  $('sw-send').addEventListener('click', send);
  $('sw-vlan').addEventListener('click', () => {
    vlan = !vlan; $('sw-vlan').setAttribute('aria-pressed', vlan);
    table = []; res = {}; fresh = null;
    $('sw-msg').textContent = vlan ? '端口 1–3 划入 VLAN 10，端口 4–6 划入 VLAN 20。改了 VLAN 配置，MAC 表清空重来。' : '取消 VLAN，六个端口回到同一个广播域，MAC 表清空。';
    renderTable(); draw();
  });
  $('sw-age').addEventListener('click', () => {
    now += AGE; const n = table.length; table = table.filter(e => now - e.t < AGE); fresh = null;
    $('sw-msg').textContent = `5 分钟没有流量，${n} 条表项全部老化删除。下一帧又得从泛洪开始。`;
    renderTable();
  });
  $('sw-reset').addEventListener('click', () => { table = []; floods = 0; res = {}; fresh = null; $('sw-msg').textContent = 'MAC 地址表已清空。'; renderTable(); draw(); });
  renderTable();
  watch(fig, draw);
  draw();
});

// ---------------- d-arp ----------------
safe('d-arp', () => {
  const svg = $('ar-svg'), fig = svg.parentElement;
  const N = {
    me: { x: .09, y: .5, l: 'Mac', ip: '192.168.1.10', mac: 'f0:18:98:12:34:10' },
    sw: { x: .36, y: .5, l: '交换机' },
    srv: { x: .36, y: .1, l: '服务器 .20', ip: '192.168.1.20', mac: '52:54:00:12:34:20' },
    prn: { x: .36, y: .9, l: '打印机 .30', ip: '192.168.1.30', mac: '00:1b:21:30:30:30' },
    gw: { x: .64, y: .5, l: '网关 .1', ip: '192.168.1.1', mac: 'a4:91:b1:00:00:01' },
    net: { x: .9, y: .5, l: '互联网' },
  };
  const LINK = [['me', 'sw'], ['srv', 'sw'], ['prn', 'sw'], ['gw', 'sw'], ['gw', 'net']];
  let dst = 'lan', cache = new Map(), steps = [], cur = -1, bc = 0, hits = 0, raf = 0, geo = null, lit = new Set(), frameMac = null;
  const macOS = m => m.split(':').map(x => x.replace(/^0(?=.)/, '')).join(':');
  const target = () => dst === 'lan' ? { ip: '192.168.1.20', nh: 'srv' } : { ip: '8.8.8.8', nh: 'gw' };

  const build = () => {
    const t = target(), nh = N[t.nh], hit = cache.has(nh.ip);
    const judge = dst === 'lan'
      ? { h: '先判断：目标在不在本网段', d: '192.168.1.20 和本机 192.168.1.10 用掩码 255.255.255.0 一比，网络号都是 192.168.1.0：在同一网段，可以直接交付，下一跳就是目标自己。', anim: null }
      : { h: '先判断：目标在不在本网段', d: '8.8.8.8 的网络号和本机的 192.168.1.0 不同：不在本网段。查路由表，命中默认路由 0.0.0.0/0，下一跳是网关 192.168.1.1。要问的是网关的 MAC，而不是 8.8.8.8 的。', anim: null };
    const S = [judge];
    if (hit) {
      S.push({ h: '查 ARP 缓存：命中', d: `缓存里已经有 ${nh.ip} → ${nh.mac}，不用再问，直接封帧。`, anim: null, hit: true });
    } else {
      S.push({ h: '查 ARP 缓存：没有', d: `缓存里没有 ${nh.ip} 的记录，只好在网段里问一圈。`, anim: null });
      S.push({ h: '广播 ARP 请求：谁是 ' + nh.ip + '？', d: `帧的目的 MAC 是 FF:FF:FF:FF:FF:FF，交换机把它泛洪到所有端口，服务器、打印机、网关全都收到。内容是“谁是 ${nh.ip}？请告诉 192.168.1.10”。只有 IP 对得上的那一台会回答，其他设备丢弃。`, anim: 'req', bc: true });
      S.push({ h: '单播 ARP 应答：是我', d: `${nh.l.replace(/ .*/, '')}回复“${nh.ip} 在 ${nh.mac}”。应答直接发给 Mac，不再广播。顺便，它也把 Mac 的 IP 和 MAC 记进了自己的缓存。`, anim: 'rep' });
      S.push({ h: '写进 ARP 缓存', d: `Mac 记下 ${nh.ip} → ${nh.mac}。这条记录几分钟内有效，过期了会再问。`, anim: null, store: true });
    }
    S.push(dst === 'lan'
      ? { h: '封帧发出：直接交给服务器', d: '帧头的目的 MAC 填服务器的 MAC，IP 头的目的 IP 填 192.168.1.20。交换机按 MAC 表把帧只送到服务器的端口。', anim: 'send', send: true }
      : { h: '封帧发出：交给网关', d: '帧头的目的 MAC 填网关的 MAC，IP 头的目的 IP 仍然是 8.8.8.8。网关收到后拆掉这个帧，查自己的路由表，再为下一段链路重新封装：MAC 每一跳都换，IP 一路不变（家用路由器还会做 NAT，见 N08）。', anim: 'send', send: true });
    return S;
  };

  const P = (n, w, H) => [n.x * w, 34 + n.y * (H - 76)];
  const draw = () => {
    const [w, H] = svgSize(svg, 260); geo = { w, H };
    let s = '';
    LINK.forEach(([a, b]) => { const [x1, y1] = P(N[a], w, H), [x2, y2] = P(N[b], w, H); s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="s-mute" stroke-width="2" ${b === 'net' ? 'stroke-dasharray="5 4"' : ''}/>`; });
    s += `<rect x="4" y="4" width="${w * .74}" height="${H - 8}" class="f-no s-rule" stroke-dasharray="4 3"/><text x="10" y="${H - 10}" class="tm">局域网 192.168.1.0/24</text>`;
    const t = target();
    Object.entries(N).forEach(([k, n]) => {
      const [x, y] = P(n, w, H), on = lit.has(k);
      if (k === 'sw') s += `<rect x="${x - 26}" y="${y - 10}" width="52" height="20" class="f-slate"/><text x="${x + 32}" y="${y + 5}" class="halo tm">交换机</text>`;
      else if (k === 'gw') s += `<circle cx="${x}" cy="${y}" r="17" class="${on ? 'f-red' : 'f-hw2'}"/><text x="${x}" y="${y + 36}" text-anchor="middle" class="halo ${on ? 'tr tb' : ''}">${n.l}</text>`;
      else if (k === 'net') s += `<ellipse cx="${x}" cy="${y}" rx="${Math.min(46, w * .09)}" ry="26" class="${dst === 'wan' && lit.has('net') ? 'f-rs' : 'f-pale'} s-rule"/><text x="${x}" y="${y - 2}" text-anchor="middle" class="tm">互联网</text><text x="${x}" y="${y + 14}" text-anchor="middle" class="${dst === 'wan' ? 'tb' : 'tm'}" style="font-size:13px">8.8.8.8</text>`;
      else {
        s += `<rect x="${x - 20}" y="${y - 14}" width="40" height="28" rx="3" class="${on ? 'f-red s-red' : k === 'me' ? 'f-ink s-ink' : 'f-card s-ink'}" stroke-width="${k === t.nh ? 3 : 1.5}"/>`;
        const right = k !== 'me';
        s += `<text x="${right ? x + 26 : x}" y="${right ? y + 5 : y + 32}" text-anchor="${right ? 'start' : 'middle'}" class="halo ${on ? 'tr tb' : ''}">${n.l}</text>`;
      }
    });
    s += '<g id="ar-dots"></g>';
    svg.innerHTML = s;
  };
  const anim = (kind, done) => {
    cancelAnimationFrame(raf);
    const t = target(), routes = kind === 'req' ? [['me', 'sw', 'srv'], ['me', 'sw', 'prn'], ['me', 'sw', 'gw']] : kind === 'rep' ? [[t.nh, 'sw', 'me']] : dst === 'lan' ? [['me', 'sw', 'srv']] : [['me', 'sw', 'gw', 'net']];
    if (RM()) return done(routes);
    const D = 360, t0 = performance.now(), end = Math.max(...routes.map(r => (r.length - 1) * D));
    const tick = now => {
      const e = Math.max(0, now - t0), g = $('ar-dots'); if (!g) return;
      g.innerHTML = routes.map(r => {
        const k = Math.min(r.length - 1, e / D), i = Math.min(r.length - 2, Math.floor(k)), f = k - i;
        const [x1, y1] = P(N[r[i]], geo.w, geo.H), [x2, y2] = P(N[r[i + 1]], geo.w, geo.H);
        return `<circle cx="${x1 + (x2 - x1) * f}" cy="${y1 + (y2 - y1) * f}" r="7" class="${kind === 'req' ? 'f-ink' : 'f-red'} s-card" stroke-width="2"/>`;
      }).join('');
      if (e < end) raf = requestAnimationFrame(tick); else { g.innerHTML = ''; done(routes); }
    };
    raf = requestAnimationFrame(tick);
  };
  const renderEnv = () => {
    const t = target();
    const m = frameMac ? `<code>${frameMac}</code>` : '<code>？？:？？ 还不知道</code>';
    $('ar-env').innerHTML = `<div class="ll"><b>帧头 · 只管这一跳</b>源 MAC <code>${N.me.mac}</code><br>目的 MAC ${m}</div><div class="ln"><b>IP 头 · 最终目的地</b>源 IP <code>192.168.1.10</code><br>目的 IP <code>${t.ip}</code></div>`;
  };
  const renderCache = () => {
    const rows = [...cache.entries()];
    $('ar-cache').textContent = '$ arp -a\n' + (rows.length ? rows.map(([ip, mac]) => `? (${ip}) at ${macOS(mac)} on en0 ifscope [ethernet]`).join('\n') : '（空：还没问过任何邻居）')
      + '\n\n# Linux 上对应 ip neigh\n' + (rows.length ? rows.map(([ip, mac]) => `${ip} dev eth0 lladdr ${mac} REACHABLE`).join('\n') : '（空）');
    $('ar-k1').textContent = bc; $('ar-k2').textContent = hits;
  };
  const show = () => {
    const st = steps[cur];
    $('ar-n').textContent = cur < 0 ? '准备发送' : `第 ${cur + 1} 步，共 ${steps.length} 步`;
    $('ar-h').textContent = cur < 0 ? `Mac 要给 ${target().ip} 发一个包` : st.h;
    $('ar-d').textContent = cur < 0 ? '点「下一步」开始。它手里只有对方的 IP，可网卡发帧需要的是“下一跳”的 MAC 地址。' : st.d;
    $('ar-next').disabled = cur >= steps.length - 1;
    renderEnv(); renderCache();
  };
  const start = () => { cancelAnimationFrame(raf); steps = build(); cur = -1; lit = new Set(); frameMac = null; draw(); show(); };
  $('ar-next').addEventListener('click', () => {
    if (cur >= steps.length - 1) return;
    cur++;
    const st = steps[cur], t = target(), nh = N[t.nh];
    lit = new Set();
    if (st.hit) { hits++; frameMac = nh.mac; }
    if (st.bc) bc++;
    if (st.store) { cache.set(nh.ip, nh.mac); frameMac = nh.mac; }
    show(); draw();
    if (st.anim) {
      $('ar-next').disabled = true;
      anim(st.anim, routes => { routes.forEach(r => lit.add(r[r.length - 1])); if (st.anim === 'req') { lit = new Set([t.nh]); } draw(); $('ar-next').disabled = cur >= steps.length - 1; });
    }
  });
  $('ar-again').addEventListener('click', start);
  $('ar-clear').addEventListener('click', () => { cache.clear(); start(); });
  seg('ar-dst', d => { dst = d.d; start(); });
  keyClick(svg, '[data-n]');
  watch(fig, draw);
  start();
});
}
