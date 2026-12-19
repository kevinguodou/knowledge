// 模块 01–04 的演示
(() => {
const {$, qa, S, esc, svgSize, watch, safe, range, seg, fmt, pct, clamp, lin, poly, chip} = M;
const yuan = x => x >= 1e8 ? fmt(x / 1e8, 1) + ' 亿元' : x >= 1e4 ? fmt(x / 1e4, 0) + ' 万元' : fmt(x, 0) + ' 元';

// ===== 01 访谈问题诊断 =====
safe('d-mom', () => {
 const Q = [
  ['「你觉得一个能记住你所有事情的 AI 朋友怎么样？」', 0, '这是在推销你的点子。用户多半会客气地说「挺好的」，这句话几乎不含信息。'],
  ['「上一次你深夜想找人聊天，是什么时候？当时你做了什么？」', 1, '问的是过去的具体事件和实际行为。答案能告诉你触发情境和现在的替代方案。'],
  ['「如果每月 30 元，你会订阅吗？」', 0, '对未来付费的预测非常不可靠。想知道付费意愿，要看真实行为：预售、定金、他们现在为类似的东西花了多少钱。'],
  ['「你现在用什么方式排解压力？在上面花了多少时间或钱？」', 1, '揭示当前替代方案和它的成本。用户已经在花钱花时间的地方，才是真实的需求。'],
  ['「你是不是也觉得现在的聊天机器人都不够懂你？」', 0, '诱导性提问：问题里已经预设了答案，用户顺着说「是」很容易。'],
  ['「你上次卸载一个聊天类应用，是因为什么？」', 1, '真实的切换事件，能揭示阻力和选择标准，正是 JTBD 访谈最关心的时刻。'],
  ['「你最希望我们加什么功能？」', 0, '让用户替你设计方案，得到的是功能清单而不是问题。如果用户提到某个功能，接着追问「为什么需要它？上次遇到是什么时候？」'],
  ['「方便的话，能说说你最近一次和 AI 聊得最久的那次，聊了什么吗？」', 1, '围绕最近一次真实使用展开，能看到实际任务和情绪。注意先征得同意，不要求对方展示隐私内容。']
 ];
 let done = 0, ok = 0;
 const render = () => {
  done = ok = 0;
  $('mom').innerHTML = Q.map((q, i) => `<div class="mq" data-i="${i}"><p>${q[0]}</p><div class="row"><button class="b" data-a="1">好问题</button><button class="b" data-a="0">会带偏</button></div><p class="fb"></p></div>`).join('');
  $('mom-done').textContent = `0 / ${Q.length}`; $('mom-ok').textContent = 0;
 };
 $('mom').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const card = b.closest('.mq'); if (card.classList.contains('ans')) return;
  const q = Q[+card.dataset.i], right = +b.dataset.a === q[1];
  card.classList.add('ans', right ? 'right' : 'wrong');
  qa('button', card).forEach(x => { x.disabled = true; if (x === b) x.setAttribute('aria-pressed', 'true'); });
  card.querySelector('.fb').innerHTML = `<b>${right ? '判断正确' : '再想想'}：这是${q[1] ? '好问题' : '会带偏的问题'}。</b>${q[2]}`;
  done++; if (right) ok++;
  $('mom-done').textContent = `${done} / ${Q.length}`; $('mom-ok').textContent = ok;
 });
 $('mom-reset').onclick = render;
 render();
});

// ===== 01 JTBD 构造器 + 证据强度 =====
safe('d-jtbd', () => {
 const P = [
  {when: '深夜一个人加完班、又不想打扰朋友', want: '有人能接住我说的话，还记得我前几天的事', so: '第二天能带着轻松一点的心情上班', type: '情感任务', alt: '刷短视频、给朋友发长语音、通用聊天机器人', pain: '怕打扰别人；通用机器人每次都要重新解释自己'},
  {when: '项目临近交付、需求在群里改了三次', want: '所有人一眼看到最新的决定和负责人', so: '不再因为信息没同步而返工', type: '功能任务', alt: '微信群、共享表格、每天的站会', pain: '消息被刷走；表格没人更新；迁移历史记录很麻烦'},
  {when: '月底发现钱又不知道花到哪儿去了', want: '不费力地看清钱主要流向了哪里', so: '下个月能攒下一笔旅行基金', type: '功能任务', alt: '银行 App 账单、手写记账、干脆不管', pain: '手动记账坚持不了三天；各平台账单分散'}
 ];
 const EV = [['「我会用」「我会付费」的口头表态', 1], ['针对过去具体事件的访谈', 2], ['情境观察中看到的替代行为', 3], ['原型测试中的真实操作', 3], ['历史使用数据：重复使用、留存', 4], ['用户主动推荐给别人', 4], ['真实付费或预付定金', 5]];
 const f = ['when', 'want', 'so', 'alt', 'pain'];
 const out = () => {
  const v = k => esc($('jb-' + k).value.trim() || '……');
  $('jb-out').innerHTML = `当<em>${v('when')}</em>时，我想<em>${v('want')}</em>，以便<em>${v('so')}</em>。<br><span class="small" style="font-family:var(--sans);font-weight:400">${esc($('jb-type').value)} · 现在靠「${v('alt')}」凑合，阻力是「${v('pain')}」。</span>`;
 };
 const load = p => { f.forEach(k => $('jb-' + k).value = p[k]); $('jb-type').value = p.type; out(); };
 f.forEach(k => $('jb-' + k).addEventListener('input', out));
 $('jb-type').addEventListener('change', out);
 seg('jb-pre', d => load(P[+d.p]));
 $('jb-ev').innerHTML = EV.map((e, i) => `<label class="chk"><input type="checkbox" data-i="${i}"> <span>${e[0]} <span class="small">· 权重 ${e[1]}</span></span></label>`).join('');
 const ev = () => {
  const on = qa('#jb-ev input').filter(x => x.checked).map(x => EV[+x.dataset.i][1]);
  const sum = on.reduce((a, b) => a + b, 0), top = Math.max(0, ...on);
  $('jb-meter').style.width = Math.min(100, sum / 14 * 100) + '%';
  const T = ['还没有证据：先去做几场关于过去具体事件的访谈。', '只有口头表态：几乎不能支持投入。人们擅长说客气话，不擅长预测自己。', '有过去事件的访谈：能确认问题真实存在，但还不知道用户会不会为新方案行动。下一步：情境观察或低保真原型。', '看到了真实行为：问题和方案方向都有支持。下一步：用 MVP 检验重复使用。', '有重复使用或主动推荐：需求比较强，可以考虑加大投入，同时验证付费意愿。', '有真实付费：商业价值得到了初步验证。还要看样本量够不够、能不能复制到更多用户。'];
  $('jb-evsay').textContent = T[top];
 };
 $('jb-ev').addEventListener('change', ev);
 load(P[0]); ev();
});

