// 公共工具：所有演示共用（依赖 data.js 里的 D）
window.M = (() => {
 const $ = id => document.getElementById(id);
 const qa = (s, r = document) => [...r.querySelectorAll(s)];
 const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
 const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
 const fmt = (x, d = 0) => Number.isFinite(x) ? x.toLocaleString('zh-CN', {maximumFractionDigits: d, minimumFractionDigits: 0}) : '—';
 const pct = (x, d = 1) => Number.isFinite(x) ? (x * 100).toFixed(d) + '%' : '—';
 const sleep = ms => new Promise(r => setTimeout(r, RM() ? 0 : ms));
 // 可复现的伪随机数：M.rng(42)() → [0,1)
 const rng = seed => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
 const NS = 'http://www.w3.org/2000/svg';
 // 生成 SVG 元素：S('rect', {x:1, text:'…'}, parent)
 const S = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) { if (k === 'text') e.textContent = attrs[k]; else if (attrs[k] != null) e.setAttribute(k, attrs[k]); }
  if (parent) parent.appendChild(e);
  return e;
 };
 // 按实际像素宽度设定 viewBox，返回 [w, H]
 const svgSize = (svg, h) => {
  const w = Math.round(svg.getBoundingClientRect().width) || 600;
  const H = Math.round(typeof h === 'function' ? h(w) : h);
  svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
  svg.setAttribute('height', H);
  return [w, H];
 };
 // 宽度变化时重画
 const sizeObs = new ResizeObserver(es => es.forEach(e => {
  const el = e.target, w = Math.round(e.contentRect.width);
  if (w && w !== el._w) { el._w = w; if (el._rs) el._rs(); }
 }));
 const watch = (el, f) => { el._rs = f; sizeObs.observe(el); };
 // 每个演示都包一层：出错只影响自己
 const safe = (id, f) => {
  try { f(); } catch (e) {
   console.error(id, e);
   const d = $(id);
   if (d) d.insertAdjacentHTML('beforeend', '<p class="err">这个演示没能加载，刷新页面再试一次。</p>');
  }
 };
 // 滑块：绑定 input 事件，返回可手动触发的函数；<output for="id"> 自动传入
 const range = (id, f) => {
  const el = $(id), out = document.querySelector(`output[for="${id}"]`);
  const h = () => f(+el.value, out, el);
  el.addEventListener('input', h);
  return h;
 };
 // 分段按钮组：容器 id，按钮带 data-*；点击时设 aria-pressed 并回调 f(dataset, btn)
 const seg = (id, f) => {
  const box = $(id);
  box.addEventListener('click', e => {
   const b = e.target.closest('button'); if (!b || !box.contains(b)) return;
   qa('button', box).forEach(x => x.setAttribute('aria-pressed', x === b));
   f(b.dataset, b);
  });
 };
 const lin = (d0, d1, r0, r1) => x => r0 + (x - d0) / (d1 - d0) * (r1 - r0);
 const poly = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
 const mod = id => D.MODULES.find(m => m.id === id);
 // 模块徽标链接：chip('m04') → 「04 存储」
 const chip = id => { const m = mod(id); return m ? `<a class="mc" href="#${id}" title="${esc(m.name)}">${m.n} ${m.short}</a>` : ''; };
 // 简易 SQL 着色（输入是纯文本）
 const KW = /\b(SELECT|FROM|WHERE|AND|OR|NOT|JOIN|INNER|LEFT|ON|GROUP|BY|ORDER|HAVING|LIMIT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|BEGIN|COMMIT|ROLLBACK|CREATE|TABLE|INDEX|PRIMARY|KEY|AS|IN|IS|NULL|DISTINCT|COUNT|SUM|AVG|MAX|MIN|BETWEEN|LIKE|EXPLAIN|START|TRANSACTION|FOR|SHARE)\b/g;
 const hl = sql => esc(sql)
  .replace(/(--[^\n]*)/g, '<span class="cm">$1</span>')
  .replace(/(&#39;[^&]*?&#39;)/g, '<span class="str">$1</span>')
  .replace(KW, '<span class="kw">$1</span>')
  .replace(/(?<![\w#])(\d+(?:\.\d+)?)(?![\w;])/g, '<span class="num">$1</span>');
 // 单步播放器：steps 个数、render(i)、按钮 id 前缀
 // 需要页面上有 #{p}-prev #{p}-next #{p}-play（可选 #{p}-reset）
 const stepper = (p, n, render, opt = {}) => {
  let i = 0, timer = null;
  const prev = $(p + '-prev'), next = $(p + '-next'), play = $(p + '-play'), reset = $(p + '-reset');
  const total = typeof n === 'function' ? n : () => n;
  const go = k => {
   i = clamp(k, 0, total() - 1); render(i);
   if (prev) prev.disabled = i === 0;
   if (next) next.disabled = i >= total() - 1;
  };
  const stop = () => { clearInterval(timer); timer = null; if (play) { play.setAttribute('aria-pressed', 'false'); play.textContent = '自动播放'; } };
  if (prev) prev.onclick = () => { stop(); go(i - 1); };
  if (next) next.onclick = () => { stop(); go(i + 1); };
  if (reset) reset.onclick = () => { stop(); go(0); };
  if (play) play.onclick = () => {
   if (timer) return stop();
   if (i >= total() - 1) go(0);
   play.setAttribute('aria-pressed', 'true'); play.textContent = '暂停';
   timer = setInterval(() => { if (i >= total() - 1) stop(); else go(i + 1); }, opt.ms || 1600);
  };
  go(0);
  return {go, stop, get i() { return i; }};
 };
 return {$, qa, RM, esc, clamp, fmt, pct, sleep, rng, S, svgSize, watch, safe, range, seg, lin, poly, mod, chip, hl, stepper};
})();

// ===== 二级 / 三级模块：从 D.MODULES 渲染到每个模块的 .subs 容器 =====
M.safe('subs', () => {
 D.MODULES.forEach(m => {
  const box = document.querySelector(`#${m.id} .subs`);
  if (!box) return;
  box.innerHTML = m.subs.map(s => `<details>
   <summary><b>${s.n}</b><span>${s.name}</span><i>${s.items.length} 项</i></summary>
   <ul>${s.items.map((it, i) => `<li><code>${s.n}.${i + 1}</code>${it}</li>`).join('')}</ul>
   ${s.rq ? `<p class="rq"><b>研究问题</b>　${s.rq}</p>` : ''}
  </details>`).join('');
  const tools = document.createElement('div');
  tools.className = 'subtools';
  tools.innerHTML = '<button class="lnk" type="button">全部展开</button>';
  box.after(tools);
  tools.firstChild.addEventListener('click', e => {
   const ds = M.qa('details', box), open = !ds.every(d => d.open);
   ds.forEach(d => d.open = open);
   e.target.textContent = open ? '全部收起' : '全部展开';
  });
 });
});

// ===== 术语悬停：<span class="t" data-k="mvcc">MVCC</span> =====
M.safe('tip', () => {
 const tip = document.createElement('div');
 tip.id = 'tip'; tip.setAttribute('role', 'tooltip');
 document.body.appendChild(tip);
 let cur = null;
 const show = el => {
  const t = D.TERMS[el.dataset.k]; if (!t) return;
  cur = el;
  tip.innerHTML = `<b>${t[0]}</b>${t[1]}${t[2] ? `<i>${t[2]}</i>` : ''}`;
  tip.classList.add('on');
  const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  let x = M.clamp(r.left + r.width / 2 - tw / 2, 12, innerWidth - tw - 12);
  let y = r.bottom + 8; if (y + th > innerHeight - 8) y = r.top - th - 8;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
  el.setAttribute('aria-expanded', 'true');
 };
 const hide = () => { tip.classList.remove('on'); if (cur) cur.setAttribute('aria-expanded', 'false'); cur = null; };
 const prep = () => M.qa('.t:not([tabindex])').forEach(el => { el.tabIndex = 0; el.setAttribute('aria-expanded', 'false'); });
 prep(); new MutationObserver(prep).observe(document.body, {childList: true, subtree: true});
 document.addEventListener('mouseover', e => { const el = e.target.closest('.t'); if (el && el !== cur) show(el); else if (!el && cur && e.target !== tip) hide(); });
 document.addEventListener('focusin', e => { const el = e.target.closest('.t'); if (el) show(el); });
 document.addEventListener('focusout', e => { if (e.target.closest('.t')) hide(); });
 document.addEventListener('click', e => { const el = e.target.closest('.t'); if (el) { if (cur === el) hide(); else show(el); } else hide(); });
 addEventListener('scroll', hide, {passive: true});
 document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
});

// ===== 导航：滚动时标出当前章节 =====
M.safe('nav', () => {
 const links = M.qa('nav.links a[href^="#"]');
 const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
 const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { links.forEach(a => a.classList.remove('on')); const a = map.get(e.target.id); if (a) { a.classList.add('on'); const sc = a.parentElement; sc.scrollLeft = a.offsetLeft - sc.clientWidth / 2 + a.offsetWidth / 2; } }
 }), {rootMargin: '-45% 0px -50% 0px'});
 map.forEach((a, id) => { const s = M.$(id); if (s) io.observe(s); });
});
