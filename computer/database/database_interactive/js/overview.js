// 总览：首屏分层图、分类练习、演进时间轴、知识地图、模块 01 实验

// 演示 id → 存在就链到演示，否则链到模块
const demoLink = (id, label, mod) => M.$(id) ? `<a href="#${id}">${label}</a>` : (mod ? `<a href="#${mod}">${label}</a>` : label);

// ===== 首屏：DBMS 概念模型（笔记 1.1） =====
M.safe('d-stack', () => {
 const svg = M.$('stk-svg');
 const C = [
  {k:'if', t:['数据模型与','查询接口'], x:34, y:120, m:['m02']},
  {k:'opt', t:['查询解析','与优化'], x:187, y:120, m:['m03']},
  {k:'tx', t:['事务与','并发控制'], x:340, y:120, m:['m05']},
  {k:'st', t:['存储与','索引管理'], x:34, y:222, m:['m04']},
  {k:'log', t:['日志与','故障恢复'], x:187, y:222, m:['m05']},
  {k:'ops', t:['权限与','运维管理'], x:340, y:222, m:['m08']}
 ];
 const HW = [{t:'内存', x:34}, {t:'磁盘 / SSD', x:187}, {t:'网络与分布式节点', x:340}];
 const STEPS = [
  {on:['app'], h:'应用发出一个请求', d:'比如一次转账：<code>UPDATE accounts SET balance = balance - 100 WHERE id = 1;</code> 应用只说「要做什么」，并不知道数据在磁盘的哪个位置。', m:['m01']},
  {on:['if'], h:'数据模型与查询接口', d:'请求面对的是「accounts 表里 id = 1 的那一行」这个逻辑视图，用 SQL 表达。这就是数据独立性：应用和物理存储隔开了。', m:['m02']},
  {on:['opt'], h:'查询解析与优化', d:'SQL 被解析成语法树，检查表和列是否存在、有没有权限；优化器根据统计信息估算成本，决定走主键索引而不是全表扫描。', m:['m03']},
  {on:['tx'], h:'事务与并发控制', d:'开启事务，对这一行加排他锁或生成新版本（MVCC）。另一个同时转账的事务看不到「扣了钱还没加到对方账户」的中间状态。', m:['m05']},
  {on:['st'], h:'存储与索引管理', d:'沿 B+Tree 找到这一行所在的数据页。页如果不在 Buffer Pool 里，就从磁盘读进内存，然后在内存里修改。', m:['m04']},
  {on:['log'], h:'日志与故障恢复', d:'提交前，先把修改写进 WAL 并刷盘；被改过的数据页可以晚点再写回。即使下一秒断电，重启后也能按日志恢复。', m:['m05']},
  {on:['ops'], h:'权限与运维管理', d:'贯穿全过程：连接认证、权限检查、审计、慢查询监控、备份与时间点恢复。', m:['m08']},
  {on:['hw'], h:'最终落到硬件上', d:'所有组件最终都在内存、磁盘 / SSD 和网络上工作。单机不够时，同样的职责要扩展到多台机器：复制、分片、共识、分布式事务。', m:['m04', 'm06']},
  {on:['if', 'opt', 'tx', 'st', 'log', 'ops'], h:'这是一个概念模型', d:'实际系统中，查询执行、事务管理、存储引擎和运行环境会以不同方式组合：MySQL 可以换存储引擎，分布式 SQL 把 SQL 层和存储层拆到不同进程甚至不同机器上。', m:['m03', 'm07']}
 ];
 const g = {};
 M.S('defs', {}, svg).innerHTML = '<marker id="stk-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" style="fill:var(--mute)"/></marker>';
 const box = (k, x, y, w, h, lines, size = 14) => {
  const G = M.S('g', {class: 'stk-n', 'data-k': k}, svg);
  M.S('rect', {x, y, width: w, height: h}, G);
  lines.forEach((t, i) => M.S('text', {x: x + w / 2, y: y + h / 2 + (i - (lines.length - 1) / 2) * (size + 4) + size * .36, 'text-anchor': 'middle', 'font-size': size, text: t}, G));
  G.setAttribute('aria-label', lines.join(''));
  g[k] = G; return G;
 };
 box('app', 150, 12, 220, 46, ['应用程序 / 用户'], 15);
 M.S('line', {x1: 260, y1: 58, x2: 260, y2: 86, class: 'svline', 'marker-end': 'url(#stk-ar)'}, svg);
 M.S('text', {x: 272, y: 77, class: 'svmute', text: '查询、写入、更新、事务请求'}, svg);
 const dbms = M.S('rect', {x: 18, y: 90, width: 484, height: 228, class: 'stk-dbms'}, svg);
 M.S('text', {x: 32, y: 110, 'font-size': 13, 'font-weight': 700, class: 'stk-lbl', text: '数据库管理系统 DBMS'}, svg);
 C.forEach(c => box(c.k, c.x, c.y, 146, 84, c.t, 14));
 // 让点击映射到正确的步骤
 const stepOf = {app: 0, if: 1, opt: 2, tx: 3, st: 4, log: 5, ops: 6, hw: 7};
 M.S('line', {x1: 260, y1: 318, x2: 260, y2: 346, class: 'svline', 'marker-end': 'url(#stk-ar)'}, svg);
 const hw = M.S('g', {class: 'stk-n stk-hw', 'data-k': 'hw', 'aria-label': '内存、磁盘与网络'}, svg);
 M.S('rect', {x: 18, y: 350, width: 484, height: 66, class: 'stk-hwbg'}, hw);
 HW.forEach(h => { M.S('rect', {x: h.x, y: 366, width: 146, height: 38}, hw); M.S('text', {x: h.x + 73, y: 390, 'text-anchor': 'middle', 'font-size': 13.5, text: h.t}, hw); });
 g.hw = hw;
 const n = M.$('stk-n'), h = M.$('stk-h'), d = M.$('stk-d'), mm = M.$('stk-m');
 const sp = M.stepper('stk', STEPS.length, i => {
  const s = STEPS[i];
  Object.entries(g).forEach(([k, G]) => G.classList.toggle('on', s.on.includes(k)));
  dbms.classList.toggle('on', i >= 1 && i <= 6);
  n.textContent = `第 ${i + 1} / ${STEPS.length} 步`;
  h.textContent = s.h; d.innerHTML = s.d;
  mm.innerHTML = s.m.map(M.chip).join('');
 }, {ms: 2600});
 Object.entries(g).forEach(([k, G]) => {
  G.style.cursor = 'pointer'; G.setAttribute('tabindex', '0'); G.setAttribute('role', 'button');
  const go = () => sp.go(stepOf[k]);
  G.addEventListener('click', go);
  G.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
 });
});

