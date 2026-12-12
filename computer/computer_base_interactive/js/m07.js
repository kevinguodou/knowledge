// M07 并行计算与异构系统：Amdahl 定律、数据竞争、MESI、CPU 与 GPU
{
  const { $, safe, seg, svgSize, watch, onTheme, visible, RM, fmt, pct, rgb } = M;

  // 本模块补充的术语
  M.term('speedup', { n: '加速比（Speedup）', d: '同一件事，用 1 个核要花的时间 ÷ 用 N 个核要花的时间。加速比 8，就是快了 8 倍；除以核数 N 得到并行效率，表示每个核平均有多少力气用在了正事上。', a: '8 个人搬家只比 1 个人快 3 倍，效率就是 3 / 8。', m: 'M07' });
  M.term('cas', { n: 'CAS（比较并交换，Compare-And-Swap）', d: 'CPU 提供的一条原子指令：“如果内存里的值还是我刚才读到的 old，就把它换成 new；否则什么也不做并告诉我失败了。”失败的线程重新读、重新算，再试一次。Java 的 AtomicInteger、ConcurrentHashMap 都建立在它上面。', a: '改共享文档前先看一眼版本号，版本没变才提交，变了就重新拉取再改。', m: 'M07' });
  M.term('falseshare', { n: '伪共享（False Sharing）', d: '两个线程写的是不同变量，但这两个变量恰好落在同一个缓存行（常见 64 字节）里。缓存一致性以“行”为单位作废，于是两个核互相把对方的缓存行作废，性能大跌。解决办法是把热点变量隔开，例如 Java 的 @Contended 或手工填充。', a: '两个人各写各的段落，却被迫共用一张纸，一个人动笔另一个人就得把纸交出来。', m: 'M07' });
  M.term('warp', { n: 'Warp（线程束）', d: 'NVIDIA GPU 调度线程的基本单位，一组 32 个线程。同一个 warp 里的线程在同一时刻执行同一条指令，只是各自处理不同的数据。如果它们在 if / else 上走了不同分支，两条分支要先后各执行一遍，叫“分支分歧”。', a: '32 人的划船队，大家必须同一个节奏划桨。', m: 'M07' });
  M.term('snoop', { n: '总线监听（Snooping）', d: '每个核的缓存控制器都盯着共享总线上的消息：看到别的核要读或要写自己也缓存着的地址，就配合着交出数据、降级或作废自己的副本。核数很多时改用“目录”记录谁持有哪行，避免广播。', a: '办公室里谁要改公共白板都会喊一声，其他人听到就把自己抄的旧版本划掉。', m: 'M07' });
  M.term('jvolatile', { n: 'Java 的 volatile', d: '告诉 JVM：这个变量的读写不能只留在某个核的寄存器或缓存里，也不能和前后的读写随意重排，必须让其他线程及时看到。它解决“可见性”和“有序性”，但不保证 count++ 这种“读-改-写”是原子的。', a: '公告栏上的通知一改大家都能马上看到，但两个人同时擦掉重写，仍然会有一人的修改被覆盖。', m: 'M07' });

  // ============ Amdahl / Gustafson ============
  safe('d-amdahl', () => {
    const svg = $('am-svg'), bars = $('am-bars'), pEl = $('am-p'), nEl = $('am-n'), syncB = $('am-sync');
    let mode = 'a', sync = false;
    const C = 0.004;               // 同步开销：核数每翻一倍多花 0.4% 的原始耗时（示意）
    const REF = [0.5, 0.75, 0.9, 0.95, 0.99];
    const ov = N => (sync ? C * Math.log2(N) : 0);
    const S = (p, N, m = mode) => m === 'a'
      ? 1 / ((1 - p) + p / N + ov(N))
      : ((1 - p) + p * N) / (1 + ov(N));
    const x2 = v => fmt(v, v < 10 ? 2 : 1);

    function draw() {
      const p = +pEl.value / 100, n = 2 ** +nEl.value, s = S(p, n);
      const [w, h] = svgSize(svg, W => Math.max(240, Math.min(330, W * 0.6)));
      const m = { l: 46, r: 58, t: 22, b: 42 };
      const X = lg => m.l + lg / 10 * (w - m.l - m.r);
      const Y = v => h - m.b - Math.min(10, Math.max(0, Math.log2(v))) / 10 * (h - m.t - m.b);
      const step = w < 520 ? 2 : 1;
      let g = '';
      // 网格与刻度
      for (let i = 0; i <= 10; i++) {
        g += `<line x1="${X(i)}" x2="${X(i)}" y1="${m.t}" y2="${h - m.b}" class="s-rule" stroke-width="1"/>`;
        if (i % step === 0) g += `<text x="${X(i)}" y="${h - m.b + 18}" text-anchor="middle" class="tm">${2 ** i}</text>`;
      }
      for (let i = 0; i <= 10; i += 2) {
        g += `<line x1="${m.l}" x2="${w - m.r}" y1="${Y(2 ** i)}" y2="${Y(2 ** i)}" class="s-rule" stroke-width="1"/>`;
        g += `<text x="${m.l - 6}" y="${Y(2 ** i) + 4}" text-anchor="end" class="tm">${2 ** i}×</text>`;
      }
      g += `<text x="${(m.l + w - m.r) / 2}" y="${h - 6}" text-anchor="middle" class="tm">核数 N（每格翻倍）</text>`;
      g += `<text x="${m.l - 6}" y="${m.t - 8}" text-anchor="end" class="tm">加速比</text>`;
      // 理想线
      g += `<line x1="${X(0)}" y1="${Y(1)}" x2="${X(10)}" y2="${Y(1024)}" class="s-mute" stroke-width="1.5" stroke-dasharray="5 5"/>`;
      g += `<text x="${X(6.2) - 8}" y="${Y(2 ** 6.2) - 8}" text-anchor="end" class="tm halo">理想：N 核快 N 倍</text>`;
      // 曲线
      const path = (pp, fn = S) => {
        let d = '';
        for (let lg = 0; lg <= 10.0001; lg += 0.1) d += (d ? 'L' : 'M') + X(lg).toFixed(1) + ',' + Y(fn(pp, 2 ** lg)).toFixed(1);
        return d;
      };
      const labs = [];
      REF.forEach(r => {
        if (Math.abs(r - p) < 0.005) return;
        g += `<path d="${path(r)}" class="f-no s-mute" stroke-width="1.5" opacity=".55"/>`;
        labs.push({ y: Y(S(r, 1024)), t: `p=${Math.round(r * 100)}%` });
      });
      labs.sort((a, b) => a.y - b.y);
      for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 15) labs[i].y = labs[i - 1].y + 15;
      labs.forEach(l => { g += `<text x="${X(10) + 6}" y="${l.y + 4}" class="tm">${l.t}</text>`; });
      // Amdahl 上限
      if (mode === 'a' && p < 1 && !sync) {
        const lim = 1 / (1 - p);
        if (lim <= 1024) {
          g += `<line x1="${X(0)}" x2="${X(10)}" y1="${Y(lim)}" y2="${Y(lim)}" class="s-red" stroke-width="1.5" stroke-dasharray="2 4"/>`;
          g += `<text x="${m.l + 6}" y="${Y(lim) - 6}" class="tr halo">${w < 520 ? '上限' : '上限 1 / (1 − p) ='} ${x2(lim)}×</text>`;
        }
      }
      // 当前曲线
      if (sync) {
        const noSync = (pp, N) => (mode === 'a' ? 1 / ((1 - pp) + pp / N) : (1 - pp) + pp * N);
        g += `<path d="${path(p, noSync)}" class="f-no s-red" stroke-width="1.5" stroke-dasharray="4 4" opacity=".7"/>`;
      }
      g += `<path d="${path(p)}" class="f-no s-red" stroke-width="3"/>`;
      g += `<text x="${X(10) + 6}" y="${Y(S(p, 1024)) + 4}" class="tr tb">${Math.round(p * 100)}%</text>`;
      const cx = X(+nEl.value), cy = Y(s), right = cx > w - m.r - 110;
      g += `<circle cx="${cx}" cy="${cy}" r="6" class="f-red s-card" stroke-width="2"/>`;
      const below = (mode === 'a' && !sync) || cy < m.t + 30;   // 题目固定时曲线贴着上限线，标签放到点的下方
      g += `<text x="${cx + (right ? -10 : 10)}" y="${cy + (below ? 22 : -10)}" text-anchor="${right ? 'end' : 'start'}" class="tr tb halo">${n} 核 · ${x2(s)}×</text>`;
      svg.innerHTML = g;
    }

    function readouts() {
      const p = +pEl.value / 100, n = 2 ** +nEl.value, s = S(p, n);
      $('am-s').textContent = x2(s) + '×';
      if (mode === 'a') {
        $('am-limt').textContent = '核再多也到不了的上限';
        $('am-lim').textContent = p < 1 ? x2(1 / (1 - p)) + '×' : '无上限';
      } else {
        $('am-limt').textContent = '题目不变时（Amdahl）';
        $('am-lim').textContent = x2(S(p, n, 'a')) + '×';
      }
      $('am-eff').textContent = pct(s / n, 0);
      const pf = (1 - p).toFixed(2), pp = p.toFixed(2), o = sync ? ` + 同步 ${ov(n).toFixed(3)}` : '';
      $('am-calc').textContent = mode === 'a'
        ? `S = 1 / ((1 − p) + p / N${sync ? ' + 同步' : ''}) = 1 / (${pf} + ${pp} / ${n}${o}) ≈ ${x2(s)}`
        : `S = (1 − p) + p × N = ${pf} + ${pp} × ${n} ≈ ${x2((1 - p) + p * n)}${sync ? `，扣除同步后 ≈ ${x2(s)}` : ''}`;
      // 时间条
      const sr = 1 - p, P = mode === 'a' ? p : p * n, o2 = ov(n);
      const T1 = sr + P, TN = sr + P / n + o2, sc = Math.max(T1, TN);
      const tw = Math.max(120, bars.clientWidth - 150);   // 条形轨道的大致像素宽度，放不下文字就不写
      const seg2 = (c, v, t) => { const wd = v / sc * 100; return `<i class="${c}" style="width:${wd.toFixed(2)}%" title="${t}">${wd / 100 * tw >= t.length * 13 + 12 ? t : ''}</i>`; };
      bars.innerHTML =
        `<div class="m07-br"><span>${mode === 'a' ? '1 个核' : '1 核做大题'}</span><div class="m07-bt">${seg2('r', sr, '串行')}${seg2('s', P, '可并行部分')}</div><b>100%</b></div>` +
        `<div class="m07-br"><span>${n} 个核</span><div class="m07-bt">${seg2('r', sr, '串行')}${seg2('s', P / n, '并行')}${o2 ? seg2('o', o2, '同步') : ''}</div><b>${pct(TN / T1, TN / T1 < 0.1 ? 1 : 0)}</b></div>` +
        `<p class="small">条的长度 = 耗时。红色串行段不会因为核多而变短。</p>`;
    }

    const all = () => { draw(); readouts(); };
    pEl.addEventListener('input', () => { pEl.nextElementSibling.textContent = pEl.value + '%'; all(); });
    nEl.addEventListener('input', () => { nEl.nextElementSibling.textContent = 2 ** +nEl.value; all(); });
    seg('am-mode', d => { mode = d.m; all(); });
    syncB.addEventListener('click', () => { sync = !sync; syncB.setAttribute('aria-pressed', sync); all(); });
    watch(svg, all);
    all();
  });

  // ============ count++ 数据竞争 ============
  safe('d-race', () => {
    const view = $('rc-view'), trace = $('rc-trace'), msg = $('rc-msg');
    const INS = {
      none: ['读：r = count', '加：r = r + 1', '写：count = r'],
      lock: ['加锁 lock()', '读：r = count', '加：r = r + 1', '写：count = r', '解锁 unlock()'],
      cas: ['读：old = count', '算：new = old + 1', 'CAS：count 仍等于 old 才写入 new，否则回到第一步']
    };
    const INTRO = {
      none: 'A、B 都已读到 count = 0。接下来不管谁先写回，另一个都会拿过期的 0 加 1 去覆盖它。',
      lock: 'A 已经拿到锁。现在点 B，它只能干等；A 走完并解锁后，B 才能去读。',
      cas: 'A、B 都读到了 old = 0。谁先做 CAS 谁成功，另一个会发现 count 已经变了，只好重读重算。'
    };
    let mode = 'none', S;
    const mk = id => ({ id, pc: 0, r: null, nw: null, left: 1 });
    const done = t => { t.left--; t.pc = 0; };

    // 执行一个线程的一条微指令，返回描述；被锁挡住时不前进
    const step = (St, t) => {
      if (St.mode === 'none') {
        if (t.pc === 0) { t.r = St.count; t.pc = 1; return `${t.id} 读到 ${t.r}`; }
        if (t.pc === 1) { t.r++; t.pc = 2; return `${t.id} 算出 ${t.r}`; }
        St.count = t.r; done(t); return `${t.id} 写入 ${t.r}`;
      }
      if (St.mode === 'lock') {
        if (t.pc === 0) {
          if (St.lock && St.lock !== t.id) { St.waits++; return `${t.id} 等锁`; }
          St.lock = t.id; t.pc = 1; return `${t.id} 加锁`;
        }
        if (t.pc === 1) { t.r = St.count; t.pc = 2; return `${t.id} 读到 ${t.r}`; }
        if (t.pc === 2) { t.r++; t.pc = 3; return `${t.id} 算出 ${t.r}`; }
        if (t.pc === 3) { St.count = t.r; t.pc = 4; return `${t.id} 写入 ${t.r}`; }
        St.lock = null; done(t); return `${t.id} 解锁`;
      }
      if (t.pc === 0) { t.r = St.count; t.pc = 1; return `${t.id} 读到 old=${t.r}`; }
      if (t.pc === 1) { t.nw = t.r + 1; t.pc = 2; return `${t.id} 算出 new=${t.nw}`; }
      if (St.count === t.r) { St.count = t.nw; done(t); return `${t.id} CAS 成功，写入 ${t.nw}`; }
      St.retries++; t.pc = 0; return `${t.id} CAS 失败，重试`;
    };

    const fresh = () => {
      S = { mode, count: 0, lock: null, waits: 0, retries: 0, A: mk('A'), B: mk('B'), log: [] };
      const pre = mode === 'lock' ? ['A'] : ['A', 'B'];
      pre.forEach(id => S.log.push({ id, t: step(S, S[id]) }));
      msg.textContent = INTRO[mode];
    };

    const thread = t => {
      const fin = t.left === 0, wait = S.mode === 'lock' && t.pc === 0 && S.lock && S.lock !== t.id && !fin;
      const reg = S.mode === 'cas'
        ? `old = <b>${t.r ?? '—'}</b> · new = <b>${t.nw ?? '—'}</b>`
        : `寄存器 r = <b>${t.r ?? '—'}</b>`;
      return `<div class="m07-th m07-${t.id}${fin ? ' m07-fin' : ''}">
        <h4>线程 ${t.id}</h4>
        <ol class="m07-ins">${INS[S.mode].map((s, i) => `<li class="${!fin && i === t.pc ? 'cur' : ''}">${s}</li>`).join('')}</ol>
        <p class="m07-reg">${reg}</p>
        <p class="m07-st">${fin ? '已完成' : wait ? `等锁中（被 ${S.lock} 占着）` : `下一步：第 ${t.pc + 1} 条`}</p>
      </div>`;
    };

    function render() {
      view.innerHTML = thread(S.A) +
        `<div class="m07-mem"><span>共享内存</span><b>count = ${S.count}</b>${S.mode === 'lock' ? `<em>锁：${S.lock ? S.lock + ' 持有' : '空闲'}</em>` : ''}</div>` +
        thread(S.B);
      trace.innerHTML = S.log.map(e => `<li class="m07-${e.id}">${e.t}</li>`).join('');
      $('rc-a').disabled = S.A.left === 0;
      $('rc-b').disabled = S.B.left === 0;
    }

    function act(id) {
      const t = S[id];
      if (t.left === 0) return;
      S.log.push({ id, t: step(S, t) });
      if (S.A.left === 0 && S.B.left === 0) {
        if (S.count === 2) {
          msg.textContent = S.mode === 'lock' ? `结果是 2，正确。锁把“读-改-写”三步捆成一个整体，代价是有线程白等了 ${S.waits} 步。`
            : S.mode === 'cas' ? `结果是 2，正确。CAS 失败后重读重算，没有阻塞，代价是重试了 ${S.retries} 次。`
              : '结果是 2：这次交错顺序恰好没撞上。换个顺序再试，或者点右边随机跑 1000 次。';
        } else msg.textContent = `两个线程各加了一次 1，count 却是 ${S.count}：有一次更新被覆盖，丢了。`;
      } else if (S.mode === 'lock' && S.log[S.log.length - 1].t.endsWith('等锁')) {
        msg.textContent = `${id} 想加锁，但锁被 ${S.lock} 占着，只能等。`;
      } else if (S.mode === 'cas' && S.log[S.log.length - 1].t.includes('失败')) {
        msg.textContent = `${id} 做 CAS 时发现 count 已经是 ${S.count}，不等于它读到的 old，写入被拒绝，回到第一步重来。`;
      }
      render();
    }

    function runMany() {
      const K = 1000, St = { mode, count: 0, lock: null, waits: 0, retries: 0 };
      const T = [mk('A'), mk('B')];
      T.forEach(t => { t.left = K; });
      let guard = 0;
      while ((T[0].left || T[1].left) && guard++ < 1e6) {
        const live = T.filter(t => t.left);
        step(St, live.length === 1 ? live[0] : live[Math.random() < 0.5 ? 0 : 1]);
      }
      $('rc-got').textContent = fmt(St.count, 0);
      $('rc-lost').textContent = fmt(2 * K - St.count, 0);
      $('rc-extra').textContent = mode === 'none'
        ? `这一轮丢了 ${pct((2 * K - St.count) / (2 * K), 1)} 的更新；再点一次，丢的数量会变，但几乎不会是 0。`
        : mode === 'lock' ? `一次也没丢。代价：线程累计等锁 ${fmt(St.waits, 0)} 步。`
          : `一次也没丢。代价：CAS 失败重试 ${fmt(St.retries, 0)} 次，但没有线程被挂起。`;
    }

    $('rc-a').addEventListener('click', () => act('A'));
    $('rc-b').addEventListener('click', () => act('B'));
    $('rc-reset').addEventListener('click', () => { fresh(); render(); });
    $('rc-run').addEventListener('click', runMany);
    seg('rc-mode', d => { mode = d.m; fresh(); render(); runMany(); });
    fresh(); render(); runMany();
  });

  // ============ MESI ============
  safe('d-mesi', () => {
    const svg = $('me-svg'), ops = $('me-ops'), logEl = $('me-log');
    const WORD = { M: '已修改', E: '独占', S: '共享', I: '失效' };
    let n = 3, st, v, mem, cnt, log, fx;

    const reset = () => {
      st = Array(n).fill('I'); v = Array(n).fill(null);
      st[0] = 'M'; v[0] = 1; mem = 0;
      cnt = { hit: 0, bus: 0, inv: 0, wb: 0 };
      log = ['核 0 写 x = 1：它原本独占 x（E），直接改成 M，不必通知别人；内存里还是旧值 0。'];
      fx = null;
    };
    const owner = () => st.indexOf('M');
    const latest = () => (owner() >= 0 ? v[owner()] : mem);

    function read(i) {
      if (st[i] !== 'I') {
        cnt.hit++;
        fx = { req: i, msg: null, tg: [], mem: false };
        return `核 ${i} 读 x：命中（${st[i]}），直接用 ${v[i]}，总线上没有任何消息。`;
      }
      cnt.bus++;
      const j = owner(), tg = [];
      let t;
      if (j >= 0) {
        cnt.wb++; cnt.bus++; mem = v[j]; st[j] = 'S'; tg.push(j);
        t = `核 ${i} 读 x：缓存里是 I，发出读请求 BusRd。核 ${j} 持有改过的 ${mem}，先写回内存并降为 S；核 ${i} 拿到 ${mem}，状态 S。`;
        st[i] = 'S';
      } else {
        const others = st.map((s, k) => (k !== i && s !== 'I' ? k : -1)).filter(k => k >= 0);
        others.forEach(k => { st[k] = 'S'; tg.push(k); });
        if (others.length) { st[i] = 'S'; t = `核 ${i} 读 x：缺失，发出 BusRd。别的核有干净副本，大家都变成 S，核 ${i} 拿到 ${mem}。`; }
        else { st[i] = 'E'; t = `核 ${i} 读 x：缺失，发出 BusRd。没有别的核持有 x，从内存读到 ${mem}，状态 E（独占）。`; }
      }
      v[i] = mem;
      fx = { req: i, msg: 'BusRd 读请求', tg, mem: true };
      return t;
    }

    function write(i) {
      const nv = latest() + 1, s0 = st[i];
      if (s0 === 'M' || s0 === 'E') {
        cnt.hit++; st[i] = 'M'; v[i] = nv;
        fx = { req: i, msg: null, tg: [], mem: false };
        return s0 === 'M' ? `核 ${i} 写 x = ${nv}：已经是 M，直接改，没有总线消息。`
          : `核 ${i} 写 x = ${nv}：E 表示只有自己有副本，悄悄升级成 M，不用通知任何人。`;
      }
      cnt.bus++;
      const j = owner(), tg = [];
      let pre = '';
      if (j >= 0) { cnt.wb++; cnt.bus++; mem = v[j]; pre = `核 ${j} 先把改过的 ${mem} 写回内存，`; }
      let k = 0;
      st.forEach((s, q) => { if (q !== i && s !== 'I') { st[q] = 'I'; k++; tg.push(q); } });
      cnt.inv += k; st[i] = 'M'; v[i] = nv;
      if (s0 === 'S') {
        fx = { req: i, msg: 'BusUpgr 失效广播', tg, mem: false };
        return `核 ${i} 写 x = ${nv}：别的核也有副本，先广播失效消息，作废 ${k} 个副本，自己变成 M。内存仍是旧值 ${mem}。`;
      }
      fx = { req: i, msg: 'BusRdX 读并独占', tg, mem: true };
      return `核 ${i} 写 x = ${nv}：缓存缺失，发出“读并独占”请求。${pre}作废 ${k} 个副本，自己变成 M。`;
    }

    function evict(i) {
      const s0 = st[i];
      if (s0 === 'I') { fx = { req: i, msg: null, tg: [], mem: false }; return `核 ${i} 驱逐 x：本来就是失效状态，什么也不用做。`; }
      st[i] = 'I';
      if (s0 === 'M') {
        cnt.wb++; cnt.bus++; mem = v[i];
        fx = { req: i, msg: '写回内存', tg: [], mem: true };
        return `核 ${i} 驱逐 x：数据改过（M），必须先写回，内存变为 ${mem}。`;
      }
      fx = { req: i, msg: null, tg: [], mem: false };
      return `核 ${i} 驱逐 x：副本是干净的（${s0}），直接丢掉，不用写回。`;
    }

    function draw() {
      const [w, h] = svgSize(svg, 250);
      const pad = 10, gap = w < 480 ? 8 : 16, cw = (w - 2 * pad - gap * (n - 1)) / n, top = 8, ch = 112;
      const busY = top + ch + 40, memW = Math.min(230, w * 0.62), memH = 50, memY = busY + 26, mx = w / 2;
      const cx = i => pad + i * (cw + gap) + cw / 2;
      const fill = { M: 'f-red', E: 'f-slate', S: 'f-ss', I: 'f-pale' };
      const txt = { M: 'tw', E: 'tw', S: '', I: 'tm' };
      let g = '';
      g += `<line x1="${pad}" x2="${w - pad}" y1="${busY}" y2="${busY}" class="s-ink" stroke-width="3"/>`;
      g += `<text x="${pad}" y="${busY + 24}" class="tm">共享总线</text>`;
      for (let i = 0; i < n; i++) g += `<line x1="${cx(i)}" x2="${cx(i)}" y1="${top + ch}" y2="${busY}" class="s-rule" stroke-width="2"/>`;
      g += `<line x1="${mx}" x2="${mx}" y1="${busY}" y2="${memY}" class="s-rule" stroke-width="2"/>`;
      for (let i = 0; i < n; i++) {
        const x = cx(i) - cw / 2, s = st[i];
        g += `<rect x="${x}" y="${top}" width="${cw}" height="${ch}" class="f-card s-ink" stroke-width="1.5"/>`;
        g += `<text x="${cx(i)}" y="${top + 19}" text-anchor="middle" class="tb">核 ${i}</text>`;
        g += `<rect x="${x + 8}" y="${top + 28}" width="${cw - 16}" height="40" class="${fill[s]}"/>`;
        g += `<text x="${cx(i)}" y="${top + 57}" text-anchor="middle" class="tser tb ${txt[s]}" style="font-size:26px">${s}</text>`;
        g += `<text x="${cx(i)}" y="${top + 86}" text-anchor="middle" class="tm">${WORD[s]}</text>`;
        g += `<text x="${cx(i)}" y="${top + 104}" text-anchor="middle">x = ${s === 'I' ? '—' : v[i]}</text>`;
      }
      const stale = owner() >= 0;
      g += `<rect x="${mx - memW / 2}" y="${memY}" width="${memW}" height="${memH}" class="f-pale s-ink" stroke-width="1.5"/>`;
      g += `<text x="${mx}" y="${memY + 21}" text-anchor="middle" class="tb">内存　x = ${mem}</text>`;
      g += `<text x="${mx}" y="${memY + 40}" text-anchor="middle" class="tm">${stale ? `已过期，核 ${owner()} 手里才是新值` : '与缓存中的有效副本一致'}</text>`;
      // 本次动作的消息
      if (fx) {
        let f = `<rect x="${cx(fx.req) - cw / 2}" y="${top}" width="${cw}" height="${ch}" class="f-no s-red" stroke-width="3"/>`;
        if (fx.msg) {
          f += `<line x1="${cx(fx.req)}" x2="${cx(fx.req)}" y1="${top + ch}" y2="${busY}" class="s-red" stroke-width="4"/>`;
          fx.tg.forEach(k => { f += `<line x1="${cx(k)}" x2="${cx(k)}" y1="${top + ch}" y2="${busY}" class="s-slate" stroke-width="4"/>`; });
          if (fx.mem) f += `<line x1="${mx}" x2="${mx}" y1="${busY}" y2="${memY}" class="s-slate" stroke-width="4"/>`;
          const pw = fx.msg.length * 13 + 20, px = Math.min(w - pad - pw, Math.max(pad, cx(fx.req) - pw / 2));
          f += `<rect x="${px}" y="${busY - 13}" width="${pw}" height="26" class="f-red"/>`;
          f += `<text x="${px + pw / 2}" y="${busY + 5}" text-anchor="middle" class="tw tb" style="font-size:13px">${fx.msg}</text>`;
        }
        g += `<g class="m07-fx">${f}</g>`;
      }
      svg.innerHTML = g;
    }

    function render() {
      draw();
      ['hit', 'bus', 'inv', 'wb'].forEach(k => { $('me-' + k).textContent = cnt[k]; });
      logEl.innerHTML = log.slice(0, 5).map(t => `<li>${t}</li>`).join('');
    }
    function buildOps() {
      ops.innerHTML = Array.from({ length: n }, (_, i) =>
        `<div class="m07-op"><span>核 ${i}</span><button class="b" data-i="${i}" data-a="r">读</button><button class="b" data-i="${i}" data-a="w">写</button><button class="b" data-i="${i}" data-a="e">驱逐</button></div>`).join('');
    }
    ops.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const i = +b.dataset.i, a = b.dataset.a;
      log.unshift(a === 'r' ? read(i) : a === 'w' ? write(i) : evict(i));
      render();
    });
    seg('me-n', d => { n = +d.n; reset(); buildOps(); render(); });
    watch(svg, draw);
    reset(); buildOps(); render();
  });

  // ============ CPU vs GPU ============
  safe('d-gpu', () => {
    const cc = $('gp-cpu'), gc = $('gp-gpu'), wEl = $('gp-w'), xEl = $('gp-x'), divB = $('gp-div'), tl = $('gp-tl');
    const G = 64, NP = G * G;
    // 示例图片：一团光斑加一点纹理
    const img = new Float32Array(NP);
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
      const a = (x - 22) ** 2 + (y - 24) ** 2, b = (x - 46) ** 2 + (y - 44) ** 2;
      const val = 0.15 + 0.6 * Math.exp(-a / 240) + 0.45 * Math.exp(-b / 120) + 0.08 * Math.sin(x / 3) * Math.cos(y / 5);
      img[y * G + x] = Math.min(1, Math.max(0, val));
    }
    let div = false, t = 0, raf = 0, t0 = 0, started = false, cv = {}, C = {};
    const mdl = () => {
      const w = +wEl.value, X = +xEl.value, Tc = 512 * w, comp = 16 * w * (div ? 2 : 1);
      const Tg = X + 50 + comp;
      return { w, X, Tc, comp, Tg, T: Math.max(Tc, Tg), cs: X / 2 + 50 };
    };
    const colors = () => {
      C = { todo0: rgb('--rule'), todo1: rgb('--mute'), done0: rgb('--slate'), done1: rgb('--ss'), red: rgb('--red'), rs: rgb('--rs'), card: rgb('--card'), ink: rgb('--ink') };
    };
    const mix = (a, b, k) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k)).join(',')})`;
    const sizeUp = el => {
      const dpr = window.devicePixelRatio || 1, w = Math.round(el.getBoundingClientRect().width) || 240;
      el.width = Math.round(w * dpr); el.height = Math.round(w * dpr); el.style.height = w + 'px';
      const ctx = el.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { ctx, w };
    };
    const setup = () => { cv.c = sizeUp(cc); cv.g = sizeUp(gc); readouts(); paint(); };

    // 每个像素的状态：0 未处理，1 正在算，2 已完成，3 在 warp 里陪跑等待
    function drawGrid(o, stateOf, banner, prog) {
      const { ctx, w } = o, c = w / G;
      for (let p = 0; p < NP; p++) {
        const s = stateOf(p), k = img[p];
        ctx.fillStyle = s === 2 ? mix(C.done0, C.done1, k) : s === 1 ? `rgb(${C.red.join(',')})` : s === 3 ? `rgb(${C.rs.join(',')})` : mix(C.todo0, C.todo1, k * 0.6);
        ctx.fillRect((p % G) * c, Math.floor(p / G) * c, Math.ceil(c), Math.ceil(c));
      }
      if (banner) {
        const bh = Math.max(34, w * 0.18), by = (w - bh) / 2;
        ctx.fillStyle = mix(C.card, C.card, 0); ctx.globalAlpha = 0.9; ctx.fillRect(0, by, w, bh); ctx.globalAlpha = 1;
        ctx.fillStyle = `rgb(${C.ink.join(',')})`; ctx.font = `600 ${w < 200 ? 13 : 15}px Inter, "PingFang SC", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(banner, w / 2, by + bh / 2 - 3);
        ctx.fillStyle = `rgb(${C.red.join(',')})`; ctx.fillRect(0, by + bh - 5, w * prog, 5);
      }
    }

    function paint() {
      if (!cv.c) return;
      const m = mdl(), tt = Math.min(t, m.T);
      // CPU：8 个核各管 512 个像素（8 行）
      const dk = Math.min(512, Math.floor(tt / m.w));
      drawGrid(cv.c, p => { const j = p % 512; return j < dk ? 2 : (j === dk && tt < m.Tc ? 1 : 0); });
      $('gp-cpu-t').textContent = `已处理 ${fmt(8 * dk, 0)} / 4096 · 用时 ${fmt(Math.min(tt, m.Tc), 0)}`;
      // GPU：搬入 → 启动 → 4 批 × 1024 线程 → 搬出
      const ce = m.cs + m.comp, end = ce + m.X / 2, d = m.comp / 4;
      let fn, banner = '', prog = 0, doneN = 0, phase;
      if (tt < m.cs) {
        fn = () => 0;
        if (tt < m.X / 2) { banner = '数据搬入显存'; prog = m.X ? tt / (m.X / 2) : 1; } else { banner = '启动计算'; prog = (tt - m.X / 2) / 50; }
        phase = banner;
      } else if (tt < ce) {
        const tc = tt - m.cs, k = Math.min(3, Math.floor(tc / d)), firstHalf = (tc - k * d) < d / 2;
        doneN = k * 1024; phase = `第 ${k + 1} / 4 批计算`;
        fn = p => {
          const row = Math.floor(p / G), wave = Math.floor(row / 16);
          if (wave < k) return 2;
          if (wave > k) return 0;
          if (!div) return 1;
          const br = img[p] > 0.45;
          return br === firstHalf ? 1 : 3;
        };
      } else {
        fn = () => 2; doneN = 4096;
        if (tt < end) { banner = '结果搬回内存'; prog = m.X ? (tt - ce) / (m.X / 2) : 1; phase = banner; } else phase = '完成';
      }
      drawGrid(cv.g, fn, banner, Math.min(1, Math.max(0, prog)));
      $('gp-gpu-t').textContent = `${phase} · 已处理 ${fmt(doneN, 0)} / 4096 · 用时 ${fmt(Math.min(tt, m.Tg), 0)}`;
      tl.querySelectorAll('.m07-ph').forEach(e => { e.style.left = (tt / m.T * 100).toFixed(2) + '%'; });
    }

    function readouts() {
      const m = mdl();
      $('gp-c').textContent = fmt(m.Tc, 0);
      $('gp-g').textContent = fmt(m.Tg, 0);
      $('gp-win').textContent = m.Tg < m.Tc ? `GPU 快 ${fmt(m.Tc / m.Tg, 1)} 倍` : `CPU 快 ${fmt(m.Tg / m.Tc, 1)} 倍`;
      $('gp-calc').textContent = `GPU 的 ${fmt(m.Tg, 0)} 里，搬运占 ${pct(m.X / m.Tg, 0)}，真正计算只占 ${pct(m.comp / m.Tg, 0)}。`;
      const tw = Math.max(120, tl.clientWidth - 56);
      const sg = (c, v, lab) => { const wd = v / m.T * 100; return `<i class="${c}" style="width:${wd.toFixed(2)}%" title="${lab} ${fmt(v, 0)}">${wd / 100 * tw >= lab.length * 13 + 12 ? lab : ''}</i>`; };
      tl.innerHTML =
        `<div class="m07-tr"><span>CPU</span><div class="m07-tk">${sg('c', m.Tc, '计算')}<b class="m07-ph"></b></div></div>` +
        `<div class="m07-tr"><span>GPU</span><div class="m07-tk">${sg('x', m.X / 2, '搬入')}${sg('l', 50, '启动')}${sg('c', m.comp, div ? '计算（分歧）' : '计算')}${sg('x', m.X / 2, '搬出')}<b class="m07-ph"></b></div></div>`;
    }

    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    function go() {
      stop(); started = true;
      const m = mdl();
      if (RM()) { t = m.T; paint(); return; }
      t = 0; t0 = performance.now();
      const D = 4200;
      const fr = now => {
        t = (now - t0) / D * m.T;
        paint();
        if (t < m.T) raf = requestAnimationFrame(fr); else { t = m.T; paint(); raf = 0; }
      };
      raf = requestAnimationFrame(fr);
    }
    const changed = () => { stop(); readouts(); t = mdl().T; paint(); };

    wEl.addEventListener('input', () => { wEl.nextElementSibling.textContent = wEl.value + ' 次'; changed(); });
    xEl.addEventListener('input', () => { xEl.nextElementSibling.textContent = fmt(+xEl.value, 0); changed(); });
    divB.addEventListener('click', () => { div = !div; divB.setAttribute('aria-pressed', div); changed(); });
    $('gp-go').addEventListener('click', go);
    onTheme(() => { colors(); paint(); });
    watch(cc, setup);
    colors(); readouts();
    t = mdl().T * 0.35;           // 打开时停在比赛进行到一半左右的画面
    setup();
    visible($('d-gpu'), on => { if (on && !started && !RM()) go(); if (!on && raf) { stop(); t = mdl().T; paint(); } });
  });
}
