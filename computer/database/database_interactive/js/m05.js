// 模块 05：事务与并发控制（ACID、隔离级别、MVCC、WAL、2PL/MVCC/OCC）
Object.assign(D.TERMS, {
 xminmax:['xmin / xmax','PostgreSQL 每个行版本上的两个事务号：xmin 是创建它的事务，xmax 是删除或覆盖它的事务（为空表示还活着）。可见性判断就是看这两个事务对当前快照来说「是否已提交、是否在快照之前」。',''],
 vacuum:['VACUUM','PostgreSQL 回收死版本的操作。只有对所有活跃事务都不可见的旧版本才能被清掉。','InnoDB 里对应的是 purge 线程清理 Undo 历史。'],
 lsn:['LSN 日志序列号','每条日志记录的递增编号。数据页上记着「最后一次改动它的 LSN」，恢复时比较两者，就知道这条日志是否已经体现在页面里。',''],
 aries:['ARIES','IBM 1992 年提出的经典恢复算法：分析 → 重做（重演历史，连未提交事务的修改也重做）→ 撤销失败的事务。现代数据库的恢复大多源于它。','Mohan 等 1992，笔记 8.2 经典论文。'],
 steal:['Steal / No-Force','Steal：未提交事务改过的脏页也允许写回磁盘；No-Force：提交时不强制写回数据页。缓冲池因此最灵活，代价是恢复时既要 Undo 又要 Redo。',''],
 serfail:['序列化失败','数据库发现继续执行会破坏隔离保证时，主动中止事务并报错（PostgreSQL：could not serialize access…）。应用应当捕获错误、重试整个事务。',''],
 deadlock:['死锁','两个事务互相等待对方持有的锁，谁也走不下去。数据库检测到后会回滚其中一个。',''],
 constraint:['约束 Constraint','写在表结构里的规则，比如 CHECK (bal >= 0)、主键唯一、外键必须存在。违反时该语句直接失败。','']
});

// ===== d-acid：一笔转账里的 ACID =====
M.safe('d-acid', () => {
 const LET = [
  {k:'A', name:'原子性', en:'Atomicity', mech:'Undo / Rollback', g:'要么全做，要么全不做', sc:'crash'},
  {k:'C', name:'一致性', en:'Consistency', mech:'约束 / 业务规则', g:'事务前后都满足规则：余额 ≥ 0、总额守恒', sc:'check'},
  {k:'I', name:'隔离性', en:'Isolation', mech:'锁 / MVCC / 隔离级别', g:'并发事务看不到彼此的中间状态', sc:'read'},
  {k:'D', name:'持久性', en:'Durability', mech:'WAL / Redo / 恢复', g:'一旦提交，断电也不丢', sc:'power'}
 ];
 const SC = {
  crash:{L:'A',
   sql:{txn:"BEGIN;\nUPDATE acc SET bal = bal - 100 WHERE id = 'A';\n-- ⚡ 数据库进程在这里崩溃\nUPDATE acc SET bal = bal + 100 WHERE id = 'B';\nCOMMIT;",
        raw:"-- 自动提交：每条语句单独生效\nUPDATE acc SET bal = bal - 100 WHERE id = 'A';\n-- ⚡ 数据库进程在这里崩溃\nUPDATE acc SET bal = bal + 100 WHERE id = 'B';"},
   txn:{steps:[['A 扣 100 → 400（未提交；Undo 记下旧值 500）',''],['⚡ 进程崩溃，B 的加款没来得及执行','bad'],['重启恢复：这个事务没有提交记录 → 按 Undo 把 A 改回 500','good']], A:500, B:300, bad:[],
        say:'原子性救了场：半截事务被整体撤销，就像从没发生过。用户看到的是「转账失败，请重试」，而不是钱少了。详见下面的 <a href="#d-wal">WAL 与崩溃恢复</a>。'},
   raw:{steps:[['A 扣 100 → 400，立即生效',''],['⚡ 进程崩溃','bad'],['重启：第二条语句从未执行，也没有任何记录能把 A 改回去','bad']], A:400, B:300, bad:['A','T'],
        say:'100 元凭空消失：总额从 800 变成 700。没有事务，数据库不知道这两条语句是「一伙的」。'}},
  check:{L:'C',
   sql:{txn:"BEGIN;\nUPDATE acc SET bal = bal - 600 WHERE id = 'A';  -- 违反 CHECK (bal >= 0)\nUPDATE acc SET bal = bal + 600 WHERE id = 'B';\nCOMMIT;  -- 事务已失败，实际执行的是回滚",
        raw:"-- 自动提交：每条语句单独生效\nUPDATE acc SET bal = bal - 600 WHERE id = 'A';  -- 违反 CHECK (bal >= 0)\nUPDATE acc SET bal = bal + 600 WHERE id = 'B';"},
   txn:{steps:[['A 扣 600 → −100：违反约束 CHECK (bal >= 0)，语句报错','bad'],['事务进入失败状态，之后的语句一律拒绝',''],['COMMIT 实际执行的是回滚：两边都不变','good']], A:500, B:300, bad:[],
        say:'约束挡住了非法状态，事务又把两条语句「同生共死」绑在一起，于是整笔转账被拒绝，账面保持一致。'},
   raw:{steps:[['A 扣 600：违反约束，这一条被拒绝',''],['应用没察觉，继续执行第二条：B 加 600 → 900，自动提交成功','bad'],['结果：A 没扣钱，B 却多了 600','bad']], A:500, B:900, bad:['B','T'],
        say:'约束只能守住单条语句。没有事务，失败的一半和成功的一半各管各的，总额从 800 变成 1400。'}},
  read:{L:'I',
   sql:{txn:"-- T1：转账\nBEGIN;\nUPDATE acc SET bal = bal - 100 WHERE id = 'A';\n    -- 此刻，对账任务执行：SELECT SUM(bal) FROM acc;\nUPDATE acc SET bal = bal + 100 WHERE id = 'B';\nCOMMIT;",
        raw:"UPDATE acc SET bal = bal - 100 WHERE id = 'A';  -- 立即生效\n    -- 此刻，对账任务执行：SELECT SUM(bal) FROM acc;\nUPDATE acc SET bal = bal + 100 WHERE id = 'B';"},
   txn:{steps:[['A 扣 100（未提交，只有 T1 自己看得见）',''],['对账任务读合计：只看已提交的数据 → 800','good'],['B 加 100，提交','']], A:400, B:400, seen:800, bad:[],
        say:'隔离性让对账任务看不到转账的中间状态：它要么看到转账之前，要么看到之后，永远不会看到「钱在路上」。详见下面的 <a href="#d-iso">隔离级别</a> 和 <a href="#d-mvcc">MVCC</a>。'},
   raw:{steps:[['A 扣 100 → 400，立即对所有人可见',''],['对账任务读合计 → 700，触发「账不平」告警','bad'],['B 加 100 → 400','']], A:400, B:400, seen:700, bad:['S'],
        say:'最终余额没错，但有人在中间看到了一个从未「合法存在」的世界。读到中间状态，是许多偶发对账错误的来源。'}},
  power:{L:'D',
   sql:{txn:"BEGIN;\nUPDATE acc SET bal = bal - 100 WHERE id = 'A';\nUPDATE acc SET bal = bal + 100 WHERE id = 'B';\nCOMMIT;  -- 返回「成功」\n-- ⚡ 断电：改过的数据页还在内存里",
        raw:"UPDATE acc SET bal = bal - 100 WHERE id = 'A';\nUPDATE acc SET bal = bal + 100 WHERE id = 'B';\n-- 返回「成功」，但只改了内存里的数据页\n-- ⚡ 断电"},
   txn:{steps:[['两条修改写进内存中的数据页，同时生成 Redo 日志',''],['COMMIT：先把日志顺序写入磁盘并 fsync，再返回成功','good'],['⚡ 断电，内存里的数据页全部丢失','bad'],['重启：按 WAL 重做已提交的修改 → A = 400，B = 400','good']], A:400, B:400, bad:[],
        say:'持久性的承诺是「提交成功 = 不会丢」。提交时不必写回数据页，只要日志先落盘，崩溃后就能重做。详见下面的 <a href="#d-wal">WAL 演示</a>。'},
   raw:{steps:[['两条修改只改了内存中的数据页',''],['返回「成功」，客户看到转账完成',''],['⚡ 断电，内存里的修改全部丢失','bad'],['重启：磁盘上还是旧数据 → A = 500，B = 300','bad']], A:500, B:300, bad:['A','B'],
        say:'客户已经收到「转账成功」，钱却回到了原样。没有落盘的日志，就没有任何证据证明这笔转账发生过。'}}
 };
 let sc = 'crash', mode = 'txn';
 const box = M.$('acid-letters');
 box.innerHTML = LET.map(l => `<button type="button" class="acid-l" data-k="${l.k}" aria-pressed="false"><b>${l.k}</b><span>${l.name} <em>${l.en}</em></span><i>${l.mech}</i><small>${l.g}</small></button>`).join('');
 const setSeg = (id, attr, v) => M.qa('button', M.$(id)).forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] === v));
 const draw = () => {
  const s = SC[sc], r = s[mode], L = LET.find(l => l.k === s.L);
  M.qa('.acid-l', box).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === s.L));
  M.$('acid-sql').innerHTML = M.hl(s.sql[mode]);
  M.$('acid-trace').innerHTML = r.steps.map((st, i) => `<li class="${st[1]}" style="animation-delay:${(i * .28).toFixed(2)}s">${st[0]}</li>`).join('');
  const tile = (key, v, lab) => `<div class="k${r.bad.includes(key) ? ' hot' : ''}"><b>${v}</b><span>${lab}</span></div>`;
  M.$('acid-acc').innerHTML = tile('A', r.A, '账户 A') + tile('B', r.B, '账户 B') + tile('T', r.A + r.B, '合计（应为 800）') + (r.seen != null ? tile('S', r.seen, '对账任务看到的合计') : '');
  const ok = !r.bad.length;
  M.$('acid-say').innerHTML = `<span class="verdict ${ok ? 'good' : 'bad'}">${ok ? '数据正确' : '数据出错'}</span> ${r.say}` +
   (mode === 'txn' ? `<br><span class="small">起作用的是 <b class="red">${L.k} · ${L.name}</b>，靠的是 ${L.mech}。</span>` : `<br><span class="small">缺的是 <b class="red">${L.k} · ${L.name}</b>：${L.g}。</span>`);
 };
 box.addEventListener('click', e => { const b = e.target.closest('.acid-l'); if (!b) return; sc = LET.find(l => l.k === b.dataset.k).sc; setSeg('acid-sc', 's', sc); draw(); });
 M.seg('acid-sc', d => { sc = d.s; draw(); });
 M.seg('acid-mode', d => { mode = d.m; draw(); });
 draw();
});

