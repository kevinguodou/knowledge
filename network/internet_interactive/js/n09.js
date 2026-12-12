// N09 网络工程、操作系统与运维：d-rx（收发包路径）、d-bio（BIO vs epoll）、d-diag（分层排查）、d-cmds（命令速查）
{
const { $, safe, svgSize, watch, esc, RM, fmt } = M;

M.term('c10k', { n: 'C10K 问题', d: '1999 年前后提出的问题：一台服务器怎样同时扛住一万个连接。答案是放弃“一个连接一个线程”，改用 epoll 这类事件通知机制。今天的目标早已是百万连接（C10M）。', a: '一个餐厅怎样同时接待一万桌客人。', m: 'N09' });
M.term('acceptq', { n: 'accept 队列', d: '完成三次握手、但还没被应用 accept() 取走的连接排在这里，长度由 listen() 的 backlog 和 somaxconn 决定。满了以后新连接会被丢弃或拒绝。', a: '已经取了号、还没被叫到的客人。', m: 'N09' });

// 复制按钮（所有命令清单共用）
const copyBtn = root => root.addEventListener('click', async e => {
  const b = e.target.closest('.cp'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.c); b.textContent = '已复制'; }
  catch { b.textContent = '请手动选中'; }
  setTimeout(() => { b.textContent = '复制'; }, 1500);
});
const cmdRow = ([c, n]) => `<div class="cmd"><code>${esc(c)}</code>${n ? `<span>${esc(n)}</span>` : ''}<button class="b cp" data-c="${esc(c)}">复制</button></div>`;

