// 模块 05–08 的演示
(() => {
const {$, qa, S, esc, svgSize, watch, safe, range, seg, fmt, pct, clamp, lin, poly, gauss, ncdf, nq} = M;
const RM = M.RM;

// ===== 05 限界上下文 =====
safe('d-ctx', () => {
 const C = {
  acc: ['账号与身份', 130, 70, '登录身份', '账户', '手机号、密码哈希、登录设备', '账户', ['用户已注册', '账户已注销']],
  safe: ['内容安全', 380, 60, '被审核内容的来源', '审核记录', '风险等级、命中规则', '审核案件', ['内容已拦截', '需人工复核']],
  role: ['角色', 630, 70, '角色的创建者或使用者', '角色', '性格设定、语气、头像', '角色', ['角色已发布', '角色设定已修改']],
  chat: ['会话与消息', 380, 190, '对话参与者', '会话、消息', '消息内容、发送时间', '会话（含最近消息）', ['消息已发送', '回复已生成']],
  bill: ['计费与订阅', 130, 310, '付款方', '订阅、账单', '套餐、金额、额度', '订阅', ['订阅已开通', '额度已用尽']],
  mem: ['记忆', 630, 310, '记忆的主人', '记忆条目', '事实摘要、重要度、来源消息', '用户记忆库', ['记忆已写入', '记忆已遗忘']]
 };
 const LK = [
  ['acc', 'chat', '上游 → 下游：会话只引用用户 ID'],
  ['chat', 'safe', '同步调用：发送前检查；对第三方审核服务加防腐层'],
  ['role', 'chat', '上游提供角色设定（发布语言）'],
  ['chat', 'mem', '检索接口 + 订阅「消息已发送」事件'],
  ['chat', 'bill', '订阅「回复已生成」事件扣减额度'],
  ['acc', 'bill', '订阅「用户已注册」事件开通免费套餐']
 ];
 const FLOW = [
  [['chat'], [], '① 用户发送一条消息：命令进入「会话与消息」。'],
  [['chat', 'safe'], [1], '② 会话同步调用「内容安全」检查消息，命中规则就拦截并发出「内容已拦截」。'],
  [['chat', 'mem'], [3], '③ 生成回复前，会话向「记忆」检索与这条消息相关的记忆，注入上下文。'],
  [['chat', 'role'], [2], '④ 结合「角色」的性格设定，模型生成回复，会话发出事件「回复已生成」。'],
  [['chat', 'bill'], [4], '⑤ 「计费与订阅」订阅「回复已生成」，扣减额度；额度用尽时发出「额度已用尽」。'],
  [['mem', 'chat'], [3], '⑥ 「记忆」异步订阅「消息已发送」，从新消息里提取事实，写入记忆库，发出「记忆已写入」。']
 ];
 const svg = $('cx-svg');
 svg.setAttribute('viewBox', '0 0 760 370');
 const lines = LK.map(([a, b, t]) => { const p = S('line', {x1: C[a][1], y1: C[a][2], x2: C[b][1], y2: C[b][2], class: 'cl'}, svg); S('title', {text: t}, p); return p; });
 LK.forEach(([a, b, t]) => { const mx = (C[a][1] + C[b][1]) / 2, my = (C[a][2] + C[b][2]) / 2; S('text', {x: mx, y: my - 5, 'text-anchor': 'middle', 'font-size': 10.5, style: 'fill:var(--mute)', text: t.split('：')[0]}, svg); });
 const G = {};
 Object.entries(C).forEach(([k, c]) => {
  const w = k === 'chat' ? 200 : 170, h = k === 'chat' ? 64 : 52;
  const g = S('g', {class: 'cx', tabindex: 0, role: 'button', 'aria-label': c[0]}, svg);
  S('rect', {x: c[1] - w / 2, y: c[2] - h / 2, width: w, height: h, rx: 4, 'stroke-dasharray': '6 3'}, g);
  S('text', {x: c[1], y: c[2] - 3, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, text: c[0]}, g);
  S('text', {x: c[1], y: c[2] + 15, 'text-anchor': 'middle', 'font-size': 11.5, text: `「用户」= ${c[3]}`}, g);
  g.addEventListener('click', () => pick(k));
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(k); } });
  G[k] = g;
 });
 let cur = 'chat';
 const pick = k => {
  cur = k;
  Object.entries(G).forEach(([kk, g]) => g.classList.toggle('sel', kk === k));
  const c = C[k];
  const rel = LK.filter(l => l[0] === k || l[1] === k).map(l => `<li>${C[l[0] === k ? l[1] : l[0]][0]}：${l[2]}</li>`).join('');
  $('cx-info').innerHTML = `<p class="sn">限界上下文</p><h4>${c[0]}</h4><dl class="ddd"><dt>通用语言</dt><dd>这里说「用户」，指的是<b>${c[3]}</b></dd><dt>实体</dt><dd>${c[4]}</dd><dt>值对象</dt><dd>${c[5]}</dd><dt>聚合</dt><dd>${c[6]}</dd><dt>领域事件</dt><dd>${c[7].map(e => `<span class="ev">${e}</span>`).join('')}</dd><dt>上下文映射</dt><dd><ul style="margin:0;padding-left:1.1em">${rel}</ul></dd></dl>`;
 };
 let playing = null;
 const flash = (ks, ls) => {
  Object.entries(G).forEach(([kk, g]) => g.classList.toggle('flash', ks.includes(kk)));
  lines.forEach((l, i) => l.classList.toggle('hot', ls.includes(i)));
 };
 $('cx-play').onclick = () => {
  if (playing) { clearTimeout(playing); playing = null; flash([], []); $('cx-play').textContent = '播放事件流'; $('cx-ev').textContent = ''; return; }
  let i = 0;
  $('cx-play').textContent = '停止';
  const stepf = () => {
   if (i >= FLOW.length) { playing = null; $('cx-play').textContent = '再播一次'; flash([], []); return; }
   const [ks, ls, t] = FLOW[i++];
   flash(ks, ls); $('cx-ev').textContent = t;
   playing = setTimeout(stepf, RM() ? 3600 : 2600);
  };
  stepf();
 };
 pick('chat');
});

