// 知识地图（10.1）+ 五条主线（6.1）+ 依赖图（6.3）+ 关系类型（6.2）+ 权衡（6.4 / 5.5）
(() => {
const {$, qa, S, esc, safe, chip, mod} = M;

// ===== 知识地图 =====
safe('d-kmap', () => {
 const km = $('km');
 const nodeName = id => id[0] === 'f' ? D.FOUND[+id.slice(1)] : mod(id.slice(0, 3)).nodes[+id.split('-')[1]];
 km.innerHTML = `<svg class="back" aria-hidden="true"></svg>
  <div class="fstrip"><span>基础理论</span>${D.FOUND.map((f, i) => `<button class="fn" data-id="f${i}">${f}</button>`).join('')}</div>
  <div class="kgrid">${D.MODULES.map((m, i) => `<div class="mcard c${i + 1}" data-m="${m.id}">
    <header tabindex="0" role="button" aria-label="${m.name}"><b>${m.n}</b><span>${m.name}</span></header>
    <div class="nodes">${m.nodes.map((n, j) => `<button class="kn" data-id="${m.id}-${j}">${n}</button>`).join('')}</div></div>`).join('')}</div>
  <svg class="front" aria-hidden="true" style="z-index:2"></svg>`;
 const back = km.querySelector('svg.back'), front = km.querySelector('svg.front');
 const el = id => km.querySelector(`[data-id="${id}"]`);
 const show = {main: true, fb: true, cs: true, fd: false};
 let thread = -1, step = 0, focus = null;

 // 两个元素之间的连线：按相对位置选择出发和到达的边
 const link = (a, b) => {
  const k = km.getBoundingClientRect(), ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
  const A = {l: ra.left - k.left, r: ra.right - k.left, t: ra.top - k.top, b: ra.bottom - k.top}, B = {l: rb.left - k.left, r: rb.right - k.left, t: rb.top - k.top, b: rb.bottom - k.top};
  A.cx = (A.l + A.r) / 2; A.cy = (A.t + A.b) / 2; B.cx = (B.l + B.r) / 2; B.cy = (B.t + B.b) / 2;
  let p0, p1, c0, c1;
  if (a.closest('.mcard') && a.closest('.mcard') === b.closest('.mcard')) { // 同一模块内：从左侧绕一个括号
   p0 = [A.l, A.cy]; p1 = [B.l, B.cy];
   return `M${p0}C${A.l - 16},${A.cy} ${B.l - 16},${B.cy} ${p1}`;
  }
  if (B.l > A.r + 4) { p0 = [A.r, A.cy]; p1 = [B.l, B.cy]; const d = Math.max(24, (p1[0] - p0[0]) / 2); c0 = [p0[0] + d, p0[1]]; c1 = [p1[0] - d, p1[1]]; }
  else if (B.r < A.l - 4) { p0 = [A.l, A.cy]; p1 = [B.r, B.cy]; const d = Math.max(24, (p0[0] - p1[0]) / 2); c0 = [p0[0] - d, p0[1]]; c1 = [p1[0] + d, p1[1]]; }
  else if (B.t > A.b) { p0 = [A.cx, A.b]; p1 = [B.cx, B.t]; const d = Math.max(16, (p1[1] - p0[1]) / 2); c0 = [p0[0], p0[1] + d]; c1 = [p1[0], p1[1] - d]; }
  else { p0 = [A.cx, A.t]; p1 = [B.cx, B.b]; const d = Math.max(16, (p0[1] - p1[1]) / 2); c0 = [p0[0], p0[1] - d]; c1 = [p1[0], p1[1] + d]; }
  return `M${p0}C${c0} ${c1} ${p1}`;
 };
 const markers = svg => {
  const defs = S('defs', {}, svg);
  [['main', '--mute'], ['fb', '--slate'], ['cs', '--ochre'], ['fd', '--mute'], ['hot', '--red']].forEach(([k, c]) => {
   const m = S('marker', {id: `km-${k}-${svg.classList[0]}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: k === 'hot' ? 10 : 8, markerHeight: k === 'hot' ? 10 : 8, markerUnits: 'userSpaceOnUse', orient: 'auto'}, defs);
   S('path', {d: 'M0,0L10,5L0,10z', style: `fill:var(${c})`}, m);
  });
 };
 const draw = () => {
  const narrow = km.clientWidth < 520;
  back.innerHTML = ''; front.innerHTML = '';
  markers(back); markers(front);
  if (!narrow) D.EDGES.forEach(([f, t, k, lab]) => {
   if (!show[k]) return;
   const hot = focus && (f === focus || t === focus);
   const p = S('path', {d: link(el(f), el(t)), class: `kedge ${k}${hot ? ' hot' : ''}`, 'marker-end': `url(#km-${hot ? 'hot' : k}-back)`}, hot ? front : back);
   if (lab) S('title', {text: lab}, p);
  });
  if (thread >= 0) {
   const st = D.THREADS[thread].steps;
   for (let i = 1; i <= step; i++) {
    const a = st[i - 1][1], b = st[i][1];
    if (a !== b) S('path', {d: link(el(a), el(b)), class: 'kedge hot', 'marker-end': 'url(#km-hot-front)'}, front);
   }
  }
 };
 const paint = () => {
  qa('.kn,.fn', km).forEach(b => b.classList.remove('hot', 'warm', 'sel'));
  qa('.mcard', km).forEach(c => c.classList.remove('act'));
  km.classList.toggle('dim', thread >= 0);
  if (thread >= 0) {
   const st = D.THREADS[thread].steps;
   st.forEach((s, i) => { if (i < step) el(s[1]).classList.add('warm'); });
   el(st[step][1]).classList.remove('warm');
   el(st[step][1]).classList.add('hot');
   st.forEach(s => km.querySelector(`.mcard[data-m="${s[1].slice(0, 3)}"]`)?.classList.add('act'));
  }
  if (focus) el(focus)?.classList.add('sel');
  draw();
 };
 // 主线
 $('km-thr').innerHTML = D.THREADS.map((t, i) => `<button aria-pressed="false" data-i="${i}">主线${'一二三四五'[i]}<small>${t.name}</small></button>`).join('');
 const setThread = i => {
  thread = i; step = 0; focus = null;
  qa('#km-thr button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  renderChain();
 };
 const renderChain = () => {
  if (thread < 0) { $('km-chain').innerHTML = ''; $('km-step').innerHTML = '<span class="mute">还没有选择主线。</span>'; paint(); return; }
  const t = D.THREADS[thread];
  $('km-chain').innerHTML = t.steps.map((s, i) => `<button data-i="${i}" class="${i === step ? 'on' : i < step ? 'done' : ''}">${s[0]}</button>`).join('<i>→</i>');
  const s = t.steps[step], m = mod(s[1].slice(0, 3));
  $('km-step').innerHTML = `<b style="display:inline;color:var(--red)">${step + 1} / ${t.steps.length}　${s[0]}</b>　${s[2]} ${chip(m.id)}` + (step === t.steps.length - 1 ? `<br><span class="small">${t.sum}</span>` : '');
  $('km-prev').disabled = step === 0; $('km-next').disabled = step === t.steps.length - 1;
  paint();
 };
 $('km-thr').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setThread(+b.dataset.i); });
 $('km-chain').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { step = +b.dataset.i; renderChain(); } });
 $('km-next').onclick = () => { if (thread < 0) return setThread(0); step = Math.min(step + 1, D.THREADS[thread].steps.length - 1); renderChain(); };
 $('km-prev').onclick = () => { if (thread < 0) return; step = Math.max(step - 1, 0); renderChain(); };
 ['main', 'fb', 'cs', 'fd'].forEach(k => $('km-' + k).addEventListener('change', e => { show[k] = e.target.checked; draw(); }));

 // 模块面板
 const panel = id => {
  const m = mod(id);
  $('km-panel').innerHTML = `<div><p class="small" style="margin:0">模块 ${m.n}</p><h3 style="margin-bottom:6px">${m.name}</h3><p style="margin:0 0 6px">${m.goal}</p>
   <dl class="io"><dt>核心研究对象</dt><dd>${m.obj}</dd><dt>主要输出</dt><dd>${m.out}</dd></dl>
   <p style="margin-top:10px"><a class="b sm" href="#${m.id}" style="text-decoration:none;display:inline-block">跳到模块 ${m.n} 的演示 →</a></p></div>
   <div><p class="small" style="margin:0 0 4px">二级模块（共 ${m.subs.reduce((a, s) => a + s.items.length, 0)} 个三级知识点）</p>${m.subs.map(s => `<div style="border-top:1px solid var(--rule);padding:5px 0;font-size:14.5px"><b class="red serif" style="margin-right:6px">${s.n}</b>${s.name}<span class="small">　${s.items.length} 项</span></div>`).join('')}</div>`;
 };
 const nodeInfo = id => {
  const ins = D.EDGES.filter(e => e[1] === id), outs = D.EDGES.filter(e => e[0] === id);
  const kn = {main: '主流程', fb: '反馈', cs: '约束', fd: '理论支撑'};
  const li = (e, other) => `<span class="pill">${nodeName(other)}<span class="mute"> · ${e[3] || kn[e[2]]}</span></span>`;
  return `<p class="note" style="margin-top:8px"><b>节点「${nodeName(id)}」</b>${ins.length ? '来自：' + ins.map(e => li(e, e[0])).join('') : ''}${outs.length ? '<br>通向：' + outs.map(e => li(e, e[1])).join('') : ''}${!ins.length && !outs.length ? '<span class="mute">它与其他模块的连接都经过同模块的相邻节点。</span>' : ''}</p>`;
 };
 km.addEventListener('click', e => {
  const h = e.target.closest('.mcard header');
  if (h) { panel(h.parentElement.dataset.m); return; }
  const b = e.target.closest('.kn,.fn');
  if (!b) return;
  const id = b.dataset.id;
  focus = focus === id ? null : id;
  if (id[0] === 'f' && focus) { show.fd = true; $('km-fd').checked = true; }
  if (id[0] === 'm') panel(id.slice(0, 3));
  else $('km-panel').innerHTML = `<div><h3>${D.FOUND[+id.slice(1)]}</h3><p>基础理论不直接产出产品，但为某个模块提供解释工具。</p></div><div></div>`;
  if (focus) $('km-panel').firstElementChild.insertAdjacentHTML('beforeend', nodeInfo(id));
  paint();
 });
 km.addEventListener('keydown', e => { const h = e.target.closest('.mcard header'); if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); panel(h.parentElement.dataset.m); } });
 M.watch(km, draw);
 addEventListener('load', draw);
 document.fonts?.ready.then(draw);
 setThread(0);
 panel('m01');
});

