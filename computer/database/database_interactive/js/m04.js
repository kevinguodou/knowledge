// ===== 模块 04：存储引擎与索引 =====
Object.assign(D.TERMS, {
 seqio:['顺序 I/O 与随机 I/O','顺序 I/O 是一口气读写连续的一大段；随机 I/O 是东一块西一块地跳着读写。每次「跳」都要重新定位，所以随机 I/O 贵得多。',''],
 iops:['IOPS','每秒能完成多少次读写操作。机械硬盘大约一两百次，SSD 可以到几万甚至几十万次。',''],
 split:['节点分裂','页满了放不下新键时，把它一分为二，并把一个分隔键放进父节点；根节点分裂时，树长高一层。',''],
 tombstone:['Tombstone 删除标记','LSM 里删除不会马上抹掉数据，而是写一条「这个键已删除」的标记，等合并时再把旧值连同标记一起清掉。',''],
 dict:['字典编码','把重复出现的长值（比如城市名）换成短编号，另外存一张「编号 → 值」的小表。',''],
 postings:['Posting List 倒排列表','某个词出现在哪些文档里（往往还记着出现几次、在什么位置），按文档编号排好序。',''],
 analyzer:['Analyzer 分析器','把文本切成词、统一大小写、去掉停用词的一串处理步骤。它决定了「能搜到什么」。','中文常用 IK、jieba，或者按 n 个字切分（n-gram）。'],
 bm25:['BM25','经典的相关性打分公式：词在文档里出现越多、在全部文档里越少见、文档越短，分数越高。','Elasticsearch / Lucene 的默认相似度算法。'],
 lru:['LRU 最近最少使用','缓存满了时，淘汰最久没被访问的那一项。','']
});

const M04 = {
 // 字节、时间的人性化显示
 bytes: b => b < 1024 ? Math.round(b) + ' B' : b < 1024 ** 2 ? (b / 1024).toFixed(1) + ' KB' : b < 1024 ** 3 ? (b / 1024 ** 2).toFixed(1) + ' MB' : b < 1024 ** 4 ? (b / 1024 ** 3).toFixed(1) + ' GB' : (b / 1024 ** 4).toFixed(2) + ' TB',
 ms: ms => ms < 1 ? M.fmt(ms * 1000) + ' µs' : ms < 1000 ? M.fmt(ms, ms < 10 ? 1 : 0) + ' ms' : ms < 60000 ? M.fmt(ms / 1000, 1) + ' 秒' : ms < 3600000 ? M.fmt(ms / 60000, 1) + ' 分钟' : M.fmt(ms / 3600000, 1) + ' 小时',
 big: x => x >= 1e12 ? M.fmt(x / 1e12, 1) + ' 万亿' : x >= 1e8 ? M.fmt(x / 1e8, 1) + ' 亿' : x >= 1e4 ? M.fmt(x / 1e4, 1) + ' 万' : M.fmt(x),
 // 操作记录：最新的在最上面
 log: (id, html, cls = '') => {
  const ul = M.$(id); if (!ul) return;
  ul._n = (ul._n || 0) + 1;
  ul.insertAdjacentHTML('afterbegin', `<li class="${cls}"><b>#${ul._n}</b><span>${html}</span></li>`);
  while (ul.children.length > 40) ul.lastElementChild.remove();
 },
 clearLog: id => { const ul = M.$(id); if (ul) { ul.innerHTML = ''; ul._n = 0; } }
};

// ---------- d-io 存储层级与随机 / 顺序 I/O ----------
M.safe('d-io', () => {
 const L = [
  ['L1 缓存读取', 1, 'mem'],
  ['内存随机访问', 100, 'mem'],
  ['SSD 随机读一页', 1e5, 'ssd'],
  ['SSD 顺序读 1MB', 5e5, 'ssd'],
  ['同城跨机房网络往返', 1e6, 'net'],
  ['HDD 顺序读 1MB', 5e6, 'hdd'],
  ['HDD 随机读一页（寻道 + 等盘片转到位）', 1e7, 'hdd'],
  ['跨洲网络往返', 1.5e8, 'net']
 ];
 const MAXL = 8.6;
 const lad = M.$('io-lad'), hum = M.$('io-human');
 const fmtNs = ns => ns < 1e3 ? ns + ' ns' : ns < 1e6 ? M.fmt(ns / 1e3) + ' µs' : ns < 1e9 ? M.fmt(ns / 1e6) + ' ms' : M.fmt(ns / 1e9, 1) + ' s';
 const human = s => s < 60 ? M.fmt(s) + ' 秒' : s < 3600 ? M.fmt(s / 60, 1) + ' 分钟' : s < 86400 ? M.fmt(s / 3600, 1) + ' 小时' : s < 86400 * 30 ? M.fmt(s / 86400, 1) + ' 天' : s < 86400 * 365 ? M.fmt(s / 86400 / 30, 1) + ' 个月' : M.fmt(s / 86400 / 365, 1) + ' 年';
 const ticks = [[0, '1ns'], [3, '1µs'], [6, '1ms'], [8, '100ms']];
 const draw = () => {
  const h = hum.checked;
  lad.innerHTML = L.map(([n, ns, c]) => `<div class="io-row ${c}"><span>${n}</span><div class="bar"><i style="width:${Math.max(2, Math.log10(ns) / MAXL * 100).toFixed(1)}%"></i></div><b>${h ? human(ns) : fmtNs(ns)}</b></div>`).join('')
   + `<div class="io-row io-ax" aria-hidden="true"><span></span><div class="bar">${ticks.map(([l, t]) => `<em style="left:${(l / MAXL * 100).toFixed(1)}%">${t}</em>`).join('')}</div><b></b></div>`;
 };
 hum.addEventListener('change', draw);
 draw();

 // 读 N 行：分散 vs 连续（毫秒，示意）
 const P = {hdd: {rnd: 10, seek: 10, page: 0.1, name: '机械硬盘'}, ssd: {rnd: 0.1, seek: 0.1, page: 0.008, name: 'SSD'}};
 let dev = 'hdd';
 const calc = () => {
  const n = Math.max(1, Math.round(10 ** +M.$('io-n').value)), p = P[dev];
  const pages = Math.ceil(n / 80);
  const tr = n * p.rnd, ts = p.seek + pages * p.page, r = tr / ts;
  M.$('io-rand').textContent = M04.ms(tr);
  M.$('io-seq').textContent = M04.ms(ts);
  M.$('io-ratio').textContent = r < 1.05 ? '≈ 1×' : M.fmt(r, r < 10 ? 1 : 0) + '×';
  M.$('io-say').innerHTML = `在${p.name}上读 ${M.fmt(n)} 行：分散存放要读 <b>${M.fmt(n)}</b> 个页，每一页都要重新定位；连续存放只要 <b>${M.fmt(pages)}</b> 个页，定位一次后顺着读完。`
   + (dev === 'hdd' ? ` 机械硬盘每秒只能做一两百次随机读（<span class="t" data-k="iops">IOPS</span>），所以「跳着读」很快就成了瓶颈。` : ` SSD 的随机读快了约两个数量级，但顺序读仍然划算：一次 I/O 带回来的有用数据更多。`)
   + (n === 1 ? ' 只读一行时两者一样：反正都得定位一次。' : '');
 };
 M.range('io-n', (v, out) => { out.textContent = M.fmt(Math.max(1, Math.round(10 ** v))); calc(); })();
 M.seg('io-dev', d => { dev = d.d; calc(); });
});