// ===== 05 模块划分实验 =====
safe('d-mod', () => {
 const DOM = ['消息', '角色', '记忆', '订阅'], LAY = ['接口', '逻辑', '存储'];
 const N = []; DOM.forEach((d, di) => LAY.forEach((l, li) => N.push({name: d + l, d: di, l: li})));
 const id = (d, l) => d * 3 + l;
 const E = [];
 DOM.forEach((_, d) => { E.push([id(d, 0), id(d, 1)]); E.push([id(d, 1), id(d, 2)]); });
 E.push([id(0, 1), id(1, 1)], [id(0, 1), id(2, 1)], [id(0, 1), id(3, 1)], [id(2, 1), id(1, 1)]);
 const REQ = [
  ['记忆支持「遗忘」', [id(2, 0), id(2, 1), id(2, 2)]],
  ['订阅新增年付', [id(3, 0), id(3, 1), id(3, 2)]],
  ['把关系型数据库换成另一种', [id(0, 2), id(1, 2), id(2, 2), id(3, 2)]]
 ];
 const PRE = {layer: N.map(n => n.l), domain: N.map(n => n.d), mess: [2, 0, 3, 1, 3, 0, 0, 2, 1, 3, 1, 2]};
 const COL = ['var(--slate)', 'var(--red)', 'var(--ochre)', 'var(--green)'];
 let asg = PRE.layer.slice(), req = 0;
 const svg = $('md-svg');
 const modName = m => {
  const mem = N.filter((_, i) => asg[i] === m);
  if (!mem.length) return '（空）';
  if (mem.every(n => n.d === mem[0].d)) return DOM[mem[0].d] + '模块';
  if (mem.every(n => n.l === mem[0].l)) return LAY[mem[0].l] + '层';
  return '混合模块';
 };
 const draw = () => {
  const rows = Math.max(3, ...[0, 1, 2, 3].map(m => asg.filter(a => a === m).length));
  const [w, H] = svgSize(svg, 58 + rows * 40);
  svg.innerHTML = '';
  const cw = w / 4, pos = {};
  [0, 1, 2, 3].forEach(m => {
   S('rect', {x: m * cw + 4, y: 4, width: cw - 8, height: H - 8, style: `fill:var(--pale);stroke:${COL[m]}`, 'stroke-width': 1.5, 'stroke-dasharray': '5 3'}, svg);
   S('text', {x: m * cw + cw / 2, y: 24, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 700, style: `fill:${COL[m]}`, text: `${'ABCD'[m]} · ${modName(m)}`}, svg);
   N.map((n, i) => i).filter(i => asg[i] === m).sort((a, b) => N[a].l - N[b].l || N[a].d - N[b].d).forEach((i, r) => { pos[i] = [m * cw + cw / 2, 52 + r * 40]; });
  });
  const ch = new Set(REQ[req][1]);
  const eg = S('g', {}, svg);
  const bw = Math.min(cw - 24, 120);
  E.forEach(([a, b]) => {
   const [x1, y1] = pos[a], [x2, y2] = pos[b], cross = asg[a] !== asg[b];
   const bx = bw / 2, k = Math.min(16, (cw - bw) / 2 - 2);
   const d = cross ? `M${x1},${y1}C${(x1 + x2) / 2},${y1 - 30} ${(x1 + x2) / 2},${y2 - 30} ${x2},${y2}` : `M${x1 + bx},${y1}C${x1 + bx + k},${y1} ${x2 + bx + k},${y2} ${x2 + bx},${y2}`;
   S('path', {d, class: `medge ${cross ? 'x' : 'in'}`}, eg);
  });
  N.forEach((n, i) => {
   const [x, y] = pos[i];
   const g = S('g', {class: 'mnode', tabindex: 0, role: 'button', 'aria-label': `${n.name}，在模块 ${'ABCD'[asg[i]]}，点击移到下一个模块`}, svg);
   S('rect', {x: x - bw / 2, y: y - 14, width: bw, height: 28, rx: 3, style: `fill:${ch.has(i) ? 'var(--rs)' : 'var(--card)'};stroke:${ch.has(i) ? 'var(--red)' : COL[asg[i]]}`, 'stroke-width': ch.has(i) ? 2.4 : 1.5}, g);
   S('text', {x, y: y + 4.5, 'text-anchor': 'middle', text: n.name}, g);
   const mv = () => { asg[i] = (asg[i] + 1) % 4; qa('#md-pre button').forEach(b => b.setAttribute('aria-pressed', 'false')); update(); };
   g.addEventListener('click', mv);
   g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mv(); } });
  });
 };
 const update = () => {
  const inn = E.filter(([a, b]) => asg[a] === asg[b]).length, x = E.length - inn;
  const mods = new Set(REQ[req][1].map(i => asg[i])).size;
  $('md-in').textContent = `${inn} / ${E.length}`; $('md-x').textContent = x; $('md-chg').textContent = `${mods} 个`;
  const isL = asg.every((a, i) => a === PRE.layer[i]), isD = asg.every((a, i) => a === PRE.domain[i]);
  let s = `「${REQ[req][0]}」要改 ${REQ[req][1].length} 个组件，分布在 ${mods} 个模块里。`;
  if (isL) s += req === 2 ? ' 这类技术变更正是分层的长处：所有存储都在一层里。' : ' 每个业务需求都要同时改接口层、逻辑层和存储层，三个模块要一起改、一起测、一起发。';
  else if (isD) s += req === 2 ? ' 按业务划分后，技术变更反而散到四个模块：这就是为什么模块内部仍然值得再分层（或用端口与适配器隔离存储）。' : ' 业务需求只落在一个模块里，其他模块不用动，也不用重新测试。';
  else s += inn / E.length < .5 ? ' 跨模块依赖比模块内依赖还多：模块边界没有起到隐藏变化的作用。' : '';
  $('md-say').innerHTML = s;
  draw();
 };
 seg('md-pre', d => { asg = PRE[d.p].slice(); update(); });
 seg('md-req', d => { req = +d.r; update(); });
 watch(svg, draw); update();
});

