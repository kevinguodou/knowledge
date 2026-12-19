// 模块 05–08 的演示
(() => {
const {$, qa, S, esc, svgSize, watch, safe, range, seg, fmt, pct, clamp, lin, poly, chip, RM, gauss, ncdf, nq} = M;
const put = (mid, html) => $('dm-' + mid).insertAdjacentHTML('beforeend', html);
const onVis = (el, f) => new IntersectionObserver(es => es.forEach(e => f(e.isIntersecting)), {threshold: 0}).observe(el);
const sum = a => a.reduce((x, y) => x + y, 0);
const seeded = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const yuan = (x, d = 2) => Number.isFinite(x) ? '¥' + x.toFixed(d) : '—';

// 坐标轴：X、Y 是比例尺函数
const axes = (g, {x0, x1, y0, y1, X, Y, xt, yt, xf = v => v, yf = v => v, xl, yl}) => {
 yt.forEach(v => {
  S('line', {x1: X(x0), x2: X(x1), y1: Y(v), y2: Y(v), class: 'm06-grid'}, g);
  S('text', {x: X(x0) - 6, y: Y(v) + 4, 'text-anchor': 'end', class: 'm06-tk', text: yf(v)}, g);
 });
 S('line', {x1: X(x0), x2: X(x1), y1: Y(y0), y2: Y(y0), class: 'm06-ax'}, g);
 xt.forEach(v => {
  S('line', {x1: X(v), x2: X(v), y1: Y(y0), y2: Y(y0) + 4, class: 'm06-ax'}, g);
  S('text', {x: X(v), y: Y(y0) + 16, 'text-anchor': 'middle', class: 'm06-tk', text: xf(v)}, g);
 });
 if (xl) S('text', {x: X(x1), y: Y(y0) + 31, 'text-anchor': 'end', class: 'm06-tk', text: xl}, g);
 if (yl) S('text', {x: X(x0) - 30, y: Y(y1) - 10, 'text-anchor': 'start', class: 'm06-tk', text: yl}, g);
};

// 本文件新增的术语（只补没有的）
const T = {
 hitstop: ['命中停顿（Hitstop）', '命中的一瞬间让画面停住几十毫秒，再继续。时间极短，却会让打击显得「有分量」。'],
 latency: ['输入延迟', '从手指按下到画面出现反应之间的时间。延迟越长，操作越「发木」，玩家越容易怀疑自己没点中。'],
 contrast: ['对比度（WCAG）', '文字与背景亮度之比。WCAG 建议：正文至少 4.5:1，大号文字至少 3:1，更高标准为 7:1。'],
 cvd: ['色觉异常', '对某些颜色（最常见的是红和绿）分辨困难。游戏不要只靠颜色区分元素，要加形状、图案或文字。'],
 dt: ['时间步长（Δt）', '两次更新之间经过的时间。按 Δt 推进游戏世界，帧率高低就不会改变游戏速度。'],
 fixedstep: ['固定时间步长', '每次更新都用同样的 Δt（如 1/60 秒），用累加器补足实际经过的时间。物理和判定更稳定、可复现。'],
 fsm: ['状态机（FSM）', '把游戏划分成有限个状态（加载、菜单、游戏中、暂停、结算…），只允许定义好的事件触发状态切换。'],
 ci: ['95% 置信区间', '根据样本估计出的一个范围。反复做同样的实验，约 95% 的区间会包含真实值。区间跨过 0，就说明差异可能只是噪声。'],
 pval: ['p 值', '假设两组真实没有差异时，观察到当前这么大（或更大）差异的概率。通常小于 0.05 才称为「显著」。'],
 power: ['统计功效', '真实差异存在时，实验能把它检测出来的概率。样本越小、差异越小，功效越低。'],
 ecpm: ['eCPM', '每千次广告展示的收入。广告收入 ≈ 展示次数 ÷ 1000 × eCPM。'],
 rewarded: ['激励视频广告', '玩家自愿观看、看完获得奖励（复活、道具、加倍）的广告。比强制插屏更少打断体验。'],
 interstitial: ['插屏广告', '在关卡之间或界面切换时强制弹出的全屏广告。展示多，但容易打断节奏、伤害留存。']
};
for (const k in T) if (!D.TERMS[k]) D.TERMS[k] = T[k];

// =====================================================================
// 05-1 Game Feel 实验室
// =====================================================================
safe('d-m05-juice', () => {
 put('m05', `<article class="demo" id="d-m05-juice">
  <div class="dh"><h3>Game Feel 实验室：规则一样，手感两样</h3><div class="tags"><span class="tag">5.3 Game Feel</span><span class="tag">5.1 交互响应时间</span><span class="tag">5.5 声音反馈</span></div></div>
  <p class="how">点「开始」后的 20 秒里，圆点会在场地里随机冒出来，看到就点（点空不扣分）。规则、时长、计分都不变，只改右边的「手感」开关。建议先玩一局「木头版」，再玩一局「多汁版」，比较两局的感受和成绩。</p>
  <div class="dg">
   <div class="stage m05-juice-stage">
    <div class="m05-juice-field" id="m05-juice-field" aria-label="点击小游戏场地">
     <div class="m05-juice-hud"><span id="m05-juice-time">剩余 20.0 秒</span><span id="m05-juice-score">命中 0</span></div>
     <div class="m05-juice-over" id="m05-juice-over"><p id="m05-juice-msg">当前是「木头版」：<span class="t" data-k="latency">输入延迟</span> 200 ms，没有任何反馈特效。</p><button class="b p" id="m05-juice-go">开始</button></div>
    </div>
   </div>
   <div class="side">
    <div class="row"><span class="small">预设：</span><button class="b sm" id="m05-juice-wood" aria-pressed="true">木头版</button><button class="b sm" id="m05-juice-juicy" aria-pressed="false">多汁版（含音效）</button></div>
    <div><p class="m05-lbl">输入延迟</p><div class="seg" id="m05-juice-lag"><button class="b sm" data-v="0" aria-pressed="false">0 ms</button><button class="b sm" data-v="80" aria-pressed="false">80 ms</button><button class="b sm" data-v="200" aria-pressed="true">200 ms</button></div></div>
    <div class="m05-opts" id="m05-juice-opts">
     <label class="m05-chk"><input type="checkbox" data-o="pop"> 缩放回弹</label>
     <label class="m05-chk"><input type="checkbox" data-o="part"> 粒子</label>
     <label class="m05-chk"><input type="checkbox" data-o="shake"> 屏幕震动</label>
     <label class="m05-chk"><input type="checkbox" data-o="float"> 飘字与连击</label>
     <label class="m05-chk"><input type="checkbox" data-o="stop"> <span class="t" data-k="hitstop">命中停顿</span></label>
     <label class="m05-chk"><input type="checkbox" data-o="snd"> 音效</label>
    </div>
    <div class="ro"><div class="k"><b id="m05-juice-hits">0</b><span>命中</span></div><div class="k"><b id="m05-juice-miss">0 / 0</b><span>漏掉 / 点空</span></div><div class="k"><b id="m05-juice-rt">—</b><span>平均反应时间</span></div></div>
    <table class="tbl m05-juice-log"><thead><tr><th>局</th><th>手感设置</th><th>命中</th><th>平均反应</th></tr></thead><tbody id="m05-juice-log"><tr><td colspan="4" class="small" style="font-weight:400">还没有记录</td></tr></tbody></table>
    ${RM() ? '<p class="small" style="margin:0">你的系统开启了「减少动态效果」，回弹、粒子和震动会被跳过，其余开关照常生效。</p>' : ''}
   </div>
  </div>
  <p class="note" style="margin-top:14px"><b>这说明</b>两局的规则、目标数量和时长完全一样，差别只在操作延迟、动画响应、碰撞反馈、视觉震动和音效。在 200 ms 延迟下，点下去要等一下才有反应，你很可能会下意识再点一次，怀疑自己没点中；打开回弹、粒子和声音后，同样的操作会显得干脆、有分量。手感是规则之外的另一半体验，也是最容易被低估的部分（5.3）。</p>
 </article>`);

 const field = $('m05-juice-field'), over = $('m05-juice-over');
 const LIFE = 1.15, R = 24, DUR = 20;
 const opt = {lag: 200, pop: false, part: false, shake: false, float: false, stop: false, snd: false};
 const FX = ['pop', 'part', 'shake', 'float', 'stop', 'snd'];
 let run = false, visible = true, raf = 0, last = 0, gameT = 0, tLeft = DUR, nextAt = 0, freeze = 0, tgt = null;
 let hits = 0, shown = 0, miss = 0, empty = 0, combo = 0, rts = [], round = 0, ac = null;
 const log = [];

 const ensureAudio = () => {
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (C) ac = new C(); }
  if (ac && ac.state === 'suspended') ac.resume();
 };
 const beep = c => {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = 'triangle'; o.frequency.value = 520 * Math.pow(2, Math.min(c, 12) / 12);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.14);
 };
 const isWood = () => opt.lag === 200 && FX.every(k => !opt[k]);
 const isJuicy = () => opt.lag === 0 && FX.every(k => opt[k]);
 const label = () => {
  if (isWood()) return '木头版';
  if (isJuicy()) return '多汁版';
  const on = [['pop', '回弹'], ['part', '粒子'], ['shake', '震动'], ['float', '飘字'], ['stop', '停顿'], ['snd', '音效']].filter(x => opt[x[0]]).map(x => x[1]);
  return `延迟 ${opt.lag} ms${on.length ? ' · ' + on.join('、') : ' · 无特效'}`;
 };
 const syncUI = () => {
  qa('#m05-juice-lag button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === opt.lag));
  qa('#m05-juice-opts input').forEach(i => i.checked = opt[i.dataset.o]);
  $('m05-juice-wood').setAttribute('aria-pressed', isWood());
  $('m05-juice-juicy').setAttribute('aria-pressed', isJuicy());
  if (!run && !round) $('m05-juice-msg').innerHTML = `当前设置：<b>${esc(label())}</b>${isWood() ? '：输入延迟 200 ms，没有任何反馈特效。' : '。'}`;
 };
 const stats = () => {
  $('m05-juice-hits').textContent = shown;
  $('m05-juice-miss').textContent = `${miss} / ${empty}`;
  $('m05-juice-rt').textContent = rts.length ? fmt(sum(rts) / rts.length) + ' ms' : '—';
  $('m05-juice-score').textContent = `命中 ${shown}`;
 };
 const hud = () => { $('m05-juice-time').textContent = `剩余 ${Math.max(0, tLeft).toFixed(1)} 秒`; };

 const floatTxt = (x, y, s) => {
  const el = document.createElement('div');
  el.className = 'm05-juice-fl'; el.textContent = s;
  el.style.left = x + 'px'; el.style.top = y + 'px';
  field.appendChild(el); setTimeout(() => el.remove(), 760);
 };
 const particles = (x, y) => {
  for (let i = 0; i < 12; i++) {
   const p = document.createElement('i');
   p.className = 'm05-juice-pt';
   const a = Math.random() * Math.PI * 2, d = 34 + Math.random() * 44;
   p.style.left = x + 'px'; p.style.top = y + 'px';
   p.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
   p.style.setProperty('--dy', (Math.sin(a) * d).toFixed(1) + 'px');
   field.appendChild(p); setTimeout(() => p.remove(), 520);
  }
 };
 const shake = () => { field.classList.remove('m05-juice-shake'); void field.offsetWidth; field.classList.add('m05-juice-shake'); };

 const spawn = () => {
  const w = field.clientWidth, h = field.clientHeight;
  const x = R + 8 + Math.random() * Math.max(1, w - 2 * R - 16);
  const y = 36 + R + 6 + Math.random() * Math.max(1, h - 2 * R - 52);
  const el = document.createElement('div');
  el.className = 'm05-juice-tgt' + (opt.pop && !RM() ? ' m05-juice-in' : '');
  el.style.left = (x - R) + 'px'; el.style.top = (y - R) + 'px';
  field.appendChild(el);
  tgt = {el, x, y, born: gameT, bornReal: performance.now(), claimed: false};
 };
 const clearTgt = g => { if (tgt === g) { tgt = null; nextAt = gameT + 0.25 + Math.random() * 0.4; } };
 const expire = () => {
  const g = tgt; miss++; combo = 0;
  if (opt.pop && !RM()) { g.el.classList.add('m05-juice-gone'); setTimeout(() => g.el.remove(), 210); } else g.el.remove();
  clearTgt(g); stats();
 };
 const hitFx = g => {
  if (!g.el.isConnected) return;
  const fx = () => {
   shown++;
   if (opt.pop && !RM()) { g.el.classList.remove('m05-juice-flash'); g.el.classList.add('m05-juice-pop'); setTimeout(() => g.el.remove(), 270); } else g.el.remove();
   if (opt.part && !RM()) particles(g.x, g.y);
   if (opt.shake && !RM()) shake();
   if (opt.float) floatTxt(g.x, g.y - 34, g.combo >= 3 ? `连击 ×${g.combo}` : '+1');
   if (opt.snd) beep(g.combo);
   clearTgt(g); stats();
  };
  if (opt.stop) { g.el.classList.add('m05-juice-flash'); freeze = performance.now() + 85; setTimeout(fx, 85); } else fx();
 };

 const loop = now => {
  raf = 0;
  if (!run) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (visible && now >= freeze) {
   gameT += dt; tLeft -= dt;
   if (tgt && !tgt.claimed && gameT - tgt.born > LIFE) expire();
   if (!tgt && gameT >= nextAt && tLeft > 0.4) spawn();
   if (tLeft <= 0) { hud(); end(); return; }
  }
  hud();
  raf = requestAnimationFrame(loop);
 };
 const start = () => {
  qa('.m05-juice-tgt, .m05-juice-pt, .m05-juice-fl', field).forEach(x => x.remove());
  run = true; tLeft = DUR; gameT = 0; nextAt = 0.5; tgt = null; freeze = 0;
  hits = shown = miss = empty = combo = 0; rts = [];
  over.hidden = true;
  if (opt.snd) ensureAudio();
  last = performance.now(); stats(); hud();
  if (!raf) raf = requestAnimationFrame(loop);
 };
 const end = () => {
  run = false;
  if (tgt && tgt.el) tgt.el.remove();
  tgt = null; round++;
  const avg = rts.length ? sum(rts) / rts.length : NaN;
  log.unshift({round, label: label(), hits, avg});
  $('m05-juice-log').innerHTML = log.slice(0, 6).map(r => `<tr><td>${r.round}</td><td style="font-weight:400">${esc(r.label)}</td><td>${r.hits}</td><td>${Number.isFinite(r.avg) ? fmt(r.avg) + ' ms' : '—'}</td></tr>`).join('');
  $('m05-juice-msg').innerHTML = `本局（${esc(label())}）命中 <b>${hits}</b>，漏掉 ${miss}，点空 ${empty}。<br>换一种手感再玩一局，感受有什么不同？`;
  $('m05-juice-go').textContent = '再玩一局';
  over.hidden = false;
  stats();
 };

 field.addEventListener('pointerdown', e => {
  if (!run) return;
  const t = e.target.closest('.m05-juice-tgt');
  if (t && tgt && t === tgt.el && !tgt.claimed) {
   e.preventDefault();
   const g = tgt;
   g.claimed = true; hits++; combo++; g.combo = combo;
   rts.push(performance.now() - g.bornReal);
   if (opt.lag) setTimeout(() => hitFx(g), opt.lag); else hitFx(g);
  } else if (!t && !e.target.closest('.m05-juice-over')) {
   empty++; combo = 0; stats();
  }
 });
 $('m05-juice-go').addEventListener('click', start);
 $('m05-juice-lag').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; opt.lag = +b.dataset.v; syncUI(); });
 $('m05-juice-opts').addEventListener('change', e => {
  const i = e.target; if (!i.dataset.o) return;
  opt[i.dataset.o] = i.checked;
  if (i.dataset.o === 'snd' && i.checked) ensureAudio();
  syncUI();
 });
 $('m05-juice-wood').addEventListener('click', () => { opt.lag = 200; FX.forEach(k => opt[k] = false); syncUI(); });
 $('m05-juice-juicy').addEventListener('click', () => { opt.lag = 0; FX.forEach(k => opt[k] = true); ensureAudio(); syncUI(); });
 onVis(field, v => { visible = v; if (v && run) last = performance.now(); });
 syncUI(); stats();
});

