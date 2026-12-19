// 公共工具：所有演示共用
window.M = (() => {
 const $ = id => document.getElementById(id);
 const qa = (s, r = document) => [...r.querySelectorAll(s)];
 const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
 const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
 const fmt = (x, d = 0) => Number.isFinite(x) ? x.toLocaleString('zh-CN', {maximumFractionDigits: d, minimumFractionDigits: 0}) : '—';
 const pct = (x, d = 1) => Number.isFinite(x) ? (x * 100).toFixed(d) + '%' : '—';
 const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
 const NS = 'http://www.w3.org/2000/svg';
 // 生成 SVG 元素：S('rect', {x:1}, parent)
 const S = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) { if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
  if (parent) parent.appendChild(e);
  return e;
 };
 // 按实际像素宽度设定 viewBox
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
 const safe = (id, f) => {
  try { f(); } catch (e) {
   console.error(id, e);
   const d = $(id);
   if (d) d.insertAdjacentHTML('beforeend', '<p class="err">这个演示没能加载，刷新页面再试一次。</p>');
  }
 };
 // 滑块：绑定 input 事件，返回可手动触发的函数
 const range = (id, f) => {
  const el = $(id), out = document.querySelector(`output[for="${id}"]`);
  const h = () => f(+el.value, out, el);
  el.addEventListener('input', h);
  return h;
 };
 // 分段按钮组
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
 const chip = id => { const m = mod(id); return `<a class="mc" href="#${id}" title="${esc(m.name)}">${m.n} ${m.short}</a>`; };
 // 正态分布：累积与分位数
 const erf = x => { const t = 1 / (1 + .3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
 const ncdf = z => .5 * (1 + erf(z / Math.SQRT2));
 const nq = p => { // Acklam 近似
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-.007784894002430293, -.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [.007784695709041462, .3224671290700398, 2.445134137142996, 3.754408661907416];
  const pl = .02425; let q, r;
  if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - pl) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  q = p - .5; r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
 };
 return {$, qa, RM, esc, clamp, fmt, pct, gauss, S, svgSize, watch, safe, range, seg, lin, poly, mod, chip, ncdf, nq};
})();

// ===== 二级 / 三级模块：从数据渲染到每个模块的 .subs 容器 =====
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

// ===== 术语悬停 =====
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
