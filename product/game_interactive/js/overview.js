// 总览：核心架构环、模块简介、定位、成功模型、演化、学科、知识地图
(() => {
const {$, qa, S, esc, svgSize, watch, safe, range, seg, fmt, clamp, chip, mod, RM} = M;
const PRIO_T = ['', '第一优先级：决定游戏是否值得玩', '第二优先级：把创意转化成可用产品并验证', '第三优先级：决定产品能否持续发展'];

// 箭头标记：每种颜色一个
const markers = (svg, list) => {
 const defs = S('defs', {}, svg);
 list.forEach(([id, c]) => {
  const m = S('marker', {id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse'}, defs);
  S('path', {d: 'M0,0 L10,5 L0,10 z', style: `fill:${c}`}, m);
 });
};
// 从矩形边缘出发的线段端点
const edgePt = (a, b, hw, hh) => {
 const dx = b[0] - a[0], dy = b[1] - a[1];
 const t = Math.min(hw / Math.abs(dx || 1e-9), hh / Math.abs(dy || 1e-9));
 return [a[0] + dx * t, a[1] + dy * t];
};

// ===== 模块简介 =====
safe('intro', () => {
 qa('.intro[data-m]').forEach(box => {
  const m = mod(box.dataset.m);
  const dep = m.dep.length ? m.dep.map(chip).join('') : '<span class="mute">起点模块</span>';
  box.innerHTML = `<p class="lead">${m.lead}</p>
   <div class="hs"><b>${m.en}</b>
    <dl class="io"><dt>输入</dt><dd>${m.in}</dd><dt>输出</dt><dd>${m.out}</dd><dt>依赖</dt><dd>${dep}</dd><dt>优先级</dt><dd><span class="prio p${D.PRIO[m.id]}">${PRIO_T[D.PRIO[m.id]]}</span></dd></dl></div>`;
 });
});

// ===== 首屏：10.2 游戏设计核心架构图 =====
safe('d-core', () => {
 const svg = $('core-svg');
 const N = {
  A: ['目标玩家', 78, 40], B: ['主题与幻想', 204, 40], C: ['核心目标', 330, 40], D: ['游戏规则', 330, 110],
  E: ['玩家操作', 330, 185], F: ['状态变化', 452, 262], G: ['实时反馈', 420, 376], H: ['奖励与结果', 240, 376],
  I: ['下一次挑战', 208, 262], J: ['长期进度', 96, 190], K: ['社交和分享', 96, 432]
 };
 const LOOP = {spine: 'var(--ink)', core: 'var(--red)', long: 'var(--slate)', soc: 'var(--ochre)'};
 const E = [
  ['A','B','spine'],['B','C','spine'],['C','D','spine'],['D','E','spine'],
  ['E','F','core'],['F','G','core'],['G','H','core'],['H','I','core'],['I','E','core'],
  ['H','J','long'],['J','C','long'],['H','K','soc'],['K','A','soc']
 ];
 const STEPS = [
  ['A', '目标玩家', '一切从「为谁做」开始。目标玩家的需求、能力和使用场景，决定了后面每一个设计选择。', ['m01']],
  ['B', '游戏主题与幻想', '题材和幻想让玩家愿意点开、愿意代入。Malone 把「幻想」列为内在动机的三个维度之一。', ['m01','m03']],
  ['C', '核心目标', '玩家在游戏里想达成什么？目标要明确：清晰目标也是心流的条件之一。', ['m02','m03']],
  ['D', '游戏规则', '规则定义玩家能做什么、资源和限制是什么、怎样算赢怎样算输。简单规则也能产生复杂变化。', ['m02']],
  ['E', '玩家操作', '点击、滑动、拖拽、长按……哪一种操作最能体现游戏本身的乐趣？', ['m02','m05']],
  ['F', '游戏状态变化', '系统计算规则，局面随之改变。玩家开始预测变化、规划下一步：这就是 MDA 里的「动态」。', ['m02','m07']],
  ['G', '实时反馈', '动画、声音、分数要立刻告诉玩家「发生了什么」。反馈的手感常被低估，却能决定一款游戏「爽」不「爽」。', ['m05','m03']],
  ['H', '奖励与结果', '成功或失败、分数、奖励。奖励是否与玩家行为对应？结果从这里分出三条回路。', ['m04']],
  ['I', '内圈：下一次挑战', '奖励后马上出现新的挑战，回到操作：这是即时操作循环和单局循环，回答「为什么愿意再玩一局」。', ['m02']],
  ['J', '中圈：长期进度', '结果积累成进度，解锁新内容、带来新目标，再回到核心目标：回答「为什么明天还想回来」。', ['m04']],
  ['K', '外圈：社交和分享', '值得展示的结果被分享出去，带来新的目标玩家：传播本身成为游戏的一部分。', ['m08']]
 ];
 const IN = {A: 'K', B: 'A', C: 'B', D: 'C', E: 'D', F: 'E', G: 'F', H: 'G', I: 'H', J: 'H', K: 'H'};
 svg.innerHTML = '';
 markers(svg, Object.entries(LOOP).map(([k, c]) => ['core-' + k, c]).concat([['core-hot', 'var(--red)']]));
 const ge = S('g', {}, svg), gn = S('g', {}, svg);
 const hw = 50, hh = 15, CX = 330, CY = 290;
 const els = {};
 E.forEach(([a, b, t]) => {
  const pa = [N[a][1], N[a][2]], pb = [N[b][1], N[b][2]];
  let d;
  if (a === 'K' && b === 'A') d = `M${pa[0] - hw},${pa[1]} L18,${pa[1]} L18,${pb[1]} L${pb[0] - hw - 2},${pb[1]}`;
  else if (t === 'core') {
   const s = edgePt(pa, pb, hw + 2, hh + 3), e = edgePt(pb, pa, hw + 4, hh + 4);
   const mx = (s[0] + e[0]) / 2, my = (s[1] + e[1]) / 2, ox = mx - CX, oy = my - CY, l = Math.hypot(ox, oy) || 1;
   d = `M${s[0]},${s[1]} Q${mx + ox / l * 24},${my + oy / l * 24} ${e[0]},${e[1]}`;
  } else {
   const s = edgePt(pa, pb, hw + 2, hh + 3), e = edgePt(pb, pa, hw + 4, hh + 4);
   d = `M${s[0]},${s[1]} L${e[0]},${e[1]}`;
  }
  els[a + b] = S('path', {d, class: 'cedge', style: `stroke:${LOOP[t]}`, 'marker-end': `url(#core-${t})`}, ge);
 });
 [['即时 / 单局循环', CX, CY + 4, 'var(--red)'], ['长期循环', 150, 300, 'var(--slate)'], ['社交循环', 40, 250, 'var(--ochre)']].forEach(([t, x, y, c]) => {
  const tx = S('text', {x, y, 'text-anchor': 'middle', 'font-size': 12, style: `fill:${c};font-weight:600`, text: t}, gn);
  if (t === '社交循环') tx.setAttribute('transform', `rotate(-90 ${x} ${y})`);
 });
 const nodes = {};
 Object.entries(N).forEach(([k, [t, x, y]]) => {
  const g = S('g', {class: 'cnode', tabindex: 0, role: 'button', 'aria-label': t}, gn);
  S('rect', {x: x - hw, y: y - hh, width: hw * 2, height: hh * 2}, g);
  S('text', {x, y: y + 4.5, 'text-anchor': 'middle', 'font-size': 13.5, text: t}, g);
  g.addEventListener('click', () => go(STEPS.findIndex(s => s[0] === k)));
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(STEPS.findIndex(s => s[0] === k)); } });
  nodes[k] = g;
 });
 let i = 0, timer = null;
 const go = n => {
  i = (n + STEPS.length) % STEPS.length;
  const [k, h, d, ms] = STEPS[i];
  Object.entries(nodes).forEach(([kk, g]) => g.classList.toggle('on', kk === k));
  Object.entries(els).forEach(([ab, p]) => {
   const hot = ab === IN[k] + k || (k === 'I' && ab === 'IE') || (k === 'J' && ab === 'JC') || (k === 'K' && ab === 'KA');
   p.classList.toggle('hot', hot);
  });
  $('core-n').textContent = `第 ${i + 1} / ${STEPS.length} 步`;
  $('core-h').textContent = h;
  $('core-d').textContent = d;
  $('core-m').innerHTML = ms.map(chip).join('') + (i === STEPS.length - 1 ? '<p class="small" style="margin:6px 0 0">游戏体验不是由单个功能决定的，而是由机制、反馈、奖励、成长和社交形成的系统决定的。</p>' : '');
 };
 const stop = () => { clearInterval(timer); timer = null; $('core-play').setAttribute('aria-pressed', 'false'); $('core-play').textContent = '自动播放'; };
 $('core-next').onclick = () => { stop(); go(i + 1); };
 $('core-prev').onclick = () => { stop(); go(i - 1); };
 $('core-play').onclick = () => {
  if (timer) return stop();
  $('core-play').setAttribute('aria-pressed', 'true'); $('core-play').textContent = '暂停';
  timer = setInterval(() => go(i + 1), 2600);
 };
 go(0);
});

// ===== 1.1 双层范围 =====
safe('scope', () => {
 const T = [
  `<h5>产品层：研究休闲、轻量、短局、低门槛的游戏产品</h5><p>关心的是玩家体验本身：规则是否一看就懂、一局是否短而完整、失败后是否愿意马上再来。这些问题和在哪个平台发布关系不大。</p>`,
  `<h5>平台层：研究不同平台的技术和商业约束</h5><div class="row" style="gap:6px;margin-bottom:6px"><span class="pill">微信小游戏</span><span class="pill">抖音小游戏</span><span class="pill">网页小游戏</span><span class="pill">手机 App 休闲游戏</span></div><p>它们都在研究范围内，但运行环境和分发方式并不相同。当前暂不限定具体平台和品类，避免过早把研究限制在某一种游戏或某一个技术框架上。</p>`
 ];
 const show = n => { $('plats').innerHTML = T[n]; qa('#scope .scp').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === n)); };
 $('scope').addEventListener('click', e => { const b = e.target.closest('.scp'); if (b) show(+b.dataset.i); });
 show(0);
});

