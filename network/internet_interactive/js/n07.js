// N07 网络安全与加密通信：d-dh（密钥交换）、d-tls（TLS 1.3 握手）、d-sniff（窃听者视角）、d-ssh（SSH 与端口转发）
{
const { $, safe, svgSize, watch, visible, RM, fmt, esc, clamp, seg, range } = M;

const mp = (g, e, p) => { let r = 1; g %= p; for (let i = 0; i < e; i++) r = r * g % p; return r; };
const arrowDefs = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" class="f-mute"/></marker><marker id="${id}r" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" class="f-red"/></marker></defs>`;

// ================= d-dh =================
safe('d-dh', () => {
  const svg = $('dh-svg'), fig = svg.parentElement, G = 5;
  let p = 23, a = 6, b = 15, eve = null, eveT = 0;
  const draw = () => {
    const [w, H] = svgSize(svg, 356);
    const A = mp(G, a, p), B = mp(G, b, p), s = mp(B, a, p);
    const xa = w * 0.17, xm = w * 0.5, xb = w * 0.83, r = clamp(w * 0.055, 16, 26);
    const y1 = 76, y2 = 200, y3 = 290;
    const blob = (x, y, c, t1, t2) => `<circle cx="${x}" cy="${y}" r="${r}" style="fill:var(${c})" class="s-ink" stroke-width="1.5"/>` +
      `<text x="${x}" y="${y + r + 17}" text-anchor="middle" class="tb">${t1}</text>` + (t2 ? `<text x="${x}" y="${y + r + 33}" text-anchor="middle" class="tm">${t2}</text>` : '');
    let o = arrowDefs('dh-ar');
    o += `<rect x="${xm - w * 0.13}" y="30" width="${w * 0.26}" height="${H - 36}" class="f-pale"/>`;
    o += `<text x="${xa}" y="20" text-anchor="middle" class="tb tser" style="font-size:17px">Alice</text><text x="${xm}" y="20" text-anchor="middle" class="tm">公开信道</text><text x="${xb}" y="20" text-anchor="middle" class="tb tser" style="font-size:17px">Bob</text>`;
    o += blob(xa, y1, '--p-r', `秘密 a = ${a}`, '只在本机');
    o += blob(xm, y1, '--p-y', `g = ${G}，p = ${p}`, '大家都知道');
    o += blob(xb, y1, '--p-b', `秘密 b = ${b}`, '只在本机');
    // 各自把公共颜料和自己的秘密混在一起
    o += `<path d="M${xa},${y1 + r + 42}L${xa},${y2 - r - 6}" class="s-mute" stroke-width="1.5" marker-end="url(#dh-ar)"/>`;
    o += `<path d="M${xb},${y1 + r + 42}L${xb},${y2 - r - 6}" class="s-mute" stroke-width="1.5" marker-end="url(#dh-ar)"/>`;
    // 公共颜料也混进去（虚线）
    o += `<path d="M${xm - 8},${y1 + r + 42}L${xa + r + 6},${y2 - r * 0.5}" class="s-mute" stroke-width="1.2" stroke-dasharray="4 4" marker-end="url(#dh-ar)"/>`;
    o += `<path d="M${xm + 8},${y1 + r + 42}L${xb - r - 6},${y2 - r * 0.5}" class="s-mute" stroke-width="1.2" stroke-dasharray="4 4" marker-end="url(#dh-ar)"/>`;
    o += `<text x="${xa}" y="${y2 + r + 17}" text-anchor="middle" class="tm">g^a mod p</text><text x="${xb}" y="${y2 + r + 17}" text-anchor="middle" class="tm">g^b mod p</text>`;
    o += `<circle cx="${xa}" cy="${y2}" r="${r}" style="fill:var(--p-o)" class="s-ink" stroke-width="1.5"/><text x="${xa}" y="${y2 + 5}" text-anchor="middle" class="tb">A</text>`;
    o += `<circle cx="${xb}" cy="${y2}" r="${r}" style="fill:var(--p-g)" class="s-ink" stroke-width="1.5"/><text x="${xb}" y="${y2 + 5}" text-anchor="middle" class="tb">B</text>`;
    // 交换：A 送到右边，B 送到左边
    o += `<path d="M${xa + r + 4},${y2}C${xm},${y2} ${xm},${y3} ${xb - r - 6},${y3}" fill="none" class="s-red" stroke-width="2" marker-end="url(#dh-arr)"/>`;
    o += `<path d="M${xb - r - 4},${y2}C${xm},${y2} ${xm},${y3} ${xa + r + 6},${y3}" fill="none" class="s-slate" stroke-width="2" marker-end="url(#dh-ar)"/>`;
    o += `<text x="${xm}" y="${y2 - 8}" text-anchor="middle" class="halo tb tr">A = ${A}</text><text x="${xm}" y="${y3 + 4}" text-anchor="middle" class="halo tb ts">B = ${B}</text>`;
    o += blob(xa, y3, '--p-s', `s = ${s}`, `B^a mod p`);
    o += blob(xb, y3, '--p-s', `s = ${s}`, `A^b mod p`);
    o += `<text x="${xm}" y="${H - 12}" text-anchor="middle" class="tm">Eve 只看到 p、g、A、B</text>`;
    svg.innerHTML = o;
  };
  const ui = () => {
    const A = mp(G, a, p), B = mp(G, b, p), sa = mp(B, a, p), sb = mp(A, b, p);
    $('dh-A').textContent = A; $('dh-B').textContent = B; $('dh-s').textContent = sa === sb ? sa : '不一致？';
    $('dh-calc').innerHTML = `A = ${G}<sup>${a}</sup> mod ${p} = ${A}；B = ${G}<sup>${b}</sup> mod ${p} = ${B}<br>Alice：${B}<sup>${a}</sup> mod ${p} = ${sa}；Bob：${A}<sup>${b}</sup> mod ${p} = ${sb}`;
    draw();
  };
  const stopEve = () => { clearInterval(eveT); eveT = 0; eve = null; };
  const ranges = () => {
    ['dh-a', 'dh-b'].forEach(id => { const el = $(id); el.max = p - 2; if (+el.value > p - 2) el.value = p - 2; });
    a = +$('dh-a').value; b = +$('dh-b').value;
    document.querySelector('output[for="dh-a"]').textContent = a;
    document.querySelector('output[for="dh-b"]').textContent = b;
  };
  range('dh-a', v => { stopEve(); a = v; $('dh-msg').textContent = ''; ranges(); ui(); });
  range('dh-b', v => { stopEve(); b = v; $('dh-msg').textContent = ''; ranges(); ui(); });
  seg('dh-p', d => { stopEve(); p = +d.p; $('dh-msg').textContent = ''; ranges(); ui(); });
  $('dh-eve').addEventListener('click', () => {
    stopEve();
    const A = mp(G, a, p), s = mp(mp(G, b, p), a, p);
    let x = 0;
    const msg = $('dh-msg');
    const done = () => { msg.textContent = `Eve 试到第 ${x} 次：${G}^${x} mod ${p} = ${A}，猜出 a = ${x}，于是算出 s = ${s}。小数字不堪一击；2048 位的 p 有约 10^616 种可能，这样硬试永远试不完。`; };
    if (RM()) { while (mp(G, ++x, p) !== A); done(); return; }
    eveT = setInterval(() => {
      x++;
      const v = mp(G, x, p);
      if (v === A) { clearInterval(eveT); eveT = 0; done(); return; }
      msg.textContent = `Eve 在试：x = ${x}，${G}^${x} mod ${p} = ${v}，不等于 ${A}……`;
    }, Math.max(40, 1400 / p));
  });
  watch(fig, draw);
  ranges(); ui();
});

// ================= d-tls =================
safe('d-tls', () => {
  const svg = $('tls-svg'), fig = svg.parentElement;
  const CHK = [['chain', '证书链能追溯到本机信任的根 CA'], ['date', '证书在有效期内'], ['name', '证书上的域名和要访问的域名（SNI）一致'], ['sig', 'CertificateVerify 签名有效：对方持有私钥']];
  const SC = {
    ok: { srv: 'www.example.com', fail: [], v: '四项检查全部通过：证书链连到了系统信任库里的根 CA，在有效期内，域名匹配，签名也对得上。浏览器地址栏显示安全。', err: '' },
    mitm: { srv: '中间人（冒充）', fail: ['chain'], v: '咖啡馆 Wi-Fi 里的中间人截下了连接，出示一张自己签发的 www.example.com 证书。域名对、日期对，它也确实有这张证书的私钥，所以签名也对。唯独没有任何受信任的 CA 为它担保。', err: "curl: (60) SSL certificate problem: self-signed certificate\n浏览器：NET::ERR_CERT_AUTHORITY_INVALID\nJava：PKIX path building failed: unable to find valid certification path to requested target" },
    name: { srv: 'www.example.com', fail: ['name'], v: '服务器出示的证书是给 *.example.net 的，和要访问的 www.example.com 对不上。常见原因：Nginx 配错了证书，或者一个 IP 上托管多个站点而 SNI 没配好。', err: "curl: (60) SSL: no alternative certificate subject name matches target host name 'www.example.com'\n浏览器：NET::ERR_CERT_COMMON_NAME_INVALID\nJava：No subject alternative DNS name matching www.example.com found." },
    exp: { srv: 'www.example.com', fail: ['date'], v: '证书的有效期截止到 2026-01-31，已经过期了。最常见的原因是自动续期没生效。另外，本机时钟不准也会触发这个错误。', err: "curl: (60) SSL certificate problem: certificate has expired\n浏览器：NET::ERR_CERT_DATE_INVALID\nJava：java.security.cert.CertificateExpiredException" },
    mid: { srv: 'www.example.com', fail: ['chain'], v: '服务器只发了网站证书，没发中间 CA 证书，客户端拼不出通往根 CA 的链。浏览器常常能自己补全（下载或缓存过中间证书），所以“浏览器能打开、curl 和 Java 程序连不上”，是很典型的排查陷阱。', err: "curl: (60) SSL certificate problem: unable to get local issuer certificate\n浏览器：常常正常（会自动补全中间证书）\nJava：PKIX path building failed" },
  };
  const BASE = [
    { dir: 1, lab: 'ClientHello', h: 'ClientHello：我会这些算法，这是我的 key_share', d: '浏览器用明文发出：支持的 TLS 版本和密码套件、一个随机数、key_share（这次连接临时生成的 DH 公开值）、SNI = www.example.com（要访问哪个域名）、ALPN = h2, http/1.1（想用的应用协议）。' },
    { dir: -1, lab: 'ServerHello', h: 'ServerHello：就用这一套，这是我的 key_share', d: '服务器选定密码套件（比如 TLS_AES_128_GCM_SHA256），并回送自己的 key_share。到这里双方都能用 DH 算出同一把握手密钥，之后的消息全部加密。这仍然只走了半个 RTT。' },
    { dir: -1, lab: '{EncryptedExtensions}', enc: 1, h: '加密的扩展信息', d: '比如告诉客户端 ALPN 选定了 h2。从这条开始，窃听者只能看到乱码。' },
    { dir: -1, lab: '{Certificate}', enc: 1, h: '出示证书链', d: '服务器发来证书：“www.example.com 的公钥是这个”。它由中间 CA 签名，中间 CA 的证书又由根 CA 签名。' },
    { dir: -1, lab: '{CertificateVerify}', enc: 1, h: '证明私钥就在我手里', d: '服务器用证书对应的私钥，对到目前为止的全部握手消息签名。证书是公开的，谁都能拷一份；只有真正的主人才签得出这个名。' },
    { dir: -1, lab: '{Finished}', enc: 1, h: '服务器：我这边握手完毕', d: '一个覆盖全部握手消息的校验值（MAC）。中途要是有人篡改了任何一条（比如偷偷把算法降级），这里就对不上。' },
    { verify: 1, lab: '客户端验证证书', h: '客户端验证证书', d: '' },
  ];
  const OKTAIL = [
    { dir: 1, lab: '{Finished}', enc: 1, h: '客户端：我这边也完毕', d: '客户端也发出 Finished。整个握手只用了 1 个 RTT，TLS 1.2 需要 2 个。' },
    { dir: 0, lab: '{HTTP 请求 / 响应}', enc: 1, h: '加密的应用数据', d: 'GET / 和 200 OK 都在加密通道里传输，用的是从共享密钥派生出的对称密钥（AES-GCM 一类），又快又安全。浏览器地址栏出现锁形标志。' },
  ];
  const FAILTAIL = [{ dir: 1, lab: 'alert：bad_certificate', bad: 1, enc: 1, h: '客户端中止握手', d: '客户端发出告警并断开连接，一个字节的 HTTP 数据都没有发出。用户看到红色的警告页，程序抛出异常。' }];
  let sc = 'ok', cur = 0;
  const steps = () => BASE.concat(SC[sc].fail.length ? FAILTAIL : OKTAIL);
  const R = 36, TOP = 54;
  const draw = () => {
    const S = steps(), H = TOP + S.length * R + 10;
    const [w] = svgSize(svg, H);
    const L = Math.max(30, w * 0.1), Rx = w - L, mid = (L + Rx) / 2;
    let o = arrowDefs('tls-ar');
    o += `<text x="4" y="20" class="tb">浏览器</text><text x="${w - 4}" y="20" text-anchor="end" class="tb ${sc === 'mitm' ? 'tr' : ''}">${esc(SC[sc].srv)}</text>`;
    o += `<line x1="${L}" y1="30" x2="${L}" y2="${H - 4}" class="s-ink" stroke-width="2"/><line x1="${Rx}" y1="30" x2="${Rx}" y2="${H - 4}" class="s-ink" stroke-width="2"/>`;
    S.forEach((st, i) => {
      const y = TOP + i * R + 16, on = i === cur, fut = i > cur;
      o += `<g opacity="${fut ? 0.16 : 1}">`;
      if (st.verify) {
        const bad = SC[sc].fail.length && i <= cur;
        const bw = Math.min(Rx - L - 20, 220);
        o += `<rect x="${L + 6}" y="${y - 20}" width="${bw}" height="28" class="${bad ? 'f-red' : on ? 'f-ink' : 'f-card'} s-ink" stroke-width="1.2"/>`;
        o += `<text x="${L + 6 + bw / 2}" y="${y - 1}" text-anchor="middle" class="tb" style="fill:${bad || on ? 'var(--bg)' : 'var(--ink)'}">${bad ? '验证失败' : st.lab}</text>`;
      } else {
        const x1 = st.dir === -1 ? Rx - 4 : L + 4, x2 = st.dir === -1 ? L + 6 : Rx - 6;
        const cls = st.bad ? 's-red' : on ? 's-red' : 's-mute';
        const mk = on || st.bad ? 'tls-arr' : 'tls-ar';
        o += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" class="${cls}" stroke-width="${on ? 2.5 : 1.5}" ${st.bad ? 'stroke-dasharray="6 4"' : ''} marker-end="url(#${mk})" ${st.dir === 0 ? `marker-start="url(#${mk})"` : ''}/>`;
        const tw = Math.min(Rx - L - 16, st.lab.length * 8.2 + 14);
        if (st.enc) o += `<rect x="${mid - tw / 2}" y="${y - 22}" width="${tw}" height="18" class="f-ls"/>`;
        o += `<text x="${mid}" y="${y - 8}" text-anchor="middle" class="${on || st.bad ? 'tb' : ''} ${st.bad ? 'tr' : ''}">${esc(st.lab)}</text>`;
      }
      o += '</g>';
    });
    svg.innerHTML = o;
  };
  const vIdx = BASE.length - 1;
  const ui = () => {
    const S = steps(), st = S[cur], cfg = SC[sc];
    $('tls-n').textContent = `第 ${cur + 1} / ${S.length} 步 · ${st.enc ? '已加密' : st.verify ? '客户端本地检查' : '明文'}`;
    $('tls-h').textContent = st.h;
    $('tls-d').textContent = st.verify ? cfg.v : st.d;
    $('tls-prev').disabled = cur === 0;
    $('tls-next').textContent = cur === S.length - 1 ? '从头再来' : '下一步';
    const checked = cur >= vIdx;
    $('tls-chk').innerHTML = CHK.map(([k, t]) => {
      const bad = cfg.fail.includes(k);
      const pill = !checked ? '<span class="pill">待检查</span>' : bad ? '<span class="pill on">不通过</span>' : '<span class="pill ok">通过</span>';
      return `<li>${pill}<span>${t}</span></li>`;
    }).join('');
    const err = $('tls-err');
    err.hidden = !(checked && cfg.err);
    err.textContent = cfg.err;
    // 证书链
    const seen = cur >= 3;
    const box = (cls, t, s2) => `<div class="${cls}"><b>${t}</b><span>${s2}</span></div>`;
    let ch = '';
    if (!seen) ch = '<p class="small">证书还没发过来。</p>';
    else if (sc === 'mitm') ch = box('n07-c bad', '根 CA', '本机信任库里找不到它的签发者') + '<i>✕</i>' + box('n07-c', 'www.example.com', '签发者：它自己（自签名）');
    else {
      ch = box('n07-c', '根 CA', '预装在操作系统的信任库里') + '<i>签发 →</i>';
      ch += box(sc === 'mid' ? 'n07-c miss' : 'n07-c', '中间 CA', sc === 'mid' ? '服务器没发这一张' : '由根 CA 签名') + '<i>签发 →</i>';
      ch += box('n07-c' + (sc === 'name' || sc === 'exp' ? ' bad' : ''), sc === 'name' ? '*.example.net' : 'www.example.com', sc === 'exp' ? '有效期 2025-02-01 至 2026-01-31' : '有效期 2026-06-01 至 2027-06-30');
    }
    $('tls-chain').innerHTML = `<p class="n06-cap">证书链</p><div class="n07-crow">${ch}</div>`;
    draw();
  };
  const go = i => { const n = steps().length; cur = ((i % n) + n) % n; ui(); };
  $('tls-next').addEventListener('click', () => go(cur === steps().length - 1 ? 0 : cur + 1));
  $('tls-prev').addEventListener('click', () => go(cur - 1));
  $('tls-end').addEventListener('click', () => go(steps().length - 1));
  seg('tls-sc', d => { sc = d.s; cur = Math.min(cur, steps().length - 1); ui(); });
  watch(fig, draw);
  ui();
});

