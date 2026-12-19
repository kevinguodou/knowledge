// 理论、关系、案例、路线、资料、问题库、知识库、术语
(() => {
const {$, qa, S, esc, svgSize, watch, safe, range, seg, fmt, pct, clamp, chip, mod, poly, lin} = M;
const store = {
 get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
 set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const marker = (svg, id, c) => {
 const defs = svg.querySelector('defs') || S('defs', {}, svg);
 const m = S('marker', {id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse'}, defs);
 S('path', {d: 'M0,0 L10,5 L0,10 z', style: `fill:${c}`}, m);
};
const keyAct = (el, f) => { el.addEventListener('click', f); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }); };

// ===== 5.1 MDA =====
safe('d-mda', () => {
 const LAY = {
  M: ['Mechanics 机制', '游戏规则、操作、数值、资源、事件', '设计者能直接修改的部分。'],
  D: ['Dynamics 动态', '玩家与规则互动后产生的行为、策略和局势变化', '设计者只能通过机制间接影响：同一套规则，不同玩家会玩出不同的局面。'],
  A: ['Aesthetics 体验', '挑战、探索、竞争、表达、幻想、满足等体验', '玩家最先感受到、也最终决定他们是否回来的部分。']
 };
 const EX = [
  {n: '数字合成', M: '玩家滑动方块，数值相同的方块合并。', D: '玩家开始预测方块变化、规划布局，并避免空间不足。', A: '思考、策略、挑战，以及合成成功的满足感。', src: '笔记 5.1 的例子'},
  {n: '反应游戏', M: '玩家点击目标 → 系统判断是否命中 → 分数变化 → 出现新目标 → 难度提高。', D: '玩家越来越专注，开始预判目标位置，在速度和准确之间取舍。', A: '紧张、兴奋，以及越来越熟练带来的掌控感和胜任感。', src: '笔记 5.3 的例子'},
  {n: '每日共同谜题', M: '每天只有一个共同谜题；限定次数；完成后可以分享不暴露答案的结果图。', D: '玩家形成每天一次的节奏，比较各自的策略，在社交平台晒出结果。', A: '共同话题、社会比较，以及轻量的每日成就感。', src: '对应案例 7.2'},
  {n: '关卡制消除', M: '单局消除 + 关卡目标 + 连续的地图进度 + 不断引入的新机制 + 道具 + 好友比较。', D: '玩家为过关调整策略，卡关时寻求道具或朋友帮助，追赶好友的进度。', A: '渐进的挑战、可感知的成长，以及和朋友之间的比较。', src: '对应案例 7.3'}
 ];
 $('mda-ex').innerHTML = EX.map((e, i) => `<button class="b sm" data-i="${i}" aria-pressed="${!i}">${e.n}</button>`).join('');
 let view = 'd', ex = 0, open = 'M';
 const draw = () => {
  const order = view === 'd' ? ['M', 'D', 'A'] : ['A', 'D', 'M'];
  const e = EX[ex];
  $('mda').innerHTML = `<div class="mda-who">${view === 'd' ? '设计者从这里动手' : '玩家从这里感受'}</div>` + order.map((k, i) => `
   ${i ? `<div class="mda-arr" aria-hidden="true">↓ <span>${view === 'd' ? (k === 'D' ? '规则被玩家玩起来' : '局面让玩家产生感受') : (k === 'D' ? '玩家回想「我做了什么」' : '才意识到背后的规则')}</span></div>` : ''}
   <button class="mda-l ${k}${open === k ? ' on' : ''}" data-k="${k}" aria-expanded="${open === k}">
    <span class="mda-k">${k}</span>
    <span class="mda-t"><b>${LAY[k][0]}</b><small>${LAY[k][1]}</small></span>
    <span class="mda-e">${e[k]}</span>
    ${open === k ? `<span class="mda-x">${LAY[k][2]}</span>` : ''}
   </button>`).join('') + `<div class="mda-who">${view === 'd' ? '玩家在这里感受' : '设计者在这里动手'}<span class="small"> · 例子：${e.src}</span></div>`;
 };
 $('mda').addEventListener('click', e => { const b = e.target.closest('.mda-l'); if (b) { open = b.dataset.k; draw(); } });
 seg('mda-view', d => { view = d.v; open = view === 'd' ? 'M' : 'A'; draw(); });
 seg('mda-ex', d => { ex = +d.i; draw(); });
 draw();
});

// ===== 5.3 正反馈 / 负反馈 =====
safe('d-fb', () => {
 const svg = $('fb-svg'), R = 30;
 let runs = [], many = false;
 const game = k => {
  let g = 0; const path = [0];
  for (let t = 1; t <= R; t++) { g += (Math.random() - Math.random()) * 10 + Math.sign(g) * k * 10; path.push(g); }
  return path;
 };
 const run = n => { const k = +$('fb-k').value; runs = Array.from({length: n}, () => game(k)); many = n > 1; draw(); };
 const draw = () => {
  const k = +$('fb-k').value;
  const [w, H] = svgSize(svg, 260);
  svg.innerHTML = '';
  const L = 44, Rr = w - 14, T = 14, B = H - 30;
  const mx = Math.max(30, ...runs.flat().map(Math.abs));
  const X = lin(0, R, L, Rr), Y = lin(-mx, mx, B, T);
  S('rect', {x: L, y: T, width: Rr - L, height: Y(0) - T, style: 'fill:var(--ss);opacity:.35'}, svg);
  S('rect', {x: L, y: Y(0), width: Rr - L, height: B - Y(0), style: 'fill:var(--rs);opacity:.35'}, svg);
  S('line', {x1: L, x2: Rr, y1: Y(0), y2: Y(0), style: 'stroke:var(--ink)'}, svg);
  S('text', {x: L + 6, y: T + 14, 'font-size': 12, style: 'fill:var(--slate);font-weight:600', text: '玩家甲领先'}, svg);
  S('text', {x: L + 6, y: B - 6, 'font-size': 12, style: 'fill:var(--red);font-weight:600', text: '玩家乙领先'}, svg);
  [0, 10, 20, 30].forEach(t => S('text', {x: X(t), y: H - 10, 'text-anchor': 'middle', 'font-size': 11, style: 'fill:var(--mute)', text: t ? `第 ${t} 回合` : '开局'}, svg));
  S('text', {x: 8, y: Y(mx) + 10, 'font-size': 11, style: 'fill:var(--mute)', text: '+' + fmt(mx)}, svg);
  S('text', {x: 8, y: Y(-mx), 'font-size': 11, style: 'fill:var(--mute)', text: '−' + fmt(mx)}, svg);
  S('line', {x1: X(15), x2: X(15), y1: T, y2: B, style: 'stroke:var(--rule)', 'stroke-dasharray': '3 3'}, svg);
  const show = many ? runs.slice(0, 40) : runs;
  show.forEach((p, i) => S('path', {d: poly(p.map((g, t) => [X(t), Y(g)])), style: `fill:none;stroke:var(--ink);stroke-width:${many ? 1 : 2.2};opacity:${many ? .28 : 1}`}, svg));
  const gap = runs.reduce((s, p) => s + Math.abs(p[R]), 0) / runs.length;
  const flip = runs.filter(p => Math.sign(p[15]) !== Math.sign(p[R]) && p[15] !== 0).length / runs.length;
  $('fb-gap').textContent = fmt(gap, 0) + ' 分';
  $('fb-flip').textContent = many ? pct(flip, 0) : (flip ? '反超了' : '没有');
  document.querySelector('output[for="fb-k"]').textContent = (k > 0 ? '+' : '') + k.toFixed(2);
  $('fb-say').innerHTML = k > .04
   ? '<b>正反馈：滚雪球</b>领先者每回合额外得分，差距越拉越大，局面早早定型。它能放大精通和领先的爽感，但落后的一方很容易在中途放弃。'
   : k < -.04
    ? '<b>负反馈：追赶机制</b>落后者获得补偿，分差被拉回零附近，悬念一直保持到最后。但太强的补偿会让领先者觉得自己的努力被惩罚。'
    : '<b>没有系统性的反馈</b>分差只是随机游走。真实游戏里往往同时存在正、负反馈，设计的关键是让它们处在平衡的位置。';
 };
 $('fb-k').addEventListener('input', () => run(many ? 200 : 1));
 $('fb-run').onclick = () => run(1);
 $('fb-many').onclick = () => run(200);
 watch(svg, draw); run(1);
});

// ===== 5.2 理论卡片 =====
safe('d-theo', () => {
 const T = [
  {n: '自我决定理论', en: 'SDT', core: '自主性、胜任感、关系感', use: '设计有意义的选择、进步和社交', who: 'Ryan、Rigby、Przybylski 2006 年将其用于电子游戏：三种需求的满足与游戏乐趣、偏好和继续游玩意愿存在关联。', top: 1, m: ['m03']},
  {n: '心流理论', en: 'Flow', core: '技能与挑战相匹配', use: '设计难度曲线和即时反馈', who: '挑战太简单会无聊，太难会挫败，匹配时玩家更容易持续投入。但体验质量不等于游戏时长。', top: 1, m: ['m03','m02']},
  {n: '内在动机理论', en: 'Malone 1981', core: '挑战、幻想、好奇心', use: '设计值得探索和掌握的规则', who: '不确定的结果、不同难度的目标、隐藏信息，以及与技能紧密结合的情境，都可能增强内在动机。', top: 0, m: ['m03']},
  {n: '学习与模式识别', en: 'A Theory of Fun', core: '玩家通过学习规则、识别模式获得乐趣', use: '设计可学习、可掌握的机制', who: 'Raph Koster 提出的设计者理论观点，不应把其中所有判断当成普遍的实证结论。', top: 0, m: ['m02','m03']}
 ];
 $('theo').innerHTML = T.map(t => `<div class="th${t.top ? ' top' : ''}">${t.top ? '<span class="badge">优先深入</span>' : ''}<h4>${t.n} <span class="small">${t.en}</span></h4>
  <dl class="cfield"><dt>核心思想</dt><dd><b>${t.core}</b></dd></dl><dl class="cfield"><dt>设计意义</dt><dd>${t.use}</dd></dl><p class="small" style="margin:6px 0">${t.who}</p><div>${t.m.map(chip).join('')}</div></div>`).join('');
});

// ===== 5.6 知识类型 =====
safe('d-kind', () => {
 const K = [['基础事实', '可以通过来源核查的事实', '平台支持哪些接口'], ['概念', '对对象进行定义', '核心循环、留存率'], ['理论', '解释现象的理论体系', '自我决定理论'], ['研究结论', '特定研究条件下得到的结果', '自主性和游戏动机之间的关联'], ['行业经验', '实践中的总结', '新手引导应尽早进入操作'], ['个人假设', '需要验证的判断', '一局不超过一分钟可能更适合目标用户']];
 const Q = [
  ['TikTok 小游戏可以通过 Cocos Creator、LayaAir 或 Unity 构建适配包。', 0, '可以去官方技术文档核查。注意它有时效性，平台规则会变。'],
  ['D1 留存是某天新来的玩家里，第二天还回来玩的比例。', 1, '这是对指标的定义，本身无所谓对错，只要团队用法一致。'],
  ['人有自主性、胜任感、关系感三种基本心理需求。', 2, '自我决定理论的核心主张：一套用来解释动机现象的理论体系。'],
  ['2006 年的一项研究发现，玩家感受到的自主性和胜任感，与游戏乐趣、继续游玩的意愿存在关联。', 3, '研究结论：在特定研究条件下得到，「关联」不等于「因果」，也不保证在你的游戏里成立。'],
  ['新手引导应该尽早让玩家进入操作。', 4, '行业经验：很多团队验证过的做法，但不是定律，具体效果仍需测试。'],
  ['我们的玩家应该更喜欢一局不超过一分钟的设计。', 5, '个人假设：需要通过原型和数据验证，在验证之前不能当作依据。'],
  ['Hamari 等人的综述指出，游戏化的效果取决于具体场景和用户群体。', 3, '研究结论（文献综述）。它恰好提醒我们：加积分、徽章、排行榜不必然提高参与度。'],
  ['加了好友排行榜，我们的留存一定会上升。', 5, '这是个人假设，却被写成了确定的结论，正是笔记提醒要避免的错误。'],
  ['广告不应该打断核心玩法。', 4, '行业经验：广泛认同的原则，但「什么算打断」「代价多大」仍要用数据判断。'],
  ['MDA 把游戏分成机制、动态和体验三个层次。', 2, '这是一个分析和设计框架（理论体系），不是能预测产品成功的公式。']
 ];
 $('kind-tbl').innerHTML = K.map(k => `<tr><td>${k[0]}</td><td>${k[1]}<br><span class="small">例：${k[2]}</span></td></tr>`).join('');
 let done = 0, ok = 0;
 const render = () => {
  done = ok = 0;
  $('kind-q').innerHTML = Q.map((q, i) => `<div class="mq" data-i="${i}"><p>「${q[0]}」</p><div class="row">${K.map((k, j) => `<button class="b sm" data-a="${j}">${k[0]}</button>`).join('')}</div><p class="fb"></p></div>`).join('');
  $('kind-done').textContent = `0 / ${Q.length}`; $('kind-ok').textContent = 0;
 };
 $('kind-q').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const card = b.closest('.mq'); if (card.classList.contains('ans')) return;
  const q = Q[+card.dataset.i], right = +b.dataset.a === q[1];
  card.classList.add('ans', right ? 'right' : 'wrong');
  qa('button', card).forEach(x => { x.disabled = true; if (x === b) x.setAttribute('aria-pressed', 'true'); if (+x.dataset.a === q[1]) x.classList.add('ansr'); });
  card.querySelector('.fb').innerHTML = `<b>${right ? '对' : '再想想'}：这是「${K[q[1]][0]}」。</b>${q[2]}`;
  done++; if (right) ok++;
  $('kind-done').textContent = `${done} / ${Q.length}`; $('kind-ok').textContent = ok;
 });
 $('kind-reset').onclick = render;
 render();
});

// ===== 6.1–6.4 四条主线 =====
safe('d-lines', () => {
 const LN = [
  {t: '一', n: '从用户需求到游戏创意', s: '6.1', sum: '一条从用户问题向产品设计逐层转化的主线。例：用户需要短时间放松 → 设计轻量消除玩法 → 限制复杂规则 → 让玩家快速获得消除反馈。',
   c: [['用户的生活场景', '通勤、排队、睡前……人们在什么场景下打开小游戏？', ['m01']], ['用户的娱乐需求', '放松、解压、成就、探索、社交、收集：玩家想通过游戏得到什么？', ['m01']], ['玩家行为和动机', '同一个需求，不同玩家的行为和动机不同：要按需求、能力和场景细分。', ['m01','m03']], ['市场机会', '市场研究决定哪些价值存在机会：竞品为什么能吸引人？有没有没被满足的需求？', ['m01']], ['游戏题材与产品定位', '产品定位决定游戏面向什么样的人，玩家要记住它的什么。', ['m01']], ['核心创意', '核心创意把需求转化成一个可以体验的概念：能用一句话说清它的独特乐趣吗？', ['m01','m02']], ['玩法机制', '玩法机制把抽象概念变成具体操作：玩家到底点什么、滑什么、决定什么。', ['m02']]]},
  {t: '二', n: '从机制到乐趣', s: '6.2', sum: '这条主线把 MDA、心流理论和胜任感联系了起来：玩家不是单纯因为有奖励才觉得有趣，也可能因为自己逐渐掌握了一个系统而产生乐趣。',
   c: [['游戏规则', '一切从规则开始：它定义了可能性空间。', ['m02']], ['玩家操作', '玩家在规则允许的范围内行动。', ['m02','m05']], ['系统产生变化', '局面因为操作而改变：MDA 里的「动态」开始出现。', ['m02']], ['即时反馈', '动画、声音、分数立刻告诉玩家发生了什么，这也是心流的条件之一。', ['m05','m03']], ['玩家学习规则', '玩家从反馈中归纳出规律：模式识别本身就是乐趣的来源。', ['m03']], ['掌握更多技巧', '玩家能做到以前做不到的事，技能和挑战一起上升。', ['m03','m04']], ['获得成就感', '自我决定理论里的「胜任感」：我越来越擅长了。', ['m03']], ['产生继续挑战的动机', '想看看自己还能做到什么，于是再来一局。', ['m02','m03']]]},
  {t: '三', n: '从核心玩法到长期留存', s: '6.3', sum: '三个维度：操作循环（这一刻为什么有趣）、单局循环（为什么愿意再玩一局）、长期循环（为什么明天还想回来）。只设计第一层，往往首日不错、长期留不住。',
   c: [['核心玩法', '操作循环：这一刻为什么有趣？', ['m02']], ['单局体验', '一局要短而完整，有开始、挑战和结果。', ['m02','m05']], ['短期重复', '单局循环：分数、挑战、失败重试，让人愿意再玩一局。', ['m02']], ['长期成长', '进度积累、能力提升、内容解锁，让进步被看见。', ['m04']], ['新内容和新目标', '同一套机制不断带来新变化，而不只是更多关卡。', ['m04']], ['社交与挑战', '好友比较、共同目标、异步挑战，带来新的回来的理由。', ['m08','m03']], ['持续参与', '长期循环：为什么明天还想回来？最好是因为游戏本身有价值。', ['m03','m06']]]},
  {t: '四', n: '从产品体验到市场成功', s: '6.4', sum: '每一步都可能流失用户，所以每个阶段都需要独立验证。红色标出的是笔记列举的典型流失点。',
   c: [['游戏创意', '一切从一个创意开始。', ['m01']], ['概念吸引力', '玩家看到它，愿不愿意点进来？能不能用一段短视频展示？', ['m01','m08'], '创意吸引了用户，但实际玩法不符合预期。'], ['用户首次进入', '加载、入口、第一屏：任何摩擦都会让人走掉。', ['m05','m07'], '用户开始了游戏，但没有看懂规则。'], ['首次体验成功', '无需大量文字，就迅速理解并获得一次成功。', ['m05']], ['持续游戏', '核心循环和单局循环够不够有趣。', ['m02','m03'], '用户完成了第一次游戏，但没有下一次目标。'], ['用户留存', 'D1、D7、D30：玩家是否愿意回来。', ['m04','m06']], ['分享和传播', '游戏结果是否值得展示给别人。', ['m08'], '用户愿意玩，但无法自然传播。'], ['商业化', '广告、内购或混合商业化，是否与体验匹配。', ['m08'], '有用户量，但收入无法覆盖运营成本。'], ['产品规模扩大', '在验证过的基础上扩大投入。', ['m08','m06']]]}
 ];
 let L = 0, i = 0;
 $('ln-tabs').innerHTML = LN.map((l, k) => `<button data-i="${k}" aria-pressed="${!k}">主线${l.t}<small>${l.s} ${l.n}</small></button>`).join('');
 const draw = () => {
  const l = LN[L];
  $('ln-chain').innerHTML = l.c.map((c, k) => `${k ? '<i>→</i>' : ''}<button data-i="${k}" class="${k === i ? 'on' : k < i ? 'done' : ''}${c[3] ? ' leak' : ''}">${c[0]}</button>`).join('');
  const c = l.c[i];
  $('ln-say').innerHTML = `<p class="sn">主线${l.t} · 第 ${i + 1} / ${l.c.length} 环</p><h4>${c[0]}</h4><p>${c[1]}</p>${c[3] ? `<p class="leakt"><b>可能在这里流失：</b>${c[3]}</p>` : ''}<p style="margin-top:6px">${c[2].map(chip).join('')}</p>`;
  $('ln-sum').textContent = l.sum;
 };
 $('ln-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; L = +b.dataset.i; i = 0; qa('#ln-tabs button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
 $('ln-chain').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { i = +b.dataset.i; draw(); } });
 $('ln-next').onclick = () => { i = (i + 1) % LN[L].c.length; draw(); };
 $('ln-prev').onclick = () => { i = (i - 1 + LN[L].c.length) % LN[L].c.length; draw(); };
 draw();
});

