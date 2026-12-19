// ===== 模块 02 数据模型与查询语言 · 模块 03 数据库内部架构 =====
Object.assign(D.TERMS, {
 sel:['选择 σ','按条件挑出一部分行，对应 SQL 的 WHERE。',''],
 proj:['投影 π','挑出一部分列，对应 SQL 的 SELECT 列表。关系代数按集合处理，投影后会去掉重复行；SQL 默认保留重复，要写 DISTINCT。',''],
 join:['连接 ⋈','按条件把两张表的行配对、拼成新行，对应 JOIN … ON。内连接只保留配得上对的行。',''],
 pushdown:['谓词下推','优化器的一种改写：把过滤条件尽量提前到连接之前执行，让中间结果变小，最终结果不变。',''],
 transitive:['传递依赖','A → B、B → C，于是 A 通过 B 间接决定 C。3NF 要求非主属性不能这样「转手」依赖主键。',''],
 denorm:['反规范化','为了读得快，有意保留冗余（比如把客户名冗余进订单表），代价是写入时要自己维护一致性。',''],
 modelk:['数据模型','数据在逻辑上被组织成什么形状：表、文档、键值、图……它决定了哪些查询写起来自然、哪些别扭。',''],
 cypher:['Cypher','Neo4j 的图查询语言，用 (节点)-[关系]->(节点) 这样的 ASCII 图案描述要找的模式。',''],
 lexer:['词法分析','把 SQL 字符串切成一个个记号（token）：关键字、标识符、数字、字符串、运算符。它只认字符模式，不懂含义。',''],
 connpool:['连接池','预先建好一批数据库连接反复使用，省掉每次请求的 TCP 握手、认证和会话初始化。',''],
 selectivity:['选择率','满足条件的行占全表的比例。选择率越低（命中越少），索引越划算。',''],
 heapfetch:['回表','索引里只有键和行的位置。要拿到整行数据，还得按位置再去数据页读一次。','InnoDB 的二级索引回表，是再查一次主键索引。']
});

// ===== 树图：关系代数树、AST、计划树共用 =====
// 节点：{label, sub?, cls?, ecls?, kids?}
const M23 = (() => {
 const tw = s => [...String(s)].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 12.5 : 7.2), 0);
 const tree = (svg, root, o = {}) => {
  const gap = o.gap || 12, vg = o.vg || 24, pad = 6;
  const kids = n => n.kids || [];
  const nh = n => n.sub ? 38 : 26;
  const all = [];
  const walk = (n, d) => {
   n._d = d; all.push(n);
   n._w = Math.max(tw(n.label), n.sub ? tw(n.sub) * .9 : 0) + 18;
   kids(n).forEach(k => walk(k, d + 1));
  };
  walk(root, 0);
  const depth = Math.max(...all.map(n => n._d));
  const rowH = [];
  all.forEach(n => { rowH[n._d] = Math.max(rowH[n._d] || 0, nh(n)); });
  const ys = []; let acc = pad;
  for (let d = 0; d <= depth; d++) { ys[d] = acc; acc += rowH[d] + vg; }
  const H = acc - vg + pad;
  const sw = n => (n._sw = Math.max(n._w, kids(n).reduce((a, k) => a + sw(k), 0) + gap * Math.max(0, kids(n).length - 1)));
  sw(root);
  const [w] = M.svgSize(svg, H);
  const W = Math.max(w, root._sw + 2 * pad);
  if (W > w) { svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('height', Math.round(H * w / W)); }
  const place = (n, x0) => {
   const ks = kids(n);
   const inner = ks.reduce((a, k) => a + k._sw, 0) + gap * Math.max(0, ks.length - 1);
   let x = x0 + (n._sw - inner) / 2;
   ks.forEach(k => { place(k, x); x += k._sw + gap; });
   n._x = ks.length ? (ks[0]._x + ks[ks.length - 1]._x) / 2 : x0 + n._sw / 2;
   n._y = ys[n._d];
  };
  place(root, (W - root._sw) / 2);
  svg.innerHTML = '';
  const gE = M.S('g', {}, svg), gN = M.S('g', {}, svg);
  all.forEach(n => kids(n).forEach(k => {
   const x1 = n._x, y1 = n._y + nh(n), x2 = k._x, y2 = k._y, my = (y1 + y2) / 2;
   M.S('path', {d: `M${x1.toFixed(1)},${y1} C${x1.toFixed(1)},${my} ${x2.toFixed(1)},${my} ${x2.toFixed(1)},${y2}`, class: 'm23e' + (k.ecls ? ' ' + k.ecls : '')}, gE);
  }));
  all.forEach(n => {
   const g = M.S('g', {class: 'm23n' + (n.cls ? ' ' + n.cls : '')}, gN);
   M.S('rect', {x: (n._x - n._w / 2).toFixed(1), y: n._y, width: n._w.toFixed(1), height: nh(n)}, g);
   M.S('text', {x: n._x.toFixed(1), y: n._y + (n.sub ? 15 : 17), 'text-anchor': 'middle', text: n.label}, g);
   if (n.sub) M.S('text', {x: n._x.toFixed(1), y: n._y + 31, 'text-anchor': 'middle', class: 'sub', text: n.sub}, g);
  });
 };
 // 生成表格内部 HTML：rows = [{v:[…], cls?, cc?:[每格 class]}]
 const tbl = (cap, head, rows) => `<caption>${cap}</caption><thead><tr>${head.map(h => `<th>${M.esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="${r.cls || ''}">${r.v.map((x, i) => `<td class="${(r.cc && r.cc[i]) || ''}">${M.esc(x)}</td>`).join('')}</tr>`).join('')}</tbody>`;
 return {tree, tbl};
})();

