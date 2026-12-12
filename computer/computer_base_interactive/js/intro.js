// 首屏七层、八条主线、依赖图、掌握程度自测
{
const { $ } = M;

// ---------- 首屏：一行代码穿过七层 ----------
M.safe('stack', () => {
  const box = $('stack'), lis = [...box.children];
  let cur = 0, timer = null;
  const set = (i, focus) => {
    cur = (i + lis.length) % lis.length;
    lis.forEach((li, j) => {
      li.classList.toggle('on', j === cur);
      li.querySelector('.sl').setAttribute('aria-expanded', j === cur);
    });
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
    set(0);
    if (M.RM()) return;
    $('stk-play').textContent = '暂停';
    timer = setInterval(() => { if (cur === lis.length - 1) return stop(); set(cur + 1); }, 2600);
  });
  set(0);
});

// ---------- 八条主线 ----------
const LINES = [
  { n: '主线一：从信息到物理计算',
    s: [['信息'], ['二进制表示', 'd-bits'], ['布尔逻辑', 'd-nand'], ['逻辑门', 'd-nand'], ['组合逻辑与时序逻辑', 'd-adder'], ['ALU、寄存器和控制电路', 'd-ff']],
    why: '计算机必须先把信息转化为可表示的状态，再通过电路对这些状态进行操作。',
    plain: '先把世界翻译成 0 和 1，再造出能摆弄 0 和 1 的开关电路。好比先发明文字，再造印刷机。' },
  { n: '主线二：从硬件组件到处理器',
    s: [['逻辑门', 'd-nand'], ['加法器 / 多路选择器', 'd-adder'], ['ALU / 寄存器', 'd-ff'], ['数据通路', 'd-cpu'], ['控制单元', 'd-cpu'], ['CPU', 'd-cpu']],
    why: '复杂硬件由简单组件组合而成。处理器不是单个神秘部件，而是计算、存储和控制电路的组织结果。',
    plain: 'CPU 不是黑盒，而是一层层积木拼出来的：门拼成加法器，加法器拼成 ALU，再配上寄存器和一个调度员（控制单元）。' },
  { n: '主线三：从指令到程序执行',
    s: [['高级语言'], ['编译器'], ['汇编 / 机器码', 'd-cpu'], ['ISA', 'd-cpu'], ['CPU 取指、译码、执行', 'd-cpu'], ['程序状态变化', 'd-cpu']],
    why: '程序必须被转换为处理器能够识别的指令；ISA 定义软件与处理器之间的接口。',
    plain: '你写的 Java 要经过几道翻译才变成 CPU 的“母语”；ISA 就是双方签好的那份合同，翻译只要守合同就行。' },
  { n: '主线四：从局部性到存储层次',
    s: [['程序访问行为'], ['时间局部性 / 空间局部性', 'd-cache'], ['Cache', 'd-cache'], ['多级缓存', 'd-pyramid'], ['DRAM', 'd-pyramid'], ['持久化存储', 'd-pyramid']],
    why: '不同存储介质的速度、容量和成本不同。利用程序访问的局部性，可以用小而快的存储层缓存大而慢的存储层中的数据。',
    plain: '程序总爱反复用同一批数据，所以把它们放在手边的小抽屉里，就能让整个仓库“看起来”都很快。和用 Redis 挡在 MySQL 前面是同一个道理。' },
  { n: '主线五：从地址到虚拟内存',
    s: [['程序使用虚拟地址', 'd-vm'], ['TLB 查询', 'd-vm'], ['页表遍历', 'd-vm'], ['物理地址', 'd-vm'], ['Cache / DRAM', 'd-cache']],
    why: '虚拟内存将程序使用的地址空间与实际物理内存组织分离，提供隔离、保护和灵活管理能力。若页面尚未建立映射或不在内存中，会触发缺页异常，由操作系统参与处理。',
    plain: '每个程序拿到的都是“房卡上的房号”，由硬件前台（MMU）翻译成真实房间；于是谁也进不了别人的房间，房间不够时还能先把东西暂存到仓库（磁盘）。' },
  { n: '主线六：从设备到 I/O',
    s: [['应用程序'], ['系统调用', 'd-packet'], ['内核 I/O 子系统', 'd-packet'], ['设备驱动', 'd-packet'], ['设备控制器', 'd-io'], ['设备', 'd-io']],
    why: '外设具有不同的控制方式和速度，操作系统与驱动程序提供统一接口，并协调数据传输和完成通知。数据传输可能结合轮询、中断、DMA、缓存和异步完成机制。',
    plain: '程序不直接碰网卡和磁盘，而是层层委托：内核找驱动，驱动指挥设备，设备干完再打电话（中断）回来报告。' },
  { n: '主线七：从单核到并行系统',
    s: [['单条指令执行', 'd-cpu'], ['流水线', 'd-pipe'], ['指令级并行', 'd-pipe'], ['多核 CPU', 'd-mesi'], ['SIMD / GPU', 'd-gpu'], ['异构计算', 'd-gpu']],
    why: '性能提升不只依赖提高时钟频率，也可以通过重叠执行、多个核心和专用计算单元扩展吞吐量，但并行会带来同步、通信和一致性成本。',
    plain: '一个人干不过来，就流水作业、多雇几个人、再请专业团队；可人一多，开会和对账的成本也跟着上来了。' },
  { n: '主线八：从系统机制到性能工程',
    s: [['应用工作负载'], ['CPU / 内存 / I/O 行为', 'd-roof'], ['性能计数器与剖析工具', 'd-roof'], ['定位瓶颈', 'd-roof'], ['架构或代码优化'], ['基准测试验证']],
    why: '性能优化必须从测量出发。不能仅凭 CPU 使用率或主观感觉判断瓶颈。',
    plain: '先量再改：像医生先拍片再开药，而不是看你脸色就下判断。' },
];
M.safe('ln-body', () => {
  const body = $('ln-body');
  const show = i => {
    const L = LINES[i];
    body.innerHTML = `<h3 style="margin-top:22px">${L.n}</h3>
      <ol class="chain">${L.s.map(([t, h]) => `<li>${h ? `<a href="#${h}">${t}<small>演示</small></a>` : `<span>${t}</span>`}</li>`).join('')}</ol>
      <div class="lnx"><p><b>原文的逻辑</b>${L.why}</p><p><b>通俗地说</b>${L.plain}</p></div>`;
  };
  M.seg('ln-seg', d => show(+d.i));
  show(0);
});