// ===== 01 TAM/SAM/SOM + 五力 =====
safe('d-tam', () => {
 const svg = $('tm-svg');
 let v = {};
 const draw = () => {
  const [w, H] = svgSize(svg, 230);
  svg.innerHTML = '';
  const TAM = v.pop * 1e4 * v.price, SAM = TAM * v.sam / 100, SOM = SAM * v.som / 100;
  const R = Math.max(40, Math.min(H / 2 - 8, (w - 190) / 2)), cx = R + 10, base = H - 6;
  const rs = [R, R * Math.sqrt(v.sam / 100), R * Math.sqrt(v.sam / 100 * v.som / 100)];
  const fills = ['var(--pale)', 'var(--ss)', 'var(--red)'];
  rs.forEach((r, i) => S('circle', {cx, cy: base - r, r: Math.max(r, 1.5), style: `fill:${fills[i]};stroke:var(--ink)`, 'stroke-width': 1}, svg));
  const lab = [['TAM 理论总市场', TAM, '所有潜在用户 × 年客单价'], ['SAM 可服务市场', SAM, '产品形态和渠道够得着的部分'], ['SOM 可获得市场', SOM, '三年内现实能拿下的份额']];
  const lx = cx + R + 18;
  lab.forEach((l, i) => {
   const y = 34 + i * 68;
   S('line', {x1: lx - 10, y1: y - 5, x2: cx + rs[i] * .5, y2: base - rs[i] * (i === 0 ? 1.6 : 1), style: 'stroke:var(--mute)', 'stroke-width': .8}, svg);
   S('text', {x: lx, y: y - 4, 'font-size': 13, 'font-weight': 600, style: 'fill:var(--ink)', text: l[0]}, svg);
   S('text', {x: lx, y: y + 18, 'font-size': 20, 'font-weight': 700, class: 'serif', style: `fill:${i === 2 ? 'var(--red)' : 'var(--ink)'}`, text: yuan(l[1]) + ' / 年'}, svg);
   S('text', {x: lx, y: y + 34, 'font-size': 11.5, style: 'fill:var(--mute)', text: l[2]}, svg);
  });
 };
 const set = () => { v = {pop: +$('tm-pop').value, sam: +$('tm-sam').value, som: +$('tm-som').value, price: +$('tm-price').value}; draw(); };
 range('tm-pop', (x, o) => { o.textContent = x >= 10000 ? fmt(x / 1e4, 1) + ' 亿人' : fmt(x) + ' 万人'; set(); })();
 range('tm-sam', (x, o) => { o.textContent = x + '%'; set(); })();
 range('tm-som', (x, o) => { o.textContent = x + '%'; set(); })();
 range('tm-price', (x, o) => { o.textContent = x + ' 元'; set(); })();
 watch(svg, draw);

 // 五力
 const F = [
  ['现有竞争者', 4, '同类陪伴应用和通用聊天助手都在抢同一批用户。'],
  ['潜在进入者', 4, '大模型能力开放后，做一个可用的聊天应用门槛很低。'],
  ['替代品威胁', 4, '朋友、社交平台、短视频、心理咨询，都在满足相近的任务。'],
  ['供应商议价能力', 4, '模型调用成本受上游模型厂商定价影响，切换供应商也有成本。'],
  ['买方议价能力', 3, '单个用户议价能力弱，但切换成本低，随时可以换一个应用。']
 ];
 $('ff-ctl').innerHTML = F.map((f, i) => `<div class="ctl"><label for="ff-${i}">${f[0]}</label><input type="range" id="ff-${i}" min="1" max="5" step="1" value="${f[1]}"><output for="ff-${i}">${f[1]}</output></div>`).join('');
 const fs = $('ff-svg');
 const ff = () => {
  const vals = F.map((_, i) => +$(`ff-${i}`).value);
  F.forEach((_, i) => document.querySelector(`output[for="ff-${i}"]`).textContent = vals[i]);
  const [w, H] = svgSize(fs, w => Math.min(w, 360) * .7);
  fs.innerHTML = '';
  const cx = w / 2, cy = H / 2 + 6, R = Math.min(w / 2 - 94, H / 2 - 22);
  const pt = (i, r) => [cx + r * Math.sin(i * 2 * Math.PI / 5), cy - r * Math.cos(i * 2 * Math.PI / 5)];
  for (let l = 1; l <= 5; l++) S('polygon', {points: F.map((_, i) => pt(i, R * l / 5)).join(' '), fill: 'none', style: 'stroke:var(--rule)'}, fs);
  S('polygon', {points: vals.map((x, i) => pt(i, R * x / 5)).join(' '), style: 'fill:var(--rs);stroke:var(--red);fill-opacity:.75', 'stroke-width': 2}, fs);
  F.forEach((f, i) => { const [x, y] = pt(i, R + 14); S('text', {x, y: y + 4, 'text-anchor': Math.abs(x - cx) < 5 ? 'middle' : x > cx ? 'start' : 'end', 'font-size': 12, 'font-weight': 600, style: 'fill:var(--ink)', text: f[0]}, fs); });
  const avg = vals.reduce((a, b) => a + b) / 5, mx = Math.max(...vals), top = F.filter((_, i) => vals[i] === mx).map(f => f[0]);
  const lvl = avg >= 3.6 ? '高：行业平均利润空间会被挤压，需要清楚的差异化或成本优势。' : avg >= 2.6 ? '中等：有生存空间，但要盯住最强的那股力。' : '较低：利润空间相对好，但要警惕它吸引新进入者。';
  $('ff-say').innerHTML = `<b>竞争强度 ${avg.toFixed(1)} / 5，${lvl}</b>最强的力：${top.join('、')}。${F[vals.indexOf(mx)][2]}`;
 };
 F.forEach((_, i) => $(`ff-${i}`).addEventListener('input', ff));
 watch(fs, ff); ff();
});