// ===== 02 · 关系代数实验台 =====
M.safe('d-ra', () => {
 const U = [[1,'张三','北京','是'],[2,'李四','上海','否'],[3,'王五','北京','否'],[4,'赵六','广州','是'],[5,'钱七','上海','是'],[6,'孙八','深圳','否'],[7,'周九','杭州','否']]
  .map(([id, name, city, vip]) => ({id, name, city, vip}));
 const O = [[101,1,120,'PAID'],[102,2,80,'PENDING'],[103,1,300,'PAID'],[104,3,45,'CANCELLED'],[105,4,260,'PAID'],[106,5,90,'PAID'],[107,2,150,'PAID'],[108,6,30,'PENDING'],[109,3,210,'PAID']]
  .map(([oid, user_id, amount, status]) => ({oid, user_id, amount, status}));
 const CONDS = [
  {k: 'c1', t: 'u', lab: "city = '北京'", f: r => r.city === '北京'},
  {k: 'c2', t: 'u', lab: "vip = '是'", f: r => r.vip === '是'},
  {k: 'c3', t: 'o', lab: "status = 'PAID'", f: r => r.status === 'PAID'},
  {k: 'c4', t: 'o', lab: 'amount > 100', f: r => r.amount > 100}
 ];
 const COLS = [
  {k: 'id', t: 'u', lab: 'id', q: 'users.id'},
  {k: 'name', t: 'u', lab: 'name'},
  {k: 'city', t: 'u', lab: 'city'},
  {k: 'vip', t: 'u', lab: 'vip'},
  {k: 'oid', t: 'o', lab: 'orders.id', q: 'orders.id'},
  {k: 'user_id', t: 'o', lab: 'user_id'},
  {k: 'amount', t: 'o', lab: 'amount'},
  {k: 'status', t: 'o', lab: 'status'}
 ];
 const selBox = M.$('ra-sel'), projBox = M.$('ra-proj'), joinEl = M.$('ra-join'), pushBtn = M.$('ra-push'), svg = M.$('ra-tree');
 const DEF_C = ['c1', 'c3'], DEF_P = ['name', 'amount'];
 selBox.insertAdjacentHTML('beforeend', CONDS.map(c => `<label class="chk" data-t="${c.t}"><input type="checkbox" value="${c.k}"${DEF_C.includes(c.k) ? ' checked' : ''}><code>${M.esc(c.lab)}</code></label>`).join(''));
 projBox.insertAdjacentHTML('beforeend', COLS.map(c => `<label class="chk" data-t="${c.t}"><input type="checkbox" value="${c.k}"${DEF_P.includes(c.k) ? ' checked' : ''}><code>${M.esc(c.lab)}</code></label>`).join(''));
 const on = (box, k) => box.querySelector(`input[value="${k}"]`).checked;
 const ctxt = cs => cs.map(c => c.lab).join(' ∧ ');
 const sub = s => `<sub>${M.esc(s)}</sub>`;

 const render = () => {
  const join = joinEl.checked;
  M.qa('#d-ra label[data-t="o"]').forEach(l => { l.classList.toggle('off', !join); l.querySelector('input').disabled = !join; });
  const conds = CONDS.filter(c => (join || c.t === 'u') && on(selBox, c.k));
  const cols = COLS.filter(c => (join || c.t === 'u') && on(projBox, c.k));
  const shown = cols.length ? cols : COLS.filter(c => join || c.t === 'u');
  const canPush = join && conds.length > 0;
  pushBtn.disabled = !canPush;
  const push = canPush && pushBtn.getAttribute('aria-pressed') === 'true';
  const base = join ? U.flatMap(u => O.filter(o => o.user_id === u.id).map(o => ({...u, ...o, _u: u, _o: o}))) : U.map(u => ({...u, _u: u}));
  const out = base.filter(r => conds.every(c => c.f(r)));

  // 源表：留下的行标绿
  const uAlive = new Set(out.map(r => r._u)), oAlive = new Set(out.map(r => r._o));
  M.$('ra-u').innerHTML = M23.tbl(`users · ${U.length} 行`, ['id', 'name', 'city', 'vip'], U.map(u => ({v: [u.id, u.name, u.city, u.vip], cls: uAlive.has(u) ? 'ok' : 'dim'})));
  M.$('ra-o').innerHTML = M23.tbl(`orders · ${O.length} 行${join ? '' : '（未参与）'}`, ['id', 'user_id', 'amount', 'status'], O.map(o => ({v: [o.oid, o.user_id, o.amount, o.status], cls: join ? (oAlive.has(o) ? 'ok' : 'dim') : ''})));
  M.$('ra-ow').classList.toggle('ra-off', !join);

  // 关系代数式
  const cu = conds.filter(c => c.t === 'u'), co = conds.filter(c => c.t === 'o');
  const J = `⋈${sub('id=user_id')}`;
  let inner;
  if (!join) inner = conds.length ? `σ${sub(ctxt(conds))}(users)` : 'users';
  else if (push) {
   const L = cu.length ? `σ${sub(ctxt(cu))}(users)` : 'users';
   const R = co.length ? `σ${sub(ctxt(co))}(orders)` : 'orders';
   inner = `${L} ${J} ${R}`;
  } else inner = conds.length ? `σ${sub(ctxt(conds))}(users ${J} orders)` : `users ${J} orders`;
  M.$('ra-expr').innerHTML = cols.length ? `π${sub(cols.map(c => c.lab).join(','))}(${inner})` : inner;

  // 等价 SQL
  let sql = `SELECT ${cols.length ? cols.map(c => join && c.q ? c.q : c.lab).join(', ') : '*'}\nFROM users`;
  if (join) sql += '\n  JOIN orders ON users.id = orders.user_id';
  if (conds.length) sql += '\nWHERE ' + conds.map(c => c.lab).join('\n  AND ');
  M.$('ra-sql').innerHTML = M.hl(sql + ';');

  // 结果
  const head = shown.map(c => join && c.q ? c.q : c.lab);
  const rows = out.map(r => ({v: shown.map(c => r[c.k])}));
  M.$('ra-res').innerHTML = M23.tbl(`结果 · ${out.length} 行`, head, rows.length ? rows : [{v: ['（空结果）'], cls: 'dim'}]);
  const uniq = new Set(rows.map(r => JSON.stringify(r.v))).size;
  M.$('ra-dup').innerHTML = !cols.length ? '没勾选任何列，相当于 <code>SELECT *</code>，关系代数式里省略 π。'
   : uniq < rows.length ? `SQL 返回 ${rows.length} 行，其中有重复。按关系代数的集合语义，π 会去重，只剩 ${uniq} 行；SQL 要写 <code>SELECT DISTINCT</code> 才一致。` : '';

  // 计划树
  const leafU = {label: 'users', sub: `${U.length} 行`}, leafO = {label: 'orders', sub: `${O.length} 行`};
  let node, pairs = null;
  if (!join) node = conds.length ? {label: 'σ ' + ctxt(conds), sub: `${out.length} 行`, cls: 'k', kids: [leafU]} : leafU;
  else if (push) {
   const uN = U.filter(u => cu.every(c => c.f(u))).length, oN = O.filter(o => co.every(c => c.f(o))).length;
   const L = cu.length ? {label: 'σ ' + ctxt(cu), sub: `${uN} 行`, cls: 'on', kids: [leafU]} : leafU;
   const R = co.length ? {label: 'σ ' + ctxt(co), sub: `${oN} 行`, cls: 'on', kids: [leafO]} : leafO;
   node = {label: '⋈ id = user_id', sub: `${out.length} 行`, cls: 'k', kids: [L, R]};
   pairs = uN * oN;
  } else {
   const Jn = {label: '⋈ id = user_id', sub: `${base.length} 行`, cls: 'k', kids: [leafU, leafO]};
   node = conds.length ? {label: 'σ ' + ctxt(conds), sub: `${out.length} 行`, cls: 'k', kids: [Jn]} : Jn;
   pairs = U.length * O.length;
  }
  if (cols.length) node = {label: 'π ' + cols.map(c => c.lab).join(', '), sub: `${out.length} 行`, cls: 'k', kids: [node]};
  M23.tree(svg, node);
  M.$('ra-k1').textContent = pairs == null ? '未连接' : M.fmt(pairs);
  M.$('ra-k2').textContent = out.length;
  const full = U.length * O.length;
  M.$('ra-pushsay').textContent = !join ? '先勾选连接，才有东西可以「下推」。'
   : !conds.length ? '再勾选至少一个条件。'
   : push ? `过滤提前到连接之前：要比较的行对从 ${full} 降到 ${pairs}，结果完全一样。`
   : '现在先连接再过滤。点一下，把 σ 推到 ⋈ 下面。';
 };
 pushBtn.addEventListener('click', () => { pushBtn.setAttribute('aria-pressed', pushBtn.getAttribute('aria-pressed') !== 'true'); render(); });
 [selBox, projBox].forEach(b => b.addEventListener('change', render));
 joinEl.addEventListener('change', render);
 M.watch(svg, render);
 render();
});