// ---------- 前置依赖图 ----------
M.safe('d-dep', () => {
  const N = [
    ['A', '数制与数据表示', 0, 0, 'd-bits'], ['B', '布尔逻辑', 0, 1, 'd-nand'], ['C', '数字电路', 0, 2, 'd-adder'],
    ['D', '寄存器 / ALU', 0, 3, 'd-ff'], ['E', 'CPU 数据通路', 0, 4, 'd-cpu'], ['F', 'ISA / 指令执行', 0, 5, 'd-cpu'],
    ['G', '汇编与机器级程序', 0, 6, 'd-cpu'], ['H', '程序加载与运行', 0, 7, 'd-boot'],
    ['I', '存储层次 / Cache', 1, 5, 'd-cache'], ['J', '虚拟内存 / MMU', 1, 6, 'd-vm'], ['K', 'OS 内存管理', 1, 7, 'd-vm'],
    ['L', '设备控制与中断', 2, 3, 'd-io'], ['M', 'DMA / I/O', 2, 4, 'd-io'], ['N', '驱动与内核 I/O', 2, 5, 'd-packet'],
    ['O', '并发 / 多核 / 虚拟化', 1, 8, 'd-mesi'], ['P', '性能分析与优化', 1, 9, 'd-roof'],
  ];
  const E = ['AB', 'BC', 'CD', 'DE', 'EF', 'FG', 'GH', 'EI', 'IJ', 'JK', 'FK', 'CL', 'LM', 'MN', 'KO', 'NO', 'OP'];
  const byId = Object.fromEntries(N.map(n => [n[0], n]));
  const anc = id => { const s = new Set(), st = [id]; while (st.length) { const x = st.pop(); E.forEach(e => { if (e[1] === x && !s.has(e[0])) { s.add(e[0]); st.push(e[0]); } }); } return s; };
  const svg = $('dep-svg'), cap = $('dep-cap');
  let cur = 'K';
  const draw = () => {
    const RH = 50, NH = 34;
    const [w] = M.svgSize(svg, 10 * RH + 12);
    const cw = w / 3, nw = Math.min(cw - 14, 190);
    const pos = n => [cw * n[2] + cw / 2, 8 + n[3] * RH];
    const pre = anc(cur);
    const edges = E.map(e => {
      const [x1, y1] = pos(byId[e[0]]), [x2, y2] = pos(byId[e[1]]);
      const a = y1 + NH, b = y2 - 2, m = (a + b) / 2;
      const on = (pre.has(e[0]) || e[0] === cur) && (pre.has(e[1]) || e[1] === cur);
      return `<path class="e${on ? ' pre' : ''}" marker-end="url(#${on ? 'ah2' : 'ah'})" d="M${x1},${a} C${x1},${m} ${x2},${m} ${x2},${b}"/>`;
    }).join('');
    const nodes = N.map(n => {
      const [x, y] = pos(n), c = n[0] === cur ? ' cur' : pre.has(n[0]) ? ' pre' : '';
      return `<g class="dn${c}" data-id="${n[0]}" tabindex="0" role="button" aria-label="${n[1]}"><rect x="${x - nw / 2}" y="${y}" width="${nw}" height="${NH}" rx="3"/><text x="${x}" y="${y + NH / 2 + 5}" text-anchor="middle">${n[1]}</text></g>`;
    }).join('');
    svg.innerHTML = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" class="f-mute"/></marker><marker id="ah2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" class="f-red"/></marker></defs>${edges}${nodes}`;
    const n = byId[cur], list = N.filter(x => pre.has(x[0])).map(x => x[1]);
    cap.innerHTML = list.length
      ? `要学「<b>${n[1]}</b>」，先掌握这 ${list.length} 项：${list.join('、')}。<a href="#${n[4]}">去看相关演示</a>`
      : `「<b>${n[1]}</b>」是起点，没有前置知识。<a href="#${n[4]}">去看相关演示</a>`;
  };
  const pick = g => { if (!g) return; cur = g.dataset.id; draw(); svg.querySelector(`[data-id="${cur}"]`)?.focus({ preventScroll: true }); };
  svg.addEventListener('click', e => pick(e.target.closest('.dn')));
  svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e.target.closest('.dn')); } });
  M.watch(svg, draw);
  draw();
});