// ===== 1.3 产品成功模型 =====
safe('d-success', () => {
 const svg = $('sc-svg');
 const F = [['sc-a', '玩家价值', '玩家价值不足，用户没有理由开始。'], ['sc-b', '产品与渠道匹配', '产品与渠道不匹配，好的产品也可能找不到用户。'], ['sc-c', '持续体验', '持续体验不足，用户很难留下。'], ['sc-d', '商业可持续性', '商业模式不成立，产品难以持续投入和维护。']];
 const P = [[9, 1.5, 8, 6], [5, 9, 1.5, 6], [6, 6, 6, 6]];
 const v = () => F.map(f => +$(f[0]).value);
 const draw = () => {
  const x = v();
  F.forEach((f, k) => { document.querySelector(`output[for="${f[0]}"]`).textContent = x[k].toFixed(1); });
  const mul = x.reduce((a, b) => a * b / 10, 10) * 10, add = x.reduce((a, b) => a + b, 0) / 4 * 10;
  const [w, H] = svgSize(svg, 270);
  svg.innerHTML = '';
  const L = 18, R = w - 12, top = 26, base = H - 44, y = s => base - s / 100 * (base - top);
  const bars = [...F.map((f, k) => [f[1], x[k] * 10, 'var(--slate)']), null, ['乘法模型', mul, 'var(--red)'], ['简单平均', add, 'var(--rule)']];
  const bw = (R - L) / bars.length;
  [0, 50, 100].forEach(t => { S('line', {x1: L, x2: R, y1: y(t), y2: y(t), style: 'stroke:var(--rule)', 'stroke-dasharray': t ? '3 3' : ''}, svg); });
  const minK = x.indexOf(Math.min(...x));
  bars.forEach((b, k) => {
   if (!b) { S('text', {x: L + bw * (k + .5), y: y(50), 'text-anchor': 'middle', 'font-size': 22, style: 'fill:var(--mute)', text: '→'}, svg); return; }
   const bx = L + bw * k + bw * .16, ww = bw * .68;
   S('rect', {x: bx, y: y(b[1]), width: ww, height: Math.max(0, base - y(b[1])), style: `fill:${k === minK ? 'var(--ochre)' : b[2]}`}, svg);
   S('text', {x: bx + ww / 2, y: y(b[1]) - 6, 'text-anchor': 'middle', 'font-size': 13, style: 'fill:var(--ink);font-weight:600', text: fmt(b[1], 0)}, svg);
   const lab = S('text', {x: bx + ww / 2, y: base + 16, 'text-anchor': 'middle', 'font-size': w < 520 ? 10.5 : 12, style: 'fill:var(--mute)'}, svg);
   (w < 520 && b[0].length > 4 ? [b[0].slice(0, 4), b[0].slice(4)] : [b[0]]).forEach((t, j) => S('tspan', {x: bx + ww / 2, dy: j ? 13 : 0, text: t}, lab));
  });
  const gap = add - mul;
  $('sc-say').innerHTML = `<b>最短的板：${F[minK][1]}</b>${F[minK][2]} 乘法模型给出 <b>${fmt(mul, 0)}</b>，简单平均却是 <b>${fmt(add, 0)}</b>${gap > 15 ? '：平均分掩盖了短板，乘法模型下任何一项接近 0，整体都会被拖到接近 0。' : '。各项都不差时，两种算法差距不大。'}`;
 };
 F.forEach(f => $(f[0]).addEventListener('input', draw));
 qa('#sc-pre button').forEach(b => b.addEventListener('click', () => { P[+b.dataset.p].forEach((n, k) => $(F[k][0]).value = n); draw(); }));
 watch(svg, draw); draw();
});