// ===== 分类维度练习（笔记 1.4、4.4） =====
M.safe('d-dims', () => {
 const CATS = [
  {k:'model', t:'逻辑数据模型'}, {k:'layout', t:'物理数据布局'}, {k:'index', t:'存储与索引结构'}, {k:'load', t:'工作负载类型'},
  {k:'product', t:'数据库产品'}, {k:'mech', t:'事务与恢复机制'}, {k:'deploy', t:'复制与高可用机制'}, {k:'infra', t:'数据基础设施（非 DBMS）'}
 ];
 const ITEMS = [
  ['关系型', 'model', '「关系」描述数据在逻辑上怎样组织成表和关系，并不规定磁盘上怎样放。关系型数据库既可以行存，也可以列存。'],
  ['列式存储', 'layout', '同一列的值放在一起，这是物理组织方式。ClickHouse 是关系模型 + 列式布局。'],
  ['B+Tree', 'index', '多层有序的索引结构，描述「数据怎样组织才好找」。它和行存列存、OLTP/OLAP 都不在同一个维度上。'],
  ['OLAP', 'load', '描述查询负载的形状：少量重查询、扫描多行、聚合少数列。'],
  ['PostgreSQL', 'product', '一个具体产品。它内部用到了 MVCC、WAL、B-tree 等机制，但它本身是产品。'],
  ['MVCC', 'mech', '多版本并发控制，是一种并发控制机制。PostgreSQL 和 InnoDB 都用它，但实现方式不同。'],
  ['主从复制', 'deploy', '部署和高可用机制：让数据有多份副本，主库故障时可以切换。'],
  ['文档型', 'model', 'JSON / BSON 文档模型，是逻辑模型：把整体读取的相关数据放进一个文档。'],
  ['LSM-Tree', 'index', '存储与索引组织思路：先写内存，再批量刷盘、后台合并。'],
  ['Kafka', 'infra', '消息系统，常和数据库协同（例如做 CDC 同步），但不属于传统意义上的 DBMS。'],
  ['行存储', 'layout', '同一行的字段放在一起，是物理布局。适合读写整条记录。'],
  ['OLTP', 'load', '大量短小的读写事务，每次只碰几行。'],
  ['ClickHouse', 'product', '产品。它采用列式布局、面向 OLAP，但「列式」「OLAP」是它的特征，不是它的类别名。'],
  ['WAL 预写日志', 'mech', '持久化与故障恢复机制：先写日志，再改数据页。'],
  ['对象存储 S3', 'infra', '数据湖常用的底层存储，不是 DBMS；Lakehouse 在它之上加了表管理和事务。'],
  ['Raft 多副本', 'deploy', '共识协议，用来让多个副本对写入顺序达成一致，属于复制与高可用机制。'],
  ['图模型', 'model', '把「关系」本身作为核心查询对象的逻辑模型，例如 Neo4j 的属性图。'],
  ['Redis', 'product', '产品：内存键值数据库。']
 ];
 const card = M.$('dm-card'), opts = M.$('dm-opts'), fb = M.$('dm-fb'), next = M.$('dm-next'), bins = M.$('dm-bins');
 let i = 0, score = 0, done = [];
 opts.innerHTML = CATS.map(c => `<button class="b sm" data-k="${c.k}">${c.t}</button>`).join('');
 const renderBins = () => {
  bins.innerHTML = CATS.map(c => {
   const xs = done.filter(d => ITEMS[d.i][1] === c.k);
   return `<div class="dm-bin"><b>${c.t}</b><span>${xs.map(d => `<i class="${d.ok ? 'ok' : 'no'}" title="${d.ok ? '答对' : '答错'}">${ITEMS[d.i][0]}</i>`).join('') || '<em>—</em>'}</span></div>`;
  }).join('');
 };
 const show = () => {
  if (i >= ITEMS.length) {
   card.innerHTML = `<span class="dm-end">完成！${ITEMS.length} 张答对 ${score} 张</span>`;
   opts.hidden = true; next.disabled = true;
   fb.innerHTML = score >= 15 ? '<b>很好</b>你已经能把「模型、布局、结构、负载、产品、机制」分开看了。' : '<b>再看一遍</b>最容易混的是：关系型（模型）vs 行存列存（布局），产品 vs 它用到的机制。';
   return;
  }
  opts.hidden = false;
  card.innerHTML = `<span class="dm-item">${ITEMS[i][0]}</span>`;
  M.qa('button', opts).forEach(b => { b.disabled = false; b.classList.remove('dm-ok', 'dm-no'); });
  fb.innerHTML = ''; next.disabled = true;
  M.$('dm-prog').textContent = `第 ${i + 1} / ${ITEMS.length} 张`;
  M.$('dm-score').textContent = `答对 ${score}`;
 };
 opts.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const [name, k, why] = ITEMS[i], ok = b.dataset.k === k;
  if (ok) score++;
  done.push({i, ok});
  M.qa('button', opts).forEach(x => { x.disabled = true; if (x.dataset.k === k) x.classList.add('dm-ok'); else if (x === b) x.classList.add('dm-no'); });
  fb.innerHTML = `<b>${ok ? '对' : '不对'}：${name} 属于「${CATS.find(c => c.k === k).t}」</b>${why}`;
  M.$('dm-score').textContent = `答对 ${score}`;
  next.disabled = false; next.focus({preventScroll: true});
  renderBins();
 });
 next.addEventListener('click', () => { i++; show(); });
 M.$('dm-reset').addEventListener('click', () => { i = 0; score = 0; done = []; renderBins(); show(); });
 renderBins(); show();
});