// ---------- 掌握程度自测 ----------
M.safe('d-level', () => {
  const NEXT = {
    1: '下一步：挑一个机制（比如 Cache 或虚拟内存），把它的工作过程讲清楚。本页每个演示都是为这一步准备的。',
    2: '下一步：把两个模块连起来讲。比如一次 read() 怎样从系统调用一路走到驱动、DMA 和中断，再回到你的程序。',
    3: '下一步：动手验证。用 objdump、strace、perf 在真机上亲眼看到你讲的那条链路。',
    4: '下一步：做一次有数据支撑的权衡分析，比如某个服务到底卡在 CPU、内存还是 I/O，改了之后用基准测试证明。',
    5: '下一步：跟踪前沿（Chiplet、AI 加速器、存内计算……），并把新结论连回已有的知识网络。',
  };
  const bs = [...$('lv').querySelectorAll('.lvb')], msg = $('lv-msg');
  const set = (l, save) => {
    bs.forEach(b => { const v = +b.dataset.l; b.setAttribute('aria-pressed', v === l); b.classList.toggle('below', v < l); });
    msg.textContent = `你在 Level ${l}。${NEXT[l]}`;
    if (save) try { localStorage.setItem('cbi-level', l); } catch (e) {}
  };
  $('lv').addEventListener('click', e => { const b = e.target.closest('.lvb'); if (b) set(+b.dataset.l, true); });
  let saved = null;
  try { saved = +localStorage.getItem('cbi-level'); } catch (e) {}
  if (saved >= 1 && saved <= 5) set(saved);
});
}