// =====================================================================
// 05-2 第一分钟：三页规则说明 vs 边玩边学
// =====================================================================
safe('d-m05-ftue', () => {
 const FL = [
  {k: 'a', name: 'A · 先读三页规则', steps: [
   {t: '启动加载', d: 3, keep: .95, s: 'load', c: 'load'},
   {t: '规则说明 1/3', d: 8, keep: .88, s: 'text', c: 'txt', p: '目标：转动镜子，把光引到每一座灯塔。'},
   {t: '规则说明 2/3', d: 8, keep: .90, s: 'text', c: 'txt', p: '镜子有两种角度，传送门会改变光的出口……'},
   {t: '规则说明 3/3', d: 8, keep: .91, s: 'text', c: 'txt', p: '步数越少，星级越高。遇到暗礁时……'},
   {t: '第一次操作', d: 5, keep: .92, s: 'play', c: 'play', p: '刚才的规则还记得几条？'},
   {t: '第一次成功', d: 2, keep: 1, s: 'win', c: 'win', win: true}
  ]},
  {k: 'b', name: 'B · 边玩边学', steps: [
   {t: '启动加载', d: 3, keep: .95, s: 'load', c: 'load'},
   {t: '手势提示', d: 2, keep: .98, s: 'hint', c: 'play', p: '跟着手指拖一下镜子'},
   {t: '第一次操作', d: 2, keep: .97, s: 'play', c: 'play', p: '光线转向了！'},
   {t: '第一次成功', d: 1, keep: 1, s: 'win', c: 'win', win: true},
   {t: '引入第二个机制', d: 10, keep: .97, s: 'new', c: 'play', p: '新东西：传送门'},
   {t: '自主游戏', d: 8, keep: 1, s: 'free', c: 'play', p: '自己摸索下一关'}
  ]}
 ];
 FL.forEach(f => { let t = 0; f.steps.forEach(s => { s.t0 = t; t += s.d; s.t1 = t; }); f.total = t; f.succ = f.steps.find(s => s.win); });
 const MAX = Math.max(...FL.map(f => f.total));
 const reach = (f, upto) => { let r = 1; for (const s of f.steps) { if (s === upto) break; r *= s.keep; } return r; };

 put('m05', `<article class="demo" id="d-m05-ftue">
  <div class="dh"><h3>第一分钟：三页规则说明 vs 边玩边学</h3><div class="tags"><span class="tag">5.2 首次用户体验（FTUE）</span><span class="tag">6.5 A/B 测试的例子</span></div></div>
  <p class="how">同一款虚构的解谜小游戏，两种新手引导。点「播放」让两部手机同时走一遍（时间加速 4 倍），或用「下一步」逐段看。时间轴上红色是读文字的时间，蓝色是动手的时间，绿色是第一次成功。</p>
  <div class="row" style="margin-bottom:12px"><button class="b p" id="m05-ftue-play">播放</button><button class="b" id="m05-ftue-step">下一步</button><button class="b" id="m05-ftue-reset">重置</button><span class="small" id="m05-ftue-clock" style="font-variant-numeric:tabular-nums">第 0 秒</span></div>
  <div class="m05-ftue">
   ${FL.map(f => `<div class="m05-ftue-col">
    <h4>${f.name}</h4>
    <div class="m05-ftue-phone"><div class="m05-ftue-scr" id="m05-ftue-scr-${f.k}"></div></div>
    <div class="m05-ftue-tl" id="m05-ftue-tl-${f.k}">${f.steps.map(s => `<i class="${s.c}" style="width:${(s.d / MAX * 100).toFixed(2)}%" title="${s.t} · ${s.d} 秒"></i>`).join('')}<span class="m05-ftue-mk" id="m05-ftue-mk-${f.k}"></span></div>
    <ul class="m05-ftue-steps" id="m05-ftue-st-${f.k}"></ul>
   </div>`).join('')}
  </div>
  <div class="ro" style="margin-top:14px">
   <div class="k"><b>${FL[0].succ.t1} 秒</b><span>A 到第一次成功</span></div>
   <div class="k ok"><b>${FL[1].succ.t1} 秒</b><span>B 到第一次成功</span></div>
   <div class="k"><b>${pct(reach(FL[0], FL[0].succ), 0)}</b><span>A 还在的玩家（示意）</span></div>
   <div class="k ok"><b>${pct(reach(FL[1], FL[1].succ), 0)}</b><span>B 还在的玩家（示意）</span></div>
  </div>
  <p class="note" style="margin-top:14px"><b>这说明</b>笔记引用的 Apple 官方游戏设计指南建议：新手教学尽量简短、逐步引入，让玩家通过操作学习核心循环，并尽早进入自主游戏。B 并不是没有教学，而是把教学拆开、放进操作里，第二个机制等玩家成功一次之后再引入（5.2）。图里的停留时间和流失比例都是示意；真实差异要用 06 模块的 A/B 实验去验证，笔记里举的正是这个例子。</p>
 </article>`);

 let t = 0, playing = false, raf = 0, last = 0, visible = true;
 const screen = (f, s) => {
  const board = (extra = '', on = [], nw = -1) => `<div class="m05-ftue-board">${Array.from({length: 9}, (_, i) => `<i class="${on.includes(i) ? 'on' : ''}${i === nw ? ' new' : ''}"></i>`).join('')}${extra}</div>`;
  switch (s.s) {
   case 'load': return `<h5>光路小岛</h5><p>加载中…</p><div class="m05-ftue-load"><i style="width:${Math.min(100, (t - s.t0) / s.d * 100).toFixed(0)}%"></i></div>`;
   case 'text': return `<h5>${s.t}</h5><p>${s.p}</p><div class="m05-ftue-lines">${'<i></i>'.repeat(9)}</div><span class="m05-ftue-nextbtn">下一页 ›</span>`;
   case 'hint': return `<h5>第 1 关</h5><p>${s.p}</p>${board(RM() ? '' : '<span class="m05-ftue-finger"></span>', [0])}`;
   case 'play': return `<h5>第 1 关</h5><p>${s.p}</p>${board('', [0, 1])}`;
   case 'win': return `<div class="m05-ftue-win">✓<br>第一次成功！</div><p style="text-align:center">${f.k === 'a' ? '用了 ' + s.t1 + ' 秒' : '只用了 ' + s.t1 + ' 秒'}</p>`;
   case 'new': return `<h5>第 2 关</h5><span class="m05-ftue-bubble">${s.p}</span>${board('', [0, 1, 4], 8)}`;
   case 'free': return `<h5>第 3 关</h5><p>${s.p}</p>${board('', [0, 2, 4, 6], 8)}`;
  }
  return '';
 };
 const draw = () => {
  $('m05-ftue-clock').textContent = `第 ${Math.floor(t)} 秒`;
  FL.forEach(f => {
   const cur = f.steps.find(s => t >= s.t0 && t < s.t1) || f.steps[f.steps.length - 1];
   const scr = $('m05-ftue-scr-' + f.k), html = screen(f, cur);
   if (scr._h !== html) { scr.innerHTML = html; scr._h = html; }
   $('m05-ftue-mk-' + f.k).style.left = (Math.min(t, f.total) / MAX * 100).toFixed(2) + '%';
   let keep = 1;
   $('m05-ftue-st-' + f.k).innerHTML = '<li class="small"><span>环节</span><span>时长</span><span>还在的玩家</span></li>' + f.steps.map(s => {
    const reached = keep;
    keep *= s.keep;
    const cls = t >= s.t1 ? 'done' : (s === cur ? 'cur' : '');
    return `<li class="${cls}"><span>${s.t}</span><span>${s.d} 秒</span><b>${t >= s.t0 ? pct(reached, 0) : '·'}</b></li>`;
   }).join('');
  });
 };
 const tick = now => {
  raf = 0;
  if (!playing) return;
  if (visible) t = Math.min(MAX, t + (now - last) / 1000 * 4);
  last = now; draw();
  if (t >= MAX) { playing = false; $('m05-ftue-play').textContent = '播放'; return; }
  raf = requestAnimationFrame(tick);
 };
 $('m05-ftue-play').addEventListener('click', () => {
  if (playing) { playing = false; $('m05-ftue-play').textContent = '播放'; return; }
  if (t >= MAX) t = 0;
  playing = true; last = performance.now(); $('m05-ftue-play').textContent = '暂停';
  if (!raf) raf = requestAnimationFrame(tick);
 });
 $('m05-ftue-step').addEventListener('click', () => {
  playing = false; $('m05-ftue-play').textContent = '播放';
  const bounds = [...new Set(FL.flatMap(f => f.steps.map(s => s.t1)))].sort((a, b) => a - b);
  const nx = bounds.find(b => b > t + 1e-6);
  t = nx === undefined ? 0 : nx; // 跳到下一段开头；走完一遍后回到起点
  draw();
 });
 $('m05-ftue-reset').addEventListener('click', () => { playing = false; t = 0; $('m05-ftue-play').textContent = '播放'; draw(); });
 onVis($('d-m05-ftue'), v => { visible = v; last = performance.now(); });
 draw();
});

