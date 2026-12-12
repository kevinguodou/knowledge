// 首屏协议栈、横向交叉关系、十条主线
{
const { $, esc } = M;

// ---------- 首屏：一个请求穿过各层 ----------
M.safe('stack', () => {
  const box = $('stack'), lis = [...box.children];
  const segs = [...$('hpkt').children];
  const SZ = [400, 21, 20, 20, 18]; // 应用、TLS(头+标签)、TCP、IP、以太网(头+尾) 的字节数
  const NM = ['HTTP 请求', 'TLS 记录头和认证标签', 'TCP 头部', 'IP 头部', '以太网头部和帧尾 FCS'];
  const LAYER = ['应用层', '安全层', '传输层', '网络层', '链路层', '物理层'];
  let cur = 0, timer = null;
  const cap = i => {
    if (i === 5) {
      const tot = SZ.reduce((a, b) => a + b, 0);
      return `物理层：整个帧 <b>${tot} 字节 = ${tot * 8} 个比特</b>，被逐个变成信号发出去。接收方从这里开始往上，一层层拆掉头部。`;
    }
    const tot = SZ.slice(0, i + 1).reduce((a, b) => a + b, 0), hd = tot - SZ[0];
    return i === 0
      ? `应用层：只有 HTTP 消息本身，<b>${SZ[0]} 字节</b>，还没有任何头部。`
      : `${LAYER[i]}：加上 ${NM[i]} ${SZ[i]} 字节 → 现在 <b>${tot} 字节</b>，其中头部 ${hd} 字节，占 ${Math.round(hd / tot * 100)}%。`;
  };
  const set = (i, focus) => {
    cur = (i + lis.length) % lis.length;
    lis.forEach((li, j) => {
      li.classList.toggle('on', j === cur);
      li.querySelector('.sl').setAttribute('aria-expanded', j === cur);
    });
    segs.forEach(s => {
      const l = +s.dataset.l;
      s.classList.toggle('dim', cur < 5 && l > cur);
      s.classList.toggle('hl', l === cur);
    });
    $('hpkt').classList.toggle('bits', cur === 5);
    segs[4].querySelector('small').textContent = cur >= 1 ? '约 400 B · 已加密' : '约 400 B';
    $('hcap').innerHTML = cap(cur);
    if (focus) lis[cur].querySelector('.sl').focus({ preventScroll: true });
    $('stk-next').textContent = cur === lis.length - 1 ? '回到顶层' : '往下一层';
  };
  const stop = () => { clearInterval(timer); timer = null; $('stk-play').textContent = '自动走一遍'; };
  box.addEventListener('click', e => {
    const b = e.target.closest('.sl'); if (!b) return;
    stop(); set(lis.indexOf(b.parentElement));
  });
  box.addEventListener('keydown', e => {
    if (!e.target.closest('.sl')) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); stop(); set(cur + 1, true); }
    if (e.key === 'ArrowUp') { e.preventDefault(); stop(); set(cur - 1, true); }
  });
  $('stk-next').addEventListener('click', () => { stop(); set(cur + 1); });
  $('stk-play').addEventListener('click', () => {
    if (timer) return stop();
    set(0); $('stk-play').textContent = '停止';
    timer = setInterval(() => { if (cur === lis.length - 1) stop(); else set(cur + 1); }, M.RM() ? 1200 : 2600);
  });
  set(0);
});