// ===== 05 架构风格适配 =====
safe('d-style', () => {
 const K = [
  ['st-team', '团队数量', 1, 12, 3, v => v + ' 个'],
  ['st-bound', '业务边界清晰度', 1, 5, 3, v => ['', '模糊', '较模糊', '一般', '较清楚', '清楚'][v]],
  ['st-scale', '独立扩缩容需求', 1, 5, 2, v => ['', '无', '少', '中', '多', '强'][v]],
  ['st-ops', '运维与可观测性成熟度', 1, 5, 2, v => ['', '很弱', '弱', '中', '强', '很强'][v]],
  ['st-cons', '强一致性需求', 1, 5, 4, v => ['', '很低', '低', '中', '高', '很高'][v]],
  ['st-async', '异步流程比重', 1, 5, 2, v => ['', '很少', '少', '中', '多', '很多'][v]]
 ];
 $('st-ctl').innerHTML = K.map(k => `<div class="ctl"><label for="${k[0]}">${k[1]}</label><input type="range" id="${k[0]}" min="${k[2]}" max="${k[3]}" step="1" value="${k[4]}"><output for="${k[0]}"></output></div>`).join('');
 const why = {
  '分层单体': '团队少、扩展需求不突出时，一个部署单元最简单，理解和调试成本最低。注意：业务一多，跨层改动会越来越重。',
  '模块化单体': '按业务能力划好模块边界，仍然一起部署：既保住了部署和一致性的简单，又为以后拆分留了口子。多数中小团队的稳妥起点。',
  '微服务': '团队多、需要独立扩展和独立发布时，微服务换来团队自治。代价是分布式复杂度：网络调用、数据一致性、链路追踪和更多的运维工作。',
  '事件驱动': '异步流程多、需要解耦生产者和消费者时合适。代价是最终一致性、消息顺序、重复消费和可观测性的复杂度。'
 };
 const f = () => {
  const v = {}; K.forEach(k => { v[k[0]] = +$(k[0]).value; document.querySelector(`output[for="${k[0]}"]`).textContent = k[5](v[k[0]]); });
  const t = (v['st-team'] - 1) / 11, b = (v['st-bound'] - 1) / 4, s = (v['st-scale'] - 1) / 4, o = (v['st-ops'] - 1) / 4, c = (v['st-cons'] - 1) / 4, a = (v['st-async'] - 1) / 4;
  const sc = {
   '分层单体': 82 - 70 * t - 30 * s + 8 * c - 12 * a + 6 * (1 - o) - 8 * b,
   '模块化单体': 80 - 55 * Math.max(0, t - .3) - 22 * s + 12 * b + 6 * c - 6 * a,
   '微服务': 8 + 45 * t + 32 * s + 24 * (b - .5) + 34 * (o - .5) - 18 * c,
   '事件驱动': 22 + 48 * a + 14 * t + 18 * (o - .5) - 30 * c + 10 * s
  };
  Object.keys(sc).forEach(k => sc[k] = clamp(Math.round(sc[k]), 0, 100));
  const top = Object.keys(sc).sort((x, y) => sc[y] - sc[x])[0];
  $('st-bars').innerHTML = Object.entries(sc).map(([k, x]) => `<div class="bar"><span>${k}</span><i class="${k === top ? 'must' : ''}" style="width:${x}%"></i><b>${x}</b></div>`).join('');
  const w = [];
  if (sc['微服务'] >= 45 && (o < .5 || b < .5)) w.push('运维成熟度或边界清晰度不足：这时拆微服务，容易变成「分布式单体」，拆开了部署却没拆开耦合。');
  if (sc['事件驱动'] >= 45 && c >= .75) w.push('强一致性要求很高：事件驱动的最终一致性需要额外的补偿机制（如 Saga）。');
  $('st-warn').textContent = w.join(' ');
  $('st-say').innerHTML = `<b>当前最适配：${top}。</b>${why[top]}`;
 };
 K.forEach(k => $(k[0]).addEventListener('input', f)); f();
});

// ===== 06 测试金字塔 =====
safe('d-pyr', () => {
 const PRE = [[2000, 200, 20], [100, 300, 300], [3000, 0, 0]];
 const svg = $('py-svg');
 let v = [2000, 200, 20];
 const draw = () => {
  const [w, H] = svgSize(svg, w => Math.min(w, 420) * .62);
  svg.innerHTML = '';
  const mx = Math.sqrt(Math.max(...v, 1)), lh = (H - 16) / 3, cx = w / 2;
  const names = ['单元', '集成', '端到端'], cols = ['var(--slate)', 'var(--ochre)', 'var(--red)'];
  [2, 1, 0].forEach((k, row) => {
   const bw = Math.max(4, (w - 20) * Math.sqrt(v[k]) / mx), y = 8 + row * lh;
   S('rect', {x: cx - bw / 2, y, width: bw, height: lh - 6, style: `fill:${cols[k]}`, opacity: .9}, svg);
   const inside = bw > 150;
   S('text', {x: inside ? cx : cx + bw / 2 + 8, y: y + lh / 2 + 2, 'text-anchor': inside ? 'middle' : 'start', 'font-size': 13, 'font-weight': 700, style: `fill:${inside ? '#fff' : 'var(--ink)'}`, text: `${names[k]} ${fmt(v[k])}`}, svg);
  });
 };
 const f = () => {
  v = [+$('py-u').value, +$('py-i').value, +$('py-e').value];
  document.querySelector('output[for="py-u"]').textContent = fmt(v[0]);
  document.querySelector('output[for="py-i"]').textContent = fmt(v[1]);
  document.querySelector('output[for="py-e"]').textContent = fmt(v[2]);
  const sec = v[0] * .005 + v[1] * .2 + v[2] * 8;
  const p = 1 - Math.pow(1 - 1e-4, v[0]) * Math.pow(1 - 1e-3, v[1]) * Math.pow(1 - 1e-2, v[2]);
  $('py-time').textContent = sec >= 60 ? `${Math.floor(sec / 60)} 分 ${Math.round(sec % 60)} 秒` : `${sec.toFixed(1)} 秒`;
  $('py-flaky').textContent = pct(p, 0);
  let s;
  if (v[2] > v[1] || v[1] > v[0]) s = '<b>倒置的形状（冰淇淋筒）。</b>大部分检查靠慢而脆弱的端到端测试：一次运行要很久，还经常无故失败，团队渐渐不再信任测试结果。失败时也很难定位是哪一层出的问题。';
  else if (v[1] === 0 && v[2] === 0) s = '<b>只有单元测试。</b>跑得飞快，但模块之间的接口、配置、数据库这些「接缝」没人验证，集成问题要到线上才暴露。';
  else s = '<b>金字塔形。</b>大多数检查在毫秒级完成、失败时能精确定位；适量集成测试守住模块接缝，少量端到端测试只覆盖关键业务路径。比例应按系统特征决定，不是固定配方。';
  $('py-say').innerHTML = s;
  draw();
 };
 ['py-u', 'py-i', 'py-e'].forEach(id => $(id).addEventListener('input', () => { qa('#py-pre button').forEach(b => b.setAttribute('aria-pressed', 'false')); f(); }));
 seg('py-pre', d => { const p = PRE[+d.p]; $('py-u').value = p[0]; $('py-i').value = p[1]; $('py-e').value = p[2]; f(); });
 watch(svg, draw); f();
});