// =====================================================================
// 05-3 无障碍检查
// =====================================================================
safe('d-m05-a11y', () => {
 const VIEW = [
  ['none', '正常'],
  ['p', '红色盲（近似）', '0.152286 1.052583 -0.204868 0 0  0.114503 0.786281 0.099216 0 0  -0.003882 -0.048116 1.051998 0 0  0 0 0 1 0'],
  ['d', '绿色盲（近似）', '0.367322 0.860646 -0.227968 0 0  0.280085 0.672501 0.047413 0 0  -0.011820 0.042940 0.968881 0 0  0 0 0 1 0'],
  ['t', '蓝色盲（近似）', '1.255528 -0.076749 -0.178779 0 0  -0.078411 0.930809 0.147602 0 0  0.004733 0.691367 0.303900 0 0  0 0 0 1 0'],
  ['g', '灰度', '0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0']
 ];
 const TILE = [['红', '--m05-t1'], ['绿', '--m05-t2'], ['蓝', '--m05-t3'], ['紫', '--m05-t4'], ['橙', '--m05-t5']];
 put('m05', `<article class="demo m05-a11y" id="d-m05-a11y">
  <div class="dh"><h3>无障碍检查：颜色、对比度和触控区域</h3><div class="tags"><span class="tag">5.6 易用性与无障碍</span><span class="tag">5.4 色彩系统</span><span class="tag">5.1 触控区域</span></div></div>
  <p class="how">左边是一个用五种颜色区分方块的棋盘。切换「用谁的眼睛看」，再打开「加形状符号」。右边检查文字对比度和按钮大小。</p>
  <div class="dg even">
   <div class="side">
    <div class="seg" id="m05-a11y-view">${VIEW.map((v, i) => `<button class="b sm" data-v="${v[0]}" aria-pressed="${i === 0}">${v[1]}</button>`).join('')}</div>
    <label class="m05-chk"><input type="checkbox" id="m05-a11y-sym"> 加形状符号（冗余编码）</label>
    <div class="stage pad m05-a11y-grid"><svg id="m05-a11y-svg" viewBox="0 0 420 240" role="img" aria-label="五种颜色的方块棋盘"></svg></div>
    <p class="note" id="m05-a11y-say"></p>
   </div>
   <div class="side">
    <div>
     <h4 style="margin-bottom:6px">文字<span class="t" data-k="contrast">对比度</span></h4>
     <div class="m05-a11y-cols"><label>文字 <input type="color" id="m05-a11y-fg" value="#ffffff"></label><label>背景 <input type="color" id="m05-a11y-bg" value="#f2c94c"></label></div>
     <div class="row" id="m05-a11y-pre" style="margin:8px 0"><button class="b sm" data-f="#ffffff" data-b="#f2c94c">白字黄按钮</button><button class="b sm" data-f="#a0a0a0" data-b="#ffffff">浅灰提示字</button><button class="b sm" data-f="#1f1f1f" data-b="#f2c94c">深字黄按钮</button></div>
     <div class="m05-a11y-prev" id="m05-a11y-prev">得分 1280<small>点击继续</small></div>
     <p style="margin:8px 0 0;font-size:14.5px"><b id="m05-a11y-ratio" style="font:600 22px var(--serif)">—</b> <span id="m05-a11y-pass"></span></p>
    </div>
    <div>
     <h4 style="margin-bottom:6px">触控区域</h4>
     <div class="ctl"><label for="m05-a11y-size">按钮直径</label><input type="range" id="m05-a11y-size" min="20" max="72" step="2" value="28"><output for="m05-a11y-size"></output></div>
     <div class="seg" id="m05-a11y-pose"><button class="b sm" data-s="4" aria-pressed="true">坐着、双手</button><button class="b sm" data-s="9" aria-pressed="false">走路、单手</button></div>
     <div class="m05-a11y-tap" style="margin-top:8px"><svg id="m05-a11y-tap" viewBox="0 0 300 150" role="img" aria-label="模拟点击落点"></svg></div>
     <p class="small" id="m05-a11y-tapsay" style="margin:4px 0 0"></p>
    </div>
   </div>
  </div>
  <p class="note" style="margin-top:14px"><b>这说明</b>色彩辨识、对比度、触控区域和单手操作，都属于 5.6 易用性与无障碍。不要只靠颜色区分游戏元素：加上形状或图案这种「冗余编码」，<span class="t" data-k="cvd">色觉异常</span>的玩家、在强光下看屏幕的玩家都会受益。滤镜用的是常见的近似矩阵，落点散布是示意模型，只用来感受差异。</p>
 </article>`);

 // 棋盘
 const svg = $('m05-a11y-svg');
 const rnd = seeded(20261218);
 const cells = Array.from({length: 28}, () => Math.floor(rnd() * 5));
 const defs = S('defs', {}, svg);
 VIEW.slice(1).forEach(v => {
  const f = S('filter', {id: 'm05-a11y-f-' + v[0], 'color-interpolation-filters': 'linearRGB'}, defs);
  S('feColorMatrix', {type: 'matrix', values: v[2]}, f);
 });
 const g = S('g', {}, svg);
 const SYM = [
  (x, y) => S('circle', {cx: x, cy: y, r: 9}),
  (x, y) => S('path', {d: `M${x},${y - 11}L${x + 10},${y + 8}L${x - 10},${y + 8}Z`}),
  (x, y) => S('rect', {x: x - 8, y: y - 8, width: 16, height: 16}),
  (x, y) => S('path', {d: `M${x},${y - 11}L${x + 11},${y}L${x},${y + 11}L${x - 11},${y}Z`}),
  (x, y) => S('path', {d: `M${x - 3},${y - 11}h6v8h8v6h-8v8h-6v-8h-8v-6h8Z`})
 ];
 const drawGrid = () => {
  g.innerHTML = '';
  const sym = $('m05-a11y-sym').checked;
  cells.forEach((c, i) => {
   const x = (i % 7) * 60 + 4, y = Math.floor(i / 7) * 60 + 4;
   S('rect', {x, y, width: 52, height: 52, rx: 7, style: `fill:var(${TILE[c][1]})`}, g);
   if (sym) { const e = SYM[c](x + 26, y + 26); e.setAttribute('style', 'fill:var(--m05-sym);opacity:.9'); g.appendChild(e); }
  });
 };
 // 颜色计算：sRGB → 线性 → 模拟 → Lab
 const rgbOf = v => {
  const p = document.createElement('i'); p.style.color = `var(${v})`;
  $('d-m05-a11y').appendChild(p);
  const m = getComputedStyle(p).color.match(/[\d.]+/g).map(Number); p.remove();
  return m.slice(0, 3);
 };
 const toLin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
 const lab = l => {
  const [r, g2, b] = l;
  let X = (0.4124 * r + 0.3576 * g2 + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g2 + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g2 + 0.9505 * b) / 1.08883;
  const f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  X = f(X); Y = f(Y); Z = f(Z);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
 };
 const sim = (l, v) => {
  if (v[0] === 'none') return l;
  const m = v[2].trim().split(/\s+/).map(Number);
  return [0, 1, 2].map(r => clamp(m[r * 5] * l[0] + m[r * 5 + 1] * l[1] + m[r * 5 + 2] * l[2], 0, 1));
 };
 let view = VIEW[0];
 const say = () => {
  const lins = TILE.map(t => rgbOf(t[1]).map(toLin));
  let best = null;
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) {
   const a = lab(sim(lins[i], view)), b = lab(sim(lins[j], view));
   const dE = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
   if (!best || dE < best.d) best = {i, j, d: dE};
  }
  const lvl = best.d < 12 ? '几乎分不清' : best.d < 25 ? '要仔细看才分得清' : '还能分清';
  const sym = $('m05-a11y-sym').checked;
  $('m05-a11y-say').innerHTML = `<b>${view[1]}</b>最难区分的一对：「${TILE[best.i][0]}」和「${TILE[best.j][0]}」，色差 ΔE ≈ ${fmt(best.d)}，${lvl}（阈值为示意）。${best.d < 25 ? (sym ? '加了形状之后，即使颜色看不出差别，也能靠符号区分。' : '试试打开「加形状符号」。') : ''}`;
 };
 svg.style.filter = '';
 seg('m05-a11y-view', d => {
  view = VIEW.find(v => v[0] === d.v);
  g.setAttribute('filter', d.v === 'none' ? '' : `url(#m05-a11y-f-${d.v})`);
  if (d.v === 'none') g.removeAttribute('filter');
  say();
 });
 $('m05-a11y-sym').addEventListener('change', () => { drawGrid(); say(); });
 drawGrid(); say();

 // 对比度
 const hexLin = h => [1, 3, 5].map(i => toLin(parseInt(h.slice(i, i + 2), 16)));
 const lum = l => 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
 const contrast = () => {
  const fg = $('m05-a11y-fg').value, bg = $('m05-a11y-bg').value;
  const a = lum(hexLin(fg)), b = lum(hexLin(bg));
  const r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const p = $('m05-a11y-prev'); p.style.color = fg; p.style.background = bg;
  $('m05-a11y-ratio').textContent = r.toFixed(2) + ' : 1';
  const tag = (ok, s) => `<span class="m05-pass ${ok ? 'y' : 'n'}">${ok ? '✓' : '✗'} ${s}</span>`;
  $('m05-a11y-pass').innerHTML = tag(r >= 3, '大字 3:1') + tag(r >= 4.5, '正文 4.5:1') + tag(r >= 7, '高标准 7:1');
 };
 ['m05-a11y-fg', 'm05-a11y-bg'].forEach(id => $(id).addEventListener('input', contrast));
 $('m05-a11y-pre').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('m05-a11y-fg').value = b.dataset.f; $('m05-a11y-bg').value = b.dataset.b; contrast(); });
 contrast();

 // 触控区域
 let sigma = 4;
 const tap = $('m05-a11y-tap');
 const drawTap = () => {
  const d = +$('m05-a11y-size').value, r = d / 2;
  tap.innerHTML = '';
  const cx = 150, cy = 75;
  S('circle', {cx, cy, r, style: 'fill:var(--ss);stroke:var(--slate);stroke-width:1.5'}, tap);
  S('text', {x: cx, y: cy + 4, 'text-anchor': 'middle', style: 'font-size:11px;fill:var(--ink)', text: '按钮'}, tap);
  let hit = 0;
  for (let i = 0; i < 60; i++) {
   const x = gauss() * sigma * 1.8, y = gauss() * sigma * 1.8; // 1.8：页面像素 ≈ 示意的手指误差放大
   const ok = Math.hypot(x, y) <= r; if (ok) hit++;
   S('circle', {cx: cx + x, cy: cy + y, r: 2.6, style: `fill:${ok ? 'var(--green)' : 'var(--red)'}`}, tap);
  }
  const s = sigma * 1.8, p = 1 - Math.exp(-r * r / (2 * s * s));
  $('m05-a11y-tapsay').innerHTML = `这 60 次点击中 <b>${hit}</b> 次落在按钮上；按这个误差模型，预计点中率约 <b>${pct(p, 0)}</b>（示意）。${p < 0.9 ? '按钮太小时，玩家会觉得「明明点了却没反应」，这和手感差是同一种挫败。' : '按钮够大，走路单手时也比较稳。'}`;
 };
 range('m05-a11y-size', (v, out) => { out.textContent = v + ' px'; drawTap(); })();
 seg('m05-a11y-pose', d => { sigma = +d.s; drawTap(); });
});

// =====================================================================
// 06-1 从创意到规模的漏斗
// =====================================================================
safe('d-m06-funnel', () => {
 const BASE = 100000;
 const ST = [
  {n: '看到创意', v: null, why: '这是起点：玩家在搜索、短视频、推荐入口或好友分享里看到这款游戏。', how: '素材和入口本身就是产品的一部分（8.1、7.4 案例）。'},
  {n: '进入游戏', v: 8, why: '概念吸引力不够：素材没让人一眼看懂「好玩在哪」，或者题材对不上目标人群。', how: '看 CTR 和素材测试，做创意验证、用户兴趣验证（6.6、8.1）。'},
  {n: '首次体验成功', v: 70, why: '用户开始游戏，但没有看懂规则；或者创意吸引了人，实际玩法却不符合预期。', how: '观察式测试，看新手完成率、首局完成率（5.2、6.2）。'},
  {n: '持续游戏', v: 60, why: '玩完第一局，没有「再来一局」的理由：核心循环不够有趣，或者每局没有新的变化。', how: '看平均游戏局数、重试率，回到核心循环设计（2.3、6.3）。'},
  {n: '次日回来', v: 35, why: '用户完成第一次游戏，但没有下一次目标：缺少长期循环、成长和新内容。', how: '看 D1、D7 和 Cohort 留存，检查进度系统（4.1、6.4）。'},
  {n: '分享传播', v: 12, branch: true, why: '用户愿意玩，但游戏结果不值得分享，无法自然传播。', how: '看分享率、邀请转化率，设计值得分享的结果（8.2）。'},
  {n: '产生收入', v: 40, branch: true, why: '有用户量，但收入无法覆盖运营成本。', how: '看 ARPDAU、LTV、付费率，平衡广告与体验（8.3、8.4）。'}
 ];
 put('m06', `<article class="demo" id="d-m06-funnel">
  <div class="dh"><h3>从创意到规模：每一步都可能流失玩家</h3><div class="tags"><span class="tag">6.4 主线四 · 从产品体验到市场成功</span><span class="tag">6.3 游戏数据分析</span></div></div>
  <p class="how">右边每个滑块是「从上一步走到这一步」的比例；最后两项（分享、收入）都以「次日回来」的玩家为基数。点任意一条横条或拖动滑块，看这一步常见的流失原因和验证方法。</p>
  <div class="dg">
   <div class="stage fig m06-funnel"><svg id="m06-funnel-svg" role="img" aria-label="从看到创意到产生收入的漏斗"></svg></div>
   <div class="side">
    <div id="m06-funnel-ctl">${ST.map((s, i) => s.v === null ? '' : `<div class="m06-ctl" data-i="${i}"><label for="m06-funnel-${i}">${s.branch ? '↳ ' : ''}${s.n}</label><input type="range" id="m06-funnel-${i}" min="1" max="100" value="${s.v}"><output for="m06-funnel-${i}"></output></div>`).join('')}</div>
    <div class="ro"><div class="k"><b id="m06-funnel-ret">—</b><span>每 10 万次曝光，次日回来的玩家</span></div><div class="k"><b id="m06-funnel-pay">—</b><span>产生收入的玩家</span></div></div>
    <div class="stp" id="m06-funnel-say" aria-live="polite"></div>
   </div>
  </div>
  <p class="note" style="margin-top:12px"><b>这说明</b>每一步都可能流失，而且各步的原因完全不同：同样是「人少了」，可能是素材不吸引人，也可能是规则看不懂、没有下一次目标。所以每个阶段都需要独立验证。漏斗宽度按对数刻度画（否则后几步细得看不见），数字都是示意。</p>
 </article>`);
 const svg = $('m06-funnel-svg');
 let sel = null;
 const counts = () => {
  const c = [BASE];
  for (let i = 1; i < ST.length; i++) {
   const base = ST[i].branch ? c[4] : c[i - 1];
   c.push(base * ST[i].v / 100);
  }
  return c;
 };
 const leakIdx = c => { let bi = 2, bl = -1; for (let i = 2; i <= 4; i++) { const l = c[i - 1] - c[i]; if (l > bl) { bl = l; bi = i; } } return bi; };
 const draw = () => {
  const c = counts(), leak = leakIdx(c);
  const rowH = 36, [w, H] = svgSize(svg, ST.length * rowH + 16);
  svg.innerHTML = '';
  const lx = Math.min(112, w * 0.3), rx = 64, x0 = lx + 6, x1 = w - rx, mid = (x0 + x1) / 2, maxW = x1 - x0;
  const lo = Math.log10(5), hi = Math.log10(BASE);
  ST.forEach((s, i) => {
   const y = 8 + i * rowH, v = c[i];
   const bw = Math.max(3, (Math.log10(Math.max(v, 5)) - lo) / (hi - lo) * maxW);
   const gg = S('g', {class: 'm06-fb', 'data-i': i, tabindex: 0, role: 'button', 'aria-label': `${s.n}：${fmt(v)} 人`}, svg);
   const col = s.branch ? 'var(--slate)' : i === leak ? 'var(--red)' : 'var(--ink)';
   S('rect', {x: mid - bw / 2, y, width: bw, height: rowH - 10, style: `fill:${col};opacity:${s.branch ? .75 : i === leak ? 1 : .78}`}, gg);
   if (sel === i) S('rect', {x: x0 - 2, y: y - 3, width: maxW + 4, height: rowH - 4, style: 'fill:none;stroke:var(--red);stroke-width:1.5;stroke-dasharray:4 3'}, gg);
   S('text', {x: lx, y: y + rowH / 2 - 1, 'text-anchor': 'end', class: 'm06-lab', text: (s.branch ? '↳ ' : '') + s.n}, gg);
   S('text', {x: w - 4, y: y + rowH / 2 - 1, 'text-anchor': 'end', class: 'm06-lab', text: fmt(v)}, gg);
   if (i > 0) S('text', {x: w - 4, y: y + rowH / 2 + 11, 'text-anchor': 'end', class: 'm06-tk', text: s.v + '%'}, gg);
  });
  $('m06-funnel-ret').textContent = fmt(c[4]);
  $('m06-funnel-pay').textContent = fmt(c[6]);
  const k = sel === null ? leak : sel, s = ST[k];
  const prev = k > 0 ? (s.branch ? c[4] : c[k - 1]) : 0;
  const cnt = k === 0 ? '' : s.branch
   ? `<p>次日回来的 ${fmt(prev)} 人中，${fmt(c[k])} 人走到这一步</p>`
   : `<p>到达 ${fmt(c[k])} 人，这一步流失 <b>${fmt(prev - c[k])}</b> 人</p>`;
  $('m06-funnel-say').innerHTML = `<p class="sn">${sel === null ? '进入游戏之后，流失人数最多的一步' : '第 ' + (k + 1) + ' 步'}${k === leak && sel !== null ? ' · 也是当前流失最多的一步' : ''}</p><h4>${s.n}</h4>${cnt}<p><b>常见原因</b>　${s.why}</p><p style="margin-top:4px"><b>怎样验证</b>　${s.how}</p>`;
  qa('#m06-funnel-ctl .m06-ctl').forEach(r => r.classList.toggle('sel', +r.dataset.i === k));
 };
 ST.forEach((s, i) => { if (s.v !== null) range('m06-funnel-' + i, (v, out) => { s.v = v; out.textContent = v + '%'; sel = i; draw(); }); });
 ST.forEach((s, i) => { const o = document.querySelector(`output[for="m06-funnel-${i}"]`); if (o) o.textContent = s.v + '%'; });
 const pick = e => { const g2 = e.target.closest('.m06-fb'); if (!g2) return; sel = +g2.dataset.i; draw(); };
 svg.addEventListener('click', pick);
 svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
 watch(svg, draw); draw();
});

