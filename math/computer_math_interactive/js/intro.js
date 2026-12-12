// 首屏模块地图 + 主线
M.safe('map', () => {
  const svg = M.$('map'), cap = M.$('map-cap');
  const mods = [
    { k: 'A', n: '数学语言与逻辑', q: '如何把话说得毫无歧义，并判断推理是否成立？', hs: '集合、常用逻辑用语、数学归纳法', x: .5, y: .1 },
    { k: 'B', n: '离散数学', q: '如何描述连接、层次、计数和整数？', hs: '排列组合、二项式定理、辗转相除法', x: .13, y: .47 },
    { k: 'D', n: '线性代数', q: '如何表示、变换和比较多维数据？', hs: '平面向量、数量积', x: .38, y: .47 },
    { k: 'E', n: '微积分', q: '如何描述连续变化和累积？', hs: '导数、三角函数', x: .62, y: .47 },
    { k: 'F', n: '概率统计', q: '如何分析不确定性，从数据中推断规律？', hs: '条件概率、二项分布、正态分布', x: .87, y: .47 },
    { k: 'C', n: '算法分析', q: '怎么算？数据量变大时要多花多少时间？', hs: '数列、对数函数、算法初步', x: .2, y: .84 },
    { k: 'H', n: '优化与数值', q: '如何找到更优解，并保证结果可信？', hs: '函数最值、线性规划', x: .5, y: .84 },
    { k: 'G', n: '信息论', q: '如何度量、压缩和可靠地传输信息？', hs: '对数、概率', x: .8, y: .84 },
  ];
  // 依赖关系（原文 6.1 前置依赖）
  const edges = [['A', 'B'], ['A', 'D'], ['A', 'E'], ['A', 'F'], ['A', 'C'], ['B', 'C'], ['F', 'C'], ['D', 'E'], ['D', 'H'], ['E', 'H'], ['F', 'G']];
  const by = Object.fromEntries(mods.map(m => [m.k, m]));
  let active = null;

  const draw = () => {
    const [w, h] = M.svgSize(svg, w => M.clamp(w * 0.78, 300, 470));
    const r = M.clamp(w * 0.05, 21, 31);
    const P = m => [M.clamp(m.x * w, r + 6, w - r - 6), 14 + r + m.y * (h - 2 * r - 50)];
    let s = `<defs>
      <marker id="mp-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" class="f-mute"/></marker>
      <marker id="mp-r" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" class="f-red"/></marker></defs>`;
    for (const [a, b] of edges) {
      const [x1, y1] = P(by[a]), [x2, y2] = P(by[b]);
      const d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
      const on = active && (a === active || b === active);
      s += `<line x1="${x1 + ux * (r + 3)}" y1="${y1 + uy * (r + 3)}" x2="${x2 - ux * (r + 5)}" y2="${y2 - uy * (r + 5)}" class="${on ? 's-red' : 's-mute'}" stroke-width="${on ? 2.5 : 1.3}" marker-end="url(#${on ? 'mp-r' : 'mp-a'})" opacity="${active && !on ? .3 : 1}"/>`;
    }
    for (const m of mods) {
      const [x, y] = P(m), on = m.k === active;
      s += `<a href="#mod-${m.k.toLowerCase()}" data-k="${m.k}" aria-label="${m.k} ${m.n}">
        <circle cx="${x}" cy="${y}" r="${r}" class="${on ? 'f-red s-red' : 'f-card s-ink'}" stroke-width="2"/>
        <text x="${x}" y="${y + r * 0.36}" text-anchor="middle" class="tser tb ${on ? 'tw' : ''}" style="font-size:${r * 1.05}px">${m.k}</text>
        <text x="${x}" y="${y + r + 18}" text-anchor="middle" class="halo ${on ? 'tr tb' : ''}">${m.n}</text></a>`;
    }
    svg.innerHTML = s;
  };
  const show = k => {
    if (k === active) return;
    active = k; draw();
    const m = by[k];
    const nxt = edges.filter(e => e[0] === k).map(e => e[1] + ' ' + by[e[1]].n);
    const pre = edges.filter(e => e[1] === k).map(e => e[0] + ' ' + by[e[0]].n);
    cap.innerHTML = `<b>${m.k} ${m.n}</b>　${m.q}<br>高中衔接：${m.hs}${pre.length ? '<br>先学：' + pre.join('、') : ''}${nxt.length ? '<br>通往：' + nxt.join('、') : ''}`;
  };
  svg.addEventListener('pointerover', e => { const a = e.target.closest('a[data-k]'); if (a) show(a.dataset.k); });
  svg.addEventListener('focusin', e => {
    const a = e.target.closest('a[data-k]'); if (!a || a.dataset.k === active) return;
    const k = a.dataset.k; show(k);
    const n = svg.querySelector(`a[data-k="${k}"]`); if (n) n.focus();
  });
  M.watch(svg.parentElement, draw);
  draw();
});

M.safe('thread', () => {
  const STEPS = ['现实问题', '抽象成数学对象', '形式化', '选择数学结构', '求解', '分析', '实现与验证'];
  const EX = [
    [['给用户推荐「可能认识的人」', ''],
     ['每个用户是一个顶点，好友关系是一条边', 'B'],
     ['F(u) 表示 u 的好友集合；候选人 = 好友的好友 − 已有好友 − 自己', 'A'],
     ['无向图', 'B'],
     ['对每个候选人 v 数共同好友 |F(u) ∩ F(v)|，从多到少排序', 'A B'],
     ['计算量约为「好友数的平方」；共同好友多也不一定认识（不确定性）', 'C F'],
     ['写成程序上线，用 A/B 实验看点击率有没有真的提升', 'F']],
    [['从家到公司，怎么走最快？', ''],
     ['路口是顶点，路段是边，通行时间是边的权重', 'B'],
     ['一条路线 = 边的序列，总时间 = 各段权重之和，目标是让它最小', 'A H'],
     ['加权有向图', 'B'],
     ['Dijkstra 最短路径算法', 'C'],
     ['复杂度约 O((V+E) log V)；路况是随机的，预计时间要用概率描述', 'C F'],
     ['对比预测时间和实际到达时间，调整模型', 'F']],
    [['流量翻倍时，服务器会不会卡死？', ''],
     ['到达率 λ（每秒来多少请求）、服务率 μ（每秒能处理多少）', 'F'],
     ['利用率 ρ = λ / μ，系统稳定要求 ρ &lt; 1', 'A'],
     ['随机过程与排队模型（M/M/1）', 'F'],
     ['平均耗时 W = 1 / (μ − λ)，Little 定律 L = λW', 'F'],
     ['ρ 接近 1 时 W 急剧上升；还要检查模型假设是否成立', 'F C'],
     ['压测、统计 P99 延迟，决定要扩容几台', 'F H']],
  ];
  const box = M.$('th-steps');
  const render = i => {
    box.innerHTML = EX[i].map(([t, ks], j) => `<div class="st"><h4>${j ? '→ ' : ''}${STEPS[j]}</h4><p>${t}</p>${ks ? ks.split(' ').map(k => `<a class="chip" href="#mod-${k.toLowerCase()}">${k}</a>`).join('') : ''}</div>`).join('');
  };
  M.seg('th-seg', d => render(+d.i));
  render(0);
});