// ===== 06 错误预算 =====
safe('d-budget', () => {
 let slo = .999, inc = [];
 const box = $('d-budget');
 const f = () => {
  const allow = (1 - slo) * 30 * 24 * 60, used = inc.reduce((a, b) => a + b, 0), left = allow - used, r = left / allow;
  const mm = x => x >= 60 ? `${Math.floor(x / 60)} 小时 ${Math.round(x % 60)} 分` : `${fmt(x, 1)} 分钟`;
  $('eb-allow').textContent = mm(allow); $('eb-used').textContent = mm(used); $('eb-left').textContent = left >= 0 ? mm(left) : '超支 ' + mm(-left);
  const bar = $('eb-bar');
  bar.style.width = clamp(r, 0, 1) * 100 + '%';
  bar.className = r > .5 ? '' : r > 0 ? 'mid' : 'low';
  $('eb-bt').textContent = r > 0 ? `剩余 ${Math.round(r * 100)}%` : '预算已耗尽';
  $('eb-inc').innerHTML = inc.length ? inc.map(m => `<span>−${m} 分钟</span>`).join('') : '<span class="small" style="background:none">还没有事故。</span>';
  const st = r > .5 ? ['预算充足：正常发布', '可以保持发布节奏，甚至承担一些有风险的实验。可靠性好于目标太多，也可能说明发布太保守。']
   : r > 0 ? ['预算已用过半：放慢发布', '缩小每次发布的范围，优先修复导致事故的根因，加强灰度和回滚。']
   : ['预算耗尽：冻结功能发布', '只允许修复和可靠性改进，直到 30 天窗口滚动、预算恢复。这条规则是产品和工程事先一起约定的，而不是事后争论。'];
  let ex = slo >= .9999 ? '<br><span class="small">99.99% 一个月只允许约 4.3 分钟不可用，一次普通的发布事故就会用光。更高的 SLO 意味着更贵的冗余和更慢的发布：可靠性不是越高越好，而是用户需要多少就做多少。</span>' : '';
  $('eb-say').innerHTML = `<h4 style="color:${r > .5 ? 'var(--green)' : r > 0 ? 'var(--ochre)' : 'var(--red)'}">${st[0]}</h4><p>${st[1]}${ex}</p>`;
 };
 seg('eb-slo', d => { slo = +d.s; f(); });
 box.addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (b) { inc.push(+b.dataset.m); f(); } });
 $('eb-reset').onclick = () => { inc = []; f(); };
 f();
});

