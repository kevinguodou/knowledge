// 案例（7）、路线与资料（8–9）、研究问题（12）、术语
(() => {
const {$, qa, esc, safe, seg, chip, mod} = M;

// ===== 7 案例 =====
safe('cases', () => {
 let cur = 0;
 $('cs-tabs').innerHTML = D.CASES.map((c, i) => `<button class="b sm" data-i="${i}" aria-pressed="${i === 0}">${c.name}</button>`).join('');
 const show = i => {
  cur = i;
  const c = D.CASES[i];
  qa('#cs-tabs button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $('cs-body').innerHTML = `<h3 style="margin-bottom:4px">${c.name}<span class="mute" style="font-size:.7em;font-weight:400">　${c.sub}</span></h3>` +
   Object.entries(c.f).map(([k, v]) => `<dl class="cfield"><dt>${k === '可迁移' ? '可迁移经验' : k}</dt><dd${k === '局限' ? ' class="mute"' : ''}>${v}</dd></dl>`).join('') +
   `<p style="margin-top:8px">主要检验：${c.mods.map(chip).join('')}</p>`;
  qa('#cs-mx tbody tr').forEach((tr, k) => tr.classList.toggle('sel', k === i));
 };
 $('cs-mx').innerHTML = `<thead><tr><th></th>${D.MODULES.map(m => `<th title="${m.name}">${m.n}</th>`).join('')}</tr></thead><tbody>${D.CASES.map((c, i) => `<tr data-i="${i}" style="cursor:pointer"><td>${c.name}</td>${D.MODULES.map(m => `<td>${c.mods.includes(m.id) ? '<span class="d"></span>' : ''}</td>`).join('')}</tr>`).join('')}</tbody>`;
 $('cs-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
 $('cs-mx').addEventListener('click', e => { const tr = e.target.closest('tr[data-i]'); if (tr) show(+tr.dataset.i); });
 show(0);
 // 模板清单（勾选状态存在本地）
 const KEY = 'pd-case-tpl';
 let st = []; try { st = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
 $('cs-tpl').innerHTML = D.CASE_TPL.map((t, i) => `<li><label class="chk"><input type="checkbox" data-i="${i}"${st[i] ? ' checked' : ''}> <span><b class="red serif">${i + 1}</b>　${t}</span></label></li>`).join('');
 const cnt = () => { const n = qa('#cs-tpl input').filter(x => x.checked).length; $('cs-tpl-n').innerHTML = `已完成 ${n} / ${D.CASE_TPL.length} 项${n ? '　<button class="lnk" id="cs-clr">清空</button>' : ''}`; const c = $('cs-clr'); if (c) c.onclick = () => { qa('#cs-tpl input').forEach(x => x.checked = false); save(); }; };
 const save = () => { try { localStorage.setItem(KEY, JSON.stringify(qa('#cs-tpl input').map(x => x.checked))); } catch {} cnt(); };
 $('cs-tpl').addEventListener('change', save); cnt();
});

// ===== 9 研究路线 =====
safe('road', () => {
 $('rd-ph').innerHTML = D.PHASES.map((p, i) => `<button data-i="${i}" aria-pressed="${i === 0}"><b>${i + 1}</b><span>${p.name}</span></button>`).join('');
 const show = i => {
  const p = D.PHASES[i];
  qa('#rd-ph button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  const left = p.rows
   ? `<div class="scrollx"><table class="tbl"><thead><tr><th>研究内容</th><th>核心知识</th><th>推荐资料</th></tr></thead><tbody>${p.rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><i>${r[2]}</i></td></tr>`).join('')}</tbody></table></div>`
   : `<ol style="margin:0;padding-left:1.4em;columns:2 220px;column-gap:24px">${p.steps.map(s => `<li style="margin:3px 0">${s}</li>`).join('')}</ol>`;
  $('rd-body').innerHTML = `<div><p class="lead" style="margin-bottom:10px"><b>目标：</b>${p.goal}</p>${left}</div>
   <div class="side">${p.ask ? `<div><h4 style="margin-bottom:4px">需要回答</h4><ul style="margin:0;padding-left:1.1em;font-size:15px">${p.ask.map(a => `<li>${a}</li>`).join('')}</ul></div>` : ''}
   ${p.task ? `<div class="box"><h4>实践任务</h4><p style="margin:0">${p.task}</p></div>` : ''}
   <div class="box" style="border-color:var(--red)"><h4 class="red">阶段成果</h4><p style="margin:0">${p.out}</p></div>
   <p style="margin:0">涉及模块：${p.mods.map(chip).join('')}</p></div>`;
 };
 $('rd-ph').addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); });
 show(0);
 $('rd-tiers').innerHTML = D.TIERS.map(t => `<div><h4>${t[0]}</h4><ol>${t[1].map(x => `<li>${x}</li>`).join('')}</ol></div>`).join('');
 let k = 1; qa('#rd-tiers ol').forEach(ol => { ol.start = k; k += ol.children.length; });
});

// ===== 8 资料 =====
safe('books', () => {
 const LV = ['', '基础', '核心', '进阶'];
 $('bk-m').innerHTML += D.MODULES.map(m => `<option value="${m.id}">${m.n} ${m.name}</option>`).join('');
 $('bk-list').innerHTML = D.BOOKS.map(b => `<div class="bk" data-m="${b.m}" data-l="${b.lv}" data-o="${b.ord || ''}">${b.ord ? `<span class="ord" title="推荐阅读顺序">${b.ord}</span>` : ''}<b>${b.t}</b><span class="au">${b.a}</span><span>${b.why}</span><span><span class="lvl l${b.lv}">${LV[b.lv]}</span> ${chip(b.m)}</span></div>`).join('');
 let lv = '';
 const filt = () => {
  const m = $('bk-m').value, o = $('bk-ord').checked;
  const cards = qa('#bk-list .bk');
  cards.forEach(c => c.classList.toggle('off', (m && c.dataset.m !== m) || (lv && c.dataset.l !== lv) || (o && !c.dataset.o)));
  if (o) cards.sort((a, b) => (+a.dataset.o || 99) - (+b.dataset.o || 99)).forEach(c => $('bk-list').appendChild(c));
 };
 $('bk-m').addEventListener('change', filt); $('bk-ord').addEventListener('change', filt);
 seg('bk-lv', d => { lv = d.l; filt(); });
 $('pp-tbl').innerHTML = `<thead><tr><th>论文 / 研究</th><th>作者</th><th>研究价值</th></tr></thead><tbody>${D.PAPERS.map(p => `<tr><td><i>${p[0]}</i><br><span class="small">${p[2]}</span></td><td>${p[1]}</td><td>${p[3]}</td></tr>`).join('')}</tbody>`;
 $('sd-tbl').innerHTML = `<thead><tr><th>资料</th><th>对应</th><th>用途</th></tr></thead><tbody>${D.STANDARDS.map(s => `<tr><td>${s[0]}</td><td>${s[1]}</td><td>${s[2]}</td></tr>`).join('')}</tbody>`;
 $('co-list').innerHTML = D.COURSES.map(c => `<div><b>${c[0]}</b><span>${c[1]}</span></div>`).join('');
});

// ===== 12 研究问题 =====
safe('qs', () => {
 let area = -1;
 $('q-area').innerHTML = `<button class="b sm" data-a="-1" aria-pressed="true">全部 27</button>` + D.QAREAS.map((a, i) => `<button class="b sm" data-a="${i}" aria-pressed="false">${a}</button>`).join('');
 $('q-board').innerHTML = D.QUESTIONS.map(q => `<div class="qc${q[4] === '极高' ? ' p1' : ''}" data-a="${q[1]}" data-p="${q[4]}"><b>${q[0]}</b><span>${q[2]}</span><small>${D.QAREAS[q[1]]} · ${q[3]}${q[4] ? ' · 优先级 ' + q[4] : ''}${D.QDEMO[q[0]] ? ` · <a href="#${D.QDEMO[q[0]]}">去试试 →</a>` : ''}</small></div>`).join('');
 const filt = () => { const top = $('q-top').checked; qa('#q-board .qc').forEach(c => c.classList.toggle('off', (area >= 0 && +c.dataset.a !== area) || (top && c.dataset.p !== '极高'))); };
 seg('q-area', d => { area = +d.a; filt(); });
 $('q-top').addEventListener('change', filt);
 $('q-topics').innerHTML = D.TOPICS.map((t, i) => `<div><b>0${i + 1}</b><h4>${t[0]}</h4><p style="margin:0 0 4px">${t[1]}</p><p class="small" style="margin:0">最终产出：${t[2]}</p></div>`).join('');
 $('q-gaps').innerHTML = D.GAPS.map(g => `<div><b>${g[0]}</b><span style="font-size:14.5px;color:var(--ink)">${g[1]}</span></div>`).join('');
});

// ===== 术语速查 =====
safe('gloss', () => {
 const items = Object.entries(D.TERMS).sort((a, b) => a[1][0].localeCompare(b[1][0], 'zh-CN'));
 const render = q => {
  q = q.trim().toLowerCase();
  const hit = items.filter(([, t]) => !q || t.join(' ').toLowerCase().includes(q));
  $('gl-list').innerHTML = hit.length ? hit.map(([k, t]) => `<div id="g-${k}"><b>${t[0]}</b>${t[1]}<i>${t[2] || ''}</i></div>`).join('') : '<div class="mute">没有匹配的术语。</div>';
 };
 $('gl-q').addEventListener('input', e => render(e.target.value));
 render('');
});
})();