// ---------- 横向交叉 ----------
M.safe('d-cross', () => {
  const ROWS = ['应用层', '传输层', '网络层', '链路层', '物理层'];
  const X = {
    sec: { c: ['应用认证：Token、API Key、用户授权', 'TLS、SSH：保护应用的传输通道', 'IPsec、VPN：保护整个 IP 数据报', 'Wi-Fi 链路加密：只保护无线这一段', ''],
      s: '<b>安全机制分好几层，各管一段。</b>Wi-Fi 加密只保护你到路由器这一段；IPsec 保护 IP 层，上面跑什么协议都受保护；TLS 和 SSH 保护某个应用的通道；应用认证再确认「这个用户有没有权限」。加密不等于身份可信，认证也不等于有权限。' },
    arch: { c: ['七层负载均衡、反向代理、CDN、API 网关', '四层负载均衡、SOCKS 代理、端口映射', 'NAT、VPN 隧道、Anycast、云上路由表', 'VLAN、二层隔离', ''],
      s: '<b>网络架构会改变通信路径。</b>NAT 改写地址，代理和负载均衡把一条连接拆成两条，隧道把一个包装进另一个包，CDN 把内容挪到离用户更近的地方。中间层增强了能力，也带来了新的状态、新的延迟和新的故障点。' },
    os: { c: ['Socket API、epoll、Java NIO', '内核 TCP/UDP：缓冲区、重传定时器', '内核路由、Netfilter（iptables）', '网卡驱动、NAPI、qdisc 排队', '网卡 PHY、DMA、多队列'],
      s: '<b>协议是由操作系统和硬件「演」出来的。</b>网卡用 DMA 把数据搬进内存，驱动和内核协议栈完成 IP、TCP 处理，Socket 把结果交给应用。Java 的 Selector 在 Linux 上就是 epoll。每一层都有自己的队列，队列满了就会丢包。' },
    perf: { c: ['线程池、序列化、业务处理时间', '窗口大小、拥塞控制、握手次数', 'RTT、路由路径、MTU', '队列长度、丢包、缓冲膨胀', '带宽、误码率、信号质量'],
      s: '<b>性能要跨层看。</b>带宽是物理层的上限，RTT 由距离和路径决定，窗口决定能不能把管道填满，丢包触发重传和降速，最后还要算上服务器线程池和业务处理时间。只盯着某一层调参，常常找不到真正的瓶颈。' },
    dist: { c: ['RPC、消息队列、服务发现、超时与重试、幂等', '长连接、连接池', '', '', ''],
      s: '<b>分布式系统站在应用层之上使用网络能力。</b>RPC、消息队列、服务发现都必须假设网络会超时、会丢包、会分区，所以要设计超时、重试和幂等。TCP 再可靠，也没法替业务保证「恰好执行一次」。' },
  };
  let k = 'sec';
  const draw = () => {
    const x = X[k];
    $('x-grid').innerHTML = ROWS.map((r, i) => `<div class="xr${x.c[i] ? ' on' : ''}"><b>${r}</b><span>${x.c[i] ? esc(x.c[i]) : '—'}</span></div>`).join('');
    $('x-say').innerHTML = x.s;
  };
  M.seg('x-seg', d => { k = d.k; draw(); });
  draw();
});

// ---------- 十条主线 ----------
M.safe('lines10', () => {
  const L = [
    ['数据如何从一个进程到达另一个进程？', '每层加上自己需要的控制信息，接收端逐层拆开；路由器通常只看到 IP 层，不需要懂 HTTP。', [['d-encap', '封装与解封装'], ['d-osi', 'OSI 与 TCP/IP']]],
    ['不同地址如何共同完成寻址？', '域名 → IP → 下一跳 MAC → 端口 → Socket，各自管一段范围，不能互相替代。', [['d-dns', 'DNS'], ['d-arp', 'ARP'], ['d-cidr', '子网']]],
    ['局域网如何扩展为互联网？', 'MAC 和交换机管局部，IP 统一寻址，路由协议交换路径，BGP 让各自治系统按策略互联。', [['d-switch', '交换机'], ['d-lpm', '路由表'], ['d-bgp', 'BGP']]],
    ['为什么需要 TCP？', 'IP 只尽力而为。TCP 在两端用序号、确认和重传造出可靠字节流，再用两种窗口照顾接收方和网络。', [['d-hs', '握手'], ['d-arq', '重传'], ['d-cwnd', '拥塞控制']]],
    ['为什么 TCP 之上还需要 HTTP、SSH、Redis 协议？', 'TCP 只给一串字节，不知道一条消息在哪结束、代表什么命令，这些要由应用协议定义。', [['d-stream', '粘包'], ['d-http', 'HTTP'], ['d-resp', 'RESP']]],
    ['为什么需要安全协议？', '网络可达不等于对方可信：要先认证身份、协商密钥，再加密传输并保护完整性。', [['d-dh', '密钥交换'], ['d-tls', 'TLS'], ['d-sniff', '窃听']]],
    ['为什么需要代理、NAT 和负载均衡？', '私有地址要上网、内部服务要隔离、单机扛不住、用户离得远；代价是多了状态和故障点。', [['d-nat', 'NAT'], ['d-lb', '负载均衡'], ['d-proxy', '代理与 CDN']]],
    ['为什么 HTTP 从 TCP 发展到 QUIC？', 'QUIC 把传输和 TLS 握手合在一起，按流保序，换网络也不断线。', [['d-hol', '队头阻塞'], ['d-web', 'HTTPS 瀑布图']]],
    ['性能为什么不能只看带宽？', '带宽、RTT、窗口、丢包、排队、CPU 和业务处理时间共同决定体验。', [['d-delay', '时延拆解'], ['d-web', '瀑布图'], ['d-bio', 'BIO 与 epoll']]],
    ['如何从协议理论落地到故障诊断？', '沿着 DNS → 路由 → 链路 → 端口 → 安全握手 → 应用协议 → 业务的依赖链逐层定位。', [['d-diag', '分层排查'], ['d-rx', '收包路径']]],
  ];
  $('lines10').innerHTML = L.map(([q, a, ls]) =>
    `<li><b>${esc(q)}</b><span>${esc(a)}</span><span class="go">${ls.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('')}</span></li>`).join('');
});
}