// ===== d-iso：并发异常 × 隔离级别 =====
M.safe('d-iso', () => {
 const LV = [['ru','读未提交'],['rc','读已提交'],['rr','可重复读'],['sr','可串行化']];
 const LVN = Object.fromEntries(LV);
 const SNAP_WHY = '读已提交每条语句都重新拍快照，T2 刚提交的修改当然看得见。';
 const SC = {
  dirty:{name:'脏读', n1:'', n2:'', setup:'acc 表：账户 A 的余额 bal = 500。',
   steps:[
    {t:1, sql:'BEGIN;'},
    {t:2, sql:'BEGIN;'},
    {t:1, sql:"UPDATE acc SET bal = 400 WHERE id = 'A';", out:{v:'改成 400（未提交）', why:'T1 写下一个新版本并持有 A 的行锁，但还没提交。'}},
    {t:2, sql:"SELECT bal FROM acc WHERE id = 'A';", out:lv => lv === 'ru' ? {v:'→ 400', c:'bad', why:'读未提交直接读最新数据，不管它有没有提交。'} : {v:'→ 500', c:'good', why:'只读已提交的版本。读的是旧版本，不需要等 T1 的行锁——这就是 MVCC 的「读不阻塞写」。'}},
    {t:1, sql:'ROLLBACK;', out:{v:'撤销：400 作废', why:'T1 放弃了修改，400 这个值从未被提交过。'}},
    {t:2, sql:"SELECT bal FROM acc WHERE id = 'A';", out:{v:'→ 500'}},
    {t:2, sql:'COMMIT;'}
   ],
   verdict:lv => lv === 'ru' ? [1, 'T2 第一次读到的 400 从来没有被提交过。如果 T2 据此做了决策（比如判定余额不足、拒绝放款），就是基于一个不存在的值。'] : [0, `${LVN[lv]}至少保证「只读已提交的数据」，脏读被挡住，而且读者不用等写者。`]},
  nonrep:{name:'不可重复读', setup:'acc 表：账户 A 的余额 bal = 500。',
   steps:[
    {t:1, sql:'BEGIN;'},
    {t:2, sql:'BEGIN;'},
    {t:1, sql:"SELECT bal FROM acc WHERE id = 'A';", out:lv => ({v:'→ 500', why:lv === 'rr' || lv === 'sr' ? '这是 T1 的第一条语句，PostgreSQL 在此刻为整个事务拍下快照。' : '读到当前已提交的 500。'})},
    {t:2, sql:"UPDATE acc SET bal = 400 WHERE id = 'A';", out:{v:'改成 400'}},
    {t:2, sql:'COMMIT;', out:{v:'提交', why:'400 成为新的已提交版本。'}},
    {t:1, sql:"SELECT bal FROM acc WHERE id = 'A';", out:lv => (lv === 'ru' || lv === 'rc') ? {v:'→ 400', c:'bad', why:lv === 'rc' ? SNAP_WHY : '读未提交总是读最新数据。'} : {v:'→ 500', c:'good', why:'事务级快照在第一次读时就固定了，之后别人提交的修改都看不见。'}},
    {t:1, sql:'COMMIT;'}
   ],
   verdict:lv => (lv === 'ru' || lv === 'rc') ? [1, '同一事务里两次读同一行，结果不同。对账、报表这类需要「同一时刻视图」的任务会前后矛盾。'] : [0, '整个事务读的都是同一个快照，两次读到的都是 500。']},
  phantom:{name:'幻读', setup:'orders 表里金额 amount > 100 的订单有 2 笔。',
   steps:[
    {t:1, sql:'BEGIN;'},
    {t:2, sql:'BEGIN;'},
    {t:1, sql:'SELECT COUNT(*) FROM orders WHERE amount > 100;', out:{v:'→ 2'}},
    {t:2, sql:'INSERT INTO orders (id, amount) VALUES (9, 300);', out:{v:'插入一笔 300', why:'新插入的行满足 T1 的查询条件。行锁锁不住「还不存在的行」。'}},
    {t:2, sql:'COMMIT;'},
    {t:1, sql:'SELECT COUNT(*) FROM orders WHERE amount > 100;', out:lv => (lv === 'ru' || lv === 'rc') ? {v:'→ 3', c:'bad', why:'T2 插入并提交的新行像幽灵一样「冒」了出来。'} : {v:'→ 2', c:'good', why:'快照里没有那一行。注意：SQL 标准其实允许可重复读出现幻读，是 PostgreSQL 的快照实现把它挡住了；MySQL 的普通快照读也一样，加锁读则靠间隙锁阻止插入。'}},
    {t:1, sql:'COMMIT;'}
   ],
   verdict:lv => (lv === 'ru' || lv === 'rc') ? [1, '同一个条件查两次，第二次多出一行。按「先数一数再决定」写的逻辑（比如限购、名额）会被打破。'] : [0, '快照覆盖的是整张表在某一刻的状态，后插入的行同样看不见。']},
  lost:{name:'丢失更新', setup:'账户 A 余额 500。T1 要存 100，T2 要存 50，都在应用里「先读、算好、再写回」。',
   steps:[
    {t:1, sql:'BEGIN;'},
    {t:2, sql:'BEGIN;'},
    {t:1, sql:"SELECT bal FROM acc WHERE id = 'A';", out:{v:'→ 500'}},
    {t:2, sql:"SELECT bal FROM acc WHERE id = 'A';", out:{v:'→ 500'}},
    {t:1, sql:"UPDATE acc SET bal = 600 WHERE id = 'A';  -- 500+100", out:{v:'改成 600（持有行锁）'}},
    {t:2, sql:"UPDATE acc SET bal = 550 WHERE id = 'A';  -- 500+50", out:{v:'⏳ 等待 T1 的行锁', c:'wait', why:'两个事务改同一行，后来者必须等先来者提交或回滚。所有隔离级别都会加这把写锁。'}},
    {t:1, sql:'COMMIT;', out:lv => (lv === 'ru' || lv === 'rc')
      ? {v:'提交，释放行锁', o:{v:'锁释放 → UPDATE 执行，bal = 550', c:'bad'}, why:'T2 拿到锁后直接在最新版本上执行，可它写的 550 是基于过时的 500 算出来的。'}
      : {v:'提交，释放行锁', o:{v:'✗ ERROR: could not serialize access due to concurrent update', c:'err'}, why:'T2 的快照里 A 还是 500，可这一行已被一个它看不见的事务改过并提交。PostgreSQL 宁可让 T2 失败，也不让它覆盖自己看不见的修改（「先更新者胜」）。'}},
    {t:2, sql:'COMMIT;', out:lv => (lv === 'ru' || lv === 'rc') ? {v:'提交，最终 bal = 550', c:'bad'} : {v:'只能 ROLLBACK；重试后读到 600，写入 650', c:'good', why:'应用捕获序列化失败并重试整个事务，这次读到的是 600。'}}
   ],
   verdict:lv => (lv === 'ru' || lv === 'rc') ? [1, '最终余额 550，T1 存进去的 100 不翼而飞（正确应为 650）。改成 UPDATE … SET bal = bal + 50 这种原子写法，或先 SELECT … FOR UPDATE 加锁，在任何级别都能避免。'] : [0, 'T2 收到序列化失败，回滚后重试，最终 650。提醒：MySQL InnoDB 的可重复读不报这个错，同样的写法会丢失更新。']},
  skew:{name:'写偏斜', setup:'doctors 表：Alice 和 Bob 都在值班。规则：至少一人值班。两人同时申请下班。',
   steps:[
    {t:1, sql:'BEGIN;  -- Alice'},
    {t:2, sql:'BEGIN;  -- Bob'},
    {t:1, sql:'SELECT COUNT(*) FROM doctors WHERE on_call;', out:{v:'→ 2，可以下班'}},
    {t:2, sql:'SELECT COUNT(*) FROM doctors WHERE on_call;', out:{v:'→ 2，可以下班'}},
    {t:1, sql:"UPDATE doctors SET on_call = false WHERE name = 'Alice';", out:{v:'改 Alice 那一行'}},
    {t:2, sql:"UPDATE doctors SET on_call = false WHERE name = 'Bob';", out:{v:'改 Bob 那一行（不同的行，不用等锁）', why:'两个事务改的是不同的行，没有任何写写冲突，行锁发现不了问题。'}},
    {t:1, sql:'COMMIT;', out:{v:'提交'}},
    {t:2, sql:'COMMIT;', out:lv => lv === 'sr' ? {v:'✗ ERROR: could not serialize access due to read/write dependencies', c:'err', why:'SSI 追踪到：T1 读过的数据被 T2 改了，T2 读过的数据被 T1 改了，形成危险的读写依赖结构，于是中止后提交的那个。'} : {v:'提交', c:'bad', why:lv === 'rr' ? '快照隔离只检查「写写冲突」。两人各改各的行，快照也看不出问题。' : '没有写写冲突，提交顺利。'}}
   ],
   verdict:lv => lv === 'sr' ? [0, 'Bob 的事务被中止，重试时读到只有 1 人值班，于是不再下班。只有可串行化（SSI 或严格的两阶段锁）防得住写偏斜。'] : [1, '没人值班了！单看每个事务都合法（读到 2 人值班才下班），合起来却违反了规则。快照隔离也防不住写偏斜。']}
 };
 const ORDER = ['dirty', 'nonrep', 'phantom', 'lost', 'skew'];
 const MARK = {phantom:{rr:'*'}, lost:{rr:'†'}, dirty:{ru:'‡'}};
 let sc = 'dirty', lv = 'rc';
 const R = (st, l) => { let o = typeof st.out === 'function' ? st.out(l) : st.out; if (!o) o = {}; return o; };
 const title = st => {
  const w = st.sql.trim().split(/\s+/)[0].replace(/;$/, '');
  return `T${st.t} ` + ({BEGIN:'开始事务', COMMIT:'提交', ROLLBACK:'回滚', SELECT:'读取', UPDATE:'修改', INSERT:'插入'}[w] || '执行');
 };
 const lanes = M.$('iso-lanes');
 const build = () => {
  const s = SC[sc];
  M.$('iso-setup').textContent = '初始状态：' + s.setup;
  let h = '<div class="lh">#</div><div class="lh">事务 T1</div><div class="lh">事务 T2</div>';
  s.steps.forEach((st, i) => {
   const o = R(st, lv);
   const me = `<code>${M.hl(st.sql)}</code>${o.v ? `<div class="iso-o ${o.c || ''}">${M.esc(o.v)}</div>` : ''}`;
   const other = o.o ? `<div class="iso-o side ${o.o.c || ''}">${M.esc(o.o.v)}</div>` : '';
   h += `<div class="tk" data-i="${i}">${i + 1}</div><div data-i="${i}">${st.t === 1 ? me : other}</div><div data-i="${i}">${st.t === 2 ? me : other}</div>`;
  });
  lanes.innerHTML = h;
  // 矩阵
  M.qa('button', M.$('iso-mx')).forEach(b => b.classList.toggle('cur', b.dataset.s === sc && b.dataset.l === lv));
 };
 const render = i => {
  const s = SC[sc], n = s.steps.length, st = s.steps[i], o = R(st, lv);
  M.qa('[data-i]', lanes).forEach(el => { const k = +el.dataset.i; el.classList.toggle('fut', k > i); el.classList.toggle('cur', k === i); });
  const why = o.why || st.why || (st.sql.startsWith('BEGIN') ? '开始事务。' : st.sql.startsWith('COMMIT') ? '提交事务。' : '');
  M.$('iso-step').innerHTML = `<p class="sn">第 ${i + 1} / ${n} 步 · ${s.name} · ${LVN[lv]}</p><h4>${title(st)}${o.v ? '：' + M.esc(o.v) : ''}</h4><p>${why}</p>`;
  const vd = M.$('iso-verdict');
  if (i === n - 1) { const [bad, txt] = s.verdict(lv); vd.innerHTML = `<span class="verdict ${bad ? 'bad' : 'good'}">${bad ? '异常发生' : '异常被阻止'}</span> ${txt}`; }
  else vd.innerHTML = '<span class="small">单步执行到最后，这里会给出判定。</span>';
 };
 // 矩阵（只建一次）
 M.$('iso-mx').innerHTML = `<thead><tr><th>异常</th>${LV.map(l => `<th>${l[1]}</th>`).join('')}</tr></thead><tbody>` +
  ORDER.map(k => `<tr><td>${SC[k].name}</td>${LV.map(([l, ln]) => { const y = SC[k].verdict(l)[0]; const m = (MARK[k] || {})[l] || ''; return `<td><button type="button" class="${y ? 'y' : 'n'}" data-s="${k}" data-l="${l}" aria-label="${SC[k].name} · ${ln}：${y ? '会发生' : '不会'}">${y ? '会' : '不会'}${m}</button></td>`; }).join('')}</tr>`).join('') + '</tbody>';
 build();
 const stp = M.stepper('iso', () => SC[sc].steps.length, render, {ms:1500});
 const setSeg = (id, attr, v) => M.qa('button', M.$(id)).forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] === v));
 M.seg('iso-sc', d => { sc = d.s; build(); stp.stop(); stp.go(0); });
 M.seg('iso-lv', d => { lv = d.l; build(); stp.go(Math.min(stp.i, SC[sc].steps.length - 1)); });
 M.$('iso-mx').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const changed = b.dataset.s !== sc;
  sc = b.dataset.s; lv = b.dataset.l; setSeg('iso-sc', 's', sc); setSeg('iso-lv', 'l', lv);
  build(); stp.stop(); stp.go(changed ? 0 : SC[sc].steps.length - 1);
 });
});

