// 首屏闭环 + 第 1–3 章总览演示
(() => {
const {$, qa, S, esc, svgSize, watch, safe, chip, clamp} = M;

// ===== 2.5 核心闭环 =====
safe('d-loop', () => {
 const steps = [
  ['发现问题', '从市场变化和用户行为中，识别没有被充分解决的问题。证据来自访谈、情境观察和行为数据，而不是「我觉得用户需要」。', ['m01']],
  ['形成假设', '把观察写成可以被证伪的假设：目标用户是谁、价值主张是什么、商业模式怎样成立。每一条都可能是错的。', ['m01', 'm02']],
  ['设计解决方案', '产品目标 → 需求规格 → 用户流程 → 交互 → 领域模型 → 系统架构。每一次转换都保持目标和约束可追踪。', ['m03', 'm04', 'm05']],
  ['构建产品', '迭代开发、自动化测试、持续集成，在交付速度和长期可维护性之间有意识地取舍。', ['m05', 'm06']],
  ['交付用户', '灰度发布、监控和回滚，把变化安全地送到用户手里。上线只是进入真实环境，不代表成功。', ['m06']],
  ['观察结果', '指标、漏斗、留存和实验：用户的真实行为会检验此前的每一条假设。', ['m07']],
  ['修正假设', '更新用户洞察和需求优先级，必要时调整战略；组织和架构也随之演进。然后进入下一圈。', ['m07', 'm02', 'm08']]
 ];
 const svg = $('loop-svg');
 const cx = 260, cy = 210, R = 158, n = steps.length;
 const ang = i => -Math.PI / 2 + i * 2 * Math.PI / n;
 const P = (i, r = R) => [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))];
 S('circle', {cx, cy, r: R, fill: 'none', style: 'stroke:var(--rule)', 'stroke-width': 1.5, 'stroke-dasharray': '3 5'}, svg);
 const defs = S('defs', {}, svg);
 const mk = S('marker', {id: 'lp-ar', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse'}, defs);
 S('path', {d: 'M0,0L10,5L0,10z', style: 'fill:var(--mute)'}, mk);
 const mk2 = S('marker', {id: 'lp-ar2', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse'}, defs);
 S('path', {d: 'M0,0L10,5L0,10z', style: 'fill:var(--red)'}, mk2);
 const arcs = [];
 for (let i = 0; i < n; i++) {
  const a0 = ang(i) + .26, a1 = ang(i + 1) - .26;
  const p0 = [cx + R * Math.cos(a0), cy + R * Math.sin(a0)], p1 = [cx + R * Math.cos(a1), cy + R * Math.sin(a1)];
  arcs.push(S('path', {d: `M${p0}A${R},${R} 0 0 1 ${p1}`, fill: 'none', style: 'stroke:var(--mute)', 'stroke-width': 1.6, 'marker-end': 'url(#lp-ar)'}, svg));
 }
 const center = S('g', {}, svg);
 S('text', {x: cx, y: cy - 8, 'text-anchor': 'middle', class: 'serif', 'font-size': 22, 'font-weight': 700, style: 'fill:var(--red)', text: '核心闭环'}, center);
 S('text', {x: cx, y: cy + 16, 'text-anchor': 'middle', 'font-size': 13, style: 'fill:var(--mute)', text: '产品不是一次性输出'}, center);
 const lap = S('text', {x: cx, y: cy + 36, 'text-anchor': 'middle', 'font-size': 13, style: 'fill:var(--mute)', text: ''}, center);
 const nodes = steps.map((s, i) => {
  const [x, y] = P(i);
  const g = S('g', {tabindex: 0, role: 'button', 'aria-label': s[0], style: 'cursor:pointer'}, svg);
  const w = s[0].length * 15 + 26;
  const r = S('rect', {x: x - w / 2, y: y - 17, width: w, height: 34, rx: 17, style: 'fill:var(--card);stroke:var(--ink)', 'stroke-width': 1.5}, g);
  const t = S('text', {x, y: y + 5, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 600, style: 'fill:var(--ink)', text: s[0]}, g);
  const nb = S('text', {x: x - w / 2 + 2, y: y - 21, 'font-size': 12, 'font-weight': 700, class: 'serif', style: 'fill:var(--red)', text: i + 1}, g);
  g.addEventListener('click', () => { stop(); go(i); });
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); stop(); go(i); } });
  return {r, t};
 });
 let cur = 0, laps = 1, timer = null;
 const go = i => {
  if (i >= n) { i = 0; laps++; }
  if (i < 0) i = n - 1;
  cur = i;
  nodes.forEach((o, k) => {
   o.r.style.fill = k === i ? 'var(--red)' : 'var(--card)';
   o.r.style.stroke = k === i ? 'var(--red)' : 'var(--ink)';
   o.t.style.fill = k === i ? '#fff' : 'var(--ink)';
  });
  arcs.forEach((a, k) => { const on = k === (i - 1 + n) % n; a.style.stroke = on ? 'var(--red)' : 'var(--mute)'; a.setAttribute('stroke-width', on ? 3 : 1.6); a.setAttribute('marker-end', on ? 'url(#lp-ar2)' : 'url(#lp-ar)'); });
  lap.textContent = `第 ${laps} 圈`;
  $('loop-n').textContent = `第 ${i + 1} 步 / 共 ${n} 步`;
  $('loop-h').textContent = steps[i][0];
  $('loop-d').textContent = steps[i][1];
  $('loop-m').innerHTML = '相关模块：' + steps[i][2].map(chip).join('');
 };
 const stop = () => { clearInterval(timer); timer = null; $('loop-play').setAttribute('aria-pressed', 'false'); $('loop-play').textContent = '自动播放'; };
 $('loop-next').onclick = () => { stop(); go(cur + 1); };
 $('loop-prev').onclick = () => { stop(); go(cur - 1); };
 $('loop-play').onclick = () => {
  if (timer) return stop();
  $('loop-play').setAttribute('aria-pressed', 'true'); $('loop-play').textContent = '暂停';
  timer = setInterval(() => go(cur + 1), 2600);
 };
 go(0);
});

