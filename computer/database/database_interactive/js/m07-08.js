// 模块 07 产品、模块 08 工程

// ===== 产品矩阵（笔记 4.7、6.6、9.3） =====
M.safe('d-prod', () => {
 const P = [
  {n:'MySQL InnoDB', md:['关系'], ld:['OLTP'], st:['B+Tree'], tx:'ACID；MVCC + 行锁 / 间隙锁', sc:'主从复制；分库分表通常靠中间件', me:'B+Tree 聚簇索引、Buffer Pool、Redo / Undo、MVCC', mo:['m03', 'm04', 'm05'], p:'P0', li:'单机资源有上限；索引越多写入越慢；长事务影响旧版本清理；复杂查询要看执行计划。', d:['d-bt', 'd-mvcc', 'd-wal']},
  {n:'PostgreSQL', md:['关系'], ld:['OLTP'], st:['B+Tree'], tx:'ACID；MVCC（xmin / xmax）；Serializable 用 SSI', sc:'流复制；丰富的扩展生态', me:'MVCC、WAL、代价优化器；B-tree、Hash、GiST、SP-GiST、GIN、BRIN 多种索引；扩展机制', mo:['m03', 'm04', 'm05'], p:'P0', li:'扩展丰富不代表所有场景都优于专用数据库；旧版本要靠 VACUUM 清理；参数调优要理解负载。', d:['d-mvcc', 'd-cost', 'd-iso']},
  {n:'Redis', md:['键值'], ld:['缓存'], st:['内存结构'], tx:'单命令原子；MULTI/EXEC 打包执行但不回滚', sc:'主从复制；Redis Cluster 按哈希槽分片', me:'内存数据结构、RDB / AOF 持久化、复制', mo:['m04', 'm06', 'm07'], p:'P0', li:'容量受内存限制；持久化存在丢失窗口；不适合作为复杂查询的主存储。', d:['d-pick', 'd-poly']},
  {n:'MongoDB', md:['文档'], ld:['OLTP'], st:['B+Tree'], tx:'单文档原子；支持多文档事务', sc:'复制集 + 分片', me:'BSON 文档模型、复制集、分片（存储引擎 WiredTiger 默认 B-tree）', mo:['m02', 'm05', 'm06'], p:'P1', li:'跨文档关联和多文档事务的成本高于关系型；模式灵活不等于不需要设计。', d:['d-models', 'd-skey']},
  {n:'Cassandra', md:['宽列'], ld:['海量写入'], st:['LSM'], tx:'没有多行 ACID；轻量事务基于 Paxos', sc:'无主复制、一致性哈希、Gossip、可调一致性', me:'LSM、Gossip、分区、可调一致性（ONE / QUORUM / ALL）', mo:['m04', 'm06'], p:'P1', li:'要按查询设计表；不支持任意 JOIN；读可能要合并多个文件。', d:['d-lsm', 'd-hash', 'd-quorum']},
  {n:'HBase', md:['宽列'], ld:['海量写入'], st:['LSM'], tx:'单行原子', sc:'按范围切分 Region，构建在 HDFS 之上', me:'Bigtable 模型、LSM、Region 分裂', mo:['m04', 'm06'], p:'—', li:'依赖 Hadoop 生态，运维较重；不适合复杂关系查询。', d:['d-lsm', 'd-wide']},
  {n:'ClickHouse', md:['关系'], ld:['OLAP'], st:['列式'], tx:'不面向事务；不适合高频单行更新', sc:'分片 + 副本', me:'列式存储、MergeTree、稀疏索引、向量化执行', mo:['m04', 'm07'], p:'P1', li:'不应直接当 OLTP 用；排序键和分区策略必须匹配实际查询。', d:['d-rowcol', 'd-wide']},
  {n:'TiDB', md:['关系'], ld:['OLTP', 'HTAP'], st:['LSM', '列式'], tx:'分布式 ACID：两阶段提交 + 分布式 MVCC', sc:'Region 自动分片、Raft 复制、PD 调度；TiFlash 列存副本', me:'SQL 层与 TiKV 存储层分离、Raft、分布式事务', mo:['m03', 'm05', 'm06'], p:'P1', li:'跨节点事务和网络往返带来额外延迟；组件多，运维复杂。', d:['d-raft', 'd-2pc', 'd-skey']},
  {n:'OceanBase', md:['关系'], ld:['OLTP', 'HTAP'], st:['LSM'], tx:'分布式 ACID', sc:'Shared-Nothing、Paxos 多副本、多租户', me:'Shared-Nothing、LSM、Paxos、多租户', mo:['m04', 'm06'], p:'P1', li:'分布式带来的复杂度与延迟同样存在。', d:['d-lsm', 'd-raft']},
  {n:'Spanner', md:['关系'], ld:['OLTP'], st:[], tx:'外部一致的全球分布式事务', sc:'全球分片、Paxos 复制、TrueTime', me:'Paxos、MVCC、TrueTime、分布式事务', mo:['m05', 'm06'], p:'—', li:'跨地域强一致意味着写入要付出跨数据中心的延迟。', d:['d-raft', 'd-2pc']},
  {n:'Elasticsearch', md:['文本'], ld:['搜索'], st:['倒排'], tx:'没有多文档事务；近实时可见', sc:'索引分片 + 副本', me:'倒排索引、Lucene、分词、相关性排序、分片', mo:['m04', 'm07'], p:'P1', li:'与业务库存在同步延迟；搜索结果不一定和权威数据实时一致；需要额外资源。', d:['d-inv']},
  {n:'Neo4j', md:['图'], ld:['图遍历'], st:['图存储'], tx:'ACID', sc:'集群与副本', me:'属性图模型、图遍历、Cypher', mo:['m02', 'm07'], p:'P2', li:'大图的分布式切分困难；不适合大批量聚合扫描。', d:['d-models']},
  {n:'Milvus', md:['向量'], ld:['向量检索'], st:['ANN'], tx:'不面向事务', sc:'分布式，存算分离', me:'HNSW、IVF 等向量索引，近似最近邻，分布式检索', mo:['m04', 'm06', 'm07'], p:'P2', li:'近似搜索可能牺牲召回率；更新删除与索引同步要处理。', d:['d-vec']},
  {n:'pgvector', md:['向量', '关系'], ld:['向量检索', 'OLTP'], st:['ANN', 'B+Tree'], tx:'继承 PostgreSQL 的 ACID', sc:'随 PostgreSQL', me:'精确最近邻 + HNSW、IVFFlat 近似索引', mo:['m04', 'm07'], p:'P2', li:'事务数据与向量检索争抢同一套资源。', d:['d-vec']},
  {n:'Snowflake', md:['关系'], ld:['OLAP'], st:['列式'], tx:'支持事务，面向分析', sc:'存储、计算、云服务三层分离，计算可独立扩缩容', me:'存算分离、MPP、列式微分区', mo:['m06', 'm07'], p:'P2', li:'按计算用量计费，查询习惯直接影响成本。', d:['d-rowcol']},
  {n:'BigQuery', md:['关系'], ld:['OLAP'], st:['列式'], tx:'面向分析', sc:'Serverless，存储层与计算层独立', me:'列式存储、存算分离、大规模并行执行', mo:['m06', 'm07'], p:'P2', li:'按扫描量计费时，分区和列选择直接决定成本。', d:['d-rowcol']},
  {n:'TimescaleDB', md:['时序', '关系'], ld:['时序'], st:['B+Tree', '列式'], tx:'继承 PostgreSQL 的 ACID', sc:'按时间自动分块（hypertable）', me:'时间分区、列式压缩、连续聚合', mo:['m04', 'm07'], p:'P2', li:'仍受单个 PostgreSQL 实例资源约束。', d:['d-load']},
  {n:'InfluxDB', md:['时序'], ld:['时序'], st:[], tx:'不面向通用事务', sc:'按时间分区', me:'时间分区、压缩、时间窗口查询（不同大版本的存储引擎差异很大）', mo:['m04', 'm07'], p:'P2', li:'通用关系查询能力有限。', d:['d-load']},
  {n:'DuckDB', md:['关系'], ld:['OLAP'], st:['列式'], tx:'ACID（嵌入式）', sc:'进程内运行，单机', me:'进程内 OLAP、列式向量化执行', mo:['m03', 'm04', 'm07'], p:'P2', li:'不是多用户服务端数据库。和 SQLite 一样能嵌入，但优化目标是分析。', d:['d-rowcol']},
  {n:'SQLite', md:['关系'], ld:['OLTP'], st:['B+Tree'], tx:'ACID；同一时刻一个写者', sc:'嵌入式单文件', me:'B-tree 存储、单文件、嵌入式事务', mo:['m04', 'm05'], p:'—', li:'高并发写入受限。和 DuckDB 一样能嵌入，但优化目标是通用事务。', d:['d-bt']},
  {n:'DynamoDB', md:['键值', '文档'], ld:['OLTP', '缓存'], st:[], tx:'单项原子；提供事务 API', sc:'托管服务，自动分区与复制，可选强一致读', me:'分区、复制、托管键值存储（名字源自 Dynamo 论文，但它是另一套托管系统）', mo:['m06', 'm07'], p:'—', li:'要按访问模式设计主键；复杂查询能力有限。', d:['d-hash']}
 ];
 const DIM = [
  {k:'md', t:'数据模型', v:['关系', '键值', '文档', '宽列', '图', '向量', '时序', '文本']},
  {k:'ld', t:'典型负载', v:['OLTP', 'OLAP', 'HTAP', '缓存', '海量写入', '搜索', '图遍历', '时序', '向量检索']},
  {k:'st', t:'存储与索引', v:['B+Tree', 'LSM', '列式', '内存结构', '倒排', '图存储', 'ANN']}
 ];
 const on = {md: new Set(), ld: new Set(), st: new Set()};
 let sel = 0;
 const filt = M.$('pd-filt');
 filt.innerHTML = DIM.map(d => `<div class="pf-row"><span>${d.t}</span>${d.v.map(v => `<button class="fn" data-k="${d.k}" data-v="${v}" aria-pressed="false">${v}</button>`).join('')}</div>`).join('') + '<div class="pf-row"><span></span><button class="lnk" id="pd-clr" type="button">清除筛选</button><span class="small" id="pd-cnt"></span></div>';
 const match = p => DIM.every(d => !on[d.k].size || p[d.k].some(v => on[d.k].has(v)));
 const tbl = M.$('pd-tbl');
 const render = () => {
  let n = 0;
  tbl.innerHTML = '<thead><tr><th>产品</th><th>数据模型</th><th>典型负载</th><th>存储 / 索引</th><th>优先级</th></tr></thead><tbody>' +
   P.map((p, i) => { const ok = match(p); if (ok) n++; return `<tr data-i="${i}" tabindex="0" class="${ok ? '' : 'dim'} ${i === sel ? 'sel' : ''}"><td>${p.n}</td><td>${p.md.join('、')}</td><td>${p.ld.join('、')}</td><td>${p.st.join('、') || '—'}</td><td>${p.p}</td></tr>`; }).join('') + '</tbody>';
  M.$('pd-cnt').textContent = `匹配 ${n} / ${P.length}`;
  const p = P[sel];
  M.$('pd-info').innerHTML = `<p class="sn">${p.p === '—' ? '笔记中作为案例或补充提及' : '研究优先级 ' + p.p}</p><h4>${p.n}</h4>
   <dl class="pd-dl"><dt>重点机制</dt><dd>${p.me}</dd><dt>事务</dt><dd>${p.tx}</dd><dt>扩展方式</dt><dd>${p.sc}</dd><dt>局限</dt><dd>${p.li}</dd></dl>
   <p style="margin:8px 0 0">${p.mo.map(M.chip).join('')}</p>
   <p class="small" style="margin:6px 0 0">相关实验：${p.d.filter(x => M.$(x)).map(x => `<a href="#${x}">${M.$(x).querySelector('h3') ? M.$(x).querySelector('h3').textContent.split('：')[0] : x}</a>`).join('　') || '—'}</p>`;
 };
 filt.addEventListener('click', e => {
  const b = e.target.closest('button.fn'); if (!b) return;
  const S = on[b.dataset.k], v = b.dataset.v;
  S.has(v) ? S.delete(v) : S.add(v);
  b.setAttribute('aria-pressed', S.has(v)); b.classList.toggle('hot', S.has(v));
  const first = P.findIndex(match); if (first >= 0 && !match(P[sel])) sel = first;
  render();
 });
 M.$('pd-clr').addEventListener('click', () => { Object.values(on).forEach(s => s.clear()); M.qa('button.fn', filt).forEach(b => { b.setAttribute('aria-pressed', 'false'); b.classList.remove('hot'); }); render(); });
 const pick = e => { const tr = e.target.closest('tr[data-i]'); if (!tr) return; sel = +tr.dataset.i; render(); };
 tbl.addEventListener('click', pick);
 tbl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
 render();
});