// ===== 02 商业模式画布 =====
safe('d-bmc', () => {
 const B = [
  ['kp', '重要合作伙伴', '谁帮我们做我们不做（或做不好）的事？', '大模型供应商、云服务商、内容安全服务商、应用商店', ['ka', 'kr']],
  ['ka', '关键活动', '要交付价值主张，必须做好哪几件事？', '角色与对话体验设计、记忆系统、内容安全审核、用户增长', ['vp', 'kr']],
  ['kr', '核心资源', '最难被复制的资产是什么？', '经用户同意沉淀的长期记忆、角色内容库、对话调优经验、品牌', ['vp', 'ka']],
  ['vp', '价值主张', '为哪类用户解决什么问题、带来什么收益？', '一个记得你、随时在线、不评判你的聊天对象：比通用助手更懂你，比找朋友更没有负担', ['cs']],
  ['cr', '客户关系', '和用户保持什么样的关系？', '以自助为主；角色的长期陪伴本身就是关系，辅以社区', ['cs', 'vp']],
  ['ch', '渠道', '通过什么触达用户、交付价值？', '应用商店、短视频平台上的内容、用户分享的对话截图', ['cs']],
  ['cs', '客户细分', '为谁创造价值？明确不服务谁？', '18–35 岁、独居或工作压力大的年轻人；不服务未成年人', ['vp', 'ch']],
  ['co', '成本结构', '最大的几项成本是什么？哪些会随用量增长？', '模型推理（随对话量增长的变动成本）、研发人员、获客投放、内容审核', ['ka', 'kr', 'kp', 'rv']],
  ['rv', '收入来源', '用户为什么付钱、怎么付？', '免费基础对话 + 月订阅（更长记忆、语音、更多角色）；不做广告以保护体验', ['vp', 'cs', 'co']]
 ];
 let mode = 'q', sel = 'vp';
 const render = () => {
  const lk = B.find(b => b[0] === sel)[4];
  $('bmc').innerHTML = B.map(b => `<button class="${b[0]}${b[0] === sel ? ' sel' : ''}${lk.includes(b[0]) ? ' lk' : ''}" data-k="${b[0]}"><b>${b[1]}</b><span>${mode === 'q' ? b[2] : b[3]}</span></button>`).join('');
  const b = B.find(x => x[0] === sel);
  $('bmc-say').innerHTML = `<h4>${b[1]}</h4><p>${b[2]}</p><p style="margin-top:6px"><span class="small">示例：</span>${b[3]}</p><p style="margin-top:6px"><span class="small">要和这几块对得上：</span>${b[4].map(k => `<span class="pill">${B.find(x => x[0] === k)[1]}</span>`).join('')}</p>`;
 };
 $('bmc').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sel = b.dataset.k; render(); } });
 seg('bmc-pre', d => { mode = d.p; render(); });
 render();
});