// =====================================================================
// 06-2 留存曲线与同期群
// =====================================================================
safe('d-m06-ret', () => {
 put('m06', `<article class="demo" id="d-m06-ret">
  <div class="dh"><h3>留存曲线与同期群：新版本到底有没有用</h3><div class="tags"><span class="tag">6.3 用户留存</span><span class="tag">6.4 用户留存分析</span><span class="tag">Cohort</span></div></div>
  <p class="how">上图是两个版本的留存曲线（示意模型：第 t 天留存 = D1 × t<sup>−衰减</sup>）。下图是按「哪一周进来的新玩家」切开的<span class="t" data-k="cohort">同期群</span>表：拖动「新版本上线」，看新版本从哪一周的玩家开始起作用。右下角越靠近现在的同期群，数据越少，所以表格是阶梯形。</p>
  <div class="dg">
   <div class="side">
    <div class="stage fig m06-ret"><svg id="m06-ret-svg" role="img" aria-label="两个版本的留存曲线"></svg></div>
    <div class="stage fig m06-ret"><svg id="m06-ret-hm" class="m06-hm" role="img" aria-label="周同期群留存热力表"></svg></div>
   </div>
   <div class="side">
    <div>
     <p class="m05-lbl" style="color:var(--mute)">旧版本 A</p>
     <div class="ctl"><label for="m06-ret-a1">D1</label><input type="range" id="m06-ret-a1" min="15" max="65" value="38"><output for="m06-ret-a1"></output></div>
     <div class="ctl"><label for="m06-ret-ab">衰减速度</label><input type="range" id="m06-ret-ab" min="0.2" max="1" step="0.02" value="0.62"><output for="m06-ret-ab"></output></div>
     <p class="m05-lbl" style="color:var(--red);margin-top:6px">新版本 B</p>
     <div class="ctl"><label for="m06-ret-b1">D1</label><input type="range" id="m06-ret-b1" min="15" max="65" value="40"><output for="m06-ret-b1"></output></div>
     <div class="ctl"><label for="m06-ret-bb">衰减速度</label><input type="range" id="m06-ret-bb" min="0.2" max="1" step="0.02" value="0.48"><output for="m06-ret-bb"></output></div>
     <div class="ctl" style="margin-top:6px"><label for="m06-ret-ship">新版本上线</label><input type="range" id="m06-ret-ship" min="2" max="8" value="5"><output for="m06-ret-ship"></output></div>
    </div>
    <table class="tbl m06-rt"><thead><tr><th></th><th>D1</th><th>D7</th><th>D30</th></tr></thead><tbody id="m06-ret-tbl"></tbody></table>
    <p class="note" id="m06-ret-say"></p>
   </div>
  </div>
  <p class="small" style="margin-top:10px">GameAnalytics 的文档把 Cohort、Retention 和 Engagement Matrix 作为不同的分析视角：分别看用户群体的长期表现、回访行为，以及功能使用的覆盖范围和频率。</p>
 </article>`);
 const p = {a1: .38, ab: .62, b1: .40, bb: .48, ship: 5};
 const r = (d1, b, t) => d1 * Math.pow(t, -b);
 const svg = $('m06-ret-svg'), hm = $('m06-ret-hm');
 const COLS = [1, 3, 7, 14, 30], WEEKS = 8;
 const noise = (k, j) => { const s = seeded(k * 31 + j * 7 + 3); s(); return (s() - 0.5) * 0.024; };
 const drawCurve = () => {
  const [w, H] = svgSize(svg, 220);
  svg.innerHTML = '';
  const X = lin(1, 30, 46, w - 14), Y = lin(0, 0.7, H - 34, 26);
  axes(svg, {x0: 1, x1: 30, y0: 0, y1: 0.7, X, Y, xt: [1, 7, 14, 21, 30], yt: [0, .2, .4, .6], xf: v => 'D' + v, yf: v => (v * 100) + '%', xl: '天数', yl: '留存率'});
  [['a', 'var(--mute)', '旧版 A'], ['b', 'var(--red)', '新版 B']].forEach(([k, col, nm], li) => {
   const d1 = p[k + '1'], b = p[k + 'b'], ly = 30 + li * 18, lx = w - 84;
   S('line', {x1: lx, x2: lx + 18, y1: ly - 4, y2: ly - 4, style: `stroke:${col};stroke-width:2.4`}, svg);
   S('text', {x: lx + 24, y: ly, style: `font-size:12px;font-weight:600;fill:${col}`, text: nm}, svg);
   const pts = []; for (let t = 1; t <= 30; t += 0.5) pts.push([X(t), Y(r(d1, b, t))]);
   S('path', {d: poly(pts), style: `fill:none;stroke:${col};stroke-width:2.4`}, svg);
   [1, 7, 30].forEach(t => S('circle', {cx: X(t), cy: Y(r(d1, b, t)), r: 3.5, style: `fill:${col}`}, svg));
  });
 };
 const drawHM = () => {
  const [w, H] = svgSize(hm, 26 + WEEKS * 24 + 8);
  hm.innerHTML = '';
  const lx = 92, cw = (w - lx - 6) / COLS.length;
  COLS.forEach((c, j) => S('text', {x: lx + j * cw + cw / 2, y: 16, 'text-anchor': 'middle', class: 'm06-tk', text: 'D' + c}, hm));
  for (let k = 1; k <= WEEKS; k++) {
   const y = 24 + (k - 1) * 24, isB = k >= p.ship;
   S('text', {x: lx - 8, y: y + 16, 'text-anchor': 'end', style: `font-size:12px;fill:${isB ? 'var(--red)' : 'var(--ink)'};font-weight:${isB ? 600 : 400}`, text: `第 ${k} 周新玩家`}, hm);
   const avail = (WEEKS + 1 - k) * 7 - 1;
   COLS.forEach((c, j) => {
    const x = lx + j * cw;
    if (c > avail) { S('rect', {x: x + 1, y: y + 1, width: cw - 2, height: 22, style: 'fill:none;stroke:var(--rule);stroke-dasharray:2 3'}, hm); return; }
    const v = clamp(r(isB ? p.b1 : p.a1, isB ? p.bb : p.ab, c) + noise(k, j), 0.005, 1);
    const op = clamp(v / 0.55, 0.08, 1);
    S('rect', {x: x + 1, y: y + 1, width: cw - 2, height: 22, style: `fill:${isB ? 'var(--red)' : 'var(--slate)'};fill-opacity:${op.toFixed(2)}`}, hm);
    S('text', {x: x + cw / 2, y: y + 16, 'text-anchor': 'middle', style: `fill:${op > 0.55 ? 'var(--bg)' : 'var(--ink)'}`, text: (v * 100).toFixed(1)}, hm);
   });
  }
  const yb = 24 + (p.ship - 1) * 24;
  S('line', {x1: 4, x2: w - 4, y1: yb, y2: yb, style: 'stroke:var(--red);stroke-width:2'}, hm);
 };
 const draw = () => {
  drawCurve(); drawHM();
  const row = (nm, d1, b, col) => `<tr><td style="color:${col}">${nm}</td>${[1, 7, 30].map(t => `<td>${pct(r(d1, b, t))}</td>`).join('')}</tr>`;
  $('m06-ret-tbl').innerHTML = row('旧版 A', p.a1, p.ab, 'var(--ink)') + row('新版 B', p.b1, p.bb, 'var(--red)');
  // 把所有已有 D7 数据的同期群混在一起平均
  let s7 = 0, n7 = 0;
  for (let k = 1; k <= WEEKS; k++) { if ((WEEKS + 1 - k) * 7 - 1 >= 7) { const isB = k >= p.ship; s7 += r(isB ? p.b1 : p.a1, isB ? p.bb : p.ab, 7) + noise(k, 2); n7++; } }
  const dA = r(p.a1, p.ab, 7), dB = r(p.b1, p.bb, 7), mix = s7 / n7;
  const d1diff = p.b1 - p.a1, d30diff = r(p.b1, p.bb, 30) - r(p.a1, p.ab, 30);
  $('m06-ret-say').innerHTML = `<b>读数</b>把所有同期群混在一起平均，D7 ≈ ${pct(mix)}；按版本切开，旧版 ${pct(dA)}、新版 ${pct(dB)}。${Math.abs(d1diff) < 0.04 && d30diff > 0.02 ? '两个版本的 D1 差不多，但新版衰减更慢，差距要到 D7、D30 才显出来：只看 D1 会低估这次改动。' : d1diff > 0 && d30diff < 0 ? '新版 D1 更高、D30 却更低：首日体验变好了，长期价值反而变差，要回头看长期循环。' : '只看总体平均，新旧版本的玩家会混在一起；按同期群切开，才看得出改动从哪一周起作用。'}`;
 };
 range('m06-ret-a1', (v, o) => { p.a1 = v / 100; o.textContent = v + '%'; draw(); })();
 range('m06-ret-ab', (v, o) => { p.ab = v; o.textContent = v.toFixed(2); draw(); })();
 range('m06-ret-b1', (v, o) => { p.b1 = v / 100; o.textContent = v + '%'; draw(); })();
 range('m06-ret-bb', (v, o) => { p.bb = v; o.textContent = v.toFixed(2); draw(); })();
 range('m06-ret-ship', (v, o) => { p.ship = v; o.textContent = '第 ' + v + ' 周'; draw(); })();
 watch(svg, draw);
});