// ===== 演进时间轴（笔记 2.1、2.2） =====
M.safe('d-evo', () => {
 const ST = [
  {n:'文件系统时代', y:1955, yl:'1950s', f:'文件、磁盘文件，应用程序直接管理数据', p:'数据冗余、共享困难，并发和恢复全由应用负责', r:'文件系统', mod:'m01'},
  {n:'层次型 / 网状数据库', y:1966, yl:'1960s 中', f:'用树状或网络状结构组织数据', p:'访问路径与物理结构耦合较强：换个查询方式就要改程序', r:'IMS、CODASYL 网状数据库', mod:'m01'},
  {n:'关系型数据库', y:1970, yl:'1970 起', f:'关系模型、SQL、关系代数、事务和查询优化', p:'突破：逻辑组织与物理存储分离（Codd 1970）', r:'Oracle、DB2、MySQL、PostgreSQL、SQL Server', mod:'m02'},
  {n:'分布式 NoSQL', y:2006, yl:'2000s 中', f:'分布式存储、水平扩展、高可用', p:'按访问模式设计数据模型，处理分片、复制和一致性', r:'Dynamo、Bigtable、Cassandra、MongoDB、Redis', mod:'m06'},
  {n:'分布式 SQL / NewSQL', y:2012, yl:'2010s 初', f:'SQL 和事务能力与水平扩展结合', p:'突破：分布式事务、共识和数据自动分布', r:'Spanner、TiDB、OceanBase、CockroachDB', mod:'m06'},
  {n:'云原生分析与 Lakehouse', y:2013, yl:'2010s', f:'存算分离、MPP、对象存储、开放表格式', p:'突破：计算与存储独立扩展', r:'Snowflake、BigQuery、ClickHouse、Iceberg 生态', mod:'m07'},
  {n:'AI 数据检索 / 向量', y:2019, yl:'2019 前后', f:'向量、多模态数据和语义检索', p:'突破：高维向量的近似最近邻搜索', r:'Milvus、Qdrant、Weaviate、pgvector', mod:'m07'}
 ];
 const DRV = [
  {n:'数据规模增长', b:'单机磁盘、内存和 CPU 有限', t:'分布式存储、分片', s:[3, 4, 5]},
  {n:'并发量增长', b:'锁竞争、资源争用', t:'MVCC、并行执行、分布式架构', s:[2, 4]},
  {n:'查询复杂度增长', b:'传统索引难以覆盖复杂查询', t:'多种索引、优化器、专用查询引擎', s:[2, 5, 6]},
  {n:'数据结构多样化', b:'表结构不适合所有数据', t:'文档、图、键值、时序、向量', s:[3, 6]},
  {n:'可用性要求提高', b:'单机故障导致服务中断', t:'复制、故障转移、共识协议', s:[3, 4]},
  {n:'分析需求增长', b:'OLTP 与复杂分析争夺资源', t:'OLAP、列式存储、数据仓库、Lakehouse', s:[5]}
 ];
 const svg = M.$('evo-svg'), info = M.$('evo-info'), dsay = M.$('evo-drv-say');
 let sel = 2, drv = -1;
 M.$('evo-drv').innerHTML = DRV.map((d, i) => `<button class="b sm" data-i="${i}" aria-pressed="false">${d.n}</button>`).join('');
 M.$('evo-drv').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const k = +b.dataset.i; drv = drv === k ? -1 : k;
  M.qa('#evo-drv button').forEach(x => x.setAttribute('aria-pressed', +x.dataset.i === drv));
  draw(); say();
 });
 const say = () => {
  if (drv < 0) { dsay.innerHTML = '<b>驱动力</b>点上面任一驱动力，看它把哪些阶段推了出来。演进不是「新的替代旧的」，而是在不同压力下不断增加新的选择。'; return; }
  const d = DRV[drv];
  dsay.innerHTML = `<b>${d.n}</b>原有瓶颈：${d.b}。<br>推动的技术方向：<b style="display:inline;color:var(--ink)">${d.t}</b>。<br>对应阶段：${d.s.map(i => ST[i].n).join('、')}。`;
 };
 const draw = () => {
  svg.innerHTML = '';
  const W = Math.round(svg.getBoundingClientRect().width) || 700, narrow = W < 600;
  const L = narrow ? 8 : 178, R = W - 16, rh = narrow ? 46 : 34, top = 8;
  const H = top + ST.length * rh + 34;
  M.svgSize(svg, H);
  const x = M.lin(1950, 2026, L, R);
  [1950, 1970, 1990, 2010, 2026].forEach(yr => {
   M.S('line', {x1: x(yr), x2: x(yr), y1: top, y2: H - 26, class: 'evo-grid'}, svg);
   M.S('text', {x: x(yr), y: H - 8, 'text-anchor': yr === 2026 ? 'end' : 'middle', class: 'svmute', text: yr === 2026 ? '今天' : yr}, svg);
  });
  ST.forEach((s, i) => {
   const y0 = top + i * rh, by = narrow ? y0 + 22 : y0 + 7, bh = narrow ? 16 : 20;
   const hot = drv >= 0 ? DRV[drv].s.includes(i) : false;
   const G = M.S('g', {class: 'evo-row' + (i === sel ? ' sel' : '') + (drv >= 0 && !hot ? ' dim' : '') + (hot ? ' hot' : ''), tabindex: 0, role: 'button', 'aria-label': s.n}, svg);
   M.S('rect', {x: 0, y: y0, width: W, height: rh, class: 'evo-hit'}, G);
   M.S('text', {x: narrow ? x(s.y) > W * .55 ? R : x(s.y) : L - 10, y: narrow ? y0 + 15 : by + 15, 'text-anchor': narrow ? (x(s.y) > W * .55 ? 'end' : 'start') : 'end', class: 'evo-name', text: s.n}, G);
   M.S('rect', {x: x(s.y), y: by, width: R - x(s.y), height: bh, class: 'evo-bar'}, G);
   M.S('circle', {cx: x(s.y), cy: by + bh / 2, r: 5, class: 'evo-dot'}, G);
   if (!narrow) M.S('text', {x: x(s.y) + 9, y: by + 14.5, class: 'evo-yr', text: s.yl}, G);
   const go = () => { sel = i; draw(); show(); };
   G.addEventListener('click', go);
   G.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
 };
 const show = () => {
  const s = ST[sel];
  info.innerHTML = `<p class="sn">阶段 ${sel + 1} / ${ST.length} · 大致起点 ${s.yl}</p><h4>${s.n}</h4>
   <p><b>主要特征</b>　${s.f}</p><p><b>问题或突破</b>　${s.p}</p><p><b>代表</b>　${s.r}</p><p style="margin-top:6px">${M.chip(s.mod)}</p>`;
 };
 M.watch(svg, draw);
 draw(); show(); say();
});