// ===== 宽列 ≠ 列式 =====
M.safe('d-wide', () => {
 // 事件：用户、时间、类型、页面（浏览）、金额（购买）
 const E = [
  [42, '09:01', 'view', '/home', null], [7, '09:02', 'view', '/item/3', null], [42, '09:05', 'buy', null, 59],
  [13, '09:06', 'view', '/home', null], [7, '09:09', 'buy', null, 120], [13, '09:12', 'like', null, null],
  [42, '09:15', 'view', '/item/8', null], [13, '09:20', 'buy', null, 35]
 ];
 const Q = [
  {n:'取用户 42 的最近事件', wide:{part:[42], cols:'all'}, col:{rows: E.map((e, i) => e[0] === 42 ? i : -1).filter(i => i >= 0), cols:['user', 'ts', 'type', 'page', 'amount']},
   say:'<b>宽列更自然</b>用户 42 的事件都在同一个分区里、按时间排好序，一次顺序读取就拿到。列式表按时间排序，用户 42 的行散落在各处，还要从每一列文件里分别取值再拼回行。'},
  {n:'统计每种事件类型的数量', wide:{part:[42, 7, 13], cols:'all'}, col:{rows: E.map((_, i) => i), cols:['type']},
   say:'<b>列式更自然</b>列式只读 type 这一列，重复值多、压缩率高，可以批量计数。宽列要扫过每一个分区的每一行；Cassandra 这类系统通常不在线做跨分区聚合，而是交给 Spark 等离线引擎。'},
  {n:'09:00–09:10 的总消费金额', wide:{part:[42, 7, 13], cols:'all'}, col:{rows: E.map((e, i) => e[1] <= '09:10' ? i : -1).filter(i => i >= 0), cols:['ts', 'amount']},
   say:'<b>列式更自然</b>按时间排序的列式表用稀疏索引跳到时间范围，只读 ts 和 amount 两列。宽列按用户分区，时间范围查询要访问所有分区。'}
 ];
 const COLS = [['user', 'user_id', 0], ['ts', '时间', 1], ['type', '类型', 2], ['page', '页面', 3], ['amount', '金额', 4]];
 M.$('wd-q').innerHTML = Q.map((q, i) => `<button class="b sm" data-i="${i}" aria-pressed="${i === 0}">${q.n}</button>`).join('');
 const show = q => {
  // 宽列：分区 → 行（聚簇列 ts 倒序）→ 稀疏单元格
  const parts = [42, 7, 13];
  M.$('wd-wide').innerHTML = parts.map(u => {
   const rows = E.filter(e => e[0] === u).sort((a, b) => b[1].localeCompare(a[1]));
   const hot = q.wide.part.includes(u);
   return `<div class="wd-part ${hot ? 'hot' : ''}"><b>分区 user_id = ${u}</b>${rows.map(r => `<div class="wd-row"><code>${r[1]}</code>${[['type', r[2]], ['page', r[3]], ['amount', r[4]]].filter(c => c[1] != null).map(c => `<span>${c[0]}=${c[1]}</span>`).join('')}</div>`).join('')}</div>`;
  }).join('');
  let cells = 0;
  M.$('wd-col').innerHTML = '<div class="wd-cols">' + COLS.map(([k, t, j]) => {
   const hotCol = q.col.cols.includes(k);
   return `<div class="wd-cf ${hotCol ? 'hot' : ''}"><b>${t}</b>${E.map((e, i) => { const h = hotCol && q.col.rows.includes(i); if (h) cells++; return `<i class="${h ? 'h' : ''}">${e[j] == null ? '·' : e[j]}</i>`; }).join('')}</div>`;
  }).join('') + '</div>';
  const wcells = E.filter(e => q.wide.part.includes(e[0])).reduce((s, e) => s + 2 + (e[3] != null) + (e[4] != null), 0);
  M.$('wd-say').innerHTML = `${q.say}<br><span class="small">本例需要读取：宽列 ${q.wide.part.length} 个分区（${wcells} 个单元格）；列式 ${q.col.cols.length} 个列文件中的 ${cells} 个值。</span>`;
 };
 M.seg('wd-q', d => show(Q[+d.i]));
 show(Q[0]);
});