// ===== 6.3 三个维度 =====
safe('d-loops3', () => {
 const T = [['操作循环', '这一刻为什么有趣？', '操作、反馈、命中、奖励', '秒'], ['单局循环', '为什么愿意再玩一局？', '分数、挑战、失败重试', '分钟'], ['长期循环', '为什么明天还想回来？', '成长、解锁、新内容、社交', '天']];
 $('tri').innerHTML = T.map((t, k) => `<div class="tri-c l${k}"><span class="tri-s">以${t[3]}计</span><h4>${t[0]}</h4><p class="tri-q">${t[1]}</p><p class="small" style="margin:0">常见设计：${t[2]}</p></div>`).join('');
});

// ===== 6.5 跨模块关联矩阵 =====
safe('d-mx', () => {
 const ms = D.MODULES;
 const rel = (a, b) => ({c: D.CROSS.filter(r => r[0] === a && r[1] === b), m: D.EDGES.filter(r => r[0] === a && r[1] === b)});
 $('mx').innerHTML = `<thead><tr><th>影响方 ↓ / 被影响 →</th>${ms.map(m => `<th title="${m.name}">${m.n}<br>${m.short}</th>`).join('')}</tr></thead><tbody>${ms.map(a => `<tr data-a="${a.id}"><td>${a.n} ${a.short}</td>${ms.map(b => {
  if (a === b) return '<td class="self"></td>';
  const r = rel(a.id, b.id);
  return r.c.length || r.m.length ? `<td><button class="mxc" data-a="${a.id}" data-b="${b.id}" aria-label="${a.short} 影响 ${b.short}">${r.c.length ? '<i class="d"></i>' : '<i class="o"></i>'}</button></td>` : '<td></td>';
 }).join('')}</tr>`).join('')}</tbody>`;
 $('mx').insertAdjacentHTML('afterend', '<p class="legend"><span><i class="sq" style="background:var(--slate);border-radius:50%"></i>6.5 跨模块关联</span><span><i class="sq" style="border:2px solid var(--slate);border-radius:50%"></i>只在 10.1 主关系中出现</span></p>');
 const show = (a, b) => {
  qa('#mx .mxc').forEach(x => x.classList.toggle('on', x.dataset.a === a && x.dataset.b === b));
  qa('#mx tr').forEach(tr => tr.classList.toggle('sel', tr.dataset.a === a));
  const r = rel(a, b), A = mod(a), B = mod(b);
  $('mx-say').innerHTML = `<p class="sn">${A.n} → ${B.n}</p><h4>${A.short} 影响 ${B.short}</h4>
   ${r.c.map(x => `<p><b>${x[2]}</b>：${x[3]}</p>`).join('')}${r.m.map(x => `<p class="small">在 10.1 宏观总览图中：${x[2]}</p>`).join('')}<p style="margin-top:6px">${chip(a)}${chip(b)}</p>`;
 };
 $('mx').addEventListener('click', e => { const b = e.target.closest('.mxc'); if (b) show(b.dataset.a, b.dataset.b); });
 show('m02', 'm03');
});