// ===== 2.1 演化 + 2.2 六个特征 =====
safe('d-era', () => {
 const FEAT = [
  ['低进入成本', '无须复杂学习即可开始', '首次启动要尽可能直接'],
  ['快速获得反馈', '操作后很快得到结果', '必须重视操作响应和反馈'],
  ['短周期体验', '一局可以在较短时间内完成', '单局需要有完整体验'],
  ['易于重复', '用户可以重新挑战', '核心循环必须足够有趣'],
  ['可扩展性', '可以增加关卡、玩法、皮肤、挑战', '需要考虑长期内容结构'],
  ['易于传播', '可以展示结果、挑战朋友', '分享机制应与游戏体验自然结合']
 ];
 const ERA = [
  ['街机游戏时代', '规则简单、即时反馈、分数竞争、快速重复挑战', '容易开始，逐渐提高难度', [1, 3]],
  ['PC 与网页休闲游戏时代', '低门槛、即开即玩、简单交互、短时间娱乐', '降低安装、学习和操作成本', [0, 2]],
  ['智能手机与移动游戏时代', '触摸交互、碎片化时间、免费游戏、关卡和成长系统', '围绕移动端场景设计交互和持续进度', [2, 4]],
  ['社交与免费游戏时代', '排行榜、好友竞争、收集、虚拟道具、广告和内购', '在游戏本身之外，形成持续参与的理由', [4, 5]],
  ['平台生态与短视频时代', '即点即玩、内容推荐、视频展示、创作者传播、社交分享', '把游戏体验和用户获取渠道结合起来', [0, 5]]
 ];
 $('era-bar').innerHTML = ERA.map((e, i) => `<button class="era" data-i="${i}" aria-pressed="false"><b>${i + 1}</b><span>${e[0]}</span></button>`).join('');
 $('feats').innerHTML = FEAT.map((f, i) => `<div class="feat" data-i="${i}"><b>${f[0]}</b><span>${f[1]}</span><i>→ ${f[2]}</i></div>`).join('');
 const show = i => {
  const e = ERA[i];
  qa('#era-bar .era').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i));
  qa('#feats .feat').forEach(f => f.classList.toggle('on', e[3].includes(+f.dataset.i)));
  $('era-body').innerHTML = `<dl class="cfield"><dt>核心特征</dt><dd>${e[1]}</dd></dl><dl class="cfield"><dt>设计思想</dt><dd><b>${e[2]}</b></dd></dl>
   <dl class="cfield"><dt>强化了</dt><dd>${e[3].map(k => `<span class="pill">${FEAT[k][0]}</span>`).join('')}<span class="small">（下方高亮）</span></dd></dl>
   ${i === 4 ? '<p class="note" style="margin-top:8px"><b>值得重点研究的变化</b>传统游戏要玩家主动去找，平台型小游戏则可能直接嵌入用户已有的内容消费、搜索和社交场景。以 TikTok Mini Games 为例，官方文档列出的入口包括搜索、最近玩过、短视频嵌入、创作者视频、推荐入口和好友分享，平台也提供广告、内购和运营分析能力。竞争因此不只发生在游戏之间，还发生在用户注意力和内容分发渠道之间。</p>' : ''}`;
 };
 $('era-bar').addEventListener('click', e => { const b = e.target.closest('.era'); if (b) show(+b.dataset.i); });
 show(4);
});