// ===== 选型推理（笔记 6.5） =====
M.safe('d-pick', () => {
 const T = [
  {k:'rel', n:'关系型', ex:'MySQL、PostgreSQL'}, {k:'dsql', n:'分布式 SQL', ex:'TiDB、OceanBase、Spanner'}, {k:'kv', n:'键值 / 缓存', ex:'Redis、DynamoDB'},
  {k:'doc', n:'文档', ex:'MongoDB'}, {k:'wide', n:'宽列', ex:'Cassandra、HBase'}, {k:'col', n:'列式分析', ex:'ClickHouse、Snowflake、BigQuery'},
  {k:'search', n:'搜索引擎', ex:'Elasticsearch'}, {k:'graph', n:'图', ex:'Neo4j'}, {k:'ts', n:'时序', ex:'TimescaleDB、InfluxDB'}, {k:'vec', n:'向量', ex:'Milvus、pgvector'}
 ];
 const R = [
  {k:'acid', t:'多行 / 多表 ACID 事务', w:{rel:3, dsql:3, doc:1, wide:-2, col:-2, search:-2, vec:-1}},
  {k:'join', t:'复杂关联查询与约束（JOIN、外键）', w:{rel:3, dsql:2, col:1}},
  {k:'flex', t:'结构多变、整体读写的嵌套对象', w:{doc:3, rel:1}},
  {k:'key', t:'按 Key 的亚毫秒读写（会话、计数）', w:{kv:3, wide:1}},
  {k:'write', t:'写入量极大，按分区键读取', w:{wide:3, ts:1, kv:1}},
  {k:'scan', t:'扫描大量行做聚合报表', w:{col:3, dsql:1}},
  {k:'text', t:'全文关键词搜索与相关性排序', w:{search:3, rel:.5}},
  {k:'hop', t:'多跳关系遍历（朋友的朋友）', w:{graph:3, rel:.5}},
  {k:'time', t:'按时间窗口聚合监控指标', w:{ts:3, col:1.5}},
  {k:'sem', t:'语义相似度检索（RAG）', w:{vec:3, rel:1, search:.5}},
  {k:'big', t:'数据量或写入量超出单机', w:{dsql:2, wide:2, col:1, kv:1, rel:-1}},
  {k:'geo', t:'跨地域强一致事务', w:{dsql:3, kv:-1, wide:-1}}
 ];
 const PRE = [
  {n:'订单交易', r:['acid', 'join']}, {n:'登录 Session', r:['key']}, {n:'商品 JSON', r:['flex']}, {n:'海量事件写入', r:['write', 'big']},
  {n:'数据报表', r:['scan']}, {n:'全文搜索', r:['text']}, {n:'关系网络分析', r:['hop']}, {n:'时序监控', r:['time']},
  {n:'RAG 语义检索', r:['sem']}, {n:'跨地域强一致', r:['acid', 'big', 'geo']}
 ];
 const on = new Set(PRE[0].r);
 M.$('pk-pre').innerHTML = PRE.map((p, i) => `<button class="b sm" data-i="${i}" aria-pressed="${i === 0}">${p.n}</button>`).join('');
 M.$('pk-req').innerHTML = '<p class="small" style="margin:0 0 6px">这块业务真正需要：</p>' + R.map(r => `<label class="chk"><input type="checkbox" data-k="${r.k}" ${on.has(r.k) ? 'checked' : ''}><span>${r.t}</span></label>`).join('');
 const update = () => {
  const sc = Object.fromEntries(T.map(t => [t.k, 0])), why = Object.fromEntries(T.map(t => [t.k, []]));
  R.forEach(r => { if (!on.has(r.k)) return; Object.entries(r.w).forEach(([k, w]) => { sc[k] += w; if (w > 0) why[k].push(r.t); }); });
  const rows = T.map(t => ({t, s: sc[t.k]})).sort((a, b) => b.s - a.s);
  const mx = Math.max(3, rows[0].s);
  M.$('pk-bars').innerHTML = !on.size ? '<p class="small">先勾选至少一项需求。</p>' : rows.slice(0, 6).map((x, i) => `<div class="bar"><span>${x.t.n}<small>${x.t.ex}</small></span><i class="${i === 0 && x.s > 0 ? 'must' : x.s <= 0 ? 'wont' : ''}" style="width:${Math.max(0, x.s) / mx * 100}%"></i><b>${x.s > 0 ? M.fmt(x.s, 1) : '—'}</b></div>`).join('');
  if (!on.size) { M.$('pk-say').innerHTML = ''; return; }
  const top = rows[0], strong = rows.filter(x => x.s >= 3);
  let s = `<b>首选：${top.t.n}</b>因为需要${why[top.t.k].map(x => '「' + x + '」').join('、')}。`;
  if (strong.length >= 3) s += `<br>需求跨越了 ${strong.length} 类数据库的强项：常见做法是选一个权威主存储（通常是关系型），只为确有收益的负载引入专用系统，并接受同步与一致性的成本。`;
  else if (strong.length === 2) s += `<br>「${strong[1].t.n}」也很合适：两者可以是二选一，也可能是主存储 + 专用系统的组合。`;
  if (on.has('acid') && (on.has('scan') || on.has('text') || on.has('sem'))) s += '<br>同一份数据既要事务又要分析 / 搜索 / 向量检索时，通常由事务库做权威数据源，再通过 CDC 同步到专用系统。';
  M.$('pk-say').innerHTML = s;
 };
 M.$('pk-req').addEventListener('change', e => { const c = e.target.closest('input'); if (!c) return; c.checked ? on.add(c.dataset.k) : on.delete(c.dataset.k); M.qa('#pk-pre button').forEach(b => b.setAttribute('aria-pressed', 'false')); update(); });
 M.seg('pk-pre', d => { on.clear(); PRE[+d.i].r.forEach(k => on.add(k)); M.qa('#pk-req input').forEach(c => c.checked = on.has(c.dataset.k)); update(); });
 update();
});

