/* =============================================================================
 * 数学全景地图 · 交互实验室框架 (core.js)
 * -----------------------------------------------------------------------------
 * 每个知识点用 defineLab(topicId, spec) 注册一个实验室：
 *
 *   defineLab('geometry', {
 *     title:   '单位圆实验台',                       // 实验室名称
 *     intro:   '一句话看懂（可含 <b> 等 HTML）',
 *     steps:   ['动手步骤 1', '步骤 2'],              // 或 { modeId: [...] } 按模式区分
 *     modes:   [{ id: 'circle', label: '单位圆' }],  // 可选：多个模式 → 顶部标签页
 *     missions:[{ id: 'm1', text: '闯关任务描述' }],  // 由实验调用 api.complete('m1') 判定完成
 *     setup(api) { ... }                             // 每次挂载 / 切换模式 / 重置时调用
 *   });
 *
 * setup 内只通过 api 与外界交互（控件、画布、指针、任务、提示），不要直接操作 DOM。
 * ========================================================================== */
(function (root) {
  'use strict';

  const COLORS = {
    bg: '#070b14',
    panel: '#0f172a',
    grid: 'rgba(148,163,184,0.10)',
    gridStrong: 'rgba(148,163,184,0.22)',
    axis: 'rgba(148,163,184,0.55)',
    text: '#e2e8f0',
    muted: '#94a3b8',
    dim: '#64748b',
    faint: '#334155',
    sky: '#38bdf8',
    blue: '#60a5fa',
    cyan: '#22d3ee',
    teal: '#2dd4bf',
    emerald: '#34d399',
    green: '#4ade80',
    lime: '#a3e635',
    amber: '#fbbf24',
    yellow: '#facc15',
    orange: '#fb923c',
    rose: '#fb7185',
    red: '#f87171',
    pink: '#f472b6',
    violet: '#a78bfa',
    purple: '#c084fc',
    indigo: '#818cf8'
  };
  const FONT = "'Noto Sans SC','PingFang SC','Microsoft YaHei','Inter',sans-serif";
  const MONO = "'JetBrains Mono',ui-monospace,Menlo,monospace";

  /* ------------------------------------------------------------------ util */
  const util = {
    clamp: (x, a, b) => Math.min(b, Math.max(a, x)),
    lerp: (a, b, t) => a + (b - a) * t,
    /** 数字格式化：d 位小数，处理 -0 与非有限值 */
    fmt(x, d = 2) {
      if (typeof x === 'bigint') return x.toString();
      if (!Number.isFinite(x)) return Number.isNaN(x) ? '—' : (x > 0 ? '∞' : '-∞');
      let s = x.toFixed(d);
      if (/^-0(\.0*)?$/.test(s)) s = s.slice(1);
      return s;
    },
    /** 去掉末尾多余 0 的格式化 */
    trim(x, d = 4) {
      if (!Number.isFinite(x)) return util.fmt(x);
      const v = +x.toFixed(d);
      return String(Object.is(v, -0) ? 0 : v);
    },
    randInt: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    rand: (a = 0, b = 1) => a + Math.random() * (b - a),
    gauss() {
      let u = 0, v = 0;
      while (!u) u = Math.random();
      while (!v) v = Math.random();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
    gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; },
    shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
    near: (a, b, tol = 1e-9) => Math.abs(a - b) <= tol,
    deg: r => r * 180 / Math.PI,
    rad: d => d * Math.PI / 180,
    hsl: (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`,
    /** 与 hex 颜色混合透明度：alpha('#38bdf8', 0.3) */
    alpha(hex, a) {
      const m = /^#?([0-9a-f]{6})$/i.exec(hex);
      if (!m) return hex;
      const n = parseInt(m[1], 16);
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    },
    esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  };

  function niceStep(range, target = 6) {
    const raw = Math.abs(range) / target;
    if (!(raw > 0) || !Number.isFinite(raw)) return 1;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const n = raw / mag;
    return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
  }

  /* -------------------------------------------------------------- graphics */
  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function makeGraphics(ctx, W, H) {
    const P = p => (Array.isArray(p) ? p : [p.x, p.y]);
    const finishShape = o => {
      if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(o.rule || 'nonzero'); }
      if (o.stroke) {
        ctx.strokeStyle = o.stroke;
        ctx.lineWidth = o.width ?? 1.5;
        ctx.setLineDash(o.dash || []);
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    };

    const g = {
      ctx, W, H,
      clear(color = COLORS.bg) {
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      },
      line(x1, y1, x2, y2, o = {}) {
        ctx.save();
        ctx.globalAlpha = o.alpha ?? 1;
        ctx.strokeStyle = o.color || COLORS.muted;
        ctx.lineWidth = o.width ?? 1.5;
        ctx.setLineDash(o.dash || []);
        ctx.lineCap = o.cap || 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.restore();
      },
      arrow(x1, y1, x2, y2, o = {}) {
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
        if (!(len > 0.5)) return;
        const w = o.width ?? 2;
        const head = Math.min(o.head ?? Math.max(7, w * 3.2), len * 0.6);
        const ux = dx / len, uy = dy / len;
        const bx = x2 - ux * head, by = y2 - uy * head;
        ctx.save();
        ctx.globalAlpha = o.alpha ?? 1;
        ctx.strokeStyle = ctx.fillStyle = o.color || COLORS.text;
        ctx.lineWidth = w;
        ctx.lineCap = 'round';
        ctx.setLineDash(o.dash || []);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(bx + ux * 0.5, by + uy * 0.5);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(bx - uy * head * 0.5, by + ux * head * 0.5);
        ctx.lineTo(bx + uy * head * 0.5, by - ux * head * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      },
      circle(x, y, r, o = {}) {
        if (!(r > 0)) return;
        ctx.save();
        ctx.globalAlpha = o.alpha ?? 1;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        finishShape(o);
        ctx.restore();
      },
      dot(x, y, r = 4, color = COLORS.amber) { g.circle(x, y, r, { fill: color }); },
      rect(x, y, w, h, o = {}) {
        ctx.save();
        ctx.globalAlpha = o.alpha ?? 1;
        ctx.beginPath();
        roundRectPath(ctx, x, y, w, h, o.radius || 0);
        finishShape(o);
        ctx.restore();
      },
      /** 多边形：pts 为 [[x,y],...] 或 [{x,y},...]；有 fill 时自动闭合 */
      poly(pts, o = {}) {
        if (!pts || pts.length < 2) return;
        ctx.save();
        ctx.globalAlpha = o.alpha ?? 1;
        ctx.beginPath();
        pts.forEach((p, i) => { const [x, y] = P(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        if (o.close ?? !!o.fill) ctx.closePath();
        finishShape(o);
        ctx.restore();
      },
      /** 折线（不闭合）：o.color / o.width / o.dash */
      polyline(pts, o = {}) {
        g.poly(pts, { stroke: o.color || COLORS.sky, width: o.width ?? 2, dash: o.dash, alpha: o.alpha, close: false });
      },
      /** 圆弧，角度用数学约定（弧度、从 +x 轴逆时针、屏幕 y 向下已自动处理）。o.fill 时画扇形 */
      arc(x, y, r, a0, a1, o = {}) {
        if (!(r > 0)) return;
        ctx.save();
        ctx.globalAlpha = o.alpha ?? 1;
        ctx.beginPath();
        if (o.fill) ctx.moveTo(x, y);
        ctx.arc(x, y, r, -a0, -a1, a1 > a0);
        if (o.fill) ctx.closePath();
        finishShape({ fill: o.fill, stroke: o.stroke ?? o.color ?? (o.fill ? null : COLORS.amber), width: o.width, dash: o.dash });
        ctx.restore();
      },
      text(s, x, y, o = {}) {
        s = String(s);
        const size = o.size || 12;
        ctx.save();
        ctx.font = `${o.weight || 500} ${size}px ${o.mono ? MONO : FONT}`;
        ctx.textAlign = o.align || 'left';
        ctx.textBaseline = o.baseline || 'middle';
        if (o.bg) {
          const w = ctx.measureText(s).width, h = size + 8;
          const bx = x - (ctx.textAlign === 'center' ? w / 2 : ctx.textAlign === 'right' ? w : 0) - 5;
          const by = ctx.textBaseline === 'middle' ? y - h / 2 : ctx.textBaseline === 'top' ? y - 4 : y - h + 4;
          ctx.globalAlpha = o.bgAlpha ?? 0.85;
          ctx.beginPath();
          roundRectPath(ctx, bx, by, w + 10, h, 6);
          ctx.fillStyle = o.bg;
          ctx.fill();
        }
        ctx.globalAlpha = o.alpha ?? 1;
        ctx.fillStyle = o.color || COLORS.text;
        ctx.fillText(s, x, y);
        ctx.restore();
      },
      measure(s, o = {}) {
        ctx.save();
        ctx.font = `${o.weight || 500} ${o.size || 12}px ${o.mono ? MONO : FONT}`;
        const w = ctx.measureText(String(s)).width;
        ctx.restore();
        return w;
      },
      /**
       * 坐标系：把数学坐标映射到画布。
       * o: { xmin,xmax,ymin,ymax, left,top,width,height | pad,right,bottom, equal }
       * equal:true 保持 x、y 单位长度相同（画圆不会变椭圆）。
       */
      coords(o = {}) {
        const pad = o.pad ?? 28;
        const left = o.left ?? pad, top = o.top ?? pad;
        const width = o.width ?? (W - left - (o.right ?? pad));
        const height = o.height ?? (H - top - (o.bottom ?? pad));
        let xmin = o.xmin ?? -5, xmax = o.xmax ?? 5, ymin = o.ymin ?? -5, ymax = o.ymax ?? 5;
        let sx = width / (xmax - xmin), sy = height / (ymax - ymin);
        if (o.equal) {
          const s = Math.min(sx, sy);
          const cx = (xmin + xmax) / 2, cy = (ymin + ymax) / 2;
          const hw = width / s / 2, hh = height / s / 2;
          xmin = cx - hw; xmax = cx + hw; ymin = cy - hh; ymax = cy + hh;
          sx = sy = s;
        }
        const X = x => left + (x - xmin) * sx;
        const Y = y => top + (ymax - y) * sy;
        const labelOf = v => { const t = +v.toFixed(6); return String(Object.is(t, -0) ? 0 : t); };
        const cs = {
          xmin, xmax, ymin, ymax, left, top, width, height, sx, sy, X, Y,
          fromX: px => xmin + (px - left) / sx,
          fromY: py => ymax - (py - top) / sy,
          inside: (px, py) => px >= left && px <= left + width && py >= top && py <= top + height,
          clip(fn) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(left, top, width, height);
            ctx.clip();
            try { fn(); } finally { ctx.restore(); }
          },
          grid(step, oo = {}) {
            const xs = oo.xstep || step || niceStep(xmax - xmin, 8);
            const ys = oo.ystep || step || niceStep(ymax - ymin, 6);
            ctx.save();
            ctx.strokeStyle = oo.color || COLORS.grid;
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let x = Math.ceil(xmin / xs) * xs; x <= xmax + 1e-9; x += xs) { ctx.moveTo(X(x), top); ctx.lineTo(X(x), top + height); }
            for (let y = Math.ceil(ymin / ys) * ys; y <= ymax + 1e-9; y += ys) { ctx.moveTo(left, Y(y)); ctx.lineTo(left + width, Y(y)); }
            ctx.stroke();
            ctx.restore();
          },
          axes(oo = {}) {
            const color = oo.color || COLORS.axis;
            const y0 = Y(util.clamp(0, ymin, ymax));
            const x0 = X(util.clamp(0, xmin, xmax));
            g.line(left, y0, left + width, y0, { color, width: 1.2 });
            g.line(x0, top, x0, top + height, { color, width: 1.2 });
            if (oo.ticks !== false) {
              const xs = oo.xstep || niceStep(xmax - xmin, oo.xticks || 8);
              const ys = oo.ystep || niceStep(ymax - ymin, oo.yticks || 6);
              const fx = oo.xfmt || labelOf, fy = oo.yfmt || labelOf;
              for (let x = Math.ceil(xmin / xs) * xs; x <= xmax + 1e-9; x += xs) {
                if (Math.abs(x) < xs * 1e-6 && oo.origin !== true) continue;
                g.line(X(x), y0 - 3, X(x), y0 + 3, { color, width: 1 });
                g.text(fx(x), X(x), y0 + 12, { size: 10, color: COLORS.dim, align: 'center', mono: true });
              }
              for (let y = Math.ceil(ymin / ys) * ys; y <= ymax + 1e-9; y += ys) {
                if (Math.abs(y) < ys * 1e-6) continue;
                g.line(x0 - 3, Y(y), x0 + 3, Y(y), { color, width: 1 });
                g.text(fy(y), x0 - 6, Y(y), { size: 10, color: COLORS.dim, align: 'right', mono: true });
              }
            }
            if (oo.xlabel) g.text(oo.xlabel, left + width - 2, y0 - 10, { size: 11, color: COLORS.muted, align: 'right' });
            if (oo.ylabel) g.text(oo.ylabel, x0 + 8, top + 8, { size: 11, color: COLORS.muted });
          },
          /** 画函数 y=f(x)；自动断开间断点 */
          plot(f, oo = {}) {
            const a = oo.from ?? xmin, b = oo.to ?? xmax;
            const n = oo.samples || Math.max(60, Math.ceil(Math.abs(X(b) - X(a)) / 2));
            ctx.save();
            if (oo.clip !== false) { ctx.beginPath(); ctx.rect(left, top, width, height); ctx.clip(); }
            ctx.strokeStyle = oo.color || COLORS.sky;
            ctx.lineWidth = oo.width ?? 2.2;
            ctx.globalAlpha = oo.alpha ?? 1;
            ctx.setLineDash(oo.dash || []);
            ctx.lineJoin = 'round';
            ctx.beginPath();
            let pen = false, prevY = null;
            for (let i = 0; i <= n; i++) {
              const x = a + (b - a) * i / n;
              const y = f(x);
              if (!Number.isFinite(y)) { pen = false; continue; }
              const py = Y(y);
              if (pen && prevY !== null && Math.abs(py - prevY) > height * 2) pen = false;
              const cy = util.clamp(py, top - height * 2, top + height * 3);
              pen ? ctx.lineTo(X(x), cy) : ctx.moveTo(X(x), cy);
              pen = true;
              prevY = py;
            }
            ctx.stroke();
            ctx.restore();
          },
          /** 填充曲线与 x 轴之间的区域 */
          fill(f, a, b, oo = {}) {
            const n = oo.samples || 120;
            ctx.save();
            ctx.beginPath();
            ctx.rect(left, top, width, height);
            ctx.clip();
            ctx.beginPath();
            ctx.moveTo(X(a), Y(0));
            for (let i = 0; i <= n; i++) {
              const x = a + (b - a) * i / n;
              const y = f(x);
              ctx.lineTo(X(x), Y(Number.isFinite(y) ? util.clamp(y, ymin - 10 * (ymax - ymin), ymax + 10 * (ymax - ymin)) : 0));
            }
            ctx.lineTo(X(b), Y(0));
            ctx.closePath();
            ctx.globalAlpha = oo.alpha ?? 1;
            ctx.fillStyle = oo.color || util.alpha(COLORS.sky, 0.25);
            ctx.fill();
            ctx.restore();
          },
          /** 参数曲线 (fx(t), fy(t))，t∈[t0,t1] */
          param(fx, fy, t0, t1, oo = {}) {
            const n = oo.samples || 200;
            const pts = [];
            for (let i = 0; i <= n; i++) {
              const t = t0 + (t1 - t0) * i / n;
              pts.push([X(fx(t)), Y(fy(t))]);
            }
            g.poly(pts, { stroke: oo.color || COLORS.sky, width: oo.width ?? 2, fill: oo.fill, dash: oo.dash, alpha: oo.alpha, close: !!oo.fill });
          },
          point(x, y, oo = {}) {
            g.circle(X(x), Y(y), oo.r || 4.5, { fill: oo.color || COLORS.amber, stroke: oo.stroke, width: oo.strokeWidth });
            if (oo.label) g.text(oo.label, X(x) + (oo.dx ?? 8), Y(y) + (oo.dy ?? -10), { size: oo.size || 11, color: oo.labelColor || oo.color || COLORS.text, bg: oo.bg, mono: oo.mono });
          },
          line(x1, y1, x2, y2, oo) { g.line(X(x1), Y(y1), X(x2), Y(y2), oo); },
          arrow(x1, y1, x2, y2, oo) { g.arrow(X(x1), Y(y1), X(x2), Y(y2), oo); },
          text(s, x, y, oo) { g.text(s, X(x), Y(y), oo); },
          poly(pts, oo) { g.poly(pts.map(p => { const [x, y] = P(p); return [X(x), Y(y)]; }), oo); },
          rect(x1, y1, x2, y2, oo) {
            const ax = X(Math.min(x1, x2)), ay = Y(Math.max(y1, y2));
            g.rect(ax, ay, Math.abs(X(x2) - X(x1)), Math.abs(Y(y2) - Y(y1)), oo);
          }
        };
        return cs;
      }
    };
    return g;
  }

  /* -------------------------------------------------------------- registry */
  const registry = Object.create(null);
  function define(id, spec) {
    if (!spec || typeof spec.setup !== 'function') throw new Error(`defineLab(${id}): 缺少 setup`);
    registry[id] = spec;
  }

  /* ---------------------------------------------------------------- api */
  function createApi(spec, env) {
    const frames = [];
    const cleanups = [];
    const pointer = {};
    const timers = [];
    const api = Object.assign({}, util, {
      id: env.id,
      spec,
      mode: env.mode,
      W: env.W,
      H: env.H,
      dpr: env.dpr || 1,
      ctx: env.ctx,
      C: COLORS,
      FONT,
      MONO,
      niceStep,
      g: makeGraphics(env.ctx, env.W, env.H),
      /** 跨模式切换 / 窗口缩放保留的数据；点“重置”或换知识点时清空 */
      store: env.store,
      /** 每帧回调 fn(dt 秒, t 累计秒) */
      frame(fn) { frames.push(fn); },
      /** 指针事件：{ down(p), move(p), up(p), leave() }；p = {x, y, down} 为画布 CSS 像素坐标 */
      pointer(h) { Object.assign(pointer, h); },
      setCursor(c) { env.setCursor && env.setCursor(c); },
      slider: o => env.ui.slider(o),
      button: (label, onClick, o = {}) => env.ui.button(label, onClick, o),
      choice: o => env.ui.choice(o),
      toggle: o => env.ui.toggle(o),
      input: o => env.ui.input(o),
      note: html => env.ui.note(html),
      /** 读数面板：[{ k: '名称', v: '值', c: '#颜色' }] */
      readout(items) { env.ui.readout(items || []); },
      /** 实时发现提示：tone = info | good | warn | bad */
      insight(html, tone = 'info') { env.ui.insight(html, tone); },
      complete(missionId) { env.complete(missionId); },
      isDone(missionId) { return env.isDone(missionId); },
      every(ms, fn) { const h = setInterval(fn, ms); timers.push(() => clearInterval(h)); return h; },
      timeout(ms, fn) { const h = setTimeout(fn, ms); timers.push(() => clearTimeout(h)); return h; },
      onDestroy(fn) { cleanups.push(fn); },
      /** 离屏画布（像素级绘制用）：返回 { canvas, ctx, width, height } */
      offscreen(w, h) { return env.offscreen(w, h); },
      /** 切换到另一个模式（会重新调用 setup） */
      switchMode(modeId) { env.switchMode && env.switchMode(modeId); }
    });
    api._frames = frames;
    api._pointer = pointer;
    api._destroy = () => {
      timers.forEach(f => f());
      cleanups.forEach(f => { try { f(); } catch (e) { console.error(e); } });
    };
    return api;
  }

  /* ------------------------------------------------------ missions storage */
  const MKEY = 'math_map_missions_v1';
  let missionDB = {};
  try { missionDB = JSON.parse(root.localStorage && root.localStorage.getItem(MKEY) || '{}') || {}; } catch (e) { missionDB = {}; }
  const saveMissions = () => { try { root.localStorage.setItem(MKEY, JSON.stringify(missionDB)); } catch (e) { /* ignore */ } };
  const doneSet = tid => new Set(missionDB[tid] || []);

  function progress(tid) {
    const spec = registry[tid];
    const total = spec && spec.missions ? spec.missions.length : 0;
    if (!total) return { done: 0, total: 0 };
    const ds = doneSet(tid);
    return { done: spec.missions.filter(m => ds.has(m.id)).length, total };
  }

  /* ------------------------------------------------------------ DOM mount */
  const hooks = {
    onProgress: null,      // (topicId, done, total) => void
    onMarkMastered: null,  // (topicId) => void
    isMastered: null       // (topicId) => boolean
  };

  let cur = null;           // { id, spec, mode, store, api, raf }
  let pointerBound = false;

  const $ = id => root.document.getElementById(id);
  function h(tag, cls, html) {
    const el = root.document.createElement(tag);
    if (cls) el.className = cls;
    if (html != null) el.innerHTML = html;
    return el;
  }

  const TONES = {
    info: 'bg-sky-500/10 border-sky-400/30 text-sky-100',
    good: 'bg-emerald-500/10 border-emerald-400/40 text-emerald-100',
    warn: 'bg-amber-500/10 border-amber-400/40 text-amber-100',
    bad: 'bg-rose-500/10 border-rose-400/40 text-rose-100'
  };
  const TONE_ICON = { info: '🔍', good: '✅', warn: '⚠️', bad: '❗' };

  function makeDomUI(controlsEl) {
    let lastReadout = '', lastInsight = '';
    const decOf = step => (String(step).split('.')[1] || '').length;
    return {
      slider(o) {
        const step = o.step ?? 1;
        const fmtv = o.format || (v => util.fmt(v, decOf(step)) + (o.unit || ''));
        let val = o.value ?? o.min;
        const wrap = h('label', 'lab-slider flex items-center gap-2 text-slate-300 flex-1 min-w-[200px]');
        if (o.wide) wrap.classList.add('basis-full');
        const lab = h('span', 'shrink-0 text-slate-300', o.label);
        const input = h('input');
        input.type = 'range';
        input.min = o.min; input.max = o.max; input.step = step; input.value = val;
        input.className = 'flex-1 min-w-[80px] accent-sky-400 cursor-pointer';
        const out = h('span', 'font-mono-code font-bold text-sky-300 min-w-[3.2em] text-right whitespace-nowrap');
        out.textContent = fmtv(val);
        input.addEventListener('input', () => {
          val = +input.value;
          out.textContent = fmtv(val);
          o.onInput && o.onInput(val);
        });
        wrap.append(lab, input, out);
        controlsEl.appendChild(wrap);
        return {
          el: wrap,
          get value() { return val; },
          set value(v) { val = +v; input.value = v; out.textContent = fmtv(val); },
          set(v, fire = true) { this.value = v; if (fire && o.onInput) o.onInput(val); }
        };
      },
      button(label, onClick, o = {}) {
        const cls = o.primary
          ? 'px-3 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold transition'
          : 'px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 font-semibold transition';
        const b = h('button', cls);
        b.type = 'button';
        b.innerHTML = label;
        b.addEventListener('click', e => { e.preventDefault(); onClick && onClick(); });
        controlsEl.appendChild(b);
        return {
          el: b,
          set label(s) { b.innerHTML = s; },
          set disabled(d) { b.disabled = !!d; b.classList.toggle('opacity-40', !!d); b.classList.toggle('pointer-events-none', !!d); }
        };
      },
      choice(o) {
        const opts = o.options.map(x => (typeof x === 'object' ? x : { value: x, label: String(x) }));
        let val = o.value ?? opts[0].value;
        const wrap = h('div', 'flex items-center gap-2 flex-wrap');
        if (o.label) wrap.appendChild(h('span', 'text-slate-300 shrink-0', o.label));
        const grp = h('div', 'inline-flex flex-wrap rounded-lg border border-slate-600 overflow-hidden');
        const btns = opts.map(op => {
          const b = h('button', 'px-2.5 py-1.5 font-semibold transition border-r border-slate-700 last:border-r-0', op.label);
          b.type = 'button';
          b.addEventListener('click', () => { set(op.value); o.onChange && o.onChange(op.value); });
          grp.appendChild(b);
          return { b, op };
        });
        function set(v) {
          val = v;
          btns.forEach(({ b, op }) => {
            const on = op.value === v;
            b.className = 'px-2.5 py-1.5 font-semibold transition border-r border-slate-700 last:border-r-0 ' +
              (on ? 'bg-sky-400 text-slate-950' : 'bg-slate-800 text-slate-200 hover:bg-slate-700');
          });
        }
        set(val);
        wrap.appendChild(grp);
        controlsEl.appendChild(wrap);
        return { el: wrap, get value() { return val; }, set value(v) { set(v); } };
      },
      toggle(o) {
        let val = !!o.value;
        const b = h('button', '');
        b.type = 'button';
        const paint = () => {
          b.className = 'px-3 py-1.5 rounded-lg font-semibold border transition ' +
            (val ? 'bg-emerald-400/20 text-emerald-200 border-emerald-400/50' : 'bg-slate-800 text-slate-300 border-slate-600 hover:bg-slate-700');
          b.innerHTML = `${val ? '☑' : '☐'} ${o.label}`;
        };
        paint();
        b.addEventListener('click', () => { val = !val; paint(); o.onChange && o.onChange(val); });
        controlsEl.appendChild(b);
        return { el: b, get value() { return val; }, set value(v) { val = !!v; paint(); } };
      },
      input(o) {
        const wrap = h('label', 'flex items-center gap-2 text-slate-300');
        if (o.label) wrap.appendChild(h('span', 'shrink-0', o.label));
        const inp = h('input', 'bg-slate-800 border border-slate-600 rounded-lg px-2.5 py-1.5 text-slate-100 font-mono-code focus:outline-none focus:border-sky-400');
        inp.type = 'text';
        inp.value = o.value ?? '';
        if (o.placeholder) inp.placeholder = o.placeholder;
        if (o.maxLength) inp.maxLength = o.maxLength;
        inp.style.width = (o.width || 140) + 'px';
        inp.style.userSelect = 'text';
        inp.addEventListener('input', () => o.onInput && o.onInput(inp.value));
        inp.addEventListener('keydown', e => e.stopPropagation());
        wrap.appendChild(inp);
        controlsEl.appendChild(wrap);
        return { el: wrap, get value() { return inp.value; }, set value(v) { inp.value = v; } };
      },
      note(html) {
        const n = h('div', 'text-slate-400 text-[11px] leading-relaxed basis-full', html);
        controlsEl.appendChild(n);
        return { el: n, set html(s) { n.innerHTML = s; } };
      },
      readout(items) {
        const html = items.map(it => {
          const c = it.c || COLORS.sky;
          return `<span class="inline-flex items-baseline gap-1.5 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700/80 text-[11.5px]">` +
            `<span style="color:${c}" class="font-semibold">${it.k}</span>` +
            `<span class="font-mono-code font-bold text-slate-100">${it.v}</span></span>`;
        }).join('');
        if (html === lastReadout) return;
        lastReadout = html;
        const el = $('lab-readout');
        el.innerHTML = html;
        el.classList.toggle('hidden', !items.length);
      },
      insight(html, tone) {
        const key = tone + '|' + html;
        if (key === lastInsight) return;
        lastInsight = key;
        const el = $('lab-insight');
        if (!html) { el.classList.add('hidden'); return; }
        el.className = `mx-3 mt-2 px-3 py-2 rounded-xl border text-[12.5px] leading-relaxed flex gap-2 ${TONES[tone] || TONES.info}`;
        el.innerHTML = `<span class="shrink-0">${TONE_ICON[tone] || '🔍'}</span><span>${html}</span>`;
      }
    };
  }

  function stepsFor(spec, mode) {
    if (!spec.steps) return [];
    if (Array.isArray(spec.steps)) return spec.steps;
    return spec.steps[mode] || spec.steps.default || [];
  }

  function renderGuide() {
    const { spec, id } = cur;
    $('lab-title').textContent = spec.title || '交互实验室';
    $('lab-intro').innerHTML = spec.intro || '';
    const steps = stepsFor(spec, cur.mode);
    $('lab-steps').innerHTML = steps.map((s, i) =>
      `<li class="flex gap-2"><span class="shrink-0 w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 text-[11px] font-bold flex items-center justify-center mt-0.5">${i + 1}</span><span>${s}</span></li>`
    ).join('');
    renderMissions();
    const tabs = $('lab-tabs');
    tabs.innerHTML = '';
    if (spec.modes && spec.modes.length > 1) {
      spec.modes.forEach(m => {
        const b = h('button', '', m.label);
        b.type = 'button';
        const on = m.id === cur.mode;
        b.className = 'px-2.5 py-1 rounded-lg text-[11.5px] font-bold border transition ' +
          (on ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700');
        b.addEventListener('click', () => switchMode(m.id));
        tabs.appendChild(b);
      });
      tabs.classList.remove('hidden');
    } else {
      tabs.classList.add('hidden');
    }
  }

  function renderMissions() {
    const { spec, id } = cur;
    const list = $('lab-missions');
    const ms = spec.missions || [];
    const ds = doneSet(id);
    list.innerHTML = ms.map(m => {
      const d = ds.has(m.id);
      return `<li class="flex gap-2 items-start ${d ? 'text-emerald-200' : 'text-slate-200'}">` +
        `<span class="shrink-0 mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center text-[11px] font-black ${d ? 'bg-emerald-400 border-emerald-300 text-slate-950' : 'border-slate-500 text-transparent'}">✓</span>` +
        `<span class="${d ? 'opacity-80' : ''}">${m.text}</span></li>`;
    }).join('');
    const p = progress(id);
    $('lab-mission-progress').textContent = p.total ? `${p.done} / ${p.total}` : '';
    const allDone = $('lab-all-done');
    if (p.total && p.done === p.total) {
      const mastered = hooks.isMastered ? hooks.isMastered(id) : false;
      allDone.innerHTML = `<div class="font-bold text-emerald-300">🎉 全部闯关完成！</div>` +
        `<div class="text-slate-300 mt-0.5">你已经亲手验证了这个知识点的核心规律。</div>` +
        (mastered ? '<div class="mt-2 text-emerald-300 font-semibold">已标记为掌握 ✓</div>'
          : '<button id="lab-mark-mastered" class="mt-2 px-3 py-1.5 rounded-lg bg-emerald-400 text-slate-950 font-bold hover:bg-emerald-300 transition">标记为已掌握</button>');
      allDone.classList.remove('hidden');
      const mb = $('lab-mark-mastered');
      if (mb) mb.addEventListener('click', () => { hooks.onMarkMastered && hooks.onMarkMastered(id); renderMissions(); });
    } else {
      allDone.classList.add('hidden');
    }
  }

  let toastTimer = 0;
  function toast(html) {
    const el = $('lab-toast');
    if (!el) return;
    el.innerHTML = html;
    el.classList.remove('opacity-0', '-translate-y-2');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('opacity-0', '-translate-y-2'), 2600);
  }

  function completeMission(mid) {
    if (!cur) return;
    const { id, spec } = cur;
    const m = (spec.missions || []).find(x => x.id === mid);
    if (!m) { console.warn(`[lab ${id}] 未知任务 ${mid}`); return; }
    const ds = doneSet(id);
    if (ds.has(mid)) return;
    ds.add(mid);
    missionDB[id] = [...ds];
    saveMissions();
    renderMissions();
    toast(`✅ 任务完成：${m.text}`);
    const p = progress(id);
    hooks.onProgress && hooks.onProgress(id, p.done, p.total);
  }

  function stopLoop() {
    if (cur && cur.raf) { cancelAnimationFrame(cur.raf); cur.raf = 0; }
  }

  function showError(e) {
    console.error(`[lab ${cur && cur.id}]`, e);
    const el = $('lab-insight');
    el.className = `mx-3 mt-2 px-3 py-2 rounded-xl border text-[12.5px] ${TONES.bad}`;
    el.textContent = '实验运行出错：' + (e && e.message ? e.message : e);
  }

  function bindPointer(canvas) {
    if (pointerBound) return;
    pointerBound = true;
    const pos = e => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top, down: !!(cur && cur.pdown) };
    };
    const call = (name, e) => {
      if (!cur || !cur.api) return;
      const fn = cur.api._pointer[name];
      if (!fn) return;
      try { fn(pos(e), e); } catch (err) { showError(err); }
    };
    canvas.addEventListener('pointerdown', e => {
      if (!cur) return;
      cur.pdown = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      call('down', e);
    });
    canvas.addEventListener('pointermove', e => call('move', e));
    const end = e => {
      if (!cur || !cur.pdown) return;
      cur.pdown = false;
      call('up', e);
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('pointerleave', e => { if (cur && !cur.pdown && cur.api && cur.api._pointer.leave) cur.api._pointer.leave(); });
  }

  function build() {
    stopLoop();
    if (cur.api) { cur.api._destroy(); cur.api = null; }
    const canvas = $('lab-canvas');
    const controls = $('lab-controls');
    controls.innerHTML = '';
    $('lab-readout').innerHTML = '';
    $('lab-readout').classList.add('hidden');
    $('lab-insight').classList.add('hidden');
    $('lab-insight').innerHTML = '';

    const stage = canvas.parentElement.getBoundingClientRect();
    const W = Math.max(240, Math.round(stage.width));
    const Hh = Math.max(200, Math.round(stage.height));
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(Hh * dpr);
    canvas.style.cursor = 'default';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bindPointer(canvas);

    const ui = makeDomUI(controls);
    const env = {
      id: cur.id, mode: cur.mode, W, H: Hh, dpr, ctx, store: cur.store, ui,
      complete: completeMission,
      isDone: mid => doneSet(cur.id).has(mid),
      setCursor: c => { canvas.style.cursor = c; },
      offscreen(w, hh) {
        const c = root.document.createElement('canvas');
        c.width = w; c.height = hh;
        return { canvas: c, ctx: c.getContext('2d'), width: w, height: hh };
      },
      switchMode
    };
    const api = createApi(cur.spec, env);
    cur.api = api;
    try {
      cur.spec.setup(api);
    } catch (e) {
      showError(e);
      return;
    }
    if (!controls.children.length) controls.classList.add('hidden'); else controls.classList.remove('hidden');
    let last = 0, t = 0;
    const loop = ts => {
      if (!cur || cur.api !== api) return;
      const dt = last ? Math.min(0.05, (ts - last) / 1000) : 1 / 60;
      last = ts;
      t += dt;
      try {
        for (const f of api._frames) f(dt, t);
      } catch (e) {
        showError(e);
        return;
      }
      cur.raf = requestAnimationFrame(loop);
    };
    if (api._frames.length) cur.raf = requestAnimationFrame(loop);
  }

  function switchMode(modeId) {
    if (!cur || cur.mode === modeId) return;
    cur.mode = modeId;
    renderGuide();
    build();
  }

  function mount(topicId, opts = {}) {
    unmount();
    const spec = registry[topicId];
    if (!spec) {
      cur = null;
      $('lab-title').textContent = '实验室建设中';
      $('lab-intro').textContent = '';
      $('lab-steps').innerHTML = '';
      $('lab-missions').innerHTML = '';
      return false;
    }
    cur = {
      id: topicId,
      spec,
      mode: opts.mode || (spec.modes && spec.modes[0] ? spec.modes[0].id : 'default'),
      store: {},
      api: null,
      raf: 0
    };
    renderGuide();
    build();
    return true;
  }

  function unmount() {
    if (!cur) return;
    stopLoop();
    if (cur.api) cur.api._destroy();
    cur.api = null;
    cur = null;
  }

  /** 重新挂载当前实验（窗口尺寸变化时），保留模式与 store */
  function remount() {
    if (!cur) return;
    const id = cur.id, mode = cur.mode, store = cur.store;
    stopLoop();
    if (cur.api) cur.api._destroy();
    cur = { id, spec: registry[id], mode, store, api: null, raf: 0 };
    build();
  }

  /** 重置当前实验：清空 store，保留模式 */
  function reset() {
    if (!cur) return;
    cur.store = {};
    build();
  }

  function resetMissions(tid) {
    delete missionDB[tid];
    saveMissions();
    if (cur && cur.id === tid) renderMissions();
    const p = progress(tid);
    hooks.onProgress && hooks.onProgress(tid, p.done, p.total);
  }

  root.MathLabs = {
    define, mount, unmount, remount, reset, progress, resetMissions, hooks,
    refreshMissions: () => cur && renderMissions(),
    has: id => !!registry[id],
    list: () => Object.keys(registry),
    get: id => registry[id],
    current: () => cur && cur.id,
    COLORS, util,
    _createApi: createApi,
    _makeGraphics: makeGraphics,
    _registry: registry
  };
  root.defineLab = define;
})(typeof window !== 'undefined' ? window : globalThis);
