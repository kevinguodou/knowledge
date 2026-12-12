// N05 传输层与端到端通信：d-hs（TCP 一生）、d-arq（滑动窗口与重传）、d-cwnd（拥塞控制）、d-stream（粘包）、d-hol（队头阻塞与 QUIC）
{
const { $, safe, svgSize, watch, visible, RM, fmt, esc, clamp, seg, range } = M;

M.term('ephemeral', { n: '临时端口', d: '客户端发起连接时，操作系统自动分配的源端口，用完即还（Linux 默认范围 32768–60999）。服务端端口是固定的“门牌号”，客户端端口只是临时的“回信地址”。', a: '寄信时随手写的回信信箱号。', m: 'N05' });
M.term('isn', { n: '初始序列号（ISN）', d: 'TCP 连接建立时双方各自随机选的起始编号，之后发送的字节从它往后编号。随机选取是为了防止旧连接的报文被误认，也让攻击者难以伪造报文。', a: '每本新账簿从一个随机页码开始编，别人猜不到。', m: 'N05' });
M.term('halfclose', { n: '半关闭', d: 'TCP 两个方向可以分别关闭：一方发了 FIN 表示“我不再发了”，但仍然可以继续接收对方的数据，直到对方也发 FIN。', a: '电话里你说“我说完了”，但还在听对方讲。', m: 'N05' });
M.term('rto', { n: 'RTO（重传超时时间）', d: 'TCP 发出数据后等待确认的最长时间，超过就重传。它根据实测的 RTT 及其波动动态计算，每次超时后还会加倍。', a: '寄出挂号信后最多等几天，再不来回执就补寄。', m: 'N05' });
M.term('zerowin', { n: '零窗口', d: '接收方通告的接收窗口为 0，表示缓冲区满了、应用还没来得及读。发送方必须暂停，并定时发小探测包询问窗口是否重新打开。', a: '仓库满了，对方说“先别送”，你隔一会儿打电话问一声。', m: 'N05' });
M.term('ssthresh', { n: '慢启动阈值（ssthresh）', d: 'TCP 拥塞控制里的分界线：cwnd 小于它时按慢启动翻倍增长，达到它以后改为每个 RTT 只加 1。每次发生丢包，它会被设为当时窗口的一半。', a: '“上次在 60 迈时堵车了，这次开到 30 迈就开始小心加速。”', m: 'N05' });
M.term('fastrec', { n: '快速恢复', d: '收到 3 个重复 ACK 说明后面的数据还在陆续到达，网络只是轻微拥塞，所以 TCP 不把窗口打回 1，而是减半后继续发送。', a: '路上有点堵就减速一半，而不是停车重新起步。', m: 'N05' });
M.term('bbr', { n: 'BBR', d: 'Google 提出的拥塞控制算法。它不把丢包当作拥塞信号，而是持续测量瓶颈带宽和最小 RTT，按“带宽 × 延迟”来控制发送速率，在有随机丢包的长距离链路上表现更好。', a: '不等撞车才刹车，而是看着测速表和路况开车。', m: 'N05' });
M.term('framing', { n: '分帧（Framing）', d: '在连续的字节流里标出“一条消息从哪里开始、到哪里结束”的规则。常见做法：固定长度、分隔符（如换行）、长度前缀。TCP 不管这件事，必须由应用层协议自己定义。', a: '在一长串没有标点的文字里约定怎么断句。', m: 'N05' });
M.term('zerortt', { n: '0-RTT', d: '客户端曾经连过这台服务器，保存了上次协商出的密钥材料，再次连接时第一个包就带上加密的请求，不用等握手完成。TLS 1.3 和 QUIC 都支持；这部分数据可能被重放，只适合幂等请求。', a: '老顾客进门直接说“老样子”，不用重新点单。', m: 'N05' });
M.term('backoff', { n: '指数退避', d: '每次失败后，下一次重试前等待的时间翻倍（1、2、4、8 秒……），通常再加一点随机抖动。避免大家同时、频繁地重试，把本来就有问题的系统压垮。', a: '打电话占线，隔 1 分钟、2 分钟、4 分钟再打，而不是一直狂拨。', m: 'N05' });

// ============ d-hs：TCP 连接的一生 ============
safe('d-hs', () => {
  const svg = $('hs-svg'), fig = svg.parentElement;
  const SSN = { CLOSED: '', LISTEN: 'LISTEN', SYN_SENT: 'SYN-SENT', SYN_RCVD: 'SYN-RECV', ESTABLISHED: 'ESTAB', FIN_WAIT_1: 'FIN-WAIT-1', FIN_WAIT_2: 'FIN-WAIT-2', CLOSE_WAIT: 'CLOSE-WAIT', LAST_ACK: 'LAST-ACK', TIME_WAIT: 'TIME-WAIT' };
  const CA = '192.168.1.10:52344', SA = '10.0.0.5:8080';
  // m: c 客户端发 / s 服务端发 / w 等待 / e 结局；f 标志；q 序号；x 丢失；t 时间；cs、ss 之后的状态
  const SC = {
    ok: { listen: true, steps: [
      { cs: 'CLOSED', ss: 'LISTEN', h: '服务端先 listen，客户端还没动', d: '服务端程序调用 bind() 和 listen()（Java 里一句 new ServerSocket(8080)），内核把 8080 端口标成 LISTEN，等人来连。客户端此时还是 CLOSED。' },
      { m: 'c', f: 'SYN', q: 'seq=1000', cs: 'SYN_SENT', h: '第一次握手：客户端发 SYN', d: '客户端调用 connect()，内核发出 SYN 报文，带上自己随机选的初始序号 1000，意思是「我想建立连接，我的字节从 1000 开始编号」。' },
      { m: 's', f: 'SYN+ACK', q: 'seq=5000 ack=1001', ss: 'SYN_RCVD', h: '第二次握手：服务端回 SYN+ACK', d: '一个报文做两件事：确认号 1001 表示「你的 1000 号收到了，下一个请从 1001 发」；SYN 带上服务端自己的初始序号 5000。SYN 本身也占一个序号。' },
      { m: 'c', f: 'ACK', q: 'seq=1001 ack=5001', cs: 'ESTABLISHED', ss: 'ESTABLISHED', h: '第三次握手：客户端回 ACK，连接建立', d: '现在双方都确认了「我发的你收得到、你发的我也收得到」，connect() 返回。服务端内核把连接放进全连接队列，应用调用 accept() 才取出它。只握两次不够：服务端无法确认客户端收到了自己的 SYN，网络里迟到的旧 SYN 也可能误建连接。' },
      { m: 'c', f: 'PSH+ACK · 100 字节', q: 'seq=1001 ack=5001', h: '客户端发送 100 字节的请求', d: '应用 write() 了 100 字节，比如一个 HTTP 请求。seq=1001 是这段数据第一个字节的编号，它覆盖 1001 到 1100。' },
      { m: 's', f: 'PSH+ACK · 200 字节', q: 'seq=5001 ack=1101', h: '服务端回 200 字节响应，顺带确认', d: '确认号 1101 = 1001 + 100，意思是「1101 之前的字节全收到了」。确认不必单独发，可以搭在数据报文上「捎带」过去。' },
      { m: 'c', f: 'ACK', q: 'seq=1101 ack=5201', h: '客户端确认收到响应', d: '5001 + 200 = 5201。如果还有请求要发，这条连接可以继续用（长连接），不必重新握手。' },
      { m: 'c', f: 'FIN+ACK', q: 'seq=1101 ack=5201', cs: 'FIN_WAIT_1', h: '第一次挥手：客户端 close()，发 FIN', d: '客户端说「我这边没有数据要发了」。FIN 和 SYN 一样占一个序号。主动关闭的一方进入 FIN_WAIT_1。' },
      { m: 's', f: 'ACK', q: 'seq=5201 ack=1102', cs: 'FIN_WAIT_2', ss: 'CLOSE_WAIT', h: '第二次挥手：服务端内核先确认', d: '服务端内核立即确认，并通知应用「对方关了」（read() 返回 -1）。现在是半关闭：客户端不能再发，服务端还能继续发。服务端停在 CLOSE_WAIT，直到应用调用 close()。' },
      { m: 's', f: 'FIN+ACK', q: 'seq=5201 ack=1102', ss: 'LAST_ACK', h: '第三次挥手：服务端应用 close()，发 FIN', d: '服务端也发完了，发出自己的 FIN，进入 LAST_ACK 等最后一个确认。要是应用一直不调用 close()，连接就永远卡在 CLOSE_WAIT。' },
      { m: 'c', f: 'ACK', q: 'seq=1102 ack=5202', cs: 'TIME_WAIT', ss: 'CLOSED', h: '第四次挥手：客户端确认，进入 TIME_WAIT', d: '服务端收到 ACK，彻底关闭。客户端还得再等一会儿：万一这个 ACK 丢了，服务端会重发 FIN，客户端要还在场才能再回一次。' },
      { m: 'w', cs: 'CLOSED', h: '等满 2×MSL，客户端才真正关闭', d: 'TIME_WAIT 要等两倍的报文最大生存时间（Linux 固定 60 秒），确保这条连接的旧报文在网络里全部消失，不会混进以后用同样四元组建立的新连接。只有主动关闭的一方才有 TIME_WAIT。' },
    ] },
    rst: { listen: false, steps: [
      { cs: 'CLOSED', ss: 'CLOSED', h: '服务端 8080 端口没有程序在监听', d: '服务进程可能没启动、已经崩溃，或者端口配错了；也可能它只监听了 127.0.0.1，外面的机器连不进来。' },
      { m: 'c', f: 'SYN', q: 'seq=1000', cs: 'SYN_SENT', h: '客户端照常发 SYN', d: '包顺利穿过网络到达了服务器，说明 IP 层和路由都是通的。' },
      { m: 's', f: 'RST+ACK', q: 'seq=0 ack=1001', cs: 'CLOSED', h: '服务器内核直接回 RST', d: '内核发现这个端口没有监听者，立刻回复 RST（重置），意思是「这里没人，别连了」。客户端大约一个 RTT 就失败。', err: 'java.net.ConnectException: Connection refused\ncurl: (7) Failed to connect to 10.0.0.5 port 8080: Connection refused' },
      { m: 'e', lbl: '✕ Connection refused：约 1 个 RTT 就失败', h: '排查：先看端口有没有人在听', d: '在服务器上运行 ss -lntp | grep 8080。没有输出，说明服务没起来或端口不对；看到的是 127.0.0.1:8080，说明只接受本机连接，要改成监听 0.0.0.0。也有防火墙会配置成主动回 RST 来拒绝连接。', err: 'java.net.ConnectException: Connection refused\ncurl: (7) Failed to connect to 10.0.0.5 port 8080: Connection refused' },
    ] },
    drop: { listen: true, fw: true, steps: [
      { cs: 'CLOSED', ss: 'LISTEN', h: '服务端在监听，但中间有防火墙', d: '服务端程序没问题，可路上的防火墙或云上的安全组没有放行 8080 端口，而且它的策略是「直接丢弃」，不回任何报错。' },
      { m: 'c', f: 'SYN', q: 'seq=1000', x: 1, t: '0 s', cs: 'SYN_SENT', h: 'SYN 发出，被防火墙悄悄丢掉', d: '客户端什么回应也收不到。它分不清是包丢了还是对方慢，只能等。' },
      { m: 'c', f: 'SYN（重传）', q: 'seq=1000', x: 1, t: '1 s', h: '等 1 秒，重传 SYN', d: '初始重传超时约 1 秒。重传的还是同一个 SYN，序号不变。' },
      { m: 'c', f: 'SYN（重传）', q: 'seq=1000', x: 1, t: '3 s', h: '再等 2 秒，又重传', d: '每次等待的时间翻倍：1、2、4、8 秒……这叫指数退避，避免在网络已经出问题时继续加重负担。' },
      { m: 'c', f: 'SYN（重传）', q: 'seq=1000', x: 1, t: '7 s', h: '再等 4 秒……', d: 'Linux 默认最多重传 6 次（net.ipv4.tcp_syn_retries），从第一次发出算起约 127 秒才放弃。' },
      { m: 'e', lbl: '✕ Connection timed out：干等约 127 秒', t: '127 s', cs: 'CLOSED', h: '放弃：连接超时', d: '和 Connection refused 不同，超时意味着完全没有回音：可能被防火墙丢弃、路由不通、目标主机不存在或已关机。所以 Java 里一定要设置 connectTimeout（比如 3 秒），别让线程傻等两分钟。', err: 'java.net.SocketTimeoutException: connect timed out\ncurl: (28) Failed to connect to 10.0.0.5 port 8080: Connection timed out' },
    ] },
  };
  let sc = 'ok', i = 0, timer = null;

  // 截至第 k 步的双方状态
  const stAt = k => {
    let cs = 'CLOSED', ss = 'CLOSED';
    SC[sc].steps.slice(0, k + 1).forEach(s => { if (s.cs) cs = s.cs; if (s.ss) ss = s.ss; });
    return [cs, ss];
  };
  const arrow = (x1, y1, x2, y2, c, dash) => {
    const a = Math.atan2(y2 - y1, x2 - x1), L = 9, sp = 0.45;
    const p = [[x2, y2], [x2 - L * Math.cos(a - sp), y2 - L * Math.sin(a - sp)], [x2 - L * Math.cos(a + sp), y2 - L * Math.sin(a + sp)]];
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="s-${c}" stroke-width="2"${dash ? ' stroke-dasharray="6 4"' : ''}/>` +
      (dash ? '' : `<polygon points="${p.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ')}" class="f-${c}"/>`);
  };

  const draw = () => {
    const S = SC[sc], rows = S.steps.slice(1), RH = 56, top = 42;
    // 窄屏只给已发生的报文留高度，免得控件被挤到很远的下方
    const [w, H] = svgSize(svg, ww => top + (ww >= 520 ? rows.length : clamp(i, 3, rows.length)) * RH + 10);
    const cx = 46, sx = w - 46, span = sx - cx, mid = (cx + sx) / 2, wide = w >= 520;
    const fx = cx + span * 0.62;
    let o = `<text x="${cx}" y="18" text-anchor="middle" class="tb">客户端</text><text x="${sx}" y="18" text-anchor="middle" class="tb">服务端</text>`;
    o += `<text x="${cx}" y="34" text-anchor="middle" class="tm">:52344</text><text x="${sx}" y="34" text-anchor="middle" class="tm">:8080</text>`;
    o += `<line x1="${cx}" y1="40" x2="${cx}" y2="${H - 4}" class="s-ink" stroke-width="2"/><line x1="${sx}" y1="40" x2="${sx}" y2="${H - 4}" class="s-ink" stroke-width="2"/>`;
    if (S.fw) o += `<line x1="${fx}" y1="40" x2="${fx}" y2="${H - 4}" class="s-red" stroke-width="2" stroke-dasharray="3 5"/><text x="${fx}" y="18" text-anchor="middle" class="tr tb">防火墙</text>`;
    let [pcs, pss] = stAt(0);
    rows.forEach((st, j) => {
      const k = j + 1;
      if (k > i) return;
      const now = k === i, y = top + j * RH + 8, col = now ? 'red' : 'ink', tc = now ? 'tr' : 'tm';
      if (st.t) o += `<text x="${cx - 6}" y="${y + 5}" text-anchor="end" class="tm">${st.t}</text>`;
      if (st.m === 'c' || st.m === 's') {
        const x1 = st.m === 'c' ? cx : sx, x2 = st.m === 'c' ? sx : cx;
        if (st.x) {
          const ex = S.fw ? fx : x1 + (x2 - x1) * 0.55, ey = y + 26 * (ex - x1) / (x2 - x1);
          o += arrow(x1, y, ex, ey, 'red', true) + `<path d="M${ex - 6},${ey - 6}L${ex + 6},${ey + 6}M${ex + 6},${ey - 6}L${ex - 6},${ey + 6}" class="s-red" stroke-width="2.5"/>`;
        } else o += arrow(x1, y, x2, y + 26, col);
        const lx = st.x && S.fw ? (cx + fx) / 2 : mid;
        o += `<text x="${lx}" y="${y + 4}" text-anchor="middle" class="${now ? 'tr tb' : 'tb'}">${esc(st.f)}</text>`;
        o += `<text x="${lx}" y="${y + 36}" text-anchor="middle" class="tm">${esc(st.q)}</text>`;
        if (wide) {
          if (st.cs && st.cs !== pcs) o += `<text x="${cx + 8}" y="${st.m === 'c' ? y + 24 : y + 6}" class="${tc}">${st.cs}</text>`;
          if (st.ss && st.ss !== pss) o += `<text x="${sx - 8}" y="${st.m === 's' ? y + 24 : y + 6}" text-anchor="end" class="${tc}">${st.ss}</text>`;
        }
      } else if (st.m === 'w') {
        o += `<line x1="${cx}" y1="${y - 2}" x2="${cx}" y2="${y + 32}" class="s-${col}" stroke-width="6"/>`;
        o += `<text x="${cx + 10}" y="${y + 12}" class="${tc} tb">TIME_WAIT：等 2×MSL（约 60 秒）</text><text x="${cx + 10}" y="${y + 30}" class="${tc}">然后 → CLOSED</text>`;
      } else if (st.m === 'e') {
        const [l1, l2] = st.lbl.split('：');
        o += `<text x="${cx + 10}" y="${y + 12}" class="tr tb">${esc(l1)}</text><text x="${cx + 10}" y="${y + 30}" class="tr">${esc(l2 || '')}</text>`;
      }
      if (st.cs) pcs = st.cs; if (st.ss) pss = st.ss;
    });
    svg.innerHTML = o;
  };

  const ssLines = (cs, ss) => {
    const S = SC[sc];
    let o = `<span class="c">客户端 $ ss -ant | grep 8080</span>\n`;
    o += SSN[cs] ? `${SSN[cs].padEnd(10)} ${CA} → ${SA}\n` : `<span class="c">（没有输出）</span>\n`;
    o += `<span class="c">服务端 $ ss -ant | grep 8080</span>\n`;
    if (S.listen) o += `LISTEN     0.0.0.0:8080 → 0.0.0.0:*\n`;
    if (SSN[ss] && ss !== 'LISTEN') o += `${SSN[ss].padEnd(10)} ${SA} → ${CA}\n`;
    if (!S.listen && !(SSN[ss] && ss !== 'LISTEN')) o += `<span class="c">（没有输出：没人监听 8080）</span>\n`;
    return o;
  };

  const show = () => {
    const S = SC[sc], st = S.steps[i], [cs, ss] = stAt(i), [pcs, pss] = stAt(Math.max(0, i - 1));
    $('hs-cs').textContent = cs; $('hs-ss').textContent = ss;
    $('hs-cs').className = 'pill' + (i && cs !== pcs ? ' on' : cs === 'ESTABLISHED' ? ' ok' : '');
    $('hs-ss').className = 'pill' + (i && ss !== pss ? ' on' : ss === 'ESTABLISHED' ? ' ok' : '');
    $('hs-n').textContent = `第 ${i + 1} 步，共 ${S.steps.length} 步`;
    $('hs-h').textContent = st.h; $('hs-d').textContent = st.d;
    let out = ssLines(cs, ss);
    const er = S.steps.slice(0, i + 1).reverse().find(s => s.err);
    if (er) out += `\n<span class="r">${esc(er.err)}</span>`;
    $('hs-ss-out').innerHTML = out;
    $('hs-prev').disabled = i === 0;
    $('hs-next').textContent = i === S.steps.length - 1 ? '从头再来' : '下一步';
    draw();
  };
  const stop = () => { clearInterval(timer); timer = null; $('hs-play').setAttribute('aria-pressed', 'false'); $('hs-play').textContent = '自动播放'; };
  const next = () => { i = i === SC[sc].steps.length - 1 ? 0 : i + 1; show(); };
  $('hs-next').addEventListener('click', () => { stop(); next(); });
  $('hs-prev').addEventListener('click', () => { stop(); i = Math.max(0, i - 1); show(); });
  $('hs-play').addEventListener('click', () => {
    if (timer) return stop();
    if (i === SC[sc].steps.length - 1) i = 0;
    $('hs-play').setAttribute('aria-pressed', 'true'); $('hs-play').textContent = '暂停';
    show();
    timer = setInterval(() => { if (i >= SC[sc].steps.length - 1) return stop(); next(); }, RM() ? 2600 : 1800);
  });
  seg('hs-sc', d => { stop(); sc = d.s; i = 0; show(); });
  watch(fig, draw);
  i = 3; // 打开时停在握手完成
  show();
});

// ============ d-arq：滑动窗口、丢包与重传 ============
safe('d-arq', () => {
  const svg = $('arq-svg'), fig = $('arq-fig');
  const N = 16, D = 1, GAP = 0.22, RTO = 3.2, UNIT = 1100;
  let W = 5, S;
  const reset = () => {
    S = { t: 0, base: 1, next: 1, last: -9, tmr: null, dup: 0, sent: 0, re: 0, exp: 1, fl: [], snd: Array(N + 2).fill(0), rcv: Array(N + 2).fill(0), rex: Array(N + 2).fill(false), auto: new Set([4]), done: false, log: [] };
    dropNext = false; $('arq-drop').setAttribute('aria-pressed', 'false');
    log('第 4 个报文段会在路上丢失，看 TCP 怎么发现、怎么补发。');
  };
  let dropNext = false, playing = false, raf = 0, lastTs = 0, seen = false, inView = false;
  const log = (s, hot) => { S.log.unshift({ s, hot }); S.log = S.log.slice(0, 6); };
  const send = (n, re) => {
    const f = { k: 'd', n, t0: S.t, lost: false };
    if (!re && (dropNext || S.auto.has(n))) {
      f.lost = true; f.lostAt = S.t + D * 0.5; S.auto.delete(n);
      if (dropNext) { dropNext = false; $('arq-drop').setAttribute('aria-pressed', 'false'); }
    }
    S.fl.push(f); S.sent++; if (re) { S.re++; S.rex[n] = true; }
    if (S.snd[n] < 1) S.snd[n] = 1;
    if (S.tmr === null) S.tmr = S.t;
    S.last = S.t;
  };
  const ack = a => S.fl.push({ k: 'a', n: a, t0: S.t });
  const arrive = f => {
    if (f.k === 'd') {
      const n = f.n;
      if (n === S.exp) {
        S.rcv[n] = 2; S.exp++;
        let more = 0;
        while (S.rcv[S.exp] === 1) { S.rcv[S.exp] = 2; S.exp++; more++; }
        if (more) log(`补上的 ${n} 号到了，缓冲里的 ${n + 1}–${S.exp - 1} 号一起交给应用`);
      } else if (n > S.exp) {
        if (!S.rcv[n]) S.rcv[n] = 1;
        log(`${n} 号先到了，可 ${S.exp} 号还没来：先缓存，回重复 ACK ${S.exp}`);
      }
      ack(S.exp);
    } else {
      const a = f.n;
      if (a > S.base) {
        for (let k = S.base; k < a; k++) S.snd[k] = 2;
        S.base = a; S.dup = 0; S.tmr = S.base < S.next ? S.t : null;
        if (S.base > N && !S.done) { S.done = true; log(`全部 ${N} 个报文段都按顺序交给了应用`); }
      } else if (a === S.base && S.base < S.next) {
        S.dup++;
        if (S.dup === 3) { log(`收到第 3 个重复 ACK ${a} → 不等超时，快速重传 ${a} 号`, 1); send(a, true); S.tmr = S.t; }
        else if (S.dup < 3) log(`重复 ACK ${a}（第 ${S.dup} 个）`);
      }
    }
  };
  const tick = dt => {
    const end = S.t + dt;
    while (S.t < end - 1e-9) {
      S.t = Math.min(end, S.t + 0.02);
      for (const f of S.fl.filter(f => !f.lost && !f.done && S.t - f.t0 >= D)) { f.done = true; arrive(f); }
      S.fl = S.fl.filter(f => !f.done && !(f.lost && S.t - f.lostAt > 0.7));
      if (S.tmr !== null && S.t - S.tmr >= RTO && S.base <= N) { log(`等了 RTO 还没有新确认 → 超时重传 ${S.base} 号`, 1); S.dup = 0; send(S.base, true); S.tmr = S.t; }
      if (S.next <= N && S.next < S.base + W && S.t - S.last >= GAP) { send(S.next, false); S.next++; }
    }
  };

  let geo = null;
  const draw = () => {
    const [w, H] = svgSize(svg, 262);
    const pad = 6, cw = (w - 2 * pad) / N, bw = Math.max(cw - 3, 8), sy = 24, cy0 = 54, cy1 = 200, ry = 206, bh = 26;
    geo = { pad, cw, cy0, cy1 };
    const X = n => pad + (n - 1) * cw, CX = n => pad + (n - 0.5) * cw;
    let o = `<text x="${pad}" y="15" class="tm">发送方 · 窗口 ${S.base > N ? '—' : `${S.base}–${Math.min(S.base + W - 1, N)}`}</text>`;
    o += `<text x="${w - pad}" y="15" text-anchor="end" class="tm">已确认到 ${Math.min(S.base - 1, N)}</text>`;
    for (let n = 1; n <= N; n++) {
      o += `<rect class="hit" data-c="${n}" x="${X(n)}" y="${cy0}" width="${cw}" height="${cy1 - cy0}"/>`;
      const s = S.snd[n], r = S.rcv[n];
      const sf = s === 2 ? 'n05-dn' : s === 1 ? 'f-ss' : 'f-pale', st = s === 2 ? 'n05-dt' : s === 1 ? '' : 'tm';
      o += `<rect x="${X(n) + 1.5}" y="${sy}" width="${bw}" height="${bh}" class="${sf}${s === 1 ? ' s-slate' : ''}${S.rex[n] ? ' s-red' : ''}" stroke-width="${S.rex[n] ? 2.5 : 1.5}"/>`;
      o += `<text x="${CX(n)}" y="${sy + 18}" text-anchor="middle" class="${st}">${n}</text>`;
      const rf = r === 2 ? 'n05-dn' : r === 1 ? 'f-rs s-red' : 'f-pale';
      o += `<rect x="${X(n) + 1.5}" y="${ry}" width="${bw}" height="${bh}" class="${rf}" stroke-width="1.5"/>`;
      o += `<text x="${CX(n)}" y="${ry + 18}" text-anchor="middle" class="${r === 2 ? 'n05-dt' : r === 1 ? '' : 'tm'}">${n}</text>`;
    }
    if (S.base <= N) {
      const e = Math.min(S.base + W - 1, N);
      o += `<rect x="${X(S.base)}" y="${sy - 3}" width="${(e - S.base + 1) * cw}" height="${bh + 6}" class="f-no s-red" stroke-width="2.5"/>`;
    }
    o += `<line x1="${pad}" y1="${cy0 - 2}" x2="${w - pad}" y2="${cy0 - 2}" class="s-rule"/><line x1="${pad}" y1="${cy1 + 2}" x2="${w - pad}" y2="${cy1 + 2}" class="s-rule"/>`;
    for (const f of S.fl) {
      const tt = f.lost ? Math.min(S.t, f.lostAt) : S.t, p = clamp((tt - f.t0) / D, 0, 1);
      if (f.k === 'd') {
        const y = cy0 + 2 + p * (cy1 - cy0 - 22), x = CX(f.n), bw2 = Math.min(cw - 2, 20);
        if (f.lost && S.t >= f.lostAt) {
          const op = clamp(1 - (S.t - f.lostAt) / 0.7, 0, 1);
          o += `<g opacity="${op.toFixed(2)}"><path d="M${x - 7},${y + 3}L${x + 7},${y + 17}M${x + 7},${y + 3}L${x - 7},${y + 17}" class="s-red" stroke-width="3"/></g>`;
        } else {
          o += `<rect x="${x - bw2 / 2}" y="${y}" width="${bw2}" height="20" class="f-card s-slate" stroke-width="2"/><text x="${x}" y="${y + 15}" text-anchor="middle" class="ts tb">${f.n}</text>`;
        }
      } else {
        const y = cy1 - 20 - p * (cy1 - cy0 - 22), x = CX(clamp(f.n - 1, 1, N)), aw = Math.min(cw + 6, 26);
        o += `<rect x="${x - aw / 2}" y="${y}" width="${aw}" height="18" rx="9" class="f-red"/><text x="${x}" y="${y + 14}" text-anchor="middle" class="tw tb">${f.n}</text>`;
      }
    }
    o += `<text x="${pad}" y="252" class="tm">接收方 · 已交给应用 ${S.exp - 1} 个</text>`;
    if (S.exp <= N) o += `<text x="${w - pad}" y="252" text-anchor="end" class="tr">正在等 ${S.exp} 号</text>`;
    svg.innerHTML = o;
    $('arq-k0').textContent = S.sent; $('arq-k1').textContent = S.re; $('arq-k2').textContent = `${S.exp - 1} / ${N}`;
    $('arq-log').innerHTML = S.log.map(l => `<li${l.hot ? ' class="hot"' : ''}>${esc(l.s)}</li>`).join('');
  };

  const loop = ts => {
    if (!playing) return;
    const dt = Math.min(0.4, (ts - lastTs) / UNIT); lastTs = ts;
    if (inView) { tick(dt); draw(); }
    if (S.done && !S.fl.length) { setPlay(false); return; }
    raf = requestAnimationFrame(loop);
  };
  const setPlay = on => {
    playing = on; cancelAnimationFrame(raf);
    $('arq-play').setAttribute('aria-pressed', on); $('arq-play').textContent = on ? '暂停' : (S.done ? '再播一次' : '播放');
    if (on) { if (S.done) { reset(); } lastTs = performance.now(); raf = requestAnimationFrame(loop); }
  };
  $('arq-play').addEventListener('click', () => setPlay(!playing));
  $('arq-step').addEventListener('click', () => { setPlay(false); if (S.done) reset(); tick(0.25); draw(); });
  $('arq-reset').addEventListener('click', () => { setPlay(false); reset(); draw(); });
  $('arq-drop').addEventListener('click', () => { dropNext = !dropNext; $('arq-drop').setAttribute('aria-pressed', dropNext); });
  range('arq-w', (v, out) => { W = v; out.textContent = `${v} 个报文段`; setPlay(false); reset(); draw(); });
  svg.addEventListener('click', e => {
    const h = e.target.closest('.hit'); if (!h) return;
    const c = +h.dataset.c, f = S.fl.find(f => f.k === 'd' && f.n === c && !f.lost);
    if (f) { f.lost = true; f.lostAt = S.t; log(`你弄丢了在路上的 ${c} 号`, 1); }
    else log(`第 ${c} 列现在没有在路上的报文段`);
    draw();
  });
  visible(fig, v => {
    inView = v;
    if (v && !seen) { seen = true; if (!RM()) setPlay(true); }
  });
  watch(fig, draw);
  reset(); draw();
});

// ============ d-cwnd：拥塞控制 ============
safe('d-cwnd', () => {
  const svg = $('cw-svg'), fig = $('cw-fig');
  const YM = 64, XN = 40;
  let C, timer = null;
  const fresh = () => ({ r: 0, cwnd: 1, ss: 64, ph: 'ss', rw: +$('cw-rwnd').value, cap: +$('cw-cap').value, h: [], msg: '' });
  const rec = () => C.h.push({ r: C.r, c: C.cwnd, s: C.ss, rw: C.rw, cap: C.cap, ev: C.ev });
  const step = (force, rnd) => {
    C.r++; C.ev = null;
    const eff = Math.min(C.cwnd, C.rw);
    let ev = force || null;
    if (!ev && eff > C.cap) ev = rnd && Math.random() < 0.15 ? 'to' : 'dup';
    if (ev) {
      const old = C.cwnd;
      C.ss = Math.max(Math.floor(old / 2), 2);
      if (ev === 'dup') {
        C.cwnd = C.ss; C.ph = 'ca';
        C.msg = `第 ${C.r} 轮：${force ? '你注入了丢包' : `窗口 ${eff} 超过了网络瓶颈 ${C.cap}，路由器队列溢出丢包`} → 收到 3 个重复 ACK：ssthresh = ${old} ÷ 2 = ${C.ss}，cwnd 减半到 ${C.cwnd}，继续线性增长（快速恢复）。`;
      } else {
        C.cwnd = 1; C.ph = 'ss';
        C.msg = `第 ${C.r} 轮：${force ? '你注入了超时' : '丢得太狠，连重复 ACK 都没收到'} → 超时：ssthresh = ${old} ÷ 2 = ${C.ss}，cwnd 打回 1，重新慢启动。`;
      }
      C.ev = ev;
    } else if (C.cwnd >= C.rw) {
      C.msg = `第 ${C.r} 轮：cwnd 已经够到接收窗口 ${C.rw}，再大也发不出去，瓶颈在接收方（流量控制）。`;
    } else if (C.ph === 'ss') {
      const n = Math.min(C.cwnd * 2, C.ss, Math.max(C.cwnd, C.rw));
      C.msg = `第 ${C.r} 轮：慢启动，cwnd ${C.cwnd} → ${n}（每轮翻倍）。`;
      C.cwnd = n; if (C.cwnd >= C.ss) C.ph = 'ca';
    } else {
      C.msg = `第 ${C.r} 轮：拥塞避免，cwnd ${C.cwnd} → ${C.cwnd + 1}（每轮只加 1）。`;
      C.cwnd = Math.min(C.cwnd + 1, Math.max(C.cwnd, C.rw));
    }
    rec();
  };
  const kpi = () => {
    const lim = C.cwnd >= C.rw;
    $('cw-ph').textContent = lim ? '受接收窗口限制' : C.ph === 'ss' ? '慢启动' : '拥塞避免';
    $('cw-c').textContent = C.cwnd; $('cw-t').textContent = C.ss;
    $('cw-e').textContent = Math.min(C.cwnd, C.rw);
    $('cw-msg').textContent = C.msg;
  };
  const draw = () => {
    const [w, H] = svgSize(svg, ww => Math.round(clamp(ww * 0.62, 250, 360)));
    const L = 34, R = 78, T = 20, B = 30, pw = w - L - R, ph = H - T - B;
    const hs = C.h.slice(-(XN + 1)), r0 = hs[0].r;
    const X = r => L + (r - r0) / XN * pw, Y = v => T + ph - clamp(v, 0, YM) / YM * ph;
    let o = '';
    for (const v of [0, 16, 32, 48, 64]) o += `<line x1="${L}" x2="${L + pw}" y1="${Y(v)}" y2="${Y(v)}" class="s-rule"/><text x="${L - 6}" y="${Y(v) + 5}" text-anchor="end" class="tm">${v}</text>`;
    o += `<text x="${L}" y="13" class="tm">窗口（报文段）</text><text x="${L + pw}" y="${H - 6}" text-anchor="end" class="tm">往返轮次 →</text>`;
    const stepPath = key => hs.map((p, i) => (i ? `L${X(p.r).toFixed(1)},${Y(hs[i - 1][key]).toFixed(1)}L` : 'M') + `${X(p.r).toFixed(1)},${Y(p[key]).toFixed(1)}`).join('');
    o += `<path d="${stepPath('cap')}" class="f-no s-mute" stroke-width="2" stroke-dasharray="7 5"/>`;
    o += `<path d="${stepPath('rw')}" class="f-no s-slate" stroke-width="2.5"/>`;
    o += `<path d="${stepPath('s')}" class="f-no s-ink" stroke-width="1.5" stroke-dasharray="3 4"/>`;
    o += `<path d="${hs.map((p, i) => (i ? 'L' : 'M') + X(p.r).toFixed(1) + ',' + Y(p.c).toFixed(1)).join('')}" class="f-no s-red" stroke-width="3" stroke-linejoin="round"/>`;
    hs.forEach((p, i) => {
      if (!p.ev || !i) return;
      const x = X(p.r), y = Y(hs[i - 1].c);
      o += p.ev === 'dup' ? `<circle cx="${x}" cy="${y}" r="5" class="f-card s-red" stroke-width="2.5"/>` : `<path d="M${x - 5},${y - 5}L${x + 5},${y + 5}M${x + 5},${y - 5}L${x - 5},${y + 5}" class="s-red" stroke-width="3"/>`;
    });
    const last = hs[hs.length - 1];
    const labs = [
      { v: last.c, t: `cwnd ${last.c}`, c: 'tr tb' },
      { v: last.s, t: `ssthresh ${last.s}`, c: '' },
      { v: last.rw, t: `rwnd ${last.rw}`, c: 'ts tb' },
      { v: last.cap, t: `瓶颈 ${last.cap}`, c: 'tm' },
    ].filter(l => l.v <= YM).map(l => ({ ...l, y: Y(l.v) + 5 })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 16) labs[i].y = labs[i - 1].y + 16;
    const over = labs.length ? labs[labs.length - 1].y - (T + ph + 4) : 0;
    if (over > 0) labs.forEach(l => { l.y -= over; });
    labs.forEach(l => { o += `<text x="${L + pw + 6}" y="${l.y.toFixed(1)}" class="${l.c}">${l.t}</text>`; });
    o += `<g transform="translate(${L + 4},${T + 4})"><circle cx="5" cy="5" r="4" class="f-card s-red" stroke-width="2"/><text x="14" y="10" class="tm">3 个重复 ACK</text><path d="M104,1L112,9M112,1L104,9" class="s-red" stroke-width="2.5"/><text x="118" y="10" class="tm">超时</text></g>`;
    svg.innerHTML = o;
    kpi();
  };
  const stopAuto = () => { clearInterval(timer); timer = null; $('cw-auto').setAttribute('aria-pressed', 'false'); $('cw-auto').textContent = '自动'; };
  let inView = false;
  $('cw-auto').addEventListener('click', () => {
    if (timer) return stopAuto();
    $('cw-auto').setAttribute('aria-pressed', 'true'); $('cw-auto').textContent = '停止';
    timer = setInterval(() => { if (inView) { step(null, true); draw(); } }, 650);
  });
  $('cw-step').addEventListener('click', () => { step(null, false); draw(); });
  $('cw-dup').addEventListener('click', () => { step('dup'); draw(); });
  $('cw-to').addEventListener('click', () => { step('to'); draw(); });
  $('cw-reset').addEventListener('click', () => { stopAuto(); C = fresh(); C.msg = '新连接：cwnd 从 1 开始，ssthresh 初始很大。点「下一轮」或「自动」。'; rec(); draw(); });
  range('cw-rwnd', (v, out) => { out.textContent = v; C.rw = v; C.h[C.h.length - 1].rw = v; draw(); });
  range('cw-cap', (v, out) => { out.textContent = v; C.cap = v; C.h[C.h.length - 1].cap = v; draw(); });
  visible(fig, v => { inView = v; });
  // 打开时已经跑了一段，能看到锯齿
  C = fresh(); rec();
  for (let k = 0; k < 30; k++) step(null, false);
  C.msg = '已经跑了 30 轮：先翻倍冲到 32，超过瓶颈 30 就丢包减半；之后每次线性涨过 30 又丢包减半，形成锯齿。点「自动」接着跑。';
  watch(fig, draw);
  draw();
});

// ============ d-stream：粘包与拆包 ============
safe('d-stream', () => {
  const MS = ['LOGIN tom', 'BUY 42', 'LOGOUT'];
  let mode = 'none', fr = [];
  const toks = m => MS.flatMap((s, i) => [
    ...(m === 'len' ? [{ c: String(s.length), i, len: 1 }] : []),
    ...[...s].map(c => ({ c, i })),
    ...(m === 'nl' ? [{ c: '↵', i, nl: 1 }] : []),
  ]);
  const cutsFor = (m, f = fr) => {
    const L = toks(m).length;
    return [...new Set(f.map(x => clamp(Math.round(x * L), 1, L - 1)))].sort((a, b) => a - b);
  };
  const shuffle = () => {
    for (let k = 0; k < 40; k++) {
      const n = 2 + Math.floor(Math.random() * 2);
      const f = Array.from({ length: n }, () => 0.08 + Math.random() * 0.84).sort((a, b) => a - b);
      const c = cutsFor('none', f);
      if (c.join() !== '9,15' && c.some(x => x !== 9 && x !== 15)) { fr = f; return; }
    }
    fr = [0.3, 0.62];
  };
  const chunks = m => {
    const t = toks(m), c = [0, ...cutsFor(m), t.length];
    return c.slice(1).map((e, k) => t.slice(c[k], e));
  };
  const parse = (m, ch) => {
    if (m === 'none') return ch.map((g, k) => { const s = g.map(x => x.c).join(''); return { s, ok: s === MS[k], at: k + 1 }; });
    const out = []; let buf = [];
    ch.forEach((g, k) => {
      buf = buf.concat(g);
      let again = true;
      while (again) {
        again = false;
        if (m === 'nl') {
          const p = buf.findIndex(x => x.nl);
          if (p >= 0) { out.push(buf.slice(0, p).map(x => x.c).join('')); out[out.length - 1] = { s: out[out.length - 1], at: k + 1 }; buf = buf.slice(p + 1); again = true; }
        } else if (buf.length && buf[0].len) {
          const n = +buf[0].c;
          if (buf.length >= n + 1) { out.push({ s: buf.slice(1, n + 1).map(x => x.c).join(''), at: k + 1 }); buf = buf.slice(n + 1); again = true; }
        }
      }
    });
    return out.map((o, k) => ({ ...o, ok: o.s === MS[k] }));
  };
  const HOW = {
    none: '接收方没有任何规则，只能把每次 read() 读到的内容当成一条消息。',
    nl: '规则：读到换行符 ↵ 才算一条消息结束；没读到就先攒在缓冲区里，等下一次 read()。缺点：消息内容本身不能含换行，否则要转义。',
    len: '规则：先读一个「长度」格子，知道后面还有几个字节；字节凑够了才算一条。二进制数据也能放，RESP 的 $5\\r\\nhello 就是这个思路。',
  };
  const render = () => {
    $('st-src').innerHTML = MS.map((s, i) => `<span class="n05-m${i}">write("${esc(s)}")</span>`).join('');
    const ch = chunks(mode);
    $('st-bytes').innerHTML = ch.map((g, k) => `<div class="n05-rd"><small>read() 第 ${k + 1} 次 · ${g.length} 字节</small><div>${g.map(x =>
      `<span class="n05-by n05-m${x.i}${x.len ? ' n05-ln' : ''}${x.nl ? ' n05-nl' : ''}">${x.c === ' ' ? '·' : esc(x.c)}</span>`).join('')}</div></div>`).join('');
    const res = parse(mode, ch), bad = res.filter(r => !r.ok).length;
    $('st-out').innerHTML = res.map(r => `<li class="${r.ok ? '' : 'bad'}"><b>${r.ok ? '✓' : '✕'}</b><span><code>${esc(r.s.replace(/ /g, '·'))}</code> <span class="small">${mode === 'none' ? `第 ${r.at} 次 read` : `第 ${r.at} 次 read 后凑齐`}</span></span></li>`).join('');
    $('st-msg').textContent = mode === 'none'
      ? (bad ? `${res.length} 次 read 拆出 ${res.length} 条「消息」，错了 ${bad} 条：有的两条粘在一起，有的一条被切成两半。` : '这次碰巧切在了消息边界上，所以对了，但下一次就不一定。')
      : `不管网络怎么切，3 条消息都拼对了。`;
    $('st-how').textContent = HOW[mode];
  };
  seg('st-mode', d => { mode = d.m; render(); });
  $('st-again').addEventListener('click', () => { shuffle(); render(); });
  shuffle(); render();
});

// ============ d-hol：队头阻塞与 QUIC ============
safe('d-hol', () => {
  const svg = $('hol-svg'), fig = $('hol-fig');
  const PK = ['H1', 'C1', 'I1', 'H2', 'C2', 'I2', 'H3', 'C3', 'I3'], SI = { H: 0, C: 1, I: 2 };
  const NAMES = ['HTML', 'CSS', '图片'], OW = 4, TM = 24;
  let lost = 1, loss = true, tp = TM, raf = 0;
  const calc = () => {
    const arr = PK.map((p, k) => k + OW), real = arr.slice();
    if (loss) real[lost] = arr[lost] + 10;
    const tcp = real.map((_, k) => Math.max(...real.slice(0, k + 1)));
    const quic = real.map((_, k) => Math.max(...real.filter((__, j) => j <= k && PK[j][0] === PK[k][0])));
    const done = d => [0, 1, 2].map(s => Math.max(...d.filter((_, k) => SI[PK[k][0]] === s)));
    return { arr, real, tcp, quic, dt: done(tcp), dq: done(quic) };
  };
  const pkBtns = () => {
    $('hol-pk').innerHTML = PK.map((p, k) => `<button class="n05-p${SI[p[0]]}" data-k="${k}" aria-pressed="${loss && k === lost}" aria-label="${NAMES[SI[p[0]]]} 第 ${p[1]} 个包${loss && k === lost ? '（丢失）' : ''}">${p}</button>`).join('');
  };
  const draw = () => {
    const R = calc();
    const [w, H] = svgSize(svg, 222);
    const L = 54, Rm = 66, pw = w - L - Rm, X = t => L + t / TM * pw, RH = 24, PH = 22 + 3 * RH + 12;
    const bw = Math.max(Math.min(pw / TM - 2, 14), 7);
    let o = '';
    [['HTTP/2 · 一条 TCP 连接', R.tcp, R.dt], ['HTTP/3 · QUIC，每条流各自有序', R.quic, R.dq]].forEach(([title, del, dn], pi) => {
      const y0 = pi * PH;
      o += `<text x="0" y="${y0 + 15}" class="tb">${title}</text>`;
      [0, 1, 2].forEach(s => {
        const y = y0 + 22 + s * RH;
        o += `<text x="0" y="${y + 16}" class="tm">${NAMES[s]}</text><line x1="${L}" x2="${L + pw}" y1="${y + 12}" y2="${y + 12}" class="s-rule"/>`;
        const fc = ['f-rs', 'f-ss', 'f-pale'][s];
        PK.forEach((p, k) => {
          if (SI[p[0]] !== s) return;
          const a = R.arr[k], r = R.real[k], d = del[k], isL = loss && k === lost;
          if (isL && a <= tp) o += `<path d="M${X(a) - 5},${y + 7}L${X(a) + 5},${y + 17}M${X(a) + 5},${y + 7}L${X(a) - 5},${y + 17}" class="s-red" stroke-width="2.5"/>`;
          if (r <= tp) {
            if (d > r) o += `<rect x="${X(r)}" y="${y + 9}" width="${Math.max(0, X(Math.min(d, tp)) - X(r))}" height="6" class="f-red" opacity=".35"/>`;
            o += `<rect x="${X(r) - bw / 2}" y="${y + 4}" width="${bw}" height="16" class="${d > r ? 'f-card' : fc} ${isL ? 's-red' : 's-ink'}" stroke-width="${isL ? 2.5 : 1}"/>`;
            if (d > r && d <= tp) o += `<rect x="${X(d) - bw / 2}" y="${y + 4}" width="${bw}" height="16" class="${fc} s-ink" stroke-width="1"/>`;
          }
          if (dn[s] <= tp && del[k] === dn[s] && (k === PK.length - 1 || ![...PK.keys()].some(j => j > k && SI[PK[j][0]] === s))) {
            o += `<text x="${X(dn[s]) + bw / 2 + 4}" y="${y + 16}" class="${dn[s] > 13 ? 'tr tb' : 'ts tb'}">${dn[s]}</text>`;
          }
        });
      });
    });
    const ay = 2 * PH + 4;
    for (let t = 0; t <= TM; t += 4) o += `<text x="${X(t)}" y="${ay}" text-anchor="middle" class="tm">${t}</text>`;
    o += `<text x="0" y="${ay}" class="tm">时间 →</text>`;
    if (tp < TM) o += `<line x1="${X(tp)}" x2="${X(tp)}" y1="0" y2="${ay - 12}" class="s-red" stroke-width="1.5"/>`;
    svg.innerHTML = o;
    $('hol-k0').textContent = `第 ${Math.max(...R.dt)} 格`;
    $('hol-k1').textContent = `第 ${R.dq[0]} 格`;
  };
  const bars = () => {
    const rtt = +$('hol-rtt').value;
    const B = [['TCP + TLS 1.2', 3], ['TCP + TLS 1.3', 2], ['QUIC', 1], ['QUIC 0-RTT（回访）', 0]];
    $('hol-bars').innerHTML = B.map(([n, k], i) => `<div><span>${n}</span><i class="${i === 0 ? 'hot' : ''}" style="width:${Math.max(k / 3 * 100, 1)}%"></i><b>${k ? `${k} RTT · ${k * rtt} ms` : '0 ms'}</b></div>`).join('');
  };
  const MIG = [
    [['TCP 连接', '靠四元组认人：192.168.1.10:52344 ↔ 93.184.216.34:443。', 0], ['QUIC 连接', '靠连接 ID 认人：7c3a…e1。IP 和端口只是当前走的那条路。', 0]],
    [['TCP 连接：断了', '手机 IP 变成 10.64.23.8，四元组变了，服务器不认这些新包。只能重新握手、重新 TLS、重新慢启动，下载从头再来或靠应用层续传。', 1], ['QUIC 连接：继续', 'IP 变了，可包里的连接 ID 还是 7c3a…e1。服务器验证新路径后接着传，下载不中断，这叫连接迁移。', 0]],
  ];
  seg('hol-mig', d => { $('hol-migbox').innerHTML = MIG[+d.g].map(([h, t, b]) => `<div class="${b ? 'bad' : ''}"><b>${h}</b>${t}</div>`).join(''); });
  $('hol-migbox').innerHTML = MIG[0].map(([h, t]) => `<div><b>${h}</b>${t}</div>`).join('');
  $('hol-pk').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const k = +b.dataset.k;
    if (loss && k === lost) loss = false; else { lost = k; loss = true; }
    $('hol-loss').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', (x.dataset.l === '1') === loss));
    pkBtns(); draw();
  });
  seg('hol-loss', d => { loss = d.l === '1'; pkBtns(); draw(); });
  $('hol-play').addEventListener('click', () => {
    cancelAnimationFrame(raf);
    if (RM()) { tp = TM; draw(); return; }
    const t0 = performance.now();
    const f = ts => { tp = Math.min(TM, (ts - t0) / 260); draw(); if (tp < TM) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
  });
  range('hol-rtt', (v, out) => { out.textContent = `${v} ms`; bars(); });
  watch(fig, draw);
  pkBtns(); bars(); draw();
});
}