// ===== 02 · 范式与更新异常 =====
M.safe('d-nf', () => {
 const WIDE = [['O1','张三','北京','键盘',199],['O2','张三','北京','鼠标',99],['O3','李四','上海','键盘',199],['O4','张三','北京','显示器',1299],['O5','王五','广州','鼠标',99]];
 const CUS = [['张三','北京'],['李四','上海'],['王五','广州']];
 const PRO = [['键盘',199],['鼠标',99],['显示器',1299]];
 const ORD = WIDE.map(r => [r[0], r[1], r[3]]);
 let mode = 'wide', act = 'none';
 const T = (cap, head, rows, cls = '') => `<div class="scrollx ${cls}"><table class="dtable">${M23.tbl(cap, head, rows)}</table></div>`;
 const SAY = {
  wide: {
   none: ['宽表：一行装下所有信息', '', '读起来很方便，一次查询就拿到订单、客户、商品的全部信息。但张三出现了 3 次，「张三住北京」这个事实也被存了 3 遍；键盘、鼠标的单价各存了 2 遍。点上面三个操作，看看会出什么事。', '-- 宽表：订单、客户、商品挤在一张表里\nSELECT * FROM 订单宽表;'],
   upd: ['更新异常', 'bad', '张三的城市存在 3 行里，这次只改到了 1 行，现在同一个客户既住北京又住上海。要改对，必须找出所有相关的行一起改；漏一行、或者两个请求同时改，就会留下矛盾。', "UPDATE 订单宽表 SET 客户城市 = '上海'\nWHERE 订单号 = 'O1';  -- 只改到了张三的其中一行"],
   del: ['删除异常', 'bad', '王五只有 O5 这一笔订单。删掉订单，「王五住在广州」这条客户信息也跟着消失了，而我们本来只想删一笔订单。', "DELETE FROM 订单宽表 WHERE 订单号 = 'O5';"],
   ins: ['插入异常', 'bad', '赵六刚注册、还没下单。宽表的主键是订单号，没有订单就没有地方记录这个客户：要么插入失败，要么只能塞一行假订单。', "INSERT INTO 订单宽表 (订单号, 客户, 客户城市)\nVALUES (NULL, '赵六', '深圳');\n-- 报错：订单号是主键，不能为空"]
  },
  nf3: {
   none: ['3NF：每个事实只存一次', '', '拆成三张表：客户的城市只在「客户」表，商品的单价只在「商品」表，「订单」表只记谁买了什么。需要宽表那样的结果时，查询时用 JOIN 现拼（见最下面的连接视图）。', '-- 需要宽表视图时，查询时再拼\nSELECT o.订单号, o.客户, c.城市, o.商品, p.单价\nFROM 订单 o\n  JOIN 客户 c ON o.客户 = c.客户\n  JOIN 商品 p ON o.商品 = p.商品;'],
   upd: ['只改一行，处处一致', 'good', '「张三住哪」只存在客户表的一行里。改这一行，所有订单通过 JOIN 看到的都是上海，不可能出现矛盾。', "UPDATE 客户 SET 城市 = '上海'\nWHERE 客户 = '张三';"],
   del: ['删订单不会删掉客户', 'good', '订单 O5 删掉了，但王五仍然在客户表里，「住在广州」的信息完好无损。', "DELETE FROM 订单 WHERE 订单号 = 'O5';"],
   ins: ['没下单也能登记客户', 'good', '赵六直接插进客户表，不需要编一笔假订单。', "INSERT INTO 客户 (客户, 城市)\nVALUES ('赵六', '深圳');"]
  }
 };
 const FD = {
  wide: [['订单号 → 客户、商品', 1, '直接依赖主键'], ['客户 → 客户城市', 0, '传递依赖：订单号 → 客户 → 客户城市'], ['商品 → 单价', 0, '传递依赖：订单号 → 商品 → 单价']],
  nf3: [['客户 → 城市', 1, '客户表里，城市直接依赖主键「客户」'], ['商品 → 单价', 1, '商品表里，单价直接依赖主键「商品」'], ['订单号 → 客户、商品', 1, '订单表里，客户、商品是指向另两张表的外键']]
 };
 const render = () => {
  let html;
  if (mode === 'wide') {
   const rows = WIDE.map(r => ({v: r.slice()}));
   if (act === 'upd') rows.forEach(r => { if (r.v[1] === '张三') { if (r.v[0] === 'O1') { r.v[2] = '上海'; r.cc = ['', '', 'new']; } else r.cc = ['', '', 'hit']; } });
   if (act === 'del') rows[4].cls = 'old';
   if (act === 'ins') rows.push({v: ['NULL', '赵六', '深圳', '—', '—'], cls: 'hit'});
   html = T('订单宽表 · 主键：订单号' + (act === 'ins' ? '（最后一行被拒绝）' : ''), ['订单号', '客户', '客户城市', '商品', '单价'], rows, 'nf-full');
  } else {
   const cus = CUS.map(r => ({v: r.slice()}));
   if (act === 'upd') { cus[0].v[1] = '上海'; cus[0].cc = ['', 'new']; }
   if (act === 'del') cus[2].cls = 'ok';
   if (act === 'ins') cus.push({v: ['赵六', '深圳'], cls: 'new'});
   const ord = ORD.map(r => ({v: r.slice()}));
   if (act === 'del') ord[4].cls = 'old';
   const city = Object.fromEntries(cus.map(r => [r.v[0], r.v[1]])), price = Object.fromEntries(PRO);
   const view = ORD.filter(r => !(act === 'del' && r[0] === 'O5')).map(r => ({v: [r[0], r[1], city[r[1]], r[2], price[r[2]]], cc: act === 'upd' && r[1] === '张三' ? ['', '', 'ok'] : null}));
   html = T('客户 · 主键：客户', ['客户', '城市'], cus) + T('商品 · 主键：商品', ['商品', '单价'], PRO.map(r => ({v: r}))) + T('订单 · 主键：订单号', ['订单号', '客户', '商品'], ord)
    + T('连接视图：查询时用 JOIN 现拼，不另外存储', ['订单号', '客户', '城市', '商品', '单价'], view, 'nf-full');
  }
  M.$('nf-tables').innerHTML = html;
  const [h, v, p, sql] = SAY[mode][act];
  M.$('nf-say').innerHTML = `<p class="sn">${mode === 'wide' ? '宽表' : '3NF 拆分'}</p><h4>${v ? `<span class="verdict ${v}">${v === 'bad' ? '异常' : '正常'}</span> ` : ''}${h}</h4><p>${p}</p>`;
  M.$('nf-sql').innerHTML = M.hl(sql);
  M.$('nf-k1').textContent = mode === 'wide' ? '3 份' : '1 份';
  M.$('nf-k2').textContent = mode === 'wide' ? '1 张' : '3 张';
  M.$('nf-fd').innerHTML = FD[mode].map(([f, ok, why]) => `<li class="${act !== 'none' && /^客户 →/.test(f) ? 'on' : ''}"><code>${f}</code><span class="${ok ? 'v' : 'x'}">${ok ? '✓ 符合' : '✗ 违反 3NF'}</span><small>${why}</small></li>`).join('');
  M.qa('#nf-acts button[data-a]').forEach(b => { if (b.dataset.a !== 'none') b.setAttribute('aria-pressed', b.dataset.a === act); });
 };
 M.seg('nf-mode', d => { mode = d.m; render(); });
 M.$('nf-acts').addEventListener('click', e => { const b = e.target.closest('button[data-a]'); if (!b) return; act = b.dataset.a; render(); });
 render();
});

