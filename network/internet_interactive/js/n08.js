// N08 网络架构与连接技术：d-nat（NAT / PAT）、d-lb（负载均衡算法）、d-proxy（正向 / 反向代理、CDN、四层与七层）
{
const { $, safe, svgSize, watch, visible, RM, esc } = M;

M.term('nattrav', { n: 'NAT 穿越（STUN / TURN）', d: '两台都在 NAT 后面的设备想直接通信时用的技巧：先借公网上的 STUN 服务器得知自己被映射成的公网地址和端口，双方同时向对方发包，在各自路由器上“打洞”；打不通就退而求其次，经 TURN 服务器中继转发。', a: '两个人都住在只能往外打电话的公寓里，约好同一时间互相拨号；实在不行就找个总机转接。', m: 'N08' });
M.term('leastconn', { n: '最少连接', d: '负载均衡算法：每来一个新请求，就交给“当前正在处理的连接最少”的那台服务器。请求时长差别大时，比轮询分得更均匀。', a: '超市结账时，去排队人最少的那个收银台。', m: 'N08' });
M.term('edge', { n: '边缘节点', d: 'CDN 部署在各个城市、各家运营商机房里的缓存服务器，离用户近，往返时间短。用户的请求先到这里，命中缓存就直接返回。', a: '开在你家楼下的连锁便利店。', m: 'N08' });
M.term('origin', { n: '回源', d: 'CDN 边缘节点没有缓存所需内容（或缓存已过期）时，转身去网站的源站取回来，再交给用户并顺便缓存。回源越多，源站压力越大，用户等得越久。', a: '便利店没货了，店员去总仓库调货。', m: 'N08' });

const fly = (draw, set, pts, ms) => new Promise(done => {
  if (RM()) { set(null); draw(); return done(); }
  const L = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
  let t0 = 0;
  const tick = t => {
    if (!t0) t0 = t;
    let f = Math.min(1, (t - t0) / ms) * tot, i = 0;
    while (i < L.length - 1 && f > L[i]) { f -= L[i]; i++; }
    const k = L[i] ? f / L[i] : 1;
    set([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]);
    draw();
    if (t - t0 < ms) requestAnimationFrame(tick); else { set(null); draw(); done(); }
  };
  requestAnimationFrame(tick);
});

// ---------------- d-nat ----------------
safe('d-nat', () => {
  const svg = $('nt-svg'), fig = svg.parentElement;
  const PUB = '203.0.113.5', WEB = '198.51.100.20', EXT = '192.0.2.99';
  const HOSTS = [
    { n: 'MacBook', ip: '192.168.1.10', port: 51234 },
    { n: '手机', ip: '192.168.1.11', port: 51234 },
    { n: 'NAS', ip: '192.168.1.12', port: 49152 },
  ];
  let rows = [], nextPub = 40001, mapped = false, blocked = 0, busy = false, dot = null, dotLbl = '', dotBad = false, hotRow = -1, xMark = false, G = {};

  const draw = () => {
    const [w, H] = svgSize(svg, 310);
    const narrow = w < 520;
    const hx = narrow ? 42 : w * 0.1, rx = w * (narrow ? 0.47 : 0.45), sx = w - (narrow ? 46 : w * 0.11);
    G = { h: HOSTS.map((_, i) => [hx, 48 + i * 92]), r: [rx, 140], web: [sx, 70], ext: [sx, 214] };
    let s = '';
    G.h.forEach(p => { s += `<line x1="${p[0]}" y1="${p[1]}" x2="${rx}" y2="140" class="s-rule" stroke-width="2"/>`; });
    s += `<line x1="${rx}" y1="140" x2="${sx}" y2="70" class="s-rule" stroke-width="2"/><line x1="${rx}" y1="140" x2="${sx}" y2="214" class="s-rule" stroke-width="2"/>`;
    // 内网 / 外网分界
    s += `<rect x="0" y="0" width="${rx - 8}" height="${H}" class="f-pale" opacity=".55"/>`;
    s += `<text x="6" y="${H - 8}" class="tm">内网 192.168.1.0/24</text><text x="${w - 6}" y="${H - 8}" text-anchor="end" class="tm">互联网</text>`;
    HOSTS.forEach((h, i) => {
      const [x, y] = G.h[i];
      s += `<rect x="${x - 38}" y="${y - 16}" width="76" height="32" class="f-card s-ink" stroke-width="1.5"/><text x="${x}" y="${y + 5}" text-anchor="middle" class="tb">${h.n}</text>`;
      s += `<text x="${x}" y="${y + 32}" text-anchor="middle" class="tm">.${h.ip.split('.')[3]}</text>`;
    });
    const rw = narrow ? 92 : 116;
    s += `<rect x="${rx - rw / 2}" y="114" width="${rw}" height="52" class="f-ink"/><text x="${rx}" y="136" text-anchor="middle" class="tb n04-inv">家用路由器</text><text x="${rx}" y="155" text-anchor="middle" class="n04-inv">${PUB}</text>`;
    if (xMark) s += `<text x="${rx + rw / 2 + 6}" y="127" class="tr tb" font-size="26">✗</text>`;
    const right = (p, a, b) => `<rect x="${p[0] - 40}" y="${p[1] - 16}" width="80" height="32" class="f-card s-ink" stroke-width="1.5"/><text x="${p[0]}" y="${p[1] + 5}" text-anchor="middle" class="tb">${a}</text><text x="${w - 4}" y="${p[1] + 34}" text-anchor="end" class="tm">${b}</text>`;
    s += right(G.web, '网站', WEB + ':443') + right(G.ext, '外部用户', EXT);
    if (dot) {
      s += `<circle cx="${dot[0]}" cy="${dot[1]}" r="7" class="${dotBad ? 'f-red' : 'f-slate'}"/>`;
      s += `<text x="${Math.min(Math.max(dot[0], 70), w - 70)}" y="${dot[1] - 13}" text-anchor="middle" class="tb halo">${esc(dotLbl)}</text>`;
    }
    svg.innerHTML = s;
  };
  watch(fig, draw);
  const setDot = p => { dot = p; };
  const go = (pts, lbl, bad) => { dotLbl = lbl; dotBad = !!bad; return fly(draw, setDot, pts, 900); };
  const hdr = lines => { $('nt-hdr').textContent = lines.join('\n'); };
  const table = () => {
    $('nt-tb').innerHTML = rows.length ? rows.map((r, i) => `<tr class="${i === hotRow ? 'on' : ''}${r.map ? ' map' : ''}"><td>${r.in}</td><td>${r.out}</td><td>${r.peer}</td><td>${r.kind}</td></tr>`).join('')
      : '<tr><td colspan="4">空的：还没有任何连接经过路由器</td></tr>';
    $('nt-k1').textContent = rows.length;
    $('nt-k3').textContent = blocked;
  };
  const lock = b => { busy = b; svg.parentElement.parentElement.parentElement.querySelectorAll('.side .b').forEach(x => { if (x.id !== 'nt-map') x.disabled = b; }); };

  const out = async i => {
    if (busy) return; lock(true);
    const h = HOSTS[i], src = `${h.ip}:${h.port}`, pub = `${PUB}:${nextPub++}`;
    h.port++;
    hdr([`① 出发：源 ${src}`, `        目的 ${WEB}:443`]);
    const pubPort = pub.split(':')[1], sh = `.${h.ip.split('.')[3]}:${src.split(':')[1]}`;
    await go([G.h[i], G.r], `源 ${sh}`);
    rows.push({ in: src, out: pub, peer: `${WEB}:443`, kind: 'SNAT 出站' }); hotRow = rows.length - 1; table();
    hdr([`① 出发：源 ${src}`, `        目的 ${WEB}:443`, `② 路由器改写源地址并记进 NAT 表：`, `   源 ${pub}`, `   目的 ${WEB}:443`]);
    await go([G.r, G.web], `源 公网:${pubPort}`);
    await go([G.web, G.r], `目的 公网:${pubPort}`);
    hdr([`③ 回包到达：目的 ${pub}`, `④ 查 NAT 表，找到这一行，`, `   把目的改回 ${src}`]);
    await go([G.r, G.h[i]], `目的 ${sh}`);
    hdr([`完成：网站只看到 ${PUB}，`, `不知道后面是 ${h.n}。`, `MacBook 和手机就算用了同一个内网端口，`, `换出去的公网端口也不一样。`]);
    hotRow = -1; table(); lock(false);
  };
  const inbound = async () => {
    if (busy) return; lock(true);
    hdr([`外部用户 ${EXT} 发起连接：`, `   目的 ${PUB}:8080`]);
    await go([G.ext, G.r], '目的 :8080');
    const ri = rows.findIndex(r => r.map);
    if (ri < 0) {
      xMark = true; blocked++; table(); draw();
      hdr([`目的 ${PUB}:8080`, `NAT 表里没有 8080 这一项：`, `路由器不知道该交给哪台内网设备，`, `只能丢弃。外部用户最后看到“连接超时”。`]);
      await new Promise(r => setTimeout(r, RM() ? 0 : 1200));
      xMark = false; draw();
    } else {
      hotRow = ri; table();
      hdr([`目的 ${PUB}:8080`, `命中端口映射（DNAT）：`, `   目的改写成 192.168.1.12:80`]);
      await go([G.r, G.h[2]], '目的 NAS:80');
      await go([G.h[2], G.r], '源 NAS:80');
      hdr([`NAS 的回包经路由器改回：`, `   源 ${PUB}:8080`, `外部用户顺利连上，它以为在和路由器说话。`]);
      await go([G.r, G.ext], '源 公网:8080');
      hotRow = -1; table();
    }
    lock(false);
  };
  $('nt-go').addEventListener('click', e => { const b = e.target.closest('button'); if (b) out(+b.dataset.h); });
  $('nt-in').addEventListener('click', inbound);
  $('nt-map').addEventListener('click', e => {
    if (busy) return;
    mapped = !mapped; e.currentTarget.setAttribute('aria-pressed', mapped);
    rows = rows.filter(r => !r.map);
    if (mapped) rows.unshift({ in: '192.168.1.12:80', out: `${PUB}:8080`, peer: '任意', kind: '端口映射（DNAT）', map: true });
    table();
    hdr(mapped ? ['已添加端口映射：', `   ${PUB}:8080 → 192.168.1.12:80`, '这一行是手工配的，不会超时消失。'] : ['端口映射已删除。']);
  });
  $('nt-clr').addEventListener('click', () => {
    if (busy) return;
    rows = rows.filter(r => r.map); nextPub = 40001; HOSTS.forEach((h, i) => { h.port = i === 2 ? 49152 : 51234; });
    table(); hdr(['NAT 表已清空（相当于连接都超时了）。', '这时外面再发回包，路由器也认不出来了。']);
  });
  hdr(['点左边的按钮发起一个连接。', '这里会显示数据包头里的地址变化。']);
  table();
});

// ---------------- d-lb ----------------
safe('d-lb', () => {
  const svg = $('lb-svg'), fig = svg.parentElement, stage = fig.parentElement;
  const SV = [{ n: 'S1', w: 3, f: 'f-slate', c: 'c0', bg: 'var(--slate)', t: 'n04-on' }, { n: 'S2', w: 1, f: 'f-hw2', c: 'c1', bg: 'var(--hw2)', t: 'tw' }, { n: 'S3', w: 1, f: 'f-ss', c: 'c2', bg: 'var(--ss)', t: '' }, { n: 'S4', w: 1, f: 'f-rs', c: 'c3', bg: 'var(--rs)', t: '' }];
  const NC = 24;
  let alg = 'rr', up = [true, true, true, true], act = [0, 0, 0, 0], tot = [0, 0, 0, 0], conns = [], flies = [], rr = 0, cw = [0, 0, 0, 0], n = 0, lost = 0;
  let running = true, seen = false, raf = 0, last = 0, acc = 0, now = 0;

  // FNV-1a 哈希
  const hash = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
  const CH = hash('client'), cl = [...Array(NC)].map((_, i) => hash(`203.0.113.${17 + i * 9}`));
  const RING = [];
  SV.forEach((_, k) => { for (let v = 0; v < 40; v++) RING.push([hash(`S${k + 1}#${v}`), k]); });
  RING.sort((a, b) => a[0] - b[0]);
  void CH;
  const pickHash = (i, ups, a) => {
    const live = [0, 1, 2, 3].filter(k => ups[k]);
    if (!live.length) return -1;
    if (a === 'mod') return live[cl[i] % live.length];
    const h = cl[i];
    let j = RING.findIndex(p => p[0] >= h); if (j < 0) j = 0;
    for (let t = 0; t < RING.length; t++) { const k = RING[(j + t) % RING.length][1]; if (ups[k]) return k; }
    return -1;
  };
  const pick = client => {
    const live = [0, 1, 2, 3].filter(k => up[k]);
    if (!live.length) return -1;
    if (alg === 'rr') { for (let t = 0; t < 4; t++) { const k = (rr + t) % 4; if (up[k]) { rr = k + 1; return k; } } }
    if (alg === 'wrr') { // 平滑加权轮询（Nginx 的做法）
      let tw = 0, best = -1;
      live.forEach(k => { cw[k] += SV[k].w; tw += SV[k].w; if (best < 0 || cw[k] > cw[best]) best = k; });
      cw[best] -= tw; return best;
    }
    if (alg === 'lc') {
      const m = Math.min(...live.map(k => act[k]));
      for (let t = 0; t < 4; t++) { const k = (rr + t) % 4; if (up[k] && act[k] === m) { rr = k + 1; return k; } }
    }
    return pickHash(client, up, alg);
  };
  const arrive = () => {
    const c = Math.floor(Math.random() * NC), k = pick(c);
    n++;
    if (k < 0) { lost++; return; }
    const dur = Math.random() < 0.7 ? 1500 + Math.random() * 1500 : 8000 + Math.random() * 6000;
    act[k]++; tot[k]++; conns.push({ k, end: now + dur }); flies.push({ k, t0: now });
  };

  let P = null;
  const draw = () => {
    const [w] = svgSize(svg, 236);
    const lx = Math.max(56, w * 0.14), sx = w - Math.max(70, w * 0.16), sw = Math.min(150, Math.max(104, w * 0.26));
    const ys = [34, 89, 144, 199];
    P = { lx, sx, ys };
    let s = `<text x="${lx}" y="78" text-anchor="middle" class="tm">用户请求 ↓</text>`;
    ys.forEach((y, k) => { s += `<line x1="${lx}" y1="116" x2="${sx - sw / 2}" y2="${y}" class="${up[k] ? 's-rule' : 's-rule'}" stroke-width="2"${up[k] ? '' : ' stroke-dasharray="4 5"'}/>`; });
    s += `<rect x="${lx - 40}" y="88" width="80" height="56" class="f-ink"/><text x="${lx}" y="112" text-anchor="middle" class="tb n04-inv">负载</text><text x="${lx}" y="131" text-anchor="middle" class="tb n04-inv">均衡</text>`;
    ys.forEach((y, k) => {
      const v = SV[k];
      s += up[k]
        ? `<rect x="${sx - sw / 2}" y="${y - 21}" width="${sw}" height="42" class="${v.f}"/><text x="${sx - sw / 2 + 10}" y="${y + 5}" class="tb ${v.t}">${v.n}${alg === 'wrr' ? ' ×' + v.w : ''}</text><text x="${sx + sw / 2 - 10}" y="${y + 5}" text-anchor="end" class="${v.t}">连接 ${act[k]}</text>`
        : `<rect x="${sx - sw / 2}" y="${y - 21}" width="${sw}" height="42" class="f-card s-red" stroke-width="2" stroke-dasharray="5 4"/><text x="${sx - sw / 2 + 10}" y="${y + 5}" class="tb">${v.n}</text><text x="${sx + sw / 2 - 10}" y="${y + 5}" text-anchor="end" class="tr tb">宕机 ✗</text>`;
    });
    if (!RM()) flies.forEach(f => {
      const p = Math.min(1, (now - f.t0) / 450), y = 116 + (ys[f.k] - 116) * p, x = lx + (sx - sw / 2 - lx) * p;
      s += `<circle cx="${x}" cy="${y}" r="5" class="f-red"/>`;
    });
    svg.innerHTML = s;
  };
  const bars = () => {
    const T = Math.max(1, tot.reduce((a, b) => a + b, 0)), A = Math.max(1, ...act), TM = Math.max(1, ...tot);
    $('lb-tot').innerHTML = SV.map((v, k) => `<div><span>${v.n}</span><i style="width:${(tot[k] / TM * 100).toFixed(1)}%;background:${v.bg}"></i><b>${Math.round(tot[k] / T * 100)}%</b></div>`).join('');
    $('lb-act').innerHTML = SV.map((v, k) => `<div><span>${v.n}</span><i style="width:${(act[k] / A * 100).toFixed(1)}%;background:${v.bg}"></i><b>${act[k]}</b></div>`).join('');
    const live = [0, 1, 2, 3].filter(k => up[k]);
    $('lb-k1').textContent = n;
    $('lb-k2').textContent = live.length ? `${Math.max(...live.map(k => act[k]))} / ${Math.min(...live.map(k => act[k]))}` : '—';
  };
  const map = () => {
    const isH = alg === 'mod' || alg === 'ch';
    $('lb-mapw').hidden = !isH;
    if (!isH) { $('lb-k3').textContent = '—'; return; }
    const all = [true, true, true, true];
    let moved = 0;
    $('lb-map').innerHTML = [...Array(NC)].map((_, i) => {
      const a = pickHash(i, all, alg), b = pickHash(i, up, alg), ch = a !== b;
      if (ch) moved++;
      return `<span class="${b < 0 ? '' : SV[b].c}${ch ? ' mv' : ''}" title="用户 ${i + 1}">${b < 0 ? '—' : b + 1}</span>`;
    }).join('');
    $('lb-k3').textContent = `${moved} / ${NC}`;
  };
  const msg = () => {
    const down = up.filter(x => !x).length;
    $('lb-msg').textContent = {
      rr: '轮询：S1→S2→S3→S4 依次轮流。累计分配很平均，但当前连接不一定。',
      wrr: '加权轮询：S1 权重 3，每 6 个请求里有 3 个给它，而且穿插着给，不会连续扎堆。',
      lc: '最少连接：每次都挑当前连接最少的那台，长连接多的机器会自动少接新请求。',
      mod: down ? '取模哈希：服务器数从 4 变成 ' + (4 - down) + '，除数一变，大部分用户都被换了位置。' : '源 IP 哈希：同一用户总落在同一台。试着让一台宕机。',
      ch: down ? '一致性哈希：只有原本在宕机那台上的用户被挪走，其他人原地不动。' : '一致性哈希：服务器和用户都放在一个哈希环上。试着让一台宕机。',
    }[alg] + (lost ? ` 全部宕机期间丢了 ${lost} 个请求。` : '');
  };
  const refresh = () => { draw(); bars(); map(); msg(); };

  const loop = t => {
    raf = 0;
    if (!running || !seen) return;
    const dt = last ? Math.min(200, t - last) : 0; last = t; now += dt; acc += dt;
    while (acc >= 380) { acc -= 380; arrive(); }
    conns = conns.filter(c => { if (c.end <= now) { act[c.k]--; return false; } return true; });
    flies = flies.filter(f => now - f.t0 < 450);
    draw(); bars(); msg();
    raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf && running && seen) { last = 0; raf = requestAnimationFrame(loop); } };
  visible(stage, v => { seen = v; kick(); });
  watch(fig, draw);

  M.seg('lb-alg', d => { alg = d.a; cw = [0, 0, 0, 0]; refresh(); });
  $('lb-dn').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const k = +b.dataset.s; up[k] = !up[k];
    b.setAttribute('aria-pressed', !up[k]); b.textContent = `${SV[k].n} ${up[k] ? '宕机' : '恢复'}`;
    if (!up[k]) { conns = conns.filter(c => c.k !== k); act[k] = 0; }
    refresh();
  });
  $('lb-run').addEventListener('click', e => {
    running = !running; e.currentTarget.setAttribute('aria-pressed', !running); e.currentTarget.textContent = running ? '暂停' : '继续'; kick();
  });
  $('lb-zero').addEventListener('click', () => { tot = [0, 0, 0, 0]; n = 0; lost = 0; refresh(); });
  // 预热：先模拟 12 秒，打开时就是运行中的样子
  for (let i = 0; i < 32; i++) { now += 380; arrive(); conns = conns.filter(c => { if (c.end <= now) { act[c.k]--; return false; } return true; }); }
  flies = [];
  refresh();
});