// ===== 02 单位经济 =====
safe('d-unit', () => {
 const svg = $('u-svg');
 let v = {};
 const draw = () => {
  const [w, H] = svgSize(svg, 250);
  svg.innerHTML = '';
  const g = v.arpu * v.gm, c = v.churn, cum = [0];
  for (let m = 1; m <= 36; m++) cum.push(cum[m - 1] + g * Math.pow(1 - c, m - 1));
  const yMax = Math.max(v.cac * 1.35, cum[36] * 1.15, 50);
  const L = 50, R = w - 14, T = 12, Bt = H - 28;
  const x = lin(0, 36, L, R), y = lin(0, yMax, Bt, T);
  for (let i = 0; i <= 4; i++) { const yy = yMax * i / 4; S('line', {x1: L, x2: R, y1: y(yy), y2: y(yy), style: 'stroke:var(--rule)', 'stroke-width': .8}, svg); S('text', {x: L - 6, y: y(yy) + 4, 'text-anchor': 'end', 'font-size': 11, style: 'fill:var(--mute)', text: fmt(yy)}, svg); }
  [0, 6, 12, 18, 24, 30, 36].forEach(m => S('text', {x: x(m), y: Bt + 16, 'text-anchor': 'middle', 'font-size': 11, style: 'fill:var(--mute)', text: m + (m === 36 ? ' 月' : '')}, svg));
  const simple = []; for (let m = 0; m <= 36; m++) { const val = g * m; if (val > yMax) { simple.push([x(yMax / g), y(yMax)]); break; } simple.push([x(m), y(val)]); }
  S('path', {d: poly(simple), fill: 'none', style: 'stroke:var(--mute)', 'stroke-width': 1.5, 'stroke-dasharray': '5 4'}, svg);
  S('line', {x1: L, x2: R, y1: y(v.cac), y2: y(v.cac), style: 'stroke:var(--ink)', 'stroke-width': 1.8}, svg);
  S('text', {x: R, y: y(v.cac) - 6, 'text-anchor': 'end', 'font-size': 12, 'font-weight': 600, style: 'fill:var(--ink)', text: `CAC ${fmt(v.cac)} 元`}, svg);
  S('line', {x1: L, x2: R, y1: y(g / c), y2: y(g / c), style: 'stroke:var(--red)', 'stroke-width': .8, 'stroke-dasharray': '2 3', opacity: g / c < yMax ? 1 : 0}, svg);
  if (g / c < yMax) S('text', {x: L + 4, y: y(g / c) - 5, 'font-size': 11, style: 'fill:var(--red)', text: `LTV 上限 ${fmt(g / c)} 元`}, svg);
  S('path', {d: poly(cum.map((val, m) => [x(m), y(val)])), fill: 'none', style: 'stroke:var(--red)', 'stroke-width': 2.5}, svg);
  const pb = cum.findIndex(val => val >= v.cac);
  if (pb > 0) { S('circle', {cx: x(pb), cy: y(cum[pb]), r: 5, style: 'fill:var(--red)'}, svg); S('text', {x: x(pb), y: y(cum[pb]) + 18, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 600, style: 'fill:var(--red)', text: `第 ${pb} 月回本`}, svg); }
 };
 const calc = () => {
  v = {cac: +$('u-cac').value, arpu: +$('u-arpu').value, gm: +$('u-gm').value / 100, churn: +$('u-churn').value / 100};
  const g = v.arpu * v.gm, ltv = g / v.churn, ratio = ltv / v.cac;
  let pb2 = -1, cum = 0; for (let m = 1; m <= 600; m++) { cum += g * Math.pow(1 - v.churn, m - 1); if (cum >= v.cac) { pb2 = m; break; } }
  $('u-ltv').textContent = fmt(ltv) + ' 元';
  $('u-ratio').textContent = ratio.toFixed(1) + ' 倍';
  $('u-pay').textContent = (v.cac / g).toFixed(1) + ' 月';
  $('u-pay2').textContent = pb2 > 0 ? pb2 + ' 月' : '永不';
  const life = 1 / v.churn;
  let s = ratio < 1 ? '<b>每获得一个用户都在亏钱。</b>规模越大亏得越多，此时加大投放是在放大亏损。先降低 CAC 或提高留存。'
   : ratio < 3 ? '<b>能赚回获客成本，但利润薄。</b>结果对假设很敏感：流失率高几个点就可能转亏。'
   : '<b>单位经济健康。</b>可以考虑加大获客投入，但要先确认留存假设来自真实数据，而不是前几个月的乐观估计。';
  s += ` 平均每个用户留存约 ${life.toFixed(1)} 个月。`;
  if (v.churn >= .04) s += `<span class="small">试试把月流失率从 ${Math.round(v.churn * 100)}% 降到 ${Math.round(v.churn * 50)}%：LTV 会翻倍，这通常比砍获客成本更有杠杆。</span>`;
  $('u-say').innerHTML = s;
  draw();
 };
 range('u-cac', (x, o) => { o.textContent = x + ' 元'; calc(); })();
 range('u-arpu', (x, o) => { o.textContent = x + ' 元'; calc(); })();
 range('u-gm', (x, o) => { o.textContent = x + '%'; calc(); })();
 range('u-churn', (x, o) => { o.textContent = x + '%'; calc(); })();
 watch(svg, draw);
});