// ===== 06 金丝雀发布 =====
safe('d-canary', () => {
 const BASE = .005, BAD = .04, TH = BASE * 2, USERS = 100000;
 let ver = 'bad', mode = 'canary', st;
 const stages = () => mode === 'canary' ? [.01, .05, .25, .5, 1] : [1];
 const reset = () => { st = {i: -1, hist: [], hit: 0, done: false, rolled: false}; render(); };
 const userHit = p => 1 - Math.pow(1 - p, 10);
 const next = () => {
  if (st.done) return;
  st.i++;
  const share = stages()[st.i], p = ver === 'bad' ? BAD : BASE;
  const n = 500000 * share, obs = Math.max(0, p + gauss() * Math.sqrt(p * (1 - p) / n));
  const exposed = USERS * share - (st.i > 0 ? USERS * stages()[st.i - 1] : 0);
  st.hit += Math.max(0, exposed * (userHit(p) - userHit(BASE)));
  st.hist.push([share, obs]);
  if (obs > TH) { st.rolled = true; st.done = true; }
  else if (st.i === stages().length - 1) st.done = true;
  render();
 };
 const svg = $('cn-svg');
 const draw = () => {
  const [w, H] = svgSize(svg, 230);
  svg.innerHTML = '';
  const sg = stages(), L = 46, R = w - 46, T = 14, B = H - 30, bw = (R - L) / sg.length;
  const y1 = lin(0, 1, B, T), y2 = lin(0, .06, B, T);
  [0, .25, .5, .75, 1].forEach(t => S('text', {x: L - 6, y: y1(t) + 4, 'text-anchor': 'end', 'font-size': 11, style: 'fill:var(--mute)', text: Math.round(t * 100) + '%'}, svg));
  [0, .02, .04, .06].forEach(t => S('text', {x: R + 6, y: y2(t) + 4, 'font-size': 11, style: 'fill:var(--red)', text: (t * 100) + '%'}, svg));
  S('text', {x: L - 6, y: T - 2, 'text-anchor': 'end', 'font-size': 10.5, style: 'fill:var(--mute)', text: '流量'}, svg);
  S('text', {x: R + 6, y: T - 2, 'font-size': 10.5, style: 'fill:var(--red)', text: '错误率'}, svg);
  S('line', {x1: L, x2: R, y1: y2(TH), y2: y2(TH), style: 'stroke:var(--red)', 'stroke-dasharray': '5 4'}, svg);
  S('text', {x: L + 4, y: y2(TH) - 5, 'font-size': 11, style: 'fill:var(--red)', text: '回滚阈值 1%'}, svg);
  S('line', {x1: L, x2: R, y1: y2(BASE), y2: y2(BASE), style: 'stroke:var(--mute)', 'stroke-dasharray': '2 3'}, svg);
  S('text', {x: L + 4, y: y2(BASE) + 13, 'font-size': 11, style: 'fill:var(--mute)', text: '旧版本基线 0.5%'}, svg);
  sg.forEach((s, i) => {
   const x = L + i * bw + bw * .2, done = i < st.hist.length;
   S('rect', {x, y: y1(s), width: bw * .6, height: B - y1(s), style: `fill:${done ? 'var(--ss)' : 'var(--pale)'};stroke:${done ? 'var(--slate)' : 'var(--rule)'}`}, svg);
   S('text', {x: x + bw * .3, y: B + 16, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, style: 'fill:var(--ink)', text: Math.round(s * 100) + '%'}, svg);
  });
  const pts = st.hist.map((h, i) => [L + i * bw + bw / 2, y2(Math.min(h[1], .06))]);
  if (pts.length) { S('path', {d: poly(pts), fill: 'none', style: 'stroke:var(--red)', 'stroke-width': 2.2}, svg); pts.forEach((p, i) => S('circle', {cx: p[0], cy: p[1], r: 5, style: `fill:${st.hist[i][1] > TH ? 'var(--red)' : 'var(--card)'};stroke:var(--red)`, 'stroke-width': 2}, svg)); }
  if (st.rolled) { const x = L + st.i * bw + bw / 2; S('text', {x, y: T + 12, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, style: 'fill:var(--red)', text: '↩ 自动回滚'}, svg); }
 };
 const render = () => {
  const h = st.hist[st.hist.length - 1];
  $('cn-stage').textContent = st.i < 0 ? '0%' : st.rolled ? '回滚到 0%' : Math.round(stages()[st.i] * 100) + '%';
  $('cn-err').textContent = h ? pct(h[1], 2) : '—';
  $('cn-hit').textContent = fmt(st.hit) + ' 人';
  $('cn-next').disabled = st.done;
  $('cn-next').textContent = st.i < 0 ? '开始发布' : '下一阶段';
  let s = '';
  if (st.i < 0) s = mode === 'canary' ? '金丝雀发布会先把 1% 的流量切到新版本，观察一段时间再扩大。' : '一次性全量：所有用户同时切到新版本。';
  else if (st.rolled) s = `<b class="red" style="color:var(--red)">错误率 ${pct(h[1], 2)} 超过阈值，自动回滚。</b>新版本额外影响了约 ${fmt(st.hit)} 名用户。` + (mode === 'canary' ? '坏版本在最小的流量阶段就被拦下。试试切到「一次性全量」，对比受影响的人数。' : '全部用户都暴露在坏版本下，回滚之前的损失已经发生。');
  else if (st.done) s = `<b style="color:var(--green)">发布完成。</b>每个阶段的错误率都在阈值以内。` + (mode === 'canary' ? '代价是发布耗时更长：每一阶段都要等待观察窗口。' : '');
  else s = `当前 ${Math.round(stages()[st.i] * 100)}% 的流量在新版本上，错误率 ${pct(h[1], 2)}，低于阈值，可以继续扩大。`;
  $('cn-say').innerHTML = s;
  draw();
 };
 seg('cn-ver', d => { ver = d.v; reset(); });
 seg('cn-mode', d => { mode = d.m; reset(); });
 $('cn-next').onclick = next;
 $('cn-reset').onclick = reset;
 watch(svg, draw); reset();
});