// ===== 02 · 同一份数据，四种模型 =====
M.safe('d-models', () => {
 const QN = ['读一个用户的主页', '找朋友的朋友', '按 session 取登录态', '统计各城市用户数'];
 const MN = ['关系型', '文档型', '键值型', '图'];
 const RN = {3: '自然', 2: '可行', 1: '别扭'};
 const ANS = ['张三 · 北京 · 2 篇帖子', '王五、赵六（都经由李四认识）', 'u1（张三），30 分钟后过期', '北京 2 · 上海 1 · 广州 1'];
 // R[模型][查询] = [评分, 理由, 代码]
 const R = [
  [[2, '要 JOIN 两张表才能拼出主页；数据分散存放，但每份只存一次。', "SELECT u.name, u.city, p.text\nFROM users u\n  LEFT JOIN posts p ON p.user_id = u.id\nWHERE u.id = 'u1';"],
   [2, 'friends 表自连接两次就能做；跳数一多，JOIN 层数和中间结果会迅速膨胀。', "-- friends 表里每段友谊存两个方向\nSELECT DISTINCT f2.b\nFROM friends f1\n  JOIN friends f2 ON f2.a = f1.b\nWHERE f1.a = 'u1'\n  AND f2.b <> 'u1'\n  AND f2.b NOT IN (SELECT b FROM friends WHERE a = 'u1');"],
   [2, '主键查找很快；但高频、短命、要自动过期的数据放在关系库里偏重。', "SELECT user_id FROM sessions\nWHERE token = 'ab12' AND expires > now();"],
   [3, 'GROUP BY 聚合正是关系模型和 SQL 的强项，任意维度都能现场统计。', 'SELECT city, COUNT(*)\nFROM users\nGROUP BY city;']],
  [[3, '一个文档就是一整页主页：一次读取，数据在磁盘上也挨在一起。', 'db.users.findOne({ _id: "u1" })\n// 主页需要的资料、好友、帖子都在这一个文档里'],
   [1, 'friends 只存了 id，多跳要在应用里反复查询；$graphLookup 能做，但不是文档模型的长项。', 'const me = db.users.findOne({ _id: "u1" })\nconst fs = db.users.find({ _id: { $in: me.friends } })\n// 合并 fs 里每个人的 friends，\n// 再去掉自己和直接好友：在应用代码里做'],
   [2, '按 _id 取文档很直接，配合 TTL 索引也能自动过期。', 'db.sessions.findOne({ _id: "ab12" })\n// 给 expireAt 建 TTL 索引，过期文档自动删除'],
   [2, '聚合管道能做，但跨文档统计不如 SQL 直接，也更容易写错。', 'db.users.aggregate([\n  { $group: { _id: "$city", n: { $sum: 1 } } }\n])']],
  [[2, '按 key 取值极快，前提是事先按页面需要把数据拼好存进去。', 'GET user:u1\nLRANGE user:u1:posts 0 -1\n# 两次按 key 读取；也可以把整页预先拼好存成一个值'],
   [1, '只能按 key 访问，多跳关系要在应用层多轮往返、自己拼。', 'SMEMBERS user:u1:friends         # → u2\nSUNIONSTORE tmp user:u2:friends  # → u1 u3 u4\nSREM tmp u1\nSDIFF tmp user:u1:friends        # → u3 u4\n# 每多一跳，就多几轮往返和应用逻辑'],
   [3, '一个 key、一个值、一个过期时间，正是键值存储（如 Redis）的主场。', 'GET session:ab12\n# 写入时：SET session:ab12 u1 EX 1800\n# 到期自动删除，内存读取，亚毫秒级'],
   [1, '不能按值查询：要么扫描全部 key，要么写入时自己维护计数器。', '# 没有「按值查询」，只能扫描全部 user:* 键\nSCAN 0 MATCH user:u? COUNT 100\n# 或者写入时自己维护计数器：\nINCR city:北京:count']],
  [[2, '从用户节点沿 POSTED 边走一步即可，但单跳查询体现不出图的优势。', "MATCH (u:User {id: 'u1'})\nOPTIONAL MATCH (u)-[:POSTED]->(p:Post)\nRETURN u.name, u.city, collect(p.text)"],
   [3, '关系本身就是存储结构：沿 FRIEND 边走两跳，代价主要取决于路过的节点，而不是全表有多大。', "MATCH (me:User {id: 'u1'})-[:FRIEND]-()-[:FRIEND]-(fof)\nWHERE fof <> me AND NOT (me)-[:FRIEND]-(fof)\nRETURN DISTINCT fof.name"],
   [1, '登录态没有任何关系可遍历，用图数据库是大材小用。', "// 登录态只是孤零零的一对 key-value\nMATCH (s:Session {token: 'ab12'})\nRETURN s.uid\n// 能存，但完全用不上图的能力"],
   [2, '能统计，但扫描全部节点做聚合不是图数据库的专长。', 'MATCH (u:User)\nRETURN u.city, count(*)']]
 ];
 // 关系型：每个查询碰到哪些行
 const REL = {
  users: {head: ['id', 'name', 'city'], rows: [['u1','张三','北京'],['u2','李四','上海'],['u3','王五','北京'],['u4','赵六','广州']]},
  posts: {head: ['id', 'user_id', 'text'], rows: [['p1','u1','今天学了 B+Tree'],['p2','u1','MVCC 真巧妙'],['p3','u2','周末去爬山']]},
  friends: {head: ['a', 'b'], rows: [['u1','u2'],['u2','u1'],['u2','u3'],['u3','u2'],['u2','u4'],['u4','u2'],['u3','u4'],['u4','u3']]},
  sessions: {head: ['token', 'user_id', 'expires'], rows: [['ab12','u1','10:30']]}
 };
 const RELHOT = [{users: [0], posts: [0, 1]}, {friends: [0, 1, 2, 4], users: [2, 3]}, {sessions: [0]}, {users: [0, 1, 2, 3]}];
 const DOC = [
  ['// users 集合：一个用户一个文档', []],
  ['{ _id: "u1", name: "张三", city: "北京",', [0, 3]],
  ['  friends: ["u2"],', [0, 1]],
  ['  posts: [ { text: "今天学了 B+Tree" },', [0]],
  ['           { text: "MVCC 真巧妙" } ] }', [0]],
  ['{ _id: "u2", name: "李四", city: "上海",', [3]],
  ['  friends: ["u1", "u3", "u4"],', [1]],
  ['  posts: [ { text: "周末去爬山" } ] }', []],
  ['{ _id: "u3", name: "王五", city: "北京",', [1, 3]],
  ['  friends: ["u2", "u4"] }', []],
  ['{ _id: "u4", name: "赵六", city: "广州",', [1, 3]],
  ['  friends: ["u2", "u3"] }', []],
  ['', []],
  ['// sessions 集合', []],
  ['{ _id: "ab12", uid: "u1",', [2]],
  ['  expireAt: "10:30" }', [2]]
 ];
 const KV = [
  ['user:u1', '{"name":"张三","city":"北京"}', [0, 3]],
  ['user:u1:posts', '["今天学了 B+Tree","MVCC 真巧妙"]', [0]],
  ['user:u1:friends', '{u2}', [1]],
  ['user:u2', '{"name":"李四","city":"上海"}', [3]],
  ['user:u2:posts', '["周末去爬山"]', []],
  ['user:u2:friends', '{u1, u3, u4}', [1]],
  ['user:u3', '{"name":"王五","city":"北京"}', [1, 3]],
  ['user:u3:friends', '{u2, u4}', []],
  ['user:u4', '{"name":"赵六","city":"广州"}', [1, 3]],
  ['user:u4:friends', '{u2, u3}', []],
  ['session:ab12', '"u1"（TTL 1800 秒）', [2]]
 ];
 const NODES = {u1: ['张三', '北京', .18, .3, 'u'], u2: ['李四', '上海', .5, .2, 'u'], u3: ['王五', '北京', .84, .14, 'u'], u4: ['赵六', '广州', .8, .66, 'u'], p1: ['帖子1', '', .06, .86, 'p'], p2: ['帖子2', '', .3, .9, 'p'], p3: ['帖子3', '', .52, .76, 'p']};
 const EDGES = [['u1','u2','FRIEND'],['u2','u3','FRIEND'],['u2','u4','FRIEND'],['u3','u4','FRIEND'],['u1','p1','POSTED'],['u1','p2','POSTED'],['u2','p3','POSTED']];
 const GHOT = [{n: ['u1','p1','p2'], e: [4, 5]}, {n: ['u1','u2','u3','u4'], e: [0, 1, 2]}, {n: [], e: []}, {n: ['u1','u2','u3','u4'], e: []}];
 let q = 0, m = 0;
 const gsvg = M.S('svg', {role: 'img', 'aria-label': '属性图：用户节点、帖子节点，以及 FRIEND 与 POSTED 两种边'});
 const drawGraph = () => {
  if (!gsvg.isConnected) return;
  const [w, H] = M.svgSize(gsvg, 260);
  gsvg.innerHTML = '';
  const X = x => 36 + x * (w - 72), Y = y => 28 + y * (H - 60);
  const hot = GHOT[q], dimAll = q === 2;
  EDGES.forEach(([a, b, t], i) => {
   const A = NODES[a], B = NODES[b], on = hot.e.includes(i);
   const x1 = X(A[2]), y1 = Y(A[3]), x2 = X(B[2]), y2 = Y(B[3]);
   const st = on ? ' on' : (dimAll || hot.n.length ? ' dim' : '');
   M.S('line', {x1, y1, x2, y2, class: 'mo-ed' + (t === 'POSTED' ? ' post' : '') + st}, gsvg);
   M.S('text', {x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 4, 'text-anchor': 'middle', class: 'mo-el' + st, text: t}, gsvg);
  });
  Object.entries(NODES).forEach(([id, [name, city, x, y, kind]]) => {
   const on = hot.n.includes(id), g = M.S('g', {class: 'mo-nd ' + kind + (on ? ' on' : (dimAll || hot.n.length ? ' dim' : ''))}, gsvg);
   const cx = X(x), cy = Y(y);
   if (kind === 'u') {
    M.S('circle', {cx, cy, r: 22}, g);
    M.S('text', {x: cx, y: cy - 1, 'text-anchor': 'middle', text: name}, g);
    M.S('text', {x: cx, y: cy + 13, 'text-anchor': 'middle', class: 'c', text: city}, g);
   } else {
    M.S('rect', {x: cx - 26, y: cy - 12, width: 52, height: 24, rx: 3}, g);
    M.S('text', {x: cx, y: cy + 4.5, 'text-anchor': 'middle', text: name}, g);
   }
  });
  if (dimAll) M.S('text', {x: w / 2, y: H - 6, 'text-anchor': 'middle', class: 'mo-gn', text: '图里没有「登录态」：它和谁都没有关系'}, gsvg);
 };
 const rep = M.$('mo-rep'), code = M.$('mo-code');
 const render = () => {
  if (m === 0) rep.innerHTML = `<div class="mo-rel">${Object.entries(REL).map(([name, t]) => `<div class="scrollx"><table class="dtable">${M23.tbl(name, t.head, t.rows.map((r, i) => ({v: r, cls: (RELHOT[q][name] || []).includes(i) ? 'hit' : ''})))}</table></div>`).join('')}</div>`;
  else if (m === 1) rep.innerHTML = `<pre class="mo-json">${DOC.map(([l, qs]) => `<span class="${qs.includes(q) ? 'on' : ''}">${M.esc(l) || ' '}</span>`).join('')}</pre>`;
  else if (m === 2) rep.innerHTML = `<div class="scrollx"><table class="dtable mo-kv"><caption>键 → 值${q === 3 ? '（只能逐个扫描）' : ''}</caption><thead><tr><th>key</th><th>value</th></tr></thead><tbody>${KV.map(([k, v, qs]) => `<tr class="${qs.includes(q) ? 'hit' : ''}"><td>${M.esc(k)}</td><td>${M.esc(v)}</td></tr>`).join('')}</tbody></table></div>`;
  else { rep.innerHTML = '<div class="fig mo-g"></div>'; rep.firstChild.appendChild(gsvg); drawGraph(); }
  const [r, why, c] = R[m][q];
  M.$('mo-say').innerHTML = `<p class="sn">${MN[m]} × ${QN[q]}</p><h4><span class="mo-rt r${r}">${RN[r]}</span> ${MN[m]}模型</h4><p>${why}</p>`;
  if (m === 0) { code.className = 'sql'; code.innerHTML = M.hl(c); } else { code.className = 'codebox'; code.textContent = c; }
  M.$('mo-ans').innerHTML = `<b>结果：</b>${ANS[q]}`;
  M.qa('#mo-mx button').forEach(b => b.classList.toggle('sel', +b.dataset.m === m && +b.dataset.q === q));
  M.qa('#mo-q button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.q === q));
  M.qa('#mo-m button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === m));
 };
 const mx = M.$('mo-mx');
 mx.innerHTML = `<thead><tr><th>查询 ＼ 模型</th>${MN.map(n => `<th>${n}</th>`).join('')}</tr></thead><tbody>${QN.map((qn, qi) => `<tr><td>${qn}</td>${MN.map((_, mi) => `<td><button type="button" class="r${R[mi][qi][0]}" data-m="${mi}" data-q="${qi}" aria-label="${MN[mi]} × ${qn}：${RN[R[mi][qi][0]]}">${RN[R[mi][qi][0]]}</button></td>`).join('')}</tr>`).join('')}</tbody>`;
 mx.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; m = +b.dataset.m; q = +b.dataset.q; render(); });
 M.seg('mo-q', d => { q = +d.q; render(); });
 M.seg('mo-m', d => { m = +d.m; render(); });
 M.watch(gsvg, drawGraph);
 render();
});