// ===== 02 双边冷启动 =====
safe('d-cold', () => {
 const svg = $('cd-svg');
 const KS = 50, KD = 200, SMAX = 1500, DMAX = 8000; // 半饱和常数与上限
 // 临界规模：.25v = .15(1-v) → v = .375 → 对面规模 = 0.6 × 半饱和常数
 const tS = KS * .6, tD = KD * .6;
 let res = null;
 const sim = (s0, d0, sub, wk) => {
  let S0 = s0, D0 = d0; const out = [[S0, D0]];
  for (let t = 1; t <= 52; t++) {
   const vD = S0 / (S0 + KS), vS = D0 / (D0 + KD);
   const dD = D0 * .25 * vD * (1 - D0 / DMAX) - D0 * .15 * (1 - vD) + 1;
   const dS = S0 * .25 * vS * (1 - S0 / SMAX) - S0 * .15 * (1 - vS) + (t <= wk ? sub : 0);
   D0 = Math.max(0, D0 + dD); S0 = Math.max(0, S0 + dS);
   out.push([S0, D0]);
  }
  return out;
 };
 const draw = () => {
  if (!res) return;
  const [w, H] = svgSize(svg, 250);
  svg.innerHTML = '';
  const L = 46, R = w - 12, T = 10, B = H - 26;
  const x = lin(0, 52, L, R), ly = v => Math.log10(Math.max(1, v)), y = lin(0, 4, B, T);
  [1, 10, 100, 1000, 10000].forEach(t => { S('line', {x1: L, x2: R, y1: y(ly(t)), y2: y(ly(t)), style: 'stroke:var(--rule)', 'stroke-width': .8}, svg); S('text', {x: L - 6, y: y(ly(t)) + 4, 'text-anchor': 'end', 'font-size': 11, style: 'fill:var(--mute)', text: fmt(t)}, svg); });
  [0, 13, 26, 39, 52].forEach(t => S('text', {x: x(t), y: B + 16, 'text-anchor': t === 52 ? 'end' : 'middle', 'font-size': 11, style: 'fill:var(--mute)', text: t === 52 ? '52 周' : t}, svg));
  const wk = +$('cd-wk').value, sub = +$('cd-sub').value;
  if (sub > 0) S('rect', {x: x(0), y: T, width: x(wk) - x(0), height: B - T, style: 'fill:var(--ss);opacity:.45'}, svg);
  if (sub > 0) S('text', {x: x(wk) - 4, y: T + 14, 'text-anchor': 'end', 'font-size': 11, style: 'fill:var(--slate)', text: '补贴期'}, svg);
  S('line', {x1: L, x2: R, y1: y(ly(tS)), y2: y(ly(tS)), style: 'stroke:var(--slate)', 'stroke-dasharray': '4 4', 'stroke-width': 1}, svg);
  S('line', {x1: L, x2: R, y1: y(ly(tD)), y2: y(ly(tD)), style: 'stroke:var(--red)', 'stroke-dasharray': '4 4', 'stroke-width': 1}, svg);
  S('text', {x: R - 2, y: y(ly(tS)) + 13, 'text-anchor': 'end', 'font-size': 11, style: 'fill:var(--slate)', text: `供给临界 ≈ ${Math.round(tS)}`}, svg);
  S('text', {x: R - 2, y: y(ly(tD)) - 5, 'text-anchor': 'end', 'font-size': 11, style: 'fill:var(--red)', text: `需求临界 ≈ ${Math.round(tD)}`}, svg);
  S('path', {d: poly(res.map((p, t) => [x(t), y(ly(p[0]))])), fill: 'none', style: 'stroke:var(--slate)', 'stroke-width': 2.5}, svg);
  S('path', {d: poly(res.map((p, t) => [x(t), y(ly(p[1]))])), fill: 'none', style: 'stroke:var(--red)', 'stroke-width': 2.5}, svg);
 };
 const run = () => {
  const s0 = +$('cd-s0').value, d0 = +$('cd-d0').value;
  res = sim(s0, d0, +$('cd-sub').value, +$('cd-wk').value);
  const [s, d] = res[52];
  $('cd-s').textContent = fmt(s); $('cd-d').textContent = fmt(d);
  const st = s > SMAX * .5 && d > DMAX * .3 ? '起飞' : s < 3 || d < 12 ? '熄火' : (s > tS && d > tD) ? '爬坡中' : '僵持';
  $('cd-st').textContent = st;
  draw();
 };
 range('cd-s0', (x, o) => { o.textContent = x + ' 家'; run(); });
 range('cd-d0', (x, o) => { o.textContent = x + ' 人'; run(); });
 range('cd-sub', (x, o) => { o.textContent = x ? `+${x} 家/周` : '不补贴'; run(); });
 range('cd-wk', (x, o) => { o.textContent = x + ' 周'; run(); });
 ['cd-s0', 'cd-d0', 'cd-sub', 'cd-wk'].forEach(id => $(id).dispatchEvent(new Event('input')));
 watch(svg, draw);
});