// ===== 知识地图：八模块 + 六条主线（笔记 3、6） =====
M.safe('d-map', () => {
 const KEY = {
  m01: [['数据独立性', 'd-indep'], ['负载指纹 OLTP/OLAP', 'd-load'], ['分类维度', 'd-dims']],
  m02: [['关系代数', 'd-ra'], ['范式与更新异常', 'd-nf'], ['四种数据模型', 'd-models']],
  m03: [['SQL 执行旅程', 'd-journey'], ['代价优化器', 'd-cost']],
  m04: [['随机 / 顺序 I/O', 'd-io'], ['B+Tree', 'd-bt'], ['LSM-Tree', 'd-lsm'], ['行存 vs 列存', 'd-rowcol'], ['倒排索引', 'd-inv']],
  m05: [['ACID', 'd-acid'], ['隔离级别', 'd-iso'], ['MVCC', 'd-mvcc'], ['WAL 与恢复', 'd-wal']],
  m06: [['一致性哈希', 'd-hash'], ['分片键', 'd-skey'], ['Raft', 'd-raft'], ['Quorum 与 CAP', 'd-quorum'], ['两阶段提交', 'd-2pc']],
  m07: [['产品矩阵', 'd-prod'], ['宽列 ≠ 列式', 'd-wide'], ['向量检索', 'd-vec']],
  m08: [['选型推理', 'd-pick'], ['多数据库架构', 'd-poly']]
 };
 const TH = [
  {n:'主线一', t:'数据模型 → 查询语言 → 查询执行', why:'数据库必须先定义如何表示数据，才能设计描述数据访问的语言，接着才可能把用户需求转换成计算机能执行的指令。关系模型决定如何表达表之间的关系，SQL 表达需求，关系代数提供数学基础，优化器选择具体方案。这条线解释了为什么不能只学 SQL 语法。',
   c:[['业务对象', 'm02', null, '现实世界的用户、订单、商品。'], ['数据建模', 'm02', 'd-nf', 'ER 模型、范式：把业务映射成结构。'], ['关系 / 文档 / 图模型', 'm02', 'd-models', '选一种逻辑模型来表示数据。'], ['查询语言', 'm02', 'd-ra', 'SQL、Cypher、Redis 命令……'], ['关系代数', 'm02', 'd-ra', '选择、投影、连接：SQL 背后的数学。'], ['SQL 解析', 'm03', 'd-journey', '文本 → Token → 语法树 → 语义检查。'], ['查询优化器', 'm03', 'd-cost', '按统计信息估算成本，选执行计划。'], ['执行计划', 'm03', 'd-journey', '算子树，Volcano 模型逐行拉取。'], ['存储引擎', 'm04', 'd-bt', '按计划去索引和数据页里取数据。']]},
  {n:'主线二', t:'数据存储 → 索引 → 查询性能', why:'磁盘随机 I/O 的成本推动了 B+Tree；大规模写入推动了 LSM-Tree；分析场景大量读取少数字段，促进了列式存储；全文检索推动了倒排索引；高维向量近邻搜索催生了 HNSW。同一批数据建多种索引对比查询性能，是理解索引物理意义的最好办法。',
   c:[['磁盘与内存的物理限制', 'm04', 'd-io', '内存纳秒级、磁盘毫秒级，差几个数量级。'], ['数据页组织', 'm04', 'd-io', '按页读写，一次 I/O 读一整页。'], ['数据存储结构', 'm04', 'd-rowcol', '行存还是列存，堆表还是聚簇索引。'], ['索引结构', 'm04', 'd-bt', 'B+Tree、LSM、哈希、倒排、HNSW。'], ['查询定位', 'm03', 'd-cost', '优化器决定用哪个索引，还是全表扫描。'], ['数据读取', 'm04', 'd-lsm', '读几个页、几个文件，命中多少缓存。'], ['查询执行性能', 'm03', 'd-journey', '最终表现为延迟和吞吐。']]},
  {n:'主线三', t:'并发访问 → 事务 → 一致性 → 故障恢复', why:'这条链里各机制职责不同：锁与 MVCC 解决并发访问和可见性；ACID 描述事务保证；日志支持持久化和恢复；检查点与恢复流程帮系统在故障后回到有效状态。事务不是单纯的 SQL 语法，而是并发控制与恢复机制的综合体现。',
   c:[['多个客户端并发访问', 'm05', 'd-iso', '同一时刻成百上千个请求。'], ['数据冲突', 'm05', 'd-iso', '脏读、不可重复读、幻读、丢失更新、写偏斜。'], ['锁 / MVCC', 'm05', 'd-mvcc', '控制谁能看到什么、谁要等谁。'], ['事务隔离', 'm05', 'd-iso', '用隔离级别在正确性和并发度之间取舍。'], ['ACID', 'm05', 'd-acid', '事务的四个基本保证。'], ['WAL / Redo / Undo', 'm05', 'd-wal', '先写日志，再改数据页。'], ['故障恢复', 'm05', 'd-wal', '重做已提交的，撤销未提交的。'], ['数据可靠性', 'm01', null, '持久性、可用性：评价数据库的核心指标。']]},
  {n:'主线四', t:'单机瓶颈 → 分布式架构 → 一致性与容错', why:'数据一旦分布在多台机器上，单机里相对简单的问题都变难：多个副本谁是最新的？一个事务改两个分片怎样保证原子性？网络中断后怎样避免两个节点都认为自己是主？扩容时怎样迁移数据而不影响业务？这些问题推动了 Paxos、Raft、Quorum、2PC。',
   c:[['单机资源上限', 'm06', null, 'CPU、内存、磁盘、网卡总有上限。'], ['垂直扩展', 'm06', null, '换更大的机器，简单但有天花板。'], ['水平扩展需求', 'm06', 'd-hash', '加机器，而不是换机器。'], ['数据分片', 'm06', 'd-skey', '按范围或哈希把数据拆到多节点。'], ['多节点复制', 'm06', 'd-quorum', '每片数据多个副本，提高可用性。'], ['共识与故障检测', 'm06', 'd-raft', '多数派选主、复制日志，防止脑裂。'], ['分布式事务', 'm06', 'd-2pc', '跨分片的原子提交。'], ['分布式数据库', 'm07', 'd-prod', 'TiDB、OceanBase、Spanner……']]},
  {n:'主线五', t:'业务负载 → 数据库类型 → 产品选择', why:'这是研究主流数据库最直接的一条线：先看业务真实的技术需求（事务、延迟、写入量、扫描、搜索、图遍历、向量……），再对应到数据库类型，最后才是具体产品。不能只凭业务名称决定数据库。',
   c:[['业务需求', 'm01', 'd-load', '订单、会话、报表、搜索、推荐……'], ['核心技术需求', 'm08', 'd-pick', 'ACID？毫秒级 Key 查询？批量扫描？'], ['候选数据库类型', 'm07', 'd-prod', '关系型、键值、文档、宽列、列式、搜索、图、时序、向量。'], ['具体产品', 'm07', 'd-prod', '再按团队能力、生态、成本选产品。'], ['多数据库组合', 'm08', 'd-poly', '必要时组合，但要有明确收益。']]},
  {n:'主线六', t:'数据库产品 → 技术实现 → 架构差异', why:'每个产品都可以拆回前面模块的机制：InnoDB = B+Tree + Buffer Pool + Redo/Undo + MVCC；Cassandra = LSM + Gossip + 分区 + 可调一致性；TiDB = SQL 层 + TiKV + Raft + 分布式事务。这个矩阵是建立产品知识库的基础。',
   c:[['数据库产品', 'm07', 'd-prod', '先认清它的定位。'], ['查询与执行', 'm03', 'd-journey', '它的 SQL 层 / 查询接口。'], ['存储引擎', 'm04', 'd-lsm', 'B+Tree、LSM 还是列式？'], ['事务模型', 'm05', 'd-mvcc', '支持哪种隔离？怎样实现 MVCC？'], ['分布式机制', 'm06', 'd-raft', '分片、复制、共识。'], ['架构差异', 'm07', 'd-wide', '同样的积木，不同的组合。']]}
 ];
 const grid = M.$('map-grid'), svg = M.$('map-svg'), kmap = M.$('map-k');
 grid.innerHTML = D.MODULES.map((m, i) => `<div class="mcard c${i + 1}" id="mc-${m.id}" data-m="${m.id}">
   <header><b>${m.n}</b><a href="#${m.id}">${m.name}</a></header>
   <p class="mc-q">${m.q}</p>
   <div class="nodes">${(KEY[m.id] || []).map(([t, d]) => `<a class="kn" data-d="${d}" href="#${d}">${t}</a>`).join('')}</div>
  </div>`).join('');
 // 演示还没加载（可选演示）时链到模块本身
 M.qa('.kn', grid).forEach(a => { if (!M.$(a.dataset.d)) a.href = '#' + a.closest('.mcard').dataset.m; });
 M.$('map-thr').innerHTML = TH.map((t, i) => `<button data-i="${i}" aria-pressed="${i === 0}">${t.n}<small>${t.t}</small></button>`).join('');
 let th = 0, ci = 0;
 const draw = () => {
  svg.innerHTML = '<defs><marker id="map-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" style="fill:var(--red)"/></marker></defs>';
  const K = kmap.getBoundingClientRect();
  const seq = [];
  TH[th].c.forEach(c => { if (seq[seq.length - 1] !== c[1]) seq.push(c[1]); });
  const ctr = id => { const r = M.$('mc-' + id).getBoundingClientRect(); return {x: r.left - K.left + r.width / 2, y: r.top - K.top + r.height / 2, w: r.width, h: r.height}; };
  for (let i = 1; i < seq.length; i++) {
   const a = ctr(seq[i - 1]), b = ctr(seq[i]);
   const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
   // 从卡片边缘出发：按方向缩短
   const cut = r => Math.min(Math.abs(r.w / 2 / (dx / len || 1e-9)), Math.abs(r.h / 2 / (dy / len || 1e-9))) + 4;
   const ca = cut(a), cb = cut(b);
   const x1 = a.x + dx / len * ca, y1 = a.y + dy / len * ca, x2 = b.x - dx / len * cb, y2 = b.y - dy / len * cb;
   const mx = (x1 + x2) / 2 - dy / len * 18, my = (y1 + y2) / 2 + dx / len * 18;
   M.S('path', {d: `M${x1},${y1}Q${mx},${my} ${x2},${y2}`, class: 'kedge hot', 'marker-end': 'url(#map-ar)'}, svg);
  }
 };
 const render = () => {
  const T = TH[th], c = T.c[ci];
  const inT = new Set(T.c.map(x => x[1]));
  kmap.classList.add('dim');
  M.qa('.mcard', grid).forEach(el => { el.classList.toggle('act', inT.has(el.dataset.m)); el.classList.toggle('sel', el.dataset.m === c[1]); });
  M.qa('.kn', grid).forEach(a => a.classList.toggle('hot', a.dataset.d === c[2]));
  M.$('map-chain').innerHTML = T.c.map((x, i) => `${i ? '<i>→</i>' : ''}<button data-i="${i}" class="${i === ci ? 'on' : i < ci ? 'done' : ''}">${x[0]}</button>`).join('');
  const m = M.mod(c[1]);
  M.$('map-info').innerHTML = `<p class="sn">${T.n} · 第 ${ci + 1} / ${T.c.length} 环</p><h4>${c[0]}</h4><p>${c[3]}</p>
   <p style="margin-top:6px">${M.chip(c[1])} ${c[2] && M.$(c[2]) ? `<a href="#${c[2]}">去动手试一试 →</a>` : `<span class="small">属于「${m.name}」</span>`}</p>`;
  M.$('map-why').innerHTML = `<b>为什么存在这条关系</b>${T.why}`;
  draw();
 };
 M.$('map-thr').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  th = +b.dataset.i; ci = 0;
  M.qa('#map-thr button').forEach(x => x.setAttribute('aria-pressed', x === b));
  render();
 });
 M.$('map-chain').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ci = +b.dataset.i; render(); });
 M.watch(kmap, draw);
 render();
});