// ===== 2.3 跨学科 =====
safe('d-disc', () => {
 const svg = $('disc-svg');
 const DS = [
  ['心理学', '理解动机、注意力、成就感和情绪', ['m03','m01']],
  ['认知科学', '理解学习、记忆、感知和认知负荷', ['m03','m05']],
  ['游戏设计', '设计规则、玩法、挑战与游戏系统', ['m02','m04']],
  ['数学与统计学', '游戏概率、难度、随机性、实验分析', ['m02','m06']],
  ['经济学', '虚拟经济、激励、资源配置、商业模式', ['m04','m08']],
  ['计算机科学', '游戏引擎、算法、图形、网络、数据', ['m07']],
  ['交互设计', '操作、反馈、视觉信息和易用性', ['m05']],
  ['市场营销', '用户获取、产品定位、传播和转化', ['m01','m08']],
  ['产品管理', '需求验证、迭代、指标和资源分配', ['m06','m01']]
 ];
 const cx = 260, cy = 200, R = 150;
 svg.innerHTML = '';
 S('circle', {cx, cy, r: R, style: 'fill:none;stroke:var(--rule)', 'stroke-dasharray': '4 4'}, svg);
 S('circle', {cx, cy, r: 62, style: 'fill:var(--ink)'}, svg);
 const ct = S('text', {x: cx, y: cy - 4, 'text-anchor': 'middle', 'font-size': 15, class: 'serif', style: 'fill:var(--bg);font-weight:600'}, svg);
 S('tspan', {x: cx, dy: 0, text: '小游戏'}, ct); S('tspan', {x: cx, dy: 19, text: '研究'}, ct);
 const gs = DS.map((d, i) => {
  const a = -Math.PI / 2 + i / DS.length * Math.PI * 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
  S('line', {x1: cx + 62 * Math.cos(a), y1: cy + 62 * Math.sin(a), x2: x, y2: y, class: 'dspoke'}, svg);
  const g = S('g', {class: 'dnode', tabindex: 0, role: 'button', 'aria-label': d[0]}, svg);
  const w = d[0].length * 14 + 20;
  S('rect', {x: x - w / 2, y: y - 15, width: w, height: 30}, g);
  S('text', {x, y: y + 5, 'text-anchor': 'middle', 'font-size': 13.5, text: d[0]}, g);
  const act = () => show(i);
  g.addEventListener('click', act);
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
  return g;
 });
 const spokes = qa('.dspoke', svg);
 const show = i => {
  gs.forEach((g, k) => g.classList.toggle('on', k === i));
  spokes.forEach((s, k) => s.classList.toggle('on', k === i));
  const d = DS[i];
  $('disc-say').innerHTML = `<p class="sn">学科 ${i + 1} / ${DS.length}</p><h4>${d[0]}</h4><p>${d[1]}。</p><p style="margin-top:6px">主要服务：${d[2].map(chip).join('')}</p>`;
 };
 show(2);
});