// ---------- d-bt B+Tree 实验台 ----------
M.safe('d-bt', () => {
 const svg = M.$('bt-svg'), wrap = svg.parentElement;
 const KW = 28, PAD = 6, NH = 26, GAP = 20, LV = 66, TOP = 12, MAXK = 60;
 let m = 3, root, nid = 0, order = [], hl = {}, anim = 0, lastIO = null;
 const mk = leaf => ({id: ++nid, leaf, keys: [], kids: [], next: null});
 const upper = (a, k) => { let i = 0; while (i < a.length && a[i] <= k) i++; return i; };
 const clear = () => { nid = 0; root = mk(true); };
 clear();

 // 插入：返回经过的路径和发生的分裂
 const insert = k => {
  const path = [];
  let n = root;
  while (!n.leaf) { path.push(n); n = n.kids[upper(n.keys, k)]; }
  path.push(n);
  if (n.keys.includes(k)) return {dup: true, path};
  n.keys.splice(upper(n.keys, k), 0, k);
  const splits = [];
  let child = n, d = path.length - 1;
  while (child.keys.length > m) {
   const right = mk(child.leaf);
   let up;
   if (child.leaf) {
    const mid = Math.ceil(child.keys.length / 2);
    right.keys = child.keys.splice(mid);
    right.next = child.next; child.next = right;
    up = right.keys[0];
   } else {
    const mid = Math.floor(child.keys.length / 2);
    up = child.keys[mid];
    right.keys = child.keys.splice(mid + 1);
    child.keys.pop();
    right.kids = child.kids.splice(mid + 1);
   }
   const s = {left: child, right, up, leaf: child.leaf};
   splits.push(s);
   if (d === 0) {
    const r = mk(false); r.keys = [up]; r.kids = [child, right]; root = r; s.grow = true;
    break;
   }
   const parent = path[d - 1], ci = parent.kids.indexOf(child);
   parent.keys.splice(ci, 0, up); parent.kids.splice(ci + 1, 0, right);
   child = parent; d--;
  }
  return {path, splits};
 };
 const descend = k => { const path = []; let n = root; while (!n.leaf) { path.push(n); n = n.kids[upper(n.keys, k)]; } path.push(n); return path; };
 const levels = () => { const out = []; let cur = [root]; while (cur.length) { out.push(cur); cur = cur[0].leaf ? [] : cur.flatMap(n => n.kids); } return out; };
 const leaves = () => { let n = root; while (!n.leaf) n = n.kids[0]; const out = []; while (n) { out.push(n); n = n.next; } return out; };

 const draw = () => {
  const lv = levels(), pos = new Map();
  const w = n => Math.max(1, n.keys.length) * KW + 2 * PAD;
  let x = 10;
  lv[lv.length - 1].forEach(n => { pos.set(n.id, {x, w: w(n)}); x += w(n) + GAP; });
  const total = x - GAP + 10;
  for (let l = lv.length - 2; l >= 0; l--) lv[l].forEach(n => {
   const a = pos.get(n.kids[0].id), b = pos.get(n.kids[n.kids.length - 1].id);
   const c = (a.x + a.w / 2 + b.x + b.w / 2) / 2, ww = w(n);
   pos.set(n.id, {x: c - ww / 2, w: ww});
  });
  const cw = Math.round(wrap.clientWidth) || 600;
  const W = Math.max(cw, total), H = TOP + (lv.length - 1) * LV + NH + 12;
  const off = (W - total) / 2;
  lv.forEach((row, l) => row.forEach(n => { const p = pos.get(n.id); p.x += off; p.y = TOP + l * LV; }));
  svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';
  const defs = M.S('defs', {}, svg);
  [['bt-a', 'bt-arr'], ['bt-aw', 'bt-arr w']].forEach(([id, cls]) => {
   const mk2 = M.S('marker', {id, viewBox: '0 0 8 8', refX: 7, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto'}, defs);
   M.S('path', {d: 'M0,0 L8,4 L0,8 z', class: cls}, mk2);
  });
  const has = (set, id) => set && set.has(id);
  // 父子连线
  lv.forEach(row => row.forEach(n => {
   if (n.leaf) return;
   const p = pos.get(n.id);
   n.kids.forEach((c, i) => {
    const q = pos.get(c.id), on = has(hl.path, n.id) && has(hl.path, c.id);
    M.S('path', {d: `M${(p.x + PAD + i * KW).toFixed(1)},${p.y + NH} L${(q.x + q.w / 2).toFixed(1)},${q.y}`, class: 'bt-edge' + (on ? ' path' : '')}, svg);
   });
  }));
  // 叶子链表
  lv[lv.length - 1].forEach(n => {
   if (!n.next) return;
   const p = pos.get(n.id), q = pos.get(n.next.id), on = has(hl.walk, n.id) && has(hl.walk, n.next.id);
   M.S('path', {d: `M${(p.x + p.w + 1).toFixed(1)},${p.y + NH / 2} L${(q.x - 2).toFixed(1)},${q.y + NH / 2}`, class: 'bt-link' + (on ? ' walk' : ''), 'marker-end': `url(#${on ? 'bt-aw' : 'bt-a'})`}, svg);
  });
  // 节点
  lv.forEach(row => row.forEach(n => {
   const p = pos.get(n.id);
   let cls = 'bt-node' + (n.leaf ? ' leaf' : '');
   if (has(hl.split, n.id)) cls += ' split';
   else if (has(hl.walk, n.id)) cls += ' walk';
   else if (has(hl.path, n.id)) cls += ' path';
   const g = M.S('g', {class: cls}, svg);
   M.S('rect', {x: p.x.toFixed(1), y: p.y, width: p.w, height: NH}, g);
   if (!n.keys.length) M.S('text', {x: (p.x + p.w / 2).toFixed(1), y: p.y + NH / 2 + 4, class: 'bt-empty', text: '空'}, g);
   n.keys.forEach((k, i) => {
    if (i) M.S('line', {x1: p.x + PAD + i * KW, x2: p.x + PAD + i * KW, y1: p.y + 5, y2: p.y + NH - 5, class: 'bt-sep'}, g);
    let kc = null;
    if (n.leaf) {
     if (hl.newKeys && hl.newKeys.has(k)) kc = 'new';
     if (hl.range && hl.range.has(k)) kc = 'in';
     if (hl.found === k) kc = 'found';
    }
    M.S('text', {x: (p.x + PAD + i * KW + KW / 2).toFixed(1), y: p.y + NH / 2 + 4.5, class: kc, text: k}, g);
   });
  }));
  // 统计
  const all = lv.flat();
  M.$('bt-h').textContent = lv.length;
  M.$('bt-n').textContent = all.length;
  M.$('bt-k').textContent = order.length;
  M.$('bt-io').textContent = lastIO == null ? '—' : lastIO + ' 页';
 };
 M.watch(wrap, draw);

 const say = (h, p) => { M.$('bt-say').innerHTML = `<h4>${h}</h4><p>${p}</p>`; };
 const keysStr = n => '[' + n.keys.join(' ') + ']';
 const splitText = s => s.leaf
  ? `叶子分裂成 ${keysStr(s.left)} 和 ${keysStr(s.right)}，把 <b>${s.up}</b> 复制一份放到父节点当路标` + (s.grow ? '；原来的根就是这片叶子，于是新建一个根，树长高一层' : '')
  : `内部节点放不下，分裂成 ${keysStr(s.left)} 和 ${keysStr(s.right)}，把 <b>${s.up}</b> 上移到父节点` + (s.grow ? '；根节点分裂，树长高一层' : '');

 // 批量插入（不做动画），返回统计
 const insertMany = ks => {
  let sp = 0, grow = 0, n = 0, dup = 0, full = false;
  const splitIds = new Set(), newKeys = new Set();
  for (const k of ks) {
   if (order.length >= MAXK) { full = true; break; }
   const r = insert(k);
   if (r.dup) { dup++; continue; }
   order.push(k); n++; newKeys.add(k);
   r.splits.forEach(s => { sp++; if (s.grow) grow++; splitIds.add(s.left.id); splitIds.add(s.right.id); });
  }
  return {sp, grow, n, dup, full, splitIds, newKeys};
 };
 const stop = () => { anim++; };

 const doInsert = () => {
  stop();
  const k = Math.round(+M.$('bt-key').value);
  if (!Number.isFinite(k) || k < 1 || k > 999) { say('键要在 1–999 之间', '换一个数字再试。'); return; }
  if (order.length >= MAXK) { say('演示上限', `这个演示最多放 ${MAXK} 个键，先点「清空」。`); return; }
  const r = insert(k);
  lastIO = r.path.length;
  if (r.dup) {
   hl = {path: new Set(r.path.map(n => n.id)), found: k};
   say(`${k} 已经在树里了`, `这里把它当作唯一索引：从根走到叶子（读了 ${r.path.length} 页）发现已存在，就不再插入。`);
   draw(); return;
  }
  order.push(k);
  hl = {path: new Set(r.path.map(n => n.id)), split: new Set(r.splits.flatMap(s => [s.left.id, s.right.id])), newKeys: new Set([k])};
  if (!r.splits.length) {
   say(`插入 ${k}`, `从根走到叶子，读了 ${r.path.length} 页。叶子里还有空位，按顺序放进去就行，其他页都不用动。`);
   M04.log('bt-log', `插入 ${k}：直接放进叶子`);
  } else {
   const t = r.splits.map(splitText).join('；接着');
   say(`插入 ${k}：发生 ${r.splits.length} 次分裂`, `叶子放进 ${k} 后超过 ${m} 个键。${t}。分裂意味着要多写一个新页，并修改父页。`);
   M04.log('bt-log', `插入 ${k}：分裂 ${r.splits.length} 次${r.splits.some(s => s.grow) ? '，树长高一层' : ''}`, 'bad');
  }
  draw();
 };

 const animate = async (nodes, after) => {
  const my = ++anim;
  hl = {path: new Set()};
  for (const n of nodes) {
   if (my !== anim) return false;
   hl.path.add(n.id); draw();
   await M.sleep(360);
  }
  if (my !== anim) return false;
  after(); draw();
  return true;
 };

 const doFind = () => {
  const k = Math.round(+M.$('bt-key').value);
  const path = descend(k);
  lastIO = path.length;
  const leaf = path[path.length - 1], ok = leaf.keys.includes(k);
  say(`查找 ${k}…`, '从根节点出发，每一层比较路标键，决定往哪个孩子走。');
  animate(path, () => {
   hl.found = ok ? k : null;
   const steps = path.slice(0, -1).map(n => `${keysStr(n)}`).join(' → ');
   say(ok ? `找到 ${k}` : `没有 ${k}`, `路线：${steps ? steps + ' → ' : ''}叶子 ${keysStr(leaf)}。一共读了 <b>${path.length}</b> 个页，等于树高。键越多，树只会慢慢变高。`);
   M04.log('bt-log', `查找 ${k}：读 ${path.length} 页，${ok ? '找到' : '不存在'}`, ok ? 'good' : '');
  });
 };

 const doRange = () => {
  let a = Math.round(+M.$('bt-a').value), b = Math.round(+M.$('bt-b').value);
  if (a > b) [a, b] = [b, a];
  const path = descend(a);
  const walk = [], got = [];
  let leaf = path[path.length - 1], stopNow = false;
  while (leaf) {
   walk.push(leaf);
   for (const k of leaf.keys) { if (k > b) { stopNow = true; break; } if (k >= a) got.push(k); }
   if (stopNow || !leaf.next) break;
   leaf = leaf.next;
  }
  lastIO = path.length + walk.length - 1;
  say(`范围查询 ${a}–${b}…`, `先像点查一样，走到第一个可能 ≥ ${a} 的叶子。`);
  const my = anim + 1;
  animate(path, () => {}).then(async ok => {
   if (!ok) return;
   hl.walk = new Set(); hl.range = new Set();
   for (const n of walk) {
    if (my !== anim) return;
    hl.walk.add(n.id); n.keys.forEach(k => { if (k >= a && k <= b) hl.range.add(k); });
    draw(); await M.sleep(330);
   }
   if (my !== anim) return;
   say(`范围 ${a}–${b}：${got.length} 个键`, `${got.length ? '结果 ' + got.join('、') + '。' : '这个范围里没有键。'}下降用了 ${path.length} 页，之后沿叶子链表横着走了 ${walk.length - 1} 页，总共 <b>${lastIO}</b> 页。不需要回到上层，也不需要逐个查找：这就是 B+Tree 擅长范围查询的原因。`);
   M04.log('bt-log', `范围 ${a}–${b}：读 ${lastIO} 页，得到 ${got.length} 个键`, 'good');
  });
 };

 const bulk = (ks, label) => {
  stop();
  const r = insertMany(ks);
  lastIO = null;
  hl = {split: r.splitIds, newKeys: r.newKeys};
  let p = `新插入 ${r.n} 个键${r.dup ? `（${r.dup} 个已存在被跳过）` : ''}，发生 ${r.sp} 次分裂${r.grow ? `，其中 ${r.grow} 次让树长高` : ''}。红框是这批操作里分裂过的节点。`;
  if (label === 'seq') {
   const ls = leaves(), fill = ls.reduce((s, n) => s + n.keys.length, 0) / (ls.length * m);
   p += ` 叶子平均只装了 <b>${M.pct(fill, 0)}</b>：顺序插入时新键总落在最右边的叶子，分裂后左半边再也不会有新键进来。InnoDB 会识别这种顺序插入，MySQL 文档说此时页大约能填到 15/16，随机插入时在 1/2 到 15/16 之间。`;
  }
  if (r.full) p += ` 已到演示上限 ${MAXK} 个键。`;
  say(label === 'seq' ? '顺序插入 1–20' : '随机插入 5 个', p);
  M04.log('bt-log', `${label === 'seq' ? '顺序插入' : '随机插入'} ${r.n} 个：分裂 ${r.sp} 次`, r.sp ? 'bad' : '');
  draw();
 };

 const rebuild = () => {
  const ks = order.slice();
  clear(); order = [];
  insertMany(ks);
 };

 M.$('bt-ins').onclick = doInsert;
 M.$('bt-key').addEventListener('keydown', e => { if (e.key === 'Enter') doInsert(); });
 M.$('bt-find').onclick = () => { stop(); doFind(); };
 M.$('bt-range').onclick = () => { stop(); doRange(); };
 M.$('bt-rand').onclick = () => {
  const ks = [];
  let guard = 0;
  while (ks.length < 5 && guard++ < 500) { const k = 1 + Math.floor(Math.random() * 99); if (!order.includes(k) && !ks.includes(k)) ks.push(k); }
  bulk(ks, 'rand');
 };
 M.$('bt-seq').onclick = () => { stop(); clear(); order = []; M04.clearLog('bt-log'); bulk(Array.from({length: 20}, (_, i) => i + 1), 'seq'); };
 M.$('bt-reset').onclick = () => { stop(); clear(); order = []; hl = {}; lastIO = null; M04.clearLog('bt-log'); say('空树', '现在只有一个空的根节点，它同时也是叶子。插入几个键试试。'); draw(); };
 M.seg('bt-ord', d => {
  stop(); m = +d.m; rebuild(); hl = {}; lastIO = null;
  say(`每个节点最多 ${m} 个键`, `用同样的插入顺序重建了这棵树：现在 ${levels().length} 层。节点能放的键越多（扇出越大），树越矮。真实数据库里一页能放上千个键。`);
  M04.log('bt-log', `改成每节点最多 ${m} 个键，重建`);
  draw();
 });

 // 初始状态
 insertMany([15, 3, 27, 42, 8, 33, 21, 50, 12, 38, 5, 45]);
 say('一棵已有 12 个键的 B+Tree', '上面几层只放「路标」键，用来决定往哪个孩子走；真正的数据都在最底层的叶子里，叶子之间用虚线链表串起来。');
 draw();

 // 扇出与树高计算器
 const ROWS = [16, 32, 64, 128, 256, 512, 1024, 2048];
 let pg = 16384;
 const calc = () => {
  const kp = +M.$('bt-kp').value, row = ROWS[+M.$('bt-row').value], h = +M.$('bt-hh').value;
  const fo = Math.floor(pg / kp), lr = Math.max(1, Math.floor(pg / row)), cap = fo ** (h - 1) * lr;
  M.$('bt-fo').textContent = M.fmt(fo);
  M.$('bt-lr').textContent = M.fmt(lr);
  M.$('bt-cap').textContent = M04.big(cap) + ' 行';
  M.$('bt-fsay').innerHTML = `示意计算，忽略页头等开销：容量 ≈ 扇出<sup>${h - 1}</sup> × 每叶记录数。` + (h > 1 ? `查任意一行都只读 ${h} 个页，而根和上层几乎总在 Buffer Pool 里，真正落到磁盘的往往只有 1–2 次。` : '只有一层时，根就是叶子。')
   + ` 常见估算：16KB 页、主键 BIGINT 加指针约 14 字节、每行 1KB，三层大约能放两千万行；如果是记录很小的二级索引，三层就能到十亿级。`;
 };
 M.seg('bt-pg', d => { pg = +d.p; calc(); });
 M.range('bt-kp', (v, o) => { o.textContent = v + ' B'; calc(); })();
 M.range('bt-row', (v, o) => { const r = ROWS[v]; o.textContent = r >= 1024 ? r / 1024 + 'KB' : r + ' B'; calc(); })();
 M.range('bt-hh', (v, o) => { o.textContent = v + ' 层'; calc(); })();
});

// ---------- d-lsm LSM-Tree 实验台 ----------
M.safe('d-lsm', () => {
 const CAP = 4, L0MAX = 3, PER = 6, KMAX = 60;
 let R, mem, wal, L0, L1, ver, live, sid, uw, wW, fW, cW, lastRead, fresh;
 const reset = () => { R = M.rng(7); mem = new Map(); wal = []; L0 = []; L1 = []; ver = {}; live = new Set(); sid = 0; uw = wW = fW = cW = 0; lastRead = null; fresh = new Set(); };
 const mkFile = es => ({id: ++sid, es, keys: new Set(es.map(e => e.k)), lo: es[0].k, hi: es[es.length - 1].k});
 // 布隆过滤器的误报：约 1/10（示意，固定可复现）
 const fp = (fid, k) => (((fid * 2654435761) ^ (k * 40503)) >>> 0) % 10 === 0;
 const ri = n => Math.floor(R() * n);

 const compact = () => {
  const best = new Map(); let n = 0;
  [...L0, ...L1].forEach(f => f.es.forEach(e => { n++; if (!best.has(e.k)) best.set(e.k, e); }));
  const keep = [...best.values()].filter(e => !e.del).sort((a, b) => a.k - b.k);
  const tomb = best.size - keep.length, old = n - best.size;
  L0 = []; L1 = [];
  for (let i = 0; i < keep.length; i += PER) L1.push(mkFile(keep.slice(i, i + PER)));
  cW += keep.length;
  fresh = new Set(L1.map(f => f.id));
  return `L0 攒够 ${L0MAX} 个文件 → 后台合并：读入 ${n} 条，丢掉 ${old} 个被覆盖的旧版本和 ${tomb} 条删除标记，把 ${keep.length} 条重新写进 L1。`;
 };
 const flush = () => {
  const es = [...mem.values()].sort((a, b) => a.k - b.k);
  const f = mkFile(es);
  L0.unshift(f); fW += es.length; mem.clear(); wal = [];
  fresh = new Set([f.id]);
  const out = [`MemTable 满了 → 整体顺序写成 SST-${f.id}（${es.length} 条）放进 L0，对应的那段 WAL 就可以回收了。`];
  if (L0.length >= L0MAX) out.push(compact());
  return out;
 };
 const write = (k, del) => {
  ver[k] = (ver[k] || 0) + 1; uw++; wW++;
  const e = {k, v: ver[k], del};
  mem.set(k, e); wal.push((del ? 'del ' : 'put ') + k);
  if (del) live.delete(k); else live.add(k);
  const msgs = [del ? `删除 ${k}：不去磁盘上找旧值，只追加一条删除标记。` : `写入 ${k} = v${e.v}：追加 WAL，放进 MemTable，就算写完了。`];
  if (mem.size >= CAP) msgs.push(...flush());
  return msgs;
 };
 const pickNew = () => { for (let i = 0; i < 200; i++) { const k = 1 + ri(KMAX); if (!live.has(k)) return k; } return null; };
 const pickLive = () => { const a = [...live]; return a.length ? a[ri(a.length)] : null; };

 const get = k => {
  const steps = {}; let probes = 0, res = null, where = '', skips = 0, fps = 0;
  if (mem.has(k)) { res = mem.get(k); where = 'MemTable（内存，不用读盘）'; }
  const look = (f, lvl) => {
   if (res) { steps[f.id] = 'later'; return; }
   if (lvl === 1 && (k < f.lo || k > f.hi)) { steps[f.id] = 'range'; return; }
   const has = f.keys.has(k);
   if (!has && !fp(f.id, k)) { steps[f.id] = 'skip'; skips++; return; }
   probes++;
   if (has) { res = f.es.find(e => e.k === k); steps[f.id] = 'hit'; where = `L${lvl} 的 SST-${f.id}`; }
   else { steps[f.id] = 'fp'; fps++; }
  };
  L0.forEach(f => look(f, 0));
  L1.forEach(f => look(f, 1));
  lastRead = {k, steps, res, probes, mem: mem.has(k)};
  let s;
  if (!res) s = `读 ${k}：MemTable 和各层文件里都没有，所以不存在。`;
  else if (res.del) s = `读 ${k}：在 ${where} 先遇到一条删除标记，直接返回「不存在」，更旧的值不用再看。`;
  else s = `读 ${k}：在 ${where} 找到 v${res.v}。从新往旧找，找到的第一个就是最新版本，更旧的文件不用再看。`;
  s += ` 实际读了 <b>${probes}</b> 个磁盘文件`;
  if (skips) s += `，布隆过滤器帮你跳过了 ${skips} 个`;
  if (fps) s += `，其中 ${fps} 次是布隆误报（说「可能有」，读了却没有）`;
  s += '。';
  return s;
 };

 const LBL = {skip: '布隆：肯定没有，跳过', fp: '布隆误报：读了却没有', hit: '在这里找到', range: '键范围不含，不读', later: '已找到更新的版本，不读'};
 const chip = (e, onDisk) => {
  const stale = onDisk && !e.del && e.v !== ver[e.k];
  const hit = lastRead && lastRead.res === e;
  return `<span class="lsm-e${e.del ? ' del' : ''}${stale ? ' stale' : ''}${hit ? ' hit' : ''}" title="${e.del ? '删除标记' : '键 ' + e.k + ' 的第 ' + e.v + ' 版'}${stale ? '（已过期）' : ''}">${e.k}${e.del ? '✕' : `<sub>v${e.v}</sub>`}</span>`;
 };
 const fbox = f => {
  const st = lastRead && lastRead.steps[f.id];
  const cls = 'lsm-f' + (fresh.has(f.id) && !st ? ' fresh' : '') + (st ? ' s-' + st : '');
  return `<div class="${cls}"><b>SST-${f.id}</b><small>${f.lo}–${f.hi}</small><div class="lsm-es">${f.es.map(e => chip(e, true)).join('')}</div>${st ? `<em>${LBL[st]}</em>` : ''}</div>`;
 };
 const obsolete = () => [...L0, ...L1].reduce((s, f) => s + f.es.filter(e => e.del || e.v !== ver[e.k]).length, 0);

 const render = () => {
  const ms = [...mem.values()].sort((a, b) => a.k - b.k);
  const memHit = lastRead && lastRead.mem;
  M.$('lsm-stage').innerHTML =
   `<div class="lsm-lv mem"><h5><span>内存 · MemTable（按键排序）</span><b>${mem.size} / ${CAP}</b></h5>
     <div class="lsm-files"><div class="lsm-f mem${memHit ? ' s-hit' : ''}"><b>MemTable</b><div class="lsm-es">${ms.length ? ms.map(e => chip(e, false)).join('') : '<span class="lsm-none">空</span>'}</div>${lastRead ? `<em>${memHit ? '在这里找到' : '先查内存：没有'}</em>` : ''}</div></div>
     <div class="lsm-wal"><b>WAL（磁盘上，只追加）：</b>${wal.length ? wal.join(' → ') : '（空：上一段已随刷盘回收）'}</div></div>
    <div class="lsm-arrow">↓ 刷盘（flush）：一次顺序写成一个新文件</div>
    <div class="lsm-lv"><h5><span>磁盘 · L0（左新右旧，文件之间键范围会重叠）</span><b>${L0.length} / ${L0MAX}</b></h5><div class="lsm-files">${L0.length ? L0.map(fbox).join('') : '<span class="lsm-none">暂无文件</span>'}</div></div>
    <div class="lsm-arrow">↓ 合并（compaction）：归并排序，丢掉旧版本和删除标记</div>
    <div class="lsm-lv"><h5><span>磁盘 · L1（文件之间键范围不重叠，按范围只查一个）</span><b>${L1.length} 个文件</b></h5><div class="lsm-files">${L1.length ? L1.map(fbox).join('') : '<span class="lsm-none">暂无文件</span>'}</div></div>`;
  const dw = wW + fW + cW;
  M.$('lsm-uw').textContent = uw;
  M.$('lsm-dw').textContent = dw;
  M.$('lsm-wa').textContent = uw ? (dw / uw).toFixed(2) + '×' : '—';
  M.$('lsm-ra').textContent = lastRead ? lastRead.probes + ' 个' : '—';
  M.$('lsm-sa').textContent = obsolete();
 };
 const say = (msgs, extra = '') => {
  const dw = wW + fW + cW;
  M.$('lsm-say').innerHTML = `<p>${msgs.join('</p><p>')}</p>` + (extra || `<p class="small" style="margin-top:6px">实际落盘 ${dw} 条 = WAL ${wW} + 刷盘 ${fW} + 合并重写 ${cW}。</p>`);
 };
 const op = (label, fn) => {
  lastRead = null; fresh = new Set();
  const msgs = fn();
  if (!msgs) return;
  msgs.forEach((t, i) => M04.log('lsm-log', t, i ? 'bad' : ''));
  say(msgs);
  render();
 };

 M.$('lsm-put').onclick = () => op('put', () => { const k = pickNew(); return k == null ? ['键已经用满了，先点「重来」。'] : write(k, false); });
 M.$('lsm-upd').onclick = () => op('upd', () => { const k = pickLive(); return k == null ? ['还没有可以覆盖的键，先写入几个。'] : write(k, false); });
 M.$('lsm-del').onclick = () => op('del', () => { const k = pickLive(); return k == null ? ['还没有可以删除的键。'] : write(k, true); });
 M.$('lsm-bulk').onclick = () => op('bulk', () => {
  let fl = 0, cp = 0;
  for (let i = 0; i < 20; i++) {
   const r = R(); let k, del = false;
   if (r < .55 || !live.size) k = pickNew();
   else if (r < .85) k = pickLive();
   else { k = pickLive(); del = true; }
   if (k == null) continue;
   const out = write(k, del);
   out.forEach(t => { if (t.startsWith('MemTable')) fl++; if (t.startsWith('L0')) cp++; });
  }
  return [`批量写 20 次（写新键、覆盖、删除混在一起）：期间刷盘 ${fl} 次，后台合并 ${cp} 次。`];
 });
 M.$('lsm-reset').onclick = () => { reset(); M04.clearLog('lsm-log'); M.$('lsm-say').innerHTML = '<p>清空了。写入几个键，看 MemTable 怎样被填满、刷盘。</p>'; render(); };
 const doGet = () => {
  const k = Math.round(+M.$('lsm-key').value);
  if (!(k >= 1 && k <= KMAX)) { M.$('lsm-say').innerHTML = `<p>键的范围是 1–${KMAX}。</p>`; return; }
  fresh = new Set();
  const s = get(k);
  M04.log('lsm-log', `读 ${k}：探查 ${lastRead.probes} 个文件`, 'good');
  say([s], ' ');
  render();
 };
 M.$('lsm-get').onclick = doGet;
 M.$('lsm-key').addEventListener('keydown', e => { if (e.key === 'Enter') doGet(); });

 // 初始状态：预先写入 18 次
 reset();
 let f0 = 0, c0 = 0;
 for (let i = 0; i < 18; i++) {
  const r = R();
  let k, del = false;
  if (r < .6 || live.size < 3) k = pickNew(); else { k = pickLive(); del = r > .9; }
  write(k, del).forEach(t => { if (t.startsWith('MemTable')) f0++; if (t.startsWith('L0')) c0++; });
 }
 fresh = new Set();
 const anyLive = [...live].sort((a, b) => a - b);
 if (anyLive.length) M.$('lsm-key').value = anyLive[Math.floor(anyLive.length / 2)];
 M.$('lsm-say').innerHTML = `<p>已经预先写入 18 次，期间刷盘 ${f0} 次、后台合并 ${c0} 次。MemTable 里还有 ${mem.size} 条没刷盘。先读一个键试试，再接着写。</p>`;
 render();
});

// ---------- d-rowcol 行式 vs 列式 ----------
M.safe('d-rowcol', () => {
 const COLS = [
  {k: 'id', n: 'id', b: 8}, {k: 'user', n: 'user_id', b: 8}, {k: 'amount', n: 'amount', b: 8},
  {k: 'status', n: 'status', b: 8}, {k: 'city', n: 'city', b: 16}, {k: 'date', n: 'created_at', b: 8}
 ];
 const ST = ['已付', '待付', '已付', '退款', '已付', '待付', '已付', '退款', '待付', '已付', '待付', '退款'];
 const CT = ['北京', '上海', '北京', '广州', '深圳', '上海', '北京', '广州', '北京', '上海', '深圳', '北京'];
 const AM = [120, 35, 260, 80, 45, 150, 310, 60, 95, 220, 40, 130];
 const US = [103, 117, 108, 103, 112, 101, 119, 108, 114, 106, 117, 110];
 const rows = ST.map((s, i) => ({id: i + 1, user: 'u' + US[i], amount: AM[i], status: s, city: CT[i], date: '03-' + String(2 + i * 2).padStart(2, '0')}));
 const ROWB = COLS.reduce((s, c) => s + c.b, 0); // 56
 const DICT = ['北京', '上海', '广州', '深圳'];
 const Q = {
  point: {sql: 'SELECT * FROM orders WHERE id = 7;', cols: [0, 1, 2, 3, 4, 5], used: r => r.id === 7, index: true},
  agg: {sql: "SELECT SUM(amount) FROM orders WHERE status = '已付';", cols: [2, 3], usedCell: (r, c) => c === 3 || (c === 2 && r.status === '已付')},
  all: {sql: 'SELECT * FROM orders;', cols: [0, 1, 2, 3, 4, 5], used: () => true}
 };
 let q = 'point', cmp = false;
 const useful = (qq, r, c) => qq.cols.includes(c) && (qq.usedCell ? qq.usedCell(r, c) : qq.used(r));

 // 行式：每块 2 行
 const rowBlocks = () => Array.from({length: 6}, (_, b) => ({
  label: `块 ${b + 1} · 第 ${2 * b + 1}–${2 * b + 2} 行`, bytes: 2 * ROWB,
  cells: [2 * b, 2 * b + 1].flatMap(ri => COLS.map((c, ci) => ({t: rows[ri][c.k], c: ci, rs: [ri]})))
 }));
 // 列式：每块 1 列（压缩时先按 status 排序）
 const colBlocks = () => {
  const ord = rows.map((_, i) => i);
  if (cmp) { const rk = {'已付': 0, '待付': 1, '退款': 2}; ord.sort((a, b) => rk[rows[a].status] - rk[rows[b].status] || a - b); }
  return COLS.map((c, ci) => {
   let cells, bytes = 12 * c.b, label = `块 ${ci + 1} · ${c.n} 列`;
   if (cmp && c.k === 'status') {
    const runs = [];
    ord.forEach(ri => { const v = rows[ri].status, last = runs[runs.length - 1]; if (last && last.v === v) last.rs.push(ri); else runs.push({v, rs: [ri]}); });
    cells = runs.map(r => ({t: `${r.v}×${r.rs.length}`, c: ci, rs: r.rs, span: true}));
    bytes = runs.length * 3; label += ` · RLE：${runs.length} 段`;
   } else if (cmp && c.k === 'city') {
    cells = ord.map(ri => ({t: DICT.indexOf(rows[ri].city), c: ci, rs: [ri]}));
    bytes = 12 + DICT.length * 6; label += ' · 字典 ' + DICT.map((d, i) => `${i}=${d}`).join(' ');
   } else cells = ord.map(ri => ({t: rows[ri][c.k], c: ci, rs: [ri]}));
   return {label, bytes, cells, col: ci};
  });
 };
 const paint = (id, blocks, readFn, qq) => {
  let nb = 0, by = 0, nv = 0, nu = 0;
  M.$(id).innerHTML = blocks.map((bl, bi) => {
   const rd = readFn(bl, bi);
   if (rd) { nb++; by += bl.bytes; }
   return `<div class="rc-blk ${rd ? 'read' : 'off'}"><small>${bl.label}</small><div class="rc-cells">${bl.cells.map(cell => {
    const u = cell.rs.some(ri => useful(qq, rows[ri], cell.c));
    if (rd) { nv++; if (u) nu++; }
    return `<span class="rc-cell rc-c${cell.c}${cell.span ? ' span2' : ''}${rd ? (u ? ' use' : ' waste') : ''}">${M.esc(cell.t)}</span>`;
   }).join('')}</div></div>`;
  }).join('');
  return {nb, by, nv, nu};
 };
 const BW = [8, 8, 8, 8, 16, 8], BWC = [8, 8, 8, 0.01, 1, 8];
 const draw = () => {
  const qq = Q[q];
  M.$('rc-sql').innerHTML = M.hl(qq.sql);
  const target = rows.findIndex(r => r.id === 7);
  const r1 = paint('rc-row', rowBlocks(), bl => qq.index ? bl.cells.some(c => c.rs.includes(target)) : true, qq);
  const r2 = paint('rc-col', colBlocks(), bl => qq.cols.includes(bl.col), qq);
  const put = (p, r) => {
   M.$(p + '-b').textContent = `${r.nb} / 6`;
   M.$(p + '-y').textContent = r.by + ' B';
   M.$(p + '-u').textContent = `${r.nu} / ${r.nv}`;
  };
  put('rc-row', r1); put('rc-col', r2);
  // 说明
  const paid = rows.filter(r => r.status === '已付'), sum = paid.reduce((s, r) => s + r.amount, 0);
  const r7 = rows[target];
  const rawCol = COLS.reduce((s, c) => s + 12 * c.b, 0);
  const cmpCol = colBlocks().reduce((s, b) => s + b.bytes, 0);
  let t;
  if (q === 'point') t = `<b>结果：</b>id=7 → ${r7.user}、${r7.amount}、${r7.status}、${r7.city}、${r7.date}。<br><b>行存</b>借助主键索引直接定位到第 4 块，一次读回整行，同块的另一行顺带读进来。<b>列存</b>的 6 个字段分散在 6 个列块里，要跑 6 个地方再按位置拼回一行：读了 ${r2.nv} 个值，只用到 ${r2.nu} 个。`;
  else if (q === 'agg') t = `<b>结果：</b>已付订单 ${paid.length} 笔，金额合计 ${sum}。<br><b>行存</b>只能把整张表 6 个块全读一遍，72 个值里真正用到的只有 status 和已付订单的 amount。<b>列存</b>只读 status 和 amount 两个块，其余 4 列碰都不碰。`;
  else t = `<b>结果：</b>全部 12 行。<br>两种布局都要读完所有块。列存还得把 6 列按位置重新拼成行，代价更高：列存并不是在所有场景下都更快。`;
  if (cmp) t += `<br><b>压缩：</b>按 status 排序后，这一列只剩 3 段，RLE 存成「值×次数」；city 只有 4 种取值，用 1 字节的编号代替 6 字节的汉字。列块总大小从 ${rawCol} B 降到 ${cmpCol} B（示意）。行存里不同类型的值交错排在一起，很难这样压缩。`;
  M.$('rc-say').innerHTML = t;
  scale();
 };
 const scale = () => {
  const v = +M.$('rc-n').value, N = 10 ** v, qq = Q[q], W = cmp ? BWC : BW;
  let rb, cb;
  if (q === 'point') { rb = 16384; cb = Math.min(N, 8192) * W.reduce((a, b) => a + b, 0); }
  else if (q === 'agg') { rb = N * ROWB; cb = N * (W[2] + W[3]); }
  else { rb = N * ROWB; cb = N * W.reduce((a, b) => a + b, 0); }
  const t = b => b / 500e6 * 1000; // 500MB/s 顺序读，毫秒
  M.$('rc-rb').textContent = M04.bytes(rb);
  M.$('rc-cb').textContent = M04.bytes(cb);
  M.$('rc-x').textContent = Math.abs(rb / cb - 1) < .05 ? '差不多' : rb >= cb ?`列存省 ${M.fmt(rb / cb, rb / cb < 10 ? 1 : 0)}×` : `行存省 ${M.fmt(cb / rb, cb / rb < 10 ? 1 : 0)}×`;
  M.$('rc-ns').innerHTML = `按 500MB/s 顺序读估算：行存约 ${M04.ms(t(rb))}，列存约 ${M04.ms(t(cb))}。示意假设：每行 56 字节；行存点查经主键索引只读 1 个 16KB 数据页；列存按「颗粒」读取，ClickHouse 默认每 8192 行一个颗粒，点查时每列都要读一整个颗粒${cmp ? '；压缩只算了 status 和 city 两列，真实系统还会对每列再做 LZ4 / ZSTD 压缩' : ''}。`;
 };
 M.$('rc-leg').innerHTML = COLS.map((c, i) => `<span><i class="sq sw rc-c${i}"></i>${c.n}</span>`).join('');
 M.seg('rc-q', d => { q = d.q; draw(); });
 M.$('rc-cmp').addEventListener('change', e => { cmp = e.target.checked; draw(); });
 M.range('rc-n', (v, o) => { o.textContent = M04.big(10 ** v) + ' 行'; scale(); })();
 draw();
});

// ---------- d-inv 倒排索引 ----------
M.safe('d-inv', () => {
 const STOP = new Set(['吗', '吧', '了', '的', '呀', '啊']);
 const docs = ['周末 一起 去 爬山 吗', '今晚 一起 看 电影 吧', '爬山 装备 推荐 登山鞋', '电影 票 已经 买好 了', '周末 天气 晴 适合 爬山', '推荐 一部 好看 的 电影'];
 let mode = 'and', idx;
 const toks = s => s.trim().split(/\s+/).filter(Boolean);
 const terms = d => toks(d).filter(w => !STOP.has(w));
 const build = () => {
  idx = new Map();
  docs.forEach((d, i) => {
   const tf = {};
   terms(d).forEach(w => tf[w] = (tf[w] || 0) + 1);
   Object.entries(tf).forEach(([w, c]) => { if (!idx.has(w)) idx.set(w, []); idx.get(w).push({d: i, tf: c}); });
  });
 };
 const run = () => {
  const q = [...new Set(terms(M.$('inv-q').value))];
  const found = q.filter(w => idx.has(w)), missing = q.filter(w => !idx.has(w));
  let res = [];
  if (q.length) {
   if (mode === 'and') {
    if (!missing.length) {
     const lists = found.map(w => idx.get(w).map(p => p.d)).sort((a, b) => a.length - b.length);
     res = lists.reduce((acc, l) => acc.filter(x => l.includes(x)));
    }
   } else res = [...new Set(found.flatMap(w => idx.get(w).map(p => p.d)))].sort((a, b) => a - b);
  }
  // BM25（k1 = 1.2，b = 0.75）
  const N = docs.length, lens = docs.map(d => terms(d).length), avg = lens.reduce((a, b) => a + b, 0) / N;
  const score = d => found.reduce((s, w) => {
   const pl = idx.get(w), p = pl.find(x => x.d === d);
   if (!p) return s;
   const idf = Math.log(1 + (N - pl.length + .5) / (pl.length + .5));
   return s + idf * p.tf * 2.2 / (p.tf + 1.2 * (1 - .75 + .75 * lens[d] / avg));
  }, 0);
  const ranked = res.map(d => ({d, s: score(d)})).sort((a, b) => b.s - a.s || a.d - b.d);
  const postings = found.reduce((s, w) => s + idx.get(w).length, 0);
  const flat = d => d.replace(/\s+/g, '');
  const chars = docs.reduce((s, d) => s + flat(d).length, 0);
  const likeHits = q.length ? docs.map((_, i) => i).filter(i => mode === 'and' ? q.every(w => flat(docs[i]).includes(w)) : q.some(w => flat(docs[i]).includes(w))) : [];

  // 文档
  M.$('inv-docs').innerHTML = docs.map((d, i) => `<li class="${res.includes(i) ? 'hit' : ''}">${toks(d).map(w => STOP.has(w) ? `<span class="w sw0" title="停用词，不进索引">${M.esc(w)}</span>` : q.includes(w) ? `<mark class="w">${M.esc(w)}</mark>` : `<span class="w">${M.esc(w)}</span>`).join('')}</li>`).join('');
  // 倒排表：查询词排最前，其余按文档频率
  const ents = [...idx.entries()].sort((a, b) => (q.includes(b[0]) - q.includes(a[0])) || b[1].length - a[1].length || a[0].localeCompare(b[0], 'zh'));
  M.$('inv-tbl').innerHTML = '<thead><tr><th>词</th><th>倒排列表（消息号，×词频）</th><th>文档数</th></tr></thead><tbody>'
   + ents.map(([w, pl]) => { const on = q.includes(w); return `<tr class="${on ? 'hit' : ''}"><td>${M.esc(w)}</td><td>${pl.map(p => `<span class="inv-d${on && res.includes(p.d) ? ' ok' : ''}">#${p.d + 1}${p.tf > 1 ? `<sup>×${p.tf}</sup>` : ''}</span>`).join('')}</td><td>${pl.length}</td></tr>`; }).join('')
   + '</tbody>';
  M.$('inv-hits').textContent = q.length ? res.length : '—';
  M.$('inv-ix').textContent = q.length ? `${postings} 条` : '—';
  M.$('inv-like').textContent = q.length ? `${chars * q.length} 字` : '—';
  let s;
  if (!q.length) s = '输入一个或几个词试试，词之间用空格隔开。';
  else {
   s = '';
   if (missing.length) {
    const lk = docs.map((_, i) => i).filter(i => missing.some(w => flat(docs[i]).includes(w)));
    s += `词典里没有「${missing.map(M.esc).join('」「')}」。` + (lk.length ? `可 <code>LIKE '%${M.esc(missing[0])}%'</code> 按子串能匹配到 ${lk.length} 条：倒排索引只认分词后的完整词条，能搜到什么由分词器决定（中文常用 IK、jieba 或 n-gram 切分）。` : '') + ' ';
   }
   if (found.length) {
    s += `${mode === 'and' ? '同时包含' : '包含任一'}「${found.map(M.esc).join('」「')}」：`
     + (mode === 'and' && found.length > 1 ? '从最短的倒排列表出发逐个求交集，' : mode === 'or' && found.length > 1 ? '把几条倒排列表合并（求并集），' : '直接读这个词的倒排列表，')
     + `命中 ${res.length} 条。`;
    if (ranked.length) s += ` 按 BM25 相关性排序（示意）：${ranked.map(r => `#${r.d + 1}（${r.s.toFixed(2)}）`).join(' › ')}。`;
   }
   s += ` 对比：倒排只读了 ${postings} 个倒排条目；<code>LIKE</code> 要把 ${docs.length} 条消息逐字扫一遍，按子串能匹配 ${likeHits.length} 条。消息数放大到 1 亿条，LIKE 仍要从头扫到尾，倒排读的仍然只是这几个词的列表。`;
  }
  M.$('inv-say').innerHTML = s;
 };
 build();
 M.$('inv-q').addEventListener('input', run);
 M.seg('inv-mode', d => { mode = d.m; run(); });
 M.$('inv-ex').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; M.$('inv-q').value = b.dataset.q; run(); });
 const add = () => {
  const v = M.$('inv-new').value.trim();
  if (!v) return;
  if (docs.length >= 12) { M.$('inv-say').innerHTML = '这个演示最多 12 条消息。'; return; }
  docs.push(v.replace(/\s+/g, ' '));
  M.$('inv-new').value = '';
  build(); run();
 };
 M.$('inv-add').onclick = add;
 M.$('inv-new').addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
 run();
});

// ---------- d-bp Buffer Pool ----------
M.safe('d-bp', () => {
 let size = 10, pol = 'lru', R, list, hits, acc, lastHot = null, lastEv = null;
 const youngN = () => pol === 'mid' ? Math.round(size * 5 / 8) : size;
 const reset = () => { R = M.rng(5); list = []; hits = acc = 0; lastHot = null; lastEv = null; };
 const isHot = p => p <= 6;
 const access = p => {
  acc++;
  const i = list.indexOf(p);
  if (i >= 0) { hits++; list.splice(i, 1); list.unshift(p); return true; }
  if (list.length >= size) list.pop();
  if (pol === 'lru') list.unshift(p);
  else list.splice(Math.min(list.length, youngN()), 0, p);
  return false;
 };
 const label = p => p > 100 ? 'S' + (p - 100) : 'P' + p;
 const render = () => {
  const yn = youngN();
  let h = '';
  for (let i = 0; i < size; i++) {
   const p = list[i], old = pol === 'mid' && i >= yn;
   const cap = pol === 'mid' ? (old ? 'old' : 'young') : '';
   if (p == null) { h += `<div class="bp-s empty${old ? ' old' : ''}">·<small>${cap || '空'}</small></div>`; continue; }
   const c = p > 100 ? 'scan' : isHot(p) ? 'hot' : 'warm';
   h += `<div class="bp-s ${c}${old ? ' old' : ''}">${label(p)}<small>${cap || '&nbsp;'}</small></div>`;
  }
  M.$('bp-slots').innerHTML = h;
  M.$('bp-hr').textContent = acc ? M.pct(hits / acc, 0) : '—';
  M.$('bp-last').textContent = lastHot == null ? '—' : M.pct(lastHot, 0);
  M.$('bp-ev').textContent = lastEv == null ? '—' : lastEv + ' 个';
 };
 const say = (h, p) => { M.$('bp-say').innerHTML = `<h4>${h}</h4><p>${p}</p>`; };
 const hotCount = () => list.filter(isHot).length;

 M.$('bp-hot').onclick = () => {
  let h = 0;
  for (let i = 0; i < 50; i++) { const p = R() < .85 ? 1 + Math.floor(R() * 6) : 7 + Math.floor(R() * 14); if (access(p)) h++; }
  lastHot = h / 50;
  say(`热点访问 50 次：命中 ${h} 次`, `85% 的请求落在 6 个热点页上（红色），其余落在 14 个普通页上。热点页一直被访问，所以总待在链表前部，不会被淘汰。`);
  M04.log('bp-log', `热点访问 ×50：命中 ${h}（${M.pct(lastHot, 0)}）`, lastHot > .7 ? 'good' : 'bad');
  render();
 };
 M.$('bp-scan').onclick = () => {
  const before = hotCount();
  for (let i = 1; i <= 40; i++) access(100 + i);
  lastEv = before - hotCount();
  if (pol === 'lru') say('全表扫描 40 页', `40 个只用一次的扫描页依次挤到链表头部，把 <b>${lastEv}</b> 个热点页从末尾挤了出去。扫描本身用完就不再需要这些页，接下来的热点访问却要重新从磁盘读回来。再点一次「热点访问」看看命中率。`);
  else say('全表扫描 40 页（冷热分区）', `扫描页只进入冷区（old）头部，还没等到第二次访问就从冷区尾部被淘汰了，热区（young）里的热点页${lastEv ? `只被挤掉 ${lastEv} 个` : '一个都没动'}。再点「热点访问」，命中率基本不受影响。`);
  M04.log('bp-log', `全表扫描 40 页：挤掉热点页 ${lastEv} 个`, lastEv ? 'bad' : 'good');
  render();
 };
 const restart = msg => { reset(); M04.clearLog('bp-log'); say(msg, '缓冲池是空的。先点两三次「热点访问」让它热起来。'); render(); };
 M.$('bp-reset').onclick = () => restart('清空重来');
 M.seg('bp-pol', d => { pol = d.p; restart(pol === 'lru' ? '朴素 LRU' : '冷热分区 LRU'); if (pol === 'mid') say('冷热分区 LRU', `前 ${youngN()} 格是热区（young），后 ${size - youngN()} 格是冷区（old，虚线）。新读入的页先放到冷区头部，在冷区里再次被访问才晋升到热区。先点两三次「热点访问」，再做全表扫描。`); });
 M.range('bp-sz', (v, o) => { o.textContent = v + ' 页'; if (v !== size) { size = v; restart(`缓冲池改成 ${v} 页`); } })();
 reset();
 say('缓冲池是空的', '先点两三次「热点访问」让它热起来，再试「全表扫描」。');
 render();
});