// ================= d-sniff =================
safe('d-sniff', () => {
  const CIP = '192.168.1.23', SIP = '203.0.113.20';
  const PORT = { telnet: 23, ftp: 21, http: 80, ssh: 22, sftp: 22, https: 443 };
  let proto = 'telnet', nonce = 1, timer = 0;
  // 伪随机密文：同样的输入、不同的会话，得到不同的乱码
  const garble = (seed, n) => {
    let h = 2166136261;
    for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    let out = '';
    for (let i = 0; i < n; i++) { h = Math.imul(h ^ (h >>> 13), 1274126177) ^ i; out += ((h >>> 24) & 255).toString(16).padStart(2, '0'); if (i % 2) out += ' '; }
    return out.trim();
  };
  const cap = (u, pw) => {
    const P = s => esc(s), M = s => `<mark>${esc(s)}</mark>`;
    const keys = s => [...s].map(c => esc(c)).join(' · ');
    const E = (len, i) => ({ e: 1, len, t: garble(proto + u + pw + nonce + i, Math.min(18, len)) + ' …' });
    const ssh = [
      { s: 1, len: 41, t: P('SSH-2.0-OpenSSH_9.6p1 Ubuntu-3ubuntu13') + ' <span class="n07-tag">明文：软件和版本</span>' },
      { len: 21, t: P('SSH-2.0-OpenSSH_9.8') },
      { len: 1512, t: 'KEXINIT：curve25519-sha256, ssh-ed25519, chacha20-poly1305@openssh.com … <span class="n07-tag">明文：算法清单</span>' },
      { len: 44, t: 'KEX_ECDH_INIT：' + garble('pub' + nonce, 8) + ' … <span class="n07-tag">明文，但只是 DH 公开值</span>' },
      { s: 1, len: 564, t: 'KEX_ECDH_REPLY：主机公钥 + 公开值 + 签名 <span class="n07-tag">明文，但无法用来解密</span>' },
      { sep: 1 },
    ];
    switch (proto) {
      case 'telnet': return [
        { s: 1, len: 14, t: P('Ubuntu login: ') },
        { len: u.length + 1, t: `逐键发送 ${u.length + 1} 个包：${keys(u)} · ⏎` },
        { s: 1, len: 10, t: P('Password: ') },
        { len: pw.length + 1, t: `逐键发送 ${pw.length + 1} 个包：<mark>${keys(pw)}</mark> · ⏎`, leak: 1 },
        { s: 1, len: 96, t: P(`Welcome to Ubuntu 24.04 LTS … ${u}@server:~$ `) },
      ];
      case 'ftp': return [
        { s: 1, len: 20, t: P('220 (vsFTPd 3.0.5)') },
        { len: u.length + 7, t: 'USER ' + P(u) },
        { s: 1, len: 34, t: P('331 Please specify the password.') },
        { len: pw.length + 7, t: 'PASS ' + M(pw), leak: 1 },
        { s: 1, len: 23, t: P('230 Login successful.') },
        { len: 6, t: 'PASV <span class="n07-tag">接下来文件内容走另一条数据连接，同样是明文</span>' },
      ];
      case 'http': {
        const body = 'username=' + encodeURIComponent(u) + '&password=' + encodeURIComponent(pw);
        return [
          { len: 160 + body.length, t: `POST /login HTTP/1.1<br>Host: www.example.com<br>Content-Type: application/x-www-form-urlencoded<br>Content-Length: ${new TextEncoder().encode(body).length}<br><br>username=${P(encodeURIComponent(u))}&amp;password=${M(encodeURIComponent(pw))}`, leak: 1 },
          { s: 1, len: 120, t: 'HTTP/1.1 302 Found<br>Set-Cookie: session=' + M(garble('ck' + u + pw, 6).replace(/ /g, '')) + ' <span class="n07-tag">登录后的会话凭证也被看见，可以直接冒充你</span>' },
        ];
      }
      case 'ssh': return [...ssh, E(52, 1), { s: 1, ...E(28, 2) }, E(96 + pw.length, 3), { s: 1, ...E(28, 4) }, E(112, 5), { s: 1, ...E(640, 6) }];
      case 'sftp': return [...ssh, E(52, 1), { s: 1, ...E(28, 2) }, E(96 + pw.length, 3), { s: 1, ...E(28, 4) }, E(72, 5), { s: 1, ...E(40, 6) }, E(88, 7), { s: 1, ...E(32768, 8) }];
      case 'https': return [
        { len: 517, t: 'ClientHello：SNI = <b>www.example.com</b>，ALPN = h2 … <span class="n07-tag">明文：访问的域名</span>' },
        { s: 1, len: 122, t: 'ServerHello：TLS 1.3，key_share … <span class="n07-tag">明文</span>' },
        { s: 1, ...E(2840, 1) },
        { ...E(64, 2) },
        { ...E(190 + u.length + pw.length, 3) },
        { s: 1, ...E(240, 4) },
      ];
    }
    return [];
  };
  const render = (lines, k) => {
    let t = 0;
    $('sn-cap').innerHTML = lines.slice(0, k).map((l, i) => {
      if (l.sep) return '<div class="n07-sep">从这里开始，后面全部加密</div>';
      t += 0.004 + (i % 3) * 0.011;
      const dir = l.s ? `${SIP}:${PORT[proto]} → ${CIP}` : `${CIP} → ${SIP}:${PORT[proto]}`;
      return `<div class="n07-pk${l.e ? ' enc' : ''}"><span class="n07-tm">${t.toFixed(3)}s</span><span class="n07-dr">${dir}</span><span class="n07-ln">${fmt(l.len, 0)} B</span><code>${l.t}</code></div>`;
    }).join('');
  };
  const login = () => {
    clearInterval(timer);
    const u = $('sn-u').value.slice(0, 32) || 'demo', pw = $('sn-pw').value.slice(0, 32) || 'hunter2';
    nonce++;
    const lines = cap(u, pw), pk = lines.filter(l => !l.sep), bytes = pk.reduce((a, l) => a + l.len, 0);
    const leak = lines.some(l => l.leak);
    $('sn-leak').textContent = leak ? '是，明文可见' : '没有';
    $('sn-leak').parentElement.classList.toggle('hot', leak);
    $('sn-port').textContent = PORT[proto];
    $('sn-meta').textContent = `窃听者照样知道：${CIP} 在和 ${SIP} 的 ${PORT[proto]} 端口通信，共 ${pk.length} 个包、约 ${fmt(bytes, 0)} 字节，以及每个包的时间${proto === 'https' ? '；SNI 还暴露了域名 www.example.com' : ''}${proto === 'ssh' || proto === 'sftp' ? '；版本号和算法清单也是明文' : ''}。`;
    if (RM()) { render(lines, lines.length); return; }
    let k = 0;
    render(lines, 0);
    timer = setInterval(() => { k++; render(lines, k); if (k >= lines.length) clearInterval(timer); }, 220);
  };
  seg('sn-p', d => { proto = d.p; login(); });
  $('sn-f').addEventListener('submit', e => { e.preventDefault(); login(); });
  login();
});