// ===== 模块 01：文件 vs DBMS（数据独立性） =====
M.safe('d-indep', () => {
 const FILE0 = '1,张三,北京,VIP\n2,李四,上海,普通\n3,王五,广州,VIP';
 const CODE = 'for line in open("users.csv"):\n    f = line.split(",")\n    if f[0] == "2":\n        print(f[2])   # 第 3 个字段是城市';
 const SQL = 'SELECT city FROM users WHERE id = 2;';
 const CH = [
  {k:'none', t:'什么都没变', file:FILE0, fcode:CODE, fr:['good', '输出：上海'], fn:'按字段位置解析，目前一切正常。',
   sql:SQL, db:['解析 SQL，按列名 city 找值', '主键索引直接定位 id = 2'], dr:['good', '输出：上海'], dn:'应用只说要哪一列、哪一行。'},
  {k:'col', t:'加一个字段「手机号」', file:'1,张三,138…01,北京,VIP\n2,李四,139…02,上海,普通\n3,王五,137…03,广州,VIP', fcode:CODE, fr:['bad', '输出：139…02（错了，却没有报错）'], fn:'第 3 个字段现在是手机号。所有按位置解析的程序都要改，而且错误是悄悄发生的。',
   sql:'ALTER TABLE users ADD COLUMN phone VARCHAR(20);\n' + SQL, db:['表结构在 Catalog 里更新', '旧查询按列名取值，不受影响'], dr:['good', '输出：上海'], dn:'逻辑独立性：表结构演进时，旧查询照常工作（必要时还可以用视图保留旧结构）。'},
  {k:'phys', t:'为了查得快，换存储格式 / 加索引', file:'[二进制定长格式]\n0x0001 张三 北京… 0x0002 李四 上海…', fcode:CODE, fr:['bad', '报错：无法按逗号解析'], fn:'存储格式一变，读它的每个程序都要跟着改。',
   sql:'CREATE INDEX idx_city ON users(city);\n' + SQL, db:['存储引擎、页格式、索引都可以换', '优化器自动选择更好的访问路径'], dr:['good', '输出：上海（更快）'], dn:'物理独立性：改变存储方式不影响应用程序。'},
  {k:'conc', t:'两个程序同时改李四的城市', file:'程序 X 读文件 → 改成「杭州」→ 写回\n程序 Y 读文件 → 改成「深圳」→ 写回\n（Y 覆盖了 X）', fcode:'# 读整个文件 → 改一行 → 整个写回\n# 没有锁，谁后写谁赢', fr:['bad', '丢失更新：X 的修改不见了'], fn:'并发控制要每个应用自己实现文件锁，而且很容易写错。',
   sql:"UPDATE users SET city = '杭州' WHERE id = 2;  -- 事务 X\nUPDATE users SET city = '深圳' WHERE id = 2;  -- 事务 Y", db:['行锁 / MVCC：Y 等 X 提交后再执行', '两次修改按确定顺序生效'], dr:['good', '结果确定：深圳（X 的修改被正确地串行化）'], dn:'事务与并发控制由 DBMS 统一负责。'},
  {k:'crash', t:'写到一半突然断电', file:'1,张三,北京,VIP\n2,李四,上', fcode:CODE, fr:['bad', '文件损坏：最后一行只写了一半'], fn:'恢复逻辑同样要应用自己写：备份、校验、重放……',
   sql:SQL, db:['重启时读 WAL：已提交的重做', '未提交的回滚，数据回到一致状态'], dr:['good', '输出：上海（数据完整）'], dn:'持久性与原子性：WAL + 崩溃恢复。'},
  {k:'perm', t:'客服只能看城市，不能看手机号', file:'-rw-r----- users.csv', fcode:'# 文件权限只能整份给或不给\n# 要么全看到，要么都看不到', fr:['bad', '做不到列级别的权限控制'], fn:'只能再复制一份「脱敏文件」，于是有了数据冗余和不一致。',
   sql:'GRANT SELECT (id, city) ON users TO support;\n' + SQL, db:['语义检查阶段校验权限', '列级授权 / 视图'], dr:['good', '输出：上海；查手机号会被拒绝'], dn:'权限、审计属于 DBMS 的管理职责。'},
  {k:'big', t:'数据从 3 行涨到 3 亿行', file:'users.csv　（30 GB）', fcode:CODE, fr:['bad', '每次都从头扫描 3 亿行'], fn:'想加速，就要自己实现索引文件并保证它和数据同步。',
   sql:SQL, db:['主键 B+Tree 索引', '三四次页读取就能定位'], dr:['good', '毫秒级返回'], dn:'存储与索引由存储引擎负责，SQL 一个字不用改。'}
 ];
 M.$('ind-chg').innerHTML = CH.map((c, i) => `<button class="b sm" data-i="${i}" aria-pressed="${i === 0}">${c.t}</button>`).join('');
 const res = (el, [cls, txt], note) => { el.innerHTML = `<span class="verdict ${cls}">${cls === 'good' ? '正常' : '出问题'}</span> <b>${txt}</b><br><span class="small">${note}</span>`; };
 const show = c => {
  M.$('ind-file').textContent = c.file;
  M.$('ind-fcode').textContent = c.fcode;
  res(M.$('ind-fres'), c.fr, c.fn);
  M.$('ind-sql').innerHTML = M.hl(c.sql);
  M.$('ind-dbms').innerHTML = '<p class="small" style="margin:0 0 4px">DBMS 在内部做了：</p><ul>' + c.db.map(x => `<li>${x}</li>`).join('') + '</ul>';
  res(M.$('ind-dres'), c.dr, c.dn);
 };
 M.seg('ind-chg', d => show(CH[+d.i]));
 show(CH[0]);
});

