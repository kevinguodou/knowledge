// 术语弹窗 + 术语速查（最后加载：此时各模块都已注册完自己的术语）
{
const { $, esc, terms } = M;
const MODS = { M01: '信息与计算基础', M02: '数字电路与硬件实现', M03: '指令集与处理器架构', M04: '存储器与存储体系', M05: '计算机互连与输入输出', M06: '系统软件与操作系统', M07: '并行计算与异构系统', M08: '系统性能、功耗、可靠性与安全' };

// ---------- 弹窗 ----------
const pop = $('pop');
let cur = null, pinned = false, hideT = 0;
const prep = root => root.querySelectorAll('.t:not([tabindex])').forEach(el => {
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.setAttribute('aria-expanded', 'false');
  if (!terms[el.dataset.k]) { el.classList.add('t-miss'); el.removeAttribute('role'); el.tabIndex = -1; console.warn('术语缺少解释：', el.dataset.k); }
});
const place = el => {
  const r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
  const vw = document.documentElement.clientWidth, sx = scrollX, sy = scrollY;
  const x = Math.max(sx + 12, Math.min(r.left + sx, sx + vw - pw - 12));
  const below = r.bottom + ph + 16 <= innerHeight || r.top - ph - 8 < 0;
  pop.style.left = x + 'px';
  pop.style.top = (below ? r.bottom + sy + 8 : r.top + sy - ph - 8) + 'px';
};
const show = (el, pin) => {
  const k = el.dataset.k, t = terms[k];
  if (!t) return;
  clearTimeout(hideT);
  if (cur && cur !== el) cur.setAttribute('aria-expanded', 'false');
  cur = el; pinned = !!pin;
  el.setAttribute('aria-expanded', 'true');
  pop.innerHTML = `<b>${esc(t.n)}</b><p>${esc(t.d)}</p>${t.a ? `<p class="an">${esc(t.a)}</p>` : ''}<small>${esc(t.m || '')} ${esc(MODS[t.m] || '')} · <a href="#g-${esc(k)}">在术语速查中查看</a></small>`;
  pop.hidden = false;
  place(el);
};
const hide = () => { clearTimeout(hideT); if (cur) cur.setAttribute('aria-expanded', 'false'); cur = null; pinned = false; pop.hidden = true; };
const later = () => { clearTimeout(hideT); hideT = setTimeout(() => { if (!pinned) hide(); }, 220); };

document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const el = e.target.closest('.t');
  if (el && terms[el.dataset.k]) { if (!pinned || cur !== el) show(el); }
  else if (e.target.closest('#pop')) clearTimeout(hideT);
});
document.addEventListener('pointerout', e => {
  if (e.pointerType !== 'mouse' || pinned) return;
  if (e.target.closest('.t') || e.target.closest('#pop')) later();
});
document.addEventListener('click', e => {
  const el = e.target.closest('.t');
  if (el && terms[el.dataset.k]) {
    e.preventDefault(); e.stopPropagation();
    if (cur === el && pinned) hide(); else show(el, true);
    return;
  }
  if (e.target.closest('#pop a')) { hide(); return; }
  if (!e.target.closest('#pop') && !pop.hidden) hide();
}, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !pop.hidden) { const c = cur; hide(); c?.focus(); return; }
  const el = e.target.closest?.('.t');
  if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (cur === el && pinned) hide(); else show(el, true); }
});
document.addEventListener('focusin', e => {
  const el = e.target.closest?.('.t');
  if (el && el.matches(':focus-visible') && terms[el.dataset.k]) show(el);
  else if (!e.target.closest?.('#pop') && !pinned) hide();
});
addEventListener('resize', () => { if (!pop.hidden) hide(); });

prep(document);
let raf = 0;
const moT = new MutationObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => prep(document)); });
moT.observe(document.body, { childList: true, subtree: true });

// ---------- 术语速查 ----------
M.safe('glossary', () => {
  const list = $('g-list'), q = $('g-q'), n = $('g-n');
  let mod = '';
  const all = Object.entries(terms).sort((a, b) => (a[1].m || '').localeCompare(b[1].m || ''));
  const render = () => {
    const s = q.value.trim().toLowerCase();
    const hit = all.filter(([k, t]) => (!mod || t.m === mod) && (!s || [k, t.n, t.d, t.a].join(' ').toLowerCase().includes(s)));
    const groups = {};
    hit.forEach(e => (groups[e[1].m] ||= []).push(e));
    list.innerHTML = Object.keys(MODS).filter(m => groups[m]).map(m =>
      `<h3 class="gh"><b>${m}</b>${MODS[m]}</h3><dl class="gl">${groups[m].map(([k, t]) =>
        `<div class="gi" id="g-${esc(k)}"><dt>${esc(t.n)}</dt><dd>${esc(t.d)}</dd>${t.a ? `<dd class="an">${esc(t.a)}</dd>` : ''}</div>`).join('')}</dl>`).join('')
      || '<p>没有找到。换个关键词试试，比如“缓存”“锁”“地址”。</p>';
    n.textContent = s || mod ? `找到 ${hit.length} 个，共 ${all.length} 个术语` : `共 ${all.length} 个术语`;
  };
  q.addEventListener('input', render);
  M.seg('g-mod', d => { mod = d.m; render(); });
  render();
  // 从弹窗跳到术语时，清掉筛选，保证目标存在
  const jump = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    if (!h.startsWith('g-') || $(h)) return;
    q.value = ''; mod = '';
    $('g-mod').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === 0));
    render(); $(h)?.scrollIntoView();
  };
  addEventListener('hashchange', jump);
  jump();
});
}
