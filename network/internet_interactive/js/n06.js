// N06 应用层与网络服务协议：d-dns（DNS 解析）、d-http（HTTP 报文）、d-resp（RESP 编码器）
{
const { $, safe, svgSize, watch, visible, RM, fmt, esc, seg, range } = M;

M.term('pipeline', { n: 'Pipeline（管道化）', d: '客户端不等上一条命令的回复，一次连发多条命令，再一次性读回所有回复。节省的是来回等待的 RTT，服务器的执行时间并没有变少。', a: '去超市一次把清单上的东西全买齐，而不是买一样回家一趟。', m: 'N06' });
M.term('reqid', { n: '请求 ID', d: 'RPC 框架给每个请求编的唯一号码，响应里带回同一个号码。这样一条连接上可以同时有很多请求在途，回来的顺序乱了也能对上号。', a: '餐厅的取餐号：后点的先做好也不会拿错。', m: 'N06' });
M.term('rdp', { n: 'RDP（远程桌面协议）', d: '微软的远程桌面协议，传的是屏幕画面、键盘和鼠标事件，让你远程操作 Windows 的图形界面。默认端口 3389。', a: '把远处那台电脑的显示器和键盘“拉”到你面前。', m: 'N06' });
M.term('scp', { n: 'SCP', d: '借助 SSH 连接复制文件的命令（scp 文件 user@host:路径），简单直接，但不支持列目录、断点续传等操作，现在的 OpenSSH 内部也改用 SFTP 协议来实现它。', a: 'SSH 隧道里的“快递一件就走”。', m: 'N06' });
M.term('smb', { n: 'SMB / NFS', d: '网络文件共享协议：把另一台机器上的目录挂载过来，像本地磁盘一样读写。SMB 多见于 Windows 和 macOS 的共享文件夹，NFS 多见于 Linux 服务器之间。', a: '不是把文件寄过来，而是直接在你家开一扇通往别人书房的门。', m: 'N06' });
M.term('mime', { n: 'MIME', d: '邮件内容的编码规范：规定怎样在一封邮件里放多个部分（正文、附件、图片），以及怎样把中文、二进制文件编码成邮件能传的文本。HTTP 的 Content-Type 也沿用了 MIME 类型。', a: '给包裹里的每件物品贴上“这是什么、怎么拆”的标签。', m: 'N06' });

const enc = new TextEncoder();
const blen = s => enc.encode(s).length;
const CR = '<i class="n06-cr">\\r\\n</i>';

// ================= d-dns =================
safe('d-dns', () => {
  const svg = $('dns-svg'), fig = svg.parentElement;
  const NODES = {
    br: ['浏览器', '自带缓存'],
    os: ['操作系统', 'hosts + 缓存'],
    rs: ['递归解析器', '如 1.1.1.1'],
    root: ['根服务器', '管 “.”'],
    tld: ['.com 服务器', '顶级域'],
    auth: ['权威服务器', 'example.com'],
  };
  const IP = '203.0.113.10', TTL0 = 300;
  const COLD = [
    { at: 'br', h: '浏览器先翻自己的缓存', d: '最近访问过 www.example.com 吗？浏览器自己有一份短期 DNS 缓存。这是第一次访问，没有记录。', ms: 0 },
    { at: 'os', go: ['br', 'os'], lab: 'getaddrinfo()', h: '交给操作系统', d: '浏览器调用系统的解析函数。系统先看 /etc/hosts 文件（可以手工写死域名和 IP），再看系统 DNS 缓存，都没有。', ms: 1 },
    { at: 'rs', go: ['os', 'rs'], lab: 'A? www.example.com', h: '把问题交给递归解析器', d: '系统用 UDP 把问题发到解析器的 53 端口。这个解析器可以是家里的路由器、运营商的 DNS，或者 1.1.1.1、8.8.8.8。之后的跑腿全由它完成，这叫递归查询。', ms: 10 },
    { at: 'root', go: ['rs', 'root'], back: '去问 .com', h: '解析器问根服务器', d: '根服务器不知道 www.example.com 的地址，但它知道 .com 归哪些服务器管，于是回一个“转介”：去问 a.gtld-servers.net 它们。解析器这样一级级去问，叫迭代查询。', ms: 25, q: 1 },
    { at: 'tld', go: ['rs', 'tld'], back: '去问 a.iana-servers.net', h: '解析器问 .com 顶级域服务器', d: '.com 服务器也不存每个网站的 IP，只记着 example.com 的权威服务器是谁（NS 记录），于是再回一个转介。', ms: 30, q: 1 },
    { at: 'auth', go: ['rs', 'auth'], back: `A ${IP}`, h: '解析器问权威服务器，拿到答案', d: `example.com 的权威服务器存着真实记录：www.example.com 的 A 记录是 ${IP}，TTL ${TTL0} 秒，意思是这条答案可以缓存 ${TTL0} 秒。`, ms: 60, q: 1 },
    { at: 'br', ret: true, lab: IP, h: '答案一路送回，并被层层缓存', d: '解析器把答案交给操作系统，操作系统再交给浏览器，三处都按 TTL 缓存下来。浏览器拿到 IP，才能开始建立 TCP 连接。', ms: 10, done: 1 },
  ];
  const HOT = [
    { at: 'br', h: '换一台设备再访问', d: '假设是家里另一台手机（或浏览器缓存刚清空），它和刚才那台电脑用的是同一个递归解析器。浏览器缓存里没有。', ms: 0 },
    { at: 'os', go: ['br', 'os'], lab: 'getaddrinfo()', h: '操作系统缓存也没有', d: '这台设备的系统缓存同样是空的，只能去问解析器。', ms: 1 },
    { at: 'rs', go: ['os', 'rs'], lab: 'A? www.example.com', h: '解析器缓存命中', d: '解析器刚刚替别人查过这个域名，答案还在缓存里，而且没过期，直接回答，不再去问根、顶级域和权威服务器。', ms: 10, hit: 1 },
    { at: 'br', ret: true, lab: IP, h: '几毫秒就拿到了答案', d: '回给你的 TTL 是缓存里剩下的秒数，不是原始的 300。等它减到 0，解析器就把这条记录丢掉，下一次查询又要从根开始走一遍。', ms: 0, done: 1 },
  ];
  let mode = 'cold', cur = 0, timer = null, ttl = 0, resolved = false;
  const steps = () => (mode === 'hot' && ttl > 0 ? HOT : COLD);

  const geo = w => {
    const nw = Math.max(84, Math.min(160, w * 0.27)), nh = 48, H = 300;
    const c1 = 6, c3 = w - nw - 6, c2 = w / 2 - nw / 2;
    return { nw, nh, H, p: { br: [c1, 14], os: [c1, 128], rs: [c2, 128], root: [c3, 14], tld: [c3, 128], auth: [c3, 242] } };
  };
  const draw = () => {
    const [w] = svgSize(svg, 300);
    const g = geo(w), S = steps(), wide = w >= 560;
    const ctr = k => [g.p[k][0] + g.nw / 2, g.p[k][1] + g.nh / 2];
    // 从节点边缘出发的线段
    const edge = (a, b) => {
      const [ax, ay] = ctr(a), [bx, by] = ctr(b), dx = bx - ax, dy = by - ay;
      const cut = (dx2, dy2) => { const tx = dx2 ? (g.nw / 2 + 4) / Math.abs(dx2) : 1e9, ty = dy2 ? (g.nh / 2 + 4) / Math.abs(dy2) : 1e9; return Math.min(tx, ty); };
      const t = cut(dx, dy);
      return [ax + dx * t, ay + dy * t, bx - dx * t, by - dy * t];
    };
    let s = `<defs><marker id="dns-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" class="f-mute"/></marker><marker id="dns-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" class="f-red"/></marker></defs>`;
    const line = (a, b, on, back, lab, off) => {
      let [x1, y1, x2, y2] = back ? edge(b, a) : edge(a, b);
      const len = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / len * off, ny = (x2 - x1) / len * off;
      x1 += nx; y1 += ny; x2 += nx; y2 += ny;
      const cls = on ? 's-red' : 's-mute';
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" stroke-width="${on ? 2.5 : 1.5}" ${back ? 'stroke-dasharray="5 4"' : ''} marker-end="url(#${on ? 'dns-arr' : 'dns-ar'})"/>`;
      if (lab && on && wide) {
        const mx = (x1 + x2) / 2 + nx * 1.6, my = (y1 + y2) / 2 + ny * 1.6 + 4;
        s += `<text x="${mx}" y="${my}" text-anchor="middle" class="halo tr tb">${esc(lab)}</text>`;
      }
    };
    S.forEach((st, i) => {
      if (i > cur) return;
      const on = i === cur;
      if (st.go) {
        line(st.go[0], st.go[1], on, false, st.lab, st.back ? -7 : 0);
        if (st.back) line(st.go[0], st.go[1], on, true, st.back, 7);
      }
      if (st.ret) { line('rs', 'os', on, false, st.lab, 0); line('os', 'br', on, false, '', 0); }
    });
    const cached = { br: resolved && mode === 'cold' && cur === S.length - 1, os: resolved && mode === 'cold' && cur === S.length - 1, rs: ttl > 0 && (mode === 'hot' || cur === S.length - 1) };
    Object.entries(NODES).forEach(([k, [t1, t2]]) => {
      const [x, y] = g.p[k], at = S[cur].at === k || (S[cur].go && S[cur].go[1] === k && !S[cur].ret);
      const hit = k === 'rs' && S[cur].hit;
      s += `<rect x="${x}" y="${y}" width="${g.nw}" height="${g.nh}" class="${at ? (hit ? 'f-red s-red' : 'f-ink s-ink') : 'f-card s-ink'}" stroke-width="1.5"/>`;
      s += `<text x="${x + g.nw / 2}" y="${y + 20}" text-anchor="middle" class="tb ${at ? 'tw' : ''}"${at ? ' style="fill:var(--bg)"' : ''}>${t1}</text>`;
      s += `<text x="${x + g.nw / 2}" y="${y + 38}" text-anchor="middle" class="tm"${at ? ' style="fill:var(--bg)"' : ''}>${t2}</text>`;
      if (cached[k]) s += `<text x="${x + g.nw / 2}" y="${y + g.nh + 16}" text-anchor="middle" class="ts tb">已缓存 ${k === 'rs' ? 'TTL ' + ttl : ''}</text>`;
    });
    svg.innerHTML = s;
  };
  const ui = () => {
    const S = steps(), st = S[cur];
    if (st.done) { if (mode === 'cold') { if (!resolved || ttl <= 0) ttl = TTL0; resolved = true; } }
    $('dns-n').textContent = `${mode === 'cold' || ttl <= 0 ? '第一次查询（缓存全空）' : '第二次查询（解析器缓存还在）'} · 第 ${cur + 1} / ${S.length} 步`;
    $('dns-h').textContent = st.h;
    $('dns-d').textContent = st.d;
    let q = 0, ms = 0;
    S.slice(0, cur + 1).forEach(x => { q += x.q || 0; ms += x.ms; });
    $('dns-q').textContent = q;
    $('dns-ms').textContent = ms + ' ms';
    $('dns-ttl').textContent = ttl > 0 ? ttl + ' 秒' : (resolved ? '已过期' : '—');
    $('dns-prev').disabled = cur === 0;
    $('dns-next').textContent = cur === S.length - 1 ? '从头再来' : '下一步';
    const total = S.reduce((a, x) => a + x.ms, 0), show = cur === S.length - 1;
    const t = mode === 'hot' && ttl > 0 ? ttl : TTL0;
    $('dns-dig').innerHTML = show
      ? `<span class="c">$ dig www.example.com</span>\n\n<span class="c">;; QUESTION SECTION:</span>\n;www.example.com.        IN  A\n\n<span class="c">;; ANSWER SECTION:</span>\n<span class="r">www.example.com.  ${t}  IN  A  ${IP}</span>\n\n<span class="c">;; Query time: ${total} msec\n;; SERVER: 192.168.1.1#53(UDP)</span>`
      : '<span class="c">$ dig www.example.com\n（走完最后一步后显示结果）</span>';
    draw();
  };
  const stop = () => { clearInterval(timer); timer = null; $('dns-play').setAttribute('aria-pressed', 'false'); $('dns-play').textContent = '自动播放'; };
  const go = i => { const n = steps().length; cur = ((i % n) + n) % n; ui(); };
  $('dns-next').addEventListener('click', () => { stop(); go(cur === steps().length - 1 ? 0 : cur + 1); });
  $('dns-prev').addEventListener('click', () => { stop(); go(cur - 1); });
  $('dns-play').addEventListener('click', () => {
    if (timer) return stop();
    if (RM()) { cur = steps().length - 1; ui(); return; }
    $('dns-play').setAttribute('aria-pressed', 'true'); $('dns-play').textContent = '暂停';
    if (cur === steps().length - 1) go(0);
    timer = setInterval(() => { if (cur >= steps().length - 1) return stop(); go(cur + 1); }, 1700);
  });
  $('dns-ff').addEventListener('click', () => {
    if (ttl > 0) { ttl = Math.max(0, ttl - 60); if (ttl === 0 && mode === 'hot') cur = 0; }
    ui();
  });
  seg('dns-mode', d => {
    stop(); mode = d.m; cur = 0;
    if (mode === 'hot' && !resolved) { resolved = true; ttl = TTL0; }
    ui();
  });
  // TTL 每秒减 1（只在可见时）
  let vis = false;
  visible(fig, v => { vis = v; });
  setInterval(() => {
    if (!vis || ttl <= 0) return;
    ttl--;
    if (ttl === 0 && mode === 'hot') { cur = 0; }
    ui();
  }, 1000);
  watch(fig, draw);
  ui();

  // 记录类型
  const REC = {
    A: ['www.example.com.     300  IN  A      203.0.113.10', '域名 → IPv4 地址。浏览器、curl 最常查的就是它。'],
    AAAA: ['www.example.com.     300  IN  AAAA   2001:db8::10', '域名 → IPv6 地址。名字来自 IPv6 地址是 IPv4 的四倍长。'],
    CNAME: ['static.example.com.  600  IN  CNAME  example.cdn.example.net.', '别名：这个名字其实是另一个名字，要接着去查它指向的那个。网站接入 CDN 时最常这样配。'],
    MX: ['example.com.         3600 IN  MX     10 mail.example.com.', '发往 @example.com 的邮件交给哪台服务器。前面的数字是优先级，越小越优先。'],
    NS: ['example.com.         86400 IN NS     a.iana-servers.net.', '这个域名由哪些权威服务器负责。上一级（.com）就是靠 NS 记录给解析器“指路”的。'],
    TXT: ['example.com.         3600 IN  TXT    "v=spf1 -all"', '任意文本。常用来证明你拥有这个域名（申请证书、接入第三方服务），或者声明反垃圾邮件策略（SPF）。'],
  };
  const rec = r => { $('dns-rec').textContent = REC[r][0]; $('dns-rd').textContent = REC[r][1]; };
  seg('dns-rt', d => rec(d.r));
  rec('A');
});

// ================= d-http =================
safe('d-http', () => {
  const SC = {
    get: {
      req: ['GET /index.html HTTP/1.1', 'Host: www.example.com', 'User-Agent: curl/8.7.1', 'Accept: text/html', 'Connection: keep-alive'], rb: '',
      st: '200 OK', rh: ['Content-Type: text/html; charset=utf-8', 'Cache-Control: max-age=60', 'ETag: "a1b2c3"'], body: '<!doctype html><title>Hi</title><p>欢迎来到 example</p>',
      why: '最普通的一次访问：GET 取资源，200 表示成功。ETag 是这个版本内容的“指纹”，下次可以拿它来问“变了没有”。',
    },
    post: {
      req: ['POST /api/users HTTP/1.1', 'Host: api.example.com', 'Content-Type: application/json', 'Authorization: Bearer demo-token'], rb: '{"name":"Tom","age":18}',
      st: '201 Created', rh: ['Content-Type: application/json', 'Location: /api/users/42'], body: '{"id":42,"name":"Tom"}',
      why: 'POST 带正文提交数据，所以请求也要写 Content-Length。201 表示“新建成功”，Location 告诉你新资源在哪里。注意 POST 不是幂等的：超时后盲目重试，可能建出两个用户。（Bearer 后面是示例令牌。）',
    },
    nm: {
      req: ['GET /logo.png HTTP/1.1', 'Host: www.example.com', 'If-None-Match: "a1b2c3"'], rb: '',
      st: '304 Not Modified', rh: ['ETag: "a1b2c3"', 'Cache-Control: max-age=60'], body: '',
      why: '协商缓存：浏览器带上上次拿到的 ETag 问“还是这个版本吗？”，服务器回 304 而且不带正文，浏览器直接用本地缓存。省掉的是正文的传输，往返一次 RTT 还是要花的。',
    },
    redir: {
      req: ['GET / HTTP/1.1', 'Host: example.com'], rb: '',
      st: '301 Moved Permanently', rh: ['Location: https://www.example.com/'], body: '',
      why: '3xx 重定向：服务器说“去 Location 那里找”。常见用途是把 http 跳到 https、把裸域名跳到 www。每跳一次就多一个完整的往返，可能还要再查一次 DNS、再建一次连接。',
    },
    nf: {
      req: ['GET /nope HTTP/1.1', 'Host: www.example.com'], rb: '',
      st: '404 Not Found', rh: ['Content-Type: text/plain; charset=utf-8'], body: '页面不存在',
      why: '4xx 表示请求本身有问题：路径写错（404）、没登录（401）、没权限（403）、参数不对（400）。网络、TCP、TLS 都是好的，问题出在应用语义这一层。',
    },
    bad: {
      req: ['GET /api/orders HTTP/1.1', 'Host: shop.example.com'], rb: '',
      st: '502 Bad Gateway', rh: ['Server: nginx', 'Content-Type: text/html'], body: '<h1>502 Bad Gateway</h1>',
      why: '502 是网关（Nginx 这类反向代理）说的：“我连不上后面的服务，或者它回了一个我看不懂的响应。”所以你到 Nginx 的这段链路是通的，该去查 Nginx 后面的应用：进程挂了、端口不对，或者被重启了。504 则是等后端等到超时了。',
    },
  };
  let sc = 'get', crlf = false, ver = '1';
  const reqText = s => {
    const L = s.req.slice();
    if (s.rb) L.splice(L.length, 0, 'Content-Length: ' + blen(s.rb));
    return { lines: L, body: s.rb };
  };
  const resText = s => {
    const L = ['HTTP/1.1 ' + s.st, ...s.rh];
    if (!s.st.startsWith('304')) L.splice(1, 0, 'Content-Length: ' + blen(s.body));
    return { lines: L, body: s.body };
  };
  const render = ({ lines, body }) => {
    const e = crlf ? CR : '';
    const out = lines.map((l, i) => {
      if (i === 0) return `<span class="r">${esc(l)}</span>${e}`;
      const k = l.indexOf(':');
      const cl = /^Content-Length/i.test(l) ? ' n06-cl' : '';
      return `<span class="s${cl}">${esc(l.slice(0, k))}</span>${esc(l.slice(k))}${e}`;
    });
    out.push(`<span class="n06-blank">${crlf ? CR : ''}<i>空行：头部到此结束</i></span>`);
    if (body) out.push(`<span class="n06-body">${esc(body)}</span>`);
    return out.join('\n');
  };
  const bytes = ({ lines, body }) => blen(lines.join('\r\n') + '\r\n\r\n' + body);
  const frames = () => {
    const s = SC[sc], rq = reqText(s), hb = blen(rq.lines.join('\r\n')), hc = Math.round(hb * 0.35);
    const bb = blen(rq.body);
    if (ver === '1') return [`<span class="la">请求行 + 头部<small>${hb} 字节文本</small></span>`, `<span class="ls">空行<small>2 字节</small></span>`, bb ? `<span class="la">正文<small>${bb} 字节</small></span>` : ''].join('');
    if (ver === '2') return [`<span class="lt">帧头<small>9 B · HEADERS · 流 1</small></span>`, `<span class="la">HPACK 压缩的头部<small>约 ${hc} 字节</small></span>`, bb ? `<span class="lt">帧头<small>9 B · DATA · 流 1</small></span><span class="la">正文<small>${bb} 字节</small></span>` : '', `<span class="lt dim">帧头<small>流 3 的帧</small></span>`].join('');
    return [`<span class="ln">UDP + QUIC 包头<small>加密包号</small></span>`, `<span class="lt">STREAM 帧<small>流 0</small></span>`, `<span class="la">HEADERS（QPACK）<small>约 ${hc} 字节</small></span>`, bb ? `<span class="la">DATA<small>${bb} 字节</small></span>` : ''].join('');
  };
  const VD = {
    1: 'HTTP/1.1：人眼可读的文本。持久连接（keep-alive）让一条 TCP 连接能连续发多个请求，但同一时刻只能有一个请求在等响应，后面的要排队。',
    2: 'HTTP/2：语义不变（还是方法、路径、头部、状态码），但编码成二进制帧，每帧带流编号。一条连接上很多请求的帧可以交错着发（多路复用），头部还会被压缩。代价是底层 TCP 一旦丢包，所有流都得等。',
    3: 'HTTP/3：帧装进 QUIC 的流里，跑在 UDP 上。每个流各自保证顺序，一个流丢包不会卡住别的流，TLS 1.3 也集成在 QUIC 握手里。WebSocket 则走另一条路：先用一个 HTTP 请求“升级”，之后同一条连接变成双向随时收发的消息通道。',
  };
  const ui = () => {
    const s = SC[sc], rq = reqText(s), rs = resText(s);
    $('http-req').innerHTML = render(rq);
    $('http-res').innerHTML = render(rs);
    $('http-rq-n').textContent = bytes(rq) + ' 字节';
    $('http-rs-n').textContent = bytes(rs) + ' 字节';
    const code = s.st.slice(0, 3);
    $('http-code').textContent = code;
    $('http-cls').textContent = { 2: '2xx 成功', 3: '3xx 重定向 / 缓存', 4: '4xx 客户端的问题', 5: '5xx 服务端的问题' }[code[0]];
    $('http-code').parentElement.classList.toggle('hot', code[0] >= '4');
    $('http-len').textContent = s.st.startsWith('304') ? '0（无正文）' : blen(s.body);
    $('http-why').textContent = s.why;
    $('http-frames').innerHTML = frames();
    $('http-vd').textContent = VD[ver];
  };
  seg('http-sc', d => { sc = d.s; ui(); });
  seg('http-ver', d => { ver = d.v; ui(); });
  $('http-crlf').addEventListener('click', e => { crlf = !crlf; e.currentTarget.setAttribute('aria-pressed', crlf); ui(); });
  ui();
});

// ================= d-resp =================
safe('d-resp', () => {
  let store = new Map();
  const parse = s => { const out = []; s.replace(/"([^"]*)"|'([^']*)'|(\S+)/g, (m, a, b, c) => { out.push(a ?? b ?? c); return m; }); return out; };
  // 编码成带标注的片段：[类型, 文本]
  const R = {
    simple: s => [['p', '+'], ['v', s], ['e']],
    err: s => [['p', '-'], ['v', s], ['e']],
    int: n => [['p', ':'], ['v', String(n)], ['e']],
    bulk: s => s == null ? [['p', '$'], ['n', '-1'], ['e']] : [['p', '$'], ['n', String(blen(s))], ['e'], ['v', s], ['e']],
    arr: a => [['p', '*'], ['n', String(a.length)], ['e'], ...a.flatMap(x => R.bulk(x))],
  };
  const exec = args => {
    if (!args.length) return { r: R.err('ERR empty command'), t: '' };
    const c = args[0].toUpperCase(), a = args.slice(1);
    const wrong = () => ({ r: R.err(`ERR wrong number of arguments for '${args[0].toLowerCase()}' command`), t: 'err' });
    const isList = k => Array.isArray(store.get(k));
    switch (c) {
      case 'PING': return { r: a.length ? R.bulk(a[0]) : R.simple('PONG'), t: a.length ? 'bulk' : 'simple' };
      case 'ECHO': return a.length === 1 ? { r: R.bulk(a[0]), t: 'bulk' } : wrong();
      case 'SET': if (a.length < 2) return wrong(); store.set(a[0], a[1]); return { r: R.simple('OK'), t: 'simple' };
      case 'GET': {
        if (a.length !== 1) return wrong();
        if (isList(a[0])) return { r: R.err('WRONGTYPE Operation against a key holding the wrong kind of value'), t: 'err' };
        const v = store.get(a[0]); return { r: R.bulk(v ?? null), t: v == null ? 'nil' : 'bulk' };
      }
      case 'DEL': case 'EXISTS': {
        if (!a.length) return wrong();
        let n = 0; a.forEach(k => { if (store.has(k)) { n++; if (c === 'DEL') store.delete(k); } });
        return { r: R.int(n), t: 'int' };
      }
      case 'INCR': {
        if (a.length !== 1) return wrong();
        const v = store.get(a[0]) ?? '0';
        if (Array.isArray(v) || !/^-?\d+$/.test(v)) return { r: R.err('ERR value is not an integer or out of range'), t: 'err' };
        const n = BigInt(v) + 1n; store.set(a[0], String(n)); return { r: R.int(n), t: 'int' };
      }
      case 'RPUSH': case 'LPUSH': {
        if (a.length < 2) return wrong();
        const k = a[0]; if (store.has(k) && !isList(k)) return { r: R.err('WRONGTYPE Operation against a key holding the wrong kind of value'), t: 'err' };
        const L = store.get(k) || []; a.slice(1).forEach(x => c === 'RPUSH' ? L.push(x) : L.unshift(x)); store.set(k, L);
        return { r: R.int(L.length), t: 'int' };
      }
      case 'LRANGE': {
        if (a.length !== 3) return wrong();
        const L = isList(a[0]) ? store.get(a[0]) : [];
        let s = +a[1], e = +a[2]; if (s < 0) s += L.length; if (e < 0) e += L.length;
        return { r: R.arr(L.slice(Math.max(0, s), e + 1)), t: 'arr' };
      }
      case 'KEYS': {
        if (a.length !== 1) return wrong();
        const re = new RegExp('^' + a[0].replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
        return { r: R.arr([...store.keys()].filter(k => re.test(k))), t: 'arr' };
      }
      default: return { r: R.err(`ERR unknown command '${args[0]}'`), t: 'err' };
    }
  };
  const show = parts => parts.map(([k, v]) => k === 'e' ? CR + '\n' : `<span class="n06-${k}">${esc(v)}</span>`).join('');
  const raw = parts => parts.map(([k, v]) => k === 'e' ? '\r\n' : v).join('');
  const TY = {
    simple: '<b>+ 简单字符串</b>：一行状态文本，读到 \\r\\n 就结束。SET 成功回 +OK。',
    bulk: '<b>$ 定长字符串</b>：先给出字节数，再给内容。因为长度事先说好了，内容里就算含有 \\r\\n 或二进制数据也不会被误判成结尾。',
    nil: '<b>$-1 空值</b>：长度写 -1，表示 key 不存在，Java 客户端会把它变成 null。',
    int: '<b>: 整数</b>：计数类命令（INCR、DEL、EXISTS、RPUSH）用它回答。',
    arr: '<b>* 数组</b>：先给元素个数，后面紧跟每个元素各自的编码。客户端发出的命令本身也是一个“定长字符串数组”。',
    err: '<b>- 错误</b>：以 - 开头的一行，客户端库会把它抛成异常（Jedis 里是 JedisDataException）。注意这是应用层的错误：TCP 连接本身完全正常。',
  };
  const storeUI = () => {
    $('resp-store').innerHTML = store.size ? [...store].map(([k, v]) => `<span><code>${esc(k)}</code> = <code>${esc(Array.isArray(v) ? '[' + v.join(', ') + ']' : v)}</code></span>`).join('') : '<span class="small">空。试试 SET 一个值。</span>';
  };
  const run = () => {
    const args = parse($('resp-in').value.trim());
    const q = R.arr(args), { r, t } = exec(args);
    $('resp-q').innerHTML = show(q); $('resp-qn').textContent = blen(raw(q)) + ' 字节';
    $('resp-a').innerHTML = show(r); $('resp-an').textContent = blen(raw(r)) + ' 字节';
    $('resp-ty').innerHTML = TY[t] || '';
    storeUI();
  };
  const PRE = ['SET user:1 Tom', 'GET user:1', 'SET name 汤姆', 'INCR visits', 'RPUSH list a b c', 'LRANGE list 0 -1', 'GET nokey', 'HELLO world'];
  $('resp-pre').innerHTML = PRE.map(p => `<button class="b" type="button" data-c="${esc(p)}">${esc(p)}</button>`).join('');
  $('resp-pre').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('resp-in').value = b.dataset.c; run(); });
  $('resp-f').addEventListener('submit', e => { e.preventDefault(); run(); });
  $('resp-clr').addEventListener('click', () => { store = new Map(); run(); });
  run();

  // Pipeline 对比
  const SV = 0.05;
  const pipe = () => {
    const n = +$('resp-n').value, rtt = +$('resp-rtt').value;
    const one = n * (rtt + SV), pl = rtt + n * SV, mx = Math.max(one, pl);
    $('resp-bars').innerHTML = [['逐条发送', one, true], ['Pipeline', pl, false]].map(([l, v, hot]) =>
      `<div><span>${l}</span><i class="${hot ? 'hot' : ''}" style="width:${Math.max(0.5, v / mx * 100)}%"></i><b>${fmt(v, 1)} ms</b></div>`).join('');
    $('resp-calc').textContent = `逐条：${n} × (${rtt} + ${SV}) ms；Pipeline：${rtt} + ${n} × ${SV} ms，快了约 ${fmt(one / pl, 1)} 倍。`;
  };
  range('resp-n', (v, o) => { o.textContent = v + ' 条'; pipe(); })();
  range('resp-rtt', (v, o) => { o.textContent = v + ' ms'; pipe(); })();
});
}