// ---------------- d-rx ----------------
safe('d-rx', () => {
  const RX = [
    ['hw', '网卡（NIC）', '光或电信号被还原成帧，网卡校验 CRC，再按五元组哈希（RSS）挑一个接收队列，让不同的连接分散到不同的 CPU。', '信号差、CRC 错的帧在这里就被丢掉，上层只会看到“丢包”。', 'ethtool -S eth0 | grep -i err'],
    ['hw', 'DMA 写入接收环', '网卡不经过 CPU，直接把帧写进内存里事先备好的槽位（RX ring），再更新描述符。', '流量突发、CPU 收得不够快，环被写满，新包被网卡直接丢弃（rx_missed、rx_dropped 增长）。', 'ethtool -g eth0'],
    ['k', '硬中断 → NAPI 轮询', '网卡发中断叫醒 CPU；驱动随即关掉这个队列的中断，改在软中断里一次批量收一批包，收完再重新打开中断。', '所有队列的中断都压在同一个 CPU 上，软中断吃满一个核（top 里 si 很高），其他核却闲着。', 'cat /proc/interrupts /proc/softirqs'],
    ['k', '链路层与 IP 层', '驱动把帧包装成 skb 交给协议栈：拆掉以太网头；IP 层校验头部、查路由，确认是发给本机的，再过一遍 Netfilter 防火墙规则。', 'iptables 或安全组规则把包 DROP 掉。对方看到的不是被拒绝，而是连接超时。', 'sudo iptables -L -n -v'],
    ['k', 'TCP 层', '检查校验和与序号；乱序到达的先缓存，缺口补齐后按序放进连接的接收缓冲区，并给对方回 ACK。新连接的三次握手也在这里完成，排进 accept 队列。', '丢包引起重传和乱序等待；accept 队列满了，新连接握手失败（ListenOverflows 增长）。', 'nstat -az | grep -iE "retrans|overflow"'],
    ['k', 'Socket 接收缓冲区', '数据按四元组找到对应的 Socket，放进它的接收缓冲区等应用来读。缓冲区剩下的空间，就是通告给对方的接收窗口。', '应用读得太慢，缓冲区满了，窗口降到 0，对方只能停发。看起来像“网络慢”，其实是应用慢。', 'ss -tnm    # Recv-Q 一直不为 0'],
    ['k', 'epoll 就绪通知', '这个 Socket 有了数据，内核把它挂到 epoll 的就绪列表上，唤醒正在 epoll_wait 里等着的线程。', '事件循环线程被慢操作卡住，就绪事件堆着没人处理，它负责的所有连接一起变慢。', 'top -H -p <pid>    # 看哪个线程忙'],
    ['u', 'JVM：Selector 与 read()', 'Selector.select() 返回就绪的 Channel，SocketChannel.read() 发起系统调用，由 CPU 把数据从内核缓冲区拷贝到 ByteBuffer。', 'Buffer 太小要读很多次；频繁申请堆外内存带来 GC 和内存压力。', 'jstack <pid>'],
    ['u', '事件循环与业务线程', 'Netty 之类的框架先按应用协议拆出完整消息（解码），再交给业务 handler 或业务线程池，处理完写回响应。', '业务线程池满了、数据库或下游慢，请求在队列里排队：抓包看网络一切正常，响应却很慢。', '应用日志、指标、链路追踪'],
  ];
  const TX = [
    ['u', '应用调用 write()', '业务代码把响应放进 ByteBuffer，channel.write() 发起系统调用。', '对方收得慢时，非阻塞 write 只写进去一部分，剩下的要等 OP_WRITE 事件再写。', ''],
    ['k', 'Socket 发送缓冲区', '数据先被拷进内核的发送缓冲区，write 就返回了。返回成功只代表“交给内核了”，不代表对方已经收到。', '对方接收窗口为 0 或网络拥塞时，发送缓冲区堆满，write 阻塞或只能写入一部分。', 'ss -tnm    # 看 Send-Q'],
    ['k', 'TCP 层', '按 MSS 切成报文段、编上序号，按 min(拥塞窗口, 接收窗口) 决定这一轮能发多少，并启动重传定时器。', '刚建连或刚丢过包，拥塞窗口很小，发得很慢。', 'ss -ti    # 看 cwnd、rtt、retrans'],
    ['k', 'IP 层与 Netfilter', '填上源 IP 和目的 IP，查路由表选出接口和下一跳，经过 OUTPUT、POSTROUTING 规则（SNAT 在这里改源地址）。', '没有通往目标的路由：Network is unreachable。', 'ip route get 203.0.113.80'],
    ['k', '邻居解析与 qdisc 排队', '用 ARP / NDP 查出下一跳的 MAC 地址，封装成帧，进入出口的排队规则（qdisc）等待发送。', 'ARP 解析失败发不出去；队列太深造成缓冲膨胀，延迟飙升却不丢包。', 'ip neigh; tc -s qdisc show dev eth0'],
    ['k', '驱动 → 发送环', '驱动把 skb 放进网卡的发送环（TX ring），大段数据常常直接交给网卡去切分（TSO）。', '发送环满了，内核暂停这个队列，等网卡发完再继续。', 'ethtool -k eth0 | grep segmentation'],
    ['hw', 'DMA 读出', '网卡用 DMA 从内存读出数据，按需要自己计算校验和、切成 MTU 大小的帧。', '本机抓包看到比 MTU 还大的“超大包”，多半就是 TSO，不是错误。', ''],
    ['hw', '网卡发出信号', '加上帧尾 CRC，由 PHY 变成电或光信号送上线路。发完以后网卡发中断，驱动回收发送环里的空位。', '链路协商成半双工或低速，吞吐怎么也上不去。', 'ethtool eth0    # 看 Speed、Duplex'],
  ];
  const ZN = { u: '用户态', k: '内核', hw: '硬件' };
  const svg = $('rx-svg'), fig = svg.parentElement;
  let dir = 'rx', i = 0, timer = null;
  const steps = () => dir === 'rx' ? RX : TX;
  // 画面统一：用户态在上、硬件在下；接收方向从下往上走
  const rowOf = j => dir === 'rx' ? steps().length - 1 - j : j;
  const draw = () => {
    const S = steps(), n = S.length, RH = 38, G = 6, T = 8;
    const [w] = svgSize(svg, T * 2 + n * (RH + G));
    const L = 62, x0 = L + 8, bw = w - x0 - 34;
    let h = '';
    // 区域色带
    const zones = {};
    S.forEach((s, j) => { const r = rowOf(j); (zones[s[0]] ||= []).push(r); });
    Object.entries(zones).forEach(([z, rs]) => {
      const a = Math.min(...rs), b = Math.max(...rs);
      const y = T + a * (RH + G), hh = (b - a + 1) * (RH + G) - G;
      h += `<rect x="0" y="${y}" width="${L}" height="${hh}" class="${z === 'u' ? 'f-rs' : z === 'k' ? 'f-ss' : 'f-pale'}"/>`;
      h += `<text x="${L / 2}" y="${y + hh / 2 + 5}" text-anchor="middle" class="tb">${ZN[z]}</text>`;
    });
    S.forEach((s, j) => {
      const r = rowOf(j), y = T + r * (RH + G);
      const st = j === i ? 'on' : j < i ? 'past' : '';
      h += `<g class="rx-row ${st}" data-j="${j}" tabindex="0" role="button" aria-label="${esc(s[1])}"><rect x="${x0}" y="${y}" width="${bw}" height="${RH}"/>`;
      h += `<text x="${x0 + 12}" y="${y + RH / 2 + 5}">${j + 1}. ${esc(s[1])}</text></g>`;
    });
    // 方向箭头
    const ay0 = T + 6, ay1 = T + n * (RH + G) - G - 6, ax = w - 18;
    h += `<path d="M${ax},${dir === 'rx' ? ay1 : ay0} L${ax},${dir === 'rx' ? ay0 + 10 : ay1 - 10}" class="s-red" stroke-width="2.5" fill="none"/>`;
    h += dir === 'rx' ? `<path d="M${ax - 6},${ay0 + 12} L${ax},${ay0} L${ax + 6},${ay0 + 12}Z" class="f-red"/>` : `<path d="M${ax - 6},${ay1 - 12} L${ax},${ay1} L${ax + 6},${ay1 - 12}Z" class="f-red"/>`;
    svg.innerHTML = h;
  };
  const show = () => {
    const S = steps(), s = S[i];
    $('rx-n').textContent = `第 ${i + 1} / ${S.length} 站 · ${ZN[s[0]]}`;
    $('rx-h').textContent = s[1];
    $('rx-d').textContent = s[2];
    $('rx-bad').innerHTML = `<b>可能卡在这里：</b>${esc(s[3])}`;
    $('rx-c').textContent = s[4] ? s[4] : '—';
    $('rx-c').parentElement.hidden = !s[4];
    $('rx-next').textContent = i === S.length - 1 ? '从头再来' : '下一步';
    draw();
  };
  const go = d => { i = (i + d + steps().length) % steps().length; show(); };
  const stop = () => { clearInterval(timer); timer = null; $('rx-play').setAttribute('aria-pressed', 'false'); $('rx-play').textContent = '自动播放'; };
  $('rx-next').addEventListener('click', () => { stop(); go(1); });
  $('rx-prev').addEventListener('click', () => { stop(); go(-1); });
  $('rx-play').addEventListener('click', () => {
    if (timer) return stop();
    $('rx-play').setAttribute('aria-pressed', 'true'); $('rx-play').textContent = '暂停';
    timer = setInterval(() => { if (i === steps().length - 1) stop(); else go(1); }, RM() ? 1500 : 2600);
  });
  svg.addEventListener('click', e => { const g = e.target.closest('.rx-row'); if (g) { stop(); i = +g.dataset.j; show(); } });
  M.keyClick(svg, '.rx-row');
  M.seg('rx-dir', d => { stop(); dir = d.d; i = 0; show(); });
  watch(fig, draw);
  show();
});

