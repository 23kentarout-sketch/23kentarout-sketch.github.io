/* 作戦ボード（アキノブの「作戦」と同じ部品） */
(function(){
var el=function(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},msg=function(m){window.TOAST&&TOAST(m)};
(function sbClient_() {
  var NS = 'http://www.w3.org/2000/svg', R = 14.5, HIT = 30, HR = 183, W = 237.5, HOG = 640, BACK = -183, TOP = HOG + 40, BOT = BACK - 35;
  var TM = [{ c: '#c43636', k: '#fff', n: '赤' }, { c: '#f2c230', k: '#5a4300', n: '黄' }];
  var S = { s: [], l: [] }, HIST = [], near = 0, pen = 0, drag = null, svg = null, gS = null, gL = null, loaded = 0;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } return null; }
  function e2(v) { v = Math.max(0, Math.min(1295, Math.round(v) + 300)); return ('0' + v.toString(36)).slice(-2); }
  function d2(s) { return parseInt(s, 36) - 300; }
  function enc() {
    return S.s.map(function (s) { return (s.t ? 'y' : 'r') + s.n + e2(s.x) + e2(s.y); }).join('') +
      S.l.map(function (l) { return '~' + l.map(function (p) { return e2(p.x) + e2(p.y); }).join(''); }).join('');
  }
  function dec(c) {
    var o = { s: [], l: [] }, parts = String(c || '').split('~'), a = parts[0], i, seen = {};
    for (i = 0; i + 6 <= a.length; i += 6) {
      var t = a.charAt(i) === 'y' ? 1 : 0, n = +a.charAt(i + 1);
      if (n >= 1 && n <= 8 && !seen[t + '-' + n]) { seen[t + '-' + n] = 1; o.s.push({ t: t, n: n, x: d2(a.substr(i + 2, 2)), y: d2(a.substr(i + 4, 2)) }); }
    }
    parts.slice(1, 9).forEach(function (q) {
      var l = [];
      for (var j = 0; j + 4 <= q.length && l.length < 80; j += 4) l.push({ x: d2(q.substr(j, 2)), y: d2(q.substr(j + 2, 2)) });
      if (l.length > 1) o.l.push(l);
    });
    return o;
  }
  function keep() { ls('tsugi_sb_cur', enc()); }
  function push() { HIST.push(JSON.stringify(S)); if (HIST.length > 60) HIST.shift(); }
  function mk(tag, at, par) {
    var e = document.createElementNS(NS, tag);
    for (var k in at) e.setAttribute(k, at[k]);
    if (par) par.appendChild(e);
    return e;
  }
  function score() {
    var inh = S.s.map(function (s) { return { s: s, d: Math.sqrt(s.x * s.x + s.y * s.y) }; })
      .filter(function (o) { return o.d <= HR + R; }).sort(function (a, b) { return a.d - b.d; });
    if (!inh.length) return { t: -1, n: 0, rank: [] };
    var t = inh[0].s.t, n = 0;
    for (var i = 0; i < inh.length && inh[i].s.t === t; i++) n++;
    return { t: t, n: n, rank: inh.map(function (o) { return o.s; }) };
  }
  function scoreText(sc) { return sc.t < 0 ? 'ハウスに石なし' : TM[sc.t].n + ' ' + sc.n + '点'; }
  function setVB() {
    if (!svg) return;
    var h = near ? 300 - BOT : TOP - BOT;
    svg.setAttribute('viewBox', near ? '-238 -300 476 ' + h : '-238 ' + (-TOP) + ' 476 ' + h);
    // 石・ボタンと盤が1画面に入る大きさ（ホグからハウスまでドラッグできるように）
    var box = svg.parentNode, cw = box ? box.clientWidth : 360, avail = Math.max(260, (window.innerHeight || 700) - 205);
    svg.style.width = Math.min(cw, 460, avail * 476 / h) + 'px';
  }
  window.sbTop = function () {
    var a = document.getElementById('sb');
    if (a) setTimeout(function () { window.scrollTo(0, Math.max(0, a.getBoundingClientRect().top + window.scrollY - 4)); }, 30);
  };
  function sheet() {
    var g = mk('g', {}, svg);
    mk('rect', { x: -W, y: -TOP, width: 2 * W, height: TOP - BOT, fill: '#f4f8fa' }, g);
    mk('rect', { x: -W, y: -HOG, width: 2 * W, height: HOG, fill: 'rgba(37,99,235,.045)' }, g);
    mk('circle', { cx: 0, cy: 0, r: HR, fill: '#2f6fd6' }, g);
    mk('circle', { cx: 0, cy: 0, r: 122, fill: '#fff' }, g);
    mk('circle', { cx: 0, cy: 0, r: 61, fill: '#e25555' }, g);
    mk('circle', { cx: 0, cy: 0, r: 15, fill: '#fff' }, g);
    mk('line', { x1: 0, y1: -TOP, x2: 0, y2: -BOT, stroke: '#9aa8b8', 'stroke-width': 1.5 }, g);
    mk('line', { x1: -W, y1: 0, x2: W, y2: 0, stroke: '#9aa8b8', 'stroke-width': 1.5 }, g);
    mk('line', { x1: -W, y1: -HOG, x2: W, y2: -HOG, stroke: '#c0392b', 'stroke-width': 6 }, g);
    mk('line', { x1: -W, y1: -BACK, x2: W, y2: -BACK, stroke: '#64748b', 'stroke-width': 2 }, g);
    mk('rect', { x: -W, y: -TOP, width: 2 * W, height: TOP - BOT, fill: 'none', stroke: '#c8d3de', 'stroke-width': 3 }, g);
    [['ホグライン', HOG], ['ティーライン', 0], ['バックライン', BACK]].forEach(function (a) {
      var t = mk('text', { x: W - 8, y: -a[1] - 7, 'text-anchor': 'end', 'font-size': 15, fill: '#8a97a6' }, g);
      t.textContent = a[0];
    });
    var f = mk('text', { x: -W + 10, y: -HOG + 26, 'font-size': 15, fill: '#9db3d6' }, g);
    f.textContent = 'フリーガードゾーン';
    mk('defs', {}, svg).innerHTML = '<marker id="sbar" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1d3a2a"/></marker>';
    gL = mk('g', {}, svg);
    gS = mk('g', {}, svg);
  }
  function drawLines() {
    gL.innerHTML = '';
    S.l.forEach(function (l) {
      mk('polyline', { points: l.map(function (p) { return p.x + ',' + (-p.y); }).join(' '), fill: 'none', stroke: '#1d3a2a',
        'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-dasharray': '14 9', 'marker-end': 'url(#sbar)', opacity: .8 }, gL);
    });
  }
  function stoneEl(s, cnt) {
    var g = mk('g', { transform: 'translate(' + s.x + ',' + (-s.y) + ')' }, gS);
    if (cnt) mk('circle', { r: R + 5, fill: 'none', stroke: '#e9b530', 'stroke-width': 3, 'stroke-dasharray': '5 3' }, g);
    mk('circle', { r: R, fill: TM[s.t].c, stroke: '#5b6470', 'stroke-width': 3 }, g);
    mk('circle', { r: R - 5, fill: 'none', stroke: 'rgba(255,255,255,.35)', 'stroke-width': 1.5 }, g);
    var t = mk('text', { y: 5.5, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 800, fill: TM[s.t].k }, g);
    t.textContent = s.n;
    s.el = g;
  }
  function draw() {
    if (!gS) return;
    gS.innerHTML = '';
    var sc = score();
    S.s.forEach(function (s) { stoneEl(s, sc.rank.indexOf(s) >= 0 && sc.rank.indexOf(s) < sc.n); });
    drawLines();
    var h = document.getElementById('sbsc');
    if (h) {
      h.textContent = '';
      h.appendChild(document.createTextNode(sc.t < 0 ? 'ハウスに石なし' : '今なら '));
      if (sc.t >= 0) { var b = el('b', '', TM[sc.t].n + ' ' + sc.n + '点'); b.style.color = sc.t ? '#a07800' : '#c0392b'; h.appendChild(b); }
    }
    trays();
  }
  function trays() {
    var tr = document.getElementById('sbtr');
    if (!tr) return;
    tr.innerHTML = '';
    [0, 1].forEach(function (t) {
      var row = el('div', 'sbtr');
      row.appendChild(el('b', '', TM[t].n));
      for (var n = 1; n <= 8; n++) {
        (function (n) {
          var on = S.s.some(function (s) { return s.t === t && s.n === n; });
          var b = el('button', 'sbst' + (on ? ' used' : ''), String(n));
          b.style.background = on ? '#e5e7eb' : TM[t].c;
          b.style.color = on ? '#9ca3af' : TM[t].k;
          b.onclick = function () {
            push();
            if (on) S.s = S.s.filter(function (s) { return !(s.t === t && s.n === n); });
            else S.s.push({ t: t, n: n, x: -175 + (n - 1) * 50, y: near ? (t ? 236 : 268) : (t ? 576 : 608) });   // 見えている所の上の方に出す
            keep(); draw();
          };
          row.appendChild(b);
        })(n);
      }
      tr.appendChild(row);
    });
  }
  function pt(e) {
    var p = svg.createSVGPoint();
    p.x = e.clientX; p.y = e.clientY;
    var q = p.matrixTransform(svg.getScreenCTM().inverse());
    return { x: q.x, y: -q.y };
  }
  function hit(p) {
    var best = null, bd = HIT;                // 石は本物の大きさ（半径14.5）でも、指で触れる所は広く
    for (var i = S.s.length - 1; i >= 0; i--) {
      var s = S.s[i], d = Math.sqrt((s.x - p.x) * (s.x - p.x) + (s.y - p.y) * (s.y - p.y));
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }
  function hook() {
    svg.addEventListener('touchstart', function (e) {
      if (pen || (e.touches[0] && hit(pt(e.touches[0])))) e.preventDefault();
    }, { passive: false });
    svg.addEventListener('touchmove', function (e) { if (drag) e.preventDefault(); }, { passive: false });
    svg.addEventListener('pointerdown', function (e) {
      var p = pt(e), s = hit(p);
      if (s) {
        push();
        drag = { s: s, dx: s.x - p.x, dy: s.y - p.y, moved: 0 };
        S.s.splice(S.s.indexOf(s), 1); S.s.push(s);              // 上に出す
      } else if (pen) {
        push();
        var l = [{ x: Math.round(p.x), y: Math.round(p.y) }];
        S.l.push(l);
        drag = { l: l, moved: 0 };
      } else return;
      try { svg.setPointerCapture(e.pointerId); } catch (x) { }
      e.preventDefault();
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var p = pt(e);
      if (drag.s) {
        drag.s.x = Math.round(p.x + drag.dx); drag.s.y = Math.round(p.y + drag.dy); drag.moved = 1;
        if (drag.s.el) drag.s.el.setAttribute('transform', 'translate(' + drag.s.x + ',' + (-drag.s.y) + ')');
      } else {
        var q = drag.l[drag.l.length - 1];
        if (Math.abs(q.x - p.x) + Math.abs(q.y - p.y) > 10 && drag.l.length < 80) { drag.l.push({ x: Math.round(p.x), y: Math.round(p.y) }); drag.moved = 1; drawLines(); }
      }
    });
    function up() {
      if (!drag) return;
      if (drag.s && (Math.abs(drag.s.x) > W + R || drag.s.y > TOP + R || drag.s.y < BOT - R)) S.s.splice(S.s.indexOf(drag.s), 1);
      if (drag.l && drag.l.length < 2) S.l.pop();
      if (!drag.moved) HIST.pop();
      drag = null;
      keep(); draw();
    }
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
  }
  function link() {
    var id = window.AKI_LIFFID;
    return id ? 'https://liff.line.me/' + id + '?tab=sb&b=' + enc() : '';
  }
  // 写真から石を読む部品（使う時だけ読む）
  function sbKit() { return window.AKSTONE ? Promise.resolve(AKSTONE) : new Promise(function (ok, ng) { var s = document.createElement('script'); s.src = window.AK_STONE || 'https://23kentarout-sketch.github.io/kit/stone.js?v=@STONE@'; s.crossOrigin = 'anonymous'; s.onload = function () { window.AKSTONE ? ok(AKSTONE) : ng(); }; s.onerror = function () { s.remove(); ng(); }; document.head.appendChild(s); }); }
  function saved() { try { return JSON.parse(ls('tsugi_sb_saved') || '[]') || []; } catch (e) { return []; } }
  function savedBox(a) {
    var L = saved(), bx = el('div', 'box sbsv2');
    bx.appendChild(el('div', 'ttl2', '保存した作戦'));
    if (!L.length) bx.appendChild(el('div', 'sub', 'まだありません。「保存」を押すと、今の石と線の並びを残せます。'));
    else bx.appendChild(el('div', 'sub', '保存はこのスマホの中だけです。ほかの人に見せる時は「LINE で送る」を使ってください。'));
    L.forEach(function (x, i) {
      var r = el('div', 'sbsr');
      r.appendChild(el('span', '', x.name));
      var o = el('button', '', '開く');
      o.onclick = function () { push(); S = dec(x.b); keep(); draw(); window.scrollTo(0, 0); };
      var d = el('button', '', '消す');
      d.onclick = function () { if (!confirm('「' + x.name + '」を消しますか？')) return; L.splice(i, 1); ls('tsugi_sb_saved', JSON.stringify(L)); window.sbRender(1); };
      r.appendChild(o); r.appendChild(d); bx.appendChild(r);
    });
    a.appendChild(bx);
  }
  window.sbRender = function (force) {
    var a = document.getElementById('sb');
    if (!a) return;
    if (svg && a.contains(svg) && !force) { draw(); return; }    // ページの読み直しでは作り直さない（ドラッグ中に消えないように）
    if (!loaded) {
      loaded = 1;
      var c = String(window.AKI_SB || '') || ls('tsugi_sb_cur') || '';
      if (c) S = dec(c);
    }
    a.innerHTML = '';
    var hd = el('div', 'sbsc');
    hd.id = 'sbsc';
    a.appendChild(hd);
    var bar = el('div', 'sbbar');
    var bz = el('button', near ? 'on' : '', near ? 'ハウス付近' : 'ホグまで');
    bz.onclick = function () { near = near ? 0 : 1; bz.textContent = near ? 'ハウス付近' : 'ホグまで'; bz.className = near ? 'on' : ''; setVB(); };
    var bp = el('button', pen ? 'on' : '', '✎ 線を引く');
    bp.onclick = function () { pen = pen ? 0 : 1; bp.className = pen ? 'on' : ''; };
    var bu = el('button', '', '↶ 1つ戻す');
    bu.onclick = function () { if (!HIST.length) return; S = JSON.parse(HIST.pop()); keep(); draw(); };
    var bl = el('button', '', '線を消す');
    bl.onclick = function () { if (!S.l.length) return; push(); S.l = []; keep(); draw(); };
    var bc = el('button', '', '全部どける');
    bc.onclick = function () { if (!S.s.length && !S.l.length) return; push(); S = { s: [], l: [] }; keep(); draw(); };
    var bk = el('button', 'sbph', '写真から並べる');
    bk.onclick = function () {
      if (bk.disabled) return; bk.disabled = true;
      sbKit().then(function (K) { bk.disabled = false; K.open(function (L) { push(); S.s = L.map(function (s) { return { t: s.t, n: s.n, x: s.x, y: s.y }; }); S.l = []; keep(); draw(); if (typeof msg === 'function') msg('石を並べました。「1つ戻す」で前の並びに戻せます'); }); }, function () { bk.disabled = false; if (typeof msg === 'function') msg('読み込めませんでした。電波のある所で、もう一度押してください'); });
    };
    var tp = el('div', 'sbtp');
    a.insertBefore(tp, hd);
    tp.appendChild(hd);
    tp.appendChild(bk);
    [bz, bp, bu, bl, bc].forEach(function (b) { bar.appendChild(b); });
    a.appendChild(bar);
    var tr = el('div', '');
    tr.id = 'sbtr';
    a.appendChild(tr);
    svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'sbsv');
    setVB();
    sheet();
    hook();
    a.appendChild(svg);
    a.appendChild(el('div', 'sub', '上の石を押すと盤に出ます（もう一度押すと戻る）。ドラッグで動かして、盤の外へ出しても戻ります。「線を引く」で作戦の線（もう一度押すと石を動かす）。点数はハウスの中で一番近い石のチームが何点か。石は本物の大きさです。'));
    var b2 = el('div', 'sbbar');
    var sv = el('button', '', '保存'), nmRow = el('div', 'sbnm'), nmIn = el('input'), nmOk = el('button', 'on', '保存する'), nmNo = el('button', '', 'やめる');
    nmIn.placeholder = '名前（例：3エンド 後攻）';
    nmRow.appendChild(nmIn); nmRow.appendChild(nmOk); nmRow.appendChild(nmNo);
    nmRow.style.display = 'none';
    sv.onclick = function () {
      var d = new Date();
      nmIn.value = (d.getMonth() + 1) + '/' + d.getDate() + ' ' + scoreText(score());
      nmRow.style.display = '';
      try { nmIn.focus(); nmIn.select(); } catch (e) { }
    };
    nmNo.onclick = function () { nmRow.style.display = 'none'; };
    nmOk.onclick = function () {
      var L = saved(), b = enc();
      L.unshift({ name: String(nmIn.value.trim() || 'メモ').slice(0, 40), b: b, at: Date.now() });
      ls('tsugi_sb_saved', JSON.stringify(L.slice(0, 30)));
      var ok = saved().some(function (x) { return x.b === b; });
      window.sbRender(1);
      if (typeof msg === 'function') msg(ok ? '保存しました（下の「保存した作戦」）' : 'このスマホでは保存できませんでした。「LINE で送る」で残してください');
    };
    
    b2.appendChild(sv);
    if (window.AKI_LIFFID) {
      var sh = el('button', '', 'LINE で送る');
      sh.onclick = function () {
        var u = 'https://line.me/R/share?text=' + encodeURIComponent('作戦ボード（' + scoreText(score()) + '）\n' + link());
        try { if (window.liff && liff.openWindow) { liff.openWindow({ url: u, external: false }); return; } } catch (e) { }
        window.open(u, '_blank');
      };
      var cp = el('button', '', 'リンクをコピー');
      cp.onclick = function () {
        var l = link();
        if (navigator.clipboard) navigator.clipboard.writeText(l).then(function () { if (typeof msg === 'function') msg('リンクをコピーしました'); }, function () { prompt('このリンクをコピーしてください', l); });
        else prompt('このリンクをコピーしてください', l);
      };
      b2.appendChild(sh); b2.appendChild(cp);
    }
    a.appendChild(b2);
    a.appendChild(nmRow);
    savedBox(a);
    draw();
  };
})();
})();