// ================= d-ssh =================
safe('d-ssh', () => {
  const svg = $('ssh-svg'), fig = svg.parentElement;
  const CONN = [
    { h: 'TCP 连接到服务器的 22 端口', d: 'SSH 跑在 TCP 之上，先完成三次握手，由 sshd 进程在 22 端口接受连接。这一步就失败的话，会报 Connection refused 或 Connection timed out，问题出在网络、端口或防火墙，和 SSH 本身无关。' },
    { h: '互报版本、协商算法（明文）', d: '双方先用明文互报版本（SSH-2.0-OpenSSH_9.x），再各自列出支持的密钥交换、主机密钥、加密和 MAC 算法，取双方都支持、排得最靠前的那一组。老旧服务器报 “no matching host key type found”，就是这一步谈崩了。' },
    { h: '密钥交换 + 校验主机密钥', d: '用 curve25519 之类的算法做一次 Diffie-Hellman，双方算出同一把会话密钥，从此全程加密。服务器还要用主机密钥给这次交换签名，客户端拿签名去和 ~/.ssh/known_hosts 里记录的指纹比对。第一次连接会问你认不认这个指纹；以后指纹一旦对不上，就报警并拒绝连接。' },
    { h: '用户认证：证明“我是谁”', d: '在已经加密的通道里认证用户。公钥认证的做法是：客户端用私钥 ~/.ssh/id_ed25519 签名，服务器用 ~/.ssh/authorized_keys 里的公钥验证，私钥从不离开本机。也可以用密码，不过密码同样在加密通道里传。ssh-agent 可以替你保管已经解锁的私钥。' },
    { h: '连接协议：一条连接，多个通道', d: '认证通过后，连接协议在这一条加密连接里开出多个逻辑通道：一个跑交互 Shell，一个跑 SFTP 子系统，一个做端口转发……各通道互不阻塞，还各有自己的流量控制。配置 ControlMaster 以后，多个终端窗口还能共用这一条连接。' },
  ];
  const MODES = {
    L: { h: '本地转发：把服务器上的 Redis “搬”到本机端口', d: 'ssh 在 Mac 上监听 127.0.0.1:6379。redis-cli 连本机的 6379，数据进入隧道；到了服务器，由 sshd 代为连接 127.0.0.1:6379 上的 Redis。Redis 只监听回环地址，安全组也不用开放 6379。', ch: 2, open: '只有 22',
      cmd: [['ssh -L 6379:127.0.0.1:6379 demo@server', '建立隧道（保持这个窗口不关）'], ['redis-cli -h 127.0.0.1 -p 6379', '另开一个终端，像连本机一样连远程 Redis']] },
    R: { h: '远程转发：让服务器反过来访问你的本机', d: 'sshd 在服务器上监听 127.0.0.1:8080，访问它的数据沿隧道回到 Mac，再由 ssh 客户端连接本机 3000 端口上的开发服务。适合临时让远程环境回调你本地的服务。', ch: 2, open: '只有 22',
      cmd: [['ssh -R 8080:127.0.0.1:3000 demo@server', '把本机 3000 端口暴露给服务器'], ['curl http://127.0.0.1:8080', '在服务器上执行，请求会落到你的 Mac']] },
    J: { h: '跳板机：先上堡垒机，再进内网', d: '内网服务器没有公网 IP，只有跳板机对外开放 22。-J 让 ssh 先连上跳板机，请它开一个通往 10.0.0.12:22 的转发通道，再在这个通道里和内网服务器重新完整地握手一次。跳板机只转发加密字节，看不到里面的内容，也不需要保存你的私钥。', ch: 1, open: '跳板机 22',
      cmd: [['ssh -J demo@bastion demo@10.0.0.12', '经跳板机登录内网服务器'], ['ssh -J demo@bastion -L 3306:127.0.0.1:3306 demo@10.0.0.12', '再叠加本地转发：在 Mac 上连内网的 MySQL']] },
  };
  const CMD0 = [['ssh demo@server', '登录（用户名 demo、主机 server 都是示例）'], ['ssh -vvv demo@server', '打印协商和认证的每一步，排查连接问题时用'], ['ssh-keygen -t ed25519 && ssh-copy-id demo@server', '生成密钥对，并把公钥装到服务器上']];
  let mode = 'conn', cur = 0;
  const draw = () => {
    const [w, H] = svgSize(svg, 300);
    const mw = clamp(w * 0.27, 92, 200), x0 = 4, x1 = w - 4 - mw, py = 100, ph = 40, iw = mw - 16, ih = 34;
    const J = mode === 'J', conn = mode === 'conn', step = conn ? cur : 9;
    const bw = clamp(w * 0.2, 72, 140), bx = w / 2 - bw / 2;
    const ibox = (x, y, t, on) => `<rect x="${x}" y="${y}" width="${iw}" height="${ih}" class="${on ? 'f-ink s-ink' : 'f-card s-ink'}" stroke-width="1.2"/><text x="${x + iw / 2}" y="${y + 22}" text-anchor="middle" class="tb" style="fill:${on ? 'var(--bg)' : 'var(--ink)'}">${t}</text>`;
    let o = arrowDefs('ssh-ar');
    // 外框
    o += `<rect x="${x0}" y="36" width="${mw}" height="${H - 44}" class="f-pale s-rule" stroke-width="1"/><text x="${x0 + 6}" y="26" class="tb">你的 Mac</text>`;
    o += `<rect x="${x1}" y="36" width="${mw}" height="${H - 44}" class="f-pale s-rule" stroke-width="1"/><text x="${w - 6}" y="26" text-anchor="end" class="tb">${J ? '内网服务器' : 'Linux 服务器'}</text>`;
    if (J) {
      o += `<rect x="${bx}" y="${py - 36}" width="${bw}" height="72" class="f-pale s-rule"/><text x="${w / 2}" y="${py - 44}" text-anchor="middle" class="tb">跳板机</text>`;
      o += `<rect x="${bx + 8}" y="${py - ih / 2 - 8}" width="${bw - 16}" height="${ih}" class="f-card s-ink" stroke-width="1.2"/><text x="${w / 2}" y="${py - 3}" text-anchor="middle" class="tb">sshd :22</text>`;
      o += `<text x="${(x0 + mw + bx) / 2}" y="${H - 14}" text-anchor="middle" class="tm">公网</text><text x="${(bx + bw + x1) / 2}" y="${H - 14}" text-anchor="middle" class="tm">内网</text>`;
      o += `<line x1="${(bx + bw + x1) / 2 - 30}" y1="${H - 30}" x2="${(bx + bw + x1) / 2 + 30}" y2="${H - 30}" class="s-rule"/>`;
    } else {
      o += `<text x="${w / 2}" y="${H - 14}" text-anchor="middle" class="tm">互联网（不可信）</text>`;
    }
    // 隧道
    const pipe = (a, b) => `<rect x="${a}" y="${py - ph / 2}" width="${b - a}" height="${ph}" rx="${ph / 2}" class="f-ss s-slate" stroke-width="1.5"/>`;
    const L1 = x0 + mw, R1 = J ? bx : x1, L2 = J ? bx + bw : 0;
    if (step >= 2) {
      o += pipe(L1 - 6, R1 + 6);
      if (J) o += pipe(L2 - 6, x1 + 6);
    } else {
      o += `<line x1="${L1}" y1="${py}" x2="${x1}" y2="${py}" class="s-ink" stroke-width="2" ${step === 1 ? '' : 'stroke-dasharray="6 4"'} marker-end="url(#ssh-ar)"/>`;
      o += `<text x="${w / 2}" y="${py - 10}" text-anchor="middle" class="halo tm">${step === 0 ? 'TCP 握手 → :22' : '版本 / 算法（明文）'}</text>`;
    }
    const wide = w >= 560;
    if (conn && step >= 2) {
      const lab = step === 2 ? '会话密钥已就绪，全程加密' : step === 3 ? '加密通道里做公钥认证' : '';
      if (lab) o += `<text x="${w / 2}" y="${py + 5}" text-anchor="middle" class="tb ts">${wide ? lab : step === 2 ? '已加密' : '认证'}</text>`;
      if (step === 2) o += `<text x="${x0 + mw / 2}" y="${py + ih / 2 + 22}" text-anchor="middle" class="tm">比对 known_hosts</text><text x="${x1 + mw / 2}" y="${py + ih / 2 + 22}" text-anchor="middle" class="tm">主机密钥签名</text>`;
      if (step === 3) o += `<text x="${x0 + mw / 2}" y="${py + ih / 2 + 22}" text-anchor="middle" class="tm">私钥签名</text><text x="${x1 + mw / 2}" y="${py + ih / 2 + 22}" text-anchor="middle" class="tm">authorized_keys</text>`;
      if (step === 4) {
        [['Shell', -12], ['SFTP', 0], ['转发', 12]].forEach(([t, dy]) => {
          o += `<line x1="${L1 + 4}" y1="${py + dy}" x2="${x1 - 4}" y2="${py + dy}" class="s-slate" stroke-width="1.5"/>`;
          if (wide) o += `<text x="${L1 + 14 + (dy + 12) * 6}" y="${py + dy - 2}" class="tm" style="font-size:13px">${t}</text>`;
        });
      }
    }
    // 两端的进程
    o += ibox(x0 + 8, py - ih / 2, 'ssh 客户端', conn && step <= 1);
    o += ibox(x1 + 8, py - ih / 2, 'sshd :22', conn && step <= 1);
    const by = py + 86;
    if (mode === 'L') { o += ibox(x0 + 8, by, 'redis-cli', true); o += ibox(x1 + 8, by, 'Redis 6379', false); }
    if (mode === 'R') { o += ibox(x0 + 8, by, '开发服务 3000', false); o += ibox(x1 + 8, by, 'curl :8080', true); }
    if (conn && step === 4) { o += ibox(x1 + 8, by, 'bash / sftp', false); }
    // 转发路径
    const cx0 = x0 + mw / 2, cx1 = x1 + mw / 2, ex0 = x0 + 8 + iw, ex1 = x1 + 8, bot = py + ih / 2;
    const seg2 = (a, b, y) => { o += `<line x1="${a}" y1="${y}" x2="${b}" y2="${y}" class="s-red" stroke-width="3" marker-end="url(#ssh-arr)"/>`; };
    const lab = t => { if (wide) o += `<text x="${w / 2}" y="${py - ph / 2 - 8}" text-anchor="middle" class="tr tb">${t}</text>`; };
    if (mode === 'L') { o += `<line x1="${cx0}" y1="${by}" x2="${cx0}" y2="${bot + 3}" class="s-red" stroke-width="3" marker-end="url(#ssh-arr)"/>`; seg2(ex0 + 2, ex1 - 3, py); o += `<line x1="${cx1}" y1="${bot}" x2="${cx1}" y2="${by - 3}" class="s-red" stroke-width="3" marker-end="url(#ssh-arr)"/>`; lab('redis-cli → 本机 6379 → 隧道 → sshd → Redis'); }
    if (mode === 'R') { o += `<line x1="${cx1}" y1="${by}" x2="${cx1}" y2="${bot + 3}" class="s-red" stroke-width="3" marker-end="url(#ssh-arr)"/>`; seg2(ex1 - 2, ex0 + 3, py); o += `<line x1="${cx0}" y1="${bot}" x2="${cx0}" y2="${by - 3}" class="s-red" stroke-width="3" marker-end="url(#ssh-arr)"/>`; lab('服务器 :8080 → 隧道 → ssh 客户端 → Mac :3000'); }
    if (J) { seg2(ex0 + 2, ex1 - 3, py + 13); lab('里层 SSH 会话穿过跳板机，端到端加密'); }
    if (mode === 'L' || mode === 'R') o += `<text x="${x0 + mw / 2}" y="${by + ih + 18}" text-anchor="middle" class="tm">${mode === 'L' ? '连 127.0.0.1:6379' : '监听 127.0.0.1:3000'}</text><text x="${x1 + mw / 2}" y="${by + ih + 18}" text-anchor="middle" class="tm">${mode === 'L' ? '只听 127.0.0.1' : '连 127.0.0.1:8080'}</text>`;
    svg.innerHTML = o;
  };
  const cmds = list => list.map(([c, t]) => `<div class="cmd"><code>${esc(c)}</code><span>${esc(t)}</span><button class="b" type="button" data-c="${esc(c)}">复制</button></div>`).join('');
  const ui = () => {
    const conn = mode === 'conn', st = conn ? CONN[cur] : MODES[mode];
    $('ssh-n').textContent = conn ? `建立连接 · 第 ${cur + 1} / ${CONN.length} 步` : { L: '本地转发', R: '远程转发', J: 'ProxyJump' }[mode];
    $('ssh-h').textContent = st.h; $('ssh-d').textContent = st.d;
    $('ssh-nav').hidden = !conn;
    $('ssh-prev').disabled = cur === 0;
    $('ssh-next').textContent = cur === CONN.length - 1 ? '从头再来' : '下一步';
    $('ssh-ch').textContent = conn ? (cur === 4 ? 3 : 0) : st.ch;
    $('ssh-open').textContent = conn ? '只有 22' : st.open;
    $('ssh-cmd').innerHTML = cmds(conn ? CMD0 : st.cmd);
    draw();
  };
  $('ssh-cmd').addEventListener('click', e => {
    const b = e.target.closest('button[data-c]'); if (!b) return;
    const done = t => { b.textContent = t; setTimeout(() => { b.textContent = '复制'; }, 1600); };
    try { navigator.clipboard.writeText(b.dataset.c).then(() => done('已复制'), () => done('请手动选中复制')); } catch (err) { done('请手动选中复制'); }
  });
  $('ssh-next').addEventListener('click', () => { cur = cur === CONN.length - 1 ? 0 : cur + 1; ui(); });
  $('ssh-prev').addEventListener('click', () => { cur = Math.max(0, cur - 1); ui(); });
  seg('ssh-m', d => { mode = d.m; ui(); });
  watch(fig, draw);
  ui();
});
}