// ---------------- d-proxy ----------------
safe('d-proxy', () => {
  const svg = $('px-svg'), fig = svg.parentElement;
  let mode = 'fwd', cached = false, log = [], busy = false, dot = null, lyr = 'l4';
  const MODES = {
    fwd: {
      a: ['员工电脑', '10.0.0.8'], m: ['正向代理', '198.51.100.7'], z: [['外部网站', '203.0.113.80']],
      h: '正向代理：替客户端出面',
      d: '公司规定员工访问外网都要经过出口代理。员工的浏览器里明确配置了代理地址，由代理替它去访问网站。常见形式有 HTTP 代理、SOCKS 代理；用户没配置、由网关悄悄拦截转发的，叫透明代理。',
      see: [['员工电脑', '知道代理的存在，也知道最终要访问 203.0.113.80'], ['正向代理', '知道是哪个员工、访问了哪个网站，可以审计、过滤、缓存'], ['外部网站', '只看到来源 198.51.100.7，看不到员工的真实地址']],
    },
    rev: {
      a: ['用户浏览器', '192.0.2.44'], m: ['反向代理', '203.0.113.10'], z: [['后端 app1', '10.0.1.11'], ['后端 app2', '10.0.1.12']],
      h: '反向代理：替服务端出面',
      d: '用户访问 api.example.com，DNS 指向的是 Nginx。Nginx 收下请求，再转给后面的某台应用服务器，顺手做 TLS 终止、限流、缓存和负载均衡。用户完全感觉不到后面有几台机器。',
      see: [['用户浏览器', '只知道 203.0.113.10，以为那就是网站本身'], ['反向代理', '看到用户的真实 IP，把它写进 X-Forwarded-For 头再转发'], ['后端服务', 'TCP 连接的来源是 Nginx 的内网地址；要知道真实用户，得读 X-Forwarded-For']],
    },
    cdn: {
      a: ['广州用户', '192.0.2.44'], m: ['CDN 边缘节点', '广州'], z: [['源站', '北京']],
      h: 'CDN：一大群就近的反向代理 + 缓存',
      d: '用户查询域名时，CDN 的 DNS 调度系统按用户位置返回最近的边缘节点地址（也可以让各地节点宣告同一个 Anycast 地址）。边缘节点有缓存就直接返回；没有或已过期，就回源站取，取回后缓存起来，下一个用户就快了。',
      see: [['广州用户', '只和本地边缘节点通信，往返 8 ms'], ['边缘节点', '按缓存规则（Cache-Control、TTL）决定能不能直接返回'], ['源站', '只看到边缘节点来回源，大部分流量被挡在外面']],
    },
  };
  const draw = () => {
    const M0 = MODES[mode];
    const [w, H] = svgSize(svg, M0.z.length > 1 ? 196 : 160);
    const ax = Math.max(54, w * 0.13), mx = w / 2, zx = w - Math.max(54, w * 0.13), cy = H / 2 - 10;
    const bw = Math.min(140, w * 0.28);
    const zs = M0.z.length > 1 ? [cy - 42, cy + 42] : [cy];
    let s = `<defs><marker id="px-ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L8,4L0,8z" class="f-ink"/></marker></defs>`;
    s += `<line x1="${ax + bw / 2}" y1="${cy}" x2="${mx - bw / 2 - 4}" y2="${cy}" class="s-ink" stroke-width="2" marker-end="url(#px-ar)"/>`;
    zs.forEach(y => { s += `<line x1="${mx + bw / 2}" y1="${cy}" x2="${zx - bw / 2 - 4}" y2="${y}" class="s-ink" stroke-width="2" marker-end="url(#px-ar)"/>`; });
    const box = (x, y, [a, b], cls, tc) => `<rect x="${x - bw / 2}" y="${y - 22}" width="${bw}" height="44" class="${cls}"/><text x="${x}" y="${y - 3}" text-anchor="middle" class="tb ${tc}">${a}</text><text x="${x}" y="${y + 15}" text-anchor="middle" class="${tc || 'tm'}">${b}</text>`;
    s += box(ax, cy, M0.a, 'f-card s-ink', '') + box(mx, cy, M0.m, 'f-red', 'tw');
    M0.z.forEach((z, i) => { s += box(zx, zs[i], z, 'f-card s-ink', ''); });
    // 谁替谁出面
    const side = mode === 'fwd' ? [ax - bw / 2, mx + bw / 2, '代表客户端'] : [mx - bw / 2, zx + bw / 2, mode === 'cdn' ? '代表源站，就近服务' : '代表服务端'];
    s += `<path d="M${side[0]},${H - 26} V${H - 18} H${side[1]} V${H - 26}" class="f-no s-red" stroke-width="2"/><text x="${(side[0] + side[1]) / 2}" y="${H - 2}" text-anchor="middle" class="tr tb">${side[2]}</text>`;
    if (dot) s += `<circle cx="${dot[0]}" cy="${dot[1]}" r="7" class="f-slate"/>`;
    svg.innerHTML = s;
    draw.g = { a: [ax, cy], m: [mx, cy], z: [zx, zs[0]] };
  };
  watch(fig, draw);

  const COST = { direct: 135, hit: 24, miss: 64 };
  const cdnBars = last => {
    const row = (k, l, v) => `<div><span>${l}</span><i class="${k === last ? 'hot' : ''}" style="width:${(v / COST.direct * 100).toFixed(1)}%"></i><b>${v} ms</b></div>`;
    $('px-bars').innerHTML = row('direct', '直连北京源站', COST.direct) + row('miss', 'CDN 未命中，回源', COST.miss) + row('hit', 'CDN 命中', COST.hit);
    $('px-log').innerHTML = log.slice(-5).map(x => `<li>${esc(x)}</li>`).join('') || '<li>还没有请求。点右边「请求 /logo.png」。</li>';
  };
  const render = () => {
    const M0 = MODES[mode];
    $('px-h').textContent = M0.h; $('px-d').textContent = M0.d;
    $('px-see').innerHTML = M0.see.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('');
    $('px-cdnw').hidden = mode !== 'cdn'; $('px-cdnc').hidden = mode !== 'cdn';
    cdnBars(); draw();
  };
  const setDot = p => { dot = p; };
  const req = async (path, dyn) => {
    if (busy) return; busy = true;
    const g = draw.g, hit = !dyn && cached;
    await fly(draw, setDot, [g.a, g.m], 400);
    if (!hit) { await fly(draw, setDot, [g.m, g.z], 500); await fly(draw, setDot, [g.z, g.m], 500); }
    await fly(draw, setDot, [g.m, g.a], 400);
    const k = hit ? 'hit' : 'miss';
    log.push(`${path}：${dyn ? '动态接口，因人而异不能缓存，每次回源' : hit ? '命中边缘缓存，就地返回' : '未命中，回源取回并缓存'}，约 ${COST[k]} ms`);
    if (!dyn) cached = true;
    cdnBars(k); busy = false;
  };
  $('px-img').addEventListener('click', () => req('/logo.png', false));
  $('px-api').addEventListener('click', () => req('/api/cart', true));
  $('px-exp').addEventListener('click', () => { cached = false; log.push('缓存过期（TTL 到了，或网站主动刷新了缓存）'); cdnBars(); });
  M.seg('px-mode', d => { mode = d.m; render(); });

  // 四层 vs 七层
  const F = [
    ['源 / 目的 IP', 'y', 'y', 'y'],
    ['源 / 目的端口', 'y', 'y', 'y'],
    ['TCP 连接状态', 'y', 'y', 'y'],
    ['TLS 里的 SNI 域名', 'n', 'y', 'y'],
    ['HTTP 方法和 URL', 'e', 'e', 'y'],
    ['Host 和其他 Header', 'e', 'e', 'y'],
    ['Cookie / Token', 'e', 'e', 'y'],
    ['请求体（JSON）', 'e', 'e', 'y'],
  ];
  const IDX = { l4: 1, pass: 2, term: 3 };
  const NOTE = {
    l4: '<b>四层</b>只看传输层：按 IP 和端口把整条 TCP 连接交给某台后端，数据原样转发，速度快、能转发任何协议。SNI 其实是明文，只是四层负载均衡通常不去解析它。',
    pass: '<b>TLS 透传</b>：负载均衡不解密，证书和私钥留在后端。它最多读一读明文的 SNI，按域名转发；URL、Header、Cookie 全是密文，所以想按路径路由也做不到。',
    term: '<b>TLS 终止</b>：证书放在负载均衡上，由它解密，就能读到完整的 HTTP 请求，按 URL、Header、Cookie 分发，还能做灰度、改写、缓存和 WAF。到后端这一段可以走明文，也可以重新加密。代价是负载均衡要承担加解密的开销，也成了必须严加保护的地方。',
  };
  const lrender = () => {
    const i = IDX[lyr];
    $('px-f').innerHTML = F.map(r => `<span class="${r[i] === 'y' ? 'on' : r[i] === 'e' ? 'enc' : ''}"><b>${r[0]}</b><small>${r[i] === 'y' ? '看得到' : r[i] === 'e' ? '只有密文' : '不解析'}</small></span>`).join('');
    $('px-ln').innerHTML = NOTE[lyr];
  };
  M.seg('px-l', d => { lyr = d.l; lrender(); });
  render(); lrender();
});
}