// =====================================================================
// 06-3 A/B 实验模拟
// =====================================================================
safe('d-m06-ab', () => {
 const NS = [50, 100, 200, 300, 500, 800, 1000, 1500, 2000, 3000, 5000];
 put('m06', `<article class="demo" id="d-m06-ab">
  <div class="dh"><h3>A/B 实验模拟：直接开始 vs 先读三页规则</h3><div class="tags"><span class="tag">6.5 A/B 测试与实验方法</span></div></div>
  <p class="how">这是笔记里的实验假设：让玩家首次进入时直接开始操作（A），比先展示三页规则（B）更有利于首次体验。主要指标是首局完成率。先设定两组的「真实」完成率和每组人数，再运行实验。每次运行会画出一条差值的 <span class="t" data-k="ci">95% 置信区间</span>。</p>
  <div class="dg">
   <div class="stage fig m06-ab"><svg id="m06-ab-svg" role="img" aria-label="多次实验的置信区间"></svg></div>
   <div class="side">
    <div>
     <div class="ctl"><label for="m06-ab-pa">A 真实完成率</label><input type="range" id="m06-ab-pa" min="30" max="90" value="72"><output for="m06-ab-pa"></output></div>
     <div class="ctl"><label for="m06-ab-pb">B 真实完成率</label><input type="range" id="m06-ab-pb" min="30" max="90" value="66"><output for="m06-ab-pb"></output></div>
     <div class="ctl"><label for="m06-ab-n">每组人数</label><input type="range" id="m06-ab-n" min="0" max="${NS.length - 1}" value="2"><output for="m06-ab-n"></output></div>
    </div>
    <div class="row"><button class="b p" id="m06-ab-one">运行一次</button><button class="b" id="m06-ab-100">运行 100 次</button><button class="b sm" id="m06-ab-zero">真实无差异</button><button class="b sm" id="m06-ab-clr">清空</button></div>
    <div class="ro"><div class="k"><b id="m06-ab-obs">—</b><span>最近一次：A − B</span></div><div class="k"><b id="m06-ab-p">—</b><span><span class="t" data-k="pval">p 值</span></span></div><div class="k"><b id="m06-ab-sig">—</b><span>显著的次数</span></div></div>
    <p class="note" id="m06-ab-say"></p>
   </div>
  </div>
  <p class="note" style="margin-top:12px"><b>这说明</b>样本小的时候，同样的真实差异有时显著、有时不显著，甚至方向相反；真实差异为 0 时，也会有大约 5% 的实验看起来「显著」。所以实验要先定好假设、主要指标和样本量，再看结果；除了首局完成率，还要看短期留存、退出情况这些辅助指标（6.5）。</p>
 </article>`);
 const svg = $('m06-ab-svg');
 const p = {a: .72, b: .66, n: 200};
 let runs = [];
 const binom = (n, q) => { let x = 0; for (let i = 0; i < n; i++) if (Math.random() < q) x++; return x; };
 const once = () => {
  const xa = binom(p.n, p.a), xb = binom(p.n, p.b), ra = xa / p.n, rb = xb / p.n, d = ra - rb;
  const pp = (xa + xb) / (2 * p.n), se0 = Math.sqrt(Math.max(pp * (1 - pp), 1e-9) * 2 / p.n);
  const z = d / se0, pv = 2 * (1 - ncdf(Math.abs(z)));
  const se = Math.sqrt(ra * (1 - ra) / p.n + rb * (1 - rb) / p.n);
  return {ra, rb, d, lo: d - 1.96 * se, hi: d + 1.96 * se, pv, sig: pv < 0.05, truth: p.a - p.b};
 };
 const draw = () => {
  const [w, H] = svgSize(svg, 280);
  svg.innerHTML = '';
  const span = Math.max(0.15, ...runs.slice(-100).map(r => Math.max(Math.abs(r.lo), Math.abs(r.hi)))) ;
  const lim = Math.min(0.6, Math.ceil(span * 20) / 20);
  const X = lin(-lim, lim, 30, w - 14), top = 16, bot = H - 30;
  const step = lim <= 0.15 ? 0.05 : lim <= 0.3 ? 0.1 : 0.2;
  const ticks = []; for (let v = -lim; v <= lim + 1e-9; v += step) ticks.push(+v.toFixed(2));
  ticks.forEach(v => { S('line', {x1: X(v), x2: X(v), y1: top, y2: bot, class: 'm06-grid'}, svg); S('text', {x: X(v), y: bot + 16, 'text-anchor': 'middle', class: 'm06-tk', text: (v > 0 ? '+' : '') + Math.round(v * 100)}, svg); });
  S('text', {x: w - 14, y: bot + 28, 'text-anchor': 'end', class: 'm06-tk', text: 'A − B（百分点）'}, svg);
  S('line', {x1: X(0), x2: X(0), y1: top - 6, y2: bot, style: 'stroke:var(--ink);stroke-width:1.4'}, svg);
  const tr = p.a - p.b;
  S('line', {x1: X(tr), x2: X(tr), y1: top - 6, y2: bot, style: 'stroke:var(--red);stroke-width:1.6;stroke-dasharray:5 4'}, svg);
  S('text', {x: X(tr) + 4, y: top - 2, class: 'm06-tk', style: 'fill:var(--red)', text: '真实差异'}, svg);
  const show = runs.slice(-100), rowH = (bot - top) / Math.max(20, show.length);
  show.forEach((r, i) => {
   const y = bot - (i + 0.5) * rowH;
   const col = !r.sig ? 'var(--mute)' : Math.sign(r.d) === Math.sign(r.truth) && r.truth !== 0 ? 'var(--green)' : 'var(--red)';
   S('line', {x1: X(clamp(r.lo, -lim, lim)), x2: X(clamp(r.hi, -lim, lim)), y1: y, y2: y, style: `stroke:${col};stroke-width:${Math.max(1, Math.min(3, rowH * 0.6))}`}, svg);
   S('circle', {cx: X(r.d), cy: y, r: Math.max(1.2, Math.min(3, rowH * 0.45)), style: `fill:${col}`}, svg);
  });
  if (!runs.length) S('text', {x: w / 2, y: (top + bot) / 2, 'text-anchor': 'middle', class: 'm06-tk', text: '还没有运行实验'}, svg);
 };
 const report = () => {
  const last = runs[runs.length - 1];
  if (last) {
   $('m06-ab-obs').textContent = (last.d >= 0 ? '+' : '') + (last.d * 100).toFixed(1) + ' 点';
   $('m06-ab-p').textContent = last.pv < 0.001 ? '< 0.001' : last.pv.toFixed(3);
  } else { $('m06-ab-obs').textContent = '—'; $('m06-ab-p').textContent = '—'; }
  const sig = runs.filter(r => r.sig).length;
  $('m06-ab-sig').textContent = runs.length ? `${sig} / ${runs.length}` : '—';
  const d = p.a - p.b, za = 1.959964, zb = 0.841621;
  const need = d === 0 ? Infinity : Math.ceil((za + zb) ** 2 * (p.a * (1 - p.a) + p.b * (1 - p.b)) / (d * d));
  const same = runs.length && runs.every(r => r.truth === runs[0].truth && r.truth === d);
  let s = `<b>样本量</b>按当前真实差异（${(d * 100).toFixed(0)} 个百分点），每组约需 <b>${Number.isFinite(need) ? fmt(need) : '∞'}</b> 人，才有 80% 的把握检出（<span class="t" data-k="power">统计功效</span>，标准公式估算）。现在每组 ${fmt(p.n)} 人。`;
  if (same && runs.length >= 20) {
   s += d === 0 ? ` 真实无差异，却有 ${pct(sig / runs.length, 0)} 的实验「显著」：这些全是误报。` : ` 真实差异存在，检出率 ${pct(sig / runs.length, 0)}${runs.filter(r => r.sig && Math.sign(r.d) !== Math.sign(d)).length ? '，还出现了方向相反的「显著」结果' : ''}。`;
  }
  $('m06-ab-say').innerHTML = s;
 };
 const reset = () => { runs = []; draw(); report(); };
 range('m06-ab-pa', (v, o) => { p.a = v / 100; o.textContent = v + '%'; reset(); })();
 range('m06-ab-pb', (v, o) => { p.b = v / 100; o.textContent = v + '%'; reset(); })();
 range('m06-ab-n', (v, o) => { p.n = NS[v]; o.textContent = fmt(p.n); reset(); })();
 $('m06-ab-one').addEventListener('click', () => { runs.push(once()); draw(); report(); });
 $('m06-ab-100').addEventListener('click', () => { for (let i = 0; i < 100; i++) runs.push(once()); runs = runs.slice(-200); draw(); report(); });
 $('m06-ab-clr').addEventListener('click', reset);
 $('m06-ab-zero').addEventListener('click', () => { $('m06-ab-pb').value = Math.round(p.a * 100); $('m06-ab-pb').dispatchEvent(new Event('input')); });
 watch(svg, draw); report();
});

// =====================================================================
// 06-4 同一个指标，不同原因
// =====================================================================
safe('d-m06-why', () => {
 const CAUSE = [['fun', '游戏不好玩'], ['diff', '难度突然增加'], ['load', '加载太慢'], ['ftue', '新机制没教明白']];
 const CASES = [
  {ans: 'load', churn: [6, 7, 31, 8, 9], load: [2.1, 2.3, 9.4, 2.4, 2.2], fail: [12, 18, 24, 27, 30], guide: [96, null, 91, null, 89],
   fb: '第 3 关之后加载 P90 高达 9 秒多，其他关卡都在 2 秒左右；失败率和引导完成率都很平稳。玩家很可能是等不及新关卡加载完就离开了。下一步：查资源包体积和加载方式（7.5）。'},
  {ans: 'diff', churn: [6, 8, 29, 9, 10], load: [2.1, 2.2, 2.3, 2.2, 2.4], fail: [11, 17, 64, 28, 31], guide: [95, null, 92, null, 90],
   fb: '第 3 关失败率从 20% 左右跳到 64%，加载和引导都正常。难度曲线在这里出现了断崖，玩家无法理解失败原因就离开了。下一步：回看关卡难度分布（2.4、4.2）。'},
  {ans: 'ftue', churn: [5, 7, 27, 9, 10], load: [2.0, 2.2, 2.3, 2.3, 2.1], fail: [10, 16, 41, 26, 29], guide: [95, null, 52, null, 88],
   fb: '第 3 关引入了新机制，但只有约一半玩家完成了它的引导，失败率也随之升高；加载正常。问题不在关卡本身，而在新机制没教明白。下一步：把教学拆进操作里（5.2）。'}
 ];
 put('m06', `<article class="demo" id="d-m06-why">
  <div class="dh"><h3>同一个指标，不同原因：第 3 关之后流失骤增</h3><div class="tags"><span class="tag">6.3 游戏数据分析</span><span class="tag">6.2 失败原因分析</span></div></div>
  <p class="how">新版本上线后，第 3 关之后的流失突然变高。先看四块证据，再选你认为的原因。「换一个案例」会给出另一组数据（都是示意）。</p>
  <div class="m06-why" id="m06-why-ev"></div>
  <div class="row" id="m06-why-opts" style="margin-top:12px"><span class="small">你认为原因是：</span>${CAUSE.map(c => `<button class="b sm" data-c="${c[0]}">${c[1]}</button>`).join('')}<button class="b sm" id="m06-why-next" style="margin-left:auto">换一个案例</button></div>
  <p class="note m06-why-fb" id="m06-why-fb" style="margin-top:10px" aria-live="polite"></p>
  <p class="note" style="margin-top:6px"><b>这说明</b>玩家退出，可能是游戏不好玩，也可能是加载太慢、引导复杂或难度突然增加。不能只看某个指标变化，就直接认定原因：要把行为数据放在一起看，再用观察式测试确认（6.3）。</p>
 </article>`);
 let ci = 0;
 const panel = (title, unit, arr, max, hiIdx, note) => `<div class="m06-ev"><h5>${title}<small>${note || ''}</small></h5><div class="m06-evb">${arr.map((v, i) => `<span>第 ${i + 1} 关</span>${v === null ? '<i style="background:none"></i><b class="small">—</b>' : `<i class="${i === hiIdx ? 'hi' : ''}" style="width:${(v / max * 100).toFixed(0)}%"></i><b>${v}${unit}</b>`}`).join('')}</div></div>`;
 const show = () => {
  const c = CASES[ci];
  const hiOf = (a, ref) => { let bi = -1, bv = -1; a.forEach((v, i) => { if (v !== null && v > bv) { bv = v; bi = i; } }); return ref(bi, bv) ? bi : -1; };
  const gMin = (() => { let bi = -1, bv = 101; c.guide.forEach((v, i) => { if (v !== null && v < bv) { bv = v; bi = i; } }); return bv < 80 ? bi : -1; })();
  $('m06-why-ev').innerHTML =
   panel('关卡后流失率', '%', c.churn, 40, 2, '症状') +
   panel('进入下一关的加载时长 P90', ' 秒', c.load, 10, hiOf(c.load, (i, v) => v > 5)) +
   panel('关卡失败率', '%', c.fail, 70, hiOf(c.fail, (i, v) => v > 50)) +
   panel('新机制引导完成率', '%', c.guide, 100, gMin, '只有引入新机制的关卡有');
  $('m06-why-fb').textContent = '';
  qa('#m06-why-opts button[data-c]').forEach(b => { b.disabled = false; b.setAttribute('aria-pressed', 'false'); });
 };
 $('m06-why-opts').addEventListener('click', e => {
  const b = e.target.closest('button[data-c]'); if (!b) return;
  const c = CASES[ci], ok = b.dataset.c === c.ans;
  b.setAttribute('aria-pressed', 'true');
  const wrongTip = {fun: '如果是整体不好玩，流失会在各关都偏高、逐步下滑，而不是集中在第 3 关之后。', diff: '看看第 3 关的失败率：它真的比相邻关卡高出一大截吗？', load: '看看加载时长：第 3 关之后真的比其他关卡慢吗？', ftue: '看看引导完成率：第 3 关的新机制引导完成得怎么样？'};
  $('m06-why-fb').innerHTML = ok ? `<b style="color:var(--green)">对。</b>${c.fb}` : `<b>再看看证据。</b>${wrongTip[b.dataset.c]}`;
  if (ok) qa('#m06-why-opts button[data-c]').forEach(x => x.disabled = true);
 });
 $('m06-why-next').addEventListener('click', () => { ci = (ci + 1) % CASES.length; show(); });
 show();
});