// ===== 1.1 跨学科轮 =====
safe('d-wheel', () => {
 const ds = [
  ['商业与经济学', '市场、竞争、价值创造、价值获取、商业模式', ['m01', 'm02', 'm07'], '判断市场有多大、凭什么赢、钱从哪里来。'],
  ['心理学与行为科学', '动机、认知、决策、习惯和行为改变', ['m01', 'm04', 'm07'], '解释用户为什么这样做：访谈里说的和实际做的为什么不同，界面为什么让人困惑，习惯怎样形成。'],
  ['用户研究与设计', '需求发现、交互、信息架构、可用性', ['m01', 'm04'], '提供发现需求和检验设计的方法：访谈、观察、原型和可用性测试。'],
  ['产品管理', '战略、定位、路线图、需求优先级、产品生命周期', ['m02', 'm03'], '把各方信息收拢成决策：做什么、先做什么、不做什么。'],
  ['软件工程', '需求工程、领域建模、模块化、架构、测试和交付', ['m03', 'm05', 'm06'], '把产品意图变成可靠、可维护、可演进的系统。'],
  ['数据科学', '指标、实验设计、因果推断和决策', ['m07', 'm01'], '用数据判断产品有没有创造价值，并区分相关和因果。'],
  ['组织与管理', '团队结构、协作机制、治理和资源配置', ['m08', 'm06'], '让团队边界、决策权和资源配置支撑产品长期运行。'],
  ['安全与法律', '隐私、数据治理、合规和风险管理', ['m08', 'm05'], '划出不能越过的线：数据怎样收集、保存、删除，风险由谁负责。']
 ];
 const svg = $('wh-svg'), cx = 260, cy = 205;
 const mods = D.MODULES.map((m, i) => { const a = -Math.PI / 2 + i * Math.PI / 4; return [cx + 78 * Math.cos(a), cy + 78 * Math.sin(a)]; });
 const lines = S('g', {}, svg);
 S('circle', {cx, cy, r: 40, style: 'fill:var(--ink)'}, svg);
 S('text', {x: cx, y: cy - 2, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, style: 'fill:var(--bg)', text: '软件'}, svg);
 S('text', {x: cx, y: cy + 15, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, style: 'fill:var(--bg)', text: '产品'}, svg);
 const mn = mods.map((p, i) => {
  const c = S('circle', {cx: p[0], cy: p[1], r: 15, style: 'fill:var(--card);stroke:var(--rule)', 'stroke-width': 1.5}, svg);
  S('text', {x: p[0], y: p[1] + 4, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, class: 'serif', style: 'fill:var(--ink)', text: D.MODULES[i].n}, svg);
  return c;
 });
 const outer = ds.map((d, i) => { const a = -Math.PI / 2 + (i + .5) * Math.PI / 4; return [cx + 172 * Math.cos(a), cy + 165 * Math.sin(a)]; });
 const ls = [];
 ds.forEach((d, i) => d[2].forEach(m => {
  const j = D.MODULES.findIndex(x => x.id === m);
  ls.push([i, j, S('line', {x1: outer[i][0], y1: outer[i][1], x2: mods[j][0], y2: mods[j][1], style: 'stroke:var(--rule)', 'stroke-width': 1}, lines)]);
 }));
 const gs = ds.map((d, i) => {
  const [x, y] = outer[i], w = d[0].length * 13 + 18;
  const g = S('g', {tabindex: 0, role: 'button', style: 'cursor:pointer'}, svg);
  const r = S('rect', {x: x - w / 2, y: y - 15, width: w, height: 30, style: 'fill:var(--card);stroke:var(--ink)', 'stroke-width': 1.3}, g);
  const t = S('text', {x, y: y + 5, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 600, style: 'fill:var(--ink)', text: d[0]}, g);
  g.addEventListener('click', () => pick(i));
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } });
  return {r, t};
 });
 const pick = i => {
  gs.forEach((o, k) => { o.r.style.fill = k === i ? 'var(--ink)' : 'var(--card)'; o.t.style.fill = k === i ? 'var(--bg)' : 'var(--ink)'; });
  ls.forEach(([a, , l]) => { l.style.stroke = a === i ? 'var(--red)' : 'var(--rule)'; l.setAttribute('stroke-width', a === i ? 2.4 : 1); l.style.opacity = a === i ? 1 : .5; });
  mn.forEach((c, j) => { const on = ds[i][2].includes(D.MODULES[j].id); c.style.fill = on ? 'var(--rs)' : 'var(--card)'; c.style.stroke = on ? 'var(--red)' : 'var(--rule)'; });
  $('wh-say').innerHTML = `<h4>${ds[i][0]}</h4><p>${ds[i][3]}</p><p class="small" style="margin-top:4px">关注：${ds[i][1]}</p><p style="margin-top:6px">主要支撑：${ds[i][2].map(chip).join('')}</p>`;
 };
 pick(0);
});