// ===== 6.6 权衡 =====
safe('d-trade', () => {
 const T = [
  ['简单规则', '游戏深度', '上手很快，但几局之后就没什么可学的，玩家很快腻了。', '策略空间很大，但新玩家看不懂、开不了头。', '降低上手成本，但保留掌握技巧的空间。'],
  ['随机性', '玩家控制感', '每局都不一样，但玩家觉得输赢和自己无关。', '完全可预测，几局之后就被「解」掉，失去新鲜感。', '引入变化，但避免玩家觉得结果完全不可控。'],
  ['轻松', '高难度', '一直很轻松，没有挑战，容易无聊。', '频繁失败，而且不知道为什么输，玩家带着挫败离开。', '增加难度，但确保玩家能够理解失败原因。'],
  ['少量内容', '大量关卡', '开发便宜，但玩家很快没有新目标。', '目标很多，但内容生产跟不上；机制没有变化的关卡堆得再多也会疲劳。', '设计可复用的机制，而不是一味堆关卡。'],
  ['广告收益', '游戏体验', '短期收入高，但广告打断操作，留存下降。', '体验干净，但收入可能撑不起持续投入和维护。', '寻找合理的广告时机，不随意打断操作。'],
  ['强制传播', '隐私与不打扰', '强制邀请、自动群发带来短期新增，却打扰了玩家的朋友，伤害口碑。', '完全不打扰，也失去了自然传播的机会。', '提供分享价值，而不是强制邀请。'],
  ['短期活跃', '长期价值', '签到、推送、断签惩罚把 DAU 拉高，但玩家不是因为好玩才来。', '完全不给回来的理由，玩家可能单纯忘了回来。', '不把每日登录等行为直接等同于产品成功。']
 ];
 $('trade').innerHTML = T.map((t, i) => `<div class="tr"><span>${t[0]}</span><input type="range" min="0" max="100" value="50" data-i="${i}" aria-label="${t[0]}与${t[1]}之间的取向"><span>${t[1]}</span><p></p></div>`).join('');
 const upd = el => {
  const t = T[+el.dataset.i], v = +el.value, p = el.parentElement.querySelector('p');
  p.innerHTML = v < 25 ? `<b style="color:var(--red)">偏向「${t[0]}」：</b>${t[2]}` : v > 75 ? `<b style="color:var(--red)">偏向「${t[1]}」：</b>${t[3]}` : `<b style="color:var(--green)">平衡点：</b>${t[4]}`;
 };
 qa('#trade input').forEach(el => { el.addEventListener('input', () => upd(el)); upd(el); });
});