// ===== 模块 01：负载指纹雷达 =====
M.safe('d-load', () => {
 const AX = [
  {k:'w', t:'写入占比'}, {k:'s', t:'单次扫描行数'}, {k:'f', t:'只读少数几列'},
  {k:'c', t:'并发请求数'}, {k:'l', t:'延迟敏感度'}, {k:'x', t:'事务一致性要求'}
 ];
 const PRE = [
  {n:'订单交易', v:{w:6, s:1, f:2, c:9, l:9, x:10}},
  {n:'经营报表', v:{w:1, s:10, f:9, c:2, l:3, x:2}},
  {n:'实时大屏', v:{w:6, s:7, f:7, c:6, l:7, x:6}},
  {n:'日志与埋点写入', v:{w:10, s:4, f:6, c:7, l:4, x:1}},
  {n:'登录会话缓存', v:{w:5, s:0, f:1, c:10, l:10, x:2}}
 ];
 const ARCH = [
  {n:'行存 + B+Tree', ex:'MySQL InnoDB、PostgreSQL', i:{w:5, s:1, f:3, c:8, l:9, x:10}, wt:{w:.5, s:1.5, f:.5, c:1, l:1, x:1.5}, why:'点查和小范围读写快，事务与约束成熟'},
  {n:'列存 + 向量化', ex:'ClickHouse、Snowflake、DuckDB', i:{w:2, s:10, f:9, c:2, l:3, x:1}, wt:{w:1, s:1.5, f:1.5, c:.7, l:.7, x:1}, why:'只读需要的列、压缩率高、批量计算'},
  {n:'LSM 写优化', ex:'Cassandra、RocksDB 系', i:{w:10, s:3, f:5, c:8, l:6, x:2}, wt:{w:1.8, s:.8, f:.3, c:.8, l:.6, x:1}, why:'顺序批量写入，吞吐高，读要查多个文件'},
  {n:'内存键值', ex:'Redis', i:{w:5, s:0, f:2, c:10, l:10, x:2}, wt:{w:.3, s:1.5, f:.3, c:1, l:1.5, x:1}, why:'按 Key 亚毫秒读写，容量受内存限制'},
  {n:'HTAP 行列混合', ex:'TiDB + TiFlash 等', i:{w:6, s:7, f:7, c:6, l:7, x:7}, wt:{w:1, s:1, f:1, c:1, l:1, x:1}, why:'事务写行存，分析读列存副本，代价是架构更复杂'}
 ];
 const v = {...PRE[0].v};
 M.$('ld-pre').innerHTML = PRE.map((p, i) => `<button class="b sm" data-i="${i}" aria-pressed="${i === 0}">${p.n}</button>`).join('');
 M.$('ld-ctl').innerHTML = AX.map(a => `<div class="ctl"><label for="ld-${a.k}">${a.t}</label><input type="range" id="ld-${a.k}" min="0" max="10" step="1" value="${v[a.k]}"><output for="ld-${a.k}">${v[a.k]}</output></div>`).join('');
 const svg = M.$('ld-svg');
 const draw = () => {
  svg.innerHTML = '';
  const [W, H] = M.svgSize(svg, w => Math.min(w, 420) * .82);
  const cx = W / 2, cy = H / 2 + 4, R = Math.min(W, H) / 2 - 46;
  const pt = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / AX.length; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  [2, 4, 6, 8, 10].forEach(k => M.S('path', {d: M.poly(AX.map((_, i) => pt(i, R * k / 10))) + 'Z', class: 'rd-grid'}, svg));
  AX.forEach((a, i) => {
   const [x, y] = pt(i, R), [lx, ly] = pt(i, R + 22);
   M.S('line', {x1: cx, y1: cy, x2: x, y2: y, class: 'rd-grid'}, svg);
   M.S('text', {x: lx, y: ly + 4, 'text-anchor': Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end', class: 'svtxt', 'font-size': 12.5, text: a.t}, svg);
  });
  M.S('path', {d: M.poly(AX.map((a, i) => pt(i, R * v[a.k] / 10))) + 'Z', class: 'rd-shape'}, svg);
  AX.forEach((a, i) => { const [x, y] = pt(i, R * v[a.k] / 10); M.S('circle', {cx: x, cy: y, r: 3.5, class: 'rd-dot'}, svg); });
 };
 const score = A => { let s = 0, t = 0; AX.forEach(a => { s += A.wt[a.k] * Math.abs(v[a.k] - A.i[a.k]); t += A.wt[a.k] * 10; }); return Math.round(100 * (1 - s / t)); };
 const update = () => {
  draw();
  const r = ARCH.map(A => ({A, s: score(A)})).sort((a, b) => b.s - a.s);
  M.$('ld-bars').innerHTML = r.map((x, i) => `<div class="bar"><span>${x.A.n}<small>${x.A.ex}</small></span><i style="width:${x.s}%" class="${i === 0 ? 'must' : ''}"></i><b>${x.s}</b></div>`).join('');
  const top = r[0], sec = r[1];
  M.$('ld-say').innerHTML = `<b>最匹配：${top.A.n}</b>${top.A.why}。${top.s - sec.s < 6 ? `和「${sec.A.n}」很接近：这类负载往往要拆开处理，或者接受折中。` : ''}`;
 };
 AX.forEach(a => M.range('ld-' + a.k, (x, out) => { v[a.k] = x; out.textContent = x; M.qa('#ld-pre button').forEach(b => b.setAttribute('aria-pressed', 'false')); update(); }));
 M.seg('ld-pre', d => { Object.assign(v, PRE[+d.i].v); AX.forEach(a => { M.$('ld-' + a.k).value = v[a.k]; document.querySelector(`output[for="ld-${a.k}"]`).textContent = v[a.k]; }); update(); });
 M.watch(svg, draw);
 update();
});
