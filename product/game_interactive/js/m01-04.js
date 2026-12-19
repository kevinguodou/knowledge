// 模块 01–04 的演示：玩家与市场、核心玩法、玩家心理、进度与经济
(() => {
const {$, qa, S, esc, svgSize, watch, safe, range, seg, fmt, pct, clamp, lin, poly, chip, RM, gauss} = M;

Object.assign(D.TERMS, {
 selfsel: ['自选择偏差', '主动参加活动的玩家，本来就比不参加的人更活跃。直接比较这两群人，会把「本来就活跃」误当成「活动的效果」。'],
 dynamics: ['Dynamics（动态）', 'MDA 的中间层：玩家和规则互动后自然产生的行为、策略和局势变化。设计者不能直接改它，只能通过改机制间接影响。']
});

// ===== 小工具 =====
const sl = (id, label, min, max, step, val) => `<div class="ctl"><label for="${id}">${label}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><output for="${id}"></output></div>`;
const art = (box, id, title, tags, how, body) => $(box).insertAdjacentHTML('beforeend',
 `<article class="demo" id="${id}"><div class="dh"><h3>${title}</h3><div class="tags">${tags.map(t => `<span class="tag">${t}</span>`).join('')}</div></div><p class="how">${how}</p>${body}</article>`);
const T = (p, x, y, text, o = {}) => S('text', Object.assign({x, y, 'font-size': 12, style: 'fill:var(--mute)', text}, o), p);
const setOut = (id, v) => { const el = $(id); el.value = v; const o = document.querySelector(`output[for="${id}"]`); if (o) o.textContent = v; };
// 坐标轴：返回比例尺
const plot = (svg, w, H, o) => {
 const m = Object.assign({l: 46, r: 14, t: 12, b: 34}, o.m);
 const x = lin(o.x[0], o.x[1], m.l, w - m.r), y = lin(o.y[0], o.y[1], H - m.b, m.t);
 (o.yt || []).forEach(v => { S('line', {x1: m.l, x2: w - m.r, y1: y(v), y2: y(v), style: 'stroke:var(--rule)'}, svg); T(svg, m.l - 6, y(v) + 4, o.yf ? o.yf(v) : v, {'text-anchor': 'end', 'font-size': 11}); });
 (o.xt || []).forEach(v => T(svg, x(v), H - m.b + 15, o.xf ? o.xf(v) : v, {'text-anchor': 'middle', 'font-size': 11}));
 S('line', {x1: m.l, x2: w - m.r, y1: H - m.b, y2: H - m.b, style: 'stroke:var(--ink)'}, svg);
 if (o.xl) T(svg, (m.l + w - m.r) / 2, H - 3, o.xl, {'text-anchor': 'middle'});
 if (o.yl) { const cy = (m.t + H - m.b) / 2; T(svg, 11, cy, o.yl, {'text-anchor': 'middle', transform: `rotate(-90 11 ${cy})`}); }
 return {x, y, m};
};
// 平滑曲线（Catmull-Rom → 贝塞尔）
const smooth = pts => {
 if (pts.length < 2) return '';
 let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
 for (let i = 0; i < pts.length - 1; i++) {
  const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
  const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
  d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
 }
 return d;
};
const onScreen = (el, f) => new IntersectionObserver(es => f(es[es.length - 1].isIntersecting)).observe(el);

// =====================================================================
// 01 玩家动机雷达 → 玩法方向
// =====================================================================
safe('d-m01-motive', () => {
 const NEEDS = ['娱乐', '情绪', '成就', '探索', '社交', '收集'];
 const NEED_D = ['放松、消遣、消磨时间', '解压、兴奋、满足、愉悦', '完成任务、突破记录、掌握技巧', '好奇、发现、新鲜感', '竞争、合作、展示、交流', '收集、解锁、整理、完成图鉴'];
 const TYPES = [
  {name: '休闲放松型', need: '不想思考太多', dir: '消除、合成、模拟', v: [5, 4, 1, 1, 1, 2]},
  {name: '挑战型', need: '喜欢突破难度', dir: '反应、操作、解谜', v: [2, 3, 5, 2, 2, 1]},
  {name: '策略型', need: '喜欢思考和规划', dir: '轻策略、塔防、卡牌', v: [1, 1, 4, 4, 1, 2]},
  {name: '收集型', need: '喜欢积累和解锁', dir: '收集、养成、图鉴', v: [3, 2, 2, 3, 1, 5]},
  {name: '社交型', need: '喜欢比较和分享', dir: '排行榜、多人挑战', v: [3, 3, 3, 1, 5, 1]}
 ];
 // 启发式权重：每种玩法方向对六种需求的满足程度（0–3）
 const G = [
  ['消除', [3, 3, 1, 1, 1, 1]],
  ['合成', [3, 2, 1, 2, 0, 2]],
  ['模拟经营', [2, 2, 1, 2, 0, 3]],
  ['放置', [3, 1, 0, 1, 0, 3]],
  ['反应', [1, 3, 3, 0, 1, 0]],
  ['休闲动作', [2, 3, 2, 1, 1, 0]],
  ['益智 / 解谜', [1, 1, 3, 3, 0, 0]],
  ['轻策略（塔防、卡牌）', [1, 1, 3, 3, 1, 1]],
  ['Roguelite', [1, 2, 3, 3, 0, 1]],
  ['收集养成 / 图鉴', [2, 1, 1, 2, 0, 3]],
  ['排行榜、好友挑战（社交层）', [1, 2, 2, 0, 3, 0]]
 ];
 art('dm-m01', 'd-m01-motive', '玩家动机雷达：从需求推到玩法方向', ['1.1 玩家需求研究', '1.2 玩家群体与市场细分', '2.5 游戏品类'],
  '选一种玩家类型，或者直接调六种需求的强弱（也可以拖动雷达图上的红点）。右侧按一组启发式权重，算出和这组需求最匹配的玩法方向。',
  `<div class="seg m01-types" id="m01-mt-pre" role="group" aria-label="玩家类型">${TYPES.map((t, i) => `<button class="b sm" data-i="${i}" aria-pressed="${i === 0}">${t.name}</button>`).join('')}</div>
  <div class="dg even">
   <div class="stage fig m01-radar"><svg id="m01-mt-svg" role="img" aria-label="六种玩家需求的雷达图"></svg><p class="m01-cap" id="m01-mt-type" aria-live="polite"></p></div>
   <div class="side">
    <div>${NEEDS.map((n, i) => sl(`m01-mt-${i}`, `<span title="${NEED_D[i]}">${n}</span>`, 0, 5, 1, TYPES[0].v[i])).join('')}</div>
    <div><h4 style="margin-bottom:6px">最匹配的玩法方向 <span class="small" style="font-family:var(--sans);font-weight:400">· 匹配指数（示意）</span></h4><div class="m01-bars" id="m01-mt-rank"></div></div>
   </div>
  </div>
  <p class="note"><b>这说明</b>玩家类型是产品分析工具，不是严格、互斥的心理学分类。同一个游戏可以同时服务几种动机：把「社交」调高试试，几乎任何玩法都可以叠一层排行榜或好友挑战。匹配指数来自一组启发式权重，用来帮助讨论，不是测量结果。</p>`);
 const svg = $('m01-mt-svg');
 const v = TYPES[0].v.slice();
 let cur = 0, geo = null, drag = -1;
 const ang = i => (-90 + 60 * i) * Math.PI / 180;
 const mark = () => qa('#m01-mt-pre button').forEach((b, i) => b.setAttribute('aria-pressed', i === cur));
 const sync = () => NEEDS.forEach((_, i) => setOut(`m01-mt-${i}`, v[i]));
 const draw = () => {
  const [w, H] = svgSize(svg, ww => clamp(ww * .82, 260, 350));
  svg.innerHTML = '';
  const cx = w / 2, cy = H / 2 + 2, R = Math.min(w / 2 - 56, H / 2 - 32);
  geo = {cx, cy, R};
  const pt = (i, r) => [cx + Math.cos(ang(i)) * r, cy + Math.sin(ang(i)) * r];
  for (let k = 1; k <= 5; k++) S('polygon', {points: NEEDS.map((_, i) => pt(i, R * k / 5).map(n => n.toFixed(1)).join(',')).join(' '), style: 'fill:none;stroke:var(--rule)', 'stroke-width': k === 5 ? 1.4 : 1}, svg);
  NEEDS.forEach((n, i) => {
   const [x, y] = pt(i, R);
   S('line', {x1: cx, y1: cy, x2: x, y2: y, style: 'stroke:var(--rule)'}, svg);
   const c = Math.cos(ang(i)), s = Math.sin(ang(i)), mid = Math.abs(c) < .2;
   const [lx, ly] = pt(i, R + (mid ? 16 : 10));
   T(svg, lx, ly + (mid ? (s < 0 ? -2 : 12) : 4), n, {'text-anchor': mid ? 'middle' : c > 0 ? 'start' : 'end', 'font-size': 13, 'font-weight': 600, style: 'fill:var(--ink)'});
  });
  const P = NEEDS.map((_, i) => pt(i, R * v[i] / 5));
  S('polygon', {points: P.map(p => p.map(n => n.toFixed(1)).join(',')).join(' '), style: 'fill:var(--red);fill-opacity:.16;stroke:var(--red)', 'stroke-width': 2}, svg);
  P.forEach((p, i) => S('circle', {cx: p[0], cy: p[1], r: 7, class: 'm01-vx', 'data-i': i}, svg));
 };
 const update = () => {
  draw();
  const nv = Math.hypot(...v), el = $('m01-mt-rank');
  const top = Math.max(...v), strong = NEEDS.filter((_, i) => v[i] === top && top > 0);
  $('m01-mt-type').innerHTML = cur >= 0
   ? `<b>${TYPES[cur].name}</b>　主要需求：${TYPES[cur].need}　·　笔记建议的方向：${TYPES[cur].dir}`
   : `<b>自定义组合</b>　最强的需求：${strong.length ? strong.join('、') : '无'}`;
  if (!nv) { el.innerHTML = '<p class="small" style="margin:0">把至少一种需求调到大于 0。</p>'; return; }
  const r = G.map(([n, g]) => [n, g.reduce((s, x, i) => s + x * v[i], 0) / (nv * Math.hypot(...g))]).sort((a, b) => b[1] - a[1]);
  el.innerHTML = r.slice(0, 6).map(([n, c], i) => { const s = Math.round(clamp((c - .5) / .5, 0, 1) * 100); return `<div class="m01-bar${i < 3 ? ' top' : ''}"><span>${n}</span><i style="width:${s}%"></i><b>${s}</b></div>`; }).join('');
 };
 NEEDS.forEach((_, i) => range(`m01-mt-${i}`, (x, out) => { v[i] = x; out.textContent = x; cur = -1; mark(); update(); }));
 seg('m01-mt-pre', d => { cur = +d.i; TYPES[cur].v.forEach((x, i) => v[i] = x); sync(); update(); });
 svg.addEventListener('pointerdown', e => { const c = e.target.closest('[data-i]'); if (!c) return; drag = +c.dataset.i; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
 svg.addEventListener('pointermove', e => {
  if (drag < 0 || !geo) return;
  const r = svg.getBoundingClientRect(), px = e.clientX - r.left - geo.cx, py = e.clientY - r.top - geo.cy;
  const val = clamp(Math.round((px * Math.cos(ang(drag)) + py * Math.sin(ang(drag))) / geo.R * 5), 0, 5);
  if (val !== v[drag]) { v[drag] = val; cur = -1; mark(); sync(); update(); }
 });
 const end = () => { drag = -1; };
 svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
 sync(); update();
 watch(svg, draw);
});

// =====================================================================
// 01 竞品拆解表 + 一句话定位
// =====================================================================
safe('d-m01-pos', () => {
 const DIM = [
  ['游戏定位', '主要受众是谁', '通勤路上和睡前想放松一下的上班族，以轻度玩家为主'],
  ['核心玩法', '玩家在游戏中做什么', '点击相连的同色果子摘下来，装满订单要求的果篮'],
  ['核心循环', '游戏如何重复产生乐趣', '点击 → 果子连锁掉落 → 飘字得分 → 寻找下一组'],
  ['操作', '玩家如何控制', '单指点击，单手就能玩'],
  ['难度', '如何逐渐增加挑战', '步数变少、颜色变多、出现被冻住的果子'],
  ['成长', '玩家如何获得进步', '关卡地图一路推进，解锁新的果园主题'],
  ['社交', '如何竞争或传播', '好友之间比较关卡进度'],
  ['商业化', '如何获得收入', '失败后可看激励视频多拿 5 步；内购去广告'],
  ['留存', '用户为什么会再次回来', '每日果园订单、新果园解锁']
 ];
 const PF = [
  ['who', '目标玩家', '想在碎片时间动动脑、又不想太累的通勤族'],
  ['when', '使用场景', '地铁上的三五分钟'],
  ['what', '玩法品类', '单指拖动的反应 + 轻策略'],
  ['fun', '独特乐趣', '一把伞同时罩住一串同色路人的那一下连击'],
  ['diff', '与竞品最重要的区别', '每局只有一个动作，但伞会随连击变大，要提前布局']
 ];
 const CK = ['我能说清：玩家玩完会记住它的哪一点', '我能说出：它与同品类其他游戏最重要的区别', '我能用一句话说明它的独特乐趣', '一段短视频就能让人看懂它为什么好玩'];
 art('dm-m01', 'd-m01-pos', '竞品拆解表 + 一句话定位', ['1.3 市场与竞品分析', '1.4 产品定位与创意'],
  '左边用笔记推荐的九个维度，拆一款<b>虚构</b>的竞品《泡泡果园》；每一栏都可以改写成你真正要拆的游戏。右边为你自己的游戏（示例是虚构的《雨伞铺》）写一句话定位，再用四个问题自检。',
  `<div class="dg even">
   <div>
    <h4 style="margin-bottom:6px">竞品拆解：《泡泡果园》（虚构）<span class="small" id="m01-ps-cnt" style="font-family:var(--sans);font-weight:400;margin-left:8px"></span></h4>
    <div class="m01-brk">${DIM.map((d, i) => `<div class="m01-row"><label for="m01-ps-r${i}">${d[0]}<small>${d[1]}</small></label><textarea id="m01-ps-r${i}" rows="2">${d[2]}</textarea></div>`).join('')}</div>
    <p class="m01-warn" id="m01-ps-miss"></p>
   </div>
   <div class="side">
    <div class="m01-pf">${PF.map(f => `<label>${f[1]}<input type="text" id="m01-ps-${f[0]}" value="${f[2]}"></label>`).join('')}</div>
    <p class="m01-sent" id="m01-ps-out" aria-live="polite"></p>
    <p class="m01-warn" id="m01-ps-vague"></p>
    <div>${CK.map((c, i) => `<label class="chk"><input type="checkbox" id="m01-ps-c${i}"${i < 2 ? ' checked' : ''}><span>${c}</span></label>`).join('')}</div>
    <div><div class="m01-meter"><i id="m01-ps-meter"></i></div><p class="small" style="margin:0">定位清晰度 <b id="m01-ps-pct"></b></p></div>
    <p class="note" id="m01-ps-say"></p>
   </div>
  </div>`);
 const VAGUE = ['好玩', '有趣', '所有人', '大家', '每个人', '所有玩家'];
 const upd = () => {
  const val = k => $('m01-ps-' + k).value.trim();
  const em = k => `<em>${esc(val(k) || '……')}</em>`;
  $('m01-ps-out').innerHTML = `这是一款给${em('who')}、在${em('when')}玩的${em('what')}游戏。它的独特乐趣是${em('fun')}；和《泡泡果园》这类竞品相比，最大的不同是${em('diff')}。`;
  const vague = ['who', 'fun'].some(k => VAGUE.some(w => val(k).includes(w)));
  $('m01-ps-vague').textContent = vague ? '「好玩」「所有人」不算答案：写出具体的那一下乐趣、具体的那一群人。' : '';
  const filled = PF.filter(f => val(f[0])).length, checks = CK.map((_, i) => $('m01-ps-c' + i).checked);
  const score = Math.round(filled * 8 * (vague ? .6 : 1) + checks.filter(Boolean).length * 15);
  $('m01-ps-meter').style.width = score + '%'; $('m01-ps-pct').textContent = score + ' / 100';
  const miss = CK.filter((_, i) => !checks[i]);
  $('m01-ps-say').innerHTML = score < 40
   ? '<b>定位还很模糊</b>先把目标玩家和独特乐趣写具体，再回答下面的问题。'
   : score < 80
    ? `<b>有了方向</b>还没勾上的问题，就是下一步要回答的：${miss.map(esc).join('；')}。`
    : '<b>可以拿去做原型了</b>把这句话给几位目标玩家看，问他们想不想试；再录一段实际游戏画面，检验它能不能「一眼看懂」。';
  const n = DIM.filter((_, i) => $('m01-ps-r' + i).value.trim()).length;
  $('m01-ps-cnt').textContent = `· 已填 ${n} / ${DIM.length} 个维度`;
  const empty = DIM.filter((_, i) => !$('m01-ps-r' + i).value.trim()).map(d => d[0]);
  $('m01-ps-miss').textContent = empty.length ? `空着的维度：${empty.join('、')}。尤其是「核心循环」和「留存」，最能说明用户为什么持续投入。` : '';
 };
 $('d-m01-pos').addEventListener('input', upd);
 $('d-m01-pos').addEventListener('change', upd);
 upd();
});

// =====================================================================
// 02 三层循环
// =====================================================================
safe('d-m02-loops', () => {
 const L = [
  {name: '即时操作循环', short: '即时操作', span: '节奏：秒级', period: 1.6, steps: ['玩家操作', '系统计算与状态变化', '动画、声音、分数等反馈', '玩家产生新的操作意图'], q: '这一刻为什么有趣？', design: '操作、反馈、命中、奖励', rq: '玩家的每一次操作是否都有明确反馈？'},
  {name: '单局循环', short: '单局', span: '节奏：分钟级（一局）', period: 9, steps: ['开始游戏', '挑战目标', '成功或失败', '结算奖励', '再次挑战'], q: '为什么愿意再玩一局？', design: '分数、挑战、失败重试', rq: '每局游戏是否存在新的变化？单局结束能否形成下一次游戏的动机？'},
  {name: '长期循环', short: '长期', span: '节奏：天级、周级', period: 40, steps: ['游戏', '进度积累', '能力提升或内容解锁', '新目标', '再次进入游戏'], q: '为什么明天还想回来？', design: '成长、解锁、新内容、社交', rq: '如何避免重复操作导致的疲劳？玩家为什么需要长期目标？'}
 ];
 art('dm-m02', 'd-m02-loops', '三层游戏循环：同一款游戏，三种节奏', ['2.3 游戏循环', '6.3 从核心玩法到长期留存'],
  '三个圆环各转各的：最里圈一两秒转一次，中圈是一局，外圈以天计（速度为示意）。点任一圈，看它的步骤和要回答的问题；再试试「只设计了第一层」。',
  `<div class="dg even">
   <div class="stage fig"><svg id="m02-lp-svg" role="img" aria-label="三层嵌套循环：即时操作、单局、长期"></svg></div>
   <div class="side">
    <div class="seg" id="m02-lp-sel" role="group" aria-label="选择循环层">${L.map((l, i) => `<button class="b sm" data-i="${i}" aria-pressed="${i === 0}">${l.name}</button>`).join('')}</div>
    <div class="stp" id="m02-lp-say" aria-live="polite"></div>
    <label class="chk"><input type="checkbox" id="m02-lp-only"><span>只设计了第一层：没有单局目标，也没有长期目标</span></label>
    <p class="note" id="m02-lp-note"></p>
   </div>
  </div>`);
 const svg = $('m02-lp-svg');
 let sel = 0, only = false, dots = [], geo = null, run = false;
 const t0 = performance.now();
 const draw = () => {
  const [w, H] = svgSize(svg, ww => clamp(ww * .9, 280, 380));
  svg.innerHTML = '';
  const cx = w / 2, cy = H / 2, R = Math.min(w, H) / 2 - 16, rs = [R * .34, R * .66, R * .97];
  geo = {cx, cy, rs}; dots = [];
  L.forEach((l, i) => {
   const g = S('g', {class: 'm02-ring' + (only && i > 0 ? ' off' : '') + (i === sel ? ' on' : ''), 'data-i': i, tabindex: 0, role: 'button', 'aria-label': l.name}, svg);
   S('circle', {cx, cy, r: rs[i], class: 'm02-hit'}, g);
   S('circle', {cx, cy, r: rs[i], class: 'm02-vis'}, g);
   T(g, cx, cy - rs[i] + 22, l.short, {'text-anchor': 'middle', class: 'm02-lbl', style: ''});
   l.steps.forEach((s, k) => {
    const a = (-90 + 360 * k / l.steps.length) * Math.PI / 180, x = cx + Math.cos(a) * rs[i], y = cy + Math.sin(a) * rs[i];
    S('circle', {cx: x, cy: y, r: 8, class: 'm02-tk'}, g);
    T(g, x, y + 3.5, k + 1, {'text-anchor': 'middle', 'font-size': 10, class: 'm02-tkn', style: ''});
   });
   dots.push(S('circle', {r: 5.5, class: 'm02-dot'}, g));
  });
  place(performance.now());
 };
 const place = now => {
  if (!geo) return;
  const t = (now - t0) / 1000;
  dots.forEach((d, i) => {
   const a = (-90 + 360 * ((t / L[i].period) % 1)) * Math.PI / 180;
   d.setAttribute('cx', (geo.cx + Math.cos(a) * geo.rs[i]).toFixed(1));
   d.setAttribute('cy', (geo.cy + Math.sin(a) * geo.rs[i]).toFixed(1));
   d.style.display = only && i > 0 ? 'none' : '';
  });
 };
 const loop = now => { if (!run) return; place(now); requestAnimationFrame(loop); };
 onScreen(svg, vis => { const was = run; run = vis && !RM(); if (run && !was) requestAnimationFrame(loop); });
 const say = () => {
  const l = L[sel];
  $('m02-lp-say').innerHTML = `<p class="sn">${l.span}</p><h4>${l.name}</h4><ol class="m02-steps">${l.steps.map(s => `<li>${s}</li>`).join('')}</ol>
   <dl class="m02-dl"><dt>核心问题</dt><dd>${l.q}</dd><dt>常见设计</dt><dd>${l.design}</dd><dt>研究重点</dt><dd>${l.rq}</dd></dl>`;
  $('m02-lp-note').innerHTML = only
   ? '<b>只设计了第一层会怎样</b>操作手感再好，一局结束后没有分数目标、也没有重来的理由，玩家点几下就放下；第二天打开时也没有新目标、新内容。许多游戏初期体验不错、长期留存却不好，原因可能就在这里。'
   : '<b>这说明</b>三层循环回答三个不同的问题：这一刻为什么有趣、为什么再来一局、为什么明天还回来。它们是嵌套的：一次长期循环里有很多局，每一局里有很多次操作。';
 };
 const pick = i => { sel = i; qa('#m02-lp-sel button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); draw(); say(); };
 seg('m02-lp-sel', d => pick(+d.i));
 svg.addEventListener('click', e => { const g = e.target.closest('.m02-ring'); if (g) pick(+g.dataset.i); });
 svg.addEventListener('keydown', e => { const g = e.target.closest('.m02-ring'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(+g.dataset.i); } });
 $('m02-lp-only').addEventListener('change', e => { only = e.target.checked; draw(); say(); });
 draw(); say();
 watch(svg, draw);
});

// =====================================================================
// 02 可玩原型：改一条规则，玩法就变了
// =====================================================================
safe('d-m02-proto', () => {
 const N = 6, MOVES = 15, GL = ['●', '▲', '■', '◆', '★'], CN = ['红', '蓝', '黄', '绿', '紫'];
 const rnd = k => Math.floor(Math.random() * k);
 const fresh = k => Array.from({length: N * N}, () => rnd(k));
 const grp = (b, i) => {
  const c = b[i], out = [i], seen = new Uint8Array(N * N); seen[i] = 1;
  for (let p = 0; p < out.length; p++) {
   const j = out[p], r = (j / N) | 0, q = j % N;
   if (r > 0 && !seen[j - N] && b[j - N] === c) { seen[j - N] = 1; out.push(j - N); }
   if (r < N - 1 && !seen[j + N] && b[j + N] === c) { seen[j + N] = 1; out.push(j + N); }
   if (q > 0 && !seen[j - 1] && b[j - 1] === c) { seen[j - 1] = 1; out.push(j - 1); }
   if (q < N - 1 && !seen[j + 1] && b[j + 1] === c) { seen[j + 1] = 1; out.push(j + 1); }
  }
  return out;
 };
 const all = b => { const seen = new Uint8Array(N * N), gs = []; for (let i = 0; i < N * N; i++) { if (seen[i]) continue; const g = grp(b, i); g.forEach(j => seen[j] = 1); if (g.length >= 2) gs.push(g); } return gs; };
 const apply = (b, g, k) => {
  const nb = b.slice(), nw = new Set();
  g.forEach(i => nb[i] = -1);
  for (let q = 0; q < N; q++) {
   const col = [];
   for (let r = N - 1; r >= 0; r--) if (nb[r * N + q] >= 0) col.push(nb[r * N + q]);
   for (let r = N - 1, j = 0; r >= 0; r--, j++) { if (j < col.length) nb[r * N + q] = col[j]; else { nb[r * N + q] = rnd(k); nw.add(r * N + q); } }
  }
  return {b: nb, nw};
 };
 const val = (n, rule) => rule === 'sq' ? n * n : n;
 const BOT = {
  rand: (b, gs) => gs[rnd(gs.length)],
  plan: (b, gs, rule, k, left) => {
   let best = gs[0], bs = -1;
   gs.forEach(g => {
    let s = val(g.length, rule);
    if (left > 1) { let m = 0; all(apply(b, g, k).b).forEach(h => { m = Math.max(m, val(h.length, rule)); }); s += .9 * m; }
    if (s > bs) { bs = s; best = g; }
   });
   return best;
  }
 };
 const sim = (bot, rule, k) => {
  let b = fresh(k), sc = 0, cl = 0, mv = 0;
  while (mv < MOVES) { const gs = all(b); if (!gs.length) break; const g = BOT[bot](b, gs, rule, k, MOVES - mv); sc += val(g.length, rule); cl += g.length; mv++; b = apply(b, g, k).b; }
  return [sc, mv ? cl / mv : 0];
 };
 const NOTE0 = '<b>这说明</b>机制（Mechanics）只改了一个数字，玩家的行为（<span class="t" data-k="dynamics">Dynamics</span>）就会跟着变：在平方规则下，随手消小块很吃亏，玩家开始观察棋盘、故意留着小块等它们连成一大片；体验（Aesthetics）也从「轻松地点点点」变成「规划、期待、攒出大连锁的满足感」。哪一种更好，取决于你想给目标玩家什么体验。';
 art('dm-m02', 'd-m02-proto', '可玩原型：改一条规则，玩法就变了', ['2.2 核心玩法机制', '5.1 MDA 框架', '6.1 游戏原型设计'],
  '点击两个以上相连的同色方块，把它们消除，上方会落下新方块。每局 15 步。先按「得分 = 块数」玩一局，再换成「得分 = 块数²」玩一局，留意自己的点法有没有变；最后让两个机器人各玩几百局对比。',
  `<div class="dg">
   <div class="stage pad">
    <div class="m02-stat"><span>分数 <b id="m02-pr-sc">0</b></span><span>剩余步数 <b id="m02-pr-left">${MOVES}</b></span><span>平均每步消除 <b id="m02-pr-avg">—</b></span></div>
    <div class="m02-grid" id="m02-pr-grid" aria-label="6×6 方块棋盘"></div>
    <p class="small m02-msg" id="m02-pr-msg" aria-live="polite"></p>
   </div>
   <div class="side">
    <div><p class="small" style="margin:0 0 4px">得分规则</p><div class="seg" id="m02-pr-rule" role="group" aria-label="得分规则"><button class="b sm" aria-pressed="true" data-r="lin">得分 = 块数</button><button class="b sm" aria-pressed="false" data-r="sq">得分 = 块数²</button></div></div>
    <div><p class="small" style="margin:0 0 4px">颜色数（越多越难连成大片）</p><div class="seg" id="m02-pr-col" role="group" aria-label="颜色数">${[3, 4, 5].map(k => `<button class="b sm" aria-pressed="${k === 4}" data-k="${k}">${k} 色</button>`).join('')}</div></div>
    <div class="row"><button class="b" id="m02-pr-new">重新开始</button><button class="b p" id="m02-pr-bot">机器人对比</button></div>
    <p class="small" style="margin:0">「随手点」：随便挑一组能消的。「多看一步」：先估算这一步加上下一步能拿多少分，再决定。两种规则各跑 200 局。</p>
    <div id="m02-pr-res"></div>
   </div>
  </div>
  <p class="note" id="m02-pr-note">${NOTE0}</p>`);
 const grid = $('m02-pr-grid');
 let rule = 'lin', k = 4, b, score, left, cleared, moves, over, busy = false;
 const render = (nw = new Set()) => {
  grid.innerHTML = b.map((c, i) => `<button class="m02-cell m02-c${c}${nw.has(i) && !RM() ? ' m02-new' : ''}" data-i="${i}" aria-label="第 ${((i / N) | 0) + 1} 行第 ${i % N + 1} 列，${CN[c]}">${GL[c]}</button>`).join('');
  grid.classList.toggle('m02-over', over);
  $('m02-pr-sc').textContent = fmt(score); $('m02-pr-left').textContent = left;
  $('m02-pr-avg').textContent = moves ? fmt(cleared / moves, 1) : '—';
 };
 const start = () => { b = fresh(k); while (!all(b).length) b = fresh(k); score = 0; left = MOVES; cleared = 0; moves = 0; over = false; busy = false; render(); $('m02-pr-msg').textContent = `规则：得分 = ${rule === 'sq' ? '块数²' : '块数'}，${k} 种颜色。`; };
 const hl = g => { qa('.m02-cell', grid).forEach(c => c.classList.remove('m02-hl')); grid.classList.toggle('m02-hov', !!g); if (g) g.forEach(i => grid.children[i].classList.add('m02-hl')); };
 const hover = e => { if (over || busy) return; const c = e.target.closest('.m02-cell'); if (!c) return; const g = grp(b, +c.dataset.i); hl(g.length >= 2 ? g : null); };
 grid.addEventListener('mouseover', hover);
 grid.addEventListener('focusin', hover);
 grid.addEventListener('mouseleave', () => hl(null));
 grid.addEventListener('click', e => {
  const c = e.target.closest('.m02-cell'); if (!c || over || busy) return;
  const g = grp(b, +c.dataset.i);
  if (g.length < 2) { $('m02-pr-msg').textContent = '单个方块不能消除，至少要两个相连的同色方块。'; return; }
  busy = true;
  g.forEach(i => grid.children[i].classList.add('m02-pop'));
  setTimeout(() => {
   const pts = val(g.length, rule), r = apply(b, g, k);
   b = r.b; score += pts; left--; cleared += g.length; moves++;
   let msg = `消除 ${g.length} 块，+${pts}${rule === 'sq' ? `（${g.length}²）` : ''}`;
   if (!left) { over = true; msg = `本局结束：${fmt(score)} 分，平均每步消除 ${fmt(cleared / moves, 1)} 块。换一条规则再玩一局？`; }
   else if (!all(b).length) { over = true; msg = `没有相连的同色方块了，本局提前结束：${fmt(score)} 分。`; }
   busy = false; render(r.nw); grid.classList.remove('m02-hov');
   $('m02-pr-msg').textContent = msg;
  }, RM() ? 0 : 150);
 });
 seg('m02-pr-rule', d => { rule = d.r; start(); });
 seg('m02-pr-col', d => { k = +d.k; start(); });
 $('m02-pr-new').onclick = start;
 const show = (res, kk) => {
  const up = r => res[r + 'plan'][0] / res[r + 'rand'][0];
  $('m02-pr-res').innerHTML = `<table class="tbl m02-bt"><thead><tr><th>${kk} 色 · 各 200 局</th><th>随手点</th><th>多看一步</th><th>规划收益</th></tr></thead><tbody>${['lin', 'sq'].map(r => `<tr><td>${r === 'sq' ? '块数²' : '块数'}</td><td>${fmt(res[r + 'rand'][0])} 分<small>每步 ${fmt(res[r + 'rand'][1], 1)} 块</small></td><td>${fmt(res[r + 'plan'][0])} 分<small>每步 ${fmt(res[r + 'plan'][1], 1)} 块</small></td><td><b>×${fmt(up(r), 2)}</b></td></tr>`).join('')}</tbody></table>`;
  const a = up('lin'), c = up('sq');
  $('m02-pr-note').innerHTML = c > a
   ? `<b>这说明</b>同一个棋盘、同一种操作，只把得分从「块数」改成「块数²」，多想一步的收益就从 ×${fmt(a, 2)} 涨到 ×${fmt(c, 2)}。机制（Mechanics）只改了一个数字，最优的玩法（<span class="t" data-k="dynamics">Dynamics</span>）就变了：玩家开始观察棋盘、故意留着小块等它们连成一大片；体验（Aesthetics）也从「轻松地点点点」变成「规划、期待、攒出大连锁的满足感」。哪一种更好，取决于你想给目标玩家什么体验。`
   : `<b>这说明</b>这一轮随机结果里，两种规则下多想一步的收益接近（×${fmt(a, 2)} 与 ×${fmt(c, 2)}）。再跑一次看看：样本有随机波动，判断规则效果要看足够多的局数。`;
 };
 $('m02-pr-bot').onclick = () => {
  const btn = $('m02-pr-bot'), kk = k, GN = 200, jobs = [['lin', 'rand'], ['lin', 'plan'], ['sq', 'rand'], ['sq', 'plan']], res = {};
  btn.disabled = true;
  let j = 0, n = 0, acc = [0, 0];
  const step = () => {
   const t = performance.now();
   while (performance.now() - t < 30 && j < jobs.length) {
    const [r, bt] = jobs[j], [s, a] = sim(bt, r, kk);
    acc[0] += s; acc[1] += a; n++;
    if (n === GN) { res[r + bt] = [acc[0] / GN, acc[1] / GN]; j++; n = 0; acc = [0, 0]; }
   }
   if (j < jobs.length) { $('m02-pr-res').innerHTML = `<p class="small" style="margin:0">模拟中… ${Math.round((j * GN + n) / (jobs.length * GN) * 100)}%</p>`; setTimeout(step, 0); }
   else { show(res, kk); btn.disabled = false; btn.textContent = '再跑一次'; }
  };
  step();
 };
 start();
});

// =====================================================================
// 02 随机性 vs 控制感
// =====================================================================
safe('d-m02-rand', () => {
 const SD = .05, GAPS = [['小', .08], ['中', .15], ['大', .25]];
 let L = .3, gap = .15;
 // 高手胜率：结果 =（1−L）× 实力发挥 + L × 随机数（正态近似）
 const p = (l, d) => { const m = (1 - l) * d, v = (1 - l) ** 2 * 2 * SD * SD + l * l / 6; return v > 0 ? M.ncdf(m / Math.sqrt(v)) : 1; };
 art('dm-m02', 'd-m02-rand', '随机性 vs 控制感：运气该占几成？', ['2.4 难度、随机性与平衡', '6.6 随机性 vs 玩家控制感'],
  '一个简化模型（示意）：每局得分 =（1 − 运气占比）× 实力发挥 + 运气占比 × 随机数。拖动运气占比，看高手对新手的胜率怎么变；点「打 20 局」感受一下连胜和爆冷。',
  `<div class="dg">
   <div class="stage fig"><svg id="m02-rd-svg" role="img" aria-label="高手胜率随运气占比变化的曲线"></svg></div>
   <div class="side">
    ${sl('m02-rd-l', '运气占比', 0, 100, 5, 30)}
    <div class="row"><span class="small">实力差距：</span><div class="seg" id="m02-rd-gap" role="group" aria-label="实力差距">${GAPS.map(g => `<button class="b sm" data-g="${g[1]}" aria-pressed="${g[1] === .15}">${g[0]}</button>`).join('')}</div></div>
    <div class="ro"><div class="k hot"><b id="m02-rd-pw">—</b><span>高手胜率</span></div><div class="k"><b id="m02-rd-pn">—</b><span>新手胜率</span></div><div class="k"><b id="m02-rd-l5">—</b><span>新手连输 5 局</span></div></div>
    <div><div class="row"><button class="b" id="m02-rd-20">打 20 局</button><span class="small" id="m02-rd-20s"></span></div><div class="m02-strip" id="m02-rd-strip" aria-live="polite"></div></div>
    <p class="note" id="m02-rd-say"></p>
   </div>
  </div>`);
 const svg = $('m02-rd-svg');
 const draw = () => {
  const [w, H] = svgSize(svg, 280);
  svg.innerHTML = '';
  const {x, y, m} = plot(svg, w, H, {x: [0, 1], y: [.5, 1], xt: [0, .2, .4, .6, .8, 1], xf: v => Math.round(v * 100) + '%', yt: [.5, .6, .7, .8, .9, 1], yf: v => Math.round(v * 100) + '%', xl: '运气占比 →', yl: '高手胜率', m: {l: 52}});
  S('rect', {x: m.l, y: y(1), width: w - m.r - m.l, height: y(.92) - y(1), style: 'fill:var(--rs);opacity:.6'}, svg);
  S('rect', {x: m.l, y: y(.62), width: w - m.r - m.l, height: y(.5) - y(.62), style: 'fill:var(--ss);opacity:.8'}, svg);
  T(svg, w - m.r - 6, y(.92) - 6, '新手挫败区', {'text-anchor': 'end', style: 'fill:var(--red)', 'font-weight': 600});
  T(svg, w - m.r - 6, y(.5) - 6, '技巧失效区', {'text-anchor': 'end', style: 'fill:var(--slate)', 'font-weight': 600});
  const xs = Array.from({length: 41}, (_, i) => i / 40);
  GAPS.forEach(([n, d]) => {
   const on = d === gap;
   S('path', {d: poly(xs.map(l => [x(l), y(p(l, d))])), style: `fill:none;stroke:${on ? 'var(--red)' : 'var(--mute)'};opacity:${on ? 1 : .35}`, 'stroke-width': on ? 2.6 : 1.4}, svg);
   if (!on) T(svg, x(.03), Math.max(y(p(.03, d)) - 5, y(1) + 13), '差距' + n, {'font-size': 10.5});
  });
  const pw = p(L, gap);
  S('line', {x1: x(L), x2: x(L), y1: y(.5), y2: y(pw), style: 'stroke:var(--ink);stroke-dasharray:3 3'}, svg);
  S('circle', {cx: x(L), cy: y(pw), r: 6, style: 'fill:var(--red);stroke:var(--bg)', 'stroke-width': 2}, svg);
 };
 const upd = () => {
  const pw = p(L, gap);
  $('m02-rd-pw').textContent = pct(pw, 0); $('m02-rd-pn').textContent = pct(1 - pw, 0); $('m02-rd-l5').textContent = pct(pw ** 5, 0);
  $('m02-rd-say').innerHTML = pw >= .92
   ? `<b>技巧决定一切</b>高手几乎每局都赢，新手连输 5 局的概率高达 ${pct(pw ** 5, 0)}。新手很难看到希望，容易挫败离开。适合以「精通」为卖点、面向挑战型玩家的游戏。`
   : pw <= .62
    ? '<b>结果接近抛硬币</b>高手只比新手多赢一点。新手偶尔赢会很开心，但练习几乎没有回报，玩家感受不到自己在变强，缺少精通感和控制感。'
    : '<b>平衡区</b>高手大多数时候赢，新手也有机会爆冷。一个常用思路：把随机放进「局面」（发什么、出什么），把「怎么应对」留给玩家，变化来自随机，结果主要由决策决定。';
  draw();
 };
 range('m02-rd-l', (v, out) => { L = v / 100; out.textContent = v + '%'; upd(); })();
 seg('m02-rd-gap', d => { gap = +d.g; upd(); });
 $('m02-rd-20').onclick = () => {
  let w = 0;
  const res = Array.from({length: 20}, () => {
   const h = (1 - L) * (.5 + gap / 2 + SD * gauss()) + L * Math.random(), n = (1 - L) * (.5 - gap / 2 + SD * gauss()) + L * Math.random();
   if (h > n) w++; return h > n;
  });
  $('m02-rd-strip').innerHTML = res.map(r => `<i class="${r ? 'w' : 'l'}" title="${r ? '高手赢' : '新手赢'}"></i>`).join('');
  $('m02-rd-20s').innerHTML = `<b style="color:var(--red)">■</b> 高手赢 ${w} 局　<b style="color:var(--slate)">■</b> 新手赢 ${20 - w} 局`;
 };
 watch(svg, draw);
});

// =====================================================================
// 03 心流通道
// =====================================================================
safe('d-m03-flow', () => {
 const NL = 12, hw = s => .9 + .12 * s;
 const PRE = {
  flat: Array(NL).fill(3.5),
  steep: Array.from({length: NL}, (_, i) => Math.min(10, 1.5 + i * 1.25)),
  stairs: [2, 2, 2, 4.2, 4.2, 4.2, 6.4, 6.4, 6.4, 8.6, 8.6, 8.6],
  wave: Array.from({length: NL}, (_, i) => +(1.6 + i * .62 + [0, .5, -.9][i % 3]).toFixed(2))
 };
 const ZN = ['无聊', '心流', '焦虑'];
 art('dm-m03', 'd-m03-flow', '心流通道：12 关的难度曲线落在哪里？', ['3.2 心流理论', '2.4 难度曲线与学习曲线'],
  '横轴是玩家当前的技能，纵轴是关卡的挑战。每打完一关技能都会增长，挑战略高于能力时学得最快（模型为示意）。选一种难度曲线，或上下拖动任一关的圆点；再把学习速度调慢，看同一条曲线还合不合适。',
  `<div class="dg">
   <div class="stage fig m03-flow"><svg id="m03-fl-svg" role="img" aria-label="技能与挑战平面上的心流通道和 12 个关卡"></svg></div>
   <div class="side">
    <div class="seg" id="m03-fl-pre" role="group" aria-label="难度曲线"><button class="b sm" data-p="flat" aria-pressed="false">平直</button><button class="b sm" data-p="steep" aria-pressed="false">线性陡升</button><button class="b sm" data-p="stairs" aria-pressed="false">阶梯</button><button class="b sm" data-p="wave" aria-pressed="true">紧松交替</button></div>
    ${sl('m03-fl-rate', '学习速度', .4, 1.6, .1, 1)}
    <div class="ro"><div class="k ok"><b id="m03-fl-n1">0</b><span>关在心流通道</span></div><div class="k hot"><b id="m03-fl-n2">0</b><span>关太难（焦虑）</span></div><div class="k"><b id="m03-fl-n0">0</b><span>关太简单（无聊）</span></div></div>
    <div class="m03-strip" id="m03-fl-strip" aria-label="12 关所处的区域"></div>
    <p class="note" id="m03-fl-say" aria-live="polite"></p>
   </div>
  </div>
  <p class="note" style="margin-top:12px"><b>这说明</b>挑战应该与玩家当前能力相匹配，并通过反馈让玩家感知自己的进步。同一条难度曲线，对学得快和学得慢的玩家效果不同。也别把心流理解成「让玩家越玩越久」：体验的质量不等于游戏时间的长度。</p>`);
 const svg = $('m03-fl-svg');
 let c = PRE.wave.slice(), rate = 1, drag = -1, geo = null;
 const zone = (s, ch) => ch > s + hw(s) ? 2 : ch < s - hw(s) ? 0 : 1;
 const skills = () => { const s = [1.2]; for (let i = 0; i < NL - 1; i++) { const d = c[i] - s[i], h = hw(s[i]); const f = d < -h ? .25 : d <= h ? 1 : d <= h + 1.5 ? .6 : .2; s.push(Math.min(10, s[i] + .75 * rate * f)); } return s; };
 const draw = () => {
  const [w, H] = svgSize(svg, ww => clamp(ww * .78, 300, 430));
  svg.innerHTML = '';
  const P = plot(svg, w, H, {x: [0, 10], y: [0, 10], xt: [0, 2, 4, 6, 8, 10], yt: [0, 2, 4, 6, 8, 10], xl: '玩家技能 →', yl: '关卡挑战 →', m: {l: 44}});
  const {x, y, m} = P;
  geo = {inv: lin(H - m.b, m.t, 0, 10)};
  const xs = Array.from({length: 51}, (_, i) => i / 5);
  const up = xs.map(v => [x(v), y(clamp(v + hw(v), 0, 10))]), lo = xs.map(v => [x(v), y(clamp(v - hw(v), 0, 10))]);
  S('path', {d: poly(up) + `L${x(10)},${y(10)}L${x(0)},${y(10)}Z`, class: 'm03-anx'}, svg);
  S('path', {d: poly(lo) + `L${x(10)},${y(0)}L${x(0)},${y(0)}Z`, class: 'm03-bor'}, svg);
  S('path', {d: poly(up) + 'L' + lo.slice().reverse().map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + 'Z', class: 'm03-chan'}, svg);
  T(svg, x(.5), y(9), '焦虑：挑战远超能力', {'font-weight': 700, 'font-size': 13, style: 'fill:var(--red)'});
  T(svg, x(9.6), y(.6), '无聊：能力远超挑战', {'font-weight': 700, 'font-size': 13, 'text-anchor': 'end', style: 'fill:var(--slate)'});
  const a = Math.atan2(y(7) - y(3), x(7) - x(3)) * 180 / Math.PI;
  T(svg, x(5.4), y(5.4), '心流通道', {'font-weight': 700, 'font-size': 13, 'text-anchor': 'middle', transform: `rotate(${a.toFixed(1)} ${x(5.4)} ${y(5.4)})`, style: 'fill:var(--green)'});
  const s = skills(), pts = s.map((v, i) => [x(v), y(c[i])]);
  S('path', {d: poly(pts), style: 'fill:none;stroke:var(--ink)', 'stroke-width': 1.5}, svg);
  pts.forEach((p, i) => {
   S('circle', {cx: p[0], cy: p[1], r: 9, class: 'm03-pt z' + zone(s[i], c[i]), 'data-i': i, tabindex: 0, 'aria-label': `第 ${i + 1} 关，挑战 ${c[i].toFixed(1)}`}, svg);
   T(svg, p[0], p[1] + 3.5, i + 1, {'text-anchor': 'middle', 'font-size': 9.5, 'font-weight': 700, style: 'fill:var(--bg);pointer-events:none'});
  });
  // 侧栏统计
  const z = s.map((v, i) => zone(v, c[i])), n = [0, 1, 2].map(k => z.filter(q => q === k).length);
  n.forEach((v, k) => $('m03-fl-n' + k).textContent = v);
  $('m03-fl-strip').innerHTML = z.map((q, i) => `<span class="z${q}" title="第 ${i + 1} 关：${ZN[q]}">${i + 1}</span>`).join('');
  $('m03-fl-say').innerHTML = n[2] >= 4
   ? `<b>有 ${n[2]} 关挑战远超能力</b>玩家会反复失败、感到挫败。可以放缓难度上升，或者在难关之间插入让人喘口气的关卡。${rate < .8 ? '学得慢的玩家尤其吃力：考虑给他们更多练习机会。' : ''}`
   : n[0] >= 4
    ? `<b>有 ${n[0]} 关太简单</b>玩家的技能已经超过挑战，容易无聊。需要持续引入新挑战或新机制，而不是重复已经掌握的内容。`
    : `<b>大部分关卡落在心流通道里</b>挑战随技能一起上升，玩家能感到自己在进步。`;
 };
 svg.addEventListener('pointerdown', e => { const t = e.target.closest('.m03-pt'); if (!t) return; drag = +t.dataset.i; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
 svg.addEventListener('pointermove', e => {
  if (drag < 0 || !geo) return;
  const r = svg.getBoundingClientRect(), v = Math.round(clamp(geo.inv(e.clientY - r.top), 0, 10) * 10) / 10;
  if (v !== c[drag]) { c[drag] = v; qa('#m03-fl-pre button').forEach(b => b.setAttribute('aria-pressed', 'false')); draw(); }
 });
 const end = () => { drag = -1; };
 svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
 svg.addEventListener('keydown', e => {
  const t = e.target.closest('.m03-pt'); if (!t || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
  e.preventDefault(); const i = +t.dataset.i; c[i] = clamp(Math.round((c[i] + (e.key === 'ArrowUp' ? .5 : -.5)) * 10) / 10, 0, 10); draw();
  const nt = svg.querySelector(`.m03-pt[data-i="${i}"]`); if (nt) nt.focus();
 });
 seg('m03-fl-pre', d => { c = PRE[d.p].slice(); draw(); });
 range('m03-fl-rate', (v, out) => { rate = v; out.textContent = (v < .8 ? '慢 ' : v > 1.2 ? '快 ' : '') + '×' + v.toFixed(1); draw(); })();
 watch(svg, draw);
});

// =====================================================================
// 03 设计特性 → 心理需求
// =====================================================================
safe('d-m03-sdt', () => {
 const NEED = [
  ['自主性', 'Autonomy · 我可以自主选择', '多种策略、自由选择、不同路径'],
  ['胜任感', 'Competence · 我越来越擅长', '技能提升、难度递进、及时反馈'],
  ['关系感', 'Relatedness · 我与他人存在联系', '好友、合作、排行榜、共同挑战'],
  ['挑战', 'Challenge', '不确定的结果、不同难度的目标'],
  ['幻想', 'Fantasy', '与技能紧密结合的主题和情境'],
  ['好奇心', 'Curiosity', '隐藏信息、尚未发现的东西、合理的期待']
 ];
 const F = [
  ['多种策略路径都能通关', [3, 1, 0, 1, 0, 0]],
  ['自由选择关卡顺序', [3, 0, 0, 0, 0, 1]],
  ['自定义外观、个人表达', [2, 0, 1, 0, 1, 0]],
  ['难度逐步递进', [0, 3, 0, 2, 0, 0]],
  ['操作后立刻有反馈和评分', [0, 3, 0, 0, 0, 0]],
  ['可练习、可精通的技巧', [0, 3, 0, 2, 0, 0]],
  ['好友排行榜', [0, 1, 3, 1, 0, 0]],
  ['和好友合作完成挑战', [0, 1, 3, 0, 0, 0]],
  ['所有人共享同一道每日题目', [0, 0, 2, 1, 0, 1]],
  ['隐藏要素与彩蛋', [1, 0, 0, 0, 0, 3]],
  ['每局结果有不确定性', [0, 0, 0, 2, 0, 2]],
  ['有主题幻想和角色', [0, 0, 0, 0, 3, 1]]
 ];
 const MAX = NEED.map((_, j) => F.reduce((s, f) => s + f[1][j], 0));
 const bar = j => `<div class="m03-need" id="m03-sd-n${j}"><div class="m03-nh"><span><b>${NEED[j][0]}</b> <small>${NEED[j][1]}</small></span><em id="m03-sd-v${j}"></em></div><div class="m03-track"><i id="m03-sd-b${j}"></i></div><small>设计应用：${NEED[j][2]}</small></div>`;
 art('dm-m03', 'd-m03-sdt', '设计特性 → 心理需求：你的游戏照顾到了哪几种？', ['3.1 人类动机与游戏行为 · SDT', '3.3 好奇心与挑战机制 · Malone'],
  '勾选你的游戏打算加入的设计特性。右侧看它们分别满足了自我决定理论的三种心理需求，以及 Malone 的三个内在动机维度（权重为启发式示意）。',
  `<div class="dg even">
   <div class="m03-feat">${F.map((f, i) => `<label class="chk"><input type="checkbox" data-i="${i}"${i === 3 || i === 4 ? ' checked' : ''}><span>${f[0]}</span></label>`).join('')}</div>
   <div class="side">
    <div><h4 style="margin-bottom:4px">自我决定理论（SDT）</h4>${[0, 1, 2].map(bar).join('')}</div>
    <div><h4 style="margin-bottom:4px">Malone 内在动机</h4>${[3, 4, 5].map(bar).join('')}</div>
   </div>
  </div>
  <p class="note" id="m03-sd-say" style="margin-top:12px"></p>`);
 const upd = () => {
  const on = qa('#d-m03-sdt input[type=checkbox]').filter(x => x.checked).map(x => F[+x.dataset.i][1]);
  const sc = NEED.map((_, j) => on.reduce((s, w) => s + w[j], 0));
  sc.forEach((v, j) => { const r = v / MAX[j]; $('m03-sd-b' + j).style.width = Math.round(r * 100) + '%'; $('m03-sd-v' + j).textContent = v ? Math.round(r * 100) + '%' : '未覆盖'; $('m03-sd-n' + j).classList.toggle('zero', !v); });
  const miss = NEED.filter((_, j) => !sc[j]).map(n => n[0]);
  $('m03-sd-say').innerHTML = `<b>这说明</b>${miss.length ? `还没有照顾到：${miss.join('、')}。不是每款游戏都要全覆盖，但缺口往往就是玩家不回来的原因。` : '六个维度都有覆盖。接下来要验证的是：玩家真的感受到了吗？'}Ryan 等人 2006 年的研究发现，玩家感受到的自主性、胜任感和关系感，与游戏乐趣、偏好以及继续游玩的意愿存在关联。但 Hamari 等人的综述也提醒：加积分、徽章或排行榜，并不必然提高参与度，效果取决于场景和人群。`;
 };
 $('d-m03-sdt').addEventListener('change', upd);
 upd();
});

// =====================================================================
// 03 一局的情绪曲线
// =====================================================================
safe('d-m03-emo', () => {
 const ST = ['期待', '开始挑战', '出现困难', '逐渐掌握', '最终成功', '满足'];
 const PRE = {
  ideal: {n: '理想曲线', v: [.45, .62, .22, .6, .95, .78], t: [
   '进入游戏，产生期待：题材吸引人、第一屏就知道要做什么。',
   '开始挑战，紧张和兴奋上来：节奏加快，目标明确。',
   '出现困难，有一点挫败：失败是适度的，而且玩家能理解自己为什么失败。',
   '逐渐掌握机制：发现规律、技巧开始起作用，胜任感上升。',
   '最终成功，兴奋和成就感到达顶点：结果反馈要足够明显，动画、声音、分数一起给。',
   '满足、放松：结算画面给出下一次挑战的理由。']},
  flat: {n: '一路平淡', v: [.45, .48, .45, .5, .52, .46], t: [
   '进入游戏，产生期待。', '开始了，但没有明显的目标压力。', '没有遇到困难，一路顺利。', '没什么需要掌握的新东西。',
   '「成功」来得太容易，没有兴奋。', '结算平淡：玩家记不住这一局，也没有理由再来一局。']},
  cliff: {n: '难度断崖', v: [.45, .6, .08, .03, null, null], t: [
   '进入游戏，产生期待。', '开始挑战，节奏不错。', '难度断崖：玩家还没掌握机制，就连续失败。',
   '不理解自己为什么失败，挫败感累积，玩家退出了。', '（玩家已经离开，没能体验到成功）', '（玩家已经离开）']}
 };
 art('dm-m03', 'd-m03-emo', '一局游戏的情绪曲线', ['3.5 情绪体验设计'],
  '用「下一步」沿着一局游戏走一遍，看每个阶段玩家的情绪和对应的设计要点。再切换到「一路平淡」和「难度断崖」，看曲线出了什么问题（曲线为示意）。',
  `<div class="dg">
   <div class="stage fig"><svg id="m03-em-svg" role="img" aria-label="一局游戏中玩家情绪随阶段变化的曲线"></svg></div>
   <div class="side">
    <div class="seg" id="m03-em-pre" role="group" aria-label="曲线类型">${Object.entries(PRE).map(([k, p], i) => `<button class="b sm" data-p="${k}" aria-pressed="${i === 0}">${p.n}</button>`).join('')}</div>
    <div class="stp" id="m03-em-say" aria-live="polite"></div>
    <div class="row"><button class="b" id="m03-em-prev">上一步</button><button class="b p" id="m03-em-next">下一步</button></div>
   </div>
  </div>
  <p class="note" style="margin-top:12px"><b>这说明</b>游戏设计不仅是规则的设计，也是情绪变化的设计。好的一局有起伏：困难让成功有分量，成功之后的满足又带出「再来一局」的动机。</p>`);
 const svg = $('m03-em-svg');
 let pre = 'ideal', st = 0;
 const draw = () => {
  const [w, H] = svgSize(svg, 260);
  svg.innerHTML = '';
  const m = {l: 30, r: 26, t: 16, b: 40}, x = lin(0, ST.length - 1, m.l + 14, w - m.r - 14), y = lin(0, 1, H - m.b, m.t);
  S('line', {x1: m.l, x2: w - m.r, y1: H - m.b, y2: H - m.b, style: 'stroke:var(--ink)'}, svg);
  S('line', {x1: m.l, x2: w - m.r, y1: y(.5), y2: y(.5), style: 'stroke:var(--rule);stroke-dasharray:3 4'}, svg);
  const cy = (m.t + H - m.b) / 2;
  T(svg, 12, cy, '情绪 低 → 高', {'text-anchor': 'middle', transform: `rotate(-90 12 ${cy})`});
  const P = PRE[pre], pts = [];
  ST.forEach((s, i) => {
   T(svg, x(i), H - m.b + 16, s, {'text-anchor': 'middle', 'font-size': w < 420 ? 10.5 : 12, style: `fill:${i === st ? 'var(--red)' : 'var(--mute)'}`, 'font-weight': i === st ? 700 : 400});
   if (P.v[i] != null) pts.push([x(i), y(P.v[i])]);
  });
  S('path', {d: smooth(pts), style: 'fill:none;stroke:var(--red)', 'stroke-width': 2.6}, svg);
  if (pts.length < ST.length) {
   const lp = pts[pts.length - 1];
   S('line', {x1: lp[0], y1: lp[1], x2: x(ST.length - 1), y2: lp[1], style: 'stroke:var(--mute);stroke-dasharray:4 4'}, svg);
   T(svg, lp[0] + 10, lp[1] - 8, '玩家退出', {'font-weight': 700, style: 'fill:var(--red)'});
  }
  S('line', {x1: x(st), x2: x(st), y1: m.t, y2: H - m.b, style: 'stroke:var(--ink);stroke-dasharray:2 3;opacity:.6'}, svg);
  pts.forEach((p, i) => S('circle', {cx: p[0], cy: p[1], r: i === st ? 7 : 4.5, style: `fill:${i === st ? 'var(--red)' : 'var(--card)'};stroke:var(--red)`, 'stroke-width': 2}, svg));
 };
 const say = () => {
  const P = PRE[pre];
  $('m03-em-say').innerHTML = `<p class="sn">${P.n} · 第 ${st + 1} / ${ST.length} 阶段</p><h4>${ST[st]}</h4><p>${P.t[st]}</p>`;
  $('m03-em-prev').disabled = st === 0; $('m03-em-next').disabled = st === ST.length - 1;
  draw();
 };
 seg('m03-em-pre', d => { pre = d.p; st = 0; say(); });
 $('m03-em-prev').onclick = () => { st = Math.max(0, st - 1); say(); };
 $('m03-em-next').onclick = () => { st = Math.min(ST.length - 1, st + 1); say(); };
 say();
 watch(svg, draw);
});

// =====================================================================
// 03 健康参与还是被迫回来
// =====================================================================
safe('d-m03-ethic', () => {
 const Q = [
  ['每天一道所有人相同的挑战，做完就结束', 1, '共同的节奏和话题，有清楚的结束点；来不来由玩家自己决定。'],
  ['连续签到中断一天，之前累积的奖励全部清零', 0, '用「损失」逼玩家回来：回来的理由是怕失去，而不是想玩。'],
  ['一天推送五次「你的体力已满」提醒', 0, '强迫性提醒。合理的提醒应该少、可以关闭，并且真的对玩家有用。'],
  ['体力耗尽后，只能等几个小时或者付费恢复', 0, '中断本身可以是健康的设计，但这里把中断变成了付费压力，目标是诱导消费。'],
  ['新赛季带来新的关卡机制和排行榜', 1, '用新内容、新目标给玩家回来的理由，属于周期性内容。'],
  ['一局结束有清楚的结算，玩家可以自然离开', 1, '好的中断设计：尊重玩家的时间。玩家下次回来，是因为想玩。'],
  ['限时礼包倒计时：「错过再等一年」', 0, '制造错失恐惧来诱导消费。'],
  ['图鉴可以按自己的节奏慢慢补全', 1, '收集需求加上自主性：有长期目标，但不惩罚暂时离开的人。'],
  ['好友留下一个分数，你随时可以来挑战', 1, '异步社交：关系感带来回访，又没有时间压力。'],
  ['无限次随机抽奖，偶尔掉出稀有奖励', 0, '无限随机奖励容易形成强迫性重复，奖励也和玩家的投入、技巧脱钩。']
 ];
 art('dm-m03', 'd-m03-ethic', '健康参与，还是被迫回来？', ['3.6 健康的长期参与动机'],
  '给每一条设计判断：玩家回来，是因为游戏本身有价值，还是因为怕损失、怕惩罚、怕错过？',
  `<div class="row" style="margin-bottom:10px;gap:16px"><span class="small">已作答 <b id="m03-et-done">0 / ${Q.length}</b></span><span class="small">判断正确 <b id="m03-et-ok" style="color:var(--green)">0</b></span><button class="lnk" id="m03-et-reset" type="button">重新开始</button></div>
  <div class="m03-eth" id="m03-et"></div>
  <p class="note" style="margin-top:12px"><b>这说明</b>用户粘性不等于成瘾。不要把强迫性提醒、过度惩罚、无限随机奖励和诱导消费当作提高粘性的方法。真正值得追求的，是玩家因为游戏本身有价值而愿意回来。</p>`);
 let done = 0, ok = 0;
 const render = () => {
  done = ok = 0;
  $('m03-et').innerHTML = Q.map((q, i) => `<div class="m03-q" data-i="${i}"><p>${q[0]}</p><div class="row"><button class="b sm" data-a="1">因为有价值而回来</button><button class="b sm" data-a="0">被迫回来</button></div><p class="m03-fb"></p></div>`).join('');
  $('m03-et-done').textContent = `0 / ${Q.length}`; $('m03-et-ok').textContent = 0;
 };
 $('m03-et').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const card = b.closest('.m03-q'); if (card.classList.contains('ans')) return;
  const q = Q[+card.dataset.i], right = +b.dataset.a === q[1];
  card.classList.add('ans', right ? 'right' : 'wrong');
  qa('button', card).forEach(x => { x.disabled = true; if (x === b) x.setAttribute('aria-pressed', 'true'); });
  card.querySelector('.m03-fb').innerHTML = `<b>${right ? '判断正确' : '再想想'}：${q[1] ? '健康的回访理由' : '被迫回来'}。</b>${q[2]}`;
  done++; if (right) ok++;
  $('m03-et-done').textContent = `${done} / ${Q.length}`; $('m03-et-ok').textContent = ok;
 });
 $('m03-et-reset').onclick = render;
 render();
});

// =====================================================================
// 04 Faucet / Sink 经济模拟
// =====================================================================
safe('d-m04-econ', () => {
 const CAP = 20, COS = 600, DAYS = 60;
 const ZC = ['var(--green)', 'var(--ochre)', 'var(--red)'], ZN = ['平衡', '通胀', '匮乏'];
 const PRE = {
  bal: {earn: 30, games: 5, base: 120, grow: 1.14, cos: true},
  inf: {earn: 80, games: 8, base: 100, grow: 1.08, cos: false},
  sca: {earn: 15, games: 3, base: 200, grow: 1.30, cos: false}
 };
 const p = Object.assign({}, PRE.bal);
 art('dm-m04', 'd-m04-econ', 'Faucet 与 Sink：60 天的金币经济', ['4.4 游戏经济系统', '4.1 进度系统'],
  '一个玩家每天玩几局，每局获得金币（<span class="t" data-k="faucet">Faucet</span>，变强后收入略有增长），攒够就升级（<span class="t" data-k="sink">Sink</span>，每级更贵，上限 20 级）。打开「外观商店」，满级后多出来的金币就有了去处。调参数或点预设，看 60 天里金币和等级怎么走（模型为示意）。',
  `<div class="dg">
   <div class="stage fig"><svg id="m04-ec-svg" role="img" aria-label="60 天金币余额与等级变化，顶部色带标出每天的经济状态"></svg>
    <div class="legend" style="padding:0 12px 10px"><span><i style="color:var(--slate)"></i>金币余额</span><span><i class="dash" style="color:var(--ink)"></i>等级（右轴）</span><span><i class="sq" style="background:var(--green)"></i>平衡</span><span><i class="sq" style="background:var(--ochre)"></i>通胀</span><span><i class="sq" style="background:var(--red)"></i>匮乏</span></div></div>
   <div class="side">
    <div class="seg" id="m04-ec-pre" role="group" aria-label="预设"><button class="b sm" data-p="bal" aria-pressed="true">平衡</button><button class="b sm" data-p="inf" aria-pressed="false">通胀</button><button class="b sm" data-p="sca" aria-pressed="false">匮乏</button></div>
    <div>
     ${sl('m04-ec-earn', '每局金币', 10, 100, 5, p.earn)}
     ${sl('m04-ec-games', '每天局数', 1, 12, 1, p.games)}
     ${sl('m04-ec-base', '首次升级价', 50, 400, 10, p.base)}
     ${sl('m04-ec-grow', '每级涨价', 1, 1.4, .02, p.grow)}
     <label class="chk"><input type="checkbox" id="m04-ec-cos"${p.cos ? ' checked' : ''}><span>外观商店：满级后可花 ${COS} 金币买一件外观（不影响平衡的长期消耗口）</span></label>
    </div>
    <div class="ro"><div class="k"><b id="m04-ec-lv">—</b><span>第 60 天等级</span></div><div class="k"><b id="m04-ec-bal">—</b><span>第 60 天余额</span></div><div class="k"><b id="m04-ec-cn">—</b><span>买了几件外观</span></div></div>
    <p class="note" id="m04-ec-say" aria-live="polite"></p>
   </div>
  </div>`);
 const svg = $('m04-ec-svg');
 const sim = () => {
  let bal = 0, lv = 0, last = 0, cos = 0;
  const out = [];
  for (let d = 1; d <= DAYS; d++) {
   bal += p.earn * p.games * (1 + .06 * lv);
   let cost = p.base * p.grow ** lv, ups = 0;
   while (lv < CAP && bal >= cost) { bal -= cost; lv++; ups++; last = d; cost = p.base * p.grow ** lv; }
   if (p.cos && lv >= CAP) while (bal >= COS) { bal -= COS; cos++; }
   const z = (lv >= CAP && bal >= COS) || ups >= 2 ? 1 : lv < CAP && d - last >= 5 ? 2 : 0;
   out.push({d, bal, lv, z, cos});
  }
  return out;
 };
 const draw = () => {
  const r = sim(), last = r[r.length - 1];
  const [w, H] = svgSize(svg, 290);
  svg.innerHTML = '';
  const top = Math.max(100, ...r.map(o => o.bal)) * 1.1;
  const {x, y, m} = plot(svg, w, H, {x: [1, DAYS], y: [0, top], xt: [1, 10, 20, 30, 40, 50, 60], xf: v => '第' + v + '天', yt: [0, top / 2, top].map(v => Math.round(v)), yf: v => fmt(v), m: {l: 52, r: 34, t: 26}});
  const yl = lin(0, CAP, H - m.b, m.t);
  [0, 10, 20].forEach(v => T(svg, w - m.r + 5, yl(v) + 4, v + '级', {'font-size': 10.5}));
  const bw = (x(DAYS) - x(1)) / (DAYS - 1);
  r.forEach(o => S('rect', {x: x(o.d) - bw / 2, y: 6, width: bw + .4, height: 10, style: `fill:${ZC[o.z]}`}, svg));
  S('path', {d: poly(r.map(o => [x(o.d), y(o.bal)])), style: 'fill:none;stroke:var(--slate)', 'stroke-width': 2.2}, svg);
  let d = `M${x(1)},${yl(r[0].lv)}`;
  r.forEach((o, i) => { if (i) d += `L${x(o.d).toFixed(1)},${yl(r[i - 1].lv).toFixed(1)}L${x(o.d).toFixed(1)},${yl(o.lv).toFixed(1)}`; });
  S('path', {d, style: 'fill:none;stroke:var(--ink);stroke-dasharray:4 3', 'stroke-width': 1.6}, svg);
  $('m04-ec-lv').textContent = last.lv + ' 级'; $('m04-ec-bal').textContent = fmt(last.bal); $('m04-ec-cn').textContent = last.cos + ' 件';
  const cnt = [0, 0, 0]; r.forEach(o => cnt[o.z]++);
  const tail = [0, 0, 0]; r.slice(-20).forEach(o => tail[o.z]++);
  const v = tail.indexOf(Math.max(...tail));
  const T3 = [
   '<b>平衡</b>大部分时间里，玩家每隔几天就有东西可买，又不会让金币堆成没有意义的数字。成长被感知到，奖励仍然有价值。',
   '<b>通胀</b>金币来得太快，或者已经没有东西可买：数字一直变大，奖励却失去了意义。可以增加 Sink（比如外观、收藏这类不影响平衡的长期消耗口），或者减少产出。',
   '<b>匮乏</b>连续多天什么都买不起：玩家感受不到成长，容易挫败。可以增加 Faucet、放缓涨价，或者提供小额、频繁的消耗目标。'
  ];
  $('m04-ec-say').innerHTML = `${T3[v]}<br><span class="small">60 天里：平衡 ${cnt[0]} 天 · 通胀 ${cnt[1]} 天 · 匮乏 ${cnt[2]} 天（判断依据最后 20 天）</span>`;
 };
 const bind = (id, k, f) => range(id, (v, out) => { p[k] = v; out.textContent = f ? f(v) : v; qa('#m04-ec-pre button').forEach(b => b.setAttribute('aria-pressed', 'false')); draw(); });
 const hs = [bind('m04-ec-earn', 'earn'), bind('m04-ec-games', 'games'), bind('m04-ec-base', 'base'), bind('m04-ec-grow', 'grow', v => '×' + v.toFixed(2))];
 hs.forEach(h => h());
 $('m04-ec-cos').addEventListener('change', e => { p.cos = e.target.checked; draw(); });
 seg('m04-ec-pre', d => {
  Object.assign(p, PRE[d.p]);
  setOut('m04-ec-earn', p.earn); setOut('m04-ec-games', p.games); setOut('m04-ec-base', p.base);
  setOut('m04-ec-grow', p.grow); document.querySelector('output[for="m04-ec-grow"]').textContent = '×' + p.grow.toFixed(2);
  $('m04-ec-cos').checked = p.cos; draw();
 });
 qa('#m04-ec-pre button')[0].setAttribute('aria-pressed', 'true');
 draw();
 watch(svg, draw);
});

// =====================================================================
// 04 奖励层级与贬值
// =====================================================================
safe('d-m04-reward', () => {
 const SESS = 4;
 const v1 = f => Math.exp(-(f - 1) / 9), tot = f => f * v1(f), TMAX = tot(9);
 art('dm-m04', 'd-m04-reward', '奖励层级与贬值：奖励越多越好吗？', ['4.3 奖励系统', '4.1 进度系统'],
  '上图是一位玩家一周里拿到的三层奖励（每天玩 4 局）。拖动「每局弹出几次奖励」：即时奖励越密，每一次的分量就越轻（下方曲线为示意）。',
  `<div class="dg">
   <div class="side">
    <div class="stage fig"><svg id="m04-rw-tl" role="img" aria-label="一周内即时、阶段、长期三层奖励的时间线"></svg></div>
    <div class="stage fig"><svg id="m04-rw-svg" role="img" aria-label="奖励频率与感知价值的关系"></svg>
     <div class="legend" style="padding:0 12px 10px"><span><i style="color:var(--slate)"></i>单次奖励的感知价值</span><span><i style="color:var(--red)"></i>奖励带来的总体感受</span></div></div>
   </div>
   <div class="side">
    ${sl('m04-rw-f', '每局弹出几次奖励', 1, 30, 1, 6)}
    <div class="ro"><div class="k"><b id="m04-rw-v">—</b><span>单次奖励的分量</span></div><div class="k hot"><b id="m04-rw-t">—</b><span>总体感受</span></div></div>
    <p class="note" id="m04-rw-say" aria-live="polite"></p>
    <div class="box"><h4>设计奖励时要问的四个问题</h4><ul><li>奖励是否与玩家的行为对应？</li><li>奖励是否有足够的感知价值？</li><li>奖励是否真正改善了后续体验？</li><li>是否出现奖励过多导致的贬值？</li></ul></div>
   </div>
  </div>`);
 const tl = $('m04-rw-tl'), svg = $('m04-rw-svg');
 let f = 6;
 const drawTl = () => {
  const [w, H] = svgSize(tl, 168);
  tl.innerHTML = '';
  const l = 64, r = 10, dw = (w - l - r) / 7, rows = [['即时奖励', 38], ['阶段奖励', 84], ['长期奖励', 130]];
  rows.forEach(([n, yy]) => { T(tl, 4, yy + 4, n, {'font-weight': 600, style: 'fill:var(--ink)'}); S('line', {x1: l, x2: w - r, y1: yy + 16, y2: yy + 16, style: 'stroke:var(--rule)'}, tl); });
  for (let d = 0; d < 7; d++) {
   const x0 = l + d * dw;
   T(tl, x0 + dw / 2, 14, '第' + (d + 1) + '天', {'text-anchor': 'middle', 'font-size': 10.5});
   if (d) S('line', {x1: x0, x2: x0, y1: 20, y2: H - 4, style: 'stroke:var(--rule);stroke-dasharray:2 3'}, tl);
   const n = f * SESS, op = clamp(v1(f), .12, 1);
   for (let j = 0; j < n; j++) S('line', {x1: x0 + 3 + (j + .5) * (dw - 6) / n, x2: x0 + 3 + (j + .5) * (dw - 6) / n, y1: 28, y2: 50, style: `stroke:var(--red);opacity:${op.toFixed(2)}`, 'stroke-width': 1.6}, tl);
   S('rect', {x: x0 + dw / 2 - 6, y: 78, width: 12, height: 12, style: 'fill:var(--slate)'}, tl);
  }
  T(tl, l + 2.5 * dw, 108, '每日任务 + 第 3 天解锁新机制', {'text-anchor': 'middle', 'font-size': 10.5});
  S('rect', {x: l + 4, y: 124, width: 6.6 * dw, height: 12, style: 'fill:none;stroke:var(--ochre)'}, tl);
  S('rect', {x: l + 4, y: 124, width: 6.6 * dw * .35, height: 12, style: 'fill:var(--ochre);opacity:.5'}, tl);
  T(tl, l + 8, 156, '图鉴 14 / 40', {'font-size': 10.5});
  S('polygon', {points: `${l + 6.5 * dw},${120} ${l + 6.5 * dw + 9},${130} ${l + 6.5 * dw},${140} ${l + 6.5 * dw - 9},${130}`, style: 'fill:var(--ochre)'}, tl);
  T(tl, l + 6.5 * dw - 12, 156, '第 7 天解锁新区域', {'text-anchor': 'end', 'font-size': 10.5});
 };
 const draw = () => {
  const [w, H] = svgSize(svg, 210);
  svg.innerHTML = '';
  const {x, y} = plot(svg, w, H, {x: [1, 30], y: [0, 1], xt: [1, 5, 10, 15, 20, 25, 30], yt: [0, .5, 1], yf: v => Math.round(v * 100) + '%', xl: '每局弹出几次奖励 →', m: {l: 46}});
  const xs = Array.from({length: 59}, (_, i) => 1 + i / 2);
  S('path', {d: poly(xs.map(v => [x(v), y(v1(v))])), style: 'fill:none;stroke:var(--slate)', 'stroke-width': 2}, svg);
  S('path', {d: poly(xs.map(v => [x(v), y(tot(v) / TMAX)])), style: 'fill:none;stroke:var(--red)', 'stroke-width': 2.4}, svg);
  S('line', {x1: x(f), x2: x(f), y1: y(0), y2: y(1), style: 'stroke:var(--ink);stroke-dasharray:3 3'}, svg);
  S('circle', {cx: x(f), cy: y(tot(f) / TMAX), r: 6, style: 'fill:var(--red);stroke:var(--bg)', 'stroke-width': 2}, svg);
  S('circle', {cx: x(f), cy: y(v1(f)), r: 5, style: 'fill:var(--slate);stroke:var(--bg)', 'stroke-width': 2}, svg);
 };
 range('m04-rw-f', (v, out) => {
  f = v; out.textContent = v + ' 次';
  $('m04-rw-v').textContent = pct(v1(f), 0); $('m04-rw-t').textContent = pct(tot(f) / TMAX, 0);
  $('m04-rw-say').innerHTML = f <= 3
   ? '<b>奖励太稀</b>玩家要玩很久才感受到一次进步，反馈不够及时。'
   : f <= 14
    ? '<b>节奏合适</b>即时奖励给反馈，阶段奖励给节点，长期奖励给方向。三层各司其职。'
    : '<b>奖励泛滥</b>每次弹出都不再特别，玩家开始无视它们：奖励贬值了。与其加量，不如让奖励和玩家的行为对应、真正改善后续体验。';
  drawTl(); draw();
 })();
 watch(tl, drawTl); watch(svg, draw);
});

// =====================================================================
// 04 LiveOps 四周日历
// =====================================================================
safe('d-m04-live', () => {
 const ACT = [
  {n: '每日挑战', c: 'var(--slate)', on: d => true, e: d => .05},
  {n: '周末活动', c: 'var(--ochre)', on: d => d % 7 >= 5, e: d => d % 7 >= 5 ? .14 : 0},
  {n: '节日活动', c: 'var(--red)', on: d => d >= 14 && d <= 17, e: d => d >= 14 && d <= 17 ? .28 : d >= 18 && d <= 20 ? -.06 : 0},
  {n: '排行榜赛季', c: 'var(--plum)', on: d => d === 0 || d === 27, e: d => .12 * d / 27},
  {n: '内容更新', c: 'var(--green)', on: d => d === 9, e: d => d >= 9 ? .22 * .82 ** (d - 9) : 0}
 ];
 const sel = [true, false, false, false, true];
 const base = d => 100 * .988 ** d;
 art('dm-m04', 'd-m04-live', 'LiveOps：四周活动日历', ['4.5 持续运营与 LiveOps'],
  '勾选要安排的活动，看四周里活跃度（以第 1 天为 100 的指数）怎么变。曲线是示意：节日活动之后会有一点回落，内容更新的效果会逐渐衰减。右下角看怎样判断一次活动是否真正有效。',
  `<div class="dg">
   <div>
    <div class="stage fig"><svg id="m04-lv-svg" role="img" aria-label="四周活跃度指数：有活动与无活动对比"></svg>
     <div class="legend" style="padding:0 12px 10px"><span><i class="dash" style="color:var(--mute)"></i>不做活动</span><span><i style="color:var(--red)"></i>安排活动后</span></div></div>
    <div class="m04-cal" id="m04-lv-cal" aria-label="四周活动日历"></div>
   </div>
   <div class="side">
    <div>${ACT.map((a, i) => `<label class="chk"><input type="checkbox" data-i="${i}"${sel[i] ? ' checked' : ''}><span><i class="m04-dot" style="background:${a.c}"></i>${a.n}</span></label>`).join('')}</div>
    <div class="ro"><div class="k hot"><b id="m04-lv-up">—</b><span>四周平均活跃度提升</span></div><div class="k"><b id="m04-lv-end">—</b><span>第 28 天活跃度指数</span></div></div>
    <div>
     <h4 style="margin-bottom:6px">这次活动到底有没有效？</h4>
     <div class="seg" id="m04-lv-m" role="group" aria-label="比较方法"><button class="b sm" data-m="0" aria-pressed="true">参与者 vs 未参与者</button><button class="b sm" data-m="1" aria-pressed="false">随机对照组</button></div>
     <div class="m04-cmp" id="m04-lv-cmp" aria-live="polite"></div>
    </div>
   </div>
  </div>
  <p class="note" style="margin-top:12px"><b>这说明</b>LiveOps 的目标是在不频繁开发新玩法的前提下保持新鲜感。哪些活动适合你的小游戏、频率多高，都要用数据回答；衡量效果时要和「没有活动」的情况比，而不是和「没参加活动的人」比。</p>`);
 const svg = $('m04-lv-svg');
 const draw = () => {
  const [w, H] = svgSize(svg, 240);
  svg.innerHTML = '';
  const ds = Array.from({length: 28}, (_, d) => d), val = d => base(d) * (1 + ACT.reduce((s, a, i) => s + (sel[i] ? a.e(d) : 0), 0));
  const top = Math.max(130, ...ds.map(val)) * 1.05;
  const {x, y} = plot(svg, w, H, {x: [0, 27], y: [50, top], xt: [0, 7, 14, 21, 27], xf: v => '第' + (v + 1) + '天', yt: [50, 100, 150].filter(v => v < top), m: {l: 40, r: 26}});
  [7, 14, 21].forEach(d => S('line', {x1: x(d - .5), x2: x(d - .5), y1: y(50), y2: y(top), style: 'stroke:var(--rule);stroke-dasharray:2 3'}, svg));
  S('path', {d: poly(ds.map(d => [x(d), y(base(d))])), style: 'fill:none;stroke:var(--mute);stroke-dasharray:5 4', 'stroke-width': 1.6}, svg);
  S('path', {d: poly(ds.map(d => [x(d), y(val(d))])), style: 'fill:none;stroke:var(--red)', 'stroke-width': 2.4}, svg);
  const avg = ds.reduce((s, d) => s + val(d), 0) / 28, avg0 = ds.reduce((s, d) => s + base(d), 0) / 28;
  $('m04-lv-up').textContent = '+' + pct(avg / avg0 - 1, 0); $('m04-lv-end').textContent = fmt(val(27));
  $('m04-lv-cal').innerHTML = ['一', '二', '三', '四', '五', '六', '日'].map(d => `<div class="m04-hd">${d}</div>`).join('') +
   ds.map(d => `<div><span>${d + 1}</span>${ACT.map((a, i) => sel[i] && a.on(d) ? `<i class="m04-dot" style="background:${a.c}" title="${a.n}"></i>` : '').join('')}</div>`).join('');
 };
 const cmp = m => {
  const B = m ? [['实验组（能看到活动）', .41], ['对照组（随机留出，看不到活动）', .38]] : [['参加了活动的玩家', .62], ['没参加活动的玩家', .28]];
  $('m04-lv-cmp').innerHTML = B.map(([n, v], i) => `<div class="m04-cb"><span>${n}</span><i style="width:${v * 100}%;background:${i ? 'var(--slate)' : 'var(--red)'}"></i><b>${pct(v, 0)}</b></div>`).join('') +
   `<p class="small" style="margin:4px 0 0">7 日留存（示意数字）</p><p style="font-size:14.5px;margin:6px 0 0">${m
    ? '随机留出一部分玩家看不到活动，两组唯一的区别就是活动本身：真实效果约 +3 个百分点。还要看活动结束后有没有回落（透支）。'
    : '看起来活动带来了 +34 个百分点？不对：主动参加的人本来就更活跃。这是<span class="t" data-k="selfsel">自选择偏差</span>，差距里大部分不是活动的功劳。'}</p>`;
 };
 $('d-m04-live').addEventListener('change', e => { const c = e.target.closest('input[data-i]'); if (!c) return; sel[+c.dataset.i] = c.checked; draw(); });
 seg('m04-lv-m', d => cmp(+d.m));
 cmp(0); draw();
 watch(svg, draw);
});

})();