// ===== 多数据库架构（笔记 6.7、9.5） =====
M.safe('d-poly', () => {
 const C = [
  {k:'mysql', n:'MySQL', fix:true, data:'用户账户、会员、订单、支付、核心业务数据', gain:'权威数据源，ACID 事务与关系约束', ops:2},
  {k:'redis', n:'Redis', data:'Session、在线状态、缓存、计数、限流', gain:'亚毫秒读写，替 MySQL 挡住热点读', sync:'缓存更新 / 失效', prob:'缓存一致性与失效策略；缓存穿透、击穿、雪崩', ops:2},
  {k:'es', n:'Elasticsearch', data:'消息全文搜索、内容检索', gain:'倒排索引 + 相关性排序', sync:'CDC / Binlog 同步', prob:'数据同步与索引延迟：刚发的消息可能暂时搜不到', ops:3},
  {k:'ch', n:'ClickHouse', data:'用户行为、聊天事件、业务分析', gain:'列式扫描聚合，不拖慢交易库', sync:'CDC / ETL', prob:'业务数据向分析数据的传输；指标口径一致', ops:3},
  {k:'msg', n:'Cassandra / TiDB', data:'海量聊天消息（研究海量存储或分布式关系型方案）', gain:'水平扩展的写入与存储', prob:'分片键设计、跨系统查询；分布式运维', ops:4},
  {k:'vec', n:'Milvus / pgvector', data:'AI 陪聊知识检索、语义匹配', gain:'向量相似度检索', sync:'Embedding 管道', prob:'原始数据变了要重算向量；换 Embedding 模型要重建索引', ops:3}
 ];
 const on = new Set(['mysql', 'redis']);
 let last = 'redis';
 M.$('pl-tg').innerHTML = '<div class="row">' + C.map(c => `<button class="b sm" data-k="${c.k}" aria-pressed="${on.has(c.k)}" ${c.fix ? 'disabled title="权威数据源，始终保留"' : ''}>${c.n}</button>`).join('') + '</div>';
 const svg = M.$('pl-svg');
 const draw = () => {
  svg.innerHTML = '<defs><marker id="pl-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" style="fill:var(--red)"/></marker></defs>';
  const W = Math.round(svg.getBoundingClientRect().width) || 600;
  const cols = W >= 620 ? 6 : 3, rowsN = Math.ceil(C.length / cols);
  const bw = Math.min(118, (W - 20) / cols - 10), bh = 50, gap = (W - cols * bw) / (cols + 1);
  const H = 90 + rowsN * (bh + 70) + 10;
  M.svgSize(svg, H);
  const ax = W / 2, aw = Math.min(260, W - 20);
  const pos = {};
  C.forEach((c, i) => { const r = Math.floor(i / cols), j = i % cols; pos[c.k] = {x: gap + j * (bw + gap), y: 110 + r * (bh + 70)}; });
  // 应用 → 数据库
  C.forEach(c => { if (!on.has(c.k)) return; const p = pos[c.k]; M.S('line', {x1: ax, y1: 62, x2: p.x + bw / 2, y2: p.y, class: 'pl-use'}, svg); });
  // MySQL → 其他（同步链路）
  const m = pos.mysql;
  C.forEach(c => {
   if (!on.has(c.k) || !c.sync || c.k === 'mysql') return;
   const p = pos[c.k];
   const x1 = m.x + bw / 2, y1 = m.y + bh, x2 = p.x + bw / 2, y2 = p.y + bh;
   const dy = 26 + Math.abs(x2 - x1) * .08 + (p.y > m.y ? 0 : 0);
   M.S('path', {d: p.y === m.y ? `M${x1},${y1}C${x1},${y1 + dy} ${x2},${y2 + dy} ${x2},${y2 + 2}` : `M${x1},${y1}C${x1},${y1 + 40} ${x2},${p.y - 40} ${x2},${p.y - 2}`, class: 'pl-sync' + (c.k === last ? ' hot' : ''), 'marker-end': 'url(#pl-ar)'}, svg);
  });
  M.S('rect', {x: ax - aw / 2, y: 14, width: aw, height: 48, class: 'pl-app'}, svg);
  M.S('text', {x: ax, y: 36, 'text-anchor': 'middle', class: 'svtxt', 'font-weight': 700, text: 'Java Spring 应用'}, svg);
  M.S('text', {x: ax, y: 53, 'text-anchor': 'middle', class: 'svmute', 'font-size': 11.5, text: '用户、会员、聊天、搜索、推荐、统计'}, svg);
  C.forEach(c => {
   const p = pos[c.k], act = on.has(c.k);
   const G = M.S('g', {class: 'pl-db' + (act ? ' on' : '') + (c.k === last ? ' sel' : '') + (c.fix ? ' fix' : ''), tabindex: 0, role: 'button', 'aria-label': c.n}, svg);
   M.S('rect', {x: p.x, y: p.y, width: bw, height: bh}, G);
   const parts = c.n.split(' / ');
   parts.forEach((t, i) => M.S('text', {x: p.x + bw / 2, y: p.y + bh / 2 + 5 + (i - (parts.length - 1) / 2) * 15, 'text-anchor': 'middle', 'font-size': 12.5, text: t}, G));
   const go = () => { if (!c.fix) toggle(c.k); else { last = c.k; render(); } };
   G.addEventListener('click', go);
   G.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  M.S('text', {x: 8, y: H - 6, class: 'svmute', 'font-size': 11.5, text: '实线：应用访问　红色虚线：从 MySQL 出发的数据同步'}, svg);
 };
 const render = () => {
  const act = C.filter(c => on.has(c.k));
  M.$('pl-n').textContent = act.length;
  M.$('pl-sync').textContent = act.filter(c => c.sync).length;
  M.$('pl-ops').textContent = act.reduce((s, c) => s + c.ops, 0) + act.filter(c => c.sync).length;
  M.qa('#pl-tg button').forEach(b => b.setAttribute('aria-pressed', on.has(b.dataset.k)));
  const c = C.find(x => x.k === last);
  M.$('pl-info').innerHTML = `<p class="sn">${c.fix ? '始终保留' : on.has(c.k) ? '已加入' : '已移除'}</p><h4>${c.n}</h4>
   <p><b>存放</b>　${c.data}</p><p><b>收益</b>　${c.gain}</p>${c.sync ? `<p><b>同步</b>　MySQL → ${c.n}：${c.sync}</p>` : ''}${c.prob ? `<p><b>要解决</b>　<span class="cR">${c.prob}</span></p>` : ''}`;
  draw();
 };
 const toggle = k => { on.has(k) ? on.delete(k) : on.add(k); last = k; render(); };
 M.$('pl-tg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; toggle(b.dataset.k); });
 M.watch(svg, draw);
 render();
});
