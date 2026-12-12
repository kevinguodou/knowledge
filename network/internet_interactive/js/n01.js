// N01 网络通信基础与协议设计：d-encap（封装与解封装）、d-osi（OSI 与 TCP/IP）、d-delay（时延与 BDP）、d-cast（单播/广播/组播/任播）
{
const { $, safe, svgSize, watch, visible, RM, fmt, pct, esc, seg, range, keyClick } = M;

M.term('peer', { n: '对等实体', d: '两台机器上处在同一层的那两部分，比如客户端的 TCP 和服务端的 TCP。协议就是对等实体之间的约定。', a: '两家公司的财务部对账，按的是财务部之间的规矩。', m: 'N01' });
M.term('netcore', { n: '网络核心与网络边缘', d: '边缘是手机、电脑、服务器这些端系统；核心是把它们连起来的路由器和链路。互联网把复杂功能放在边缘，核心只管尽快转发。', a: '千家万户是边缘，城市之间的高速公路网是核心。', m: 'N01' });
M.term('nagle', { n: 'Nagle 算法', d: 'TCP 的一种优化：上一个小包还没被确认时，先把新写入的小数据攒起来，凑多了再一起发，避免网络上满是只装几个字节的小包。对实时性要求高的程序常用 TCP_NODELAY 把它关掉。', a: '等快递车装得差不多了再发车。', m: 'N01' });
M.term('tproc', { n: '处理时延', d: '路由器或主机检查头部、查路由表、算校验和所花的时间。现代设备上通常是微秒级，四种时延里一般最小。', a: '转运中心扫一下包裹条码的时间。', m: 'N01' });
M.term('tqueue', { n: '排队时延', d: '数据包在路由器或网卡的发送队列里等着被发出的时间。网络越拥挤越长，而且忽长忽短，是抖动的主要来源。', a: '收费站前排队等着过闸。', m: 'N01' });
M.term('ttrans', { n: '传输时延', d: '把一个数据块的所有比特“推”上线路所需的时间 = 数据量 ÷ 带宽。带宽越大越短，和距离无关。', a: '一列火车完全驶出站台要多久：车厢越多越久，与目的地远近无关。', m: 'N01' });
M.term('tprop', { n: '传播时延', d: '信号从线路一端跑到另一端的时间 = 距离 ÷ 信号速度。光在光纤里每毫秒约走 200 公里，带宽再大也缩短不了它。', a: '火车从北京开到上海路上用的时间，和车厢多少无关。', m: 'N01' });

// ---------------- d-encap 封装与解封装 ----------------
safe('d-encap', () => {
  const svg = $('en-svg'), fig = svg.parentElement;
  const SIZES = [10, 64, 120, 512, 1000, 1460];
  const ROWS = ['应用层', '传输层', '网络层', '链路层', '物理层'];
  const COLS = ['发送端', '路由器', '接收端'];
  let A = 120, cur = 0, timer = null, shown = false;

  const SEG = {
    eth: { c: 'll', n: '以太网头', b: 14 }, eth2: { c: 'll', n: '新的以太网头', b: 14 },
    ip: { c: 'ln', n: 'IP 头', b: 20 }, tcp: { c: 'lt', n: 'TCP 头', b: 20 },
    app: { c: 'la', n: 'HTTP 数据', b: 0 }, fcs: { c: 'll', n: 'FCS', b: 4 }, fcs2: { c: 'll', n: '新 FCS', b: 4 },
  };
  const REQ = 'GET /index.html HTTP/1.1\nHost: intranet.example\nAccept: text/html …';
  // 每一步：位置 [列, 行]、新增路径点、包里有哪些段（! 高亮、~ 变淡）、PDU 名称、头部字段、标题、说明
  const S = () => [
    { at: [0, 0], add: [[0, 0]], segs: ['app!'], pdu: '应用数据（消息）', hdr: REQ,
      h: '应用层：浏览器写好一条请求', d: `浏览器按 HTTP 协议写出请求文本，想向服务器要 /index.html。到这里它只是一段 ${A} 字节的应用数据，自己并不知道怎么去到对方那里。` },
    { at: [0, 1], add: [[0, 1]], segs: ['tcp!', 'app'], pdu: 'TCP 报文段',
      hdr: 'TCP 头  源端口 52344 → 目标端口 80\n        序列号 1001   确认号 5001\n        标志 PSH, ACK   窗口 65535',
      h: '传输层：贴上 TCP 头', d: '内核里的 TCP 加上 20 字节的头：源端口和目标端口决定交给对方的哪个进程，序列号和确认号用来保证不丢不乱。现在它叫 TCP 报文段。' },
    { at: [0, 2], add: [[0, 2]], segs: ['ip!', 'tcp', 'app'], pdu: 'IP 数据报',
      hdr: 'IP 头  源 IP 10.0.1.10 → 目标 IP 10.0.2.20\n       TTL 64   协议 6（TCP）\n查路由表：10.0.2.20 不在本网段 → 交给网关 10.0.1.1',
      h: '网络层：贴上 IP 头', d: 'IP 加上 20 字节的头：源 IP 和目标 IP 标明从哪台主机到哪台主机，TTL 限制最多经过几个路由器，协议号 6 表示里面装的是 TCP。主机查路由表发现目标不在本网段，下一跳是网关，也就是路由器。' },
    { at: [0, 3], add: [[0, 3]], segs: ['eth!', 'ip', 'tcp', 'app', 'fcs!'], pdu: '以太网帧',
      hdr: 'Eth 头  源 MAC 3c:22:fb:12:34:56（本机）\n        目的 MAC a4:91:b1:00:00:01（路由器！）\n        类型 0x0800（里面是 IPv4）\nFCS     CRC-32 校验值',
      h: '链路层：装进以太网帧', d: '网卡驱动在前面加 14 字节以太网头、在后面加 4 字节 FCS 校验。注意目的 MAC 填的是路由器的地址，不是服务器的：帧只负责把数据送到下一跳。这个 MAC 是用 ARP 问来的（见 N03）。现在它叫帧。' },
    { at: [0, 4], add: [[0, 4]], segs: ['eth', 'ip', 'tcp', 'app', 'fcs'], phys: true, pdu: '比特 / 电信号',
      hdr: '10101010 ×7  10101011  ← 前导码：帮对方对准节拍\n10100100 10010001 10110001 …  ← 目的 MAC a4:91:b1 的比特',
      h: '物理层：变成电信号', d: '网卡的 PHY 把整个帧逐个比特编码成网线上的电压变化，前面再加 8 字节前导码，帮对方对准节拍。从这一刻起，线上只有信号，没有“头部”的概念。' },
    { at: [1, 3], add: [[1, 4], [1, 3]], segs: ['ip', 'tcp', 'app'], pdu: 'IP 数据报',
      hdr: '已拆掉：Eth 头（3c:22:fb:12:34:56 → a4:91:b1:00:00:01）和 FCS\nCRC 校验通过 ✓   类型 0x0800 → 交给 IP',
      h: '路由器 · 链路层：收帧、校验、拆帧', d: '路由器把信号还原成帧，重算 CRC 校验通过，目的 MAC 正是自己，于是拆掉以太网头和 FCS，按类型字段 0x0800 把里面的 IP 数据报交给网络层。' },
    { at: [1, 2], add: [[1, 2]], segs: ['ip!', 'tcp~', 'app~'], pdu: 'IP 数据报',
      hdr: 'IP 头  源 IP 10.0.1.10 → 目标 IP 10.0.2.20（不变）\n       TTL 64 → 63\n查路由表：10.0.2.0/24 直连，出接口 eth1',
      h: '路由器 · 网络层：只看 IP 头', d: '路由器读出目标 IP，在路由表里用最长前缀匹配找到出口，把 TTL 从 64 减到 63，重算 IP 头校验和。TCP 头和 HTTP 数据对它只是一串载荷，它不拆也不看（图中变淡的部分）。' },
    { at: [1, 3], add: [[1, 3]], segs: ['eth2!', 'ip', 'tcp', 'app', 'fcs2!'], pdu: '以太网帧（新的）',
      hdr: 'Eth 头  源 MAC 00:1b:21:aa:bb:cc（路由器出口）\n        目的 MAC 52:54:00:9a:bc:de（服务器）\nIP 头   10.0.1.10 → 10.0.2.20   TTL 63',
      h: '路由器 · 链路层：换一个新的帧头', d: '路由器给数据报套上全新的以太网头：源 MAC 换成自己出口网卡的地址，目的 MAC 换成服务器的地址（同样靠 ARP 查到），重算 FCS，再变成信号发出去。IP 地址一个字都没改。' },
    { at: [2, 3], add: [[1, 4], [2, 4], [2, 3]], segs: ['ip', 'tcp', 'app'], pdu: 'IP 数据报',
      hdr: '已拆掉：Eth 头（00:1b:21:aa:bb:cc → 52:54:00:9a:bc:de）和 FCS\nCRC 校验通过 ✓   类型 0x0800 → 交给 IP',
      h: '接收端 · 链路层：拆帧', d: '服务器的网卡把信号还原成帧，校验 FCS，确认目的 MAC 是自己，拆掉以太网头尾，按类型 0x0800 交给 IP。' },
    { at: [2, 2], add: [[2, 2]], segs: ['tcp', 'app'], pdu: 'TCP 报文段',
      hdr: '目标 IP 10.0.2.20 = 本机 ✓\n协议号 6 → 交给 TCP',
      h: '接收端 · 网络层：拆 IP 头', d: '目标 IP 正是本机，拆掉 IP 头，按协议号 6 把内容交给 TCP。' },
    { at: [2, 1], add: [[2, 1]], segs: ['app'], pdu: '应用数据',
      hdr: '序列号连续 ✓  → 回 ACK 给对方\n目标端口 80 → 交给监听 80 端口的 Socket',
      h: '接收端 · 传输层：排好序，交给端口 80', d: 'TCP 检查序列号，确认数据完整、按顺序，回一个 ACK 给发送方；再按目标端口 80 找到 Web 服务器的 Socket，把数据放进它的接收缓冲区。' },
    { at: [2, 0], add: [[2, 0]], segs: ['app!'], pdu: '应用数据（消息）', hdr: REQ,
      h: '接收端 · 应用层：读到同一条请求', d: 'Web 服务器调用 read() 读到的，正是浏览器最初写下的那段文本，一个字节都没变。中间经过的路由器、网卡和电信号，它全都看不到。' },
  ];
  let steps = S();

  const draw = () => {
    const [w, H] = svgSize(svg, 246);
    const top = 28, rh = (H - top - 4) / 5, bh = rh - 14;
    const cw = Math.min(150, w / 3 - 14);
    const cx = [w / 6, w / 2, (5 * w) / 6];
    const ry = r => top + r * rh + 7;
    const visited = new Set();
    for (let i = 0; i <= cur; i++) steps[i].add.forEach(p => visited.add(p.join()));
    const at = steps[cur].at.join();
    let s = '';
    COLS.forEach((c, i) => { s += `<text x="${cx[i]}" y="16" text-anchor="middle" class="tb">${c}</text>`; });
    // 物理链路
    const py = ry(4) + bh / 2;
    s += `<line x1="${cx[0] + cw / 2}" y1="${py}" x2="${cx[1] - cw / 2}" y2="${py}" class="s-mute" stroke-width="2"/>`;
    s += `<line x1="${cx[1] + cw / 2}" y1="${py}" x2="${cx[2] - cw / 2}" y2="${py}" class="s-mute" stroke-width="2"/>`;
    s += `<text x="${cx[1]}" y="${ry(0) + bh * .6}" text-anchor="middle" class="tm">只处理到</text><text x="${cx[1]}" y="${ry(1) + bh * .4}" text-anchor="middle" class="tm">网络层</text>`;
    // 已走过的路径：竖直方向在空隙里画三角，水平方向把线路涂红
    const pts = [];
    for (let i = 0; i <= cur; i++) pts.push(...steps[i].add);
    for (let i = 1; i < pts.length; i++) {
      const [c0, r0] = pts[i - 1], [c1, r1] = pts[i];
      if (c0 === c1 && r0 !== r1) {
        const down = r1 > r0, gy = down ? ry(r0) + bh + 7 : ry(r1) + bh + 7, x = cx[c0];
        s += down ? `<path d="M${x - 7},${gy - 4} L${x + 7},${gy - 4} L${x},${gy + 4}Z" class="f-red"/>` : `<path d="M${x - 7},${gy + 4} L${x + 7},${gy + 4} L${x},${gy - 4}Z" class="f-red"/>`;
      } else if (r0 === r1 && c0 !== c1) {
        const x0 = cx[c0] + cw / 2, x1 = cx[c1] - cw / 2;
        s += `<line x1="${x0}" y1="${py}" x2="${x1 - 6}" y2="${py}" class="s-red" stroke-width="3"/><path d="M${x1 - 8},${py - 6} L${x1},${py} L${x1 - 8},${py + 6}Z" class="f-red"/>`;
      }
    }
    for (let c = 0; c < 3; c++) for (let r = 0; r < 5; r++) {
      if (c === 1 && r < 2) continue;
      const k = c + ',' + r, on = k === at, v = visited.has(k);
      s += `<rect x="${cx[c] - cw / 2}" y="${ry(r)}" width="${cw}" height="${bh}" class="${on ? 'f-red s-red' : v ? 'f-ss s-ink' : 'f-card s-rule'}" stroke-width="1.5"/>`;
      s += `<text x="${cx[c]}" y="${ry(r) + bh / 2 + 5}" text-anchor="middle" class="${on ? 'tw tb' : v ? '' : 'tm'}">${ROWS[r]}</text>`;
    }
    svg.innerHTML = s;
  };

  const render = () => {
    const st = steps[cur];
    let size = 0;
    $('en-pkt').innerHTML = st.segs.map(x => {
      const k = x.replace(/[!~]/g, ''), d = SEG[k], b = k === 'app' ? A : d.b;
      size += b;
      const cls = (st.phys ? 'lp' : d.c) + (x.includes('~') ? ' dim' : '') + (x.includes('!') && !st.phys ? ' hl' : '');
      return `<span class="${cls}" style="flex:${Math.max(b, 12)} 1 auto">${d.n}<small>${b} B</small></span>`;
    }).join('');
    $('en-cap').textContent = `此刻是：${st.pdu}${st.phys ? `，共 ${size} 字节 = ${size * 8} 个比特` : ''}`;
    $('en-hdr').textContent = st.hdr;
    $('en-n').textContent = `第 ${cur + 1} 步，共 ${steps.length} 步`;
    $('en-h').textContent = st.h;
    $('en-d').textContent = st.d;
    $('en-len').textContent = size + ' B';
    $('en-ovh').textContent = pct((size - A) / size);
    $('en-at').textContent = ROWS[st.at[1]];
    $('en-atl').textContent = `当前所在层（${COLS[st.at[0]]}）`;
    $('en-prev').disabled = cur === 0;
    $('en-next').textContent = cur === steps.length - 1 ? '重新开始' : '下一步';
    draw();
  };
  const stop = () => { clearInterval(timer); timer = null; $('en-play').setAttribute('aria-pressed', 'false'); $('en-play').textContent = '自动播放'; };
  const go = i => { cur = (i + steps.length) % steps.length; render(); };
  $('en-next').addEventListener('click', () => { stop(); go(cur + 1); });
  $('en-prev').addEventListener('click', () => { stop(); go(Math.max(0, cur - 1)); });
  $('en-play').addEventListener('click', () => {
    if (timer) return stop();
    if (cur === steps.length - 1) cur = -1;
    $('en-play').setAttribute('aria-pressed', 'true'); $('en-play').textContent = '暂停';
    go(cur + 1);
    timer = setInterval(() => { if (!shown) return; if (cur >= steps.length - 1) return stop(); go(cur + 1); }, 1800);
  });
  visible(fig, v => { shown = v; });
  range('en-size', (v, out) => { A = SIZES[v]; out.textContent = A + ' 字节'; steps = S(); render(); })();
  watch(fig, draw);
});

// ---------------- d-osi OSI 与 TCP/IP ----------------
safe('d-osi', () => {
  const grid = $('osi-grid'), obs = [...grid.querySelectorAll('.n01-ob')], tbs = [...grid.querySelectorAll('.n01-tb')];
  const L = [
    { n: '7 应用层', tcp: 'TCP/IP 应用层', pdu: '消息（报文）', pr: 'HTTP、DNS、SSH、SMTP、FTP、Redis RESP、MySQL 协议', dev: '主机上的应用进程；七层负载均衡、反向代理', ad: '域名、URL', d: '定义数据代表什么：是“要一个网页”“执行一条 SQL”，还是“写入一个键值”。' },
    { n: '6 表示层', tcp: 'TCP/IP 应用层（由应用或 TLS、序列化库实现）', pdu: '消息', pr: 'TLS 加密、UTF-8 字符编码、JSON、Protobuf、gzip 压缩', dev: '没有专门的设备', ad: '—', d: '管数据的格式：怎么编码、怎么加密、怎么压缩，让两端对“字节代表什么”理解一致。' },
    { n: '5 会话层', tcp: 'TCP/IP 应用层（由应用协议自己实现）', pdu: '消息', pr: 'TLS 会话恢复、SSH 通道、RPC 会话、HTTP Cookie 会话', dev: '没有专门的设备', ad: '会话 ID、Cookie', d: '管一段逻辑对话的建立、维持和恢复，比如断线后接着上次的会话继续。' },
    { n: '4 传输层', tcp: 'TCP/IP 传输层', pdu: 'TCP 报文段 / UDP 数据报', pr: 'TCP、UDP、QUIC', dev: '主机内核；四层负载均衡；NAT（会改端口）', ad: '端口号', d: '把数据交给对方主机上的“哪个进程”，并按需提供可靠、有序、流量控制和拥塞控制。' },
    { n: '3 网络层', tcp: 'TCP/IP 网际层', pdu: 'IP 数据报（分组）', pr: 'IPv4、IPv6、ICMP、OSPF、BGP', dev: '路由器、三层交换机', ad: 'IP 地址', d: '跨越多个网络，把数据报一跳一跳地送到目标主机。' },
    { n: '2 数据链路层', tcp: 'TCP/IP 网络接口层', pdu: '帧', pr: 'Ethernet、Wi-Fi（802.11）、ARP、VLAN（802.1Q）', dev: '交换机、网卡、无线 AP', ad: 'MAC 地址', d: '在同一条链路上，把帧从一个设备交给相邻的下一个设备，并检查有没有传坏。' },
    { n: '1 物理层', tcp: 'TCP/IP 网络接口层', pdu: '比特', pr: '双绞线、光纤、无线电；线路编码与调制', dev: '网线、光模块、网卡 PHY、中继器', ad: '没有地址', d: '把 0 和 1 变成电、光或无线电信号，在介质上传过去。' },
  ];
  const FIELDS = [['tcp', '对应 TCP/IP'], ['pdu', '数据单元叫什么'], ['pr', '典型协议 / 技术'], ['dev', '典型设备'], ['ad', '靠什么找到对方']];
  const set = i => {
    obs.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
    tbs.forEach(t => {
      const on = t.dataset.s.split(',').map(Number).includes(i);
      t.className = 'n01-tb' + (on ? ' on ' + t.dataset.c : '');
    });
    const l = L[i];
    $('osi-n').textContent = 'OSI 第 ' + l.n;
    $('osi-h').textContent = l.n.slice(2) + '负责什么';
    $('osi-d').textContent = l.d;
    $('osi-dl').innerHTML = FIELDS.map(([k, t]) => `<dt>${t}</dt><dd>${esc(l[k])}</dd>`).join('');
  };
  grid.addEventListener('click', e => { const b = e.target.closest('.n01-ob'); if (b) set(+b.dataset.i); });
  set(0);
});

// ---------------- d-delay 四种时延 + 带宽时延积 ----------------
safe('d-delay', () => {
  const SZ = [{ v: 100, n: '100 字节', d: '一条很短的请求' }, { v: 1500, n: '1.5 KB', d: '一个装满的以太网帧' }, { v: 100e3, n: '100 KB', d: '一张网页图片' }, { v: 10e6, n: '10 MB', d: '一个安装包' }, { v: 1e9, n: '1 GB', d: '一部高清电影' }];
  const BW = [{ v: 1e6, n: '1 Mbps' }, { v: 10e6, n: '10 Mbps' }, { v: 100e6, n: '100 Mbps' }, { v: 1e9, n: '1 Gbps' }, { v: 10e9, n: '10 Gbps' }];
  const DI = [{ v: 1, n: '1 km', d: '同一个园区' }, { v: 50, n: '50 km', d: '同城两个机房' }, { v: 1200, n: '1,200 km', d: '约北京到上海' }, { v: 11000, n: '11,000 km', d: '跨太平洋' }, { v: 71600, n: '71,600 km', d: '经地球同步卫星中转' }];
  const PROC = 0.2e-3;
  const PART = [['处理', '--mute', 'tproc'], ['排队', '--rs', 'tqueue'], ['传输', '--slate', 'ttrans'], ['传播', '--red', 'tprop']];
  const ft = s => s < 1e-3 ? fmt(s * 1e6, 1) + ' µs' : s < 1 ? fmt(s * 1e3, s < 0.01 ? 2 : 1) + ' ms' : s < 120 ? fmt(s, 2) + ' 秒' : fmt(s / 60, 1) + ' 分钟';
  let sz = 1, bw = 2, di = 2, q = 2;
  const calc = () => {
    const t = [PROC, q / 1000, SZ[sz].v * 8 / BW[bw].v, DI[di].v / 2e5];
    const tot = t.reduce((a, b) => a + b, 0), mx = t.indexOf(Math.max(...t));
    $('dl-tot').textContent = ft(tot);
    $('dl-stk').innerHTML = t.map((x, i) => `<i style="width:${(x / tot * 100).toFixed(2)}%;background:var(${PART[i][1]})"></i>`).join('');
    $('dl-lg').innerHTML = t.map((x, i) => `<li${i === mx ? ' class="hot"' : ''}><i style="background:var(${PART[i][1]})"></i><span>${PART[i][0]}时延</span><b>${ft(x)} · ${pct(x / tot, x / tot < 0.01 ? 2 : 0)}</b></li>`).join('');
    $('dl-msg').textContent = [
      '处理时延占了大头：数据很小、距离很近、链路很快，这时主机和协议栈自己的开销反而显眼。',
      '主要花在排队上：网络拥塞或缓冲区太大，数据在队列里干等，延迟还会忽高忽低。',
      '主要花在传输上：数据大、管子细。这时加带宽立竿见影。',
      '主要花在传播上：光速是硬上限，加带宽几乎没用。想更快只能离用户更近，比如 CDN、就近部署。',
    ][mx];
    $('dl-hint').textContent = `${SZ[sz].d}；${DI[di].d}。光在光纤中约 20 万 km/s，处理时延按 0.2 ms 计。`;
  };
  range('dl-sz', (v, o) => { sz = v; o.textContent = SZ[v].n; calc(); })();
  range('dl-bw', (v, o) => { bw = v; o.textContent = BW[v].n; calc(); })();
  range('dl-di', (v, o) => { di = v; o.textContent = DI[v].n; calc(); })();
  range('dl-q', (v, o) => { q = v; o.textContent = v + ' ms'; calc(); })();

  // 带宽时延积
  const svg = $('bd-svg'), fig = svg.parentElement;
  const BW2 = [{ v: 10e6, n: '10 Mbps' }, { v: 100e6, n: '100 Mbps' }, { v: 1e9, n: '1 Gbps' }, { v: 10e9, n: '10 Gbps' }];
  const RTT = [0.5, 1, 2, 5, 10, 20, 50, 100, 150, 200, 300, 600];
  const WIN = [{ v: 16384, n: '16 KB' }, { v: 65536, n: '64 KB' }, { v: 262144, n: '256 KB' }, { v: 1048576, n: '1 MB' }, { v: 4194304, n: '4 MB' }, { v: 16777216, n: '16 MB' }, { v: 67108864, n: '64 MB' }];
  const PRE = { city: [2, 1], intl: [2, 8], sat: [1, 11] };
  const fb = b => b < 1e3 ? fmt(b, 0) + ' B' : b < 1e6 ? fmt(b / 1e3, 1) + ' KB' : b < 1e9 ? fmt(b / 1e6, 2) + ' MB' : fmt(b / 1e9, 2) + ' GB';
  const fr = r => r >= 1e9 ? fmt(r / 1e9, 2) + ' Gbps' : r >= 1e6 ? fmt(r / 1e6, r < 1e7 ? 2 : 1) + ' Mbps' : fmt(r / 1e3, 1) + ' Kbps';
  let b2 = 2, r2 = 8, w2 = 1;
  const draw = () => {
    const B = BW2[b2].v, R = RTT[r2] / 1000, W = WIN[w2].v, bdp = B * R / 8, f = Math.min(1, W / bdp);
    const [w, H] = svgSize(svg, 132);
    const x0 = 10, x1 = w - 10, pw = x1 - x0, ph = 14 + 30 * (b2 + 1) / 4, y0 = 34 + (44 - ph) / 2 + 6;
    const fw = Math.max(3, pw * f);
    let s = `<text x="${x0}" y="18" class="tb">管道能装 ${fb(bdp)}</text><text x="${x1}" y="18" text-anchor="end" class="tm">BDP = 带宽 × RTT</text>`;
    s += `<rect x="${x0}" y="${y0}" width="${pw}" height="${ph}" class="f-pale s-ink" stroke-width="1.5"/>`;
    s += `<rect x="${x0}" y="${y0}" width="${fw}" height="${ph}" class="f-red"/>`;
    const lab = `在途 ${WIN[w2].n}`;
    if (fw > 90) s += `<text x="${x0 + 8}" y="${y0 + ph / 2 + 5}" class="tw tb">${lab}</text>`;
    else s += `<text x="${x0 + fw + 6}" y="${y0 + ph / 2 + 5}" class="tr tb">${lab}${f < 1 ? '，其余空着' : ''}</text>`;
    const yb = y0 + ph + 22;
    s += `<text x="${x0}" y="${yb}" class="tm">长度 = RTT ${RTT[r2]} ms</text><text x="${x1}" y="${yb}" text-anchor="end" class="tm">粗细 = 带宽 ${BW2[b2].n}</text>`;
    svg.innerHTML = s;
  };
  const calc2 = () => {
    const B = BW2[b2].v, R = RTT[r2] / 1000, W = WIN[w2].v, bdp = B * R / 8, thr = Math.min(B, W * 8 / R), u = thr / B;
    $('bd-bdp').textContent = fb(bdp);
    $('bd-thr').textContent = fr(thr);
    $('bd-util').textContent = pct(u, u < 0.01 ? 2 : 1);
    $('bd-bars').innerHTML = `<div><span>链路带宽</span><i style="width:100%"></i><b>${BW2[b2].n}</b></div><div><span>实际能跑到</span><i class="hot" style="width:${Math.max(0.4, u * 100).toFixed(2)}%"></i><b>${fr(thr)}</b></div>`;
    draw();
  };
  const sb = range('bd-bw', (v, o) => { b2 = v; o.textContent = BW2[v].n; calc2(); });
  const sr = range('bd-rtt', (v, o) => { r2 = v; o.textContent = RTT[v] + ' ms'; calc2(); });
  range('bd-win', (v, o) => { w2 = v; o.textContent = WIN[v].n; calc2(); })();
  sb(); sr();
  const clearPre = () => $('bd-pre').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false'));
  $('bd-bw').addEventListener('input', clearPre);
  $('bd-rtt').addEventListener('input', clearPre);
  seg('bd-pre', d => { const [b, r] = PRE[d.p]; $('bd-bw').value = b; $('bd-rtt').value = r; sb(); sr(); });
  watch(fig, draw);
});

// ---------------- d-cast 单播 / 广播 / 组播 / 任播 ----------------
safe('d-cast', () => {
  const svg = $('cs-svg'), fig = svg.parentElement;
  const N = {
    S: { x: .07, y: .5, t: 'h', l: '发送方', ip: '192.168.1.10' },
    SW1: { x: .27, y: .5, t: 'sw', l: '交换机' },
    A1: { x: .15, y: .1, t: 'h', l: '.11', ip: '192.168.1.11' }, A2: { x: .37, y: .1, t: 'h', l: '.12', ip: '192.168.1.12' },
    A3: { x: .15, y: .9, t: 'h', l: '.13', ip: '192.168.1.13' }, A4: { x: .37, y: .9, t: 'h', l: '.14', ip: '192.168.1.14' },
    R: { x: .535, y: .5, t: 'r', l: '路由器' },
    SW2: { x: .77, y: .5, t: 'sw', l: '交换机' },
    B1: { x: .66, y: .1, t: 'h', l: '.21', ip: '10.0.2.21' }, B2: { x: .9, y: .1, t: 'h', l: '.22', ip: '10.0.2.22' },
    B3: { x: .66, y: .9, t: 'h', l: '.23', ip: '10.0.2.23' }, B4: { x: .9, y: .9, t: 'h', l: '.24', ip: '10.0.2.24' },
  };
  const LINKS = [['S', 'SW1'], ['A1', 'SW1'], ['A2', 'SW1'], ['A3', 'SW1'], ['A4', 'SW1'], ['SW1', 'R'], ['R', 'SW2'], ['B1', 'SW2'], ['B2', 'SW2'], ['B3', 'SW2'], ['B4', 'SW2']];
  const LA = ['A1', 'A2', 'A3', 'A4'], LB = ['B1', 'B2', 'B3', 'B4'];
  const AN = {
    U: { x: .08, y: .5, t: 'h', l: '用户' }, R0: { x: .4, y: .5, t: 'r', l: '运营商路由器' },
    N1: { x: .86, y: .12, t: 'srv', l: '北京节点' }, N2: { x: .86, y: .5, t: 'srv', l: '上海节点' }, N3: { x: .86, y: .88, t: 'srv', l: '新加坡节点' },
  };
  const LAT = [{ who: '北京的用户', ms: [5, 28, 70] }, { who: '新加坡的用户', ms: [52, 36, 8] }];
  let mode = 'uni', target = 'A3', members = new Set(['A2', 'B1', 'B3']), down = new Set(), user = 0;
  let got = new Set(), stopAt = null, dots = [], raf = 0, geo = null;

  const pathTo = h => LA.includes(h) ? ['S', 'SW1', h] : ['S', 'SW1', 'R', 'SW2', h];
  const nearest = () => [0, 1, 2].filter(i => !down.has('N' + (i + 1))).sort((a, b) => LAT[user].ms[a] - LAT[user].ms[b])[0];
  const plan = () => {
    if (mode === 'uni') return { paths: [pathTo(target)], got: [target], dst: N[target].ip, msg: `单播：只有 ${N[target].ip} 收到。交换机和路由器按地址只往一个方向转发。` };
    if (mode === 'bc') return { paths: [...LA.map(h => ['S', 'SW1', h]), ['S', 'SW1', 'R']], got: LA, stop: 'R', dst: '255.255.255.255', msg: '广播：局域网 A 里的 4 台设备全部收到；路由器收到后不再转发，局域网 B 一台也收不到。' };
    if (mode === 'mc') {
      const m = [...members];
      return { paths: m.map(pathTo), got: m, dst: '239.1.1.1', msg: m.length ? `组播：只有加入组 239.1.1.1 的 ${m.length} 台设备收到。跨到局域网 B 的那一份由路由器复制转发（需要组播路由支持）。` : '组里现在没有成员，这份数据谁也不会收到。点几台主机让它们加入。' };
    }
    const k = nearest();
    if (k === undefined) return { paths: [], got: [], dst: '1.1.1.1', msg: '三个节点都下线了，这个地址暂时不可达。点一下服务器让它恢复。' };
    const id = 'N' + (k + 1);
    return { paths: [['U', 'R0', id]], got: [id], dst: '1.1.1.1', msg: `任播：三个节点都叫 1.1.1.1，${LAT[user].who}被路由带到了最近的${AN[id].l}（${LAT[user].ms[k]} ms）。` };
  };

  const P = (n, w, H) => [n.x * w, 30 + n.y * (H - 64)];
  const nodes = () => mode === 'any' ? AN : N;
  const draw = () => {
    const [w, H] = svgSize(svg, w => w < 480 ? 280 : 300);
    const NS = nodes();
    geo = { w, H };
    let s = '';
    if (mode !== 'any') {
      const [ax] = P(N.S, w, H);
      s += `<rect x="4" y="4" width="${w * .455}" height="${H - 8}" class="f-card s-rule" stroke-dasharray="4 3"/><text x="10" y="${H - 12}" class="tm">局域网 A · 一个广播域</text>`;
      s += `<rect x="${w * .6}" y="4" width="${w * .4 - 4}" height="${H - 8}" class="f-card s-rule" stroke-dasharray="4 3"/><text x="${w - 10}" y="${H - 12}" text-anchor="end" class="tm">局域网 B</text>`;
      LINKS.forEach(([a, b]) => { const [x1, y1] = P(N[a], w, H), [x2, y2] = P(N[b], w, H); s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="s-rule" stroke-width="2"/>`; });
      void ax;
    } else {
      ['N1', 'N2', 'N3'].forEach((id, i) => {
        const [x1, y1] = P(AN.R0, w, H), [x2, y2] = P(AN[id], w, H);
        const dn = down.has(id);
        s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${dn ? 's-rule' : 's-mute'}" stroke-width="2" ${dn ? 'stroke-dasharray="4 4"' : ''}/>`;
        const mx = x1 + (x2 - x1) * .55, my = y1 + (y2 - y1) * .55;
        s += `<text x="${mx}" y="${my - 6}" text-anchor="middle" class="halo ${dn ? 'tm' : 'tb'}">${LAT[user].ms[i]} ms</text>`;
      });
      const [x1, y1] = P(AN.U, w, H), [x2, y2] = P(AN.R0, w, H);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="s-mute" stroke-width="2"/>`;
    }
    Object.entries(NS).forEach(([id, n]) => {
      const [x, y] = P(n, w, H), g = got.has(id);
      const isMem = mode === 'mc' && members.has(id), isTgt = mode === 'uni' && id === target, dn = down.has(id);
      const click = (n.t === 'h' && id !== 'S' && id !== 'U' && (mode === 'uni' || mode === 'mc')) || (n.t === 'srv');
      s += `<g${click ? ` data-n="${id}" tabindex="0" role="button" aria-label="${n.l}" style="cursor:pointer"` : ''}>`;
      if (n.t === 'h') {
        const me = id === 'S' || id === 'U';
        s += `<rect x="${x - 18}" y="${y - 12}" width="36" height="24" rx="3" class="${g ? 'f-red s-red' : me ? 'f-ink s-ink' : 'f-card s-ink'}" stroke-width="${isTgt || isMem ? 3 : 1.5}" ${isMem ? 'stroke-dasharray="3 2"' : ''}/>`;
        if (isMem) s += `<circle cx="${x + 18}" cy="${y - 12}" r="5" class="f-red s-card" stroke-width="1.5"/>`;
        if (me) s += `<text x="${x}" y="${y + 30}" text-anchor="middle" class="halo">${n.l}</text>`;
        else s += `<text x="${x}" y="${y + 5}" text-anchor="middle" class="${g ? 'tw tb' : isTgt ? 'tr tb' : ''}" style="font-size:13px">${n.l}</text>`;
        if (click) s += `<rect x="${x - 22}" y="${y - 22}" width="44" height="44" class="hit"/>`;
      } else if (n.t === 'sw') {
        s += `<rect x="${x - 24}" y="${y - 10}" width="48" height="20" class="f-slate"/><text x="${x}" y="${y + 30}" text-anchor="middle" class="halo tm">${n.l}</text>`;
      } else if (n.t === 'r') {
        s += `<circle cx="${x}" cy="${y}" r="15" class="${stopAt === id ? 'f-pale s-red' : 'f-hw2'}" stroke-width="2.5"/><text x="${x}" y="${y + 34}" text-anchor="middle" class="halo tm">${n.l}</text>`;
        if (stopAt === id) s += `<path d="M${x - 7},${y - 7} L${x + 7},${y + 7} M${x + 7},${y - 7} L${x - 7},${y + 7}" class="s-red" stroke-width="3"/><text x="${x}" y="${y - 22}" text-anchor="middle" class="halo tr tb">不转发广播</text>`;
      } else {
        s += `<rect x="${x - 16}" y="${y - 20}" width="32" height="40" rx="2" class="${dn ? 'f-pale s-rule' : g ? 'f-red s-red' : 'f-card s-ink'}" stroke-width="1.5"/>`;
        s += `<line x1="${x - 9}" y1="${y - 8}" x2="${x + 9}" y2="${y - 8}" class="${g ? 's-card' : 's-rule'}" stroke-width="2"/><line x1="${x - 9}" y1="${y}" x2="${x + 9}" y2="${y}" class="${g ? 's-card' : 's-rule'}" stroke-width="2"/>`;
        s += `<text x="${x}" y="${y + 38}" text-anchor="middle" class="halo ${g ? 'tr tb' : dn ? 'tm' : ''}">${n.l}</text><text x="${x}" y="${y - 26}" text-anchor="middle" class="halo tm">${dn ? '已下线' : '1.1.1.1'}</text>`;
        s += `<rect x="${x - 24}" y="${y - 24}" width="48" height="48" class="hit"/>`;
      }
      s += '</g>';
    });
    s += '<g id="cs-dots"></g>';
    svg.innerHTML = s;
  };
  const DUR = 340;
  const place = (path, t) => {
    const NS = nodes(), k = Math.min(path.length - 1, t / DUR), i = Math.min(path.length - 2, Math.floor(k)), f = k - i;
    const [x1, y1] = P(NS[path[i]], geo.w, geo.H), [x2, y2] = P(NS[path[i + 1]], geo.w, geo.H);
    return [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f];
  };
  const send = () => {
    cancelAnimationFrame(raf);
    const p = plan();
    got = new Set(); stopAt = null; draw();
    $('cs-dst').textContent = p.dst;
    $('cs-cnt').textContent = '…';
    $('cs-msg').textContent = '';
    const done = () => { got = new Set(p.got); stopAt = p.stop || null; draw(); $('cs-cnt').textContent = p.got.length + ' 台'; $('cs-msg').textContent = p.msg; };
    if (RM() || !p.paths.length) return done();
    const g = $('cs-dots'), t0 = performance.now(), end = Math.max(...p.paths.map(x => (x.length - 1) * DUR));
    const tick = now => {
      const t = Math.max(0, now - t0), gg = $('cs-dots');
      if (!gg) return;
      gg.innerHTML = p.paths.map(path => { const [x, y] = place(path, t); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" class="f-red s-card" stroke-width="2"/>`; }).join('');
      if (t < end) raf = requestAnimationFrame(tick); else done();
    };
    void g;
    raf = requestAnimationFrame(tick);
  };
  const idle = () => { got = new Set(); stopAt = null; draw(); const p = plan(); $('cs-dst').textContent = p.dst; $('cs-cnt').textContent = '—'; $('cs-msg').textContent = ''; };
  seg('cs-mode', d => { mode = d.m; $('cs-user').hidden = mode !== 'any'; idle(); send(); });
  $('cs-send').addEventListener('click', send);
  $('cs-user').addEventListener('click', () => { user = 1 - user; idle(); send(); });
  svg.addEventListener('click', e => {
    const g = e.target.closest('[data-n]'); if (!g) return;
    const id = g.dataset.n;
    if (mode === 'uni') { target = id; send(); }
    else if (mode === 'mc') { members.has(id) ? members.delete(id) : members.add(id); idle(); $('cs-msg').textContent = `${N[id].ip} ${members.has(id) ? '加入了' : '退出了'}组 239.1.1.1，点「发送」看看。`; }
    else if (mode === 'any') { down.has(id) ? down.delete(id) : down.add(id); idle(); send(); }
  });
  keyClick(svg, '[data-n]');
  watch(fig, () => { draw(); });
  idle();
  send();
});
}