// ===== 2.4 产品体检雷达 =====
safe('d-health', () => {
 const dims = [
  ['用户价值', '是否解决重要问题？', '先回到用户与市场研究：问题是否真实、是否重要、证据够不够强。没有用户价值，其他维度再高也没有意义。', ['m01', 'm02']],
  ['可用性', '用户能否理解并顺利使用？', '去体验设计：用真实任务做可用性测试，找出用户在哪一步卡住。', ['m04']],
  ['商业价值', '收入、成本或组织目标是否可持续？', '去战略与商业模式：算清单位经济，确认规模增长能改善而不是恶化账本。', ['m02', 'm07']],
  ['技术可行性', '系统能否可靠实现？', '去架构与交付：在成本、性能、安全和可靠性约束下，是否有可行的设计。', ['m05', 'm06']],
  ['组织可行性', '团队是否具备交付和维护能力？', '去组织与治理：团队结构、技能和协作机制能否长期支撑这个产品。', ['m08']],
  ['风险可控性', '隐私、安全、合规和声誉风险是否可接受？', '去治理与风险：数据怎样收集和保护，谁为哪类风险负责。', ['m08']]
 ];
 const presets = [
  [2, 2, 1, 5, 4, 3, '技术很强、团队也能交付，但没人验证过用户是否需要它。'],
  [5, 5, 1, 4, 3, 4, '用户很喜欢，体验也好，可每个用户都在亏钱。'],
  [3, 4, 4, 3, 2, 1, '靠激进的数据收集和诱导式设计换来短期增长，风险在悄悄累积。'],
  [4, 4, 3, 4, 4, 4, '没有特别突出的长板，也没有致命短板。']
 ];
 const v = [3, 3, 3, 3, 3, 3];
 $('hc-ctl').innerHTML = dims.map((d, i) => `<div class="ctl"><label for="hc-${i}">${d[0]}</label><input type="range" id="hc-${i}" min="1" max="5" step="1" value="3"><output for="hc-${i}">3</output></div>`).join('');
 const svg = $('hc-svg');
 let note = '';
 const draw = () => {
  const [w, H] = svgSize(svg, w => Math.min(w, 440) * .86);
  svg.innerHTML = '';
  const cx = w / 2, cy = H / 2 + 4, R = Math.min(Math.min(w, H) / 2 - 46, (cx - 72) / .866 - 22);
  const pt = (i, r) => [cx + r * Math.sin(i * Math.PI / 3), cy - r * Math.cos(i * Math.PI / 3)];
  for (let l = 1; l <= 5; l++) S('polygon', {points: dims.map((_, i) => pt(i, R * l / 5)).join(' '), fill: 'none', style: `stroke:var(--rule)`, 'stroke-width': l === 5 ? 1.5 : 1}, svg);
  dims.forEach((d, i) => {
   S('line', {x1: cx, y1: cy, x2: pt(i, R)[0], y2: pt(i, R)[1], style: 'stroke:var(--rule)'}, svg);
   const [x, y] = pt(i, R + 22);
   S('text', {x, y: y + 4, 'text-anchor': Math.abs(x - cx) < 5 ? 'middle' : x > cx ? 'start' : 'end', 'font-size': 13, 'font-weight': 600, style: 'fill:var(--ink)', text: d[0]}, svg);
  });
  const mn = Math.min(...v);
  S('polygon', {points: v.map((x, i) => pt(i, R * x / 5)).join(' '), style: 'fill:var(--rs);stroke:var(--red);fill-opacity:.7', 'stroke-width': 2}, svg);
  v.forEach((x, i) => { const [px, py] = pt(i, R * x / 5); S('circle', {cx: px, cy: py, r: x === mn ? 6 : 4, style: x === mn ? 'fill:var(--red)' : 'fill:var(--ink)'}, svg); });
 };
 const update = () => {
  v.forEach((x, i) => { $(`hc-${i}`).value = x; document.querySelector(`output[for="hc-${i}"]`).textContent = x; });
  const avg = v.reduce((a, b) => a + b) / 6, mn = Math.min(...v);
  $('hc-avg').textContent = avg.toFixed(1);
  $('hc-min').textContent = mn;
  const weak = dims.filter((_, i) => v[i] === mn);
  let s = note ? `<span class="mute">${note}</span> ` : '';
  if (mn >= 4) s += '<b>没有明显短板。</b>六个条件同时成立，产品才可能成功。接下来要防止的是：随着市场和组织变化，某一项悄悄掉下去。';
  else s += `<b>短板：${weak.map(d => d[0]).join('、')}（${weak[0][1]}）</b>${weak[0][2]} ${[...new Set(weak.flatMap(d => d[3]))].map(chip).join('')}`;
  if (mn <= 2 && avg >= 3.2) s += '<br><span class="small">平均分看着不低，可短板会一票否决：用户不需要的产品，技术再好也没用。</span>';
  $('hc-say').innerHTML = s;
  draw();
 };
 dims.forEach((_, i) => $(`hc-${i}`).addEventListener('input', e => { v[i] = +e.target.value; note = ''; qa('#hc-pre button').forEach(b => b.setAttribute('aria-pressed', 'false')); update(); }));
 M.seg('hc-pre', d => { const p = presets[+d.p]; p.slice(0, 6).forEach((x, i) => v[i] = x); note = p[6]; update(); });
 watch(svg, draw);
 update();
});