// ---------------- d-bio ----------------
safe('d-bio', () => {
  const NS = [100, 1000, 10000, 100000, 1000000], LOOPS = 8, CELLS = 100;
  // 固定的伪随机顺序，让“哪些格子活跃”在拖动时保持稳定
  const order = [...Array(CELLS).keys()].map(k => [k, Math.sin(k * 12.9898) * 43758.5453 % 1]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
  const mem = mb => mb >= 1024 ? fmt(mb / 1024, 1) + ' GB' : fmt(mb, 0) + ' MB';
  const MSG = [
    '连接不多时两种写法都没问题，BIO 的代码反而更直观。',
    'BIO 要开 1000 个线程，已经开始吃力；epoll 仍然只要 8 个。连接超过 1024 个，两种方式都得先调高 ulimit -n。',
    '这就是有名的 C10K 问题：一万个线程大多在干等，光是切换和栈内存就能拖垮机器。',
    '十万个连接：BIO 的线程数会先撞上系统上限；epoll 只要文件描述符上限和内存够用就行。',
    '百万连接：只能靠事件驱动，再加上足够的内存放每个连接的内核缓冲区。',
  ];
  const upd = () => {
    const ni = +$('bio-n').value, N = NS[ni], act = +$('bio-act').value / 100;
    document.querySelector('output[for="bio-n"]').textContent = N.toLocaleString('en-US');
    document.querySelector('output[for="bio-act"]').textContent = Math.round(act * 100) + '%';
    const k = Math.max(1, Math.round(act * CELLS)), on = new Set(order.slice(0, k));
    $('bio-a').innerHTML = [...Array(CELLS).keys()].map(j => `<i class="${on.has(j) ? 'bio-r' : 'bio-w'}"></i>`).join('');
    $('bio-b').innerHTML = [...Array(CELLS).keys()].map(j => `<i class="${on.has(j) ? 'bio-r' : 'bio-c'}"></i>`).join('');
    $('bio-l').innerHTML = `<span>事件循环线程 × ${LOOPS}</span>` + Array(LOOPS).fill('<i class="bio-e"></i>').join('');
    const wait = Math.round(N * (1 - act));
    const rows = [
      ['BIO 线程数', N, N.toLocaleString('en-US'), 'hot'],
      ['epoll 线程数', LOOPS, String(LOOPS), ''],
      ['BIO 栈内存预留', N, mem(N), 'hot'],
      ['epoll 栈内存预留', LOOPS, mem(LOOPS), ''],
      ['BIO 中干等的线程', Math.max(wait, 1), wait.toLocaleString('en-US'), 'hot'],
    ];
    const top = Math.log10(NS[NS.length - 1]) + 0.3;
    $('bio-bars').innerHTML = rows.map(([l, v, t, c]) => `<div><span>${l}</span><i class="${c}" style="width:${Math.max(2, (Math.log10(v) + 0.3) / top * 100)}%"></i><b>${t}</b></div>`).join('') + '<p class="small" style="margin:0">条形为对数刻度</p>';
    $('bio-msg').textContent = MSG[ni];
  };
  ['bio-n', 'bio-act'].forEach(id => $(id).addEventListener('input', upd));
  upd();
});

// ---------------- d-diag ----------------
safe('d-diag', () => {
  const LAYERS = [
    ['DNS', 'dig · nslookup'],
    ['本机配置：IP、网关、路由', 'ip addr · ip route · ifconfig'],
    ['链路层：ARP / NDP、VLAN', 'arp -a · ip neigh'],
    ['网络层：路由、ICMP、MTU', 'ping · traceroute · mtr'],
    ['传输层：端口、握手、重传', 'nc · ss · tcpdump'],
    ['安全层：TLS / SSH 握手', 'openssl s_client · ssh -vvv'],
    ['应用层：协议格式、状态码', 'curl -v · 客户端日志'],
    ['业务层：处理慢、依赖失败', '日志 · 指标 · 链路追踪'],
  ];
  const E = [
    ['curl: (6) Could not resolve host: api.example.com', 0, [], 'DNS 解析失败：还没开始联网就停了',
      '域名换不成 IP，后面的 TCP、TLS 根本没有发生。常见原因：域名拼错；DNS 服务器连不上；内网域名在外网解析不到；hosts 或 resolv.conf 配错；记录刚改，旧缓存还没过期。',
      [['dig api.example.com', '看 status 是不是 NOERROR、ANSWER 里有没有 A 记录'], ['dig @1.1.1.1 api.example.com', '换一个公共解析器对比，区分是域名本身的问题还是本地 DNS 的问题'], ['cat /etc/resolv.conf', 'Linux 上看用的是哪个 DNS 服务器（macOS：scutil --dns）']]],
    ['connect: Network is unreachable', 1, [], '本机没有通往目标网络的路由',
      '内核查路由表时就发现无路可走，包根本没离开网卡。多半是没有默认网关、网卡没拿到 IP，或者 VPN 软件改乱了路由表。',
      [['ip addr', '网卡有没有 IP、状态是不是 UP（macOS：ifconfig）'], ['ip route', '有没有 default via … 这一条（macOS：netstat -rn）'], ['ip route get 203.0.113.80', '直接问内核：去这个地址走哪个接口、哪个网关']]],
    ['ping 192.168.1.20：Destination Host Unreachable', 2, [], '同网段的邻居找不到：ARP 没人应答',
      '目标和你在同一网段，本机要先用 ARP 问出它的 MAC，没人回答，帧就没法发。常见原因：目标关机或网线断了；两台机器其实不在同一个 VLAN；IP 配在了错误的网卡上。',
      [['ip neigh', '目标是不是显示 INCOMPLETE 或 FAILED（macOS：arp -a）'], ['sudo tcpdump -ni eth0 arp', '看 ARP 请求发出去没有、有没有人回']]],
    ['小包能通，传大文件、打开大页面就卡住', 3, [], '路径 MTU 黑洞：大包在半路被丢',
      '路径上某段链路的 MTU 比 1500 小（隧道、VPN、PPPoE 很常见）。大包本该触发 ICMP“需要分片”，让发送方把包改小，可这个 ICMP 被防火墙挡掉了。于是握手正常、小请求正常，一到大响应就卡死。',
      [['ping -M do -s 1472 203.0.113.80', 'Linux：禁止分片发 1500 字节的包，看能不能通（macOS：ping -D -s 1472）'], ['mtr 203.0.113.80', '持续测量每一跳的丢包和延迟']]],
    ['connect: Connection refused', 4, [], '包到了，对方说这个端口没人听',
      '目标主机收到了 SYN，但这个端口上没有进程在监听，于是回了 RST。这恰恰说明 DNS、路由、链路都是通的，问题在服务本身：没启动、崩了、端口写错，或者只监听了 127.0.0.1，外面的机器连不进来。',
      [['nc -vz 203.0.113.80 6379', '在客户端测这个端口'], ['sudo ss -lntp | grep 6379', '在服务器上看有没有进程在监听、监听的是 0.0.0.0 还是 127.0.0.1']]],
    ['connect: Connection timed out', 4, [3], 'SYN 石沉大海：多半被防火墙丢了',
      '客户端发出 SYN，隔 1 秒、2 秒、4 秒……重传了好几次，什么回应都没有，最后放弃。和 refused 不同，这里连 RST 都没有。常见原因：防火墙或云安全组静默丢包；目标 IP 根本不存在；中间路由断了。',
      [['nc -vz -w 3 203.0.113.80 3306', '加上超时，别傻等'], ['sudo tcpdump -ni any host 203.0.113.80 and port 3306', '客户端看 SYN 是否在重传；服务器上看 SYN 到底到没到'], ['traceroute -T -p 3306 203.0.113.80', 'Linux：用 TCP 包探测路径，比 ICMP 更接近真实流量']]],
    ['SSL certificate problem: unable to get local issuer certificate', 5, [], 'TLS 握手失败：证书链验不到信任根',
      'TCP 已经连上，卡在 TLS 握手的证书验证。最常见的是服务器只配了网站证书、没带中间证书；其次是自签名证书，或者公司代理替换了证书而本机不信任它的根证书。不要用 -k 跳过验证了事，那等于放弃了防中间人的保护。',
      [['openssl s_client -connect api.example.com:443 -servername api.example.com -showcerts', '看服务器发来了几张证书、链在哪一环断了'], ['curl -v https://api.example.com', '看握手进行到哪一步失败']]],
    ['WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!', 5, [], 'SSH 主机密钥变了',
      'SSH 发现这台服务器给出的主机密钥，和 known_hosts 里记下的不一样。可能是服务器重装或换了机器，也可能有人在中间冒充。先通过别的渠道确认新指纹，再删掉旧记录。',
      [['ssh -vvv user@server', '看握手细节和对方给出的指纹'], ['ssh-keygen -R server', '确认新指纹可信之后，删除 known_hosts 里的旧记录']]],
    ['HTTP/1.1 502 Bad Gateway', 6, [4], '网关拿不到后端的有效响应',
      '你到反向代理（Nginx、负载均衡）这一段没问题，是代理去找后端时失败了：后端进程挂了、端口配错、后端提前断开连接，或者回了代理看不懂的响应。要去看代理自己的错误日志，光看客户端看不出原因。',
      [['curl -v https://shop.example.com/cart', '看响应头里的 Server，确认是哪一层回的 502'], ['tail -f /var/log/nginx/error.log', '常见：connect() failed (111: Connection refused) while connecting to upstream']]],
    ['java.net.SocketTimeoutException: Read timed out', 7, [], '连接好好的，对方就是不回',
      'TCP 和 TLS 都成功了，请求也发出去了，只是在读超时之内没等到响应。这多半不是网络断了，而是服务端处理慢：线程池满、慢 SQL、下游依赖超时、长时间 GC。也可能是网络严重丢包、不停重传，用 ss 看一眼就能排除。',
      [['ss -tni dst 203.0.113.80', '看这条连接的 rtt 和 retrans，排除丢包'], ['curl -o /dev/null -s -w "connect=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer}\\n" https://api.example.com', '拆开计时：握手快、首字节慢，就是服务端处理慢'], ['jstack <pid>', '在服务端看业务线程是不是都卡在同一个地方']]],
  ];
  let cur = 4;
  $('dg-errs').innerHTML = E.map((e, j) => `<button class="b" data-j="${j}" aria-pressed="${j === cur}"><code>${esc(e[0])}</code></button>`).join('');
  const show = () => {
    const [msg, f, maybe, h, d, cmds] = E[cur];
    $('dg-chain').innerHTML = LAYERS.map(([n, t], j) => {
      const st = j === f ? 'bad' : maybe.includes(j) ? 'maybe' : j < f ? 'ok' : 'na';
      const lab = { bad: '问题在这层', maybe: '也可能在这', ok: '已确认没问题', na: '还没走到' }[st];
      return `<li class="${st}"><b>${j + 1}</b><span>${esc(n)}<small>${esc(t)}</small></span><em>${lab}</em></li>`;
    }).join('');
    $('dg-n').textContent = msg;
    $('dg-h').textContent = h;
    $('dg-d').textContent = d;
    $('dg-cmds').innerHTML = cmds.map(cmdRow).join('');
  };
  $('dg-errs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    cur = +b.dataset.j;
    [...$('dg-errs').children].forEach(x => x.setAttribute('aria-pressed', x === b));
    show();
  });
  copyBtn($('dg-cmds'));
  show();
});