// ===== 7 案例 =====
safe('cases', () => {
 const C = [
  {n: '2048', dir: '核心机制、学习曲线、重复挑战', title: '简单规则如何形成策略空间',
   mech: ['在一个网格中移动数字方块','相同数字碰撞后合并','玩家尝试得到更大的数字','空间不足、无法继续移动时游戏结束'],
   mech2: '它没有复杂的角色系统和操作方式，却有持续的策略空间：当前操作会改变后续局面，玩家需要预测未来几步，并逐渐学到更有效的布局策略。',
   theory: ['MDA：规则产生动态行为，动态行为形成策略体验','心流：玩家随经验积累提高能力','系统设计：少量机制组合出复杂的状态空间'],
   learn: ['简单的操作不意味着简单的体验','优先研究机制能否自然产生策略','失败后能否迅速重新开始很重要','同一套机制可以产生大量不同局面'],
   limit: '策略空间不等于长期内容足够丰富。玩家掌握规律后可能产生重复感，长期留存还需要其他设计支撑。',
   note: '原作开发者介绍，它最初于 2014 年发布，受此前数字合成游戏启发，核心原型在一个周末完成。',
   lv: [2, 2, 0, 0, 0], mods: ['m02','m03'], links: [['游戏官网', 'https://play2048.co/'], ['原作介绍', 'https://play2048.co/about']]},
  {n: 'Wordle', dir: '共同挑战、社交传播、轻量参与', title: '如何让一个简单游戏自然传播',
   mech: ['每天只有一个共同谜题','在限定次数内猜出单词','玩家可以使用不同策略','完成后可以分享不暴露答案的结果图'],
   mech2: '游戏结束后，玩家得到的不只是胜负结果，还有一个适合展示给别人的游戏过程。游戏本身生成了传播内容。',
   theory: ['社交心理与社会比较','共同目标','传播机制','内容分享设计'],
   learn: ['一张特殊的成绩图','一次非常接近成功的挑战','一个有趣的游戏状态','一个好友能接着完成的任务','一次玩家之间的成绩比较'],
   learnT: '想想你的小游戏能否产生值得分享的结果：',
   limit: '每天一次的机制有利于建立共同节奏，但并不适合所有类型的游戏，也不能直接证明「每日限玩」是普遍有效的留存策略。',
   lv: [1, 2, 1, 2, 0], mods: ['m08','m03'], links: [['NYT Games Wordle', 'https://www.nytimes.com/games/wordle/index.html']]},
  {n: 'Candy Crush Saga', dir: '关卡、成长、社交、商业化', title: '如何从短暂玩法发展成长线产品',
   mech: ['单局消除','关卡目标','连续的关卡进度','不断变化的玩法机制','道具','社交竞争','跨平台游戏体验'],
   mech2: 'Apple 对其开发过程的专题报道提到：早期版本短局体验不错，但缺少持续变化和进度感；之后加入 Saga 地图和社交元素，强化了玩家的成长路径和朋友间的比较。',
   theory: ['核心循环与长期循环','关卡设计与渐进式学习','目标体系','社交比较','长期产品运营'],
   learn: ['第十局有什么变化？','第一百局有什么新的目标？','玩家如何感知成长？','新内容如何在现有机制上扩展？','如何维持玩法的新鲜度？'],
   learnT: '不要只设计第一局，还要回答：',
   limit: '大量关卡和持续更新需要内容生产能力。如果只靠不断加关卡，而没有足够的机制变化，仍然会造成体验疲劳。',
   lv: [1, 2, 2, 1, 0], mods: ['m04','m02','m08'], links: [['游戏页面', 'https://www.king.com/game/candycrush'], ['Apple 游戏专题', 'https://apps.apple.com/us/story/id1462263204']]},
  {n: 'TikTok Mini Games', dir: '平台分发、即时体验、社交传播、商业化', title: '小游戏与内容分发平台的结合',
   mech: ['游戏体验','视频内容','搜索','推荐','最近玩过的游戏','好友分享','广告与内购'],
   mech2: '它不是单个游戏，而是平台型游戏产品的案例：把这些入口和能力组织在一个平台里。官方文档还把用户行为、留存、技术性能、广告收入、内购和推广数据纳入分析体系。',
   theory: ['产品与渠道匹配','网络效应','用户获取成本','社交传播','平台商业生态'],
   learn: ['游戏是否适合在短视频中展示？','用户能否通过一段视频理解玩法？','游戏结果是否值得分享给好友？','用户退出后是否容易回来？','游戏入口是否与平台原生交互一致？'],
   learnT: '产品设计应提前考虑：',
   limit: '平台流量并不等于稳定用户。算法、入口、审核、商业化政策和技术运行环境都可能变化，高度依赖单一平台会形成渠道风险。',
   lv: [0, 1, 1, 2, 2], mods: ['m08','m07','m06'], links: [['TikTok Mini Games 开发文档', 'https://developers.tiktok.com/docs/en/mini-games-overview']]}
 ];
 const LAYER = ['操作循环', '单局循环', '长期循环', '社交传播', '平台分发'];
 $('cs-tabs').innerHTML = C.map((c, i) => `<button class="b" data-i="${i}" aria-pressed="${!i}">7.${i + 1} ${c.n}</button>`).join('');
 const svg = $('cs-svg');
 const ring = lv => {
  svg.innerHTML = '';
  const cx = 180, cy = 118, rs = [26, 52, 78, 104];
  const col = v => v === 2 ? 'var(--red)' : v === 1 ? 'var(--rs)' : 'var(--card)';
  S('rect', {x: 4, y: 4, width: 352, height: 228, rx: 0, style: `fill:${col(lv[4])};stroke:var(--rule)`}, svg);
  [...rs].reverse().forEach((r, k) => { const idx = 3 - k; S('circle', {cx, cy, r, style: `fill:${col(lv[idx])};stroke:var(--ink);stroke-width:1`}, svg); });
  const lab = [[cx, cy + 4], [cx, cy - 36], [cx, cy - 62], [cx, cy - 88], [14, 222]];
  LAYER.forEach((t, k) => S('text', {x: lab[k][0], y: lab[k][1], 'text-anchor': k === 4 ? 'start' : 'middle', 'font-size': k ? 12 : 11, style: `fill:${lv[k] === 2 ? '#fff' : 'var(--ink)'};font-weight:${lv[k] ? 700 : 400}`, text: t}, svg));
  S('text', {x: 352, y: 246, 'text-anchor': 'end', 'font-size': 11, style: 'fill:var(--mute)', text: '深红＝主要 · 浅红＝相关'}, svg);
 };
 const show = i => {
  const c = C[i];
  qa('#cs-tabs .b').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i));
  $('cs-main').innerHTML = `<h3 style="margin-bottom:6px">${c.n}：${c.title}</h3><p class="small">研究方向：${c.dir}</p>
   <dl class="cfield"><dt>机制分析</dt><dd><ul class="cl">${c.mech.map(x => `<li>${x}</li>`).join('')}</ul><p style="margin:6px 0 0">${c.mech2}</p></dd></dl>
   <dl class="cfield"><dt>理论价值</dt><dd>${c.theory.map(x => `<span class="pill">${x}</span>`).join('')}</dd></dl>
   <dl class="cfield"><dt>可迁移经验</dt><dd>${c.learnT ? `<p style="margin:0 0 4px">${c.learnT}</p>` : ''}<ol class="cl">${c.learn.map(x => `<li>${x}</li>`).join('')}</ol></dd></dl>
   <dl class="cfield"><dt>局限</dt><dd>${c.limit}</dd></dl>${c.note ? `<p class="small">${c.note}</p>` : ''}`;
  ring(c.lv);
  $('cs-cap').textContent = '主要：' + LAYER.filter((_, k) => c.lv[k] === 2).join('、') + (c.lv.some(v => v === 1) ? '；相关：' + LAYER.filter((_, k) => c.lv[k] === 1).join('、') : '');
  $('cs-side').innerHTML = `<p style="margin:0 0 6px">对应模块：${c.mods.map(chip).join('')}</p><p class="small" style="margin:0">参考：${c.links.map(l => `<a href="${l[1]}" target="_blank" rel="noopener">${l[0]}</a>`).join(' · ')}</p>`;
 };
 $('cs-tabs').addEventListener('click', e => { const b = e.target.closest('.b'); if (b) show(+b.dataset.i); });
 show(0);
});