// ===== 3 / 10.1 知识地图 =====
safe('d-map', () => {
 const svg = $('map-svg');
 const MAPN = {m01: '玩家与市场', m02: '核心玩法', m03: '玩家心理', m04: '内容与经济', m05: '交互与视听', m06: '验证与数据', m07: '技术架构', m08: '增长与商业化'};
 const FILT = [['all', '全部'], ['p1', '第一优先级'], ['p2', '第二优先级'], ['p3', '第三优先级'], ['A', '专题 A'], ['B', '专题 B'], ['C', '专题 C']];
 $('map-filter').insertAdjacentHTML('beforeend', `<div class="seg">${FILT.map(([k, t], i) => `<button class="b sm" data-f="${k}" aria-pressed="${!i}">${t}</button>`).join('')}</div>`);
 let mode = 'main', filt = 'all', sel = null;
 const inF = id => filt === 'all' ? true : filt[0] === 'p' ? D.PRIO[id] === +filt[1] : D.TOPICS.find(t => t.k === filt).mods.includes(id);
 const edges = () => mode === 'main' ? D.EDGES : D.CROSS;
 const draw = () => {
  const [w, H] = svgSize(svg, ww => ww < 480 ? 560 : Math.min(560, Math.max(400, ww * .78)));
  svg.innerHTML = '';
  markers(svg, [['mp-n', 'var(--mute)'], ['mp-h', 'var(--red)'], ['mp-i', 'var(--slate)']]);
  const cx = w / 2, cy = H / 2, rx = Math.min(w / 2 - (w < 480 ? 46 : 78), 250), ry = H / 2 - (w < 480 ? 24 : 40);
  const bw = w < 480 ? 86 : 132, bh = w < 480 ? 36 : 42;
  const pos = {};
  D.MODULES.forEach((m, i) => { const a = -Math.PI / 2 + i / 8 * Math.PI * 2; pos[m.id] = [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  const ge = S('g', {}, svg), gl = S('g', {}, svg), gn = S('g', {}, svg);
  edges().forEach(([a, b, lab]) => {
   const pa = pos[a], pb = pos[b];
   const s = edgePt(pa, pb, bw / 2 + 3, bh / 2 + 3), e = edgePt(pb, pa, bw / 2 + 6, bh / 2 + 6);
   const mx = (s[0] + e[0]) / 2, my = (s[1] + e[1]) / 2, dx = e[0] - s[0], dy = e[1] - s[1], l = Math.hypot(dx, dy) || 1;
   const k = .12 * l, qx = mx - dy / l * k, qy = my + dx / l * k;
   const st = !sel ? '' : a === sel ? 'out' : b === sel ? 'in' : 'off';
   const fo = !sel && (!inF(a) || !inF(b)) ? ' faint' : '';
   S('path', {d: `M${s[0]},${s[1]} Q${qx},${qy} ${e[0]},${e[1]}`, class: `medge ${st}${fo}`, 'marker-end': `url(#mp-${st === 'out' ? 'h' : st === 'in' ? 'i' : 'n'})`}, ge);
   if (st === 'out' || st === 'in') {
    const tx = .25 * s[0] + .5 * qx + .25 * e[0], ty = .25 * s[1] + .5 * qy + .25 * e[1];
    const t = S('text', {x: tx, y: ty + 4, 'text-anchor': 'middle', 'font-size': 12, class: 'mlab ' + st, text: lab}, gl);
    const bb = t.getBBox();
    gl.insertBefore(S('rect', {x: bb.x - 4, y: bb.y - 2, width: bb.width + 8, height: bb.height + 4, class: 'mlabbg'}), t);
   }
  });
  D.MODULES.forEach(m => {
   const [x, y] = pos[m.id];
   const nb = sel && sel !== m.id && !edges().some(([a, b]) => (a === sel && b === m.id) || (b === sel && a === m.id));
   const g = S('g', {class: `mnode${sel === m.id ? ' sel' : ''}${!inF(m.id) || nb ? ' fade' : ''}${filt !== 'all' && inF(m.id) ? ' hi' : ''}`, tabindex: 0, role: 'button', 'aria-label': m.n + ' ' + m.name}, gn);
   S('rect', {x: x - bw / 2, y: y - bh / 2, width: bw, height: bh}, g);
   S('text', {x: x - bw / 2 + (w < 480 ? 7 : 10), y: y + 6, 'font-size': w < 480 ? 16 : 18, class: 'serif num', text: m.n}, g);
   S('text', {x: x - bw / 2 + (w < 480 ? 32 : 38), y: y + 5, 'font-size': w < 480 ? 13 : 14, class: 'nm', text: w < 480 ? m.short : MAPN[m.id]}, g);
   const act = () => { sel = sel === m.id ? null : m.id; draw(); say(); };
   g.addEventListener('click', act);
   g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
  });
 };
 const say = () => {
  if (!sel) {
   const t = D.TOPICS.find(t => t.k === filt);
   $('map-say').innerHTML = filt === 'all'
    ? `<p class="sn">${mode === 'main' ? '10.1 宏观总览图：10 条主关系' : '6.5 跨模块关联：11 条'}</p><h4>点一个模块看详情</h4><p>${mode === 'main' ? '注意两条回流：06 验证会回到 01 和 02，08 运营数据又回到 06。整张图是一个闭环，不是一条流水线。' : '这些关联解释了为什么不能把模块分给不同的人各干各的：玩法决定心流，进度结构影响商业化，实验需要技术先埋好动态配置和数据采集。'}</p>`
    : filt[0] === 'p'
     ? `<p class="sn">6.7 研究精力的分配</p><h4>${PRIO_T[+filt[1]]}</h4><p>这是研究精力的分配建议，不代表实际开发中可以等前面全部完成后再考虑技术和运营。</p>`
     : `<p class="sn">纵深专题 ${t.k}</p><h4>${t.name}</h4><p>${t.body}</p><p class="small" style="margin-top:6px">它解决的是：${t.solve}</p>`;
   return;
  }
  const m = mod(sel), E = edges();
  const out = E.filter(e => e[0] === sel), inn = E.filter(e => e[1] === sel);
  const li = (arr, k, cls) => arr.length ? arr.map(e => `<li><span class="${cls}">${k === 1 ? '→' : '←'}</span> ${chip(e[k])} ${esc(mode === 'main' ? e[2] : e[2] + '：' + e[3])}</li>`).join('') : '<li class="mute">（这种连线模式下没有）</li>';
  $('map-say').innerHTML = `<p class="sn">模块 ${m.n} · ${PRIO_T[D.PRIO[m.id]].split('：')[0]}</p><h4>${m.name}</h4><p>${m.q}</p>
   <dl class="io"><dt>输入</dt><dd>${m.in}</dd><dt>输出</dt><dd>${m.out}</dd></dl>
   <h5 class="mh5">影响谁</h5><ul class="mlist">${li(out, 1, 'red')}</ul><h5 class="mh5">被谁影响</h5><ul class="mlist">${li(inn, 0, 'sl')}</ul>
   <p style="margin-top:8px"><a href="#${m.id}">跳到模块 ${m.n} ↓</a></p>`;
 };
 seg('map-filter', d => { filt = d.f; sel = null; draw(); say(); });
 seg('map-mode', d => { mode = d.m; draw(); say(); });
 watch(svg, draw); draw(); say();
});
})();