// ===== d-mvcc：版本链与可见性（PostgreSQL 风格，事务级快照） =====
M.safe('d-mvcc', () => {
 let S, sel = null, row = 'A', busy = false, seen = null, logs = [];
 const ROWS = ['A', 'B'];
 const reset = () => {
  S = {next:100, tx:{90:{id:90, st:'c', init:true}}, rows:{A:[{v:500, xmin:90, xmax:null}], B:[{v:300, xmin:90, xmax:null}]}};
  sel = null; seen = null; logs = [];
  say('先点「开始事务」。可以开两三个事务，交替读写，比较它们各自看到什么。');
 };
 const st = x => S.tx[x] ? S.tx[x].st : 'c';
 const X = x => 'T' + x;
 const active = () => Object.values(S.tx).filter(t => t.st === 'a');
 const lg = (b, t, c = '') => { logs.unshift({b, t, c}); if (logs.length > 30) logs.pop(); };
 const say = h => { const el = M.$('mv-say'); if (el) el.innerHTML = h; };
 const snapTxt = t => (t.snap.xip.length ? `看不见 ${t.snap.xip.map(X).join('、')}（开始时还在运行）以及 ` : '看不见 ') + `${X(t.snap.xmax)} 及以后的事务`;
 // x 对事务 t 的快照来说：已提交且在快照之前
 const seesC = (t, x) => st(x) === 'c' && x < t.snap.xmax && !t.snap.xip.includes(x);
 const check = (t, v) => {
  const r = [];
  if (v.xmin === t.id) r.push(`xmin = ${X(v.xmin)} 是我自己 → 我写的版本`);
  else if (st(v.xmin) === 'x') return {vis:false, r:[`xmin = ${X(v.xmin)} 已回滚 → 作废版本，不可见`]};
  else if (st(v.xmin) === 'a') return {vis:false, r:[`xmin = ${X(v.xmin)} 还没提交 → 不可见`]};
  else if (!seesC(t, v.xmin)) return {vis:false, r:[`xmin = ${X(v.xmin)} 在我的快照之后才提交 → 不可见`]};
  else r.push(`xmin = ${X(v.xmin)}${S.tx[v.xmin] && S.tx[v.xmin].init ? '（初始数据）' : ''} 已提交，且在我的快照之前 ✓`);
  if (v.xmax == null) { r.push('xmax 为空 → 没被覆盖 → <b>可见</b>'); return {vis:true, r}; }
  if (v.xmax === t.id) { r.push(`xmax = ${X(v.xmax)} 是我自己 → 我已经把它改掉了 → 不可见`); return {vis:false, r}; }
  if (st(v.xmax) === 'x') { r.push(`xmax = ${X(v.xmax)} 已回滚 → 覆盖无效 → <b>可见</b>`); return {vis:true, r}; }
  if (st(v.xmax) === 'a') { r.push(`xmax = ${X(v.xmax)} 还没提交 → 覆盖对我无效 → <b>可见</b>`); return {vis:true, r}; }
  if (!seesC(t, v.xmax)) { r.push(`xmax = ${X(v.xmax)} 在我的快照之后才提交 → 对我来说还没被覆盖 → <b>可见</b>`); return {vis:true, r}; }
  r.push(`xmax = ${X(v.xmax)} 已提交且在快照之前 → 已被覆盖 → 不可见`); return {vis:false, r};
 };
 const isDead = v => st(v.xmin) === 'x' || (v.xmax != null && st(v.xmax) === 'c');
 const horizon = () => { const a = active(); return a.length ? Math.min(...a.flatMap(t => [t.id, ...t.snap.xip])) : S.next; };
 const removable = v => st(v.xmin) === 'x' || (v.xmax != null && st(v.xmax) === 'c' && v.xmax < horizon());

 const begin = () => {
  if (active().length >= 4) { say('最多同时开 4 个事务，先提交或回滚几个。'); return; }
  const id = S.next++;
  const t = {id, st:'a', snap:{xip:active().map(a => a.id), xmax:S.next}};
  S.tx[id] = t; sel = id;
  lg(X(id), `开始。快照：${snapTxt(t)}`);
  say(`<h4>${X(id)} 开始</h4><p>它的快照记下了此刻的世界：${snapTxt(t)}。之后无论别人提交什么，只要不在快照里，${X(id)} 都看不见。</p>`);
 };
 const read = () => {
  const t = S.tx[sel]; if (!t || t.st !== 'a') return;
  const vs = S.rows[row];
  const res = vs.map(v => ({v, ...check(t, v)}));
  const hit = res.find(x => x.vis);
  seen = hit ? {v:hit.v, t:t.id} : null;
  lg(X(t.id), `读账户 ${row} → ${hit ? hit.v.v : '（无可见版本）'}`, 'good');
  say(`<h4>${X(t.id)} 读账户 ${row}：看到 ${hit ? hit.v.v : '—'}</h4>` +
   `<table class="tbl mv-chk"><thead><tr><th>版本</th><th>可见性判断</th></tr></thead><tbody>` +
   res.map((x, i) => `<tr class="${x.vis ? 'mv-yes' : ''}"><td>v${i + 1}<br><span class="small">余额 ${x.v.v}</span></td><td>${x.r.join('<br>')}</td></tr>`).join('') +
   '</tbody></table>');
 };
 const update = () => {
  const t = S.tx[sel]; if (!t || t.st !== 'a') return;
  const vs = S.rows[row];
  const tip = [...vs].reverse().find(v => st(v.xmin) !== 'x');
  if (tip.xmin !== t.id && st(tip.xmin) === 'a') {
   lg(X(t.id), `想改账户 ${row}，但 ${X(tip.xmin)} 正在改它 → 需等待`, 'bad');
   say(`<h4>${X(t.id)} 被挡住</h4><p>${X(tip.xmin)} 已经改了账户 ${row} 但还没提交，它持有这一行的写锁。真实数据库里 ${X(t.id)} 会在这里阻塞：等 ${X(tip.xmin)} 回滚就继续；等它提交，在可重复读下 ${X(t.id)} 会收到序列化失败。先去提交或回滚 ${X(tip.xmin)} 吧。</p>`);
   return;
  }
  const vis = vs.find(v => check(t, v).vis);
  if (vis !== tip) {
   t.st = 'x'; seen = null;
   lg(X(t.id), `改账户 ${row} 失败：could not serialize access due to concurrent update → 事务中止`, 'bad');
   say(`<h4>${X(t.id)} 收到序列化失败</h4><p>${X(t.id)} 能看见的是余额 ${vis ? vis.v : '—'} 的旧版本，可这一行已经被 ${X(tip.xmin)} 改过并提交——而 ${X(tip.xmin)} 不在 ${X(t.id)} 的快照里。如果让它在旧值上继续改，就会覆盖一个它看不见的修改（丢失更新）。PostgreSQL 的可重复读选择中止 ${X(t.id)}，由应用重试。</p>`);
   return;
  }
  vis.xmax = t.id;
  const nv = {v:vis.v + 100, xmin:t.id, xmax:null};
  vs.push(nv); seen = null;
  lg(X(t.id), `改账户 ${row}：${vis.v} → ${nv.v}（旧版本 xmax 记为 ${X(t.id)}，新版本 xmin = ${X(t.id)}）`);
  say(`<h4>${X(t.id)} 更新账户 ${row}</h4><p>旧版本没有被覆盖，只是在 xmax 上记下 ${X(t.id)}；同时追加一个余额 ${nv.v} 的新版本，xmin = ${X(t.id)}。在 ${X(t.id)} 提交之前，其他事务继续读旧版本，互不阻塞。</p>`);
 };
 const finish = c => {
  const t = S.tx[sel]; if (!t || t.st !== 'a') return;
  t.st = c ? 'c' : 'x'; seen = null;
  lg(X(t.id), c ? '提交' : '回滚', c ? 'good' : 'bad');
  say(c ? `<h4>${X(t.id)} 提交</h4><p>不需要改动任何数据：只在事务状态表里把 ${X(t.id)} 标成「已提交」。从此，快照里包含它的事务能看见它写的版本，它覆盖掉的旧版本变成死版本。</p>`
        : `<h4>${X(t.id)} 回滚</h4><p>同样不需要改数据：${X(t.id)} 被标成「已回滚」，它写的版本自动变得不可见（作废），它在旧版本上记的 xmax 也随之失效。</p>`);
  const nx = active().slice(-1)[0]; if (nx) sel = nx.id;
 };
 const vacuum = () => {
  const hz = horizon();
  let n = 0, kept = 0;
  ROWS.forEach(r => { S.rows[r] = S.rows[r].filter(v => { if (!isDead(v)) return true; if (removable(v)) { n++; return false; } kept++; return true; }); });
  seen = null;
  const blocker = active().sort((a, b) => Math.min(a.id, ...a.snap.xip) - Math.min(b.id, ...b.snap.xip))[0];
  lg('VAC', `回收 ${n} 个死版本${kept ? `，${kept} 个被挡住` : ''}`, kept ? 'bad' : 'good');
  say(`<h4>VACUUM：回收 ${n} 个，保留 ${kept} 个死版本</h4><p>清理水位线是 ${X(hz)}：只有在它之前就已被覆盖（xmax 已提交且小于水位线）或已作废的版本，才对所有活跃事务都不可见。` +
   (kept && blocker ? `剩下的 ${kept} 个被活跃事务 ${X(blocker.id)} 挡住——它的快照可能还要读这些旧版本。事务开得越久，挡住的死版本越多，表就越「胖」。` : '现在没有活跃事务需要旧版本，死版本全部可以回收。') + '</p>');
 };
 const draw = () => {
  // 事务列表
  const txs = Object.values(S.tx).filter(t => !t.init);
  M.$('mv-txs').innerHTML = txs.length ? txs.map(t => `<button type="button" class="mv-tx${t.st !== 'a' ? ' done' : ''}" data-x="${t.id}" aria-pressed="${t.id === sel}">${X(t.id)} · ${{a:'活跃', c:'已提交', x:'已回滚'}[t.st]}<small>${t.st === 'a' ? M.esc(snapTxt(t)) : '已结束'}</small></button>`).join('') : '<span class="small">还没有事务。</span>';
  const t = S.tx[sel], can = t && t.st === 'a' && !busy;
  M.$('mv-who').textContent = '选中事务：' + (t ? X(t.id) + (t.st === 'a' ? '' : '（已结束）') : '—');
  ['mv-read', 'mv-upd', 'mv-commit', 'mv-abort'].forEach(id => M.$(id).disabled = !can);
  ['mv-begin', 'mv-vac', 'mv-reset', 'mv-long'].forEach(id => M.$(id).disabled = busy);
  M.qa('button', M.$('mv-row')).forEach(b => { b.disabled = busy; b.setAttribute('aria-pressed', b.dataset.r === row); });
  // 版本链
  const xs = x => `<span class="xs-${st(x)}">${X(x)}</span>`;
  M.$('mv-chain').innerHTML = ROWS.map(r => `<div class="mv-row"><h5>账户 ${r}${r === row ? ' · 当前操作' : ''}</h5><div class="mv-chain">` +
   S.rows[r].map((v, i) => {
    const dead = isDead(v), unc = st(v.xmin) === 'a';
    const cls = dead ? 'dead' : unc ? 'unc' : 'live';
    const tag = st(v.xmin) === 'x' ? '作废' : dead ? '死版本' : unc ? '未提交' : (v.xmax != null && st(v.xmax) === 'a') ? '正被改写' : '最新已提交';
    const isSeen = seen && seen.v === v;
    return (i ? '<span class="mv-arr" aria-hidden="true">→</span>' : '') +
     `<div class="mv-v ${cls}${isSeen ? ' seen' : ''}"><span class="mv-tag">v${i + 1} · ${tag}</span><b>${v.v}</b><span class="x">xmin ${xs(v.xmin)}</span><span class="x">xmax ${v.xmax == null ? '—' : xs(v.xmax)}</span>${isSeen ? `<span class="mv-seen">${X(seen.t)} 看到的</span>` : ''}</div>`;
   }).join('') + '</div></div>').join('');
  const all = ROWS.flatMap(r => S.rows[r]);
  M.$('mv-nv').textContent = all.length;
  M.$('mv-dead').textContent = all.filter(isDead).length;
  M.$('mv-hz').textContent = active().length ? X(horizon()) : '无活跃事务';
  M.$('mv-log').innerHTML = logs.map(l => `<li class="${l.c}"><b>${M.esc(l.b)}</b><span>${M.esc(l.t)}</span></li>`).join('');
 };
 const act = f => () => { if (busy) return; f(); draw(); };
 M.$('mv-begin').onclick = act(begin);
 M.$('mv-read').onclick = act(read);
 M.$('mv-upd').onclick = act(update);
 M.$('mv-commit').onclick = act(() => finish(true));
 M.$('mv-abort').onclick = act(() => finish(false));
 M.$('mv-vac').onclick = act(vacuum);
 M.$('mv-reset').onclick = act(reset);
 M.$('mv-txs').addEventListener('click', e => { const b = e.target.closest('.mv-tx'); if (!b || busy) return; sel = +b.dataset.x; draw(); });
 M.$('mv-row').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || busy) return; row = b.dataset.r; draw(); });
 M.$('mv-long').onclick = async () => {
  if (busy) return;
  reset(); row = 'A'; busy = true; draw();
  const steps = [
   () => { begin(); lg('说明', `${X(sel)} 是一个要跑很久的报表事务`); },
   () => read(),
   () => begin(), () => update(), () => finish(true),
   () => begin(), () => update(), () => finish(true),
   () => vacuum(),
   () => { sel = 100; read(); },
   () => { sel = 100; finish(true); },
   () => vacuum()
  ];
  try { for (const f of steps) { f(); draw(); await M.sleep(1100); } }
  finally { busy = false; draw(); }
 };
 reset(); draw();
});