// ===== 9 研究路线：四个阶段 =====
safe('road', () => {
 const P = [
  {n: '基础认知', sub: '理解游戏为什么好玩', goal: '建立对游戏产品、玩家需求、核心玩法和用户体验的整体理解。', mods: ['m01','m02','m03'],
   q: ['游戏的基本组成部分是什么？','用户玩游戏的根本动机是什么？','什么是游戏核心循环？','什么机制能够产生持续的乐趣？','什么样的游戏适合轻量化设计？'],
   read: ['《A Casual Revolution》','《A Theory of Fun for Game Design》','《The Art of Game Design》','Malone 1981','Ryan 等 2006'],
   task: '选择五款不同类型的小游戏，拆解：游戏目标、核心玩法、操作方式、单局循环、长期循环、难度设计、用户为什么继续玩。', out: '《经典小游戏玩法拆解报告》',
   cap: '能够解释一款小游戏为什么有趣，并提出具有一定逻辑依据的游戏创意。'},
  {n: '核心设计', sub: '独立设计一套游戏玩法', goal: '将游戏创意转化为可运行、可测试的玩法原型。', mods: ['m02','m03','m05','m06'],
   q: ['如何将一个创意变成明确的规则？','如何设计操作和反馈？','如何平衡游戏难度？','如何形成一个有趣的核心循环？','如何让玩家快速掌握游戏？'],
   read: ['《The Art of Game Design》','《Game Design Workshop》','《Game Feel》','MDA Framework','Apple 游戏新手引导指南'],
   task: '至少设计三个不同的玩法原型：A 反应与点击（验证操作反馈是否有趣）、B 合成与消除（验证规则组合是否形成策略）、C 随机挑战与成长（验证是否存在持续挑战的动机）。对原型做用户测试，看玩家能否在没有大量解释的情况下开始游戏。', out: '三个可玩原型 + 测试记录',
   cap: '能够独立设计游戏规则、核心循环和最小可玩原型。'},
  {n: '进阶设计', sub: '构建有持续体验的产品', goal: '从一个有趣的原型，升级为可以持续提供体验的产品。', mods: ['m04','m06','m07','m08'],
   q: ['如何让游戏具有长期目标？','如何建立合理的关卡与成长系统？','如何收集用户行为数据？','如何发现留存下降的原因？','如何建立技术上可持续扩展的系统？','如何让商业化与游戏体验匹配？'],
   read: ['《Rules of Play》','《The Gamer\'s Brain》','GameAnalytics 文档','Firebase A/B Testing 文档','平台官方开发文档'],
   task: '完成一个具有完整体验的小游戏版本：核心玩法、新手引导、关卡或挑战、分数与奖励、基础进度系统、数据采集、游戏配置、异常监控。', out: '一个完整体验的小游戏版本',
   cap: '能够设计和开发一套具有完整体验、可验证、可扩展的小游戏系统。'},
  {n: '产品应用', sub: '发布、验证与持续迭代', goal: '真正验证游戏的市场价值。', mods: ['m01','m06','m08'],
   q: ['目标玩家是否愿意玩？','游戏是否能吸引有效用户？','玩家为什么离开？','玩家为什么重新回来？','哪些渠道能够获取有效用户？','产品是否有可持续的收入模式？'],
   read: ['平台官方文档（微信小游戏 / TikTok Mini Games / Apple）','GameAnalytics 文档','Firebase Remote Config'],
   task: '完成一次小规模发布或用户测试，建立：用户获取数据、新手转化漏斗、游戏行为事件、D1 / D7 留存、玩家流失分析、玩法改进记录、实验对照结果、商业化测试。', out: '一份基于数据的继续 / 调整 / 停止判断',
   cap: '能够根据用户反馈和数据独立判断：哪个玩法需要优化、哪个功能该加、哪个设计该删、是否继续投入、是否值得扩大用户规模。'}
 ];
 $('ph-tabs').innerHTML = P.map((p, i) => `<button data-i="${i}" aria-pressed="${!i}"><b>${i + 1}</b><span>${p.n}</span><br><small>${p.sub}</small></button>`).join('');
 const show = i => {
  const p = P[i];
  qa('#ph-tabs button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === i));
  $('ph-body').innerHTML = `<div><p class="lead" style="margin-bottom:10px">${p.goal}</p><p style="margin-bottom:8px">重点模块：${p.mods.map(chip).join('')}</p>
    <h4 style="margin-bottom:4px">核心问题</h4><ol class="cl">${p.q.map(x => `<li>${x}</li>`).join('')}</ol>
    <h4 style="margin:10px 0 4px">推荐资料</h4><div>${p.read.map(x => `<span class="pill">${x}</span>`).join('')}</div></div>
   <div class="side"><div class="box"><h4>实践任务</h4><p style="margin:0">${p.task}</p><p class="small" style="margin:6px 0 0">产出：<b>${p.out}</b></p></div>
    <div class="box" style="border-left:4px solid var(--red)"><h4>阶段能力</h4><p style="margin:0">${p.cap}</p></div></div>`;
 };
 $('ph-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
 show(0);
});

// ===== 9.1 前置依赖图 =====
safe('d-dep', () => {
 const svg = $('dep-svg');
 const y = d => 28 + d * 59;
 const N = {
  A: ['玩家与市场认知', 410, y(0)], B: ['游戏基本理论', 300, y(1)], C: ['玩家心理与动机', 520, y(1)], D: ['核心玩法设计', 410, y(2)],
  E: ['交互和视听设计', 230, y(3)], G: ['内容和成长系统', 620, y(3)], F: ['游戏原型', 330, y(4)],
  H: ['数据采集与用户测试', 220, y(5)], I: ['技术架构与工程实现', 450, y(5)], J: ['产品验证与迭代', 410, y(6)], K: ['用户增长与商业化', 410, y(7)]
 };
 const E = [['A','B'],['A','C'],['B','D'],['C','D'],['D','E'],['D','F'],['E','F'],['F','H'],['F','I'],['H','J'],['I','J'],['D','G'],['G','J'],['J','K']];
 const hw = 76, hh = 15;
 svg.innerHTML = '';
 marker(svg, 'dp-n', 'var(--mute)'); marker(svg, 'dp-u', 'var(--slate)'); marker(svg, 'dp-d', 'var(--red)');
 const ge = S('g', {}, svg), gn = S('g', {}, svg);
 const pe = {};
 E.forEach(([a, b]) => {
  const [_, x1, y1] = N[a], [__, x2, y2] = N[b];
  const d = a === 'G' && b === 'J' ? `M${x1},${y1 + hh} L${x1},${y2} L${x2 + hw + 4},${y2}` : `M${x1},${y1 + hh} L${x2},${y2 - hh - 3}`;
  pe[a + b] = S('path', {d, class: 'de', 'marker-end': 'url(#dp-n)'}, ge);
 });
 S('path', {d: `M${N.K[1] - hw},${N.K[2]} L40,${N.K[2]} L40,${N.A[2]} L${N.A[1] - hw - 4},${N.A[2]}`, class: 'de dash', 'marker-end': 'url(#dp-n)'}, ge);
 S('text', {x: 34, y: (N.A[2] + N.K[2]) / 2, 'font-size': 12, 'text-anchor': 'middle', transform: `rotate(-90 34 ${(N.A[2] + N.K[2]) / 2})`, style: 'fill:var(--mute)', text: '市场反馈回到起点'}, ge);
 const ng = {};
 Object.entries(N).forEach(([k, [t, x, yy]]) => {
  const g = S('g', {class: 'dn', tabindex: 0, role: 'button', 'aria-label': t}, gn);
  S('rect', {x: x - hw, y: yy - hh, width: hw * 2, height: hh * 2}, g);
  S('text', {x, y: yy + 4.5, 'text-anchor': 'middle', text: t}, g);
  keyAct(g, () => pick(k));
  ng[k] = g;
 });
 const reach = (k, dir) => {
  const seen = new Set(), st = [k];
  while (st.length) { const c = st.pop(); E.forEach(([a, b]) => { const [f, t] = dir ? [a, b] : [b, a]; if (f === c && !seen.has(t)) { seen.add(t); st.push(t); } }); }
  return seen;
 };
 let sel = null;
 const pick = k => {
  sel = sel === k ? null : k;
  const up = sel ? reach(sel, 0) : new Set(), dn = sel ? reach(sel, 1) : new Set();
  Object.entries(ng).forEach(([kk, g]) => g.setAttribute('class', 'dn' + (!sel ? '' : kk === sel ? ' sel' : up.has(kk) ? ' up' : dn.has(kk) ? ' down' : ' fade')));
  Object.entries(pe).forEach(([ab, p]) => {
   const [a, b] = ab.split('');
   const u = sel && (b === sel || up.has(b)) && (up.has(a)), d = sel && (a === sel || dn.has(a)) && dn.has(b);
   p.setAttribute('class', 'de' + (!sel ? '' : u ? ' up' : d ? ' down' : ' fade'));
   p.setAttribute('marker-end', `url(#dp-${u ? 'u' : d ? 'd' : 'n'})`);
  });
  $('dep-say').innerHTML = !sel ? '<b>点一个节点</b>推荐学习顺序的重点：先理解玩家，再理解游戏；先研究核心机制，再研究长期系统；先验证体验，再扩大投入。'
   : `<b>${N[sel][0]}</b>${up.size ? `需要先懂 ${up.size} 项：${[...up].map(k => N[k][0]).join('、')}。` : '它是起点，没有前置。'}${dn.size ? ` 它是 ${dn.size} 项的前置：${[...dn].map(k => N[k][0]).join('、')}。` : ' 它在链条末端，经由市场反馈回到起点。'}`;
 };
 pick(null);
});

// ===== 最终建议：七步实践主线 + 三个专题 =====
safe('d-path', () => {
 const ST = [
  ['研究经典小游戏', '选择 5—10 款有代表性的产品，理解它们的核心机制、循环和用户价值。'],
  ['研究玩家心理', '重点学习 MDA、自我决定理论和心流理论，理解游戏为什么有趣。'],
  ['提出原创玩法', '用一个明确的目标、一套简单规则和一个主要交互动作描述游戏。'],
  ['制作最小可玩原型', '不做复杂美术，不做复杂后端，先验证核心玩法。'],
  ['邀请真实玩家测试', '观察用户是否理解、是否喜欢、是否主动重玩。'],
  ['根据反馈改进玩法', '先解决核心体验的问题，再增加关卡、道具、成长和社交系统。'],
  ['小规模发布和验证', '通过留存、玩家行为、自然传播和商业数据判断是否值得继续投入。']
 ];
 const KEY = 'game-path';
 let done = store.get(KEY, []);
 const draw = () => {
  $('path').innerHTML = ST.map((s, i) => `<li class="${done.includes(i) ? 'ok' : ''}"><label><input type="checkbox" data-i="${i}" ${done.includes(i) ? 'checked' : ''}><b>${i + 1}</b><span><strong>${s[0]}</strong>${s[1]}</span></label></li>`).join('');
  $('path-bar').style.width = done.length / ST.length * 100 + '%';
  const nx = ST.findIndex((_, i) => !done.includes(i));
  $('path-n').textContent = `已完成 ${done.length} / ${ST.length}` + (nx >= 0 ? ` · 下一步：${ST[nx][0]}` : ' · 全部完成，开始下一轮迭代吧');
 };
 $('path').addEventListener('change', e => {
  const i = +e.target.dataset.i;
  done = e.target.checked ? [...new Set([...done, i])] : done.filter(x => x !== i);
  store.set(KEY, done); draw();
 });
 draw();

 const svg = $('abc-svg');
 const P = {A: [180, 40], B: [300, 196], C: [60, 196]};
 marker(svg, 'abc-m', 'var(--mute)');
 const arc = (a, b, lab, bend) => {
  const [x1, y1] = P[a], [x2, y2] = P[b];
  const s = [x1 + (x2 - x1) * .2, y1 + (y2 - y1) * .2], e = [x1 + (x2 - x1) * .8, y1 + (y2 - y1) * .8];
  const mx = (s[0] + e[0]) / 2, my = (s[1] + e[1]) / 2, dx = e[0] - s[0], dy = e[1] - s[1], l = Math.hypot(dx, dy);
  const qx = mx - dy / l * bend, qy = my + dx / l * bend;
  S('path', {d: `M${s[0]},${s[1]} Q${qx},${qy} ${e[0]},${e[1]}`, style: 'fill:none;stroke:var(--mute);stroke-width:1.4', 'marker-end': 'url(#abc-m)'}, svg);
  S('text', {x: (s[0] + 2 * qx + e[0]) / 4, y: (s[1] + 2 * qy + e[1]) / 4 + 4, 'text-anchor': 'middle', 'font-size': 11, style: 'fill:var(--mute);paint-order:stroke;stroke:var(--card);stroke-width:4px', text: lab}, svg);
 };
 arc('A', 'B', '持续体验基础', -16); arc('B', 'C', '用户价值基础', -14); arc('C', 'A', '市场数据和用户反馈', -16); arc('C', 'B', '留存和行为数据', -40);
 const gs = {};
 D.TOPICS.forEach(t => {
  const [x, yy] = P[t.k];
  const g = S('g', {class: 'abc', tabindex: 0, role: 'button', 'aria-label': '专题 ' + t.k}, svg);
  S('circle', {cx: x, cy: yy, r: 28}, g);
  S('text', {x, y: yy + 7, 'text-anchor': 'middle', 'font-size': 20, class: 'serif', text: t.k}, g);
  keyAct(g, () => sayT(t.k));
  gs[t.k] = g;
 });
 const sayT = k => {
  const t = D.TOPICS.find(x => x.k === k);
  Object.entries(gs).forEach(([kk, g]) => g.classList.toggle('on', kk === k));
  $('abc-say').innerHTML = `<p style="margin:6px 0 2px;color:var(--ink)"><b>专题 ${t.k}：${t.name}</b></p><p style="margin:0">${t.body} 解决的是：${t.solve}</p><p style="margin:4px 0 0">${t.mods.map(chip).join('')}</p>`;
 };
 sayT('A');
});

// ===== 8 资料 =====
safe('lib', () => {
 const BK = [
  {t: 'The Art of Game Design: A Book of Lenses', a: 'Jesse Schell', e: '第三版，CRC Press，2019', m: ['m02','m03','m04','m05'], l: 2, v: '从多个角度分析游戏设计，把设计问题转化为一系列可思考、可验证的问题。', o: 1, u: 'https://www.routledge.com/The-Art-of-Game-Design-A-Book-of-Lenses/Schell/p/book/9781138632059'},
  {t: 'Game Design Workshop', a: 'Tracy Fullerton', e: '第四版，CRC Press，2018', m: ['m02','m06'], l: 2, v: '以玩家为中心的游戏设计、原型开发、Playtesting 和迭代。', o: 1, u: 'https://www.routledge.com/Game-Design-Workshop-A-Playcentric-Approach-to-Creating-Innovative-Games/Fullerton/p/book/9781138098770'},
  {t: 'Rules of Play: Game Design Fundamentals', a: 'Katie Salen Tekinbaş、Eric Zimmerman', e: 'MIT Press，2003', m: ['m02','m03'], l: 3, v: '游戏、规则、互动和游戏系统的基础理论。', o: 3, u: 'https://mitpress.mit.edu/9780262240451/rules-of-play/'},
  {t: 'A Theory of Fun for Game Design', a: 'Raph Koster', e: '第二版，O\'Reilly，2013', m: ['m02','m03'], l: 1, v: '学习、模式识别与游戏乐趣之间的关系。属于设计者的理论性观点，不应当成普遍的实证结论。', u: 'https://www.oreilly.com/library/view/a-theory-of/9781449363215/'},
  {t: 'The Gamer\'s Brain', a: 'Celia Hodent', e: '2017', m: ['m03','m05','m06'], l: 3, v: '认知心理学、用户体验与游戏设计之间的联系。', o: 2, u: 'https://celiahodent.com/'},
  {t: 'Game Feel: A Game Designer\'s Guide to Virtual Sensation', a: 'Steve Swink', e: '2008', m: ['m02','m05'], l: 3, v: '操作响应、运动、动画和游戏手感。', o: 3, u: 'https://www.routledge.com/Game-Feel-A-Game-Designers-Guide-to-Virtual-Sensation/Swink/p/book/9780123743282'},
  {t: 'A Casual Revolution', a: 'Jesper Juul', e: 'MIT Press，2012', m: ['m01','m02','m03'], l: 1, v: '休闲游戏的发展、玩家群体和设计特征。', u: 'https://mitpress.mit.edu/9780262516518/a-casual-revolution/'}
 ];
 const PA = [
  ['Toward a Theory of Intrinsically Motivating Instruction', 'Thomas W. Malone，1981', '挑战、幻想、好奇心', ['m03'], 'https://doi.org/10.1016/0360-1315(81)90017-1', 2],
  ['The Motivational Pull of Video Games', 'Ryan、Rigby、Przybylski，2006', '游戏与基本心理需求（SDT）', ['m03'], 'https://doi.org/10.1007/s11031-006-9051-8', 2],
  ['MDA: A Formal Approach to Game Design and Game Research', 'Hunicke、LeBlanc、Zubek，2004', '机制、动态、体验框架', ['m02','m03'], 'https://www.cs.northwestern.edu/~hunicke/MDA.pdf', 1],
  ['Does Gamification Work?', 'Hamari、Koivisto、Sarsa，2014', '游戏化实证研究：效果取决于场景和用户群体', ['m03','m08'], 'https://doi.org/10.1109/HICSS.2014.377', 0],
  ['Demystifying the First-Time Experience of Mobile Games', '2020', '新手教学、心流和持续使用意愿', ['m05','m06'], 'https://scholar.google.com/scholar?q=Demystifying+the+First-Time+Experience+of+Mobile+Games', 0]
 ];
 const DC = [
  ['MIT：Introduction to Game Design Methods', '游戏设计理论、快速原型、Playtesting、以玩家为中心的设计和迭代（课程）', ['m02','m06'], 'https://ocw.mit.edu/', 0],
  ['TikTok Mini Games 技术概览', '平台运行环境', ['m07'], 'https://developers.tiktok.com/docs/en/mini-games-overview', 5],
  ['TikTok Mini Games 开发 / 分析 / 商业化', '平台开发流程、数据分析与运营、广告与内购', ['m07','m06','m08'], 'https://developers.tiktok.com/', 5],
  ['微信小游戏官方开发文档', '平台 API、广告、登录、数据与审核要求', ['m07','m08'], 'https://developers.weixin.qq.com/minigame/dev/guide/', 5],
  ['Apple Onboarding for Games', '游戏新手引导', ['m05'], 'https://developer.apple.com/design/human-interface-guidelines/', 5],
  ['Apple App Review Guidelines', '应用审核和商业规则', ['m08'], 'https://developer.apple.com/app-store/review/guidelines/', 5],
  ['Firebase A/B Testing', '产品实验', ['m06','m07'], 'https://firebase.google.com/docs/ab-testing', 4],
  ['Firebase Remote Config', '动态配置和远程实验', ['m06','m07'], 'https://firebase.google.com/docs/remote-config', 4],
  ['GameAnalytics Documentation', '留存与行为分析', ['m06'], 'https://docs.gameanalytics.com/', 4],
  ['国家新闻出版署 / 国务院政策文件库', '游戏出版审批、未成年人网络保护', ['m08'], 'https://www.nppa.gov.cn/', 0]
 ];
 const LV = ['', '基础', '基础到进阶', '进阶'];
 const ORD = ['', '先建立设计语言', '再理解玩家', '再做机制分析', '再研究产品验证', '最后按平台补充'];
 $('lib-f').innerHTML = '<span class="small">按模块：</span><div class="seg">' + [['all', '全部']].concat(D.MODULES.map(m => [m.id, m.n + ' ' + m.short])).map(([k, t], i) => `<button class="b sm" data-m="${k}" aria-pressed="${!i}">${t}</button>`).join('') + '</div>';
 const ord = o => o ? `<span class="ordt" title="${ORD[o]}">${o}</span>` : '';
 const draw = f => {
  const ok = m => f === 'all' || m.includes(f);
  $('lib-books').innerHTML = BK.filter(b => ok(b.m)).map(b => `<div class="bk">${b.o ? `<span class="ord" title="${ORD[b.o]}">${b.o}</span>` : ''}<b><a href="${b.u}" target="_blank" rel="noopener">${b.t}</a></b><span class="au">${b.a} · ${b.e}</span><span><span class="lvl l${b.l}">${LV[b.l]}</span></span><span>${b.v}</span><span>${b.m.map(chip).join('')}</span></div>`).join('') || '<p class="small">这个模块没有对应的书。</p>';
  const pa = PA.filter(r => ok(r[3]));
  $('lib-papers').innerHTML = `<thead><tr><th>论文</th><th>作者、年份</th><th>研究价值</th><th>模块</th></tr></thead><tbody>${pa.map(r => `<tr><td><a href="${r[4]}" target="_blank" rel="noopener">${r[0]}</a> ${ord(r[5])}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3].map(chip).join('')}</td></tr>`).join('') || '<tr><td colspan="4" class="mute">这个模块没有对应的论文。</td></tr>'}</tbody>`;
  const dc = DC.filter(r => ok(r[2]));
  $('lib-docs').innerHTML = `<thead><tr><th>资料</th><th>主要价值</th><th>模块</th></tr></thead><tbody>${dc.map(r => `<tr><td><a href="${r[3]}" target="_blank" rel="noopener">${r[0]}</a> ${ord(r[4])}</td><td>${r[1]}</td><td>${r[2].map(chip).join('')}</td></tr>`).join('') || '<tr><td colspan="3" class="mute">这个模块没有对应的资料。</td></tr>'}</tbody>`;
 };
 seg('lib-f', d => draw(d.m));
 draw('all');
 $('lib-f').insertAdjacentHTML('afterend', `<p class="small" style="margin:-4px 0 12px">深入顺序：${ORD.slice(1).map((t, i) => `<span class="ordt">${i + 1}</span>${t}`).join('　')}</p>`);
});

