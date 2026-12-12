// M03 指令集与处理器架构：玩具 CPU、五级流水线、分支预测
{
const { $, safe, seg, range, watch, visible } = M;

M.term('loaduse', { n: 'load-use 冒险', d: '一条指令刚从内存读数（load），紧接着下一条就要用它。数据要到访存阶段结束才拿到，即使有转发也得停 1 个周期。', a: '快递刚到驿站，你下一秒就要用，至少得等人把它从货架上拿下来。', m: 'M03' });
M.term('flush', { n: '流水线冲刷（flush）', d: '分支猜错后，把已经按错误方向取进流水线的指令全部作废，从正确地址重新取指。损失的周期数约等于从取指到判定分支之间的级数。', m: 'M03' });

/* ---------------- d-cpu：单步执行一台玩具 CPU ---------------- */
safe('d-cpu', () => {
  const B = (v, n) => (v & ((1 << n) - 1)).toString(2).padStart(n, '0');
  const hx = v => '0x' + v.toString(16).toUpperCase().padStart(2, '0');
  // 真实 RV32I 编码
  const OPS = {
    add: { t: 'R', opc: 0b0110011, f3: 0, f7: 0, nm: '寄存器加法' },
    addi: { t: 'I', opc: 0b0010011, f3: 0, nm: '加立即数' },
    lw: { t: 'I', opc: 0b0000011, f3: 2, nm: '从内存读一个字' },
    bne: { t: 'B', opc: 0b1100011, f3: 1, nm: '不相等就跳转' },
    bge: { t: 'B', opc: 0b1100011, f3: 5, nm: '大于等于就跳转' },
    ebreak: { t: 'I', opc: 0b1110011, f3: 0, nm: '系统指令：停机' }
  };
  const enc = x => {
    const o = OPS[x.op]; let f;
    if (o.t === 'R') f = [['f7', B(o.f7, 7)], ['rs2', B(x.rs2, 5)], ['rs1', B(x.rs1, 5)], ['f3', B(o.f3, 3)], ['rd', B(x.rd, 5)], ['op', B(o.opc, 7)]];
    else if (o.t === 'I') f = [['imm', B(x.op === 'ebreak' ? 1 : x.imm, 12)], ['rs1', B(x.rs1 || 0, 5)], ['f3', B(o.f3, 3)], ['rd', B(x.rd || 0, 5)], ['op', B(o.opc, 7)]];
    else { const m = x.imm; f = [['imm', B(m >> 12, 1) + B(m >> 5, 6)], ['rs2', B(x.rs2, 5)], ['rs1', B(x.rs1, 5)], ['f3', B(o.f3, 3)], ['imm', B(m >> 1, 4) + B(m >> 11, 1)], ['op', B(o.opc, 7)]]; }
    return { f, hex: parseInt(f.map(a => a[1]).join(''), 2).toString(16).toUpperCase().padStart(8, '0') };
  };
  const R = n => 'x' + n;
  const asm = x => x.op === 'ebreak' ? 'ebreak'
    : x.op === 'add' ? `add ${R(x.rd)}, ${R(x.rs1)}, ${R(x.rs2)}`
    : x.op === 'addi' ? `addi ${R(x.rd)}, ${R(x.rs1)}, ${x.imm}`
    : x.op === 'lw' ? `lw ${R(x.rd)}, ${x.imm}(${R(x.rs1)})`
    : `${x.op} ${R(x.rs1)}, ${R(x.rs2)}, ${x.to}`;

  const PROGS = [
    { src: ['int sum = 0;', 'for (int i = 5; i > 0; i--)', '    sum += i;', '// 跑完后 sum = 15'],
      al: { 1: 'sum', 2: 'i' }, mem: null, ans: 1, nr: 3,
      code: [
        { op: 'addi', rd: 1, rs1: 0, imm: 0, ln: 0, c: 'sum = 0（汇编里也写作 li x1, 0）' },
        { op: 'addi', rd: 2, rs1: 0, imm: 5, ln: 1, c: 'i = 5' },
        { op: 'add', rd: 1, rs1: 1, rs2: 2, ln: 2, c: 'sum += i', lab: 'loop' },
        { op: 'addi', rd: 2, rs1: 2, imm: -1, ln: 1, c: 'i--' },
        { op: 'bne', rs1: 2, rs2: 0, imm: -8, to: 'loop', ln: 1, c: 'i ≠ 0 就跳回 loop' },
        { op: 'ebreak', ln: 3, c: '程序结束' }
      ] },
    { src: ['int[] a = {3, 9, 4, 7};', 'int max = a[0];', 'for (int i = 1; i < 4; i++)', '    if (a[i] > max) max = a[i];', '// 跑完后 max = 9'],
      al: { 1: '指针', 2: 'max', 3: '剩余', 4: 't' }, mem: [3, 9, 4, 7], ans: 2, nr: 5,
      code: [
        { op: 'addi', rd: 1, rs1: 0, imm: 64, ln: 0, c: '指针 = 数组 a 的地址 0x40' },
        { op: 'lw', rd: 2, rs1: 1, imm: 0, ln: 1, c: 'max = a[0]' },
        { op: 'addi', rd: 3, rs1: 0, imm: 3, ln: 2, c: '还要比较 3 次' },
        { op: 'addi', rd: 1, rs1: 1, imm: 4, ln: 2, c: '指针后移一个 int（4 字节）', lab: 'loop' },
        { op: 'lw', rd: 4, rs1: 1, imm: 0, ln: 3, c: 't = a[i]' },
        { op: 'bge', rs1: 2, rs2: 4, imm: 8, to: 'skip', ln: 3, c: 'max ≥ t 就跳过下一条' },
        { op: 'add', rd: 2, rs1: 4, rs2: 0, ln: 3, c: 'max = t（也写作 mv x2, x4）' },
        { op: 'addi', rd: 3, rs1: 3, imm: -1, ln: 2, c: '剩余次数减 1', lab: 'skip' },
        { op: 'bne', rs1: 3, rs2: 0, imm: -20, to: 'loop', ln: 2, c: '还有就跳回 loop' },
        { op: 'ebreak', ln: 4, c: '程序结束' }
      ] }
  ];
  PROGS.forEach(p => p.code.forEach(x => Object.assign(x, enc(x))));

  const STG = ['取指', '译码', '执行', '访存', '写回'];
  let P = PROGS[0], S;
  const fresh = () => ({ pc: 0, ipc: 0, r: [0, 0, 0, 0, 0], mem: P.mem ? P.mem.slice() : null, k: -1, cyc: 0, ret: 0, x: null, halt: false, msg: '', act: {}, ch: -1, mr: -1, t: {} });
  const rn = i => R(i) + (P.al[i] ? `（${P.al[i]}）` : '');
  const sh = v => v < 0 ? `(${v})` : v;

  function step() {
    if (S.halt) return;
    const k = S.k = (S.k + 1) % 5;
    S.cyc++; S.ch = -1; S.mr = -1;
    if (k === 0) { S.x = P.code[S.pc >> 2]; S.ipc = S.pc; S.t = {}; }
    const x = S.x, t = S.t, o = OPS[x.op];
    if (k === 0) {
      S.msg = `<b>取指</b>：按 PC = ${hx(S.pc)} 到指令内存取出 4 字节机器码 <code>${x.hex}</code>，放进指令寄存器 IR。`;
      S.act = { n: ['pc', 'imem', 'ir'], w: ['pc_imem', 'imem_ir'] };
    } else if (k === 1) {
      if (x.op === 'ebreak') {
        S.halt = true; S.ret++;
        S.msg = `<b>译码</b>：操作码 ${B(o.opc, 7)} 是系统指令 ebreak，程序到此停机。结果：${rn(P.ans)} = ${S.r[P.ans]}。一共 ${S.cyc} 个时钟周期，执行了 ${S.ret} 条指令。`;
        S.act = { n: ['ir', 'cu'], w: ['ir_cu'] };
        return;
      }
      t.a = S.r[x.rs1];
      t.b = o.t === 'I' ? x.imm : S.r[x.rs2];
      const rd = o.t === 'I'
        ? `读出 ${rn(x.rs1)} = ${x.op === 'lw' ? hx(t.a) : t.a}，再取出立即数 ${x.imm}（直接写在指令里的常数）`
        : `读出 ${rn(x.rs1)} = ${t.a}、${rn(x.rs2)} = ${t.b}`;
      S.msg = `<b>译码</b>：控制单元看最低 7 位操作码 ${B(o.opc, 7)}${o.t !== 'I' || x.op === 'lw' ? `（加上 funct3 = ${B(o.f3, 3)}）` : ''}，认出这是「${o.nm}」，据此打开该走的线路；同时从寄存器堆${rd}。`;
      S.act = { n: ['ir', 'cu', 'rf'], w: ['ir_cu', 'ir_rf', 'ctrl'] };
    } else if (k === 2) {
      if (o.t === 'B') {
        t.tk = x.op === 'bne' ? t.a !== t.b : t.a >= t.b;
        t.np = t.tk ? S.pc + x.imm : S.pc + 4;
        const rel = x.op === 'bne' ? (t.tk ? '≠' : '=') : (t.tk ? '≥' : '<');
        t.alu = [`${t.a} ${rel} ${t.b}`, t.tk ? '要跳' : '不跳'];
        S.msg = `<b>执行</b>：ALU 比较 ${t.a} 和 ${t.b}，${t.a} ${rel} ${t.b}，${t.tk ? `条件成立，跳转目标 = ${hx(S.pc)} + ${sh(x.imm)} = ${hx(t.np)}（${x.to}）` : '条件不成立，不跳，顺序执行下一条'}。`;
      } else {
        t.v = t.a + t.b; t.np = S.pc + 4;
        if (x.op === 'lw') { t.alu = [`${hx(t.a)} + ${t.b}`, '= ' + hx(t.v)]; S.msg = `<b>执行</b>：ALU 算出要读的内存地址：${hx(t.a)} + ${t.b} = ${hx(t.v)}。`; }
        else { t.alu = [`${t.a} + ${sh(t.b)}`, '= ' + t.v]; S.msg = `<b>执行</b>：ALU 做加法：${t.a} + ${sh(t.b)} = ${t.v}。`; }
      }
      S.act = { n: ['rf', 'alu'], w: ['rf_alu', 'ctrl'] };
    } else if (k === 3) {
      if (x.op === 'lw') {
        const i = (t.v - 64) >> 2; t.ld = S.mem[i]; S.mr = i;
        S.msg = `<b>访存</b>：按地址 ${hx(t.v)} 到数据内存读出 ${t.ld}（数组 a[${i}]）。`;
        S.act = { n: ['alu', 'dmem'], w: ['alu_dmem', 'ctrl'] };
      } else {
        S.msg = `<b>访存</b>：${x.op} 不读写数据内存，这一步空过。这台玩具 CPU 统一走满 5 步，真实的多周期设计会直接跳过它。`;
        S.act = { n: [], w: [] };
      }
    } else {
      const old = S.pc, w = o.t === 'B' ? null : x.op === 'lw' ? t.ld : t.v;
      if (w !== null && x.rd) { S.r[x.rd] = w; S.ch = x.rd; }
      S.ret++; S.pc = t.np;
      S.msg = (w === null ? '<b>写回</b>：分支指令不写寄存器。' : `<b>写回</b>：把 ${x.rd === 1 && P.mem ? hx(w) : w} 写入 ${rn(x.rd)}。`)
        + `PC ← ${hx(S.pc)}${o.t === 'B' && t.tk ? `，跳回 ${x.to}` : `（${hx(old)} + 4）`}，准备取下一条。`;
      S.act = { n: w === null ? ['pc'] : ['rf', 'pc'], w: w === null ? ['next'] : [x.op === 'lw' ? 'dmem_wb' : 'alu_wb', 'next'] };
    }
  }

  /* ---- 数据通路图 ---- */
  const svg = $('cpu-svg');
  const NM = { pc: 'PC', imem: '指令内存', ir: 'IR', cu: '控制单元', rf: '寄存器堆', alu: 'ALU', dmem: '数据内存' };
  const P2 = pts => 'M' + pts.map(p => p.map(v => Math.round(v * 10) / 10).join(',')).join('L');
  function lay(w) {
    const N = {}, W = {}, L = [];
    let H;
    if (w >= 640) {
      const m = 8, g = 22, bw = (w - 2 * m - 5 * g) / 6, y = 112, h = 76;
      H = 292;
      ['pc', 'imem', 'ir', 'rf', 'alu', 'dmem'].forEach((k, i) => { N[k] = { x: m + i * (bw + g), y, w: bw, h }; });
      N.cu = { x: N.ir.x, y: 14, w: 2 * bw + g, h: 54 };
      const cy = y + h / 2, b = y + h, cx = k => N[k].x + bw / 2, r = k => N[k].x + bw, l = k => N[k].x;
      W.pc_imem = P2([[r('pc'), cy], [l('imem'), cy]]);
      W.imem_ir = P2([[r('imem'), cy], [l('ir'), cy]]);
      W.ir_cu = P2([[cx('ir'), y], [cx('ir'), N.cu.y + N.cu.h]]);
      W.ir_rf = P2([[r('ir'), cy], [l('rf'), cy]]);
      W.rf_alu = P2([[r('rf'), cy], [l('alu'), cy]]);
      W.alu_dmem = P2([[r('alu'), cy], [l('dmem'), cy]]);
      W.alu_wb = P2([[cx('alu') - 12, b], [cx('alu') - 12, 222], [cx('rf') + 12, 222], [cx('rf') + 12, b]]);
      W.dmem_wb = P2([[cx('dmem'), b], [cx('dmem'), 246], [cx('rf') - 12, 246], [cx('rf') - 12, b]]);
      W.next = P2([[cx('alu') + 12, b], [cx('alu') + 12, 272], [cx('pc'), 272], [cx('pc'), b]]);
      const cm = N.cu.y + N.cu.h / 2;
      W.ctrl = `M${r('ir') + bw + g},${cm}H${cx('dmem')}V${y}M${cx('alu')},${cm}V${y}M${cx('rf')},${N.cu.y + N.cu.h}V${y}`;
      L.push([cx('rf') + 18, 217, '运算结果写回'], [cx('rf') + 18, 241, '读出的数据写回'], [cx('pc') + 8, 267, '下一条 PC（+4 或跳转目标）'], [r('ir') + bw + g + 8, cm - 7, '控制信号']);
    } else {
      const x0 = 26, bw = w - x0 - 60, h = 46, g = 26, Y = i => 10 + i * (h + g), hw = (bw - 14) / 2;
      H = Y(6) - g + 10;
      N.pc = { x: x0, y: Y(0), w: bw, h }; N.imem = { x: x0, y: Y(1), w: bw, h };
      N.ir = { x: x0, y: Y(2), w: hw, h }; N.cu = { x: x0 + hw + 14, y: Y(2), w: hw, h };
      N.rf = { x: x0, y: Y(3), w: bw, h }; N.alu = { x: x0, y: Y(4), w: bw, h }; N.dmem = { x: x0, y: Y(5), w: bw, h };
      const ax = x0 + hw / 2, m2 = i => Y(i) + h / 2, R1 = x0 + bw + 18, R2 = x0 + bw + 38;
      W.pc_imem = P2([[ax, Y(0) + h], [ax, Y(1)]]);
      W.imem_ir = P2([[ax, Y(1) + h], [ax, Y(2)]]);
      W.ir_cu = P2([[x0 + hw, m2(2)], [N.cu.x, m2(2)]]);
      W.ir_rf = P2([[ax, Y(2) + h], [ax, Y(3)]]);
      W.rf_alu = P2([[ax, Y(3) + h], [ax, Y(4)]]);
      W.alu_dmem = P2([[ax, Y(4) + h], [ax, Y(5)]]);
      W.alu_wb = P2([[x0 + bw, m2(4)], [R1, m2(4)], [R1, m2(3) + 8], [x0 + bw, m2(3) + 8]]);
      W.dmem_wb = P2([[x0 + bw, m2(5)], [R2, m2(5)], [R2, m2(3) - 8], [x0 + bw, m2(3) - 8]]);
      W.next = P2([[x0, m2(4)], [10, m2(4)], [10, m2(0)], [x0, m2(0)]]);
      W.ctrl = `M${N.cu.x + hw / 2},${Y(2) + h}V${Y(3)}`;
    }
    return { N, W, L, H };
  }
  function vals() {
    const x = S.x, k = S.k, t = S.t, o = x && OPS[x.op];
    const v = { pc: [hx(S.pc)], imem: ['程序'], ir: ['—'], cu: ['等待指令'], rf: [`x0–x${P.nr - 1}`], alu: ['—'], dmem: [P.mem ? '数组 a' : '未使用'] };
    if (!x) return v;
    v.imem = [`[${hx(S.ipc)}]`];
    v.ir = [x.hex];
    if (k >= 1 || S.halt) v.cu = [x.op === 'ebreak' ? 'ebreak · 停机' : `${o.t} 型 · ${x.op}`];
    if (k === 1 && !S.halt) v.rf = [`${R(x.rs1)} = ${t.a}`, o.t === 'I' ? `imm = ${x.imm}` : `${R(x.rs2)} = ${t.b}`];
    if (k === 4 && S.ch > 0) v.rf = [`${R(S.ch)} ← ${S.r[S.ch]}`];
    if (k >= 2 && t.alu) v.alu = t.alu;
    if (k === 3 && x.op === 'lw') v.dmem = [`[${hx(t.v)}]`, '→ ' + t.ld];
    return v;
  }
  function draw() {
    const w = Math.round(svg.getBoundingClientRect().width) || 640, Ly = lay(w), wide = w >= 640;
    svg.setAttribute('viewBox', `0 0 ${w} ${Ly.H}`); svg.setAttribute('height', Ly.H);
    const A = S.act || {}, on = new Set([...(A.n || []), ...(A.w || [])]), V = vals();
    let s = '<defs><marker id="cpu-a0" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L8,4L0,8z" style="fill:var(--mute)"/></marker><marker id="cpu-a1" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L8,4L0,8z" style="fill:var(--red)"/></marker></defs>';
    for (const k in Ly.W) {
      const o = on.has(k), c = k === 'ctrl';
      s += `<path class="m03-w${c ? ' ctl' : ''}${o ? ' on' : ''}" d="${Ly.W[k]}"${c ? '' : ` marker-end="url(#cpu-a${o ? 1 : 0})"`}/>`;
    }
    Ly.L.forEach(([x, y, t]) => { s += `<text class="tm" x="${x}" y="${y}">${t}</text>`; });
    for (const k in Ly.N) {
      const n = Ly.N[k], v = V[k];
      s += `<rect class="m03-n${on.has(k) ? ' on' : ''}" x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}"/>`;
      if (wide) {
        s += `<text class="tm" x="${n.x + 8}" y="${n.y + 18}">${NM[k]}</text>`;
        v.forEach((t, i) => { s += `<text class="m03-val" x="${n.x + n.w / 2}" y="${v.length === 1 ? n.y + n.h / 2 + 14 : n.y + 44 + i * 18}" text-anchor="middle">${t}</text>`; });
      } else {
        s += `<text class="tm" x="${n.x + 8}" y="${n.y + n.h / 2 + 5}">${k === 'cu' ? '控制' : NM[k]}</text><text class="m03-val" x="${n.x + n.w - 8}" y="${n.y + n.h / 2 + 5}" text-anchor="end">${v.join('  ')}</text>`;
      }
    }
    svg.innerHTML = s;
  }

  /* ---- 面板 ---- */
  const FL = { op: ['操作码', 'op'], rd: ['rd 目的', 'rg'], rs1: ['rs1 源', 'rg'], rs2: ['rs2 源', 'rg'], f3: ['funct3', ''], f7: ['funct7', ''], imm: ['立即数', 'im'] };
  const btnStep = $('cpu-step'), btnIns = $('cpu-ins'), btnRun = $('cpu-run'), spd = $('cpu-spd');
  function render() {
    draw();
    const busy = S.x && ((S.k >= 0 && S.k < 4) || S.halt), ci = busy ? S.ipc >> 2 : -1, ni = !S.halt && !busy ? S.pc >> 2 : -1;
    const show = P.code[ci >= 0 ? ci : ni] || S.x;
    $('cpu-src').innerHTML = P.src.map((l, i) => `<span class="${show && show.ln === i ? 'on' : ''}">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</span>`).join('');
    $('cpu-asm').innerHTML = '<thead><tr><th>地址</th><th>汇编</th><th>机器码</th></tr></thead><tbody>' + P.code.map((x, i) =>
      `<tr class="${i === ci ? 'on' : ''}${i === ni ? ' nx' : ''}"><td>${hx(i * 4)}</td><td>${x.lab ? `<i>${x.lab}:</i> ` : ''}${asm(x)}</td><td>${x.hex}</td></tr>`).join('') + '</tbody>';
    $('cpu-cur').textContent = `${ci >= 0 ? '正在执行' : '下一条'}：${asm(show)}　// ${show.c}　（${OPS[show.op].t} 型：${OPS[show.op].nm}）`;
    $('cpu-fields').innerHTML = show.f.map(([k, b]) => `<span class="${FL[k][1]}">${b}<i>${FL[k][0]}</i></span>`).join('');
    $('cpu-regs').innerHTML = Array.from({ length: P.nr }, (_, i) =>
      `<div class="${i === S.ch ? 'on' : ''}"><span>x${i}${i === 0 ? ' · 恒为 0' : P.al[i] ? ' · ' + P.al[i] : ''}</span><b>${i === 1 && P.mem ? hx(S.r[1]) : S.r[i]}</b></div>`).join('');
    $('cpu-memwrap').hidden = !P.mem;
    if (P.mem) $('cpu-mem').innerHTML = S.mem.map((v, i) => `<div class="${i === S.mr ? 'on' : ''}"><span>${hx(64 + 4 * i)} · a[${i}]</span><b>${v}</b></div>`).join('');
    $('cpu-stage').textContent = S.halt ? '停机' : S.k < 0 ? '待取指' : STG[S.k];
    $('cpu-pc').textContent = hx(S.pc);
    $('cpu-cyc').textContent = S.cyc;
    $('cpu-ret').textContent = S.ret;
    $('cpu-msg').innerHTML = S.msg;
    btnStep.disabled = btnIns.disabled = S.halt;
  }

  let timer = null;
  const DL = [1500, 1000, 600, 320, 150], SN = ['很慢', '慢', '中', '快', '很快'];
  const stop = () => { clearTimeout(timer); timer = null; btnRun.setAttribute('aria-pressed', 'false'); btnRun.textContent = '连续运行'; };
  const tick = () => { step(); render(); if (S.halt) stop(); else timer = setTimeout(tick, DL[spd.value - 1]); };
  function reset() { S = fresh(); S.msg = '已重置：PC = 0x00，寄存器全部清零。点「走一个阶段」开始取第一条指令。'; render(); }
  btnRun.addEventListener('click', () => {
    if (timer) { stop(); return; }
    if (S.halt) reset();
    btnRun.setAttribute('aria-pressed', 'true'); btnRun.textContent = '暂停'; tick();
  });
  btnStep.addEventListener('click', () => { stop(); step(); render(); });
  btnIns.addEventListener('click', () => { stop(); do step(); while (!S.halt && S.k !== 4); render(); });
  $('cpu-reset').addEventListener('click', () => { stop(); reset(); });
  seg('cpu-prog', d => { stop(); P = PROGS[+d.p]; reset(); });
  range('cpu-spd', (v, out) => { out.textContent = SN[v - 1]; })();
  visible($('d-cpu'), v => { if (!v) stop(); });
  watch(svg, draw);

  // 初始画面：求和程序跑到第 3 条指令（add）的执行阶段
  S = fresh();
  for (let i = 0; i < 13; i++) step();
  render();
});

/* ---------------- d-pipe：五级流水线与冒险 ---------------- */
safe('d-pipe', () => {
  const ST = ['IF', 'ID', 'EX', 'MEM', 'WB'];
  const IND = [{ t: 'add x1, x2, x3', rd: 1, rs: [2, 3] }, { t: 'sub x4, x5, x6', rd: 4, rs: [5, 6] }, { t: 'and x7, x8, x9', rd: 7, rs: [8, 9] }, { t: 'or x10, x11, x12', rd: 10, rs: [11, 12] }, { t: 'addi x13, x13, 1', rd: 13, rs: [13] }];
  const DEP = [{ t: 'lw x1, 0(x5)', rd: 1, rs: [5], ld: 1 }, { t: 'add x2, x1, x3', rd: 2, rs: [1, 3] }, { t: 'sub x4, x2, x6', rd: 4, rs: [2, 6] }, { t: 'and x7, x8, x9', rd: 7, rs: [8, 9] }, { t: 'or x10, x4, x7', rd: 10, rs: [4, 7] }];
  const BR = [{ t: 'add x1, x2, x3', rd: 1, rs: [2, 3] }, { t: 'beq x9, x0, L', rs: [9, 0], br: 1 }, { t: 'sub x4, x5, x6', rd: 4, rs: [5, 6], wr: 1 }, { t: 'and x7, x8, x9', rd: 7, rs: [8, 9], wr: 1 }, { t: 'L: or x10, x11, x12', rd: 10, rs: [11, 12], tg: 1 }, { t: 'addi x13, x13, 1', rd: 13, rs: [13] }];
  const MODES = [
    { list: IND, ser: 1, why: '一条指令把 5 个阶段全部做完，下一条才开始。5 条指令 × 5 个周期 = 25 个周期，大部分硬件在大部分时间里闲着。' },
    { list: IND, why: '每个周期都送一条新指令进来，第 5 个周期起每个周期完成一条。5 条只要 5 + 4 = 9 个周期；指令越多，CPI 越接近 1。前提是这 5 条指令互不依赖。' },
    { list: DEP, fwd: 0, why: 'add 要用 lw 刚读出的 x1，可 x1 要到 lw 的 WB 才写进寄存器堆。没有转发时，add 只能在 ID 原地等，后面的指令也跟着堵住；sub 又要等 add 的 x2……一路停顿，15 个周期才做完。' },
    { list: DEP, fwd: 1, why: '在 ALU 的输出和输入之间加一条“旁路”：结果一算出来就直接递给下一条，不必等写回。只剩 lw 后面紧跟着用它的 <span class="t" data-k="loaduse">load-use</span> 还要停 1 拍，因为数据要到 MEM 结束才从内存里拿到。15 个周期降到 10 个。' },
    { list: BR, fwd: 1, why: 'CPU 先猜 beq“不跳”，把后面的 sub、and 取了进来；beq 到 EX 才算出“要跳”，猜错了，只好把已进流水线的两条<span class="t" data-k="flush">冲刷</span>掉，从 L 处重新取指，白白损失 2 个周期。现代 CPU 的流水线有十几级，猜错一次要赔十几个周期，所以分支预测器做得极其精巧。' }
  ];
  let mode = 2, rows = [], T = 0, cur = 0, timer = null;

  function sched(m) {
    const out = [];
    if (m.ser) { m.list.forEach((x, i) => out.push({ x, i: i + 1, t: [1, 2, 3, 4, 5].map(v => v + 5 * i), e0: 1 + 5 * i })); return out; }
    let prev = null, br = null;
    m.list.forEach((x, n) => {
      const r = { x, i: n + 1 };
      if (x.wr) {
        const pv = out[out.length - 1];
        r.t = [Math.max(pv.t[0] + 1, pv.t[1] || 0)];
        if (r.t[0] + 1 <= br.t[2]) r.t.push(r.t[0] + 1);
        r.e0 = r.t[0]; r.fl = br.t[2] + 1; r.why = '错误路径：猜错后被冲刷';
        out.push(r); return;
      }
      const ps = x.rs.map(q => { for (let j = out.length - 1; j >= 0; j--) if (!out[j].x.wr && out[j].x.rd === q) return [out[j], q]; return null; }).filter(Boolean);
      let f = prev ? Math.max(prev.t[0] + 1, prev.t[1]) : 1;
      const e0 = prev ? prev.t[0] + 1 : 1;
      if (x.tg && br) f = Math.max(f, br.t[2] + 1);
      let d = Math.max(f + 1, prev ? prev.t[2] : 0);
      if (!m.fwd) ps.forEach(([p]) => { d = Math.max(d, p.t[4]); });
      let e = Math.max(d + 1, prev ? prev.t[3] : 0);
      if (m.fwd) ps.forEach(([p]) => { e = Math.max(e, (p.x.ld ? p.t[3] : p.t[2]) + 1); });
      d = Math.max(d, e - 1);
      const mm = Math.max(e + 1, prev ? prev.t[4] : 0), wb = Math.max(mm + 1, prev ? prev.t[4] + 1 : 0);
      r.t = [f, d, e, mm, wb]; r.e0 = x.tg ? f : e0;
      if (d > f + 1) {
        const c = ps.find(([p]) => m.fwd ? p.x.ld && p.t[3] + 1 > f + 2 : p.t[4] > f + 1);
        r.why = c ? (m.fwd ? `停：等 I${c[0].i} 从内存取回 x${c[1]}` : `停：等 I${c[0].i} 写回 x${c[1]}`) : '停：前一条还没让出位置';
      } else if (x.tg) r.why = '猜错后，从跳转目标重新取指';
      else if (f > e0) r.why = '被前面的停顿堵住';
      if (x.br) r.why = '预测“不跳”，实际要跳';
      out.push(r); prev = r; if (x.br) br = r;
    });
    return out;
  }
  function cellsOf(r) {
    const c = {};
    if (r.x.wr) { r.t.forEach((v, k) => { c[v] = { k, fl: 1 }; }); c[r.fl] = { fx: 1 }; return c; }
    for (let k = 0; k < 5; k++) {
      const st = k === 0 ? r.e0 : r.t[k - 1] + 1;
      for (let v = st; v < r.t[k]; v++) c[v] = { k, stl: 1 };
      c[r.t[k]] = { k };
    }
    return c;
  }
  function draw() {
    const cyc = Array.from({ length: T }, (_, i) => i + 1), all = rows.map(cellsOf);
    let h = '<thead><tr><th class="m03-lbh">指令 \\ 周期</th>' + cyc.map(c => `<th class="${c === cur && cur < T ? 'now' : ''}">${c}</th>`).join('') + '</tr></thead><tbody>';
    rows.forEach((r, n) => {
      h += `<tr><td class="m03-lb">I${r.i}  ${r.x.t}${r.why ? `<small>${r.why}</small>` : ''}</td>` + cyc.map(c => {
        const e = all[n][c], fu = c > cur ? ' m03-fut' : '';
        if (!e) return '<td></td>';
        if (e.fx) return `<td class="m03-fx${fu}">冲刷</td>`;
        if (e.stl) return `<td class="m03-stl${fu}">停</td>`;
        return `<td class="m03-c${e.k}${e.fl ? ' m03-fl' : ''}${fu}">${ST[e.k]}</td>`;
      }).join('') + '</tr>';
    });
    $('pp-tab').innerHTML = h + '</tbody>';
    const occ = ST.map((s, k) => {
      const n = all.findIndex(a => a[cur] && !a[cur].fx && a[cur].k === k);
      return `${s} ${n < 0 ? '空' : 'I' + rows[n].i + (all[n][cur].stl ? '（停）' : rows[n].x.wr ? '（将被冲刷）' : '')}`;
    });
    $('pp-now').textContent = `第 ${cur} 周期：` + occ.join(' · ');
    $('pp-t').textContent = T;
    const nv = rows.filter(r => !r.x.wr).length;
    $('pp-cpi').textContent = M.fmt(T / nv, 2);
    $('pp-sp').textContent = M.fmt(5 * nv / T, 2) + ' 倍';
  }
  function setMode(m) {
    mode = m; rows = sched(MODES[m]);
    T = Math.max(...rows.map(r => r.fl || r.t[4])); cur = T;
    $('pp-why').innerHTML = MODES[m].why;
    draw();
  }
  const play = $('pp-play');
  const stop = () => { clearInterval(timer); timer = null; play.setAttribute('aria-pressed', 'false'); play.textContent = '播放'; };
  $('pp-next').addEventListener('click', () => { stop(); cur = cur >= T ? 1 : cur + 1; draw(); });
  $('pp-all').addEventListener('click', () => { stop(); cur = T; draw(); });
  play.addEventListener('click', () => {
    if (timer) { stop(); return; }
    if (cur >= T) cur = 0;
    play.setAttribute('aria-pressed', 'true'); play.textContent = '暂停';
    timer = setInterval(() => { cur++; draw(); if (cur >= T) stop(); }, M.RM() ? 1100 : 650);
  });
  seg('pp-mode', d => { stop(); setMode(+d.m); });
  visible($('d-pipe'), v => { if (!v) stop(); });
  setMode(2);

  /* ---- 分支预测小实验 ---- */
  let pat = 0, pr = 2;
  const PAT = [
    () => Array.from({ length: 40 }, (_, i) => i % 10 === 9 ? 0 : 1),
    () => Array.from({ length: 40 }, (_, i) => i % 2 ? 0 : 1),
    () => { let s = 20240611; return Array.from({ length: 40 }, () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return (s >>> 16) & 1; }); }
  ];
  const STN = ['强不跳', '弱不跳', '弱跳', '强跳'];
  function bp() {
    const seq = PAT[pat]();
    let st = 2, last = 1, ok = 0;
    $('bp-seq').innerHTML = seq.map(a => {
      const g = pr === 0 ? 1 : pr === 1 ? last : st >= 2 ? 1 : 0, c = g === a;
      ok += c; last = a; st = a ? Math.min(3, st + 1) : Math.max(0, st - 1);
      return `<i class="${c ? '' : 'x'}" title="实际${a ? '跳' : '不跳'}，${c ? '猜对' : '猜错'}">${a ? '跳' : '不'}</i>`;
    }).join('');
    const bs = $('bp-st');
    bs.hidden = pr !== 2;
    [...bs.children].forEach((e, i) => e.classList.toggle('on', i === st));
    $('bp-out').textContent = `准确率 ${M.pct(ok / 40, 1)}，猜错 ${40 - ok} 次。` + (pr === 2
      ? `2 位计数器：每次真的跳了就往右挪一格，没跳就往左挪一格，落在右半边就猜“跳”。偶尔一次例外只会从「强跳」退到「弱跳」，下次仍猜跳；现在停在「${STN[st]}」。`
      : pr === 1 ? '1 位预测：上次怎样这次就猜怎样，循环每轮的出口和下一轮的入口都会猜错。' : '静态预测：永远猜跳，循环里很准，遇到交替规律就只剩一半。');
  }
  seg('bp-pat', d => { pat = +d.p; bp(); });
  seg('bp-pr', d => { pr = +d.r; bp(); });
  bp();
});
}
