// M01 信息与计算基础：一个字节的四种读法、补码减法、UTF-8、浮点数
{
  const { $, safe, esc } = M;

  M.term('codepoint', { n: '码点（code point）', d: 'Unicode 给每个字符分配的编号，写作 U+ 加十六进制，例如「计」是 U+8BA1。它只是编号，还不是存进内存的字节。', a: '像学号：先给每个人编号，登记到表格里时再决定写成什么格式。', m: 'M01' });
  M.term('surrogate', { n: '代理对（surrogate pair）', d: 'UTF-16 用两个 16 位单元拼出编号大于 U+FFFF 的字符（很多生僻字和表情符号）。所以 Java 的 length() 数的是 16 位单元，不一定等于字符数。', m: 'M01' });
  M.term('mantissa', { n: '尾数与指数', d: '浮点数按科学计数法存：符号 × 1.尾数 × 2^指数。尾数位决定精度（有效数字有几位），指数位决定范围（能表示多大、多小）。', a: '像 6.02 × 10²³：6.02 是尾数，23 是指数。', m: 'M01' });
  M.term('halting', { n: '停机问题', d: '不存在一个通用程序，能对任意程序和输入判断它最终会不会停下来。图灵在 1936 年证明了这一点：有些问题原理上就无法用算法解决。', m: 'M01' });

  const neg = x => (x < 0 ? '−' + -x : '' + x);           // 用真正的减号
  const s8 = x => (x > 127 ? x - 256 : x);
  const bin = (x, n = 8) => (x >>> 0).toString(2).padStart(n, '0').slice(-n);

  // ---------- 一个字节的四种读法 ----------
  safe('d-bits', () => {
    const box = $('b-bits'), msg = $('b-msg');
    let v = 100;
    box.innerHTML = [...Array(8)].map((_, i) => {
      const w = 7 - i;
      return `<button class="bit${w === 7 ? ' m01-msb' : ''}" data-w="${w}" aria-pressed="false" aria-label="第 ${w} 位，权重 ${w === 7 ? '128，补码里是 −128' : 2 ** w}"><b>0</b><span>${w === 7 ? '±128' : 2 ** w}</span></button>`;
    }).join('');
    const bs = [...box.querySelectorAll('button')];

    const draw = () => {
      bs.forEach(b => {
        const on = (v >> +b.dataset.w) & 1;
        b.setAttribute('aria-pressed', !!on);
        b.querySelector('b').textContent = on;
      });
      const s = s8(v);
      $('b-u').textContent = v;
      $('b-s').textContent = neg(s);
      $('b-h').textContent = '0x' + v.toString(16).toUpperCase().padStart(2, '0');
      $('b-c').textContent = v >= 32 && v < 127 ? `'${String.fromCharCode(v)}'` : v < 32 || v === 127 ? '控制字符' : '超出 ASCII';
      const on = [7, 6, 5, 4, 3, 2, 1, 0].filter(w => (v >> w) & 1);
      const uParts = on.map(w => 2 ** w);
      const sParts = on.map(w => (w === 7 ? -128 : 2 ** w));
      const join = a => a.length ? a.map((x, i) => (i === 0 ? neg(x) : x < 0 ? '− ' + -x : '+ ' + x)).join(' ') : '0';
      $('b-calc').innerHTML = `二进制 <b>${bin(v).slice(0, 4)} ${bin(v).slice(4)}</b><br>无符号：${join(uParts)} = <b>${v}</b><br>补码：　${join(sParts)} = <b style="color:var(--red)">${neg(s)}</b>`;
    };
    const set = (nv, m = '') => { v = nv & 255; msg.textContent = m; draw(); };

    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      set(v ^ (1 << +b.dataset.w));
    });
    $('b-inc').onclick = () => {
      const m = v === 127 ? '有符号溢出：127 + 1 → −128。进位冲进了符号位。' : v === 255 ? '无符号回绕：255 + 1 → 0，第 9 位进位被丢掉（补码读法是 −1 + 1 = 0，正确）。' : '';
      set(v + 1, m);
    };
    $('b-dec').onclick = () => {
      const m = v === 128 ? '有符号溢出：−128 − 1 → 127。' : v === 0 ? '无符号回绕：0 − 1 → 255；按补码读正好是 −1。' : '';
      set(v - 1, m);
    };
    $('b-neg').onclick = () => {
      const was = s8(v), nv = ((~v) + 1) & 255;
      const m = v === 128 ? '−128 取反加一还是 −128：8 位补码里没有 +128。' : `${neg(was)} 取反得 ${bin((~v) & 255)}，再加 1 得 ${bin(nv)}，也就是 ${neg(s8(nv))}。`;
      set(nv, m);
    };
    $('b-pre').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      set(+b.dataset.v);
    });
    draw();
  });

  // ---------- 补码把减法变加法 ----------
  safe('d-bits', () => {
    const ia = $('s-a'), ib = $('s-b');
    const cells = (str, cls = '') => [...str].map((c, i) => `<td class="${i === 4 ? 'g ' : ''}${cls}">${c}</td>`).join('');
    const draw = () => {
      const a = +ia.value, b = +ib.value;
      document.querySelector('output[for="s-a"]').textContent = neg(a);
      document.querySelector('output[for="s-b"]').textContent = neg(b);
      const A = a & 255, B = b & 255, nb = (~B) & 255, mb = (nb + 1) & 255;
      $('s-neg').innerHTML =
        `<tr><th>b</th><td></td>${cells(bin(B))}<td class="v">${neg(b)}</td></tr>` +
        `<tr><th>取反 ~b</th><td></td>${cells(bin(nb))}<td class="v">${neg(s8(nb))}</td></tr>` +
        `<tr class="sum"><th>加 1 得 −b</th><td></td>${cells(bin(mb))}<td class="v">${neg(s8(mb))}</td></tr>`;
      // 逐位进位
      const c = [0];
      for (let i = 0; i < 8; i++) c[i + 1] = (((A >> i) & 1) + ((mb >> i) & 1) + c[i]) >> 1;
      const sum = A + mb, res = sum & 255, out = sum >> 8;
      const cy = [8, 7, 6, 5, 4, 3, 2, 1, 0].map((i, k) => `<td class="${k === 5 ? 'g' : ''}">${i > 0 && c[i] ? '1' : ''}</td>`).join('');
      $('s-add').innerHTML =
        `<tr class="cy"><th>进位</th>${cy}<td class="v"></td></tr>` +
        `<tr><th>a</th><td></td>${cells(bin(A))}<td class="v">${neg(a)}</td></tr>` +
        `<tr><th>+ (−b)</th><td></td>${cells(bin(mb))}<td class="v">${neg(s8(mb))}</td></tr>` +
        `<tr class="sum"><th>和</th><td class="drop" title="冲出第 8 位的进位，丢弃">${out}</td>${cells(bin(res))}<td class="v">${neg(s8(res))}</td></tr>`;
      const t = a - b, ovf = t < -128 || t > 127;
      $('s-res').textContent = neg(s8(res));
      $('s-true').textContent = neg(t);
      $('s-msg').textContent = ovf
        ? `溢出：${neg(t)} 超出了 8 位能表示的 −128 到 127，结果绕成了 ${neg(s8(res))}。`
        : b === -128 ? '注意 −(−128) 在 8 位里放不下，取反加一又变回 −128，但这次加法结果仍然正确。'
        : `结果正确。最左边被划掉的 ${out} 是冲出第 8 位的进位，直接丢弃。`;
      $('s-msg').style.color = ovf ? 'var(--red)' : '';
    };
    ia.addEventListener('input', draw);
    ib.addEventListener('input', draw);
    draw();
  });

  // ---------- 字符串在内存里长什么样 ----------
  safe('d-utf8', () => {
    const inp = $('u-in'), tab = $('u-tab'), enc8 = new TextEncoder();
    let mode = 8;
    const hx = (x, n = 2) => x.toString(16).toUpperCase().padStart(n, '0');
    const show = ch => ch === ' ' ? '空格' : /[\u0000-\u001f\u007f]/.test(ch) ? '控制' : esc(ch);
    // UTF-8：高亮首字节前缀与续字节前缀
    const b8 = x => {
      const s = bin(x), p = x < 0x80 ? 1 : x < 0xC0 ? 2 : x < 0xE0 ? 3 : x < 0xF0 ? 4 : 5;
      const cls = x >= 0x80 && x < 0xC0 ? 'm01-cont' : 'm01-pre';
      return `<span class="${cls}">${s.slice(0, p)}</span>${s.slice(p)}`;
    };
    const b16 = u => {
      const s = bin(u, 16);
      return u >= 0xD800 && u <= 0xDFFF ? `<span class="${u < 0xDC00 ? 'm01-pre' : 'm01-cont'}">${s.slice(0, 6)}</span>${s.slice(6)}` : s;
    };
    const draw = () => {
      const str = inp.value, chars = [...str];
      let n8 = 0, n16 = 0;
      const rows = chars.map(ch => {
        const cp = ch.codePointAt(0), u8 = [...enc8.encode(ch)];
        const u16 = [...Array(ch.length)].map((_, i) => ch.charCodeAt(i));
        n8 += u8.length; n16 += u16.length * 2;
        const bytes = mode === 8 ? u8.map(b => hx(b)).join(' ') : u16.map(u => hx(u >> 8) + ' ' + hx(u & 255)).join(' ');
        const bits = mode === 8 ? u8.map(b8).join(' ') : u16.map(b16).join(' ');
        const nb = mode === 8 ? u8.length : u16.length * 2;
        return `<tr><td class="m01-ch">${show(ch)}</td><td class="mono">U+${hx(cp, 4)}</td><td class="mono">${bytes}<br><span class="small">${nb} 字节</span></td><td class="mono" style="text-align:left;white-space:nowrap">${bits}</td></tr>`;
      }).join('');
      tab.innerHTML = `<thead><tr><th>字符</th><th>码点</th><th>${mode === 8 ? 'UTF-8' : 'UTF-16'} 字节</th><th style="text-align:left">二进制</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="small">输入点什么试试</td></tr>'}</tbody>`;
      $('u-n').textContent = chars.length;
      $('u-len').textContent = str.length;
      const mx = Math.max(n8, n16, 1);
      $('u-bars').innerHTML = [['UTF-8', n8, 8], ['UTF-16', n16, 16]].map(([nm, n, m]) =>
        `<div><span>${nm}</span><em class="${m === mode ? 'hot' : ''}" style="width:${Math.max(2, n / mx * 100)}%">${n} 字节</em></div>`).join('');
    };
    inp.addEventListener('input', draw);
    M.seg('u-enc', d => { mode = +d.e; draw(); });
    draw();
  });

  // ---------- 0.1 为什么存不准 ----------
  safe('d-float', () => {
    const inp = $('f-in'), grid = $('f-bits'), msg = $('f-msg');
    const dv = new DataView(new ArrayBuffer(8));
    let prec = 64, bits = '', want = null, src = '0.1';

    // 精确十进制：{ n: BigInt, s: 小数位数 }，值 = n / 10^s
    const P10 = k => 10n ** BigInt(k);
    const dParse = t => {
      const m = /^(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(t); if (!m) return null;
      const fr = m[2] || '', ex = +(m[3] || 0);
      let n = BigInt((m[1] || '0') + fr), s = fr.length - ex;
      if (s < 0) { n *= P10(-s); s = 0; }
      return { n, s };
    };
    const align = (a, b) => { const s = Math.max(a.s, b.s); return [a.n * P10(s - a.s), b.n * P10(s - b.s), s]; };
    const dAdd = (a, b) => { const [x, y, s] = align(a, b); return { n: x + y, s }; };
    const dSub = (a, b) => { const [x, y, s] = align(a, b); return { n: x - y, s }; };
    const dMul = (a, b) => ({ n: a.n * b.n, s: a.s + b.s });
    const dStr = (d, cap = 9999) => {
      const ng = d.n < 0n; let t = (ng ? -d.n : d.n).toString();
      let o = t;
      if (d.s > 0) {
        t = t.padStart(d.s + 1, '0');
        const fr = t.slice(-d.s).replace(/0+$/, '');
        o = t.slice(0, -d.s) + (fr ? '.' + fr : '');
      }
      o = (ng ? '−' : '') + o;
      return o.length > cap ? o.slice(0, cap) + '…' : o;
    };
    const dSci = d => {
      if (d.n === 0n) return '0';
      const ng = d.n < 0n, t = (ng ? -d.n : d.n).toString(), e = t.length - 1 - d.s;
      const m = (t[0] + '.' + t.slice(1, 3)).replace(/\.?0+$/, '');
      if (e >= -3 && e <= 6) return neg(+Number(dStr(d).replace('−', '-')).toPrecision(3));
      return `${ng ? '−' : ''}${m} × 10<sup>${neg(e)}</sup>`;
    };

    // 解析算式：数字与 + − × ÷，先乘除后加减；每一步都按所选精度舍入
    const evalExpr = (str, R) => {
      const s = str.replace(/\s+/g, '').replace(/[×xX*]/g, '*').replace(/[÷/]/g, '/').replace(/[−–]/g, '-');
      const tk = s.match(/(\d+\.?\d*|\.\d+)(e[+-]?\d+)?|[+\-*/]/gi);
      if (!tk || tk.join('') !== s) return null;
      const nums = [], ops = [];
      let sign = 1, expectNum = true;
      for (const t of tk) {
        if (expectNum) {
          if (t === '-') { sign = -sign; continue; }
          if (t === '+') continue;
          if (/[*/]/.test(t)) return null;
          const d = dParse(t); if (!d) return null;
          nums.push({ v: R(sign * Number(t)), d: sign < 0 ? { n: -d.n, s: d.s } : d });
          sign = 1; expectNum = false;
        } else { ops.push(t); expectNum = true; }
      }
      if (expectNum) return null;
      const ap = (a, o, b) => ({
        v: R(o === '+' ? a.v + b.v : o === '-' ? a.v - b.v : o === '*' ? a.v * b.v : a.v / b.v),
        d: a.d && b.d && o !== '/' ? (o === '+' ? dAdd(a.d, b.d) : o === '-' ? dSub(a.d, b.d) : dMul(a.d, b.d)) : null
      });
      const n2 = [nums[0]], o2 = [];
      ops.forEach((o, i) => { if (o === '*' || o === '/') n2.push(ap(n2.pop(), o, nums[i + 1])); else { o2.push(o); n2.push(nums[i + 1]); } });
      let r = n2[0];
      o2.forEach((o, i) => { r = ap(r, o, n2[i + 1]); });
      return { ...r, ops: ops.length };
    };

    const L = () => (prec === 32 ? { E: 8, F: 23, B: 127 } : { E: 11, F: 52, B: 1023 });
    const toBits = x => {
      if (prec === 32) { dv.setFloat32(0, x); return bin(dv.getUint32(0), 32); }
      dv.setFloat64(0, x); return bin(dv.getUint32(0), 32) + bin(dv.getUint32(4), 32);
    };
    const fromBits = b => {
      if (prec === 32) { dv.setUint32(0, parseInt(b, 2)); return dv.getFloat32(0); }
      dv.setUint32(0, parseInt(b.slice(0, 32), 2)); dv.setUint32(4, parseInt(b.slice(32), 2)); return dv.getFloat64(0);
    };
    // 位串 → 精确值、科学计数法各部分
    const parts = b => {
      const { E, F, B } = L(), sg = b[0] === '1', eb = parseInt(b.slice(1, 1 + E), 2), fb = BigInt('0b' + b.slice(1 + E));
      if (eb === 2 ** E - 1) return { special: fb === 0n ? (sg ? '−Infinity' : 'Infinity') : 'NaN', sg, eb };
      const sub = eb === 0, M = sub ? fb : (1n << BigInt(F)) + fb, p = (sub ? 1 - B : eb - B) - F;
      const d = p >= 0 ? { n: M << BigInt(p), s: 0 } : { n: M * 5n ** BigInt(-p), s: -p };
      if (sg) d.n = -d.n;
      return { sg, eb, sub, e: sub ? 1 - B : eb - B, M, F, d };
    };
    const showNum = x => {
      if (!Number.isFinite(x)) return String(x);
      const t = x.toPrecision(prec === 32 ? 9 : 17);
      return t.includes('e') ? t.replace(/e\+?(-?\d+)/, (_, e) => ` × 10<sup>${neg(+e)}</sup>`).replace('-', '−') : t.replace('-', '−');
    };

    const draw = () => {
      const { E, F } = L(), x = fromBits(bits), pt = parts(bits);
      grid.innerHTML = [...bits].map((c, i) => {
        const cls = i === 0 ? 's' : i <= E ? 'e' : '';
        return `<button class="${cls}" data-i="${i}" aria-label="第 ${bits.length - 1 - i} 位，当前 ${c}" style="font-weight:${c === '1' ? 700 : 400}">${c}</button>`;
      }).join('');
      $('f-el').textContent = `指数 ${E} 位`;
      $('f-ml').textContent = `尾数 ${F} 位`;
      if (pt.special) {
        $('f-form').innerHTML = `指数位全是 1：表示 <b>${pt.special}</b>`;
        $('f-exact').textContent = pt.special;
      } else {
        const mant = Number(pt.M) / 2 ** F;
        $('f-form').innerHTML = `(−1)<sup>${pt.sg ? 1 : 0}</sup> × ${mant.toPrecision(prec === 32 ? 9 : 17)} × 2<sup>${neg(pt.e)}</sup>${pt.sub ? '　（指数位全 0：非规格化数）' : ''}`;
        $('f-exact').textContent = dStr(pt.d, 160);
      }
      $('f-want').innerHTML = want ? esc(dStr(want, 24)) : esc(src);
      $('f-got').innerHTML = showNum(x);
      if (pt.special || !want) $('f-err').innerHTML = pt.special ? '—' : '除法结果是无限小数，不计算';
      else {
        const er = dSub(pt.d, want);
        $('f-err').innerHTML = er.n === 0n ? '0（恰好能精确表示）' : dSci(er);
      }
      // 当前数附近的刻度：2^(e − F)
      $('f-gap').innerHTML = pt.special ? '—' : (() => { const g = pt.e - F; return g >= -3 && g <= 20 ? M.fmt(2 ** g, 4) : `2<sup>${neg(g)}</sup> ≈ ${(2 ** g).toExponential(2).replace(/e([+-])(\d+)/, (_, s, e) => ` × 10<sup>${s === '-' ? '−' : ''}${e}</sup>`)}`; })();
    };

    const run = () => {
      const R = prec === 32 ? Math.fround : (y => y);
      src = inp.value.trim() || '0';
      const r = evalExpr(src, R);
      if (!r) { msg.textContent = '看不懂这个式子，试试 0.1+0.2 或 3/10 这样的写法。'; msg.style.color = 'var(--red)'; return; }
      bits = toBits(r.v); want = r.d;
      msg.style.color = '';
      if (r.ops && r.d) {
        const lit = R(Number(dStr(r.d).replace('−', '-')));
        const same = Object.is(lit, r.v);
        msg.innerHTML = `算出来的 ${showNum(r.v)} 与直接写 ${esc(dStr(r.d, 24))} 存进去的 ${showNum(lit)} ${same ? '<b>相等</b>' : '<b style="color:var(--red)">不相等</b>'}，所以 <code>${esc(src)} == ${esc(dStr(r.d, 24))}</code> 为 ${same}。`;
      } else if (r.d && dSub(parts(bits).d || { n: 0n, s: 0 }, r.d).n !== 0n && Math.abs(r.v) >= 2 ** (L().F + 1)) {
        msg.textContent = `超过 2^${L().F + 1} 之后，相邻两个可表示的数相差 2 以上，有些整数就存不下了。`;
      } else msg.textContent = '';
      draw();
    };

    grid.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const i = +b.dataset.i;
      bits = bits.slice(0, i) + (bits[i] === '1' ? '0' : '1') + bits.slice(i + 1);
      const k = bits.length - 1 - i, { E } = L();
      msg.style.color = '';
      msg.textContent = i === 0 ? '翻转符号位：数值变号。' : i <= E ? `翻转了一个指数位：数值一下子乘或除以 2 的 ${2 ** (E - i)} 次方。` : `翻转了尾数的第 ${k} 位（从右数，最右为第 0 位）：越靠右影响越小。`;
      draw();
    });
    inp.addEventListener('input', run);
    M.seg('f-prec', d => { prec = +d.p; run(); });
    $('f-pre').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      inp.value = b.dataset.x;
      if (b.dataset.p && +b.dataset.p !== prec) {
        prec = +b.dataset.p;
        $('f-prec').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.p === b.dataset.p));
      }
      run();
    });
    run();
  });
}
