// M05 计算机互连与输入输出：d-io（轮询 / 中断 / DMA）、d-packet（网络包到达应用）
{
  const { $, safe, svgSize, watch, visible, RM, fmt, pct } = M;

  M.term('napi', { n: 'NAPI', d: 'Linux 网卡收包的一种混合机制：平时用中断，流量大时暂时关掉中断、改为轮询，一次批量收很多包，避免被海量中断淹没。', a: '快递少时打电话通知你；快递多时干脆派人守在门口，一车一车地搬。', m: 'M05' });
  M.term('ringbuf', { n: '环形缓冲区（ring buffer）', d: '首尾相连、循环使用的一段内存：生产者往里写，消费者从里读，写到末尾再回到开头。网卡和驱动就用它交接数据包。', a: '回转寿司的传送带。', m: 'M05' });
  M.term('iommu', { n: 'IOMMU', d: '给设备用的 MMU：把设备做 DMA 时用的地址翻译成物理地址，并限制设备只能访问被允许的那部分内存。', a: '发给快递员的门禁卡，只能进指定的楼层。', m: 'M05' });
  M.term('portio', { n: '端口 I/O（Port I/O）', d: 'x86 上用专门的 in / out 指令，在一个独立的“端口地址空间”里读写设备寄存器。现代设备多改用内存映射 I/O。', m: 'M05' });

  const css = v => `var(${v})`;

  // ---------------- d-io ----------------
  safe('d-io', () => {
    const svg = $('io-svg'), fig = svg.parentElement;
    const SIZES = [4, 16, 64, 256];
    const SPEEDS = [
      { r: 0.02, o: '约 20 MB/s', n: '很慢的设备，比如老式串行设备' },
      { r: 0.15, o: '约 150 MB/s', n: '相当于机械硬盘' },
      { r: 1.2, o: '约 1.2 GB/s', n: '相当于满载的万兆网卡' },
      { r: 3, o: '约 3 GB/s', n: '相当于 NVMe 固态硬盘' },
    ];
    // 示意参数：块大小 KB、CPU 搬运 µs/KB、中断开销 µs、DMA 设置 µs、DMA 写内存 KB/µs
    const K = { chunk: 4, copy: 2, irq: 3, setup: 2, bus: 8 };
    const COL = { use: '--ss', wait: '--rs', copy: '--red', irq: '--ink', dev: '--slate', dma: '--mute' };
    const NAMES = ['轮询（程序查询）', '中断驱动', 'DMA'];
    const LANES = ['CPU', '设备', '总线'];
    const BH = 92; // 每种方式占的高度
    let S = 64, R = 0.15, prog = 1, raf = 0, played = false;
    let geo = { L: 44, R0: 600 };

    const plan = () => {
      const n = Math.max(1, Math.round(S / K.chunk));
      const td = K.chunk / R, tc = K.chunk * K.copy, tb = K.chunk / K.bus;
      const mk = () => ({ cpu: [], dev: [], bus: [], ticks: [] });
      const poll = mk(), irq = mk(), dma = mk();
      let t = 0;
      for (let i = 0; i < n; i++) {           // 轮询：等的时候一直查状态，就绪后亲手搬
        poll.dev.push([t, t + td, 'dev']); poll.cpu.push([t, t + td, 'wait']); poll.ticks.push([t, t + td]);
        t += td;
        poll.cpu.push([t, t + tc, 'copy']); poll.bus.push([t, t + tc, 'copy']);
        t += tc;
      }
      poll.total = t; poll.busy = t;
      t = 0;
      for (let i = 0; i < n; i++) {           // 中断：等的时候做别的，就绪后进中断处理并亲手搬
        irq.dev.push([t, t + td, 'dev']); t += td;
        irq.cpu.push([t, t + K.irq, 'irq']); t += K.irq;
        irq.cpu.push([t, t + tc, 'copy']); irq.bus.push([t, t + tc, 'copy']); t += tc;
      }
      irq.total = t; irq.busy = n * (K.irq + tc);
      dma.cpu.push([0, K.setup, 'irq']);      // DMA：设置一次，设备与 DMA 引擎流水干活，最后一次中断
      t = K.setup;
      for (let i = 0; i < n; i++) {
        dma.dev.push([t, t + td, 'dev']); dma.bus.push([t + td, t + td + tb, 'dma']); t += td;
      }
      const end = t + tb;
      dma.cpu.push([end, end + K.irq, 'irq']);
      dma.total = end + K.irq; dma.busy = K.setup + K.irq;
      return [poll, irq, dma];
    };

    const nice = v => { const p = 10 ** Math.floor(Math.log10(v)), f = v / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; };

    const draw = () => {
      const P = plan();
      const W = Math.max(...P.map(p => p.total));
      const [w, H] = svgSize(svg, 3 * BH + 30);
      const L = 44, R0 = w - 8;
      geo = { L, R0 };
      const x = v => L + v / W * (R0 - L);
      const rect = (a, b, y, h, c, mw = 1.5) => {
        const x0 = x(a), ww = Math.max(mw, x(b) - x0);
        return `<rect x="${x0.toFixed(1)}" y="${y}" width="${ww.toFixed(1)}" height="${h}" style="fill:${css(c)}"/>`;
      };
      let s = `<defs><clipPath id="io-clip"><rect id="io-cr" x="0" y="0" width="${(L + prog * (R0 - L)).toFixed(1)}" height="${H}"/></clipPath></defs>`;
      P.forEach((p, m) => {
        const y0 = m * BH;
        s += `<text x="0" y="${y0 + 16}" class="tb">${NAMES[m]}</text>`;
        s += `<text x="${R0}" y="${y0 + 16}" text-anchor="end" class="tm">${fmt(p.total, 0)} µs ${w < 480 ? '· 占用' : '完成 · CPU 占用'} ${pct(p.busy / p.total, 0)}</text>`;
        LANES.forEach((ln, j) => {
          const yy = y0 + 26 + j * 19;
          s += `<text x="0" y="${yy + 12}" class="tm">${ln}</text><rect x="${L}" y="${yy}" width="${R0 - L}" height="14" class="f-pale"/>`;
        });
      });
      s += '<g clip-path="url(#io-clip)">';
      P.forEach((p, m) => {
        const y = m * BH + 26;
        s += `<rect x="${L}" y="${y}" width="${R0 - L}" height="14" style="fill:${css(COL.use)}"/>`;
        p.cpu.forEach(([a, b, k]) => { s += rect(a, b, y, 14, COL[k], k === 'irq' ? 2 : 1.5); });
        p.dev.forEach(([a, b, k]) => { s += rect(a, b, y + 19, 14, COL[k], 1); });
        p.bus.forEach(([a, b, k]) => { s += rect(a, b, y + 38, 14, COL[k], 1.5); });
        p.ticks.forEach(([a, b]) => {               // 忙等时总线上反复读状态寄存器
          for (let xx = x(a) + 2; xx < x(b) - 1; xx += 5) s += `<rect x="${xx.toFixed(1)}" y="${y + 38}" width="1.5" height="14" style="fill:var(--red)" opacity="0.4"/>`;
        });
        const xe = x(p.total).toFixed(1);
        s += `<line x1="${xe}" x2="${xe}" y1="${y - 4}" y2="${y + 56}" class="s-ink" stroke-width="1.5" stroke-dasharray="3 2"/>`;
      });
      s += '</g>';
      const ay = 3 * BH + 4, step = nice(W / 5);
      s += `<line x1="${L}" x2="${R0}" y1="${ay}" y2="${ay}" class="s-rule"/>`;
      for (let v = 0; v <= W + 1e-9; v += step) {
        const xx = x(v);
        if (xx > R0 - 30 && v > 0) break;
        s += `<line x1="${xx.toFixed(1)}" x2="${xx.toFixed(1)}" y1="${ay}" y2="${ay + 5}" class="s-mute"/><text x="${xx.toFixed(1)}" y="${ay + 19}" text-anchor="middle" class="tm">${fmt(v, 1)}</text>`;
      }
      s += `<text x="${R0}" y="${ay + 19}" text-anchor="end" class="tm">µs</text>`;
      svg.innerHTML = s;

      P.forEach((p, m) => { $('io-k' + m).textContent = pct(p.busy / p.total, 0); });
      $('io-free').textContent = `以最慢那种方式的 ${fmt(W, 0)} µs 为准，这段时间里 CPU 还能腾出来做其他计算的时间：轮询 ${fmt(W - P[0].busy, 0)} µs，中断 ${fmt(W - P[1].busy, 0)} µs，DMA ${fmt(W - P[2].busy, 0)} µs。`;
    };

    const setClip = () => { const cr = $('io-cr'); if (cr) cr.setAttribute('width', (geo.L + prog * (geo.R0 - geo.L)).toFixed(1)); };
    const play = () => {
      cancelAnimationFrame(raf);
      if (RM()) { prog = 1; setClip(); return; }
      const t0 = performance.now();
      const tick = now => {
        prog = Math.min(1, (now - t0) / 3500);
        setClip();
        if (prog < 1) raf = requestAnimationFrame(tick);
      };
      prog = 0; setClip();
      raf = requestAnimationFrame(tick);
    };

    M.range('io-size', (v, out) => { S = SIZES[v]; out.textContent = S + ' KB'; draw(); })();
    M.range('io-speed', (v, out) => { R = SPEEDS[v].r; out.textContent = SPEEDS[v].o; $('io-dev').textContent = SPEEDS[v].n; draw(); })();
    $('io-play').addEventListener('click', play);
    watch(fig, draw);
    visible(svg, v => { if (v && !played) { played = true; play(); } });
  });

  // ---------------- d-packet ----------------
  safe('d-packet', () => {
    const svg = $('pk-svg'), fig = svg.parentElement;
    const BASE = {
      app: { c: 0, r: 0, t: 'Java 程序', s: 'socket.read()' },
      ubuf: { c: 1, r: 0, t: '用户缓冲区', s: 'byte[] buf' },
      sys: { c: 0, r: 1, t: '系统调用入口', s: 'read / recv' },
      sock: { c: 1, r: 1, t: 'Socket 接收队列', s: '内核缓冲区' },
      drv: { c: 0, r: 2, t: '网卡驱动', s: '中断处理程序' },
      stack: { c: 1, r: 2, t: '内核网络栈', s: '以太网 / IP / TCP' },
      nic: { c: 0, r: 3, t: '网卡', s: '设备控制器' },
      ring: { c: 1, r: 3, t: '主存', s: 'RX 环形缓冲区' },
    };
    const OVR = {
      block: {},
      epoll: { app: { s: 'selector.select()' }, sys: { t: 'epoll_wait', s: '一次等很多连接' }, sock: { s: '+ epoll 就绪列表' } },
    };
    const MID = [
      { a: 'wire', b: 'nic', l: '网线', h: '数据包到达网卡', d: '对方发来的数据包沿着网线到达网卡。网卡是一个设备控制器：它把电信号还原成以太网帧，检查校验码，把坏帧丢掉。' },
      { a: 'nic', b: 'ring', l: 'DMA', dma: 1, h: 'DMA 直接写进内存', d: '网卡通过 PCIe 发起 DMA，把整个包直接写进驱动事先准备好的主存环形缓冲区。整个过程 CPU 一个字节都没搬。' },
      { a: 'nic', b: 'drv', l: '中断', h: '中断通知 CPU', d: '写完以后网卡发出中断。CPU 暂停手头的工作，保存现场，跳到网卡驱动登记好的中断处理程序。流量很大时，Linux 的 NAPI 会暂时关掉中断、改为轮询，一次收一批包。' },
      { a: 'drv', b: 'stack', l: '交给协议栈', h: '协议栈逐层拆包', d: '驱动从环形缓冲区里取出包，交给内核网络栈：依次拆掉以太网头、IP 头、TCP 头，检查校验和与序号，需要时回一个 ACK，再按端口号找到对应的 socket。' },
    ];
    const COPY = { a: 'sock', b: 'ubuf', l: 'CPU 拷贝', cpu: 1, h: '拷贝到用户缓冲区', d: '内核把数据从内核缓冲区拷贝到你传进来的 byte[] 里。这一次拷贝是 CPU 做的，零拷贝技术（sendfile、mmap）想省掉的正是这类拷贝。' };
    const RET = { a: 'ubuf', b: 'app', l: '返回', h: 'read() 返回', d: 'read() 返回读到的字节数，CPU 切回用户态，Java 代码拿到 byte[] 继续往下执行。一次看似简单的 read，跨越了用户态、内核、驱动和硬件四层。' };
    const STEPS = {
      block: [
        { a: 'app', b: 'sys', l: '陷入内核', h: 'Java 调用 read()', d: 'Java 的 InputStream.read() 层层往下调用，最后执行 read() 系统调用：CPU 从用户态切换到内核态，进入内核。' },
        { a: 'sys', b: 'sock', l: '查队列', h: '队列是空的，线程睡眠', d: '内核查看这个 socket 的接收队列，发现还没有数据。在阻塞 I/O 下，线程被标记为“睡眠”，调度器把 CPU 让给别的线程，等待本身并不占用 CPU。' },
        ...MID,
        { a: 'stack', b: 'sock', l: '入队 + 唤醒', h: '放进 socket 队列，唤醒线程', d: '数据被挂到这个 socket 的接收队列上，内核唤醒在它上面睡眠的线程。线程重新变成“可运行”，等调度器安排它上 CPU，然后回到 read() 里继续。' },
        COPY, RET,
      ],
      epoll: [
        { a: 'app', b: 'sys', l: 'epoll_wait', h: '一个线程等很多连接', d: '程序先用 epoll_ctl 登记成千上万个关心的 socket，再调用 epoll_wait()，意思是“其中任何一个有数据就叫醒我”。Java NIO 的 Selector 和 Netty 在 Linux 上底层用的就是 epoll。' },
        { a: 'sys', b: 'sock', l: '查就绪列表', h: '没有就绪的连接，线程睡眠', d: 'epoll 的就绪列表是空的，线程睡眠。和阻塞 read 的区别在于：这里一个线程同时盯着所有连接，而不是每个连接都占一个阻塞的线程。' },
        ...MID,
        { a: 'stack', b: 'sock', l: '入队 + 就绪', h: '放进队列，标记就绪', d: '数据挂到 socket 的接收队列上，同时这个 socket 被放进 epoll 的就绪列表，唤醒正在 epoll_wait 的线程。' },
        { a: 'sock', b: 'app', l: '返回就绪列表', h: 'epoll_wait 返回', d: 'epoll_wait 返回“哪些 socket 可读”。程序只处理这些已经就绪的连接，不用挨个去试。' },
        { a: 'app', b: 'sys', l: 'read', h: '对就绪的 socket 调用 read()', d: '这时数据已经在队列里了，read() 不会阻塞，直接进入拷贝。' },
        COPY, RET,
      ],
    };
    const ZONE = ['用户态', '内核态', '内核态', '硬件'];
    const ROWY = [50, 136, 216, 312], H = 380;
    const BANDS = [[0, 92, '用户态', 'f-card'], [92, 264, '内核态', 'f-pale'], [264, H, '硬件', 'f-card']];
    let mode = 'block', i = 0, timer = 0, vis = false;

    const nodes = () => {
      const o = {};
      Object.keys(BASE).forEach(k => { o[k] = { ...BASE[k], ...(OVR[mode][k] || {}) }; });
      return o;
    };
    const edge = (c, d, hw, hh) => {
      const tx = d[0] ? hw / Math.abs(d[0]) : Infinity, ty = d[1] ? hh / Math.abs(d[1]) : Infinity;
      const t = Math.min(tx, ty);
      return [c[0] + d[0] * t, c[1] + d[1] * t];
    };

    const draw = () => {
      const steps = STEPS[mode], st = steps[i], N = nodes();
      const [w] = svgSize(svg, H);
      const nw = Math.min(w * 0.4, 210), nh = 48, cx = [w * 0.28, w * 0.72];
      const ctr = k => k === 'wire' ? [cx[0], H - 2] : [cx[N[k].c], ROWY[N[k].r]];
      let s = `<defs>
        <marker id="pk-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" style="fill:var(--slate)"/></marker>
        <marker id="pk-ahr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" style="fill:var(--red)"/></marker></defs>`;
      BANDS.forEach(([y0, y1, t, cl], j) => {
        s += `<rect x="0" y="${y0}" width="${w}" height="${y1 - y0}" class="${cl}"/>`;
        if (j) s += `<line x1="0" x2="${w}" y1="${y0}" y2="${y0}" class="s-rule" stroke-dasharray="5 4"/>`;
        s += `<text x="6" y="${y0 + 17}" class="tm tb">${t}</text>`;
      });
      // 已走过的箭头
      const seen = new Set();
      const arrow = (sp, cur) => {
        const A = ctr(sp.a), B = ctr(sp.b);
        let dx = B[0] - A[0], dy = B[1] - A[1];
        const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
        const p1 = sp.a === 'wire' ? A : edge(A, [dx, dy], nw / 2 + 2, nh / 2 + 2);
        const p2 = edge(B, [-dx, -dy], nw / 2 + 4, nh / 2 + 4);
        let o = `<line x1="${p1[0].toFixed(1)}" y1="${p1[1].toFixed(1)}" x2="${p2[0].toFixed(1)}" y2="${p2[1].toFixed(1)}" style="stroke:var(${cur ? '--red' : '--slate'})" stroke-width="${cur ? 3 : 1.5}" marker-end="url(#${cur ? 'pk-ahr' : 'pk-ah'})"/>`;
        if (cur) {
          const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
          o += Math.abs(dx) > Math.abs(dy)
            ? `<text x="${mx.toFixed(1)}" y="${(my - 8).toFixed(1)}" text-anchor="middle" class="tr tb halo">${sp.l}</text>`
            : `<text x="${(mx + 8).toFixed(1)}" y="${(my + 5).toFixed(1)}" class="tr tb halo">${sp.l}</text>`;
        }
        return o;
      };
      for (let j = 0; j < i; j++) { s += arrow(steps[j], false); seen.add(steps[j].a); seen.add(steps[j].b); }
      Object.entries(N).forEach(([k, n]) => {
        const x = cx[n.c] - nw / 2, y = ROWY[n.r] - nh / 2;
        const cur = k === st.b, src = k === st.a;
        const fill = cur ? 'var(--red)' : 'var(--card)';
        const stroke = cur || src ? 'var(--red)' : seen.has(k) ? 'var(--slate)' : 'var(--rule)';
        const tf = cur ? 'style="fill:var(--card)"' : '';
        s += `<rect x="${x.toFixed(1)}" y="${y}" width="${nw.toFixed(1)}" height="${nh}" style="fill:${fill};stroke:${stroke}" stroke-width="${cur || src ? 2 : 1.5}"/>`;
        s += `<text x="${cx[n.c].toFixed(1)}" y="${ROWY[n.r] - 4}" text-anchor="middle" class="tb" ${tf}>${n.t}</text>`;
        s += `<text x="${cx[n.c].toFixed(1)}" y="${ROWY[n.r] + 15}" text-anchor="middle" class="tm" ${tf}>${n.s}</text>`;
      });
      s += arrow(st, true);
      svg.innerHTML = s;

      $('pk-n').textContent = `第 ${i + 1} / ${steps.length} 步`;
      $('pk-h').textContent = st.h;
      $('pk-d').textContent = st.d;
      $('pk-z').textContent = ZONE[N[st.b].r];
      const upto = steps.slice(0, i + 1);
      $('pk-dma').textContent = upto.filter(x => x.dma).length;
      $('pk-cpu').textContent = upto.filter(x => x.cpu).length;
      $('pk-prev').disabled = i === 0;
      $('pk-next').disabled = i === steps.length - 1;
    };

    const stop = () => { clearInterval(timer); timer = 0; $('pk-play').setAttribute('aria-pressed', 'false'); $('pk-play').textContent = '自动播放'; };
    const go = d => { i = Math.max(0, Math.min(STEPS[mode].length - 1, i + d)); draw(); };
    const start = () => {
      if (i >= STEPS[mode].length - 1) i = 0;
      draw();
      $('pk-play').setAttribute('aria-pressed', 'true'); $('pk-play').textContent = '暂停';
      timer = setInterval(() => {
        if (!vis) return;
        if (i >= STEPS[mode].length - 1) { stop(); return; }
        go(1);
      }, 2600);
    };
    $('pk-prev').addEventListener('click', () => { stop(); go(-1); });
    $('pk-next').addEventListener('click', () => { stop(); go(1); });
    $('pk-play').addEventListener('click', () => { timer ? stop() : start(); });
    M.seg('pk-mode', ds => { stop(); mode = ds.m; i = 0; draw(); });
    visible(svg, v => { vis = v; });
    watch(fig, draw);
    draw();
  });
}