// =====================================================================
// 07-1 主循环与时间步长
// =====================================================================
safe('d-m07-loop', () => {
 put('m07', `<article class="demo" id="d-m07-loop">
  <div class="dh"><h3>主循环与时间步长：帧率变了，游戏速度不该变</h3><div class="tags"><span class="tag">7.1 游戏主循环</span><span class="tag">7.1 帧率与时间步长</span></div></div>
  <p class="how">三个小球都被设计成以 6 米/秒前进，只是写法不同。把帧率从 60 降到 30、15，或者打开「帧率抖动」，看谁跑偏了。选「2 帧/秒（慢动作）」可以看清主循环的三个阶段。灰色短竖线是按真实时间「应该」到达的位置。</p>
  <div class="dg">
   <div class="side">
    <div class="stage fig m07-loop"><svg id="m07-loop-svg" role="img" aria-label="三种移动写法的小球赛跑"></svg></div>
    <pre class="m07-code" id="m07-loop-code"><span data-p="0">while (游戏运行中) {</span><span data-p="1">  读取输入()          <em>// 输入</em></span><span data-p="2">  更新世界(Δt)        <em>// 更新：推进游戏状态</em></span><span data-p="3">  渲染画面()          <em>// 渲染</em></span><span data-p="4">}</span></pre>
   </div>
   <div class="side">
    <div><p class="m05-lbl">帧率</p><div class="seg" id="m07-loop-fps"><button class="b sm" data-f="60" aria-pressed="true">60</button><button class="b sm" data-f="30" aria-pressed="false">30</button><button class="b sm" data-f="15" aria-pressed="false">15</button><button class="b sm" data-f="2" aria-pressed="false">2（慢动作）</button></div></div>
    <label class="m05-chk"><input type="checkbox" id="m07-loop-jit"> 帧率抖动（模拟偶尔卡顿的手机）</label>
    <div class="row"><button class="b p" id="m07-loop-run">${RM() ? '运行' : '暂停'}</button><button class="b" id="m07-loop-reset">重置</button></div>
    <table class="tbl"><thead><tr><th>写法</th><th>实际速度</th></tr></thead><tbody id="m07-loop-tbl"></tbody></table>
    <p class="note" id="m07-loop-say"></p>
   </div>
  </div>
  <p class="note" style="margin-top:12px"><b>这说明</b>「每帧移动固定距离」把游戏速度和帧率绑在了一起：在低端机或卡顿时，整个游戏会变慢，判定和手感也跟着变。按 <span class="t" data-k="dt">Δt</span> 推进可以保持速度一致；<span class="t" data-k="fixedstep">固定时间步长</span>再加一个累加器，还能让碰撞和物理每次都按同样的步长计算，结果更稳定、更可复现（7.1）。</p>
 </article>`);
 const svg = $('m07-loop-svg');
 const SPEED = 240, PXM = 40, TRACK = 960; // 单位：像素/秒；40 像素 = 1 米
 const L = [
  {k: 'a', n: '每帧移动 4 像素', col: 'var(--red)'},
  {k: 'b', n: '按 Δt 移动', col: 'var(--slate)'},
  {k: 'c', n: '固定步长 1/60 秒 + 累加器', col: 'var(--green)'}
 ];
 let fps = 60, jit = false, running = !RM(), visible = true, raf = 0, last = 0, acc = 0, nextFrame = 0, simT = 0, frameStart = 0, frameDur = 1 / 60, frames = 0, stepsLast = 0;
 const st = {a: 0, b: 0, c: 0}, cacc = {v: 0};
 let balls = [], ideal = [];
 const build = () => {
  const [w, H] = svgSize(svg, 170);
  svg.innerHTML = '';
  balls = []; ideal = [];
  L.forEach((l, i) => {
   const y = 30 + i * 48;
   S('text', {x: 8, y: y - 12, class: 'm06-tk', style: `fill:${l.col};font-weight:600`, text: l.n}, svg);
   S('line', {x1: 8, x2: w - 8, y1: y, y2: y, style: 'stroke:var(--rule);stroke-width:6;stroke-linecap:round'}, svg);
   ideal.push(S('line', {x1: 0, x2: 0, y1: y - 9, y2: y + 9, style: 'stroke:var(--mute);stroke-width:2'}, svg));
   balls.push(S('circle', {cx: 8, cy: y, r: 8, style: `fill:${l.col}`}, svg));
  });
  render();
 };
 const render = () => {
  const w = svg.viewBox.baseVal ? svg.viewBox.baseVal.width : 600;
  const X = d => 8 + ((d % TRACK) + TRACK) % TRACK / TRACK * (w - 16);
  ['a', 'b', 'c'].forEach((k, i) => { if (balls[i]) balls[i].setAttribute('cx', X(st[k]).toFixed(1)); });
  ideal.forEach(l => { const x = X(simT * SPEED).toFixed(1); l.setAttribute('x1', x); l.setAttribute('x2', x); });
  const v = k => simT > 0.2 ? st[k] / simT / PXM : NaN;
  $('m07-loop-tbl').innerHTML = L.map(l => `<tr><td style="color:${l.col}">${l.n}</td><td>${Number.isFinite(v(l.k)) ? v(l.k).toFixed(1) + ' 米/秒' : '—'}</td></tr>`).join('');
  const va = v('a');
  $('m07-loop-say').innerHTML = `<b>当前 ${fps} 帧/秒${jit ? '，有抖动' : ''}</b>${Number.isFinite(va) ? (Math.abs(va - 6) < 0.3 ? '三种写法速度一致：60 帧时「每帧 4 像素」恰好等于设计速度。' : `「每帧移动」的小球只跑出 ${va.toFixed(1)} 米/秒，比设计速度慢了 ${pct(1 - va / 6, 0)}。固定步长这一帧执行了 ${stepsLast} 次更新。`) : '运行一会儿再看读数。'}`;
 };
 const gameFrame = dt => {
  frames++;
  st.a += 4;
  st.b += SPEED * dt;
  cacc.v += dt; let n = 0;
  while (cacc.v >= 1 / 60 && n < 30) { st.c += 4; cacc.v -= 1 / 60; n++; }
  stepsLast = n;
  render();
 };
 const code = qa('#m07-loop-code span');
 const phase = now => {
  if (fps > 15) { code.forEach(s => { s.classList.toggle('all', +s.dataset.p >= 1 && +s.dataset.p <= 3); s.classList.remove('on'); }); return; }
  const ph = 1 + Math.min(2, Math.floor((now - frameStart) / (frameDur * 1000) * 3));
  code.forEach(s => { s.classList.remove('all'); s.classList.toggle('on', +s.dataset.p === ph); });
 };
 const tick = now => {
  raf = 0;
  if (!running || !visible) return;
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  simT += dt;
  if (now >= nextFrame - 4) { // 留 4 ms 容差，避免和屏幕刷新时刻擦肩而过而漏帧
   const real = (now - frameStart) / 1000;
   frameStart = now;
   frameDur = 1 / fps * (jit ? 0.55 + Math.random() * 0.9 : 1);
   nextFrame = now + frameDur * 1000;
   gameFrame(frames === 0 ? 1 / fps : Math.min(0.6, real));
  }
  phase(now);
  raf = requestAnimationFrame(tick);
 };
 const go = () => { if (!raf && running && visible) { last = performance.now(); frameStart = last; nextFrame = last; raf = requestAnimationFrame(tick); } };
 const reset = () => { st.a = st.b = st.c = 0; cacc.v = 0; simT = 0; frames = 0; stepsLast = 0; render(); };
 seg('m07-loop-fps', d => { fps = +d.f; reset(); });
 $('m07-loop-jit').addEventListener('change', e => { jit = e.target.checked; reset(); });
 $('m07-loop-run').addEventListener('click', () => { running = !running; $('m07-loop-run').textContent = running ? '暂停' : '运行'; go(); });
 $('m07-loop-reset').addEventListener('click', reset);
 onVis(svg, v => { visible = v; go(); });
 watch(svg, build); build();
});