// ===== 07 AARRR =====
safe('d-aarrr', () => {
 const svg = $('aa-svg');
 const GEN = 6;
 const model = p => {
  const K = p.act * p.ret * p.ref, amp = Array.from({length: GEN}, (_, g) => Math.pow(K, g)).reduce((a, b) => a + b, 0);
  const vis = p.v * amp, act = vis * p.act, ret = act * p.ret, paid = ret * p.pay;
  return {K, amp, vis, act, ret, paid, refV: vis - p.v};
 };
 let p, r;
 const draw = () => {
  const [w, H] = svgSize(svg, 270);
  svg.innerHTML = '';
  const st = [['获客 Acquisition', r.vis, `访客 ${fmt(p.v)} + 推荐 ${fmt(r.refV)}`], ['激活 Activation', r.act, `激活率 ${Math.round(p.act * 100)}%`], ['留存 Retention', r.ret, `次月留存 ${Math.round(p.ret * 100)}%`], ['收入 Revenue', r.paid, `付费率 ${Math.round(p.pay * 100)}%`]];
  const mx = r.vis, L = 10, R = w - 140, lh = 54;
  const defs = S('defs', {}, svg); const mk = S('marker', {id: 'aa-ar', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto'}, defs); S('path', {d: 'M0,0L10,5L0,10z', style: 'fill:var(--slate)'}, mk);
  st.forEach((s, i) => {
   const bw = Math.max(3, (R - L - 40) * Math.sqrt(s[1] / mx)), x = L + 40 + (R - L - 40 - bw) / 2, y = 10 + i * lh;
   S('rect', {x, y, width: bw, height: lh - 14, style: `fill:${i === 3 ? 'var(--red)' : 'var(--slate)'}`, opacity: 1 - i * .12}, svg);
   S('text', {x: R + 10, y: y + 15, 'font-size': 12.5, 'font-weight': 700, style: 'fill:var(--ink)', text: s[0].split(' ')[0] + ' ' + fmt(s[1])}, svg);
   S('text', {x: R + 10, y: y + 31, 'font-size': 11, style: 'fill:var(--mute)', text: s[2].length > 20 ? s[2].slice(0, 20) + '…' : s[2]}, svg);
  });
  // 推荐回环
  const yR = 10 + 2 * lh + 20, yA = 10 + 20;
  S('path', {d: `M${L + 36},${yR} C${L - 4},${yR} ${L - 4},${yA} ${L + 36},${yA}`, fill: 'none', style: 'stroke:var(--slate)', 'stroke-width': 2, 'stroke-dasharray': '5 3', 'marker-end': 'url(#aa-ar)'}, svg);
  S('text', {x: L + 2, y: (yR + yA) / 2 + 4, 'font-size': 11.5, 'font-weight': 700, style: 'fill:var(--slate)', transform: `rotate(-90 ${L + 2} ${(yR + yA) / 2})`, 'text-anchor': 'middle', text: 'Referral 推荐'}, svg);
  S('text', {x: L + 40, y: H - 8, 'font-size': 11, style: 'fill:var(--mute)', text: w < 400 ? '条宽按人数的平方根缩放' : '条宽按人数的平方根缩放，否则后几级会细得看不见。'}, svg);
 };
 const f = () => {
  p = {v: +$('aa-v').value, act: +$('aa-act').value / 100, ret: +$('aa-ret').value / 100, ref: +$('aa-ref').value, pay: +$('aa-pay').value / 100};
  r = model(p);
  $('aa-k').textContent = r.K.toFixed(2); $('aa-amp').textContent = r.amp.toFixed(2) + ' 倍'; $('aa-paid').textContent = fmt(r.paid);
  const lev = [['获客', 'v'], ['激活', 'act'], ['留存', 'ret'], ['推荐', 'ref'], ['付费', 'pay']];
  const gains = lev.map(([n, k]) => { const q = {...p}; q[k] = k === 'v' || k === 'ref' ? q[k] * 1.1 : Math.min(1, q[k] * 1.1); return [n, model(q).paid / r.paid - 1]; });
  const mg = Math.max(...gains.map(g => g[1]), .001);
  $('aa-sens').innerHTML = gains.map(([n, g]) => `<div class="bar"><span>${n} ×1.1</span><i class="${g === mg ? 'must' : ''}" style="width:${g / mg * 100}%"></i><b>+${(g * 100).toFixed(1)}%</b></div>`).join('');
  const drops = [['获客→激活', r.vis - r.act], ['激活→留存', r.act - r.ret], ['留存→付费', r.ret - r.paid]].sort((a, b) => b[1] - a[1]);
  $('aa-say').innerHTML = `流失人数最多的一环：<b style="display:inline;color:var(--ink);font:inherit">${drops[0][0]}</b>（${fmt(drops[0][1])} 人）。` + (r.K >= 1 ? ' <span class="red">K ≥ 1：每轮传播都比上一轮多，理论上会自我增长，现实中会被市场规模和传播疲劳拉回来。</span>' : ' 在纯乘法漏斗里，任何一级提升 10%，结果都只提升 10%；激活和留存之所以更多，是因为它们同时放大了推荐回环。');
  draw();
 };
 range('aa-v', (x, o) => { o.textContent = fmt(x); f(); });
 range('aa-act', (x, o) => { o.textContent = x + '%'; f(); });
 range('aa-ret', (x, o) => { o.textContent = x + '%'; f(); });
 range('aa-ref', (x, o) => { o.textContent = x.toFixed(1) + ' 人'; f(); });
 range('aa-pay', (x, o) => { o.textContent = x + '%'; f(); });
 ['aa-v', 'aa-act', 'aa-ret', 'aa-ref', 'aa-pay'].forEach(id => { const o = document.querySelector(`output[for="${id}"]`), x = +$(id).value; o.textContent = id === 'aa-v' ? fmt(x) : id === 'aa-ref' ? x.toFixed(1) + ' 人' : x + '%'; });
 f(); watch(svg, draw);
});

// ===== 07 A/B 样本量 + 偷看 =====
safe('d-ab', () => {
 const ss = () => {
  const p1 = +$('ab-p').value / 100, mde = +$('ab-mde').value / 100, pw = +$('ab-pw').value / 100, tr = +$('ab-tr').value;
  const p2 = Math.min(.999, p1 * (1 + mde)), pb = (p1 + p2) / 2, za = 1.959964, zb = nq(pw);
  const n = Math.ceil(Math.pow(za * Math.sqrt(2 * pb * (1 - pb)) + zb * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)), 2) / Math.pow(p2 - p1, 2));
  $('ab-n').textContent = fmt(n) + ' 人';
  $('ab-days').textContent = Math.ceil(n / tr) + ' 天';
  $('ab-say').innerHTML = `检测从 ${(p1 * 100).toFixed(1)}% 到 ${(p2 * 100).toFixed(2)}% 的变化。MDE 减半，样本量大约变成 4 倍：想看清越细的差别，需要的人越多。实验周期还应覆盖完整的周循环，避免只在工作日运行。`;
 };
 [['ab-p', x => x + '%'], ['ab-mde', x => x + '%'], ['ab-pw', x => x + '%'], ['ab-tr', x => fmt(x) + ' 人']].forEach(([id, fm]) => range(id, (x, o) => { o.textContent = fm(x); ss(); })());

 const svg = $('ab-svg');
 let runs = null;
 const draw = () => {
  const [w, H] = svgSize(svg, 200);
  svg.innerHTML = '';
  const L = 34, R = w - 8, T = 8, B = H - 22;
  const x = lin(1, 20, L, R), y = lin(0, 1, B, T);
  [0, .05, .5, 1].forEach(t => { S('line', {x1: L, x2: R, y1: y(t), y2: y(t), style: `stroke:${t === .05 ? 'var(--red)' : 'var(--rule)'}`, 'stroke-dasharray': t === .05 ? '5 3' : '', 'stroke-width': t === .05 ? 1.4 : .8}, svg); S('text', {x: L - 4, y: y(t) + 4, 'text-anchor': 'end', 'font-size': 10.5, style: `fill:${t === .05 ? 'var(--red)' : 'var(--mute)'}`, text: t}, svg); });
  [1, 5, 10, 15, 20].forEach(d => S('text', {x: x(d), y: B + 15, 'text-anchor': d === 20 ? 'end' : 'middle', 'font-size': 10.5, style: 'fill:var(--mute)', text: d === 20 ? '第 20 天' : d}, svg));
  if (!runs) { S('text', {x: (L + R) / 2, y: (T + B) / 2, 'text-anchor': 'middle', 'font-size': 13, style: 'fill:var(--mute)', text: '点上面的按钮开始模拟'}, svg); return; }
  runs.slice(0, 40).forEach(r => S('path', {d: poly(r.p.map((pv, d) => [x(d + 1), y(pv)])), fill: 'none', style: `stroke:${r.peek ? 'var(--red)' : 'var(--slate)'}`, 'stroke-width': r.peek ? 1.3 : .9, opacity: r.peek ? .85 : .4}, svg));
  S('text', {x: R, y: y(.05) - 4, 'text-anchor': 'end', 'font-size': 10.5, style: 'fill:var(--red)', text: 'p = 0.05'}, svg);
 };
 $('ab-run').onclick = () => {
  const P = .1, n = 500, D = 20;
  const bin = () => Math.max(0, Math.round(n * P + gauss() * Math.sqrt(n * P * (1 - P))));
  runs = [];
  for (let k = 0; k < 200; k++) {
   let a = 0, b = 0, N = 0; const ps = [];
   for (let d = 0; d < D; d++) {
    a += bin(); b += bin(); N += n;
    const pa = a / N, pb = b / N, pp = (a + b) / (2 * N), se = Math.sqrt(pp * (1 - pp) * 2 / N);
    ps.push(se > 0 ? 2 * (1 - ncdf(Math.abs(pa - pb) / se)) : 1);
   }
   runs.push({p: ps, peek: ps.some(v => v < .05), fix: ps[D - 1] < .05});
  }
  const fx = runs.filter(r => r.fix).length, pk = runs.filter(r => r.peek).length;
  $('ab-fix').textContent = `${fx} 次（${pct(fx / 200, 0)}）`;
  $('ab-peek').textContent = `${pk} 次（${pct(pk / 200, 0)}）`;
  $('ab-run').textContent = '再跑 200 次';
  draw();
 };
 watch(svg, draw); draw();
});