// ===== 03 RICE + MoSCoW =====
safe('d-rice', () => {
 const F = [
  ['长期记忆', 40, 3, 80, 6, 'M'], ['月订阅付费', 40, 2, 80, 3, 'M'], ['语音通话', 15, 2, 50, 5, 'S'],
  ['消息导出', 5, .5, 100, 1, 'S'], ['角色市场', 25, 1, 50, 4, 'C'], ['深色模式', 30, .25, 100, .5, 'C']
 ];
 const MS = {M: 'Must', S: 'Should', C: 'Could', W: "Won't"};
 $('rc-tbl').innerHTML = `<thead><tr><th>需求</th><th>R</th><th>I</th><th>C</th><th>E</th><th>MoSCoW</th><th style="text-align:right">得分</th></tr></thead><tbody>${F.map((f, i) => `<tr data-i="${i}">
  <td>${f[0]}</td>
  <td><input type="number" min="0" step="1" value="${f[1]}" data-k="1" aria-label="${f[0]} 触达"></td>
  <td><select data-k="2" aria-label="${f[0]} 影响">${[.25, .5, 1, 2, 3].map(x => `<option${x === f[2] ? ' selected' : ''}>${x}</option>`).join('')}</select></td>
  <td><select data-k="3" aria-label="${f[0]} 信心">${[50, 80, 100].map(x => `<option value="${x}"${x === f[3] ? ' selected' : ''}>${x}%</option>`).join('')}</select></td>
  <td><input type="number" min=".5" step=".5" value="${f[4]}" data-k="4" aria-label="${f[0]} 工作量"></td>
  <td><select data-k="5" aria-label="${f[0]} MoSCoW">${Object.entries(MS).map(([k, n]) => `<option value="${k}"${k === f[5] ? ' selected' : ''}>${n}</option>`).join('')}</select></td>
  <td class="sc">—</td></tr>`).join('')}</tbody>`;
 const calc = () => {
  qa('#rc-tbl tbody tr').forEach(tr => { const i = +tr.dataset.i; qa('[data-k]', tr).forEach(el => { const k = +el.dataset.k; F[i][k] = k === 5 ? el.value : Math.max(0, +el.value); }); });
  const sc = F.map(f => f[4] > 0 ? f[1] * f[2] * f[3] / 100 / f[4] : 0);
  qa('#rc-tbl .sc').forEach((td, i) => td.textContent = sc[i].toFixed(1));
  const cap = +$('rc-cap').value;
  // 排期：先 Must，再 Should、Could，组内按 RICE
  const order = F.map((f, i) => i).sort((a, b) => 'MSCW'.indexOf(F[a][5]) - 'MSCW'.indexOf(F[b][5]) || sc[b] - sc[a]);
  let used = 0; const inQ = new Set();
  const mustE = F.filter(f => f[5] === 'M').reduce((a, f) => a + f[4], 0);
  order.forEach(i => { if (F[i][5] === 'W') return; if (used + F[i][4] <= cap) { used += F[i][4]; inQ.add(i); } });
  const mx = Math.max(...sc, .01);
  $('rc-bars').innerHTML = F.map((f, i) => i).sort((a, b) => sc[b] - sc[a]).map(i => `<div class="bar"><span>${F[i][0]}${inQ.has(i) ? ' ✓' : ''}</span><i class="${F[i][5] === 'M' ? 'must' : F[i][5] === 'W' ? 'wont' : ''}" style="width:${sc[i] / mx * 100}%"></i><b>${sc[i].toFixed(1)}</b></div>`).join('') + '<div class="legend"><span><i class="sq" style="background:var(--red)"></i>Must</span><span><i class="sq" style="background:var(--slate)"></i>Should / Could</span><span>✓ 排进本季度</span></div>';
  const s = mustE > cap ? `<b class="red">Must 合计 ${fmt(mustE, 1)} 人月，超过容量 ${cap} 人月。</b>要么把某个 Must 拆小（只做最核心的一段），要么延期，要么加人：这正是讨论 MVP 边界的时刻。`
   : `Must 合计 ${fmt(mustE, 1)} 人月，容量 ${cap} 人月：装得下。剩下的按 Should → Could、组内按 RICE 得分填入，本季度共排 ${inQ.size} 项，用掉 ${fmt(used, 1)} 人月。`;
  const top = sc.indexOf(mx);
  $('rc-say').innerHTML = s + (F[top][5] !== 'M' ? `<br><span class="small">注意「${F[top][0]}」RICE 得分最高却不是 Must：工作量小的需求天然占便宜，打分之外还要看它是否服务当前阶段的目标。</span>` : '');
 };
 $('rc-tbl').addEventListener('input', calc);
 $('rc-tbl').addEventListener('change', calc);
 range('rc-cap', (x, o) => { o.textContent = x + ' 人月'; calc(); })();
});

// ===== 03 NFR + 需求分类 =====
safe('d-nfr', () => {
 const ids = ['nf-scn', 'nf-load', 'nf-pct', 'nf-ms'];
 const miss = {'nf-scn': '操作：不同操作的合理延迟差很多，打开列表和生成回复不能用同一个标准。', 'nf-load': '负载：空载时人人都快，承诺必须说明在多大压力下成立。', 'nf-pct': '分位数：只看平均值会掩盖长尾，1% 的用户等十秒，平均值可能依然好看。', 'nf-ms': '目标值：没有数字就没法判定通过还是失败。'};
 const f = () => {
  const v = ids.map(id => $(id).value), n = v.filter(Boolean).length;
  const ph = (x, t) => x ? esc(x) : `<span style="color:var(--mute);font-weight:400">（${t}）</span>`;
  $('nf-out').innerHTML = `在${ph(v[1], '什么负载')}下，「${ph(v[0], '哪个操作')}」的 ${ph(v[2], '哪个分位数')} 延迟不超过 ${ph(v[3], '多少')}。`;
  $('nf-meter').style.width = n * 25 + '%';
  $('nf-say').innerHTML = n === 4 ? '可以写进验收标准了：它能直接变成压测脚本和监控告警。' : '还缺 ' + ids.filter((id, i) => !v[i]).map(id => miss[id]).join(' ');
 };
 ids.forEach(id => $(id).addEventListener('change', f)); f();
 const Q = [
  ['用户可以删除任意一条记忆。', 0, '描述系统要提供的行为或能力。'],
  ['回复首字延迟 P95 不超过 800 毫秒。', 1, '描述质量水平（性能），而且写成了可测量的形式。'],
  ['免费用户每天最多发送 50 条消息，超出后提示订阅。', 2, '业务规则：来自商业模式的约束，会变化，最好集中管理而不是散落在代码里。'],
  ['所有聊天内容在传输和存储时加密。', 1, '安全方面的非功能需求，影响架构和基础设施。'],
  ['用户可以给角色设置名字和性格描述。', 0, '一项具体能力。'],
  ['未满 18 岁的用户不能使用亲密关系类角色。', 2, '业务规则，同时是合规要求：需要配合年龄验证这一功能需求一起实现。']
 ];
 const K = ['功能需求', '非功能需求', '业务规则'];
 $('nf-quiz').innerHTML = '<h4 style="margin-bottom:4px">这条需求属于哪一类？</h4>' + Q.map((q, i) => `<div class="mq" data-i="${i}"><p>${q[0]}</p><div class="row">${K.map((k, j) => `<button class="b" data-a="${j}">${k}</button>`).join('')}</div><p class="fb"></p></div>`).join('');
 $('nf-quiz').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const c = b.closest('.mq'); if (c.classList.contains('ans')) return;
  const q = Q[+c.dataset.i], ok = +b.dataset.a === q[1];
  c.classList.add('ans', ok ? 'right' : 'wrong');
  qa('button', c).forEach(x => { x.disabled = true; if (x === b) x.setAttribute('aria-pressed', 'true'); });
  c.querySelector('.fb').innerHTML = `<b>${ok ? '对' : '应为「' + K[q[1]] + '」'}。</b>${q[2]}`;
 });
});