// =====================================================================
// 07-2 游戏状态机
// =====================================================================
safe('d-m07-fsm', () => {
 const POS = {'启动': [60, 50], '加载': [210, 50], '主菜单': [380, 50], '暂停': [160, 200], '游戏中': [380, 200], '结算': [600, 200]};
 const TR = {
  '启动': {'打开游戏': '加载'},
  '加载': {'加载完成': '主菜单'},
  '主菜单': {'开始': '游戏中', '切到后台': '主菜单'},
  '游戏中': {'暂停': '暂停', '切到后台': '暂停', '失败或通关': '结算'},
  '暂停': {'继续': '游戏中', '返回菜单': '主菜单', '切到后台': '暂停'},
  '结算': {'再来一局': '游戏中', '返回菜单': '主菜单', '切到后台': '结算'}
 };
 const EV = ['打开游戏', '加载完成', '开始', '暂停', '继续', '失败或通关', '再来一局', '返回菜单', '切到后台'];
 // 画在图上的边：[起点, 终点, 标签, 弯曲方向]
 const ED = [['启动', '加载', '打开游戏', 0], ['加载', '主菜单', '加载完成', 0], ['主菜单', '游戏中', '开始', 0],
  ['游戏中', '暂停', '暂停 / 切到后台', 1], ['暂停', '游戏中', '继续', 1], ['暂停', '主菜单', '返回菜单', 0],
  ['游戏中', '结算', '失败或通关', 1], ['结算', '游戏中', '再来一局', 1], ['结算', '主菜单', '返回菜单', 0]];
 put('m07', `<article class="demo" id="d-m07-fsm">
  <div class="dh"><h3>游戏状态机：为什么「暂停时还能操作」这种 bug 会出现</h3><div class="tags"><span class="tag">7.3 游戏状态机</span><span class="tag">7.1 游戏状态管理</span></div></div>
  <p class="how">用下面的事件按钮驱动游戏。「状态机」写法只接受当前状态允许的事件；切到「几个布尔变量」写法，再试试：开始 → 暂停 → 点「操作」，或者开始 → 切到后台。</p>
  <div class="row" style="margin-bottom:10px"><div class="seg" id="m07-fsm-mode"><button class="b sm" data-m="fsm" aria-pressed="true">状态机</button><button class="b sm" data-m="flag" aria-pressed="false">几个布尔变量</button></div><button class="b sm" id="m07-fsm-reset">重置</button></div>
  <div class="dg">
   <div class="side">
    <div class="stage pad m07-fsm"><svg id="m07-fsm-svg" viewBox="0 0 700 260" role="img" aria-label="游戏状态机：启动、加载、主菜单、游戏中、暂停、结算"></svg></div>
    <div class="m07-ev" id="m07-fsm-ev">${EV.map(e => `<button class="b sm" data-e="${e}">${e}</button>`).join('')}</div>
   </div>
   <div class="side">
    <div class="m07-scr"><div class="row"><span class="small">玩家看到的画面</span><b id="m07-fsm-scr">启动</b></div><div class="row"><span>计时 <b id="m07-fsm-t" style="font-size:16px">0.0</b> 秒</span><span>得分 <b id="m07-fsm-s" style="font-size:16px">0</b></span></div><button class="b" id="m07-fsm-act">操作（得分 +1）</button></div>
    <ul class="m07-warn" id="m07-fsm-warn"></ul>
    <div><p class="m05-lbl">事件记录</p><ul class="m07-log" id="m07-fsm-log"></ul></div>
   </div>
  </div>
  <p class="note" style="margin-top:12px"><b>这说明</b>用几个互相独立的布尔变量管理游戏，很容易出现「暂停了但计时还在走」「结算界面背后游戏还在跑」「切到后台没自动暂停」这类组合状态。<span class="t" data-k="fsm">状态机</span>把游戏划分成有限个状态，只允许定义好的事件触发切换，非法操作在源头就被拦住；它也让存档、关卡管理、逻辑与表现分离更容易做对（7.3）。</p>
 </article>`);
 const svg = $('m07-fsm-svg');
 const BW = 96, BH = 40;
 const defs = S('defs', {}, svg);
 [['m07-fsm-ah', 'm07-ah'], ['m07-fsm-ahh', 'm07-ahh']].forEach(([id, cls]) => {
  const m = S('marker', {id, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse'}, defs);
  S('path', {d: 'M0,0L10,5L0,10Z', class: cls}, m);
 });
 const edge = {}, elab = {}, node = {};
 const border = (a, b) => { // 从 a 的中心朝 b 的方向，求矩形边上的点
  const [ax, ay] = a, [bx, by] = b, dx = bx - ax, dy = by - ay;
  const s = Math.min(Math.abs((BW / 2 + 3) / (dx || 1e-9)), Math.abs((BH / 2 + 3) / (dy || 1e-9)));
  return [ax + dx * s, ay + dy * s];
 };
 ED.forEach(([f, t, lab, bend]) => {
  const a = POS[f], b = POS[t];
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const nx = -(b[1] - a[1]), ny = b[0] - a[0], nl = Math.hypot(nx, ny) || 1;
  const off = bend * 26, cx = mx + nx / nl * off, cy = my + ny / nl * off;
  const p0 = border(a, bend ? [cx, cy] : b), p1 = border(b, bend ? [cx, cy] : a);
  const k = f + '>' + t;
  edge[k] = S('path', {d: `M${p0[0]},${p0[1]}Q${cx},${cy} ${p1[0]},${p1[1]}`, class: 'm07-ed', 'marker-end': 'url(#m07-fsm-ah)'}, svg);
  const lx = bend ? cx : mx, ly = bend ? (cy < my ? cy - 5 : cy + 13) : my - 6;
  elab[k] = S('text', {x: lx + (bend ? 0 : (f === '主菜单' ? -6 : 0)), y: ly, 'text-anchor': f === '主菜单' ? 'end' : 'middle', class: 'm07-el', text: lab}, svg);
 });
 Object.entries(POS).forEach(([n, [x, y]]) => {
  const g = S('g', {class: 'm07-st'}, svg);
  S('rect', {x: x - BW / 2, y: y - BH / 2, width: BW, height: BH, rx: 8}, g);
  S('text', {x, y: y + 5, 'text-anchor': 'middle', text: n}, g);
  node[n] = g;
 });

 let mode = 'fsm', state = '启动', lastEdge = null, timer = 0, score = 0, visible = true, raf = 0, last = 0;
 let F = {loaded: false, playing: false, paused: false, over: false};
 const logs = [];
 const addLog = (s, bad) => { logs.unshift([s, bad]); $('m07-fsm-log').innerHTML = logs.slice(0, 12).map(l => `<li class="${l[1] ? 'x' : ''}">${l[0]}</li>`).join(''); };
 const flagScreen = () => F.over ? '结算' : F.paused ? '暂停' : F.playing ? '游戏中' : F.loaded ? '主菜单' : F.opened ? '加载' : '启动';
 const running = () => mode === 'fsm' ? state === '游戏中' : F.playing;
 const warns = () => {
  if (mode === 'fsm') return [];
  const w = [];
  if (F.paused && F.playing) w.push('画面显示「暂停」，但计时器还在走，「操作」按钮也还能得分。');
  if (F.over && F.playing) w.push('结算界面背后，游戏逻辑还在运行。');
  if (F._bg) w.push('切到后台时游戏没有自动暂停：回来时计时已经多走了 10 秒。');
  return w;
 };
 const paint = () => {
  const cur = mode === 'fsm' ? state : flagScreen();
  Object.entries(node).forEach(([n, g]) => { g.classList.toggle('on', n === cur); g.classList.toggle('bad', false); });
  const w = warns();
  if (w.length && node[cur]) { node[cur].classList.remove('on'); node[cur].classList.add('bad'); }
  Object.entries(edge).forEach(([k, e]) => { const h = k === lastEdge; e.classList.toggle('hot', h); e.setAttribute('marker-end', `url(#${h ? 'm07-fsm-ahh' : 'm07-fsm-ah'})`); elab[k].classList.toggle('hot', h); });
  $('m07-fsm-scr').textContent = cur;
  $('m07-fsm-t').textContent = timer.toFixed(1);
  $('m07-fsm-s').textContent = score;
  $('m07-fsm-act').disabled = mode === 'fsm' ? state !== '游戏中' : !F.playing;
  qa('#m07-fsm-ev button').forEach(b => { b.disabled = mode === 'fsm' && !(b.dataset.e in TR[state]); });
  $('m07-fsm-warn').innerHTML = w.map(x => `<li>⚠ ${x}</li>`).join('');
 };
 const fire = e => {
  lastEdge = null;
  if (mode === 'fsm') {
   const to = TR[state][e];
   if (!to) { addLog(`「${e}」在「${state}」状态下不允许，已拦截`, true); paint(); return; }
   if (to === state) addLog(`${e}：保持「${state}」`);
   else { addLog(`${e}：${state} → ${to}`); lastEdge = state + '>' + to; }
   if (state === '结算' && to === '游戏中') { timer = 0; score = 0; }
   if (state === '主菜单' && to === '游戏中') { timer = 0; score = 0; }
   state = to;
  } else {
   const before = flagScreen(); F._bg = false;
   switch (e) {
    case '打开游戏': F.opened = true; break;
    case '加载完成': F.loaded = true; break;
    case '开始': F.playing = true; F.over = false; timer = 0; score = 0; break;
    case '暂停': F.paused = true; break;
    case '继续': F.paused = false; break;
    case '失败或通关': F.over = true; break;
    case '再来一局': F.over = false; F.playing = true; timer = 0; score = 0; break;
    case '返回菜单': F.playing = false; F.over = false; break;
    case '切到后台': if (F.playing) { timer += 10; F._bg = true; } break;
   }
   const after = flagScreen();
   addLog(`${e}：${before === after ? '画面不变' : before + ' → ' + after}`, warns().length > 0);
   const k = before + '>' + after; if (edge[k]) lastEdge = k;
  }
  paint();
 };
 const reset = () => { state = '启动'; F = {loaded: false, playing: false, paused: false, over: false}; timer = 0; score = 0; lastEdge = null; logs.length = 0; $('m07-fsm-log').innerHTML = ''; paint(); };
 $('m07-fsm-ev').addEventListener('click', e => { const b = e.target.closest('button'); if (b) fire(b.dataset.e); });
 $('m07-fsm-act').addEventListener('click', () => { if (running()) { score++; paint(); } });
 seg('m07-fsm-mode', d => { mode = d.m; reset(); });
 $('m07-fsm-reset').addEventListener('click', reset);
 const tick = now => {
  raf = 0;
  if (!visible) return;
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (running()) { timer += dt; $('m07-fsm-t').textContent = timer.toFixed(1); }
  raf = requestAnimationFrame(tick);
 };
 onVis(svg, v => { visible = v; if (v && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } });
 paint();
});

// =====================================================================
// 07-3 需不需要后端
// =====================================================================
safe('d-m07-backend', () => {
 const NEED = [
  {k: 'solo', t: '只是单机益智，本地存档就够', tier: 0, comp: ['本地存储', '存档系统']},
  {k: 'rank', t: '排行榜', tier: 1, comp: ['用户身份', '排行榜', '服务器校验']},
  {k: 'friend', t: '好友挑战、异步互动', tier: 1, comp: ['用户身份', '用户数据']},
  {k: 'cfg', t: '远程配置、A/B 实验', tier: 1, comp: ['动态配置', '数据采集', '数据分析']},
  {k: 'sync', t: '跨设备同步存档', tier: 1, comp: ['用户身份', '游戏存档', '数据同步']},
  {k: 'asset', t: '用户资产或内购', tier: 2, comp: ['用户身份', '用户数据', '服务器校验']},
  {k: 'cheat', t: '成绩带奖励，需要防作弊', tier: 2, comp: ['服务器校验', '反作弊']},
  {k: 'pvp', t: '多人实时竞争', tier: 3, comp: ['实时网络同步', '服务器校验', '反作弊']}
 ];
 const ALL = ['本地存储', '存档系统', '用户身份', '用户数据', '游戏存档', '排行榜', '数据同步', '动态配置', '服务器校验', '反作弊', '数据采集', '数据分析', '实时网络同步'];
 const TIER = [
  ['纯本地', '单机运行，数据存在本机。开发最快，先验证玩法。'],
  ['轻后端', '少量接口：身份、排行榜、存档、远程配置。也可能由平台能力承担一部分（以平台官方文档为准）。'],
  ['完整服务端', '用户资产、内购、带奖励的成绩，都需要服务器校验，不能信任客户端。'],
  ['实时网络架构', '大规模实时 PvP 网络架构超出了第一阶段的研究边界（1.5）。']
 ];
 put('m07', `<article class="demo" id="d-m07-backend">
  <div class="dh"><h3>需不需要后端：按需求逐级加</h3><div class="tags"><span class="tag">7.4 服务端和数据架构</span><span class="tag">7.2 引擎与客户端</span></div></div>
  <p class="how">勾选你的游戏需要的功能，看推荐的后端层级和要做的组件。</p>
  <div class="dg">
   <div class="side">
    <div id="m07-be-need">${NEED.map(n => `<label class="m05-chk"><input type="checkbox" data-k="${n.k}"${n.k === 'solo' ? ' checked' : ''}> ${n.t}</label>`).join('')}</div>
   </div>
   <div class="side">
    <div class="m07-tiers" id="m07-be-tiers">${TIER.map((t, i) => `<div data-i="${i}"><b>${i} · ${t[0]}</b>${t[1]}</div>`).join('')}</div>
    <div><p class="m05-lbl">需要的组件</p><div class="m07-comp" id="m07-be-comp">${ALL.map(c => `<span data-c="${c}">${c}</span>`).join('')}</div></div>
    <p class="note" id="m07-be-say"></p>
   </div>
  </div>
  <h4 style="margin:22px 0 8px">引擎选型不能脱离目标平台</h4>
  <div class="scrollx"><table class="tbl"><thead><tr><th>平台</th><th>笔记中的说法</th></tr></thead><tbody>
   <tr><td>TikTok 小游戏</td><td style="font-weight:400">使用平台提供的原生运行环境，支持通过 Cocos Creator、LayaAir 或 Unity 等引擎构建适配包；普通 HTML 页面和未经适配的 Unity WebGL 构建，不能直接作为该平台的小游戏包发布。平台还提供广告、内购和运营分析能力。</td></tr>
   <tr><td>微信小游戏</td><td style="font-weight:400">以微信官方小游戏开发文档为准，重点研究平台 API、广告、登录、数据与审核要求。TikTok 的运行环境和技术限制，不代表微信也采用完全相同的机制。</td></tr>
   <tr><td>网页与移动 App</td><td style="font-weight:400">笔记未单独展开；7.2 列出了 HTML5 游戏、JavaScript / TypeScript、WebAssembly、Unity 等客户端技术。App 的审核和商业规则可参考 Apple App Review Guidelines。</td></tr>
  </tbody></table></div>
  <p class="note" style="margin-top:12px"><b>这说明</b>并不是所有小游戏都需要复杂后端。单机、无排行榜、无需同步的轻量益智游戏，可以先从本地运行开始；涉及排行榜、多人竞争、用户资产或跨设备同步，再引入后端（7.4）。平台能力和限制会变化，以平台官方文档为准。</p>
 </article>`);
 const upd = () => {
  const on = qa('#m07-be-need input').filter(i => i.checked).map(i => NEED.find(n => n.k === i.dataset.k));
  const net = on.filter(n => n.k !== 'solo');
  const use = net.length ? net : on;
  const tier = use.length ? Math.max(...use.map(n => n.tier)) : 0;
  const comp = new Set(use.flatMap(n => n.comp));
  if (!use.length) ['本地存储', '存档系统'].forEach(c => comp.add(c));
  if (tier >= 1) comp.add('数据采集');
  qa('#m07-be-tiers div').forEach(d => { const i = +d.dataset.i; d.classList.toggle('on', i === tier); d.classList.toggle('past', i < tier); });
  qa('#m07-be-comp span').forEach(s => s.classList.toggle('on', comp.has(s.dataset.c)));
  const solo = on.some(n => n.k === 'solo');
  const why = use.filter(n => n.tier === tier).map(n => '「' + n.t + '」').join('、');
  $('m07-be-say').innerHTML = `<b>推荐：${tier} · ${TIER[tier][0]}</b>${tier === 0 ? '先在本地把核心玩法做好、验证好，后端以后再加。' : `由${why}决定。`}${solo && net.length ? ' 你同时勾了「单机」和联网需求，以联网需求为准。' : ''}${tier === 3 ? ' 第一阶段建议先砍掉实时对战，用异步挑战代替。' : ''}`;
 };
 $('m07-be-need').addEventListener('change', upd);
 upd();
});

// =====================================================================
// 08-1 广告频率与 LTV
// =====================================================================
safe('d-m08-ltv', () => {
 put('m08', `<article class="demo" id="d-m08-ltv">
  <div class="dh"><h3>广告频率与 LTV：多放广告，赚得更多吗</h3><div class="tags"><span class="tag">8.3 商业化模式</span><span class="tag">8.4 单位经济模型</span><span class="tag">6.6 广告收益 vs 游戏体验</span></div></div>
  <p class="how">一个示意模型：<span class="t" data-k="interstitial">插屏广告</span>越多，每日收入（<span class="t" data-k="arpdau">ARPDAU</span>）越高，但留存掉得越快；<span class="t" data-k="rewarded">激励视频</span>由玩家自愿观看，伤害小得多，但假设玩家每天最多只愿意看 4 次。<span class="t" data-k="ltv">LTV</span> ≈ ARPDAU × 人均活跃天数（按 180 天计）。红线是当前激励视频占比下的 LTV 曲线，虚线是全部用插屏的情况，蓝色横线是回本线（<span class="t" data-k="cpi">CPI</span>）。</p>
  <div class="dg">
   <div class="stage fig m08-ltv"><svg id="m08-ltv-svg" role="img" aria-label="每人每天广告次数与 LTV 的关系"></svg></div>
   <div class="side">
    <div>
     <div class="ctl"><label for="m08-ltv-f">每人每天广告</label><input type="range" id="m08-ltv-f" min="0" max="16" step="0.5" value="6"><output for="m08-ltv-f"></output></div>
     <div class="ctl"><label for="m08-ltv-rv">激励视频占比</label><input type="range" id="m08-ltv-rv" min="0" max="100" step="5" value="30"><output for="m08-ltv-rv"></output></div>
     <div class="ctl"><label for="m08-ltv-e"><span class="t" data-k="ecpm">eCPM</span></label><input type="range" id="m08-ltv-e" min="10" max="200" step="5" value="60"><output for="m08-ltv-e"></output></div>
     <div class="ctl"><label for="m08-ltv-d1">无广告时 D1</label><input type="range" id="m08-ltv-d1" min="20" max="60" value="40"><output for="m08-ltv-d1"></output></div>
     <div class="ctl"><label for="m08-ltv-cpi">CPI</label><input type="range" id="m08-ltv-cpi" min="0.2" max="6" step="0.1" value="1.2"><output for="m08-ltv-cpi"></output></div>
    </div>
    <div class="ro">
     <div class="k"><b id="m08-ltv-arp">—</b><span>ARPDAU</span></div>
     <div class="k"><b id="m08-ltv-d7">—</b><span>D1 → D7</span></div>
     <div class="k"><b id="m08-ltv-days">—</b><span>人均活跃天数</span></div>
     <div class="k"><b id="m08-ltv-ltv">—</b><span>LTV</span></div>
     <div class="k" id="m08-ltv-rk"><b id="m08-ltv-roas">—</b><span><span class="t" data-k="roas">ROAS</span> = LTV ÷ CPI</span></div>
    </div>
    <p class="note" id="m08-ltv-say"></p>
   </div>
  </div>
  <p class="note" style="margin-top:12px"><b>这说明</b>广告收入提升可能伴随留存下降：超过某个点之后，每天多放的广告换来的收入，抵不过玩家提前离开损失的天数。曲线的形状和最优点完全取决于假设，这里所有系数都是示意，不是行业数据。值得带走的是两个问题：广告是否打断核心玩法？玩家是否可以自主选择观看激励视频（8.3）？还要记得，留存下降也会削弱分享和口碑，这在 LTV 里看不出来。</p>
 </article>`);
 const svg = $('m08-ltv-svg');
 const p = {f: 6, rv: .3, e: 60, d1: .4, cpi: 1.2};
 const model = (f, rv) => {
  const forced = f * (1 - rv), rew = Math.min(f * rv, 4); // 玩家每天最多愿意看 4 次激励视频（示意）
  const annoy = forced * (1 + forced / 4);
  const d1 = p.d1 * Math.exp(-0.05 * annoy);
  const b = 0.5 + 0.04 * annoy + 0.02 * rew;
  let L = Math.exp(-0.02 * annoy); // 第 0 天：广告太多，有人第一局没打完就走了
  for (let t = 1; t < 180; t++) L += d1 * Math.pow(t, -b);
  const arp = (forced * p.e + rew * p.e * 1.2) / 1000;
  return {d1, d7: d1 * Math.pow(7, -b), L, arp, ltv: arp * L};
 };
 const curve = rv => { const a = []; for (let f = 0; f <= 16.001; f += 0.5) a.push([f, model(f, rv).ltv]); return a; };
 const draw = () => {
  const cur = curve(p.rv), all = curve(0), now = model(p.f, p.rv);
  const best = cur.reduce((a, b) => b[1] > a[1] ? b : a);
  const ymax = Math.max(p.cpi * 1.15, ...cur.map(c => c[1]), ...all.map(c => c[1])) * 1.1;
  const [w, H] = svgSize(svg, 260);
  svg.innerHTML = '';
  const X = lin(0, 16, 50, w - 14), Y = lin(0, ymax, H - 34, 16);
  const yst = ymax > 8 ? 2 : ymax > 4 ? 1 : ymax > 2 ? 0.5 : 0.25;
  const yt = []; for (let v = 0; v <= ymax + 1e-9; v += yst) yt.push(+v.toFixed(2));
  axes(svg, {x0: 0, x1: 16, y0: 0, y1: ymax, X, Y, xt: [0, 2, 4, 6, 8, 10, 12, 14, 16], yt, yf: v => '¥' + v, xl: '每人每天广告次数', yl: 'LTV'});
  S('line', {x1: X(0), x2: X(16), y1: Y(p.cpi), y2: Y(p.cpi), style: 'stroke:var(--slate);stroke-width:1.6;stroke-dasharray:6 4'}, svg);
  S('text', {x: X(16) - 2, y: Y(p.cpi) - 5, 'text-anchor': 'end', style: 'font-size:11.5px;fill:var(--slate);font-weight:600', text: '回本线 CPI ' + yuan(p.cpi, 1)}, svg);
  S('path', {d: poly(all.map(c => [X(c[0]), Y(c[1])])), style: 'fill:none;stroke:var(--mute);stroke-width:1.6;stroke-dasharray:5 4'}, svg);
  S('path', {d: poly(cur.map(c => [X(c[0]), Y(c[1])])), style: 'fill:none;stroke:var(--red);stroke-width:2.6'}, svg);
  S('circle', {cx: X(best[0]), cy: Y(best[1]), r: 5, style: 'fill:var(--bg);stroke:var(--red);stroke-width:2'}, svg);
  S('text', {x: X(best[0]), y: Y(best[1]) - 10, 'text-anchor': 'middle', style: 'font-size:11.5px;fill:var(--red);font-weight:600', text: `最优 ≈ ${best[0]} 次`}, svg);
  S('line', {x1: X(p.f), x2: X(p.f), y1: Y(0), y2: Y(now.ltv), style: 'stroke:var(--ink);stroke-width:1;stroke-dasharray:2 3'}, svg);
  S('circle', {cx: X(p.f), cy: Y(now.ltv), r: 6, style: 'fill:var(--ink)'}, svg);
  const lx = Math.min(X(p.f) + 8, w - 60);
  S('text', {x: lx, y: Y(now.ltv) + 18, style: 'font-size:11.5px;fill:var(--ink);font-weight:600', text: '当前'}, svg);
  $('m08-ltv-arp').textContent = yuan(now.arp, 3);
  $('m08-ltv-d7').textContent = `${pct(now.d1, 0)} → ${pct(now.d7, 0)}`;
  $('m08-ltv-days').textContent = now.L.toFixed(1) + ' 天';
  $('m08-ltv-ltv').textContent = yuan(now.ltv);
  const roas = now.ltv / p.cpi;
  $('m08-ltv-roas').textContent = pct(roas, 0);
  $('m08-ltv-rk').className = 'k ' + (roas >= 1 ? 'ok' : 'hot');
  const gap = p.f - best[0];
  $('m08-ltv-say').innerHTML = `<b>读数</b>${Math.abs(gap) <= 0.5 ? '当前广告频率接近这条曲线的最优点。' : best[1] - now.ltv < 0.005 ? '曲线在这里已经走平：激励视频超过玩家愿意看的次数，多出来的广告位不会多赚一分钱。' : gap > 0 ? `广告已经放多了：减到约 ${best[0]} 次，LTV 反而能从 ${yuan(now.ltv)} 升到 ${yuan(best[1])}，而且 D7 更高。` : `还有空间：放到约 ${best[0]} 次，LTV 能到 ${yuan(best[1])}；但要先确认广告不打断核心玩法。`}${roas < 1 ? ' 当前 LTV 低于 CPI，买量是亏本的。' : ''}${p.rv >= 0.6 ? ' 激励视频占比高时可以多放，但前提是奖励真的有价值（4.3），玩家才会愿意看；这里假设他们都会看，偏乐观。' : ''}`;
 };
 range('m08-ltv-f', (v, o) => { p.f = v; o.textContent = v + ' 次'; draw(); })();
 range('m08-ltv-rv', (v, o) => { p.rv = v / 100; o.textContent = v + '%'; draw(); })();
 range('m08-ltv-e', (v, o) => { p.e = v; o.textContent = '¥' + v; draw(); })();
 range('m08-ltv-d1', (v, o) => { p.d1 = v / 100; o.textContent = v + '%'; draw(); })();
 range('m08-ltv-cpi', (v, o) => { p.cpi = v; o.textContent = yuan(v, 1); draw(); })();
 watch(svg, draw);
});

// =====================================================================
// 08-2 值得分享的结果
// =====================================================================
safe('d-m08-share', () => {
 const OPT = [
  {k: 'proc', t: '展示过程，而不只是一个分数', w: 2, r: 0, on: true},
  {k: 'near', t: '突出「差一点」的结果', w: 1, r: 0, on: true},
  {k: 'daily', t: '每天同一道关卡，大家做同一题', w: 2, r: 0, on: false},
  {k: 'chal', t: '带「好友挑战」入口，能接着挑战同一关', w: 2, r: 0, on: false},
  {k: 'spoil', t: '附上完整解法', w: -2, r: 0, on: false},
  {k: 'pii', t: '卡片带上头像、昵称和所在城市', w: 0, r: 2, on: false},
  {k: 'force', t: '必须分享才能领奖励', w: -1, r: 2, on: false},
  {k: 'auto', t: '自动给通讯录好友群发邀请', w: -1, r: 3, on: false}
 ];
 put('m08', `<article class="demo" id="d-m08-share">
  <div class="dh"><h3>值得分享的结果：让传播成为游戏的一部分</h3><div class="tags"><span class="tag">8.2 社交传播与病毒式增长</span><span class="tag">6.6 社交传播 vs 隐私和骚扰</span></div></div>
  <p class="how">这是一款虚构解谜游戏「光路小岛」的分享卡片。勾选不同的设计，看卡片怎么变，以及右边两根指针怎么动。</p>
  <div class="dg even">
   <div class="side"><div id="m08-share-card"></div></div>
   <div class="side">
    <div id="m08-share-opts">${OPT.map(o => `<label class="m05-chk"><input type="checkbox" data-k="${o.k}"${o.on ? ' checked' : ''}> ${o.t}</label>`).join('')}</div>
    <div class="m08-mtr"><span>值得分享度</span><div class="m06-meter ok"><i id="m08-share-w"></i></div><span>骚扰与隐私风险</span><div class="m06-meter"><i id="m08-share-r"></i></div></div>
    <p class="note" id="m08-share-say"></p>
   </div>
  </div>
  <p class="note" style="margin-top:12px"><b>这说明</b>玩家主动分享，通常是因为结果本身值得展示：一次很接近成功的挑战、一段有意思的过程、一个好友能接着完成的任务、一道大家都在做的同一题。强制分享和自动群发也许能拉高短期数字，但会破坏体验、骚扰别人、暴露隐私。笔记的原则是：提供分享价值，而不是强制邀请（8.2、6.6）。</p>
 </article>`);
 const steps = [1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5];
 const card = on => {
  const spark = steps.map((v, i) => `<rect x="${i * 25 + 2}" y="${52 - v * 10}" width="20" height="${v * 10}" style="fill:${v === 5 ? 'var(--green)' : 'var(--slate)'};opacity:${0.45 + v * 0.11}"></rect>`).join('');
  return `<div class="m08-card">
   <div><h5>光路小岛</h5><span class="sub">${on.daily ? '今日关卡 · 第 128 期 · 所有人同一题' : '第 37 关'}</span></div>
   ${on.pii ? '<div class="who"><i></i>小鹿同学 · 杭州 · 等级 23</div>' : ''}
   <div class="big">12 步点亮 5/5 座灯塔</div>
   <span class="sub">用时 1 分 48 秒</span>
   ${on.proc ? `<div><span class="sub">每一步点亮的灯塔数</span><svg viewBox="0 0 302 56" preserveAspectRatio="none">${spark}</svg></div>` : ''}
   ${on.near ? '<div class="near">差 1 步就是最优解</div>' : ''}
   ${on.spoil ? '<div class="spoil">解法：镜子放在 B3、D5、E1，传送门连到 A4……</div>' : ''}
   ${on.chal ? '<div class="cta">用同一关挑战我 →</div>' : ''}
   ${on.force ? '<div class="forced">分享到 3 个群，才能领取今日奖励</div>' : ''}
   ${on.auto ? '<div class="auto">已自动向 87 位通讯录好友发送邀请</div>' : ''}
  </div>`;
 };
 const upd = () => {
  const on = {}; qa('#m08-share-opts input').forEach(i => on[i.dataset.k] = i.checked);
  const sel = OPT.filter(o => on[o.k]);
  const wv = clamp(2 + sum(sel.map(o => o.w)), 0, 9), rv = clamp(sum(sel.map(o => o.r)), 0, 7);
  $('m08-share-card').innerHTML = card(on);
  $('m08-share-w').style.width = (wv / 9 * 100) + '%';
  $('m08-share-r').style.width = (rv / 7 * 100) + '%';
  const tips = [];
  if (on.spoil) tips.push('附上完整解法，等于替还没玩的人把谜底揭了：分享反而毁掉了别人的乐趣。');
  if (on.force) tips.push('强制分享换来的转发，接收者大多不会点开，还会觉得被打扰。');
  if (on.auto) tips.push('自动群发邀请是典型的骚扰，也涉及通讯录这类隐私数据，平台审核和法规都可能不允许（8.5）。');
  if (on.pii) tips.push('头像、昵称、城市放上卡片，转发出去就不受玩家控制了。默认应该不带，让玩家自己选。');
  if (!tips.length) tips.push(wv >= 7 ? '结果有过程、有悬念、有共同话题，还给了好友一个接着玩的理由：这是「让传播成为游戏的一部分」。' : '试着加上「每天同一道关卡」和「好友挑战」：共同话题和可接续的挑战，是自然传播最常见的两种理由。');
  $('m08-share-say').innerHTML = `<b>值得分享度 ${wv} / 9 · 风险 ${rv} / 7</b>${tips.join(' ')}`;
 };
 $('m08-share-opts').addEventListener('change', upd);
 upd();
});

// =====================================================================
// 08-3 上线前合规清单
// =====================================================================
safe('d-m08-comply', () => {
 const KEY = 'game-m08-comply';
 const IT = [
  ['游戏出版与发行要求', '中国大陆发行需研究国产网络游戏作品审批；是否适用要结合游戏类型、发行平台和主体身份核验，不能因为是小游戏就默认豁免。'],
  ['平台审核规则', '每个平台的审核要求不同，不能互相套用；按目标平台的最新官方文档逐条对照。'],
  ['知识产权', '游戏名称、角色、玩法表现和美术不侵犯他人权利，也保护好自己的。'],
  ['音乐与图片版权', '每个素材都要有来源和授权记录，免费素材也要看清许可范围。'],
  ['用户隐私', '说清楚收集了什么、为什么收集、怎样保存，提供隐私政策。'],
  ['数据收集最小化', '埋点只采集分析需要的行为数据，不顺手收集不必要的个人信息。'],
  ['未成年人保护', '相关条例涉及网络游戏身份认证、适龄提示和防沉迷等要求。'],
  ['支付规范', '内购按平台规定的支付方式和流程接入，价格和到账规则清晰。'],
  ['广告合规', '广告内容和展示方式符合规定，不误导点击、不伪装成游戏内容。'],
  ['分享与邀请不强制、不骚扰', '提供分享价值，而不是强制邀请；不自动群发、不滥用通讯录（6.6）。']
 ];
 put('m08', `<article class="demo" id="d-m08-comply">
  <div class="dh"><h3>上线前的合规清单</h3><div class="tags"><span class="tag">8.5 平台规则与内容合规</span></div></div>
  <p class="how">逐项确认，勾选状态保存在这台设备的浏览器里。</p>
  <div class="row" style="margin-bottom:10px;gap:12px"><div class="m06-meter ok" style="flex:1;min-width:160px"><i id="m08-cl-bar"></i></div><span class="small" id="m08-cl-n"></span><button class="b sm" id="m08-cl-clr">清空</button></div>
  <ul class="m08-cl" id="m08-cl">${IT.map((it, i) => `<li><label><input type="checkbox" data-i="${i}"><span>${it[0]}</span><small>${it[1]}</small></label></li>`).join('')}</ul>
  <p class="note" style="margin-top:12px"><b>这说明</b>这份清单只是研究起点，不是法律意见。具体项目是否适用某项规定，需要结合游戏类型、发行平台和主体身份核验，并以平台和主管部门当时发布的正式文件为准。参考：<a href="https://www.nppa.gov.cn/" target="_blank" rel="noopener">国家新闻出版署</a> · <a href="https://www.gov.cn/zhengce/" target="_blank" rel="noopener">国务院政策文件库</a> · <a href="https://developers.weixin.qq.com/minigame/dev/guide/" target="_blank" rel="noopener">微信小游戏开发文档</a> · <a href="https://developers.tiktok.com/docs/en/mini-games-overview" target="_blank" rel="noopener">TikTok Mini Games</a> · <a href="https://developer.apple.com/app-store/review/guidelines/" target="_blank" rel="noopener">Apple App Review Guidelines</a></p>
 </article>`);
 let saved = [];
 try { saved = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { saved = []; }
 const boxes = qa('#m08-cl input');
 boxes.forEach(b => b.checked = saved.includes(+b.dataset.i));
 const upd = () => {
  const on = boxes.filter(b => b.checked).map(b => +b.dataset.i);
  try { localStorage.setItem(KEY, JSON.stringify(on)); } catch (e) { /* 无痕模式等 */ }
  $('m08-cl-bar').style.width = (on.length / IT.length * 100) + '%';
  $('m08-cl-n').textContent = `${on.length} / ${IT.length} 项已确认`;
 };
 $('m08-cl').addEventListener('change', upd);
 $('m08-cl-clr').addEventListener('click', () => { boxes.forEach(b => b.checked = false); upd(); });
 upd();
});

})();