// ===== d-wal：WAL 与崩溃恢复 =====
M.safe('d-wal', () => {
 const PROG = [
  {tx:'T1', p:'A', d:5}, {tx:'T2', p:'B', d:5}, {tx:'T1', p:'C', d:5}, {tx:'T1', c:1},
  {tx:'T2', p:'A', d:3}, {tx:'T3', p:'C', d:-10}, {tx:'T3', c:1}, {tx:'T2', p:'B', d:1}
 ];
 const INIT = {A:10, B:20, C:30}, PG = ['A', 'B', 'C'];
 let S, on = true;
 const reset = () => {
  S = {pc:0, lsn:0, disk:{}, bp:{}, wb:[], wf:[], tx:{}, crashed:false, done:false, logs:[], res:null};
  PG.forEach(p => S.disk[p] = {v:INIT[p], l:0, ops:new Set()});
 };
 const L = (b, t, c = '') => S.logs.unshift({b, t, c});
 const load = p => S.bp[p] || (S.bp[p] = {v:S.disk[p].v, l:S.disk[p].l, d:false, ops:new Set(S.disk[p].ops)});
 const flushWal = (upto = Infinity) => {
  const mv = S.wb.filter(r => r.lsn <= upto);
  S.wb = S.wb.filter(r => r.lsn > upto); S.wf.push(...mv);
  return mv.length;
 };
 const activeTx = () => Object.keys(S.tx).filter(k => S.tx[k].st === 'a');
 const flushPage = p => {
  const b = S.bp[p]; if (!b || !b.d) return;
  if (on) { const n = flushWal(b.l); if (n) L('WAL', `写回页 ${p} 之前，先把日志刷到 #${b.l}（${n} 条）——WAL 原则`); }
  const unc = activeTx().some(k => S.tx[k].pages.has(p));
  S.disk[p] = {v:b.v, l:b.l, ops:new Set(b.ops)}; b.d = false;
  L('刷盘', `页 ${p} = ${b.v} 写回磁盘${unc ? '（含未提交的修改：Steal）' : ''}`);
 };
 const next = () => {
  const op = PROG[S.pc]; if (!op || S.crashed) return;
  const t = S.tx[op.tx] || (S.tx[op.tx] = {st:'a', pages:new Set(), ack:false});
  if (op.c) {
   if (on) { const r = {lsn:++S.lsn, tx:op.tx, k:'commit'}; S.wb.push(r); const n = flushWal(); L(op.tx, `提交：日志刷到 #${r.lsn}（fsync ${n} 条）→ 返回成功`, 'good'); }
   else L(op.tx, '提交：直接返回成功（日志和数据页都没落盘）', 'bad');
   t.st = 'c'; t.ack = true;
  } else {
   const b = load(op.p), before = b.v, after = b.v + op.d;
   if (on) { const r = {lsn:++S.lsn, tx:op.tx, p:op.p, b:before, a:after}; S.wb.push(r); b.l = r.lsn; L(op.tx, `${op.p}: ${before} → ${after}，日志 #${r.lsn} 进入 WAL 缓冲`); }
   else L(op.tx, `${op.p}: ${before} → ${after}，只改了内存里的页`);
   b.v = after; b.d = true; b.ops.add(S.pc); t.pages.add(op.p);
  }
  S.pc++;
 };
 const ckpt = () => {
  if (S.crashed) return;
  if (on) flushWal();
  PG.forEach(flushPage);
  if (on) { const act = activeTx(); const r = {lsn:++S.lsn, k:'ckpt', act}; S.wb.push(r); flushWal(); L('CKPT', `Checkpoint #${r.lsn}：脏页全部写回；当时活跃的事务 [${act.join('、') || '无'}]`, 'good'); }
  else L('CKPT', '没有日志可做标记，只是把脏页写回');
 };
 const crash = () => {
  if (S.crashed) return;
  const lost = S.wb.map(r => '#' + r.lsn);
  S.bp = {}; S.wb = []; S.crashed = true;
  L('⚡', `断电！内存清空${lost.length ? '，WAL 缓冲里的 ' + lost.join(' ') + ' 随之丢失（没落盘）' : ''}`, 'bad');
 };
 const recover = () => {
  if (!S.crashed || S.done) return;
  let scanned = 0, from = 0;
  if (on) {
   const ci = S.wf.map(r => r.k).lastIndexOf('ckpt');
   from = ci + 1;
   const committed = new Set(S.wf.filter(r => r.k === 'commit').map(r => r.tx));
   const losers = [...new Set(S.wf.filter(r => r.p).map(r => r.tx))].filter(x => !committed.has(x));
   L('分析', `${ci >= 0 ? '从 Checkpoint #' + S.wf[ci].lsn + ' 开始' : '没有 Checkpoint，从日志开头开始'}；已提交：${[...committed].join('、') || '无'}；要回滚：${losers.join('、') || '无'}`);
   let skip = 0; const end = S.wf.length;
   for (let i = from; i < end; i++) {
    const r = S.wf[i]; scanned++;
    if (!r.p) continue;
    const d = S.disk[r.p];
    if (d.l < r.lsn) { d.v = r.a; d.l = r.lsn; L('重做', `#${r.lsn} ${r.tx}：页 ${r.p} = ${r.a}`); } else skip++;
   }
   if (skip) L('重做', `${skip} 条日志的修改已经在磁盘页上（页 LSN ≥ 日志 LSN），跳过`);
   const ur = S.wf.slice(0, end).filter(r => r.p && losers.includes(r.tx)).reverse();
   ur.forEach(r => { const c = {lsn:++S.lsn, k:'clr', tx:r.tx, p:r.p, a:r.b}; S.disk[r.p].v = r.b; S.disk[r.p].l = c.lsn; S.wf.push(c); L('撤销', `#${r.lsn} ${r.tx}：页 ${r.p} ${r.a} → ${r.b}（写补偿日志 #${c.lsn}）`); });
   losers.forEach(x => S.wf.push({lsn:++S.lsn, k:'abort', tx:x}));
   S.scan = {n:scanned, ck:ci >= 0 ? S.wf[ci].lsn : 0, undo:ur.length};
  } else {
   L('恢复', '没有日志：无从得知哪些事务提交了、哪些没提交，磁盘上是什么就只能是什么', 'bad');
   S.scan = null;
  }
  // 核对：已向客户端确认提交的修改必须在，未提交的必须不在
  S.res = PG.map(p => {
   let want = INIT[p], lost = 0, left = 0;
   PROG.slice(0, S.pc).forEach((op, i) => {
    if (op.p !== p) return;
    const ack = S.tx[op.tx] && S.tx[op.tx].ack;
    if (ack) want += op.d;
    if (!on) { const has = S.disk[p].ops.has(i); if (ack && !has) lost++; if (!ack && has) left++; }
   });
   return {p, got:S.disk[p].v, want, lost, left};
  });
  S.done = true;
 };
 const rec = r => r.k === 'commit' ? `#${r.lsn} ${r.tx} COMMIT` : r.k === 'ckpt' ? `#${r.lsn} CHECKPOINT [${r.act.join(',')}]` : r.k === 'clr' ? `#${r.lsn} CLR ${r.tx} ${r.p}=${r.a}` : r.k === 'abort' ? `#${r.lsn} ${r.tx} ABORT` : `#${r.lsn} ${r.tx} ${r.p}: ${r.b}→${r.a}`;
 const recCls = r => ({commit:'c', ckpt:'ck', clr:'cl', abort:'ab'}[r.k] || '');
 const draw = () => {
  const bp = M.$('wal-bp');
  bp.innerHTML = S.crashed ? '<span class="small">（已清空）</span>' : PG.map(p => {
   const b = S.bp[p];
   if (!b) return `<div class="wal-pg off"><b>${p}</b><span class="small">未载入</span></div>`;
   return `<div class="wal-pg${b.d ? ' dirty' : ''}"><b>${p} = ${b.v}</b><span>LSN ${on ? b.l : '—'}${b.d ? ' · 脏' : ''}</span>${b.d ? `<button type="button" class="b sm" data-p="${p}">刷盘</button>` : ''}</div>`;
  }).join('');
  M.$('wal-dp').innerHTML = PG.map(p => `<div class="wal-pg"><b>${p} = ${S.disk[p].v}</b><span>LSN ${on ? S.disk[p].l : '—'}</span></div>`).join('');
  const lst = (arr, empty) => arr.length ? arr.map(r => `<li class="${recCls(r)}">${rec(r)}</li>`).join('') : `<li class="none">${empty}</li>`;
  M.$('wal-wb').innerHTML = on ? lst(S.wb, S.crashed ? '（已清空）' : '（空）') : '<li class="none">（WAL 已关闭）</li>';
  M.$('wal-wf').innerHTML = on ? lst(S.wf, '（空）') : '<li class="none">（WAL 已关闭）</li>';
  const wf = M.$('wal-wf'); wf.scrollTop = wf.scrollHeight;
  M.$('wal-stage').classList.toggle('wal-crashed', S.crashed);
  M.$('wal-prog').innerHTML = PROG.map((op, i) => {
   const cls = i < S.pc ? 'done' : (i === S.pc && !S.crashed ? 'next' : '');
   const txt = op.c ? `${op.tx}：COMMIT` : `${op.tx}：页 ${op.p} ${op.d > 0 ? '+' : '−'}${Math.abs(op.d)}`;
   const ack = op.c && i < S.pc ? '<span class="ack">已返回成功</span>' : '';
   return `<li class="${cls}"><b>${i < S.pc ? '✓' : i === S.pc && !S.crashed ? '▶' : i + 1}</b><span>${txt}</span>${ack}</li>`;
  }).join('');
  const dirty = Object.values(S.bp).some(b => b.d);
  M.$('wal-next').disabled = S.crashed || S.pc >= PROG.length;
  M.$('wal-flush').disabled = S.crashed || !dirty;
  M.$('wal-ckpt').disabled = S.crashed;
  M.$('wal-crash').disabled = S.crashed;
  M.$('wal-rec').disabled = !S.crashed || S.done;
  // 结果
  const res = M.$('wal-res');
  if (S.res) {
   const ok = S.res.every(r => r.got === r.want);
   res.innerHTML = `<p style="margin:0 0 6px"><span class="verdict ${ok ? 'good' : 'bad'}">${ok ? '恢复正确' : '数据出错'}</span> ${ok ? '已向客户确认提交的修改都在，没提交的都撤掉了。' : '磁盘上的数据和「已提交的事务」对不上。'}</p>` +
    `<table class="tbl"><thead><tr><th>页</th><th>实际</th><th>应为</th><th></th></tr></thead><tbody>` +
    S.res.map(r => `<tr><td>${r.p}</td><td>${r.got}</td><td>${r.want}</td><td>${r.got === r.want ? '<span class="cG">✓</span>' : `<span class="cR">✗ ${[r.lost ? '已提交的修改丢失' : '', r.left ? '残留未提交的修改' : ''].filter(Boolean).join('；') || '不一致'}</span>`}</td></tr>`).join('') + '</tbody></table>' +
    (S.scan ? `<p class="small" style="margin:6px 0 0">恢复${S.scan.ck ? `从 Checkpoint #${S.scan.ck} 之后` : '从日志开头'}重放了 ${S.scan.n} 条日志，撤销 ${S.scan.undo} 条。${S.scan.ck ? '' : '试试在断电前做一次 Checkpoint，重放的日志会变少。'}</p>` : '<p class="small" style="margin:6px 0 0">没有日志，就没有办法区分「该重做」和「该撤销」。即使改成提交时强制写回全部数据页，多个页面的写入也不是原子的，写到一半断电同样会留下半个事务，而且每次提交都要随机写好几个页，慢得多。</p>');
  } else res.innerHTML = S.crashed ? '<p class="small" style="margin:0">已断电。点「恢复」重启数据库。</p>' : '';
  M.$('wal-log').innerHTML = S.logs.map(l => `<li class="${l.c}"><b>${M.esc(l.b)}</b><span>${M.esc(l.t)}</span></li>`).join('');
 };
 const act = f => () => { f(); draw(); };
 M.$('wal-next').onclick = act(next);
 M.$('wal-flush').onclick = act(() => PG.forEach(flushPage));
 M.$('wal-ckpt').onclick = act(ckpt);
 M.$('wal-crash').onclick = act(crash);
 M.$('wal-rec').onclick = act(recover);
 M.$('wal-reset').onclick = act(reset);
 M.$('wal-bp').addEventListener('click', e => { const b = e.target.closest('button[data-p]'); if (!b || S.crashed) return; flushPage(b.dataset.p); draw(); });
 M.seg('wal-mode', d => { on = d.m === 'on'; reset(); L('模式', on ? '遵守 WAL：先写日志，再写数据页；提交前日志必须落盘' : '关闭 WAL：只改数据页，提交时什么都不刷'); draw(); });
 reset(); draw();
});

// ===== d-cc：2PL / MVCC / OCC 对比 =====
M.safe('d-cc', () => {
 const MS = [['2pl', '两阶段锁 2PL'], ['mvcc', 'MVCC 快照隔离'], ['occ', '乐观并发 OCC']];
 const SC = {
  rw:{steps:['T1 读 X（报表）', 'T2 写 X = 80（转账）', 'T2 提交', 'T1 再读 X', 'T1 提交'],
   c:{
    '2pl':[['加共享锁 S，读到 100', ''], ['要排他锁 X，和 T1 的 S 锁冲突 → 等待', 'w'], ['还在等，没法提交', 'w'], ['读到 100，与第一次一致', ''], ['提交并释放锁 → T2 这才写入 80 并提交', '']],
    'mvcc':[['读快照里的版本 100', ''], ['生成新版本 80，不用等', 'ok'], ['提交', 'ok'], ['仍按快照读到 100，与第一次一致', ''], ['提交；旧版本 100 留给 VACUUM 回收', '']],
    'occ':[['读到 100，记入读集', ''], ['在私有工作区写 80', 'ok'], ['验证：没人改过它读的数据 → 写入并提交', 'ok'], ['读到 80，和第一次不同', ''], ['验证：读集里的 X 被 T2 改过 → 中止，重新执行', 'a']]},
   sum:{'2pl':'结果正确，但写者被读者挡住了整个报表的时间', 'mvcc':'谁也不等，代价是要保留和清理旧版本', 'occ':'没人等待，但只读的报表白跑了一趟'}},
  ww:{steps:['T1 读 X', 'T2 读 X', 'T1 写 X = X + 10', 'T2 写 X = X + 20', 'T1 提交', 'T2 提交'],
   c:{
    '2pl':[['加 S 锁，读到 100', ''], ['加 S 锁，读到 100', ''], ['要把 S 升级成 X，被 T2 的 S 锁挡住 → 等待', 'w'], ['也要升级成 X，被 T1 挡住 → 死锁！', 'a'], ['死锁检测回滚 T2；T1 拿到锁，写入 110 并提交', ''], ['T2 重试：读 110，写入 130', '']],
    'mvcc':[['读快照 100', ''], ['读快照 100', ''], ['写新版本 110，持有行锁', ''], ['要改同一行 → 等待 T1', 'w'], ['T1 提交 → T2 收到「并发更新」错误，中止', 'a'], ['T2 重试：读 110，写入 130', '']],
    'occ':[['读到 100', ''], ['读到 100', ''], ['在私有区写 110', ''], ['在私有区写 120', ''], ['验证通过 → 提交 110', 'ok'], ['验证：读集里的 X 已被 T1 改过 → 中止；重试后写入 130', 'a']]},
   sum:{'2pl':'不丢更新，但出现死锁，要靠检测和回滚解开', 'mvcc':'不丢更新：先改的赢，后改的中止重试', 'occ':'不丢更新：全程不等待，冲突到提交时才发现，T2 白做了一遍'}}
 };
 const draw = k => {
  const s = SC[k];
  const cnt = (m, f) => s.c[m].filter(x => x[1] === f).length;
  M.$('cc-t').innerHTML = `<thead><tr><th>#</th><th>操作</th>${MS.map(m => `<th>${m[1]}</th>`).join('')}</tr></thead><tbody>` +
   s.steps.map((st, i) => `<tr><td>${i + 1}</td><td>${st}</td>${MS.map(([m]) => `<td class="cc-${s.c[m][i][1] || 'n'}">${s.c[m][i][0]}</td>`).join('')}</tr>`).join('') +
   `<tr class="cc-sum"><td></td><td>小结</td>${MS.map(([m]) => `<td><span class="pill">等待 ${cnt(m, 'w')}</span><span class="pill">中止 ${cnt(m, 'a')}</span><br>${s.sum[m]}</td>`).join('')}</tr></tbody>`;
 };
 M.seg('cc-sc', d => draw(d.s));
 draw('rw');
});