// ===== 2.2 视角演进 =====
safe('d-persp', () => {
 const ps = [
  ['项目交付', '按范围、时间、成本完成项目', '容易把交付完成误认为价值实现', '按期、按预算、按范围上线'],
  ['功能开发', '实现需求列表', '可能开发没人需要的功能', '需求列表全部实现'],
  ['用户中心设计', '用户目标和体验', '缺少商业与工程约束时难以持续', '用户能顺利完成任务'],
  ['产品管理', '价值、可行性、战略和结果', '需要跨团队协调', '取得预期的用户和业务结果'],
  ['产品运营', '使用、留存、增长和商业表现', '可能过度追逐短期指标', '留存、增长和收入改善'],
  ['产品系统演进', '市场、产品、技术、组织共同演进', '需要系统思维和治理', '产品、技术和组织能持续适应变化']
 ];
 const list = $('ps-list');
 list.innerHTML = ps.map((p, i) => `<li><button aria-pressed="${i === 0}" style="height:${46 + i * 16}px">${p[0]}</button></li>`).join('');
 const pick = i => {
  qa('button', list).forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $('ps-say').innerHTML = `<p class="sn">视角 ${i + 1} / 6</p><h4>${ps[i][0]}</h4><p><b>关注重点</b>　${ps[i][1]}</p><p><b>眼中的成功</b>　${ps[i][3]}</p><p class="red"><b>局限</b>　${ps[i][2]}</p>`;
 };
 list.addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(qa('button', list).indexOf(b)); });
 pick(0);
});