// ===== 08 康威定律 =====
safe('d-conway', () => {
 const ORG = {
  fn: {teams: ['前端组', '后端组', '算法组', '数据组'], sys: ['App 前端', '后端 API', '算法服务', '数据仓库'], plat: null,
   req: [[0, 1, 2, 3], [0, 1, 3], [0, 1, 2]],
   say: ['记忆页加删除入口（前端）→ 接口与数据删除（后端）→ 检索时排除已遗忘内容、重建索引（算法）→ 日志和备份里的删除（数据）。四个团队各排各的期。', '订阅页（前端）→ 计费逻辑（后端）→ 收入报表口径（数据）。', '通话界面（前端）→ 语音流接口（后端）→ 语音模型（算法）。']},
  st: {teams: ['会话体验队', '角色与记忆队', '商业化队'], sys: ['会话服务', '角色与记忆服务', '计费服务'], plat: '平台团队：模型网关 · 数据平台 · 语音能力',
   req: [[1], [2], [0, 1]],
   say: ['「角色与记忆队」从界面到存储端到端负责；数据删除用平台团队提供的自助工具，不需要排对方的期。', '「商业化队」独立完成，从订阅页到计费再到报表。', '仍然跨两个业务流：会话界面归「会话体验队」，角色声音设定归「角色与记忆队」；语音能力由平台以自助方式提供。没有哪种划分能让所有需求都在一个团队内闭环。']}
 };
 let org = 'fn', req = 0;
 const svg = $('cw-svg');
 const draw = () => {
  const o = ORG[org], path = o.req[req];
  const [w, H] = svgSize(svg, o.plat ? 270 : 230);
  svg.innerHTML = '';
  const defs = S('defs', {}, svg); const mk = S('marker', {id: 'cw-ar', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto'}, defs); S('path', {d: 'M0,0L10,5L0,10z', style: 'fill:var(--red)'}, mk);
  const n = o.teams.length, gap = 14, bw = (w - gap * (n + 1)) / n;
  S('text', {x: 4, y: 14, 'font-size': 11.5, 'font-weight': 600, style: 'fill:var(--mute)', text: '团队'}, svg);
  S('text', {x: 4, y: 128, 'font-size': 11.5, 'font-weight': 600, style: 'fill:var(--mute)', text: '系统长成的样子'}, svg);
  const cxs = o.teams.map((t, i) => gap + i * (bw + gap) + bw / 2);
  o.teams.forEach((t, i) => {
   const on = path.includes(i), x = gap + i * (bw + gap);
   S('rect', {x, y: 22, width: bw, height: 54, style: `fill:${on ? 'var(--rs)' : 'var(--card)'};stroke:${on ? 'var(--red)' : 'var(--ink)'}`, 'stroke-width': on ? 2 : 1.2}, svg);
   S('text', {x: x + bw / 2, y: 54, 'text-anchor': 'middle', 'font-size': 13.5, 'font-weight': 700, style: 'fill:var(--ink)', text: t}, svg);
   if (on) S('text', {x: x + 8, y: 38, 'font-size': 12, 'font-weight': 700, class: 'serif', style: 'fill:var(--red)', text: path.indexOf(i) + 1}, svg);
   S('rect', {x, y: 136, width: bw, height: 40, style: `fill:var(--pale);stroke:${on ? 'var(--red)' : 'var(--rule)'}`, 'stroke-dasharray': '5 3'}, svg);
   S('text', {x: x + bw / 2, y: 161, 'text-anchor': 'middle', 'font-size': 12.5, style: 'fill:var(--ink)', text: o.sys[i]}, svg);
   S('line', {x1: x + bw / 2, x2: x + bw / 2, y1: 76, y2: 136, style: 'stroke:var(--rule)', 'stroke-dasharray': '2 3'}, svg);
  });
  for (let k = 1; k < path.length; k++) {
   const a = cxs[path[k - 1]], b = cxs[path[k]], y = 90 + (k % 2) * 10;
   S('path', {d: `M${a},76 C${a},${y + 14} ${b},${y + 14} ${b},78`, fill: 'none', style: 'stroke:var(--red)', 'stroke-width': 2.2, 'marker-end': 'url(#cw-ar)'}, svg);
  }
  if (o.plat) {
   S('rect', {x: gap, y: 192, width: w - gap * 2, height: 36, style: 'fill:var(--card);stroke:var(--slate)', 'stroke-width': 1.3}, svg);
   S('text', {x: w / 2, y: 215, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 600, style: 'fill:var(--slate)', text: o.plat}, svg);
   S('text', {x: w / 2, y: 250, 'text-anchor': 'middle', 'font-size': 11, style: 'fill:var(--mute)', text: '平台以自助服务的方式被使用，不算交接'}, svg);
  }
  $('cw-teams').textContent = path.length + ' 个';
  $('cw-hand').textContent = (path.length - 1) + ' 次';
  $('cw-say').innerHTML = o.say[req];
 };
 seg('cw-org', d => { org = d.o; draw(); });
 seg('cw-req', d => { req = +d.r; draw(); });
 watch(svg, draw); draw();
});

// ===== 08 风险矩阵 =====
safe('d-risk', () => {
 const R = [
  ['模型生成有害或错误内容', 'AI 风险', 4, 5, '输入输出双重审核、上线前红队测试、人工复核通道、用户举报入口。'],
  ['用户对 AI 过度依赖', 'AI 与声誉', 3, 4, '使用时长提醒；涉及危机话题时转介专业资源；不把使用时长当北极星指标。'],
  ['聊天与记忆数据泄露', '安全', 2, 5, '数据分级、传输与存储加密、最小权限、访问审计、定期渗透测试。'],
  ['模型供应商涨价或停止服务', '商业', 3, 4, '多供应商适配层、成本监控与告警、关键能力准备开源或自研替代。'],
  ['未成年人使用', '合规', 3, 5, '年龄验证、未成年人模式、限制敏感角色、留存合规记录。'],
  ['高峰期延迟飙升', '技术', 4, 3, '容量规划、降级策略（短回复、无记忆模式）、排队提示，把延迟写进 SLO。'],
  ['获客成本持续上升', '商业', 4, 3, '提高激活和留存、建设推荐与内容渠道、统一 CAC 口径定期复盘。'],
  ['核心算法工程师离职', '组织', 2, 3, '用 ADR 和文档沉淀决策，结对与轮岗，关键岗位有备份。']
 ];
 let sel = 0;
 const svg = $('rk-svg');
 const zone = s => s >= 15 ? ['高', 'var(--red)'] : s >= 8 ? ['中', 'var(--ochre)'] : ['低', 'var(--green)'];
 $('rk-list').innerHTML = R.map((r, i) => `<button class="b sm" data-i="${i}" aria-pressed="${i === 0}">R${i + 1}</button>`).join('');
 const draw = () => {
  const [w, H] = svgSize(svg, w => Math.min(w, 420) * .86);
  svg.innerHTML = '';
  const L = 40, T = 8, side = Math.min(w - L - 10, H - 40), c = side / 5;
  for (let li = 1; li <= 5; li++) for (let ii = 1; ii <= 5; ii++) {
   const [, col] = zone(li * ii);
   S('rect', {x: L + (ii - 1) * c, y: T + (5 - li) * c, width: c, height: c, style: `fill:${col};opacity:.16;stroke:var(--bg)`, 'stroke-width': 2}, svg);
  }
  for (let k = 1; k <= 5; k++) { S('text', {x: L - 8, y: T + (5 - k) * c + c / 2 + 4, 'text-anchor': 'end', 'font-size': 11, style: 'fill:var(--mute)', text: k}, svg); S('text', {x: L + (k - 1) * c + c / 2, y: T + side + 14, 'text-anchor': 'middle', 'font-size': 11, style: 'fill:var(--mute)', text: k}, svg); }
  S('text', {x: L + side / 2, y: T + side + 30, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, style: 'fill:var(--ink)', text: '影响 →'}, svg);
  S('text', {x: 12, y: T + side / 2, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, style: 'fill:var(--ink)', transform: `rotate(-90 12 ${T + side / 2})`, text: '可能性 →'}, svg);
  const cnt = {};
  R.forEach((r, i) => {
   const key = r[2] + '-' + r[3], k = cnt[key] = (cnt[key] || 0) + 1;
   const off = [[0, 0], [-.22, -.22], [.22, .22], [-.22, .22], [.22, -.22]][(k - 1) % 5];
   const cx = L + (r[3] - .5 + off[0]) * c, cy = T + (5 - r[2] + .5 + off[1]) * c;
   const g = S('g', {class: 'rk' + (i === sel ? ' sel' : ''), tabindex: 0, role: 'button', 'aria-label': r[0]}, svg);
   S('circle', {cx, cy, r: Math.min(14, c * .26), style: `fill:${zone(r[2] * r[3])[1]}`}, g);
   S('text', {x: cx, y: cy + 4, 'text-anchor': 'middle', text: 'R' + (i + 1)}, g);
   g.addEventListener('click', () => pick(i));
   g.addEventListener('keydown', e => { if (e.key === 'Enter') pick(i); });
  });
 };
 const say = () => {
  const r = R[sel], s = r[2] * r[3], [z, col] = zone(s);
  $('rk-say').innerHTML = `<p class="sn">R${sel + 1} · ${r[1]}</p><h4>${r[0]}</h4><p>风险值 ${r[2]} × ${r[3]} = <b style="color:${col}">${s}（${z}）</b></p><p style="margin-top:4px"><span class="small">治理手段：</span>${r[4]}</p>`;
 };
 const pick = i => {
  sel = i; $('rk-l').value = R[i][2]; $('rk-i').value = R[i][3];
  document.querySelector('output[for="rk-l"]').textContent = R[i][2]; document.querySelector('output[for="rk-i"]').textContent = R[i][3];
  qa('#rk-list button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  say(); draw();
 };
 range('rk-l', (x, o) => { o.textContent = x; R[sel][2] = x; say(); draw(); });
 range('rk-i', (x, o) => { o.textContent = x; R[sel][3] = x; say(); draw(); });
 $('rk-list').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); });
 watch(svg, draw); pick(0);
});
})();