// ===== 03 · 一条 SQL 的旅程 =====
M.safe('d-journey', () => {
 const SQLS = {
  none: "SELECT * FROM orders WHERE user_id = 10001 AND status = 'PAID';",
  kw: "SELECT * FROM orders WHER user_id = 10001 AND status = 'PAID';",
  col: "SELECT * FROM orders WHERE user_id = 10001 AND stauts = 'PAID';",
  priv: "SELECT * FROM orders WHERE user_id = 10001 AND status = 'PAID';"
 };
 const FAIL = {none: null, kw: 2, col: 3, priv: 3};
 const HINT = {
  none: '笔记 4.3 的例子：查用户 10001 已支付的订单。假设 orders 有 100 万行，在 user_id 和 status 上各有一个索引（示意）。',
  kw: '注入：把 WHERE 拼成了 WHER。它会在第 3 步「语法分析」被拦下，后面的步骤都不会执行。',
  col: '注入：把 status 写成了 stauts。语法没错，它会在第 4 步「语义检查」被拦下。',
  priv: '注入：以实习生账号 intern 登录，它没有 orders 表的 SELECT 权限。会在读取任何数据之前被拦下。'
 };
 const STAGES = [['连接与会话', '连接层'], ['词法分析', '解析器'], ['语法分析', '解析器'], ['语义检查', '分析器'], ['逻辑计划与改写', '优化器'], ['代价优化', '优化器'], ['执行', '执行器'], ['缓冲池与存储引擎', '存储引擎'], ['返回结果', '连接层']];
 // 示意数据：user_id = 10001 的 20 笔订单
 const STS = ['PAID','PAID','PENDING','PAID','CANCELLED','PAID','PAID','PENDING','PAID','PAID','PENDING','PAID','CANCELLED','PAID','PAID','PENDING','PAID','PAID','CANCELLED','PENDING'];
 const rnd = M.rng(7);
 const ROWS = STS.map((s, i) => ({id: 50211 + i * 137 + Math.floor(rnd() * 90), amount: Math.round(20 + rnd() * 480), status: s, at: `2026-11-${String(2 + i).padStart(2, '0')}`}));
 const PAID = ROWS.filter(r => r.status === 'PAID');
 let err = 'none';
 const failAt = () => FAIL[err];
 const total = () => failAt() == null ? STAGES.length : failAt() + 1;
 const sqlBox = M.$('jy-sql'), pipe = M.$('jy-pipe'), det = M.$('jy-detail');
 // 三棵树的 SVG 常驻，切换步骤时挪进详情区
 const mk = label => M.S('svg', {role: 'img', 'aria-label': label});
 const astSvg = mk('抽象语法树'), logSvg = mk('逻辑计划树'), phySvg = mk('物理执行计划树');
 const AST = () => ({label: 'SelectStmt', cls: 'k', kids: [
  {label: 'targetList', cls: 'k', kids: [{label: '*'}]},
  {label: 'fromClause', cls: 'k', kids: [{label: 'orders'}]},
  {label: 'whereClause', cls: 'k', kids: [{label: 'AND', cls: 'k', kids: [
   {label: '=', cls: 'k', kids: [{label: 'user_id'}, {label: '10001'}]},
   {label: '=', cls: 'k', kids: [{label: err === 'col' ? 'stauts' : 'status', cls: err === 'col' ? 'on' : ''}, {label: "'PAID'"}]}
  ]}]}
 ]});
 const LOG = () => ({label: 'Project', sub: '输出 *（5 列）', cls: 'k', kids: [{label: 'Filter', sub: "user_id = 10001 AND status = 'PAID'", cls: 'k', kids: [{label: 'Scan', sub: 'orders（访问方式待定）'}]}]});
 const PHY = () => ({label: 'Project', sub: '输出 12 行', cls: 'k', kids: [{label: 'Filter', sub: "status = 'PAID' · 放行 12/20", cls: 'k', kids: [{label: 'IndexScan', sub: 'idx_user_id · user_id = 10001 · 20 行', cls: 'on'}]}]});
 const trees = {ast: [astSvg, AST], log: [logSvg, LOG], phy: [phySvg, PHY]};
 Object.values(trees).forEach(([s, f]) => M.watch(s, () => { if (s.isConnected) M23.tree(s, f()); }));
 const mount = (key) => { const box = det.querySelector(`[data-tree="${key}"]`); if (!box) return; const [s, f] = trees[key]; box.appendChild(s); M23.tree(s, f()); };
 const errBox = (lines) => `<pre class="jy-errbox">${M.esc(lines)}</pre>`;
 const TOK = () => {
  const t = [['SELECT','k'],['*','o'],['FROM','k'],['orders','i'],['WHERE','k'],['user_id','i'],['=','o'],['10001','n'],['AND','k'],['status','i'],['=','o'],["'PAID'",'s'],[';','o']];
  if (err === 'kw') t[4] = ['WHER', 'i', 'w'];
  if (err === 'col') t[9] = ['stauts', 'i', 'w'];
  return t;
 };
 const KIND = {k: '关键字', i: '标识符', n: '数字', s: '字符串', o: '符号'};
 const user = () => err === 'priv' ? 'intern' : 'app_rw';
 const bar = (name, cost, max, pick, note) => `<div class="jy-bar${pick ? ' pick' : ''}"><span>${name}</span><i style="width:${(Math.log10(cost) / Math.log10(max) * 100).toFixed(1)}%"></i><b>${M.fmt(cost)}</b><small>${note}</small></div>`;

 const BODY = [
  // 0 连接与会话
  () => `<p>应用从<span class="t" data-k="connpool">连接池</span>借出一条现成的连接，省掉 TCP 握手、TLS 和身份认证。数据库为每个连接维护一个会话（MySQL 通常是每连接一个线程，PostgreSQL 是每连接一个后端进程），记住是谁、在哪个库、事务处于什么状态。</p>
   <table class="tbl"><tbody>
    <tr><td>登录用户</td><td><code>${user()}</code></td></tr>
    <tr><td>当前数据库</td><td><code>shop</code></td></tr>
    <tr><td>客户端</td><td><code>10.0.3.17:52144</code>（示意）</td></tr>
    <tr><td>自动提交</td><td>开启：这条 SELECT 自成一个事务</td></tr>
    <tr><td>隔离级别</td><td>数据库默认值（见 05）</td></tr>
   </tbody></table>
   <p class="small">连接很贵，所以应用用连接池复用；连接数太多时，数据库会被线程或进程切换拖慢。</p>`,
  // 1 词法分析
  () => `<p><span class="t" data-k="lexer">词法分析器</span>从左到右扫描字符，切出 13 个记号（token），并标出类别。它只认字符模式：SELECT 是关键字，10001 是数字，'PAID' 是字符串。</p>
   <div class="jy-toks">${TOK().map(([s, k, w]) => `<span class="jy-tok ${k}${w ? ' w' : ''}">${M.esc(s)}<i>${KIND[k]}</i></span>`).join('')}</div>
   ${err === 'kw' ? '<p class="small" style="margin-top:10px">注意 <b>WHER</b> 不是关键字，词法分析器把它当成了普通标识符，照样放行：这一层还发现不了拼写错误。</p>' : ''}
   ${err === 'col' ? '<p class="small" style="margin-top:10px"><b>stauts</b> 也只是一个合法的标识符。词法分析器不知道表里有哪些列。</p>' : ''}`,
  // 2 语法分析
  () => err === 'kw'
   ? `<p>解析器读到 <code>FROM orders WHER</code> 时，把 WHER 当成了表的别名（相当于 <code>orders AS WHER</code>，这是合法写法）。接着遇到 <code>user_id</code>：按语法规则，别名后面不能直接跟一个标识符，解析失败。</p>
     ${errBox('ERROR:  syntax error at or near "user_id"\nLINE 1: SELECT * FROM orders WHER user_id = 10001 ...\n                                  ^')}
     <p class="small">报错位置指向 user_id，而不是真正拼错的 WHER。语法错误的提示有时「指错地方」，原因就在这里。</p>`
   : `<p>解析器（Parser）按 SQL 的语法规则把记号组装成<span class="t" data-k="ast">抽象语法树</span>：SELECT 列表、FROM 子句、WHERE 条件各占一个分支，AND 把两个比较连起来。</p>
     <div class="fig" data-tree="ast"></div>
     ${err === 'col' ? '<p class="small">语法完全正确。解析器只检查「句子结构」，不关心 stauts 这一列存不存在。</p>' : ''}`,
  // 3 语义检查
  () => {
   const items = [
    ['表 <code>orders</code> 存在：shop.public.orders', 1],
    ['列 <code>user_id</code> 存在，类型 BIGINT', 1],
    err === 'col' ? ['列 <code>stauts</code> 不存在', 0] : ['列 <code>status</code> 存在，类型 VARCHAR(16)', 1],
    ["类型检查：user_id(BIGINT) = 10001(整数)，status(VARCHAR) = 'PAID'(字符串)", 1],
    err === 'priv' ? ['权限：<code>intern</code> 对 orders 没有 SELECT 权限', 0] : [`权限：<code>${user()}</code> 对 orders 有 SELECT 权限`, 1],
    ['展开 * → id, user_id, amount, status, created_at', 1]
   ];
   const cut = items.findIndex(x => !x[1]);
   const shown = cut < 0 ? items : items.slice(0, cut + 1);
   return `<p>语法树只说明「句子通顺」。分析器还要查<span class="t" data-k="catalog">系统目录</span>：表和列在不在、类型能不能比较、当前用户有没有权限，再把 * 展开成具体的列。</p>
    <ul class="jy-chk">${shown.map(([t, ok]) => `<li class="${ok ? '' : 'x'}">${t}</li>`).join('')}${cut >= 0 ? items.slice(cut + 1).map(([t]) => `<li class="skip">${t}</li>`).join('') : ''}</ul>
    ${err === 'col' ? errBox('PostgreSQL：ERROR:  column "stauts" does not exist\n            HINT:  Perhaps you meant to reference the column "orders.status".\nMySQL：     ERROR 1054 (42S22): Unknown column \'stauts\' in \'where clause\'') : ''}
    ${err === 'priv' ? errBox("PostgreSQL：ERROR:  permission denied for table orders\nMySQL：     ERROR 1142 (42000): SELECT command denied to user 'intern'@'%' for table 'orders'") + '<p class="small">权限检查的具体时机因数据库而异（PostgreSQL 实际在执行器启动时检查表权限），但都发生在读取任何数据之前。</p>' : ''}`;
  },
  // 4 逻辑计划与改写
  () => `<p>分析后的查询被转换成一棵逻辑计划树：从 orders 取行 → 按条件过滤 → 输出所有列。这一步只决定「做哪些运算」，还没决定「怎么做」：走哪个索引、用哪种算法。</p>
   <div class="fig" data-tree="log"></div>
   <ul class="jy-ul">
    <li>把 WHERE 拆成两个合取条件 <code>user_id = 10001</code>、<code>status = 'PAID'</code>，分别看能不能用上索引。</li>
    <li>常量折叠、去掉恒真条件、子查询展开等改写都在这一层做（本例没有可改写的部分）。</li>
    <li>任何改写都必须保证结果不变，依据就是关系代数的等价规则（见 02 的谓词下推）。</li>
   </ul>`,
  // 5 代价优化
  () => `<p>优化器从系统目录读出<span class="t" data-k="stats">统计信息</span>，估算每种执行方式的代价，挑最便宜的。统计信息：orders 约 100 万行、1 万个数据页；user_id 约 5 万个不同值，估计命中 <b>20 行</b>；status = 'PAID' 约占 60%，估计命中 <b>60 万行</b>。</p>
   <div class="jy-bars">
    ${bar('全表扫描', 22500, 2400000, false, '顺序读 1 万页 ×1 + 逐行判断的 CPU')}
    ${bar('idx_user_id', 92, 2400000, true, '索引 3 层 ×4 + 回表 20 行 ×4')}
    ${bar('idx_status', 2400000, 2400000, false, '回表 60 万行 ×4，比全表扫描还贵')}
   </div>
   <p class="small">代价单位：顺序读一页 = 1，随机读一页 = 4；条长按对数刻度（示意）。</p>
   <p>选中 <b>idx_user_id</b>：先用索引找到 20 行，再在这些行上判断 status。status 上虽然也有索引，但 PAID 太常见，走它反而更慢。下一个演示可以拖动看这个交叉点。</p>`,
  // 6 执行
  () => {
   let pass = 0;
   const lines = ROWS.slice(0, 8).map((r, i) => {
    const ok = r.status === 'PAID'; if (ok) pass++;
    return `<li class="${ok ? 'good' : 'bad'}"><b>#${i + 1}</b><span>IndexScan → 订单 ${r.id} · ${r.status} → ${ok ? `Filter 放行 → Project 输出第 ${pass} 行` : 'Filter 丢弃，继续向下要一行'}</span></li>`;
   }).join('');
   return `<p>执行器按物理计划搭好算子树，用 <span class="t" data-k="volcano">Volcano 模型</span>运行：最上层的 Project 调用 Filter.next() 要一行，Filter 再调用 IndexScan.next()；不满足条件的行被 Filter 丢掉，它就接着往下要。</p>
    <div class="fig" data-tree="phy"></div>
    <ul class="log" style="margin-top:8px">${lines}<li><b>…</b><span>IndexScan 一共返回 20 行，第 21 次调用返回「没有了」（EOF），整条流水线结束。</span></li></ul>
    <div class="ro" style="margin-top:10px"><div class="k"><b>20</b><span>IndexScan 取出</span></div><div class="k hot"><b>8</b><span>Filter 丢弃</span></div><div class="k ok"><b>12</b><span>最终输出</span></div></div>`;
  },
  // 7 缓冲池与存储引擎
  () => {
   const miss = new Set([3, 8, 12, 15]);
   const pages = ['根', '枝', '叶'].map(n => `<span class="ix" title="索引页：${n}节点，命中">${n}</span>`).join('') +
    Array.from({length: 17}, (_, i) => `<span class="${miss.has(i) ? 'miss' : ''}" title="数据页 D${i + 1}：${miss.has(i) ? '未命中，读磁盘' : '命中'}">D${i + 1}</span>`).join('');
   return `<p>IndexScan 每要一行，都要先拿到它所在的数据页。存储引擎先在 <span class="t" data-k="bufferpool">Buffer Pool</span> 里找，命中就直接读内存；没命中才去磁盘读一整<span class="t" data-k="page">页</span>（不是一行）进来。InnoDB 叫 Buffer Pool，PostgreSQL 叫 shared buffers，并且还依赖操作系统的页缓存。</p>
    <div class="jy-pages" role="img" aria-label="20 个页的访问：16 个命中、4 个未命中">${pages}</div>
    <div class="legend" style="margin-top:0"><span><i class="sq" style="background:var(--gs)"></i>命中缓冲池</span><span><i class="sq" style="background:var(--rs)"></i>未命中，读磁盘</span><span>根/枝/叶 = B+Tree 索引页，D = 数据页</span></div>
    <div class="ro" style="margin-top:10px"><div class="k"><b>20</b><span>访问的页</span></div><div class="k ok"><b>16</b><span>命中（80%）</span></div><div class="k hot"><b>4</b><span>读磁盘</span></div><div class="k"><b>≈ 0.4 ms</b><span>其中几乎全花在 4 次磁盘读</span></div></div>
    <p class="small">20 行分散在 17 个数据页里（有几行恰好挨在同一页）。内存读一页约 0.1 µs，SSD 随机读一页约 100 µs（示意）。如果这些页都不在缓存里（比如刚重启），就要 20 次磁盘读：这就是「冷启动」和「缓存预热」问题。读到行之后，存储引擎还要按 <span class="t" data-k="mvcc">MVCC</span> 规则判断这个版本对当前事务是否可见（见 05）。</p>`;
  },
  // 8 返回结果
  () => `<p>结果按数据库的网络协议逐行编码，发回客户端（大结果集会分批发送）；连接随后归还连接池。</p>
   <div class="scrollx"><table class="dtable">${M23.tbl('结果集（前 5 行）', ['id', 'user_id', 'amount', 'status', 'created_at'], PAID.slice(0, 5).map(r => ({v: [r.id, 10001, r.amount, r.status, r.at]})))}</table></div>
   <pre class="codebox" style="margin-top:8px">12 rows in set（约 0.4 毫秒，示意）</pre>
   <p class="small">回顾：连接层 → 解析器 → 分析器 → 优化器 → 执行器 → 存储引擎 → 连接层。每一层只做自己的事，这正是 DBMS 能把「SQL 怎么写」和「数据怎么存」分开的原因。</p>`
 ];

 const render = i => {
  const f = failAt(), n = total();
  pipe.innerHTML = STAGES.map(([name, layer], j) => {
   const cls = j >= n ? 'skip' : j === i ? (j === f ? 'on fail' : 'on') : j < i ? 'done' : '';
   return `<li class="${cls}" data-j="${j}"${j >= n ? ' aria-disabled="true"' : ''}><b>${j + 1}</b><span>${name}</span><small>${layer}</small></li>`;
  }).join('');
  const [name, layer] = STAGES[i];
  const fail = i === f;
  det.innerHTML = `<p class="sn">第 ${i + 1} / ${STAGES.length} 步 · ${layer}</p><h4>${fail ? '<span class="verdict bad">在这里被拦下</span> ' : ''}${name}</h4>${BODY[i]()}`;
  ['ast', 'log', 'phy'].forEach(mount);
 };
 const st = M.stepper('jy', total, render, {ms: 2200});
 pipe.addEventListener('click', e => { const li = e.target.closest('li[data-j]'); if (!li || li.classList.contains('skip')) return; st.stop(); st.go(+li.dataset.j); });
 const setSql = () => {
  let h = M.hl(SQLS[err]);
  if (err === 'kw') h = h.replace(/\bWHER\b/, '<mark>WHER</mark>');
  if (err === 'col') h = h.replace(/\bstauts\b/, '<mark>stauts</mark>');
  sqlBox.innerHTML = (err === 'priv' ? '<span class="cm">-- 当前用户：intern</span>\n' : '') + h;
  M.$('jy-hint').textContent = HINT[err];
 };
 M.seg('jy-err', d => { err = d.e; setSql(); st.stop(); st.go(Math.min(st.i, total() - 1)); });
 setSql();
 st.go(0);
});