// ===== 2.3 系统模型 =====
safe('d-sys', () => {
 const parts = {
  in: ['输入', '用户问题、市场机会、组织战略、技术能力、资金和资源。'],
  tr: ['转换', '研究、决策、设计、开发、测试、发布和运营：八个模块大多在这里。'],
  out: ['输出', '用户价值，以及组织获得的商业或战略结果。'],
  fb: ['反馈', '用户行为、市场变化、业务指标、运行数据和风险事件，回流修正下一轮输入。产品不是一次性输出，而是通过反馈循环不断修正的系统。'],
  cs: ['约束', '成本、时间、法规、技术、组织能力、安全和质量：它们不产出价值，但划定了可行的设计空间。']
 };
 const svg = $('sys-svg');
 const defs = S('defs', {}, svg);
 const mk = S('marker', {id: 'sy-ar', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto'}, defs);
 S('path', {d: 'M0,0L10,5L0,10z', style: 'fill:var(--ink)'}, mk);
 const els = {};
 const box = (k, x, y, w, h, sub) => {
  const g = S('g', {tabindex: 0, role: 'button', style: 'cursor:pointer'}, svg);
  const r = S('rect', {x, y, width: w, height: h, style: 'fill:var(--card);stroke:var(--ink)', 'stroke-width': 1.5}, g);
  const t = S('text', {x: x + w / 2, y: y + h / 2 - (sub ? 4 : -5), 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, style: 'fill:var(--ink)', text: parts[k][0]}, g);
  let t2; if (sub) t2 = S('text', {x: x + w / 2, y: y + h / 2 + 14, 'text-anchor': 'middle', 'font-size': 11.5, style: 'fill:var(--mute)', text: sub}, g);
  g.addEventListener('click', () => pick(k)); g.addEventListener('keydown', e => { if (e.key === 'Enter') pick(k); });
  els[k] = {r, t, t2};
 };
 // 约束条
 box('cs', 20, 12, 520, 36, '成本 · 时间 · 法规 · 技术 · 组织 · 安全 · 质量');
 els.cs.t.setAttribute('x', 60); els.cs.t.setAttribute('y', 35); els.cs.t2.setAttribute('x', 320); els.cs.t2.setAttribute('y', 34);
 [140, 280, 420].forEach(x => S('path', {d: `M${x},48 L${x},78`, style: 'stroke:var(--ochre)', 'stroke-width': 1.5, 'stroke-dasharray': '3 3', 'marker-end': 'url(#sy-ar)'}, svg));
 box('in', 20, 84, 130, 70, '问题 · 机会 · 资源');
 box('tr', 215, 84, 130, 70, '研究 → 运营');
 box('out', 410, 84, 130, 70, '用户价值 · 结果');
 S('path', {d: 'M150,119 L212,119', style: 'stroke:var(--ink)', 'stroke-width': 1.8, 'marker-end': 'url(#sy-ar)'}, svg);
 S('path', {d: 'M345,119 L407,119', style: 'stroke:var(--ink)', 'stroke-width': 1.8, 'marker-end': 'url(#sy-ar)'}, svg);
 const fbp = S('path', {d: 'M475,154 C475,232 85,232 85,157', fill: 'none', style: 'stroke:var(--slate)', 'stroke-width': 2, 'stroke-dasharray': '6 4', 'marker-end': 'url(#sy-ar)'}, svg);
 const g = S('g', {tabindex: 0, role: 'button', style: 'cursor:pointer'}, svg);
 S('rect', {x: 225, y: 200, width: 110, height: 28, style: 'fill:var(--pale);stroke:var(--slate)'}, g);
 const ft = S('text', {x: 280, y: 219, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, style: 'fill:var(--slate)', text: '反馈'}, g);
 g.addEventListener('click', () => pick('fb')); g.addEventListener('keydown', e => { if (e.key === 'Enter') pick('fb'); });
 const pick = k => {
  Object.entries(els).forEach(([kk, o]) => { o.r.style.fill = kk === k ? 'var(--ink)' : 'var(--card)'; o.t.style.fill = kk === k ? 'var(--bg)' : 'var(--ink)'; if (o.t2) o.t2.style.fill = kk === k ? 'var(--bg)' : 'var(--mute)'; });
  fbp.setAttribute('stroke-width', k === 'fb' ? 3.5 : 2);
  $('sys-say').innerHTML = `<h4>${parts[k][0]}</h4><p>${parts[k][1]}</p>`;
 };
 pick('fb');
});

// ===== 3.1 纵向八层 =====
safe('d-layers', () => {
 const L = [['问题层', '现实中存在什么问题？'], ['概念层', '描述问题需要哪些概念？'], ['理论层', '有哪些理论解释问题及其机制？'], ['方法层', '如何研究、判断和解决？'], ['模型层', '如何结构化复杂问题？'], ['工具层', '使用哪些工具辅助实践？'], ['案例层', '现实产品如何应用？'], ['验证层', '如何检验结果和适用边界？']];
 const T = [
  ['用户嘴上要的功能做出来了，却没人用。', '任务（功能、情感、社会）、触发情境、期望进展、替代方案、阻力。', 'JTBD 理论：用户「雇用」产品来取得进展（Christensen 等，《Competing Against Luck》）。', '回溯用户最近一次「换方案」的访谈，追问时间线和当时的取舍。', '任务陈述句式「当……我想……以便……」；推动改变的力与阻碍改变的力。', '访谈提纲、录音转写、亲和图归类。', '用户为什么从通用聊天机器人换到陪伴类应用？换走时放弃了什么？', '依据任务做的改动是否提升了激活和留存？访谈结论有没有得到行为数据支持？'],
  ['单体越来越大，多个团队互相阻塞，一处发布拖累全部。', '服务边界、独立部署、服务间通信、数据自治、最终一致性。', '康威定律；信息隐藏与模块化；分布式系统的一致性与可用性权衡。', '按限界上下文拆分；先做模块化单体，边界被验证后再逐步抽出服务。', 'C4 容器图、上下文映射、服务依赖图。', '容器与编排、API 网关、链路追踪、契约测试。', '大型平台的服务化演进（注意：它们的规模和组织条件难以复制）。', '部署频率、变更前置时间、故障恢复时间有没有改善？跨服务调用和运维成本能否承受？'],
  ['改了新手引导之后留存涨了，是改动的功劳，还是赶上了假期？', '实验单位、对照组、随机化、样本量、主指标、护栏指标、p 值、统计功效。', '随机对照试验与假设检验；因果推断。', '先写假设和主指标，算样本量，固定实验时长，跑满再分析。', '双比例 z 检验、样本量公式、效应量与置信区间。', '实验分流平台、埋点与指标系统、统计脚本。', '本页 07 模块的「偷看」模拟：每天看结果、一显著就停，误报会成倍增加。', '用 A/A 实验检查分流是否均匀；复现实验；长期指标是否跟随短期结果。']
 ];
 const show = k => { $('ly-list').innerHTML = L.map((l, i) => `<li><b>${i + 1}</b><span>${l[0]}<small>${l[1]}</small></span><p>${T[k][i]}</p></li>`).join(''); };
 M.seg('ly-seg', d => show(+d.k));
 show(0);
});
})();