// ===== 12 问题库 =====
safe('qs', () => {
 const DIR = [
  ['游戏创意与市场机会', [['什么样的小游戏更容易吸引用户？', '理解市场吸引力', 2], ['如何从现有热门游戏中发现创新机会？', '建立创意方法', 2], ['熟悉的玩法和创新玩法如何平衡？', '降低学习成本', 2], ['如何判断一个游戏品类是否已经过度竞争？', '市场选择', 1], ['如何识别没有被满足的玩家需求？', '产品定位', 2]]],
  ['游戏机制与创意设计', [['如何用简单规则构建有深度的玩法？', '核心玩法创新', 3], ['什么样的游戏循环最容易形成重复挑战？', '核心循环', 3], ['如何设计具有变化性的随机机制？', '提升重复体验', 2], ['如何设计玩家能够逐渐掌握的游戏规则？', '学习与精通', 2], ['如何判断游戏是否真的有趣？', '产品验证', 3]]],
  ['用户粘性与心理机制', [['什么心理机制能够提高用户留存？', '长期参与', 3], ['心流体验如何转化为重复游玩？', '体验机制', 2], ['成就、收集和成长哪个更有效？', '动机设计', 2], ['社交竞争如何影响用户留存？', '社交机制', 1], ['如何在不制造成瘾的情况下建立长期参与？', '健康设计', 3]]],
  ['产品验证与技术实现', [['如何快速制作并验证小游戏原型？', '开发效率', 3], ['如何建立最合理的数据采集体系？', '用户分析', 2], ['哪些指标能够真实反映游戏体验？', '数据质量', 3], ['如何利用 A/B 测试优化游戏？', '产品迭代', 2], ['不同小游戏平台的技术架构有何区别？', '工程选型', 2]]],
  ['商业模式与增长', [['什么样的小游戏适合广告变现？', '商业模式', 2], ['如何平衡广告收入与用户体验？', '收入与留存', 3], ['哪些机制更容易产生自然传播？', '用户增长', 2], ['如何计算小游戏的用户生命周期价值？', '商业判断', 2], ['如何降低对单一平台流量的依赖？', '长期经营', 1]]]
 ];
 const PR = ['', '中', '高', '极高'];
 const KEY = 'game-qs-star';
 let star = store.get(KEY, []), fd = 'all', fp = 0, mine = false;
 $('qs-f').innerHTML = `<div class="seg" id="qs-fd">${[['all', '全部方向']].concat(DIR.map((d, i) => [i, `12.${i + 1} ${d[0]}`])).map(([k, t], i) => `<button class="b sm" data-d="${k}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
  <div class="seg" id="qs-fp">${[[0, '全部优先级'], [3, '极高'], [2, '高'], [1, '中']].map(([k, t], i) => `<button class="b sm" data-p="${k}" aria-pressed="${!i}">${t}</button>`).join('')}</div>
  <label class="chk" style="padding:0"><input type="checkbox" id="qs-mine"> 只看我的 ★</label>`;
 const draw = () => {
  const out = [];
  DIR.forEach((d, i) => d[1].forEach((q, j) => {
   const id = `${i}-${j}`;
   if ((fd === 'all' || +fd === i) && (!fp || q[2] === fp) && (!mine || star.includes(id)))
    out.push(`<div class="qc p${q[2]}"><b>12.${i + 1}</b><span>${q[0]}</span><small>${d[0]} · 研究价值：${q[1]} · <span class="pr p${q[2]}">${PR[q[2]]}</span></small><button class="qstar" data-id="${id}" aria-pressed="${star.includes(id)}" aria-label="加入我的研究清单">★</button></div>`);
  }));
  $('qs-board').innerHTML = out.join('') || '<p class="small">没有符合条件的问题。</p>';
 };
 seg('qs-fd', d => { fd = d.d; draw(); });
 seg('qs-fp', d => { fp = +d.p; draw(); });
 $('qs-mine').addEventListener('change', e => { mine = e.target.checked; draw(); });
 $('qs-board').addEventListener('click', e => {
  const b = e.target.closest('.qstar'); if (!b) return;
  const id = b.dataset.id;
  star = star.includes(id) ? star.filter(x => x !== id) : [...star, id];
  store.set(KEY, star); draw();
 });
 draw();
});

// ===== 11 知识库组织 =====
safe('kb', () => {
 const T = [
  ['00_研究导航', ['研究专题总览.md', '研究路线.md', '核心问题清单.md'], '入口：从这里开始'],
  ['01_领域知识架构', D.MODULES.map(m => `${m.n}_${m.name.replace(/[、，]/g, '').slice(0, 10)}.md`), '八个模块各一篇'],
  ['02_核心概念库', ['核心循环.md', '游戏机制.md', '心流.md', '胜任感.md', '自主性.md', '游戏平衡.md', '用户留存.md'], '概念及定义'],
  ['03_核心理论库', ['MDA框架.md', '自我决定理论.md', '心流理论.md', 'Malone内在动机模型.md', '游戏经济系统.md'], '解释现象的理论'],
  ['04_经典案例库', ['2048.md', 'Wordle.md', 'Candy Crush Saga.md', 'TikTok Mini Games.md'], '成功与失败产品分析'],
  ['05_研究文献库', ['经典书籍/', '论文/', '官方文档/', '大学课程/', '行业报告/'], '论文、书籍、课程'],
  ['06_游戏创意库', ['创意来源.md', '创意评估.md', '待验证创意/'], '还没验证的点子'],
  ['07_游戏设计文档', ['GDD/', '核心循环设计/', '关卡设计/', '成长系统/', 'UI与交互/'], '自己游戏的设计'],
  ['08_实践实验库', ['原型实验/', '用户测试/', '数据分析/', 'A_B测试/', '版本复盘/'], '最值得长期积累'],
  ['09_技术研究', ['游戏引擎/', '客户端架构/', '服务端架构/', '游戏算法/', '性能优化/'], '工程选型与实现'],
  ['10_知识架构图', ['总体知识架构.drawio', '游戏循环.drawio', '玩家心理.drawio', '游戏技术架构.drawio'], 'draw.io 图'],
  ['90_研究复盘', ['阶段性总结/', '设计决策/', '待解决问题/'], '回头看']
 ];
 $('tree').innerHTML = `<div class="troot">开发一款受市场欢迎的小游戏/</div>` + T.map(([n, ch, d]) => `<details${n.startsWith('08') ? ' open' : ''}><summary><span class="tf">${n}/</span><i>${d}</i></summary><ul>${ch.map(c => `<li class="${c.endsWith('/') ? 'dir' : ''}">${c}</li>`).join('')}</ul></details>`).join('');
 $('tree-all').onclick = e => { const ds = qa('#tree details'), open = !ds.every(d => d.open); ds.forEach(d => d.open = open); e.target.textContent = open ? '全部收起' : '全部展开'; };
 const AS = [['核心概念库', '领域概念及定义', '核心循环、心流'], ['理论模型库', '解释现象的理论', 'MDA、SDT'], ['文献资料库', '论文、书籍、课程', 'Ryan 2006'], ['案例库', '成功与失败产品分析', 'Wordle、2048'], ['实践实验库', '自己的设计与验证结果', '新手引导测试'], ['研究问题库', '尚未解决的问题', '为什么玩家在第三关流失？']];
 $('assets').innerHTML = AS.map((a, i) => `<div class="${i === 4 ? 'hot' : ''}"><b>${a[0]}</b><span>${a[1]}</span><i>例：${a[2]}</i>${i === 4 ? '<em>最值得长期积累：你真正开发过什么、遇到过什么问题、用什么方法解决，最终会成为自己的游戏设计知识。</em>' : ''}</div>`).join('');
});

safe('d-links', () => {
 const svg = $('lk-svg');
 const N = {
  '用户留存': [.5, 40, 1], '玩家动机': [.2, 40], '长期成长系统': [.8, 40], 'Cohort分析': [.5, 112],
  '核心循环': [.25, 178, 1], '心流理论': [.75, 178, 1], '即时反馈': [.5, 250],
  'MDA框架': [.1, 112], '游戏状态机': [.1, 250], '单局循环': [.28, 292], '技能与挑战平衡': [.9, 112], '难度曲线': [.88, 250]
 };
 const E = [['用户留存', '玩家动机'], ['用户留存', '长期成长系统'], ['用户留存', 'Cohort分析'], ['用户留存', '核心循环'], ['核心循环', 'MDA框架'], ['核心循环', '即时反馈'], ['核心循环', '游戏状态机'], ['核心循环', '单局循环'], ['心流理论', '技能与挑战平衡'], ['心流理论', '即时反馈'], ['心流理论', '难度曲线']];
 let sel = '即时反馈';
 const draw = () => {
  const [w] = svgSize(svg, 320);
  svg.innerHTML = '';
  const pos = {};
  Object.entries(N).forEach(([k, [x, y]]) => { const hw = k.length * 7 + 12; pos[k] = [clamp(x * w, hw + 4, w - hw - 4), y, hw]; });
  E.forEach(([a, b]) => {
   const on = sel && (a === sel || b === sel);
   S('line', {x1: pos[a][0], y1: pos[a][1], x2: pos[b][0], y2: pos[b][1], class: 'lk-e' + (on ? ' on' : sel ? ' off' : '')}, svg);
  });
  Object.entries(N).forEach(([k, [, , hub]]) => {
   const [x, y, hw] = pos[k];
   const nb = sel && (k === sel || E.some(([a, b]) => (a === sel && b === k) || (b === sel && a === k)));
   const deg = E.filter(e => e.includes(k)).length;
   const g = S('g', {class: `lk-n${hub ? ' hub' : ''}${k === sel ? ' sel' : ''}${sel && !nb ? ' off' : ''}`, tabindex: 0, role: 'button', 'aria-label': k}, svg);
   S('rect', {x: x - hw, y: y - 15, width: hw * 2, height: 30, rx: 15}, g);
   S('text', {x, y: y + 4.5, 'text-anchor': 'middle', 'font-size': 13, text: k}, g);
   if (deg > 1 && !hub) S('text', {x: x + hw + 3, y: y - 9, 'font-size': 11, style: 'fill:var(--red);font-weight:700', text: `×${deg}`}, g);
   keyAct(g, () => { sel = sel === k ? null : k; draw(); });
  });
 };
 watch(svg, draw); draw();
});

// ===== 术语表 =====
safe('gloss', () => {
 const all = Object.entries(D.TERMS).sort((a, b) => a[1][0].localeCompare(b[1][0], 'zh-CN'));
 const draw = q => {
  q = q.trim().toLowerCase();
  $('gl').innerHTML = all.filter(([, t]) => !q || (t[0] + t[1]).toLowerCase().includes(q)).map(([k, t]) => `<div><b>${t[0]}</b>${t[1]}${t[2] ? `<i>${t[2]}</i>` : ''}</div>`).join('') || '<p class="small">没有匹配的术语。</p>';
 };
 $('gl-q').addEventListener('input', e => draw(e.target.value));
 draw('');
});
})();
