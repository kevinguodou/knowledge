// 公共工具：所有演示共用
window.M = (() => {
  const $ = id => document.getElementById(id);
  const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 把 CSS 变量解析成画布能用的颜色
  const probe = document.createElement('i');
  probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  document.body.appendChild(probe);
  const col = v => { probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };
  const rgb = v => (col(v).match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);

  // 主题变化时通知画布重画
  const themeFns = [];
  const fire = () => themeFns.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  new MutationObserver(fire).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', fire);
  const onTheme = f => themeFns.push(f);

  // 宽度变化时重画（只看宽度，避免高度改变引起的循环）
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

  // 滑块：绑定 input 事件，返回一个可以手动触发的函数
  const range = (id, f) => {
    const el = $(id), out = document.querySelector(`output[for="${id}"]`);
    const h = () => f(+el.value, out, el);
    el.addEventListener('input', h);
    return h;
  };
  // 分段按钮组
  const seg = (id, f) => {
    const box = $(id), bs = [...box.querySelectorAll('button')];
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      bs.forEach(x => x.setAttribute('aria-pressed', x === b));
      f(b.dataset, b);
    });
  };

  const fmt = (x, d = 2) => Number.isFinite(x) ? x.toLocaleString('zh-CN', { maximumFractionDigits: d }) : '—';
  const pct = (x, d = 1) => Number.isFinite(x) ? (x * 100).toFixed(d) + '%' : '—';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  // SVG 按实际像素宽度绘制
  const svgSize = (svg, h) => {
    const w = Math.round(svg.getBoundingClientRect().width) || 600;
    const H = Math.round(typeof h === 'function' ? h(w) : h);
    svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
    svg.setAttribute('height', H);
    return [w, H];
  };
  const canvas = (cv, h) => {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.round(cv.getBoundingClientRect().width) || 600;
    const H = Math.round(typeof h === 'function' ? h(w) : h);
    cv.width = Math.round(w * dpr); cv.height = Math.round(H * dpr);
    cv.style.height = H + 'px';
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return [ctx, w, H, dpr];
  };
  const pt = (el, e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

  // 线性映射 + 折线
  const lin = (d0, d1, r0, r1) => x => r0 + (x - d0) / (d1 - d0) * (r1 - r0);
  const poly = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');

  // 用 10 为底的对数秒数 → 中文时长
  const lg = Math.log10;
  const time = L => {
    const s = 10 ** L;
    if (L < -6) return `${fmt(s * 1e9, 1)} 纳秒`;
    if (L < -3) return `${fmt(s * 1e6, 1)} 微秒`;
    if (L < 0) return `${fmt(s * 1e3, 1)} 毫秒`;
    if (s < 60) return `${fmt(s, 1)} 秒`;
    if (s < 3600) return `${fmt(s / 60, 1)} 分钟`;
    if (s < 86400) return `${fmt(s / 3600, 1)} 小时`;
    const Y = 3.156e7;
    if (s < Y) return `${fmt(s / 86400, 1)} 天`;
    const yl = L - lg(Y);
    if (yl < 4) return `${fmt(10 ** yl, 0)} 年`;
    if (yl < 8) return `${fmt(10 ** (yl - 4), 0)} 万年`;
    const U = lg(1.38e10);
    if (yl < U) return `${fmt(10 ** (yl - 8), 1)} 亿年`;
    const u = yl - U;
    if (u < 12) return `宇宙年龄的 ${cn(10 ** u)} 倍`;
    return `宇宙年龄的 10<sup>${fmt(Math.floor(u), 0)}</sup> 倍`;
  };
  // 大数字的中文写法
  const cn = x => {
    if (x < 1e4) return fmt(x, 0);
    if (x < 1e8) return fmt(x / 1e4, 1) + ' 万';
    if (x < 1e12) return fmt(x / 1e8, 1) + ' 亿';
    if (x < 1e16) return fmt(x / 1e12, 1) + ' 万亿';
    const e = Math.floor(lg(x));
    return `${(x / 10 ** e).toFixed(1)} × 10<sup>${e}</sup>`;
  };

  // 只在演示进入视口时运行动画
  const visible = (el, f) => new IntersectionObserver(es => es.forEach(e => f(e.isIntersecting))).observe(el);

  const keyClick = (root, sel) => root.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest(sel)) { e.preventDefault(); e.target.closest(sel).dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });

  // 术语表：M.term('key', {n:'名称', d:'大白话解释', a:'打个比方', m:'M03'})
  const terms = {};
  const term = (k, v) => { terms[k] = v; };

  return { terms, term, $, RM, col, rgb, onTheme, watch, safe, range, seg, fmt, pct, esc, clamp, gauss, svgSize, canvas, pt, lin, poly, time, cn, visible, keyClick };
})();
