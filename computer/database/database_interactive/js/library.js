// 案例、向量检索、研究路线、资料、问题库、术语表

const dlink = (id, label) => {
 const el = M.$(id); if (!el) return '';
 const t = label || (el.querySelector('h3') ? el.querySelector('h3').textContent.split('：')[0] : id);
 return `<a class="pill dl" href="#${id}">${t}</a>`;
};

// ===== 八个经典案例（笔记第 7 章） =====
M.safe('d-cases', () => {
 const K = ['B+Tree', 'LSM', '列式', '倒排', '向量索引', 'MVCC', 'WAL / 日志', '分片', '复制', '共识 / Quorum', '分布式事务'];
 const CS = [
  {n:'MySQL InnoDB', s:'传统关系型交易数据库', f:'事务型数据库如何平衡读写性能和数据可靠性', t:'B+Tree、Buffer Pool、MVCC、Redo Log、Undo Log', p:'订单、用户、商品库存等业务需要可靠的关系型数据管理。',
   idea:['通过聚簇索引组织数据', '通过 Buffer Pool 降低磁盘访问', '通过锁与 MVCC 管理并发访问', '通过日志和恢复机制保障可靠性'],
   ex:'数据库性能优化不能只看 SQL 本身，还要理解索引、内存、磁盘和事务之间的联系。', lim:['索引越多，写入和维护成本越高', '长事务可能导致版本清理和资源管理问题', '单机资源存在上限', '复杂查询需要谨慎评估执行计划'],
   url:'https://dev.mysql.com/doc/refman/8.4/en/innodb-storage-engine.html', d:['d-bt', 'd-mvcc', 'd-wal', 'd-cost'], k:['B+Tree', 'MVCC', 'WAL / 日志']},
  {n:'PostgreSQL', s:'通用数据库与扩展体系', f:'如何通过通用关系型架构和扩展机制支持广泛的数据处理需求', t:'MVCC、WAL、索引扩展、查询优化器、扩展机制', p:'提供通用关系型数据库能力，同时支持复杂查询和丰富的数据类型。',
   idea:['使用 MVCC 管理并发访问', '使用 WAL 支持恢复', '用 B-tree、Hash、GiST、SP-GiST、GIN、BRIN 等多种索引适配不同查询', '提供扩展机制，便于增加专门能力（空间、全文、向量）'],
   ex:'一个通用关系型数据库可以通过可扩展架构支持空间、全文和向量等专门的数据处理需求。', lim:['扩展丰富不意味着所有场景都优于专用数据库', '索引和参数调优仍需理解具体负载', 'MVCC 版本清理需要合理维护'],
   url:'https://www.postgresql.org/docs/current/', d:['d-mvcc', 'd-cost', 'd-iso'], k:['B+Tree', 'MVCC', 'WAL / 日志']},
  {n:'Amazon Dynamo', s:'高可用分布式存储', f:'如何构建一个面对大规模机器故障仍具有高可用性的分布式数据系统', t:'Consistent Hashing、Replication、Quorum、Vector Clock', p:'购物车、用户偏好等场景特别重视持续可用和高并发访问。',
   idea:['用一致性哈希进行数据分区', '用多副本提高容错能力', '通过版本信息（向量时钟）处理副本冲突', '在特定故障场景下接受一定程度的一致性让步'],
   ex:'数据库架构必须根据业务对可用性与一致性的真实要求来设计。', lim:['应用可能需要处理冲突', '数据版本管理增加复杂度', '不适合需要复杂关系查询和强事务的应用'],
   url:'https://assets.amazon.science/ac/1d/eb50c4064c538c8ac440ce6a1d91/dynamo-amazons-highly-available-key-value-store.pdf', d:['d-hash', 'd-quorum'], k:['分片', '复制', '共识 / Quorum']},
  {n:'Google Bigtable', s:'分布式宽列数据库', f:'如何管理大规模结构化数据，并在大量机器上扩展', t:'Tablet、Column Family、SSTable、分布式数据管理', p:'为搜索索引、地图等大规模业务管理海量结构化数据。',
   idea:['使用稀疏、分布式、多维有序映射模型', '按数据范围划分 Tablet', '把数据组织到可扩展的存储结构（SSTable）中', '依托底层分布式文件系统和协调服务'],
   ex:'当查询模式能够明确预测时，可以按访问方式设计数据组织和分区策略。', lim:['不适合直接套用复杂关系型建模', '查询模型会反过来影响数据结构设计', '对关联和任意 JOIN 的支持方式不同于通用 RDBMS'],
   url:'https://research.google/pubs/bigtable-a-distributed-storage-system-for-structured-data/', d:['d-lsm', 'd-wide'], k:['LSM', 'WAL / 日志', '分片']},
  {n:'Google Spanner', s:'全球分布式关系型数据库', f:'如何在全球分布式环境中支持严格的事务一致性', t:'Paxos、MVCC、TrueTime、分布式事务', p:'跨数据中心管理数据，并尽可能提供接近传统数据库的事务语义。',
   idea:['数据在多个节点和数据中心之间分片', '用 Paxos 管理复制状态', '用 MVCC 管理多版本数据', '借助 TrueTime 的时间不确定性区间支持外部一致性'],
   ex:'分布式事务不是把单机事务简单搬到多台机器上，而要解决数据复制、节点协调和全局事务顺序。', lim:[],
   url:'https://static.googleusercontent.com/media/research.google.com/en/us/archive/spanner-osdi2012.pdf', d:['d-raft', 'd-2pc', 'd-quorum'], k:['MVCC', '分片', '复制', '共识 / Quorum', '分布式事务']},
  {n:'ClickHouse', s:'海量数据分析的列式数据库', f:'如何对大量结构化事件进行高吞吐写入和高性能分析', t:'Columnar Storage、MergeTree、Sparse Index、Vectorized Execution', p:'日志、埋点、行为事件和监控数据：量大、写入持续、分析查询复杂。',
   idea:['列式存储减少无关字段读取', '用排序键组织数据', '数据写成不可变的 Parts，后台 Merge', '稀疏索引跳过不需要读的数据块'],
   ex:'对于分析场景，存储布局和批量计算方式往往比传统事务型索引更重要。', lim:['不应直接当作传统 OLTP 数据库', '实时更新、频繁小事务和复杂事务有不同的设计成本', '排序键与分区策略必须匹配实际分析查询'],
   url:'https://clickhouse.com/docs', d:['d-rowcol', 'd-wide'], k:['列式', '分片', '复制']},
  {n:'Elasticsearch', s:'全文搜索引擎', f:'如何实现文本索引、相关性排序和分布式搜索', t:'Inverted Index、Analyzer、Lucene、Shard、Replica', p:'业务库擅长按明确字段查找，但「包含类似关键词的文章」涉及文本分析与相关性排序。',
   idea:['分词和文本预处理', '建立词项到文档的倒排索引', '用相关性模型排序', '把索引分片分布到不同节点'],
   ex:'数据库和搜索引擎可以分工：业务库维护权威数据，搜索引擎维护为搜索优化的索引数据。', lim:['与数据库之间可能存在同步延迟', '搜索结果不一定与业务库实时状态一致', '搜索索引需要额外资源和生命周期管理'],
   url:'https://www.elastic.co/docs', d:['d-inv', 'd-poly'], k:['倒排', '分片', '复制']},
  {n:'Milvus / pgvector', s:'AI 向量检索', f:'如何用向量表示数据，并快速找到语义或数学距离相近的对象', t:'Embedding、ANN、HNSW、IVF、Similarity Search', p:'传统数据库擅长精确条件查询，AI 应用需要按语义相似度找内容。',
   idea:['把文本、图片等转成向量', '用向量索引加速相似性搜索', '按距离或相似度返回候选', '结合过滤条件、关键词检索和重排序'],
   ex:'向量数据库不是简单替代关系数据库：一个 AI 应用可能同时用 MySQL（用户与权限）、对象存储（原始文件）、Elasticsearch（关键词）和向量库（语义检索）。', lim:['向量质量依赖 Embedding 模型', '近似搜索可能牺牲召回率', '要处理数据更新、删除与索引同步', '向量相似不等于真实语义正确'],
   url:'https://github.com/pgvector/pgvector', d:['d-vec', 'd-poly'], k:['向量索引', '分片']}
 ];
 let sel = 0;
 M.$('cs-tabs').innerHTML = CS.map((c, i) => `<button class="b" data-i="${i}" aria-pressed="${i === 0}">${c.n}</button>`).join('');
 const render = () => {
  const c = CS[sel];
  M.$('cs-body').innerHTML = `<div>
    <p class="small" style="margin:0">7.${sel + 1} · ${c.s}</p><h3 style="margin:2px 0 10px">${c.n}</h3>
    <dl style="margin:0">
     <div class="cfield"><dt>研究重点</dt><dd>${c.f}</dd></div>
     <div class="cfield"><dt>代表技术</dt><dd>${c.t}</dd></div>
     <div class="cfield"><dt>解决的问题</dt><dd>${c.p}</dd></div>
     <div class="cfield"><dt>设计思想</dt><dd><ul class="cs-ul">${c.idea.map(x => `<li>${x}</li>`).join('')}</ul></dd></div>
     <div class="cfield"><dt>可迁移经验</dt><dd><b>${c.ex}</b></dd></div>
     ${c.lim.length ? `<div class="cfield"><dt>局限与风险</dt><dd><ul class="cs-ul">${c.lim.map(x => `<li>${x}</li>`).join('')}</ul></dd></div>` : ''}
    </dl>
    <p style="margin:10px 0 0">相关实验：${c.d.map(x => dlink(x)).join('')}</p>
    <p class="small" style="margin:6px 0 0">资料：<a href="${c.url}" target="_blank" rel="noopener">${c.url.replace(/^https?:\/\//, '').split('/')[0]}</a></p>
   </div>
   <div><h4 style="margin-bottom:6px">案例 × 机制</h4><div class="scrollx"><table class="cmx"><thead><tr><th></th>${K.map(k => `<th><span class="cmx-v">${k}</span></th>`).join('')}</tr></thead><tbody>
    ${CS.map((x, i) => `<tr class="${i === sel ? 'sel' : ''}" data-i="${i}"><td>${x.n}</td>${K.map(k => `<td>${x.k.includes(k) ? '<span class="d"></span>' : ''}</td>`).join('')}</tr>`).join('')}
   </tbody></table></div><p class="small" style="margin-top:6px">只标出笔记里该案例重点讨论的机制，不代表产品能力的全集。点任一行切换案例。</p></div>`;
 };
 M.seg('cs-tabs', d => { sel = +d.i; render(); });
 M.$('cs-body').addEventListener('click', e => {
  const tr = e.target.closest('tr[data-i]'); if (!tr) return;
  sel = +tr.dataset.i; M.qa('#cs-tabs button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === sel)); render();
 });
 render();
});

// ===== 向量检索：精确 vs HNSW（笔记 7.8） =====
M.safe('d-vec', () => {
 const r = M.rng(11), N = 420, Mx = 6, M0 = 12, mL = 1 / Math.log(Mx);
 const gauss = () => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
 const CEN = [[.2, .25], [.7, .2], [.5, .55], [.2, .75], [.82, .7], [.45, .88]];
 const P = [];
 for (let i = 0; i < N; i++) {
  if (i % 7 === 6) P.push([.04 + r() * .92, .04 + r() * .92]);
  else { const c = CEN[i % CEN.length]; P.push([M.clamp(c[0] + gauss() * .07, .02, .98), M.clamp(c[1] + gauss() * .07, .02, .98)]); }
 }
 const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
 // 建图：逐点插入，每层连接已有点中最近的 M 个（简化版 HNSW 构建）
 const lvl = [], L = [];
 let entry = 0, top = 0;
 for (let i = 0; i < N; i++) {
  const l = Math.min(4, Math.floor(-Math.log(r() || 1e-9) * mL));
  lvl.push(l);
  for (let k = 0; k <= l; k++) {
   L[k] = L[k] || new Map();
   const cap = k === 0 ? M0 : Mx;
   const near = [...L[k].keys()].map(j => [j, dist(P[i], P[j])]).sort((a, b) => a[1] - b[1]).slice(0, Mx).map(x => x[0]);
   L[k].set(i, near.slice());
   near.forEach(j => {
    const nb = L[k].get(j); nb.push(i);
    if (nb.length > cap) { nb.sort((a, b) => dist(P[j], P[a]) - dist(P[j], P[b])); nb.length = cap; }
   });
  }
  if (l > top || i === 0) { top = l; entry = i; }
 }
 const search = (q, ef, k) => {
  let cnt = 0; const d = i => { cnt++; return dist(q, P[i]); };
  const path = [];
  let cur = entry, cd = d(cur);
  for (let lay = top; lay > 0; lay--) {
   let moved = true;
   while (moved) {
    moved = false;
    for (const j of L[lay].get(cur) || []) { const dj = d(j); if (dj < cd) { path.push([lay, cur, j]); cur = j; cd = dj; moved = true; } }
   }
  }
  const E = Math.max(ef, k), seen = new Set([cur]);
  let cand = [[cd, cur]], res = [[cd, cur]];
  while (cand.length) {
   cand.sort((a, b) => a[0] - b[0]);
   const [cdist, c] = cand.shift();
   if (res.length >= E && cdist > res[res.length - 1][0]) break;
   for (const j of L[0].get(c) || []) {
    if (seen.has(j)) continue; seen.add(j);
    const dj = d(j);
    if (res.length < E || dj < res[res.length - 1][0]) {
     cand.push([dj, j]); res.push([dj, j]); res.sort((a, b) => a[0] - b[0]); if (res.length > E) res.length = E;
    }
   }
  }
  return {ids: res.slice(0, k).map(x => x[1]), cnt, seen, path};
 };
 const svg = M.$('vc-svg');
 let q = [.47, .5], mode = 'hnsw', layer = -1;
 const layers = [];
 for (let k = 0; k <= top; k++) layers.push(k);
 M.$('vc-layer').innerHTML = '<button class="b sm" data-l="-1" aria-pressed="true">不显示连线</button>' + layers.map(k => `<button class="b sm" data-l="${k}" aria-pressed="false">第 ${k} 层（${L[k].size} 点）</button>`).join('');
 M.seg('vc-layer', d => { layer = +d.l; draw(); });
 M.seg('vc-mode', d => { mode = d.m; draw(); });
 const ef = M.range('vc-ef', (v, out) => { out.textContent = v; draw(); });
 const kk = M.range('vc-k', (v, out) => { out.textContent = v; draw(); });
 M.$('vc-n').textContent = N;
 const draw = () => {
  svg.innerHTML = '';
  const [W, H] = M.svgSize(svg, w => Math.min(w * .72, 440));
  const X = x => 6 + x * (W - 12), Y = y => 6 + y * (H - 12);
  const k = +M.$('vc-k').value, E = +M.$('vc-ef').value;
  const truth = P.map((p, i) => [dist(q, p), i]).sort((a, b) => a[0] - b[0]).slice(0, k).map(x => x[1]);
  const R = mode === 'flat' ? {ids: truth, cnt: N, seen: new Set(P.map((_, i) => i)), path: []} : search(q, E, k);
  if (layer >= 0) {
   const G = M.S('g', {class: 'vc-edges'}, svg);
   L[layer].forEach((nb, i) => nb.forEach(j => { if (i < j || !(L[layer].get(j) || []).includes(i)) M.S('line', {x1: X(P[i][0]), y1: Y(P[i][1]), x2: X(P[j][0]), y2: Y(P[j][1])}, G); }));
  }
  const inLayer = layer >= 0 ? L[layer] : null;
  P.forEach((p, i) => {
   const vis = mode === 'hnsw' && R.seen.has(i);
   M.S('circle', {cx: X(p[0]), cy: Y(p[1]), r: inLayer && inLayer.has(i) && layer > 0 ? 4 : 2.4, class: 'vc-pt' + (vis ? ' vis' : '') + (inLayer && !inLayer.has(i) ? ' off' : '')}, svg);
  });
  if (mode === 'hnsw') R.path.forEach(([lay, a, b]) => M.S('line', {x1: X(P[a][0]), y1: Y(P[a][1]), x2: X(P[b][0]), y2: Y(P[b][1]), class: 'vc-path'}, svg));
  const hit = new Set(R.ids);
  truth.forEach(i => { if (!hit.has(i)) M.S('circle', {cx: X(P[i][0]), cy: Y(P[i][1]), r: 6, class: 'vc-miss'}, svg); });
  R.ids.forEach(i => M.S('circle', {cx: X(P[i][0]), cy: Y(P[i][1]), r: 6, class: 'vc-res'}, svg));
  const qx = X(q[0]), qy = Y(q[1]);
  M.S('path', {d: `M${qx - 7},${qy}H${qx + 7}M${qx},${qy - 7}V${qy + 7}`, class: 'vc-q'}, svg);
  const rec = R.ids.filter(i => truth.includes(i)).length / k;
  M.$('vc-dist').textContent = R.cnt;
  M.$('vc-rec').textContent = M.pct(rec, 0);
  M.$('vc-say').innerHTML = mode === 'flat'
   ? `<b>精确搜索</b>和库里全部 ${N} 个向量都算一次距离，召回率必然是 100%。数据量到了上亿条，这就是不可接受的成本。`
   : `<b>HNSW</b>先在上层（${top} 层）大步跳近目标（红色折线），再在第 0 层用宽度 ef = ${E} 的候选队列精细搜索。只算了 ${R.cnt} 次距离（全库的 ${M.pct(R.cnt / N, 0)}），找回了 ${Math.round(rec * k)} / ${k} 个真正的最近邻${rec < 1 ? '；虚线圈是漏掉的。调大 ef 试试' : ''}。`;
 };
 svg.addEventListener('click', e => {
  const b = svg.getBoundingClientRect(), [W, H] = [b.width, b.height];
  q = [M.clamp((e.clientX - b.left - 6) / (W - 12), 0, 1), M.clamp((e.clientY - b.top - 6) / (H - 12), 0, 1)];
  draw();
 });
 const rnd = document.createElement('button'); rnd.className = 'b sm'; rnd.textContent = '随机放一个查询点';
 rnd.addEventListener('click', () => { q = [Math.random(), Math.random()]; draw(); });
 M.$('vc-mode').parentElement.appendChild(rnd);
 M.watch(svg, draw);
 draw();
});

// ===== 四个研究阶段（笔记 9.1） =====
M.safe('d-road', () => {
 const PH = [
  {n:'基础认知', g:'建立共同语言', t:'2–3 周', m:['m01', 'm02', 'm03'], c:['数据库发展历史、DBMS、数据模型', '关系模型、ER 模型、数据库范式', 'SQL、关系代数', 'OLTP、OLAP', '数据库整体架构'],
   q:['数据库究竟解决什么问题？', '为什么需要关系模型？', 'SQL 为什么可以独立于具体数据存储方式？', 'DBMS 内部有哪些主要组件？'], p:['安装 MySQL、PostgreSQL', '用相同业务模型建立两套数据库', '熟悉 SQL、索引、执行计划'], o:'能够解释关系型数据库的基本原理和整体组成。', d:['d-indep', 'd-ra', 'd-nf', 'd-load', 'd-journey']},
  {n:'核心机制', g:'理解数据库内部原理', t:'4–6 周', m:['m03', 'm04', 'm05'], c:['SQL 解析、优化器、执行器', 'B+Tree、LSM-Tree', 'Buffer Pool、页、日志', 'ACID、MVCC、锁', '隔离级别、故障恢复'],
   q:['一个 SQL 是如何被执行的？', '索引到底如何工作？', '为什么增加索引可能降低写入性能？', 'MySQL 如何实现事务隔离？', '数据库宕机之后如何恢复？'], p:['对比索引和全表扫描', '分析 MySQL EXPLAIN', '用多个事务模拟并发异常', '比较 MySQL 和 PostgreSQL 的 MVCC 实现', '研究慢查询、锁等待和 Buffer Pool'], o:'能够解释常见数据库性能问题背后的底层原因。', d:['d-cost', 'd-bt', 'd-lsm', 'd-iso', 'd-mvcc', 'd-wal']},
  {n:'分布式与产品', g:'理解技术路线的差异', t:'4–6 周', m:['m06', 'm07'], c:['CAP、Raft、Paxos', '分片、复制、一致性', '分布式事务', 'NoSQL 与 NewSQL', 'OLAP、搜索、图、时序和向量数据库'],
   q:['为什么有些业务不适合传统 RDBMS？', 'Cassandra 为什么使用 LSM-Tree？', 'TiDB 如何实现分布式 SQL？', 'ClickHouse 为什么使用列式存储？', 'Elasticsearch 为什么使用倒排索引？', '向量数据库与传统数据库有什么关系？'], p:['部署 Redis、MongoDB', '研究 TiDB 或 OceanBase 的架构', '用 ClickHouse 分析模拟业务事件', '用 Elasticsearch 实现全文搜索', '用 pgvector 或 Milvus 实现向量检索'], o:'能够根据业务负载解释不同数据库产品的技术选择。', d:['d-hash', 'd-raft', 'd-quorum', 'd-2pc', 'd-rowcol', 'd-inv', 'd-vec']},
  {n:'架构实践', g:'形成数据库设计能力', t:'持续进行', m:['m06', 'm07', 'm08'], c:['数据库选型', '数据架构设计', '数据一致性', '多数据库协作', '性能、可靠性与成本', '源码和学术论文研究'],
   q:['什么样的业务应该选择什么数据库？', '什么情况下需要分库分表？', '如何设计读写分离和高可用？', '如何避免多数据库架构的数据一致性问题？', '如何进行容量规划？'], p:['设计一个中型互联网应用的数据架构', '为不同业务模块选择数据库', '编写技术选型报告', '制定备份恢复方案', '进行性能压力测试和故障模拟'], o:'能够独立完成数据库选型、技术论证和架构设计。', d:['d-pick', 'd-poly', 'd-skey', 'd-prod']}
 ];
 let s = 0;
 M.$('rd-ph').innerHTML = PH.map((p, i) => `<button data-i="${i}" aria-pressed="${i === 0}"><b>${i + 1}</b><span>${p.n}</span></button>`).join('');
 const render = () => {
  const p = PH[s];
  M.$('rd-body').innerHTML = `<div>
    <p class="small" style="margin:0">阶段${'一二三四'[s]} · 建议用时 ${p.t}</p><h3 style="margin:2px 0 8px">${p.g}</h3>
    <p style="margin:0 0 8px">${p.m.map(M.chip).join('')}</p>
    <div class="cols2"><div><h4>研究内容</h4><ul class="cs-ul">${p.c.map(x => `<li>${x}</li>`).join('')}</ul></div>
    <div><h4>核心问题</h4><ul class="cs-ul">${p.q.map(x => `<li>${x}</li>`).join('')}</ul></div></div>
   </div>
   <div><h4>实践任务</h4><ul class="cs-ul">${p.p.map(x => `<li>${x}</li>`).join('')}</ul>
    <p class="hs" style="margin-top:10px"><b>阶段成果</b>${p.o}</p>
    <p style="margin-top:10px" class="small">本页对应实验：</p><p style="margin:0">${p.d.map(x => dlink(x)).join('')}</p></div>`;
 };
 M.seg('rd-ph', d => { s = +d.i; render(); });
 render();
});

// ===== 学习依赖图（笔记 9.2） =====
M.safe('d-dep', () => {
 // [id, 名称, 前置, 对应演示]
 const N = [
  ['set', '集合与逻辑', [], null], ['ds', '数据结构·树', [], null], ['disk', '磁盘与数据页', [], 'd-io'], ['sort', '排序与合并', [], null],
  ['conc', '并发', [], 'd-iso'], ['tx', '事务', [], 'd-acid'], ['dur', '持久化', [], 'd-wal'], ['net', '网络', [], null], ['dist', '分布式系统', [], null], ['rep', '复制与分片', [], 'd-hash'],
  ['lay', '数据布局·压缩', [], 'd-rowcol'], ['txt', '文本处理', [], 'd-inv'], ['vecd', '向量距离·ANN', [], 'd-vec'],
  ['rel', '关系模型', ['set'], 'd-nf'], ['bt', 'B+Tree', ['ds', 'disk'], 'd-bt'], ['mvcc', 'MVCC', ['tx', 'conc'], 'd-mvcc'], ['wal', 'WAL', ['tx', 'dur'], 'd-wal'],
  ['cap', 'CAP', ['net', 'dist'], 'd-quorum'], ['raft', 'Raft', ['dist', 'rep'], 'd-raft'], ['2pc', '2PC', ['tx', 'net'], 'd-2pc'],
  ['coldb', '列式数据库', ['lay'], 'd-rowcol'], ['search', '搜索引擎', ['txt'], 'd-inv'], ['vdb', '向量数据库', ['vecd'], 'd-vec'],
  ['ra', '关系代数', ['set', 'rel'], 'd-ra'], ['sql', 'SQL', ['rel'], 'd-journey'], ['lsm', 'LSM-Tree', ['bt', 'disk', 'sort'], 'd-lsm'],
  ['opt', '查询优化', ['sql', 'ra', 'ds'], 'd-cost'], ['dsql', '分布式 SQL', ['sql', 'tx', 'rep'], 'd-prod']
 ];
 const by = Object.fromEntries(N.map(n => [n[0], {id: n[0], t: n[1], pre: n[2], d: n[3]}]));
 const nodes = Object.values(by);
 nodes.forEach(n => n.post = nodes.filter(m => m.pre.includes(n.id)).map(m => m.id));
 const depth = n => n._d ?? (n._d = n.pre.length ? 1 + Math.max(...n.pre.map(p => depth(by[p]))) : 0);
 nodes.forEach(depth);
 const svg = M.$('dp-svg');
 let sel = 'lsm';
 const anc = (id, S = new Set()) => { by[id].pre.forEach(p => { if (!S.has(p)) { S.add(p); anc(p, S); } }); return S; };
 const des = (id, S = new Set()) => { by[id].post.forEach(p => { if (!S.has(p)) { S.add(p); des(p, S); } }); return S; };
 const draw = () => {
  svg.innerHTML = '';
  const W0 = Math.round(svg.parentElement.getBoundingClientRect().width) || 900, W = Math.max(W0, 880);
  const rows = Math.max(...nodes.map(n => n._d)) + 1, rh = 86, H = rows * rh + 10;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', H); svg.style.minWidth = W > W0 ? W + 'px' : '';
  const nw = Math.min(96, (W - 20) / 13 - 6), nh = 30;
  const base = nodes.filter(n => n._d === 0);
  base.forEach((n, i) => { n.x = 10 + nw / 2 + i * (W - 20 - nw) / (base.length - 1); });
  for (let d = 1; d < rows; d++) {
   const R = nodes.filter(n => n._d === d);
   R.forEach(n => { n.x = n.pre.reduce((s, p) => s + by[p].x, 0) / n.pre.length; });
   R.sort((a, b) => a.x - b.x);
   for (let i = 1; i < R.length; i++) if (R[i].x - R[i - 1].x < nw + 8) R[i].x = R[i - 1].x + nw + 8;
   const over = R.length ? R[R.length - 1].x + nw / 2 - (W - 6) : 0;
   if (over > 0) R.forEach(n => n.x -= over);
  }
  nodes.forEach(n => n.y = 8 + n._d * rh);
  const A = anc(sel), B = des(sel);
  const st = id => id === sel ? 'sel' : A.has(id) ? 'up' : B.has(id) ? 'down' : 'fade';
  nodes.forEach(n => n.pre.forEach(p => {
   const a = by[p], cls = (st(n.id) === 'sel' || A.has(n.id)) && (A.has(p)) ? 'up' : (st(p) === 'sel' || B.has(p)) && B.has(n.id) ? 'down' : 'fade';
   M.S('path', {d: `M${a.x},${a.y + nh}C${a.x},${a.y + nh + 34} ${n.x},${n.y - 34} ${n.x},${n.y}`, class: 'de ' + cls}, svg);
  }));
  nodes.forEach(n => {
   const G = M.S('g', {class: 'dn ' + st(n.id), tabindex: 0, role: 'button', 'aria-label': n.t}, svg);
   M.S('rect', {x: n.x - nw / 2, y: n.y, width: nw, height: nh, rx: 2}, G);
   M.S('text', {x: n.x, y: n.y + 19.5, 'text-anchor': 'middle', 'font-size': n.t.length > 6 ? 11.5 : 12.5, text: n.t}, G);
   const go = () => { sel = n.id; draw(); say(); };
   G.addEventListener('click', go);
   G.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
 };
 const say = () => {
  const n = by[sel], A = [...anc(sel)].map(i => by[i].t), B = [...des(sel)].map(i => by[i].t);
  M.$('dp-say').innerHTML = `<b>${n.t}</b>${n.pre.length ? `直接前置：${n.pre.map(p => by[p].t).join('、')}。` : '这是基础知识，没有更上游的前置。'}${A.length > n.pre.length ? `一路追溯还需要：${A.filter(t => !n.pre.map(p => by[p].t).includes(t)).join('、')}。` : ''}${B.length ? `学完它可以继续：${B.join('、')}。` : ''} ${n.d && M.$(n.d) ? dlink(n.d, '本页实验 →') : ''}`;
 };
 M.watch(svg.parentElement, draw);
 draw(); say();
});

// ===== 产品顺序、书、论文（笔记 8、9.3） =====
M.safe('d-lib', () => {
 const T = [
  ['P0', '先打通用原理', [['MySQL InnoDB', '关系型数据库与事务基础'], ['PostgreSQL', 'MVCC、查询优化、索引和扩展体系'], ['Redis', '内存数据结构、缓存、持久化']]],
  ['P1', '再看技术分化', [['MongoDB', '文档数据库和数据建模'], ['TiDB / OceanBase', '分布式 SQL'], ['Cassandra', '分布式 NoSQL 和 LSM-Tree'], ['ClickHouse', '列式存储与 OLAP'], ['Elasticsearch', '搜索引擎与倒排索引']]],
  ['P2', '按需扩展', [['Snowflake / BigQuery', '云数据仓库'], ['Neo4j', '图数据模型'], ['TimescaleDB / InfluxDB', '时序数据管理'], ['Milvus / pgvector', '向量数据库'], ['DuckDB', '嵌入式分析数据库']]]
 ];
 M.$('rd-tiers').innerHTML = T.map(([p, t, xs]) => `<div><b class="lvl ${p === 'P0' ? 'l2' : p === 'P1' ? 'l1' : ''}">${p}</b> <span class="small">${t}</span><ol>${xs.map(([n, w]) => `<li><b>${n}</b> <span class="small">${w}</span></li>`).join('')}</ol></div>`).join('');
 const BK = [
  {o:1, n:'Database System Concepts', a:'Silberschatz、Korth、Sudarshan', w:'理论基础：关系模型、SQL、事务、索引、查询优化、恢复', st:'基础', u:'https://db-book.com/'},
  {o:2, n:'Designing Data-Intensive Applications（第二版）', a:'Martin Kleppmann、Chris Riccomini', w:'数据系统架构：分布式、存储、复制、一致性', st:'核心至进阶', u:'https://www.oreilly.com/library/view/designing-data-intensive-applications/9781098119058/'},
  {o:3, n:'Database Internals', a:'Alex Petrov', w:'底层实现：存储引擎、B-Tree、LSM、分布式系统', st:'进阶', u:'https://www.oreilly.com/library/view/database-internals/9781492040330/'},
  {o:0, n:'CMU 15-445 / 645', a:'Carnegie Mellon University', w:'课程：存储引擎、索引、事务、恢复、查询优化、并行数据库；配合课程项目', st:'课程', u:'https://15445.courses.cs.cmu.edu/fall2026/'},
  {o:0, n:'MIT 6.5830 Database Systems', a:'MIT', w:'课程：偏理论研究与经典论文阅读，适合在理解基本概念之后', st:'课程', u:'https://dsg.csail.mit.edu/6.5830/'}
 ];
 M.$('rd-books').innerHTML = BK.map(b => `<div class="bk">${b.o ? `<span class="ord">${b.o}</span>` : ''}<b>${b.n}</b><span class="au">${b.a}</span><span>${b.w}</span><span class="small">${b.st} · <a href="${b.u}" target="_blank" rel="noopener">链接</a></span></div>`).join('') +
  '<p class="small" style="grid-column:1/-1;margin:0">建议顺序：1 → 2 → 3，分别承担理论基础、数据系统架构和底层实现三个任务，不需要同时从第一页读到最后一页。</p>';
 const PA = [
  {y:1970, n:'A Relational Model of Data for Large Shared Data Banks', a:'E. F. Codd', c:'关系模型的经典奠基工作', m:['m01', 'm02'], u:'https://research.ibm.com/publications/a-relational-model-of-data-for-large-shared-data-banks', d:'d-ra'},
  {y:1979, n:'Access Path Selection in a Relational DBMS', a:'Selinger 等', c:'查询优化和访问路径选择（System R）', m:['m03'], u:'https://research.ibm.com/publications/access-path-selection-in-a-relational-database-management-system', d:'d-cost'},
  {y:1992, n:'ARIES: A Transaction Recovery Method', a:'C. Mohan 等', c:'基于 WAL 的事务恢复机制', m:['m05'], u:'https://research.ibm.com/publications/aries-a-transaction-recovery-method-supporting-fine-granularity-locking-and-partial-rollbacks-using-write-ahead-logging', d:'d-wal'},
  {y:1996, n:'The Log-Structured Merge-Tree', a:'O\'Neil 等', c:'LSM-Tree 存储索引思想', m:['m04'], u:'https://dsf.berkeley.edu/cs286/papers/lsm-acta1996.pdf', d:'d-lsm'},
  {y:2002, n:'Brewer\'s Conjecture and the Feasibility of CAP Web Services', a:'Gilbert、Lynch', c:'CAP 定理的形式化证明', m:['m06'], u:'https://dspace.mit.edu/entities/publication/dfcb6512-af44-4fc9-8e8b-1a8f28f1b53a', d:'d-quorum'},
  {y:2006, n:'Bigtable: A Distributed Storage System for Structured Data', a:'Chang 等', c:'分布式宽列存储', m:['m06', 'm07'], u:'https://research.google/pubs/bigtable-a-distributed-storage-system-for-structured-data/', d:'d-wide'},
  {y:2007, n:'Dynamo: Amazon\'s Highly Available Key-value Store', a:'DeCandia 等', c:'高可用分布式 KV 系统', m:['m06', 'm07'], u:'https://assets.amazon.science/ac/1d/eb50c4064c538c8ac440ce6a1d91/dynamo-amazons-highly-available-key-value-store.pdf', d:'d-hash'},
  {y:2012, n:'Spanner: Google\'s Globally-Distributed Database', a:'Corbett 等', c:'全球分布式事务数据库', m:['m05', 'm06'], u:'https://static.googleusercontent.com/media/research.google.com/en/us/archive/spanner-osdi2012.pdf', d:'d-2pc'},
  {y:2014, n:'In Search of an Understandable Consensus Algorithm', a:'Ongaro、Ousterhout', c:'Raft 共识算法', m:['m06'], u:'https://www.usenix.org/node/184041', d:'d-raft'}
 ];
 const fm = new Set();
 let sel = 0;
 const mods = [...new Set(PA.flatMap(p => p.m))].sort();
 M.$('rd-pf').innerHTML = mods.map(m => `<button class="fn" data-m="${m}" aria-pressed="false">${D.MODNAME[m]}</button>`).join('');
 M.$('rd-pf').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const m = b.dataset.m; fm.has(m) ? fm.delete(m) : fm.add(m); b.classList.toggle('hot', fm.has(m)); b.setAttribute('aria-pressed', fm.has(m)); draw(); });
 const svg = M.$('rd-psvg');
 const draw = () => {
  svg.innerHTML = '';
  const [W, H] = M.svgSize(svg, 150);
  const x = M.lin(1966, 2018, 24, W - 24), y0 = 84;
  M.S('line', {x1: 14, x2: W - 14, y1: y0, y2: y0, class: 'svline'}, svg);
  [1970, 1980, 1990, 2000, 2010].forEach(t => { M.S('line', {x1: x(t), x2: x(t), y1: y0 - 4, y2: y0 + 4, class: 'svline'}, svg); M.S('text', {x: x(t), y: y0 + 20, 'text-anchor': 'middle', class: 'svmute', text: t}, svg); });
  let lastX = -99, lane = 0;
  PA.forEach((p, i) => {
   const px = x(p.y); lane = px - lastX < 54 ? (lane + 1) % 3 : 0; lastX = px;
   const off = fm.size && !p.m.some(m => fm.has(m));
   const G = M.S('g', {class: 'pp' + (i === sel ? ' sel' : '') + (off ? ' off' : ''), tabindex: 0, role: 'button', 'aria-label': `${p.y} ${p.n}`}, svg);
   const ly = y0 - 22 - lane * 20;
   M.S('line', {x1: px, x2: px, y1: ly + 4, y2: y0, class: 'pp-stem'}, G);
   M.S('circle', {cx: px, cy: y0, r: 6}, G);
   M.S('text', {x: px, y: ly, 'text-anchor': 'middle', 'font-size': 12, text: p.n.split(/[:：]/)[0].split(' ').slice(0, 2).join(' ')}, G);
   M.S('text', {x: px, y: y0 + 40 + (i % 2) * 14, 'text-anchor': 'middle', class: 'svmute', 'font-size': 11, text: p.y}, G);
   const go = () => { sel = i; draw(); info(); };
   G.addEventListener('click', go);
   G.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
 };
 const info = () => {
  const p = PA[sel];
  M.$('rd-pinfo').innerHTML = `<p class="sn">${p.y} · ${p.a}</p><h4><a href="${p.u}" target="_blank" rel="noopener">${p.n}</a></h4><p>${p.c}　${p.m.map(M.chip).join('')} ${dlink(p.d, '对应实验 →')}</p>`;
 };
 M.watch(svg, draw);
 draw(); info();
});

// ===== 十个知识点自检 =====
M.safe('d-top', () => {
 const T = [
  ['关系模型与 SQL', '所有关系型数据库的基础', ['d-ra', 'd-journey']], ['B+Tree', '理解索引和磁盘存储', ['d-bt']], ['数据库内部架构', '理解 SQL 的执行过程', ['d-journey', 'd-cost']],
  ['ACID 与事务隔离级别', '理解数据正确性', ['d-acid', 'd-iso']], ['MVCC', '理解现代数据库并发控制', ['d-mvcc']], ['WAL 与故障恢复', '理解持久化机制', ['d-wal']],
  ['LSM-Tree', '理解大量写入型数据库', ['d-lsm']], ['OLTP 与 OLAP', '理解数据库的工作负载差异', ['d-load', 'd-rowcol']], ['CAP、Raft 与 Paxos', '理解分布式数据库', ['d-raft', 'd-quorum']],
  ['数据库选型与多数据库架构', '把技术原理转化为工程能力', ['d-pick', 'd-poly']]
 ];
 const KEY = 'kb-db-top10';
 let done = [];
 try { done = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { done = []; }
 const save = () => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} };
 const list = M.$('tp-list');
 list.innerHTML = T.map(([n, w, d], i) => `<li><label class="chk"><input type="checkbox" data-i="${i}" ${done.includes(i) ? 'checked' : ''}><span><b>${n}</b><small>${w}</small></span></label><span class="tp-d">${d.map(x => dlink(x)).join('')}</span></li>`).join('');
 const bar = () => { const k = done.length; M.$('tp-fill').style.width = k * 10 + '%'; M.$('tp-txt').textContent = `已掌握 ${k} / 10`; };
 list.addEventListener('change', e => { const c = e.target.closest('input'); if (!c) return; const i = +c.dataset.i; done = c.checked ? [...new Set([...done, i])] : done.filter(x => x !== i); save(); bar(); });
 bar();
});

// ===== 十二个关键问题（笔记第 12 章） =====
M.safe('d-q12', () => {
 const G = [['all', '全部'], ['12.1', '设计根本'], ['12.2', '性能与事务'], ['12.3', '分布式'], ['12.4', '类型演化'], ['12.5', '架构设计']];
 const Q = [
  ['12.1', '为什么关系模型能够成为数据库的主流基础模型？', ['关系模型的数学基础', '关系代数与关系演算', '数据独立性', '关系模型与文档模型的差异'], ['d-ra', 'd-indep', 'd-models']],
  ['12.1', '为什么不同数据库具有不同的存储引擎？', ['磁盘 I/O 成本', 'B+Tree 与 LSM-Tree', '行式与列式存储', '写放大、读放大与空间放大', '存储结构与工作负载的匹配'], ['d-io', 'd-bt', 'd-lsm', 'd-rowcol']],
  ['12.2', '数据库查询优化器是如何选择最佳执行计划的？', ['Cost Model', '统计信息', 'Join Order', 'Nested Loop / Hash / Merge Join', '查询计划错误估算'], ['d-cost', 'd-journey']],
  ['12.2', 'MVCC 为什么能够降低并发冲突？', ['多版本数据组织', 'Snapshot', '可见性判断', '版本清理', 'MVCC 与锁的关系', '不同数据库的 MVCC 实现'], ['d-mvcc', 'd-iso']],
  ['12.2', 'WAL 如何保证数据的可靠性？', ['Write-Ahead 原则', 'Redo / Undo', 'Checkpoint', 'fsync', '崩溃恢复', '复制日志与备份恢复的关系'], ['d-wal', 'd-acid']],
  ['12.3', '为什么分布式数据库很难同时做到高性能和强一致性？', ['CAP', 'PACELC', '网络延迟', 'Quorum', 'Raft / Paxos', '强一致性与线性一致性', '多副本写入'], ['d-quorum', 'd-raft']],
  ['12.3', '分布式 SQL 是如何实现传统关系型事务的？', ['SQL 层与 KV 层', 'Region / Tablet', '事务协调器', '分布式 MVCC', '2PC', 'Raft 复制', '数据重新分布'], ['d-2pc', 'd-raft', 'd-prod']],
  ['12.3', '分库分表为什么会增加系统复杂度？', ['Sharding Key', '跨分片 JOIN', '全局唯一 ID', '分布式事务', '数据迁移', '水平扩展与应用透明性'], ['d-skey', 'd-hash']],
  ['12.4', 'NoSQL 为什么出现？它真正解决了关系型数据库的哪些问题？', ['大规模互联网应用', '非结构化和半结构化数据', '分布式存储', '高可用', '数据模型灵活性', 'NoSQL 的局限与重新融合趋势'], ['d-evo', 'd-models', 'd-hash']],
  ['12.4', '为什么 OLTP 和 OLAP 会产生不同的数据库架构？', ['行存储与列存储', '随机 I/O 与顺序扫描', '数据压缩', 'MPP', '实时分析', 'HTAP', 'Lakehouse'], ['d-load', 'd-rowcol']],
  ['12.4', '向量数据库会如何改变传统数据库的边界？', ['Embedding', '向量距离', 'ANN', 'HNSW', 'IVF', '向量与关键词混合检索', '向量数据库与 RDBMS 的融合'], ['d-vec', 'd-inv']],
  ['12.5', '一个中大型互联网应用究竟需要多少种数据库？', ['单数据库架构是否已经足够？', '什么情况下需要 Redis / Elasticsearch / ClickHouse？', '什么时候需要分布式 SQL？', '如何减少数据同步和跨系统事务成本？', '多数据库架构如何治理？'], ['d-poly', 'd-pick']]
 ];
 M.$('q-f').innerHTML = G.map(([k, t], i) => `<button class="b sm" data-g="${k}" aria-pressed="${i === 0}">${t}</button>`).join('');
 M.$('q-board').innerHTML = Q.map(([g, q, ds, d], i) => `<div class="qc ${g === '12.1' || i === 11 ? 'p1' : ''}" data-g="${g}"><b>${i + 1}</b><span>${q}</span><small>${g} · ${ds.join('、')}</small><span class="qc-d">${d.map(x => dlink(x)).join('')}</span></div>`).join('');
 M.seg('q-f', d => M.qa('#q-board .qc').forEach(c => c.classList.toggle('off', d.g !== 'all' && c.dataset.g !== d.g)));
});

// ===== 术语表 =====
M.safe('gloss', () => {
 const E = Object.entries(D.TERMS).sort((a, b) => a[1][0].localeCompare(b[1][0], 'zh-CN'));
 const box = M.$('gl-list');
 box.innerHTML = E.map(([k, t]) => `<div data-s="${M.esc((t[0] + t[1] + (t[2] || '')).toLowerCase())}"><b>${t[0]}</b>${t[1]}${t[2] ? `<i>${t[2]}</i>` : ''}</div>`).join('');
 M.$('gl-q').addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); M.qa('div', box).forEach(d => d.hidden = q && !d.dataset.s.includes(q)); });
});