// ===== 03 · 优化器的选择：索引扫描 vs 全表扫描 =====
M.safe('d-cost', () => {
 const svg = M.$('cs-svg');
 let fac = 1;
 // 示意代价模型：顺序页 1、随机页 4、每行 CPU 0.01、每次条件判断 0.0025、每个索引项 0.005
 const model = (N, s, rpp, cl) => {
  const P = Math.ceil(N / rpp);
  const seq = P + N * 0.01 + N * 0.0025;
  const k = Math.max(1, N * s);
  const h = Math.max(1, Math.ceil(Math.log(N) / Math.log(300)));
  const leaf = Math.ceil(k / 300);
  const heap = cl ? 4 + Math.max(0, Math.ceil(k / rpp) - 1) : k * 4;
  const idx = h * 4 + leaf + heap + k * 0.015;
  return {seq, idx, k, P, h};
 };
 const fmtC = c => c >= 1e8 ? +(c / 1e8).toFixed(1) + ' 亿' : c >= 1e4 ? M.fmt(c / 1e4, c < 1e5 ? 1 : 0) + ' 万' : M.fmt(c, c < 10 ? 1 : 0);
 const fmtR = n => n >= 1e8 ? +(n / 1e8).toFixed(2) + ' 亿' : n >= 1e4 ? M.fmt(n / 1e4, n < 1e5 ? 1 : 0) + ' 万' : M.fmt(Math.round(n));
 const pctT = s => { const p = s * 100; return (p >= 10 ? p.toFixed(0) : p >= 1 ? p.toFixed(1) : p >= .1 ? p.toFixed(2) : p >= .01 ? p.toFixed(3) : p.toPrecision(2)) + '%'; };
 const get = () => ({N: 10 ** +M.$('cs-n').value, ls: +M.$('cs-s').value, rpp: +M.$('cs-r').value, cl: M.$('cs-cl').checked});
 const cross = (N, rpp, cl) => {
  const g = ls => { const c = model(N, 10 ** ls, rpp, cl); return c.idx - c.seq; };
  let a = -6, b = 0;
  if (g(a) > 0 || g(b) < 0) return null;
  for (let i = 0; i < 50; i++) { const mid = (a + b) / 2; if (g(mid) > 0) b = mid; else a = mid; }
  return (a + b) / 2;
 };
 const draw = () => {
  const {N, ls, rpp, cl} = get();
  const [w, H] = M.svgSize(svg, ww => M.clamp(ww * .62, 240, 330));
  svg.innerHTML = '';
  const L = 54, Rm = 12, T = 18, B = 36;
  const xs = M.lin(-4, 0, L, w - Rm);
  const pts = [];
  for (let i = 0; i <= 80; i++) { const x = -4 + i / 20, c = model(N, 10 ** x, rpp, cl); pts.push([x, c.idx, c.seq]); }
  const all = pts.flatMap(p => [p[1], p[2]]);
  const y0 = Math.floor(Math.log10(Math.min(...all))), y1 = Math.ceil(Math.log10(Math.max(...all)));
  const ys = M.lin(y0, y1, H - B, T);
  const step = y1 - y0 > 6 ? 2 : 1;
  for (let e = y0; e <= y1; e++) {
   M.S('line', {x1: L, x2: w - Rm, y1: ys(e), y2: ys(e), class: 'cs-grid'}, svg);
   if ((e - y0) % step === 0) M.S('text', {x: L - 6, y: ys(e) + 4, 'text-anchor': 'end', class: 'cs-t', text: fmtC(10 ** e)}, svg);
  }
  for (let e = -4; e <= 0; e++) {
   M.S('line', {x1: xs(e), x2: xs(e), y1: T, y2: H - B, class: 'cs-grid'}, svg);
   M.S('text', {x: xs(e), y: H - B + 15, 'text-anchor': e === 0 ? 'end' : e === -4 ? 'start' : 'middle', class: 'cs-t', text: pctT(10 ** e)}, svg);
  }
  M.S('text', {x: (L + w - Rm) / 2, y: H - 4, 'text-anchor': 'middle', class: 'cs-t', text: '选择率（对数刻度）'}, svg);
  M.S('text', {x: 4, y: 11, class: 'cs-t', text: '估算代价（对数刻度）'}, svg);
  M.S('path', {d: M.poly(pts.map(p => [xs(p[0]), ys(Math.log10(p[2]))])), class: 'cs-seq'}, svg);
  M.S('path', {d: M.poly(pts.map(p => [xs(p[0]), ys(Math.log10(p[1]))])), class: 'cs-idx'}, svg);
  const cx = cross(N, rpp, cl);
  if (cx != null && cx >= -4) {
   M.S('line', {x1: xs(cx), x2: xs(cx), y1: T, y2: H - B, class: 'cs-x'}, svg);
   M.S('text', {x: xs(cx) + (cx > -1 ? -4 : 4), y: H - B - 6, 'text-anchor': cx > -1 ? 'end' : 'start', class: 'cs-lbl cO', style: 'fill:var(--ochre)', text: '交叉 ≈ ' + pctT(10 ** cx)}, svg);
  }
  const est = M.clamp(ls + Math.log10(fac), -8, 0);
  if (fac !== 1) {
   const ex = xs(M.clamp(est, -4, 0));
   M.S('line', {x1: ex, x2: ex, y1: T, y2: H - B, class: 'cs-est'}, svg);
   M.S('text', {x: ex + (est > -2 ? -4 : 4), y: T + 26, 'text-anchor': est > -2 ? 'end' : 'start', class: 'cs-lbl', style: 'fill:var(--plum)', text: est < -4 ? '◀ 估计' : '估计'}, svg);
  }
  const nx = xs(ls), c = model(N, 10 ** ls, rpp, cl);
  M.S('line', {x1: nx, x2: nx, y1: T, y2: H - B, class: 'cs-now'}, svg);
  M.S('text', {x: nx + (ls > -2 ? -4 : 4), y: T + 10, 'text-anchor': ls > -2 ? 'end' : 'start', class: 'cs-lbl', style: 'fill:var(--ink)', text: '实际'}, svg);
  M.S('circle', {cx: nx, cy: ys(Math.log10(c.seq)), r: 4.5, style: 'fill:var(--slate)'}, svg);
  M.S('circle', {cx: nx, cy: ys(Math.log10(c.idx)), r: 4.5, style: 'fill:var(--red)'}, svg);
 };
 const update = () => {
  const {N, ls, rpp, cl} = get();
  const s = 10 ** ls, est = Math.min(1, s * fac);
  const a = model(N, s, rpp, cl), e = model(N, est, rpp, cl);
  const pick = e.idx < e.seq ? 'idx' : 'seq', best = Math.min(a.idx, a.seq), pen = a[pick] / best;
  const name = pick === 'idx' ? '索引扫描' : '全表扫描';
  M.$('cs-seq').textContent = fmtC(a.seq);
  M.$('cs-idx').textContent = fmtC(a.idx);
  M.$('cs-pick').textContent = name;
  M.$('cs-pen').textContent = pen < 1.005 ? '1×（最优）' : (pen < 10 ? pen.toFixed(1) : M.fmt(pen)) + '×';
  M.$('cs-penk').classList.toggle('hot', pen >= 1.5);
  M.$('cs-penk').classList.toggle('ok', pen < 1.005);
  const cx = cross(N, rpp, cl);
  const cxT = cx == null ? (a.idx < a.seq ? '不存在：在这个范围内索引扫描总是更便宜' : '不存在：全表扫描总是更便宜') : `交叉点在选择率约 ${pctT(10 ** cx)}`;
  M.$('cs-say').innerHTML = fac === 1
   ? `命中约 <b>${fmtR(a.k)}</b> 行（全表 ${fmtR(N)} 行、${fmtR(a.P)} 页）。${pick === 'idx' ? '命中的行少，索引扫描只需少量随机读。' : (cl ? '命中的行太多，顺序扫一遍整表更省事。' : '命中的行太多，逐行回表的随机读加起来，比顺序读整张表还贵。')}${cxT}。`
   : `优化器以为命中 <b>${fmtR(e.k)}</b> 行，实际是 <b>${fmtR(a.k)}</b> 行。它按估计选了${name}，${pen >= 1.005 ? `实际代价是最优计划的 <b>${pen < 10 ? pen.toFixed(1) : M.fmt(pen)} 倍</b>。` : '碰巧仍是最优计划：估错不一定选错，要看估计值和实际值是否落在交叉点的两侧。'}`;
  draw();
 };
 M.range('cs-n', (v, out) => { out.textContent = fmtR(10 ** v) + ' 行'; update(); })();
 M.range('cs-s', (v, out) => { out.textContent = pctT(10 ** v); update(); })();
 M.range('cs-r', (v, out) => { out.textContent = v + ' 行'; update(); })();
 M.$('cs-cl').addEventListener('change', update);
 M.seg('cs-st', d => { fac = +d.v; update(); });
 M.watch(svg, draw);
});