// ===== 04 找设置：可用性测试 =====
safe('d-ux', () => {
 const G = [['账号', ['修改昵称', '更换手机号', '修改密码', '注销账号']], ['通知', ['消息提醒', '免打扰时段', '提醒声音', '角色主动问候']], ['隐私与数据', ['导出聊天记录', '清除记忆', '屏蔽名单', '个性化推荐']], ['外观与语言', ['深色模式', '字体大小', '聊天背景', '语言']]];
 const T = [['把所有聊天记录保存成一个文件', '导出聊天记录'], ['晚上 11 点以后不想再收到任何提醒', '免打扰时段'], ['让 AI 忘掉你跟它说过的所有事', '清除记忆'], ['屏幕上的字太小了，想调大一点', '字体大小'], ['不想每天早上收到角色发来的早安', '角色主动问候'], ['换了新号码，想用新号码登录', '更换手机号'], ['不想让 App 根据聊天内容给我推荐角色', '个性化推荐']];
 const all = G.flatMap(g => g[1]);
 const log = {A: [], B: []};
 let ver = 'A', run = null, lastT = -1, tick = null;
 const stage = $('ux-stage');
 const ready = msg => { stage.innerHTML = `<div class="ux-ready">${msg || '点右边的「开始任务」。<br>计时从题目出现开始，找到正确选项时停止。'}</div>`; };
 const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
 const start = () => {
  let k; do { k = Math.floor(Math.random() * T.length); } while (k === lastT && T.length > 1);
  lastT = k;
  run = {t0: performance.now(), miss: 0, task: T[k]};
  const body = ver === 'A'
   ? `<div class="ux-flat">${shuffle(all).map(x => `<button data-x="${x}">${x}</button>`).join('')}</div>`
   : `<div class="ux-grp">${G.map(g => `<section><h5>${g[0]}</h5><div class="ux-menu">${g[1].map(x => `<button data-x="${x}">${x}</button>`).join('')}</div></section>`).join('')}</div>`;
  stage.innerHTML = `<div class="ux-task"><span>任务：<b>${T[k][0]}</b></span><span class="mono" id="ux-clock">0.0 秒</span></div>${body}`;
  clearInterval(tick); tick = setInterval(() => { const c = $('ux-clock'); if (c && run) c.textContent = ((performance.now() - run.t0) / 1000).toFixed(1) + ' 秒'; }, 100);
  $('ux-start').textContent = '换一题';
 };
 stage.addEventListener('click', e => {
  const b = e.target.closest('button[data-x]'); if (!b || !run) return;
  if (b.dataset.x !== run.task[1]) { run.miss++; b.classList.add('miss'); return; }
  const t = (performance.now() - run.t0) / 1000;
  log[ver].push({t, miss: run.miss});
  clearInterval(tick);
  ready(`<div><b style="font-size:22px;font-family:var(--serif);color:var(--ink)">${t.toFixed(1)} 秒</b>，点错 ${run.miss} 次。<br>正确位置：${ver === 'B' ? G.find(g => g[1].includes(run.task[1]))[0] + ' → ' : ''}${run.task[1]}</div>`);
  run = null; $('ux-start').textContent = '下一题';
  stats();
 });
 const stats = () => {
  const row = (k, n) => { const L = log[k]; if (!L.length) return `<tr><td>${n}</td><td>0</td><td>—</td><td>—</td><td>—</td></tr>`; const avg = L.reduce((a, x) => a + x.t, 0) / L.length, ms = L.reduce((a, x) => a + x.miss, 0) / L.length, first = L.filter(x => !x.miss).length / L.length; return `<tr><td>${n}</td><td>${L.length}</td><td>${avg.toFixed(1)} 秒</td><td>${ms.toFixed(1)} 次</td><td>${Math.round(first * 100)}%</td></tr>`; };
  $('ux-log').innerHTML = row('A', 'A 平铺') + row('B', 'B 分组');
  const a = log.A, b = log.B;
  if (a.length >= 2 && b.length >= 2) {
   const ta = a.reduce((s, x) => s + x.t, 0) / a.length, tb = b.reduce((s, x) => s + x.t, 0) / b.length;
   $('ux-say').innerHTML = tb < ta ? `<b>B 版平均快 ${Math.round((1 - tb / ta) * 100)}%。</b>分组让你先判断「这件事属于哪一类」，再在 4 个选项里找；A 版每次都要扫完 16 个。B 版位置固定，第二次起还能靠记忆。` : `<b>这次 A 版不比 B 版慢。</b>样本太少时运气影响很大；真实的可用性测试会找 5 名以上代表性用户，各完成同一组任务。也可能是你已经背下了选项。`;
  } else $('ux-say').textContent = '两个版本各做至少 2 次后，这里会给出比较。';
 };
 seg('ux-ver', d => { ver = d.v; run = null; clearInterval(tick); ready(); $('ux-start').textContent = '开始任务'; });
 $('ux-start').onclick = start;
 ready(); stats();
});

