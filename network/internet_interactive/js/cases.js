// 经典案例与学习路线：d-web（HTTPS 瀑布图）、q10（十个问题自测）
{
const { $, safe, esc, fmt } = M;

// ---------------- d-web ----------------
safe('d-web', () => {
  const PLACES = [['同一机房', 1], ['同城', 10], ['跨省', 40], ['跨国', 160], ['卫星链路', 600]];
  const DNS = 60, EDGE = 8, PAGE = 60, BW = 50, MSS = 1.46, ICW = 10; // ms、ms、KB、Mbps、KB、段
  const st = { pi: 2, srv: 60, p: 't13', dns: false, ka: false, cdn: false, hit: true };
  const tog = (id, k) => $(id).addEventListener('click', () => {
    st[k] = !st[k]; $(id).setAttribute('aria-pressed', st[k]);
    if (k === 'cdn') $('wf-hit').hidden = !st.cdn;
    draw();
  });
  const draw = () => {
    const [pname, R0] = PLACES[st.pi];
    document.querySelector('output[for="wf-rtt"]').textContent = `${pname} · RTT ${R0} ms`;
    document.querySelector('output[for="wf-srv"]').textContent = `${st.srv} ms`;
    const R = st.cdn ? Math.min(R0, EDGE) : R0;
    const rows = []; let t = 0, rt = 0, wait = 0;
    const add = (lab, cls, segs) => { const d = segs.reduce((a, s) => a + s[0], 0); rows.push({ lab, cls, t, d, segs }); t += d; };
    if (!st.dns && !st.ka) { add('DNS 查询', 'la', [[DNS, 'la']]); wait += DNS; }
    if (!st.ka) {
      if (st.p === 'q') { add('QUIC 握手（已含 TLS 1.3）', 'lt', [[R, 'lt']]); rt += 1; wait += R; }
      else {
        add('TCP 三次握手', 'lt', [[R, 'lt']]); rt += 1; wait += R;
        const n = st.p === 't12' ? 2 : 1;
        add(`TLS ${st.p === 't12' ? '1.2' : '1.3'} 握手（${n} 个往返）`, 'ls', [[n * R, 'ls']]); rt += n; wait += n * R;
      }
    }
    // 请求：去程半个 RTT，处理，回程半个 RTT
    let mid;
    if (st.cdn && st.hit) mid = [[2, 'srv', 'CDN 直接从缓存返回']];
    else if (st.cdn) mid = [[R0, 'ori', 'CDN 回源往返'], [st.srv, 'srv', '源站处理']];
    else mid = [[st.srv, 'srv', '服务器处理']];
    add('发请求，等第一个字节', 'ln', [[R / 2, 'ln'], ...mid, [R / 2, 'ln']]); rt += 1; wait += R;
    if (st.cdn && !st.hit) wait += R0;
    // 下载：慢启动下需要几轮；复用的连接窗口已经张开
    let need = PAGE, cw = ICW * MSS, rounds = 0;
    while ((need -= cw) > 0) { rounds++; cw *= 2; }
    if (st.ka) rounds = 0;
    const tx = PAGE * 8 / BW; // ms
    add(rounds ? `下载 60 KB（慢启动多等 ${rounds} 轮）` : '下载 60 KB', 'll', [...(rounds ? [[rounds * R, 'll']] : []), [tx, 'tx']]);
    rt += rounds; wait += rounds * R;
    const T = t, span = T * 1.04 || 1;
    $('wf').innerHTML = rows.map(r => `<div class="wf-r"><span>${esc(r.lab)}<small>${fmt(r.d, 0)} ms</small></span><div class="wf-tk"><div class="wf-bar" style="left:${r.t / span * 100}%;width:${Math.max(r.d / span * 100, .6)}%">${r.segs.map(s => `<i class="wf-${s[1]}" style="flex:${s[0]}" title="${esc(s[2] || '')}"></i>`).join('')}</div></div></div>`).join('');
    // 刻度
    const step = [10, 20, 50, 100, 200, 500, 1000, 2000].find(s => span / s <= 6) || 5000;
    let ax = '<span></span><div class="wf-tk">';
    for (let v = 0; v <= span; v += step) ax += `<em style="left:${v / span * 100}%">${v} ms</em>`;
    $('wf-ax').innerHTML = ax + '</div>';
    $('wf-tot').textContent = fmt(T, 0) + ' ms';
    $('wf-net').textContent = Math.round(wait / T * 100) + '%';
    $('wf-rt').textContent = rt + ' 次';
  };
  $('wf-rtt').addEventListener('input', e => { st.pi = +e.target.value; draw(); });
  $('wf-srv').addEventListener('input', e => { st.srv = +e.target.value; draw(); });
  M.seg('wf-proto', d => { st.p = d.p; draw(); });
  M.seg('wf-hit', d => { st.hit = d.h === '1'; draw(); });
  tog('wf-dns', 'dns'); tog('wf-ka', 'ka'); tog('wf-cdn', 'cdn');
  draw();
});

// ---------------- 十个问题 ----------------
safe('q10', () => {
  const Q = [
    ['为什么网络需要分层，分层解决了什么复杂性？', 'd-osi'],
    ['一个数据包从 Mac 发出，到达远程 Linux，完整经过什么过程？', 'd-encap'],
    ['MAC、IP、域名、端口和 Socket 如何关联？', 'd-arp'],
    ['交换机和路由器的工作机制有什么本质区别？', 'd-switch'],
    ['IP 为什么不保证可靠交付？TCP 如何实现可靠传输？', 'd-arq'],
    ['TCP 的流量控制与拥塞控制如何协同？', 'd-cwnd'],
    ['TCP、UDP、QUIC 分别适合什么样的通信需求？', 'd-hol'],
    ['SSH、SFTP、FTP、HTTP、MySQL、Redis 的协议结构有什么差异？', 'd-resp'],
    ['TLS、SSH、VPN 分别在哪一层提供什么安全能力？', 'd-tls'],
    ['Linux 内核如何将网卡收到的数据交付给 Java 应用？', 'd-rx'],
  ];
  const KEY = 'net-q10';
  let done = [];
  try { done = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { done = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* 存不了就算了 */ } };
  const cnt = () => { $('q10-n').textContent = `已勾选 ${done.length} / ${Q.length}`; };
  $('q10').innerHTML = Q.map(([q, id], i) => `<li><label><input type="checkbox" id="q10-${i}" data-i="${i}"${done.includes(i) ? ' checked' : ''}><span>${esc(q)}</span></label><a href="#${id}">去演示</a></li>`).join('');
  $('q10').addEventListener('change', e => {
    const i = +e.target.dataset.i;
    done = e.target.checked ? [...new Set([...done, i])] : done.filter(x => x !== i);
    save(); cnt();
  });
  cnt();
});
}