// ===== 6.3 / 9.5 学习依赖图 =====
safe('d-dep', () => {
 const N = {
  A: ['经济学、心理学、统计学、计算机科学', 380, 34, 330, '基础学科。不必学完再开始，但碰到「为什么」时要回到这里：市场结构问经济学，用户行为问心理学，实验问统计学，系统问计算机科学。'],
  B: ['市场与用户研究', 380, 110, 200, '整个体系的入口：先确认问题真实存在、值得解决。对应模块 01。'],
  C: ['产品战略与商业模式', 170, 186, 200, '在机会之上选择服务谁、怎样竞争、怎样赚钱。对应模块 02。'],
  D: ['产品定义与需求工程', 380, 262, 200, '把战略和机会变成可实现、可测试的规格。对应模块 03。'],
  E: ['HCI 与交互设计', 180, 338, 180, '让规格变成用户能理解、能完成任务的体验。对应模块 04。'],
  F: ['领域建模与 DDD', 380, 414, 180, '从需求和流程里识别业务概念和边界，是从产品走向架构的桥。对应模块 05。'],
  G: ['软件架构与系统设计', 380, 490, 200, '按质量属性、团队能力和规模选择结构。对应模块 05。'],
  H: ['工程交付与质量', 380, 566, 180, '测试、CI/CD、发布和可靠性。对应模块 06。'],
  I: ['产品运营与数据分析', 200, 642, 200, '用真实数据检验假设，并把结论反馈给用户研究和战略。对应模块 07。'],
  J: ['组织与产品治理', 640, 338, 170, '它不在主流程上，却约束需求定义和架构、支撑交付。对应模块 08。'],
  K: ['独立产品创新实践', 600, 642, 190, '综合运用全部知识，从零做出并运营一个产品（第四阶段）。']
 };
 const E = [['A', 'B'], ['B', 'C'], ['B', 'D'], ['C', 'D'], ['D', 'E'], ['D', 'F'], ['E', 'F'], ['F', 'G'], ['G', 'H'], ['H', 'I'], ['I', 'B', 'fb'], ['I', 'C', 'fb'], ['J', 'D', 'cs', '协同约束'], ['J', 'G', 'cs', '协同约束'], ['J', 'H', 'cs', '支持交付'], ['I', 'K'], ['J', 'K']];
 const svg = $('dep-svg');
 svg.setAttribute('viewBox', '0 0 760 680');
 const defs = S('defs', {}, svg);
 [['n', '--mute'], ['u', '--slate'], ['d', '--red']].forEach(([k, c]) => { const m = S('marker', {id: 'dp-' + k, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto'}, defs); S('path', {d: 'M0,0L10,5L0,10z', style: `fill:var(${c})`}, m); });
 const H = 36, box = k => { const [, x, y, w] = N[k]; return {l: x - w / 2, r: x + w / 2, t: y - H / 2, b: y + H / 2, x, y}; };
 const pathOf = ([f, t, kind]) => {
  const a = box(f), b = box(t);
  if (kind === 'fb') { const off = t === 'B' ? 26 : 50; return `M${a.l},${a.y} C${off},${a.y} ${off},${b.y} ${b.l},${b.y}`; }
  if (f === 'J' && t === 'K') return `M${a.x},${a.b} C${a.x},${a.b + 120} ${b.x + 40},${b.t - 120} ${b.x + 40},${b.t}`;
  if (f === 'I' && t === 'K') return `M${a.r},${a.y} L${b.l},${b.y}`;
  if (f === 'J') return `M${a.l},${a.y} C${a.l - 60},${a.y} ${b.r + 60},${b.y} ${b.r},${b.y}`;
  if (Math.abs(a.x - b.x) < 5) return `M${a.x},${a.b} L${b.x},${b.t}`;
  if (b.y > a.y) return `M${a.x},${a.b} C${a.x},${(a.b + b.t) / 2} ${b.x},${(a.b + b.t) / 2} ${b.x},${b.t}`;
  return `M${a.x},${a.t} L${b.x},${b.b}`;
 };
 const ep = E.map(e => { const p = S('path', {d: pathOf(e), class: 'de' + (e[2] ? ' dash' : ''), 'marker-end': 'url(#dp-n)'}, svg); if (e[3]) { const a = box(e[0]), b = box(e[1]); S('text', {x: (a.l + b.r) / 2 + 4, y: (a.y + b.y) / 2 - 4, 'font-size': 11, style: 'fill:var(--ochre)', text: e[3]}, svg); } return p; });
 S('text', {x: 14, y: 400, 'font-size': 11.5, style: 'fill:var(--slate)', transform: 'rotate(-90 14 400)', 'text-anchor': 'middle', text: '反馈：运营数据回到研究与战略'}, svg);
 const ng = {};
 Object.entries(N).forEach(([k, [name, x, y, w]]) => {
  const g = S('g', {class: 'dn', tabindex: 0, role: 'button', 'aria-label': name}, svg);
  S('rect', {x: x - w / 2, y: y - H / 2, width: w, height: H, rx: 3}, g);
  S('text', {x, y: y + 5, 'text-anchor': 'middle', text: name}, g);
  g.addEventListener('click', () => pick(k));
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(k); } });
  ng[k] = g;
 });
 const walk = (k, dir) => { // dir: 0 向上找前置，1 向下找后续；忽略反馈边避免环
  const seen = new Set(), st = [k];
  while (st.length) { const c = st.pop(); E.forEach(e => { if (e[2] === 'fb') return; const [a, b] = dir ? [e[0], e[1]] : [e[1], e[0]]; if (a === c && !seen.has(b)) { seen.add(b); st.push(b); } }); }
  return seen;
 };
 const pick = k => {
  const up = walk(k, 0), dn = walk(k, 1);
  Object.entries(ng).forEach(([kk, g]) => { g.classList.toggle('sel', kk === k); g.classList.toggle('up', up.has(kk)); g.classList.toggle('down', dn.has(kk)); g.classList.toggle('fade', kk !== k && !up.has(kk) && !dn.has(kk)); });
  E.forEach((e, i) => {
   const isUp = e[2] !== 'fb' && (up.has(e[0]) || e[0] === k) && (up.has(e[1]) || e[1] === k) && e[0] !== k;
   const isDn = e[2] !== 'fb' && (dn.has(e[1])) && (dn.has(e[0]) || e[0] === k);
   const isFb = e[2] === 'fb' && (e[0] === k || e[1] === k);
   ep[i].setAttribute('class', 'de' + (e[2] ? ' dash' : '') + (isUp ? ' up' : isDn ? ' down' : isFb ? ' down' : ' fade'));
   ep[i].setAttribute('marker-end', `url(#dp-${isUp ? 'u' : isDn || isFb ? 'd' : 'n'})`);
  });
  const nm = s => [...s].sort().map(x => N[x][0]).join('、') || '无';
  $('dep-say').innerHTML = `<h4>${N[k][0]}</h4><p>${N[k][4]}</p><p style="margin-top:6px"><b class="red" style="color:var(--slate)">前置</b>　${nm(up)}</p><p><b class="red">影响</b>　${nm(dn)}</p>`;
 };
 pick('F');
});

// ===== 6.2 关系类型 =====
safe('rels', () => {
 const glyph = [
  '<path d="M4,10H44" stroke="currentColor" stroke-width="2"/><path d="M40,5L48,10L40,15z" fill="currentColor"/>',
  '<path d="M4,10H44" stroke="var(--red)" stroke-width="2.5"/><path d="M40,5L48,10L40,15z" fill="var(--red)"/>',
  '<path d="M14,10H48" stroke="currentColor" stroke-width="2"/><path d="M2,10L8,5L14,10L8,15z" fill="currentColor"/>',
  '<path d="M4,10H40" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3"/><path d="M38,4L48,10L38,16z" fill="var(--card)" stroke="currentColor" stroke-width="1.5"/>',
  '<rect x="2" y="5" width="10" height="10" fill="currentColor"/><path d="M12,10H38" stroke="currentColor" stroke-width="2"/><rect x="40" y="5" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  '<path d="M4,10H44" stroke="var(--ochre)" stroke-width="2" stroke-dasharray="2 4"/><path d="M40,5L48,10L40,15z" fill="var(--ochre)"/>',
  '<circle cx="8" cy="10" r="5" fill="var(--slate)"/><circle cx="44" cy="10" r="5" fill="var(--slate)"/><path d="M13,10H39" stroke="var(--slate)" stroke-width="2"/>',
  '<path d="M4,10H48" stroke="var(--red)" stroke-width="2"/><path d="M20,3L32,17M32,3L20,17" stroke="var(--red)" stroke-width="2.5"/>',
  '<path d="M4,10H44" stroke="currentColor" stroke-width="2" stroke-dasharray="1 3"/><circle cx="8" cy="10" r="2" fill="currentColor"/><circle cx="22" cy="10" r="3" fill="currentColor"/><path d="M40,5L48,10L40,15z" fill="currentColor"/>',
  '<path d="M44,6C30,-2 10,-2 6,10C10,20 30,20 40,14" fill="none" stroke="var(--slate)" stroke-width="2" stroke-dasharray="4 3"/><path d="M36,10L44,15L36,19z" fill="var(--slate)"/>'
 ];
 $('rels').innerHTML = D.RELS.map((r, i) => `<div><svg viewBox="0 0 52 20" aria-hidden="true" style="color:var(--ink)">${glyph[i]}</svg><span><b>${r[0]}${r[1] !== '—' ? ` <code class="small">${r[1]}</code>` : ''}</b>${r[2]}<br><small>例：${r[3]}</small></span></div>`).join('');
});

// ===== 6.4 / 5.5 权衡台 =====
safe('d-trade', () => {
 const P = [
  ['用户体验', '商业化', '体验纯净，但收入可能撑不起服务成本，产品活不长。', '短期变现可能损害长期信任：弹窗、诱导付费会推高流失。', '在不打断核心任务的位置变现，并把留存设为护栏指标。'],
  ['快速交付', '长期质量', '速度压力累积技术债务，之后每次改动都更慢。', '打磨过度，可能错过验证假设的窗口。', '有意识地借技术债：记录在案，排进计划偿还。'],
  ['数据驱动', '探索创新', '已有指标不一定能发现新需求，容易在局部反复优化。', '凭直觉做大改动，缺少验证，失败成本高。', '用数据验证增量改进，用定性研究和小实验寻找新方向。'],
  ['标准化', '灵活性', '协作成本低，但过度标准化会限制局部创新。', '各团队各搞一套，协作、集成和维护成本上升。', '统一接口和关键约定，内部实现由团队自主决定。'],
  ['隐私', '个性化', '最小化收集，个性化体验受限。', '更多数据改善体验，也增加隐私风险和合规负担。', '说明用途、让用户可查看可删除，只收集能明显改善体验的数据。']
 ];
 const A = [
  ['性能', '成本', '极致低延迟需要更多机器、缓存和冗余，成本陡增。', '省钱，但高峰期延迟和失败率上升。', '按 SLO 定目标，超出用户需要的性能不再买单。'],
  ['可用性', '一致性', '网络故障时继续服务，但不同节点可能读到旧数据。', '数据始终一致，但故障时部分请求只能失败或等待。', '按业务区分：余额和额度要强一致，已读状态可以最终一致。'],
  ['安全', '易用', '多重验证和审批让每次操作都变慢。', '一路顺畅，但攻击面更大。', '按风险分级：高风险操作加验证，日常操作不打扰。'],
  ['灵活性', '简单性', '处处可配置、可插拔，代码和概念多到没人看得懂。', '简单直接，但需求一变就要改核心代码。', '只在已经变化过、或明确会变化的地方预留扩展点。'],
  ['独立部署', '运维简单', '团队自治发布，但要管服务发现、链路追踪和分布式一致性。', '一个部署单元，简单，但发布互相牵连。', '先模块化单体，等边界被验证后再拆分部署。']
 ];
 const build = (box, arr, pre) => {
  $(box).innerHTML = arr.map((t, i) => `<div class="tr"><span>${t[0]}</span><input type="range" min="0" max="100" value="50" id="${pre}${i}" aria-label="${t[0]}与${t[1]}之间的取舍"><span>${t[1]}</span><p id="${pre}${i}p"></p></div>`).join('');
  arr.forEach((t, i) => {
   const f = () => {
    const v = +$(pre + i).value;
    $(pre + i + 'p').innerHTML = v < 35 ? `<b>偏重${t[0]}：</b>${t[2]}` : v > 65 ? `<b>偏重${t[1]}：</b>${t[3]}` : `<b>折中：</b>${t[4]}`;
   };
   $(pre + i).addEventListener('input', f); f();
  });
 };
 build('trade-p', P, 'tp'); build('trade-a', A, 'ta');
});
})();
