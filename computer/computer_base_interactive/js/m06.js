// M06 系统软件与操作系统：d-boot（开机到 main）、d-sched（CPU 调度）、d-iso（线程 / 进程 / 容器 / 虚拟机）
{
  const { $, safe, svgSize, watch, visible, RM, fmt, pct } = M;

  M.term('cow', { n: '写时复制（Copy-on-Write）', d: 'fork 时并不真的复制内存：父子进程先共用同一批物理页，并都设为只读；谁要写某一页，才单独为谁复制一份。', a: '合租时共用一本书，谁想在书上做笔记，才去复印一份自己的。', m: 'M06' });
  M.term('forkexec', { n: 'fork / execve', d: 'Unix 启动新程序分两步：fork 复制出一个几乎一模一样的子进程，execve 再把子进程的内容整个换成新程序。', a: '先克隆一个员工，再给他换上新岗位的工作手册。', m: 'M06' });
  M.term('init', { n: 'init / systemd（PID 1）', d: '内核启动的第一个用户进程，负责拉起其他系统服务，所有用户进程都是它的子孙。', m: 'M06' });
  M.term('hwvirt', { n: '硬件虚拟化（VT-x / AMD-V）', d: 'CPU 提供的扩展功能：虚拟机里的内核可以直接在 CPU 上运行，碰到敏感操作时，由硬件自动交给 Hypervisor 处理。', a: '给访客一张临时工牌，进普通区域畅通无阻，进机房会被保安拦下来登记。', m: 'M06' });
  M.term('schedmetric', { n: '周转时间、等待时间、响应时间', d: '周转时间 = 完成时刻 − 到达时刻；等待时间 = 周转时间 − 真正在 CPU 上运行的时间；响应时间 = 第一次运行的时刻 − 到达时刻。', a: '去餐厅吃饭：周转时间是从进门到吃完，等待时间是除了吃饭以外的所有时间，响应时间是从进门到上第一道菜。', m: 'M06' });

  const v = x => `var(${x})`;

  // ---------------- d-boot ----------------
  safe('d-boot', () => {
    const svg = $('bt-svg'), fig = svg.parentElement;
    const OWN = ['固件', '引导程序', '内核', 'init / systemd', 'shell', 'java 进程'];
    const REG = [
      { k: 'kern', t: '内核空间', s: '用户态不可访问', h: 1.2, f: '--ink', c: '--card' },
      { k: 'stack', t: '栈 ↓', s: '调用帧、局部变量', h: 1, f: '--ss', c: '--ink' },
      { k: 'g1', gap: 1, h: 0.6 },
      { k: 'lib', t: '共享库 / mmap 区', s: 'libc、libjvm、Java 堆', h: 1.2, f: '--ss', c: '--ink' },
      { k: 'g2', gap: 1, h: 0.6 },
      { k: 'heap', t: '堆 ↑', s: 'malloc 分配', h: 0.9, f: '--ss', c: '--ink' },
      { k: 'data', t: '数据段', s: '全局变量', h: 0.7, f: '--rs', c: '--ink' },
      { k: 'text', t: '代码段', s: '机器指令，只读', h: 0.9, f: '--rs', c: '--ink' },
      { k: 'null', t: '0 附近不映射', s: '', h: 0.5, f: '', c: '--mute' },
    ];
    const ALL = REG.filter(r => !r.gap).map(r => r.k);
    const E1 = ['kern', 'text', 'data', 'null'], E2 = [...E1, 'lib'], E3 = [...E2, 'heap', 'stack'];
    const ST = [
      { o: 0, p: 'fw', mem: [], h: '按下电源', d: '电源稳定后，CPU 复位，从一个固定的地址取第一条指令。这个地址指向主板闪存芯片里的固件，此时内存里还是空的。' },
      { o: 0, p: 'fw', mem: [], h: '固件 BIOS / UEFI 自检', d: '固件先做开机自检（POST），检查内存、初始化芯片组和设备，再按启动顺序找到启动盘，把上面的引导程序读进内存。UEFI 还能做“安全启动”，只运行带有效签名的引导程序。' },
      { o: 1, p: 'fw', mem: [], h: '引导程序选择内核', d: '引导程序（比如 GRUB）读取配置、显示启动菜单，把内核映像和初始内存盘 initramfs 加载进内存，然后跳到内核入口，交出控制权。' },
      { o: 2, p: 0, mem: [], h: '内核接管', d: '内核先解压自己，建立页表并打开分页。从这一刻起，CPU 发出的都是虚拟地址，内核以最高特权级 Ring 0 运行。' },
      { o: 2, p: 0, mem: [], h: '内核初始化', d: '依次初始化内存管理、进程调度器、中断向量表和定时器，探测硬件、加载驱动，最后挂载根文件系统“/”。' },
      { o: 3, p: 3, mem: [], h: '第一个用户进程 PID 1', d: '内核创建第一个用户进程 init（现代 Linux 上多半是 systemd），并让 CPU 切换到用户态 Ring 3 来运行它。此后所有的用户进程都是它的子孙。' },
      { o: 4, p: 3, mem: [], h: 'shell 等你输入命令', d: 'systemd 拉起各种服务和登录界面。登录后你得到一个 shell，输入：java -jar app.jar。' },
      { o: 4, p: 'sys', mem: 'copy', h: 'fork()：一次系统调用', d: 'shell 调用 fork() 复制出一个子进程。fork 是一次系统调用：程序把调用编号放进寄存器，执行 syscall 指令，CPU 由硬件切到 Ring 0，跳到内核登记好的入口。内核复制进程描述符和页表（写时复制，并不真的复制内存），再用 sysret 回到 Ring 3。' },
      { o: 5, p: 'sys', mem: E1, h: 'execve()：装入 ELF', d: '子进程调用 execve("/usr/bin/java")，又一次进入内核。内核读出 ELF 文件头，丢掉从 shell 复制来的旧地址空间，按 ELF 的描述建立新的：代码段（只读、可执行）和数据段。内核空间则映射在每个进程的高地址处。' },
      { o: 5, p: 3, mem: E2, h: '动态链接器补齐共享库', d: 'ELF 里写着“需要解释器 ld-linux.so”，内核把它也映射进来，并先让它运行。它再把 libc、libjvm 等共享库映射进地址空间，把函数地址填进跳转表。' },
      { o: 5, p: 3, mem: E3, h: '准备好栈和堆', d: '内核已经在高地址处放好了用户栈，里面有命令行参数和环境变量；堆紧接在数据段之后，向上增长。JVM 启动后还会用 mmap 申请一大块虚拟内存作为 Java 堆。' },
      { o: 5, p: 3, mem: ALL, pc: 1, h: '进入 main()', d: '动态链接器跳到程序入口 _start，C 运行库初始化完成后调用 main()。对 Java 来说，这是 JVM 自己的 main：它接着加载类、启动 JIT 编译器，最后才执行你写的 public static void main。' },
    ];
    const RING = {
      fw: '固件和引导阶段：CPU 以最高权限运行，还没有“用户态”这回事（外圈 Ring 3 尚未启用）。',
      0: '内核态 Ring 0：可以执行所有指令，访问全部内存和设备。',
      3: '用户态 Ring 3：特权指令和内核内存都碰不得，要办事只能发起系统调用。',
      sys: '系统调用：在 Ring 3 执行 syscall 指令 → 硬件切到 Ring 0，进入内核入口 → 内核办完事，用 sysret 回到 Ring 3。',
    };
    let i = 0, timer = 0, vis = false;

    // 宽屏：左环右地址空间；窄屏：环在上、地址空间在下
    const geo = w => {
      if (w >= 520) {
        const half = w * 0.42, r = Math.min(half / 2 - 8, 120), H = Math.max(2 * r + 64, 360);
        return { r, cx: half / 2, cy: r + 14, H, x0: half + 30, x1: w - 4, top: 24, bot: H - 20 };
      }
      const r = Math.min(w / 2 - 16, 110), cy = r + 10, top = cy + r + 34;
      return { r, cx: w / 2, cy, H: top + 340, x0: 44, x1: w - 4, top, bot: top + 320 };
    };
    const pol = (g, f, deg) => [g.cx + f * g.r * Math.cos(deg * Math.PI / 180), g.cy + f * g.r * Math.sin(deg * Math.PI / 180)];
    const f1 = n => n.toFixed(1);

    const draw = () => {
      const st = ST[i];
      const [w, H] = svgSize(svg, ww => geo(ww).H);
      const g = geo(w);
      let s = `<defs><marker id="bt-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" style="fill:var(--red)"/></marker></defs>`;
      // 特权级环
      const RF = [1, 0.8, 0.64, 0.46], RFILL = ['--ss', '--pale', '--pale', '--rs'];
      RF.forEach((f, j) => {
        const op = j === 0 && st.p === 'fw' ? ' opacity="0.35"' : '';
        s += `<circle cx="${f1(g.cx)}" cy="${f1(g.cy)}" r="${f1(f * g.r)}" style="fill:${v(RFILL[j])};stroke:var(--rule)" stroke-width="1.5"${op}/>`;
      });
      s += `<text x="${f1(g.cx)}" y="${f1(g.cy - 6)}" text-anchor="middle" class="tb">Ring 0</text>`;
      s += `<text x="${f1(g.cx)}" y="${f1(g.cy + 12)}" text-anchor="middle">内核态</text>`;
      s += `<text x="${f1(g.cx)}" y="${f1(g.cy + 0.72 * g.r + 4)}" text-anchor="middle" class="tm">Ring 1、2 闲置</text>`;
      s += `<text x="${f1(g.cx)}" y="${f1(g.cy + 0.9 * g.r + 5)}" text-anchor="middle" class="tb"${st.p === 'fw' ? ' opacity="0.35"' : ''}>Ring 3 用户态</text>`;
      const K = [g.cx, g.cy + 0.3 * g.r], U = pol(g, 0.9, 200);
      if (st.p === 'sys') {
        const a1 = pol(g, 0.92, -65), a2 = pol(g, 0.5, -65), b1 = pol(g, 0.5, -25), b2 = pol(g, 0.92, -25);
        s += `<line x1="${f1(a1[0])}" y1="${f1(a1[1])}" x2="${f1(a2[0])}" y2="${f1(a2[1])}" class="s-red" stroke-width="2.5" marker-end="url(#bt-ah)"/>`;
        s += `<line x1="${f1(b1[0])}" y1="${f1(b1[1])}" x2="${f1(b2[0])}" y2="${f1(b2[1])}" class="s-red" stroke-width="2.5" marker-end="url(#bt-ah)"/>`;
        const la = pol(g, 0.7, -65), lb = pol(g, 0.7, -25);
        s += `<text x="${f1(la[0] - 6)}" y="${f1(la[1])}" text-anchor="end" class="tr tb halo">syscall</text>`;
        s += `<text x="${f1(lb[0] + 6)}" y="${f1(lb[1] + 4)}" class="tr tb halo">sysret</text>`;
        const P = [pol(g, 0.9, -65), pol(g, 0.33, -65), pol(g, 0.33, -25), pol(g, 0.9, -25), pol(g, 0.9, -65)];
        const [x0, y0] = P[1];
        const anim = RM() ? '' :
          `<animate attributeName="cx" dur="2.6s" repeatCount="indefinite" values="${P.map(p => f1(p[0])).join(';')}" keyTimes="0;0.35;0.5;0.85;1"/>` +
          `<animate attributeName="cy" dur="2.6s" repeatCount="indefinite" values="${P.map(p => f1(p[1])).join(';')}" keyTimes="0;0.35;0.5;0.85;1"/>`;
        s += `<circle cx="${f1(x0)}" cy="${f1(y0)}" r="7" class="f-red s-card" stroke-width="2">${anim}</circle>`;
      } else {
        const [dx, dy] = st.p === 3 ? U : K;
        s += `<circle cx="${f1(dx)}" cy="${f1(dy)}" r="7" class="f-red s-card" stroke-width="2"/>`;
      }
      // 地址空间
      const { x0, x1, top, bot } = g;
      s += `<text x="${f1(x0)}" y="${top - 9}" class="tb">进程地址空间</text><text x="${f1(x1)}" y="${top - 9}" text-anchor="end" class="tm">高地址</text>`;
      s += `<text x="${f1(x1)}" y="${H - 5}" text-anchor="end" class="tm">低地址</text>`;
      const unit = (bot - top) / REG.reduce((a, r) => a + r.h, 0);
      const prev = i ? ST[i - 1].mem : [];
      const cx2 = (x0 + x1) / 2;
      let y = top;
      if (!st.mem.length) {
        s += `<rect x="${f1(x0)}" y="${top}" width="${f1(x1 - x0)}" height="${f1(bot - top)}" class="f-no s-rule" stroke-width="1.5" stroke-dasharray="5 4"/>`;
        s += `<text x="${f1(cx2)}" y="${f1((top + bot) / 2)}" text-anchor="middle" class="tm">还没有这个进程</text>`;
      } else {
        const copy = st.mem === 'copy';
        REG.forEach(r => {
          const hh = r.h * unit, cy = y + hh / 2;
          if (r.gap) {
            s += `<line x1="${f1(x0)}" x2="${f1(x0)}" y1="${f1(y)}" y2="${f1(y + hh)}" class="s-rule" stroke-dasharray="3 3"/><line x1="${f1(x1)}" x2="${f1(x1)}" y1="${f1(y)}" y2="${f1(y + hh)}" class="s-rule" stroke-dasharray="3 3"/>`;
          } else {
            const on = copy || st.mem.includes(r.k);
            const isNew = on && !copy && (prev === 'copy' || !prev.includes(r.k));
            const pcHit = st.pc && r.k === 'text';
            if (!on) {
              s += `<rect x="${f1(x0)}" y="${f1(y)}" width="${f1(x1 - x0)}" height="${f1(hh)}" class="f-no s-rule" stroke-dasharray="4 3"/>`;
            } else {
              const fill = pcHit ? v('--red') : r.f ? v(r.f) : 'none';
              const tc = pcHit ? v('--card') : v(r.c);
              const stroke = isNew ? 'var(--red)' : 'var(--rule)';
              const op = copy ? ' opacity="0.4"' : '';
              s += `<rect x="${f1(x0)}" y="${f1(y)}" width="${f1(x1 - x0)}" height="${f1(hh)}" style="fill:${fill};stroke:${stroke}" stroke-width="${isNew ? 2.5 : 1}"${r.f ? '' : ' stroke-dasharray="4 3"'}${op}/>`;
              if (!copy) {
                const two = hh >= 36 && r.s;
                s += `<text x="${f1(cx2)}" y="${f1(two ? cy - 3 : cy + 5)}" text-anchor="middle" class="${r.f ? 'tb' : ''}" style="fill:${tc};font-size:${r.f ? 14 : 13}px">${r.t}</text>`;
                if (two) s += `<text x="${f1(cx2)}" y="${f1(cy + 13)}" text-anchor="middle" style="fill:${tc};font-size:13px">${r.s}</text>`;
              }
              if (pcHit) s += `<text x="${f1(x0 - 4)}" y="${f1(cy + 5)}" text-anchor="end" class="tr tb">PC →</text>`;
            }
          }
          y += hh;
        });
        if (copy) {
          s += `<text x="${f1(cx2)}" y="${f1((top + bot) / 2 - 4)}" text-anchor="middle" class="tb halo">shell 的副本</text>`;
          s += `<text x="${f1(cx2)}" y="${f1((top + bot) / 2 + 14)}" text-anchor="middle" class="halo">写时复制，暂不真拷贝</text>`;
        }
      }
      svg.innerHTML = s;

      $('bt-chain').innerHTML = OWN.map((n, j) => `<span class="${j < st.o ? 'done' : j === st.o ? 'on' : ''}">${n}</span>`).join('<i aria-hidden="true">→</i>');
      $('bt-ring').textContent = RING[st.p];
      $('bt-n').textContent = `第 ${i + 1} / ${ST.length} 步`;
      $('bt-h').textContent = st.h;
      $('bt-d').textContent = st.d;
      $('bt-s').value = i + 1;
      document.querySelector('output[for="bt-s"]').textContent = `${i + 1} / ${ST.length}`;
      $('bt-prev').disabled = i === 0;
      $('bt-next').disabled = i === ST.length - 1;
    };

    const stop = () => { clearInterval(timer); timer = 0; $('bt-play').setAttribute('aria-pressed', 'false'); $('bt-play').textContent = '自动播放'; };
    const go = d => { i = Math.max(0, Math.min(ST.length - 1, i + d)); draw(); };
    $('bt-prev').addEventListener('click', () => { stop(); go(-1); });
    $('bt-next').addEventListener('click', () => { stop(); go(1); });
    $('bt-play').addEventListener('click', () => {
      if (timer) { stop(); return; }
      if (i >= ST.length - 1) i = 0;
      draw();
      $('bt-play').setAttribute('aria-pressed', 'true'); $('bt-play').textContent = '暂停';
      timer = setInterval(() => { if (!vis) return; if (i >= ST.length - 1) { stop(); return; } go(1); }, 2800);
    });
    M.range('bt-s', val => { stop(); i = val - 1; draw(); });
    visible(svg, x => { vis = x; });
    watch(fig, draw);
    draw();
  });

  // ---------------- d-sched ----------------
  safe('d-sched', () => {
    const svg = $('sc-svg'), fig = svg.parentElement, tab = $('sc-tab');
    const EX = [[0, 7], [1, 3], [2, 8], [4, 2], [6, 4]];
    const COLS = [['--slate', '--card'], ['--red', '--card'], ['--ink', '--card'], ['--mute', '--card'], ['--rs', '--ink']];
    const CS = [0, 0.5, 1, 1.5, 2];
    let P = EX.map(([at, bt]) => ({ at, bt })), alg = 'rr', q = 2, cs = 0.5;

    tab.innerHTML = `<thead><tr><th>进程</th><th>到达</th><th>需要 CPU</th><th>完成</th><th>周转</th><th>等待</th><th>响应</th></tr></thead><tbody>${P.map((p, k) =>
      `<tr><td><i class="m06-pc" style="background:var(${COLS[k][0]})"></i>P${k + 1}</td>` +
      `<td><input type="number" id="sc-at${k}" min="0" max="30" step="1" inputmode="numeric" aria-label="P${k + 1} 到达时刻"></td>` +
      `<td><input type="number" id="sc-bt${k}" min="1" max="20" step="1" inputmode="numeric" aria-label="P${k + 1} 需要的 CPU 时间"></td>` +
      `<td id="sc-f${k}"></td><td id="sc-t${k}"></td><td id="sc-w${k}"></td><td id="sc-r${k}"></td></tr>`).join('')}</tbody>`;
    const fill = () => P.forEach((p, k) => { $('sc-at' + k).value = p.at; $('sc-bt' + k).value = p.bt; });

    const sim = () => {
      const n = P.length, rem = P.map(p => p.bt), fin = Array(n).fill(0), first = Array(n).fill(null), segs = [];
      let t = 0, last = -1, sw = 0;
      const runOn = (k, d) => {
        if (last !== -1 && last !== k) { sw++; if (cs > 0) { segs.push({ k: 'cs', s: t, e: t + cs }); t += cs; } }
        if (first[k] === null) first[k] = t;
        segs.push({ k: 'run', p: k, s: t, e: t + d });
        t += d; rem[k] -= d; last = k;
      };
      const idleTo = nt => { if (nt > t) { segs.push({ k: 'idle', s: t, e: nt }); t = nt; } };
      if (alg === 'rr') {
        const order = [...P.keys()].sort((a, b) => P[a].at - P[b].at || a - b), qu = [];
        let ai = 0, done = 0;
        const admit = () => { while (ai < n && P[order[ai]].at <= t + 1e-9) qu.push(order[ai++]); };
        admit();
        while (done < n) {
          if (!qu.length) { idleTo(P[order[ai]].at); admit(); continue; }
          const k = qu.shift();
          runOn(k, Math.min(q, rem[k]));
          admit();
          if (rem[k] > 1e-9) qu.push(k); else { fin[k] = t; done++; }
        }
      } else {
        const left = new Set(P.keys());
        while (left.size) {
          const ready = [...left].filter(k => P[k].at <= t + 1e-9);
          if (!ready.length) { idleTo(Math.min(...[...left].map(k => P[k].at))); continue; }
          ready.sort((a, b) => alg === 'sjf' ? (P[a].bt - P[b].bt || P[a].at - P[b].at || a - b) : (P[a].at - P[b].at || a - b));
          const k = ready[0];
          runOn(k, rem[k]); fin[k] = t; left.delete(k);
        }
      }
      return { segs, fin, first, sw, end: t };
    };

    const draw = () => {
      const r = sim(), n = P.length, T = r.end || 1;
      const rowH = 22, top = 4, cpuH = 28, py0 = top + cpuH + 16;
      const [w, H] = svgSize(svg, py0 + n * rowH + 26);
      const L = 34, R0 = w - 8, x = t => L + t / T * (R0 - L);
      const R = (a, b, y, h, f, extra = '') => `<rect x="${x(a).toFixed(1)}" y="${y}" width="${Math.max(1, x(b) - x(a)).toFixed(1)}" height="${h}" style="fill:${f}" ${extra}/>`;
      let s = `<text x="0" y="${top + 19}" class="tb">CPU</text>`;
      r.segs.forEach(g => {
        const ww = x(g.e) - x(g.s), mx = ((x(g.s) + x(g.e)) / 2).toFixed(1);
        if (g.k === 'run') {
          s += R(g.s, g.e, top, cpuH, v(COLS[g.p][0]), 'class="s-card" stroke-width="1"');
          if (ww > 22) s += `<text x="${mx}" y="${top + 19}" text-anchor="middle" class="tb" style="fill:${v(COLS[g.p][1])}">P${g.p + 1}</text>`;
        } else if (g.k === 'cs') {
          s += R(g.s, g.e, top, cpuH, 'var(--rule)');
        } else {
          s += R(g.s, g.e, top + 1, cpuH - 2, 'none', 'class="s-rule" stroke-dasharray="4 3"');
          if (ww > 36) s += `<text x="${mx}" y="${top + 19}" text-anchor="middle" class="tm">空闲</text>`;
        }
      });
      P.forEach((p, k) => {
        const y = py0 + k * rowH;
        s += `<text x="0" y="${y + 12}" class="tm">P${k + 1}</text>`;
        s += R(p.at, r.fin[k], y, 14, 'var(--pale)', 'class="s-rule" stroke-width="1"');
        r.segs.forEach(g => { if (g.k === 'run' && g.p === k) s += R(g.s, g.e, y, 14, v(COLS[k][0])); });
        s += `<line x1="${x(p.at).toFixed(1)}" x2="${x(p.at).toFixed(1)}" y1="${y - 3}" y2="${y + 17}" class="s-ink" stroke-width="2"/>`;
      });
      const ay = py0 + n * rowH + 2, step = T <= 16 ? 2 : T <= 40 ? 5 : 10;
      s += `<line x1="${L}" x2="${R0}" y1="${ay}" y2="${ay}" class="s-rule"/>`;
      for (let t = 0; t <= T + 1e-9; t += step) {
        if (x(t) > R0 - 18 && t > 0) break;
        s += `<line x1="${x(t).toFixed(1)}" x2="${x(t).toFixed(1)}" y1="${ay}" y2="${ay + 4}" class="s-mute"/><text x="${x(t).toFixed(1)}" y="${ay + 18}" text-anchor="middle" class="tm">${t}</text>`;
      }
      s += `<text x="${R0}" y="${ay + 18}" text-anchor="end" class="tm">ms</text>`;
      svg.innerHTML = s;

      let sw = 0, st = 0, sr = 0;
      P.forEach((p, k) => {
        const tt = r.fin[k] - p.at, wt = tt - p.bt, rt = r.first[k] - p.at;
        sw += wt; st += tt; sr += rt;
        $('sc-f' + k).textContent = fmt(r.fin[k], 1); $('sc-t' + k).textContent = fmt(tt, 1);
        $('sc-w' + k).textContent = fmt(wt, 1); $('sc-r' + k).textContent = fmt(rt, 1);
      });
      $('sc-aw').textContent = fmt(sw / n, 1) + ' ms';
      $('sc-at').textContent = fmt(st / n, 1) + ' ms';
      $('sc-ar').textContent = fmt(sr / n, 1) + ' ms';
      $('sc-n').textContent = r.sw + ' 次';
      const lost = r.sw * cs;
      $('sc-calc').textContent = `全部任务在第 ${fmt(T, 1)} ms 跑完，其中 ${fmt(lost, 1)} ms（${pct(lost / T, 0)}）耗在上下文切换上，这段时间 CPU 没有做任何有用的工作。`;
    };

    P.forEach((_, k) => {
      ['at', 'bt'].forEach(f => {
        $(`sc-${f}${k}`).addEventListener('input', e => {
          const val = Math.round(+e.target.value);
          if (!Number.isFinite(val) || e.target.value === '') return;
          P[k][f] = f === 'at' ? M.clamp(val, 0, 30) : M.clamp(val, 1, 20);
          draw();
        });
      });
    });
    M.seg('sc-alg', ds => {
      alg = ds.a;
      $('sc-qrow').classList.toggle('m06-dim', alg !== 'rr');
      $('sc-q').disabled = alg !== 'rr';
      draw();
    });
    M.range('sc-q', (val, out) => { q = val; out.textContent = val + ' ms'; draw(); })();
    M.range('sc-cs', (val, out) => { cs = CS[val]; out.textContent = cs + ' ms'; draw(); })();
    $('sc-rand').addEventListener('click', () => {
      const ats = [0, ...Array.from({ length: 4 }, () => Math.floor(Math.random() * 9))].sort((a, b) => a - b);
      P = ats.map(at => ({ at, bt: 1 + Math.floor(Math.random() * 9) }));
      fill(); draw();
    });
    $('sc-reset').addEventListener('click', () => { P = EX.map(([at, bt]) => ({ at, bt })); fill(); draw(); });
    fill();
    watch(fig, draw);
    draw();
  });

  // ---------------- d-iso ----------------
  safe('d-iso', () => {
    const ISO = {
      thread: {
        L: [{ own: ['线程 A：自己的栈、寄存器、PC', '线程 B：自己的栈、寄存器、PC'] }, { sh: '同一个进程的地址空间：代码、堆、全局变量、打开的文件' }, { sh: '操作系统内核' }, { hw: '硬件：CPU、内存、磁盘、网卡' }],
        boot: '约几十微秒', lvl: 1, kern: '共用（同一个进程）', as: '共用同一个', crash: '一个线程写坏了堆或者遇到致命错误，整个进程（整个 JVM）一起倒下',
        d: '线程是进程内部的“执行流”。同一个 JVM 里，线程池中的线程共用同一个 Java 堆，所以对象可以直接传来传去；也正因为如此，才需要 synchronized、volatile 来防止数据竞争。每个线程独占的只有自己的栈和寄存器。',
      },
      process: {
        L: [{ own: ['进程 A 的线程', '进程 B 的线程'] }, { own: ['地址空间 A：代码、堆、文件描述符', '地址空间 B：代码、堆、文件描述符'] }, { sh: '操作系统内核（同一个）' }, { hw: '硬件：CPU、内存、磁盘、网卡' }],
        boot: '约 1 毫秒', lvl: 2, kern: '共用', as: '各自独立', crash: '只崩溃它自己，别的进程不受影响',
        d: '每个进程有自己的页表，看到的是独立的虚拟地址空间，A 读不到 B 的内存。进程之间要交换数据，只能借助内核提供的管道、socket、共享内存等进程间通信机制。在同一台机器上跑两个 Java 应用，就是两个 JVM 进程。',
      },
      container: {
        L: [{ own: ['应用进程（比如一个 JVM）', '应用进程'] }, { own: ['镜像：自己的文件系统与运行库', '镜像：自己的文件系统与运行库'] }, { own: ['Namespace 隔离视图 + Cgroups 配额', 'Namespace 隔离视图 + Cgroups 配额'] }, { sh: '宿主机内核（所有容器共用）' }, { hw: '硬件：CPU、内存、磁盘、网卡' }],
        boot: '约 0.1–1 秒', lvl: 3, kern: '共用宿主机内核', as: '各自独立', crash: '影响只限于容器内部；但内核一旦有漏洞，可能波及同一台机器上的所有容器',
        d: '容器本质上是宿主机上的普通进程。内核用 Namespace 让它看到自己的进程号（容器里的 JVM 可能就是 PID 1）、网络、主机名和挂载点，用 Cgroups 限制它能用的 CPU 和内存。Docker 镜像只提供文件系统和运行库，并不包含内核。JDK 10 以后的 JVM 能读出 Cgroups 配额，按容器的限制来决定线程数和堆的大小。',
      },
      vm: {
        L: [{ own: ['应用', '应用'] }, { own: ['客户机内核：完整的操作系统', '客户机内核：可以是另一种系统'] }, { own: ['虚拟硬件：虚拟 CPU、内存、磁盘、网卡', '虚拟硬件'] }, { sh: 'Hypervisor（如 KVM、VMware ESXi）' }, { hw: '硬件：CPU 提供 VT-x / AMD-V 虚拟化支持' }],
        boot: '约数秒到数十秒', lvl: 4, kern: '各自独立，每台虚拟机一个', as: '各自独立（连“物理内存”都是虚拟的）', crash: '只影响这一台虚拟机',
        d: 'Hypervisor 借助 CPU 的硬件虚拟化功能，给每台虚拟机模拟出一整台计算机，里面运行完整的客户机内核，甚至可以一台跑 Linux、另一台跑 Windows。它的隔离最强，代价是每台虚拟机都要启动并占用一整套操作系统。云服务器就是虚拟机，而容器又常常跑在虚拟机里。',
      },
    };
    const esc = M.esc;
    const show = m => {
      const o = ISO[m];
      $('iso-stk').innerHTML = o.L.map(l => l.own
        ? l.own.map(t => `<div class="own">${esc(t)}</div>`).join('')
        : `<div class="${l.hw ? 'hw' : 'sh'}">${esc(l.hw || l.sh)}</div>`).join('');
      $('iso-boot').textContent = o.boot;
      $('iso-lvl').innerHTML = [1, 2, 3, 4].map(k => `<i class="${k <= o.lvl ? 'on' : ''}"></i>`).join('');
      $('iso-lvl').setAttribute('aria-label', `隔离强度 ${o.lvl} / 4`);
      $('iso-kern').textContent = o.kern;
      $('iso-as').textContent = o.as;
      $('iso-crash').textContent = o.crash;
      $('iso-desc').textContent = o.d;
    };
    M.seg('iso-seg', ds => show(ds.m));
    show('container');
  });
}