// ---------------- d-cmds ----------------
safe('d-cmds', () => {
  const C = {
    mac: [['ifconfig', '网络接口和地址'], ['ipconfig getifaddr en0', 'Wi-Fi 接口的 IP（接口名因设备而异）'], ['netstat -rn', '路由表'], ['dig example.com', 'DNS 查询（nslookup example.com 也行）'], ['traceroute example.com', '路径追踪'], ['arp -a', '邻居缓存（IP ↔ MAC）'], ['netstat -an', 'TCP / UDP 连接和状态'], ['nc -vz example.com 443', '端口连通性'], ['curl -v https://example.com', 'HTTP 请求调试'], ['openssl s_client -connect example.com:443 -servername example.com', '观察 TLS 握手和证书']],
    linux: [['ip addr', '地址与接口（ip link 看链路状态）'], ['ip route', '路由表'], ['ip neigh', '邻居表'], ['ss -s', 'Socket 汇总统计'], ['ss -lntup', '正在监听的 TCP / UDP 端口'], ['ss -ant', '所有 TCP 连接和状态'], ['mtr example.com', '持续的路径追踪'], ['dig example.com', 'DNS 查询'], ['sudo tcpdump -i any port 443', '抓包（按端口过滤）'], ['sudo tcpdump -i any host 10.0.0.10', '抓包（按主机过滤）'], ['ethtool eth0', '网卡速率、双工、链路'], ['sudo ss -lntp', '哪个进程在监听哪个端口']],
  };
  const draw = o => { $('cm-list').innerHTML = C[o].map(cmdRow).join(''); };
  M.seg('cm-os', d => draw(d.o));
  copyBtn($('cm-list'));
  draw('mac');
});
}