// ===== 04 用户旅程 =====
safe('d-journey', () => {
 const J = [
  ['发现', 1, '短视频里看到别人晒的对话截图', '「真有这么懂人吗？」', '不确定是否靠谱，担心隐私', '落地页讲清数据怎样使用、能否删除', '商店页面、宣传素材', '投放与素材实验', '投放与归因平台'],
  ['下载注册', -.6, '应用商店、注册页', '「还要填这么多？」', '注册步骤多，权限弹窗一个接一个', '先聊后注册，用到时再申请权限', '注册流程', '账号校验与风控', '账号服务、短信服务'],
  ['首次对话', -1.6, '第一次和角色聊天', '「它说的话好空泛。」', '还没有记忆可用，回复千篇一律', '引导用户先说几件近况，让第一轮对话就能用上', '新手引导、开场白', '角色设定、首轮记忆写入', '对话服务、记忆服务、模型'],
  ['第一周', 1.6, '每天的对话、角色主动问候', '「它居然记得我说的考试！」', '问候太频繁会打扰', '让用户自己调节问候频率和时段', '问候通知', '记忆检索与引用', '记忆服务、通知服务'],
  ['付费决策', -.8, '免费额度用完的提示', '「聊得正起劲，被打断了。」', '打断发生在情绪高点', '在对话自然结束时提示，说清订阅多得到什么', '订阅页', '额度计算、计费', '计费服务、支付渠道'],
  ['第一个月', .9, '每日对话、记忆回顾', '「已经成了睡前的习惯。」或者「新鲜感过了。」', '话题开始重复，新鲜感下降', '记忆回顾（「一个月前你说过……」）、新话题引导', '记忆回顾卡片', '留存分析、召回策略', '数据分析平台']
 ];
 const svg = $('jr-svg');
 let sel = 2;
 const draw = () => {
  const bp = $('jr-bp').checked;
  const [w, H] = svgSize(svg, bp ? 330 : 210);
  svg.innerHTML = '';
  const L = bp ? 100 : 70, R = w - 60, n = J.length, x = i => L + (R - L) * i / (n - 1), y = lin(-2, 2, 160, 40);
  S('line', {x1: L - 30, x2: R + 20, y1: y(0), y2: y(0), style: 'stroke:var(--rule)', 'stroke-dasharray': '3 4'}, svg);
  S('text', {x: 6, y: y(1.6) + 4, 'font-size': 12, style: 'fill:var(--mute)', text: '满意 ↑'}, svg);
  S('text', {x: 6, y: y(-1.6) + 4, 'font-size': 12, style: 'fill:var(--mute)', text: '受挫 ↓'}, svg);
  const pts = J.map((j, i) => [x(i), y(j[1])]), qc = Math.max(4, Math.floor(((R - L) / (n - 1) - 12) / 11.5));
  let d = `M${pts[0]}`; for (let i = 1; i < n; i++) { const mx = (pts[i - 1][0] + pts[i][0]) / 2; d += `C${mx},${pts[i - 1][1]} ${mx},${pts[i][1]} ${pts[i]}`; }
  S('path', {d, fill: 'none', style: 'stroke:var(--ink)', 'stroke-width': 2.2}, svg);
  J.forEach((j, i) => {
   const g = S('g', {tabindex: 0, role: 'button', 'aria-label': j[0], style: 'cursor:pointer'}, svg);
   S('rect', {x: x(i) - 44, y: 0, width: 88, height: bp ? H : 200, style: `fill:${i === sel ? 'var(--pale)' : 'transparent'}`}, g);
   S('circle', {cx: pts[i][0], cy: pts[i][1], r: i === sel ? 9 : 7, style: `fill:${j[1] < 0 ? 'var(--red)' : 'var(--green)'};stroke:var(--bg)`, 'stroke-width': 2}, g);
   S('text', {x: x(i), y: 22, 'text-anchor': 'middle', 'font-size': 13.5, 'font-weight': 700, style: 'fill:var(--ink)', text: j[0]}, g);
   S('text', {x: x(i), y: 194, 'text-anchor': 'middle', 'font-size': 11.5, style: 'fill:var(--mute)', text: j[3].length > qc ? j[3].slice(0, qc - 1) + '…' : j[3]}, g);
   g.addEventListener('click', () => { sel = i; draw(); say(); });
   g.addEventListener('keydown', e => { if (e.key === 'Enter') { sel = i; draw(); say(); } });
  });
  if (bp) {
   const lanes = [['前台动作', 6], ['后台流程', 7], ['支撑系统', 8]];
   S('line', {x1: 0, x2: w, y1: 212, y2: 212, style: 'stroke:var(--ink)', 'stroke-width': 1.2}, svg);
   S('text', {x: 6, y: 208, 'font-size': 11, style: 'fill:var(--mute)', text: '↑ 看得见　可见线　看不见 ↓'}, svg);
   lanes.forEach(([n2, k], li) => {
    const yy = 236 + li * 32;
    S('text', {x: 6, y: yy + 4, 'font-size': 11.5, 'font-weight': 600, style: 'fill:var(--slate)', text: n2}, svg);
    const rw = Math.min(100, (R - L) / (n - 1) - 8), mc = Math.max(3, Math.floor((rw - 10) / 11));
    J.forEach((j, i) => { const t = j[k].length > mc ? j[k].slice(0, mc - 1) + '…' : j[k]; S('rect', {x: x(i) - rw / 2, y: yy - 12, width: rw, height: 24, style: `fill:${i === sel ? 'var(--ss)' : 'var(--card)'};stroke:var(--rule)`}, svg); S('text', {x: x(i), y: yy + 4, 'text-anchor': 'middle', 'font-size': 11, style: 'fill:var(--ink)', text: t}, svg); });
   });
  }
 };
 const say = () => { const j = J[sel]; $('jr-say').innerHTML = `<div><h5>阶段</h5><b>${j[0]}</b><br>${j[3]}</div><div><h5>触点</h5>${j[2]}</div><div><h5>痛点</h5>${j[4]}</div><div><h5>机会</h5>${j[5]}</div>` + ($('jr-bp').checked ? `<div><h5>蓝图：后台与系统</h5>${j[7]}；${j[8]}</div>` : ''); };
 $('jr-bp').addEventListener('change', () => { draw(); say(); });
 watch(svg, draw); draw(); say();
});
})();
