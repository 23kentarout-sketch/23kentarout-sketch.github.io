/* 夜の決算書。客が1人ずつ、店であった事を持ってくる。正しい場所に投げると、柱が積まれて、客はぶっとぶ。
   2枚の紙は、ずっと同じ呼び名で: 店の写真（貸借対照表）= いま ある物と、そのお金の出どころ ／ 1年の日記（損益計算書）= 使った、かせいだ
   段（SV.fs）: 0 日記だけ / 1 写真だけ / 2 写真か日記か、客の行列 / 3 本当の名前で一気に / 4〜7 直しを入れて数字を出す / 8 直しの文から1枚まるごと自力で
   決めごと: 答えは先に見せない。時間制限なし。わけは どこでもタップで消える。1回に新しい事は1つ */
const WHOV = { owner: '大家のばあちゃん', truck: '問屋のおっちゃん', bank: '銀行ロボ', cal: 'カレンダー', staff: '柴犬のバイト', boss: 'ペンギン社長', king: '王様', alien: '宇宙人', sumo: '力士', kid: '近所の子', mystery: 'タヌキ', tax: '税の鬼', ghost: 'おばけ', ninja: '忍者' };
const ICO = { bs: '<svg viewBox="0 0 24 20" width="21" height="17"><path d="M2 5h5l2-3h6l2 3h5v13H2z" fill="#fff" stroke="#1d1026" stroke-width="2.4" stroke-linejoin="round"/><circle cx="12" cy="11" r="4" fill="#5fe6dc" stroke="#1d1026" stroke-width="2.4"/></svg>', pl: '<svg viewBox="0 0 20 20" width="17" height="17"><path d="M3 2h14v16H3z" fill="#fff" stroke="#1d1026" stroke-width="2.4" stroke-linejoin="round"/><path d="M7 2v16M10 7h4M10 11h4" stroke="#1d1026" stroke-width="2.2"/></svg>' };
const sumV = a => a.reduce((t, z) => t + (z.w == null ? z.v : z.w), 0);
/* 段ごとの名前（復習の目次）と、できるようになった事 */
const FST = [['もうけを出す（損益計算書）', '損益計算書', 'もうけを 自分で出せた'], ['店の写真をとる（貸借対照表）', '貸借対照表', 'いま ある物と、お金の出どころ'], ['写真か、日記か', '決算書', '2枚の紙に 分けられる'], ['本当の名前で、一気に', '決算書の4つの場所', '資産、負債・純資産、費用、収益'], ['直しを、紙に入れる', '決算の直し', '直しを入れた数字が出せる'], , , , ['1枚まるごと、自力で', '決算書 1枚', '直しの文から、1枚まるごと 作った']];

/* ───── 柱。高さは金額どおり ───── */
const TW = { on: [] };
function board(ps) {
  const p = $('paper'); p.hidden = false; p.className = 'twp' + (ps.length > 1 ? ' two' : ''); p.onclick = null;
  p.innerHTML = `<div id="pbody">${ps.map(z => `<div class="tw k_${z.id}" id="tw_${z.id}"><h3>${ICO[z.id]}${z.t}${z.s ? `<small>${z.s}</small>` : ''}</h3><div class="hd"><span>${z.L}</span><span>${z.R}</span></div><div class="cs"><div class="l"></div><div class="r"></div></div></div>`).join('')}</div>`;
  for (const z of ps) TW[z.id] = { ...z, l: [], r: [], H: 90 }; TW.on = ps.map(z => z.id); TW.wr = 64; fitB();
}
/* 高さの決め方: まず全部の行に、字が切れない高さ（M）を配る。のこりを、金額の大きさで分ける。入らない時は、行を同じだけ低くして字も小さくする */
function fitB() {
  const P = $('paper'), n = TW.on.length, cs = id => $('tw_' + id).querySelector('.cs'), wh = $('why').offsetHeight + 9; TW.wr = Math.max(TW.wr || 64, wh); const go = () => { for (const id of TW.on) cs(id).style.height = '0px'; const r = P.getBoundingClientRect(); return $('hand').getBoundingClientRect().top - TW.wr - r.top - r.height - 4; };
  const nd = id => Math.max(2, TW[id].l.length, TW[id].r.length), N = TW.on.reduce((t, id) => t + nd(id), 0); P.classList.remove('slim'); let T = go(); if (T / N < 17) { P.classList.add('slim'); T = go(); } if (T < N * 12.5) { const h = $('hand'), k = h.offsetHeight; if (k > 140) { h.style.setProperty('--th', Math.max(140, Math.floor(k - N * 12.5 + T)) + 'px'); T = go(); } } const M = clamp(Math.floor(T / N * 2) / 2, 12, 28), ex = Math.max(0, T - N * M) / n; P.classList.toggle('b1', M >= 24.5); P.classList.toggle('s1', M < 19); P.classList.toggle('s2', M < 15.5);
  for (const id of TW.on) { const B = TW[id], lo = nd(id) * M; B.M = M; B.H = Math.round(Math.max(lo, Math.min(lo + ex, n > 1 ? 160 : 200))); cs(id).style.height = B.H + 'px'; lay(id); } layout();
}
const refit = () => { if (TW.on.length && $('paper').className.startsWith('twp') && !$('paper').hidden) fitB(); else layout(); };
function lay(id) {
  const B = TW[id], M = B.M || 24; for (const s of ['l', 'r']) { const L = B[s], n = L.length; if (!n) continue; const S = sumV(L) || 1, k = S / B.max; let t = Math.max(n * M, Math.min(1, k) * B.H); if (k < .999) t = Math.min(t, Math.max(n * M, B.H - M * .7)); t = Math.min(t, B.H); const x = t - n * M; for (const z of L) { z.e.style.height = ((x > 0 ? M + x * (z.w == null ? z.v : z.w) / S : t / n) + 2.5).toFixed(1) + 'px'; nameFit(z.e); } }
}
/* 長い名前は、切れる前に字を小さくする */
const nameFit = e => { const s = e.querySelector('s'), u = e.querySelector('u'); if (!s || !u) return; s.style.fontSize = u.style.fontSize = ''; s.style.letterSpacing = ''; for (let k = 13; k >= 8.5 && s.scrollWidth > s.clientWidth; k -= .5) { s.style.fontSize = k + 'px'; if (k < 12) u.style.fontSize = Math.max(9.5, k) + 'px'; } if (s.scrollWidth > s.clientWidth) s.style.letterSpacing = '-.08em'; };
/* 1つ積む。from があれば、そこから飛んでいく */
function put(id, s, it, from) {
  const B = TW[id], e = el('b', null, 'bk ' + (it.c || (s === 'l' ? 'y' : 't'))); e.innerHTML = `<s>${esc(it.n)}</s><u>${it.q || G.veil && G.veil.has(it.vk || it.k) ? '？' : n0(it.v)}</u>`; if (n0(it.v).length + it.n.length * 1.6 > 18) e.classList.add('sm'); if (it.k) e.dataset.k = it.k; const o = { ...it, e }; B[s].push(o); $('tw_' + id).querySelector('.cs .' + s).append(e); if (B[s].length * B.M > B.H + .5) fitB(); else lay(id);
  if (from && e.animate) { const r = e.getBoundingClientRect(), x = from.left + from.width / 2 - r.left - r.width / 2, y = from.top + from.height / 2 - r.top - r.height / 2; e.animate([{ transform: `translate(${x}px,${y}px) scale(1.15) rotate(${x > 0 ? 8 : -8}deg)`, zIndex: 9 }, { transform: 'none', zIndex: 9 }], { duration: 230, easing: 'cubic-bezier(.5,.1,.9,.5)' }); }
  return o;
}
const thud = (o, k = 0) => { nameFit(o.e); const r = o.e.getBoundingClientRect(); SND.land(k); SND.buzz(14); S0.shake = Math.max(S0.shake, .35); o.e.classList.remove('hit'); void o.e.offsetWidth; o.e.classList.add('hit'); STAGE.burst(r.left + r.width / 2, r.bottom, 7, { k: 'dust', v: 200, life: .5 }); STAGE.burst(r.left + r.width / 2, r.top, 5, { k: 'candy', v: 260 }); if (S0.boss) S0.boss.hit = 1; };
const say = (who, t) => { const b = $('bub'); b.hidden = true; void b.offsetWidth; b.hidden = false; b.className = 'say'; $('tag').hidden = true; $('pip').innerHTML = ''; $('doc').replaceChildren(mini(who)); $('txt').innerHTML = `<i>${WHOV[who]}</i>${t}`; refit(); };
const hush = () => { $('bub').hidden = true; refit(); };
const ask1 = h => { why(h); $('why').classList.add('ask'); if (TW.on.length && $('why').offsetHeight + 9 > TW.wr) refit(); };
const foe = who => { S0.hidePlank = true; S0.boss = { who, hp: 0, max: 0 }; };
const bye = (big = 1) => { STAGE.launch(.9, big); SND.boom(G.combo % 7); SND.coin(0); SND.buzz([20, 20, 40]); };
const peek = async () => { const g = G, n = $('why').textContent.length, t = setTimeout(() => { if (G === g && g.skip) g.skip(); }, (700 + n * 45) * (window.__fast || 1)); await anyTap(); clearTimeout(t); };
const tipF = k => { addTip(base(G.day) * k * perks() * (pk('reno') ? 2 : 1), STAGE.W / 2 + (R() - .5) * 120, STAGE.ground - 90); hud(); };
/* 正解した時: 積む → 客がぶっとぶ → わけ（はじめての時と、まちがえた時だけ） */
async function land(p, s, it, a, w, k = .2, soft) {
  const g = G, o = put(p, s, it, a.from); await wait(230); if (!run(g)) return; if (!a.bad) G.combo++; thud(o, Math.min(9, G.combo)); S0.combo = G.combo; bye(0); tipF(k * (a.bad ? .4 : cmul())); if (G.combo > 2) STAGE.pop(`${G.combo}コンボ`, STAGE.W / 2, STAGE.ground - 40, { size: 20, col: TEA, vy: -26 }); if (!$('bub').hidden) { $('bub').hidden = true; } if (w) { why(w); await wait(200); if (!run(g)) return; await (soft && !a.bad ? peek() : anyTap()); } else { why(''); await wait(240); } return o;
}

/* ───── 手 ───── */
const zl = (k, t) => { const e = el('div', null, 'zl'); e.innerHTML = ICO[k] + `<b>${t}</b>`; return e; }, line2 = ws => { S0.wait = ws.map(who => ({ who })); };
const fcard = (n, v, d) => { const c = el('button', null, 'card fc' + (n.length > 7 ? ' long' : '')); c.dataset.n = n; c.append(el('b', n)); if (v != null) { const u = el('u', Y(v)); if (Y(v).length > 9) u.style.fontSize = Y(v).length > 11 ? '11.5px' : '14px'; c.append(u); } if (d) c.append(el('small', d)); return c; };
/* 札を、場所に向けて投げる（場所をおしてもいい）。zs=[{k,t,s,c}]。まちがえたら、わけを言って考え直し */
const aim = (c, zs, ans, no, cls) => new Promise(r => {
  const g = G; let bad = 0; const Z = {}; for (const z of zs) { const b = Z[z.k] = el('button', null, `zone az ${z.c || ''}`); b.append(el('b', z.t)); if (z.s) b.append(el('small', z.s)); b.dataset.z = z.k; b.onclick = () => go(z.k); }
  const go = k => { if (paused || g.mode !== 'aim' || g !== G || !Z[k] || Z[k].disabled) return 0; SND.init(); if (k === ans) { g.mode = 'les'; const q = (c.isConnected ? c : Z[k]).getBoundingClientRect(); SND.fling(); hand('', []); why(''); r({ bad, from: { left: q.left, top: q.top, width: q.width, height: q.height } }); return 1; } bad++; G.combo = 0; S0.combo = 0; Z[k].disabled = true; Z[k].classList.add('no'); missed(''); why(no(k), 1); return 0; };
  const way = (x, y) => { const m = c.getBoundingClientRect(), h = getComputedStyle(c).transform, cx = m.left + m.width / 2 - x, cy = m.top + m.height / 2 - y; let best = null, bv = .35; for (const k in Z) { const q = Z[k].getBoundingClientRect(), a = q.left + q.width / 2 - cx, b = q.top + q.height / 2 - cy, v = (a * x + b * y) / (Math.hypot(a, b) * Math.hypot(x, y) || 1); if (v > bv) { bv = v; best = k; } } return best && go(best); };
  const ks = zs.map(z => Z[z.k]), kids = cls.startsWith('tri') ? [...ks, c] : cls === 'quad' ? [zl('bs', '写真'), ks[0], ks[1], zl('pl', '日記'), ks[2], ks[3], c] : [ks[0], c, ks[1]]; hand('aim ' + cls, kids); g.mode = 'aim'; g.aim = { go, way, ans, free: cls !== 'lr' && cls !== 'ud', ud: cls === 'ud' };
});
/* いくつかから1つ */
const sel = (ls, ans, no) => new Promise(r => { let bad = 0; G.mode = 'les'; G.cans = ans; const t = $('why').innerHTML, k = $('why').className; chips('', R.sh(ls), ans, () => { SND.pick(); r(bad); }, z => { bad++; G.combo = 0; missed(''); why(no(z, bad), 1); }); if (t) { $('why').innerHTML = t; $('why').className = k; } });
/* 紙の中の1か所を、指でおす */
const touch = (ans, none, no) => new Promise(r => {
  const g = G, p = $('paper'); let bad = 0; const A = [].concat(ans), b = el('button', none || '', 'big nx2'); g.mode = 'touch'; g.bk = { zone: A[0] };
  const go = (k, e) => { if (paused || g.mode !== 'touch' || g !== G || e.classList.contains('no')) return; SND.init(); if (A.includes(k)) { g.mode = 'les'; p.onclick = null; e.classList.add('yes'); hand('', []); r({ bad, e }); } else { bad++; e.classList.add('no'); setTimeout(() => e.classList.remove('no'), 500); G.combo = 0; missed(''); why(no(k, bad), 1); } };
  b.dataset.z = 'none'; b.onclick = () => go('none', b); p.onclick = ev => { const e = ev.target.closest('[data-k]'); if (e) go(e.dataset.k, e); }; if (none) hand('nx', [b]); else hand('', []); p.classList.add('tch'); refit();
});

/* ───── 段0: 今日の日記。売り買いを積んで、もうけを出す ───── */
async function nPL(f) {
  const g = G; let miss = 0; const logs = (s, k) => { const a = []; for (const L of g.Sf.log) for (const [n, v] of L[s]) if (n === k) a.push(v); return a; };
  const cut = (a, tot, m) => { if (!a.length) a = [.42].map(z => Math.round(tot * z / 10) * 10); const r = []; let s = 0; for (const v of a) { if (r.length === m - 1 || s + v >= tot) break; r.push(v); s += v; } r.push(tot - s); return r; };
  const who = R.sh(['king', 'alien', 'ninja', 'sumo', 'kid']), up = cut(logs('c', '売上'), f.rev, 2).map((v, i) => ({ s: 'r', n: '売上', d: `${WHOV[who[i]]}に お菓子を売った`, v, who: who[i] })), dn = cut(logs('d', '仕入'), f.exp, 2).map(v => ({ s: 'l', n: '仕入', d: '売るお菓子を 問屋で買った', v, who: 'truck' })), ls = [up[0], ...R.sh([...up.slice(1), ...dn])];
  foe('owner'); say('owner', '「きょう、なんぼ もうかったん？」'); board([{ id: 'pl', t: 'きょうの日記', L: '使った', R: 'かせいだ', max: f.rev }]); await wait(500); if (!run(g)) return; const told = {};
  for (const c of ls) {
    foe(c.who); ask1(`<b>${c.n} ${Y(c.v)}</b>　かせいだ？ 使った？`); const a = await aim(fcard(c.n, c.v, c.d), [{ k: 'l', t: '使った', c: 'l' }, { k: 'r', t: 'かせいだ', c: 'r' }], c.s, () => c.s === 'r' ? 'お客が お菓子を買った。店は とくした？' : 'お菓子を仕入れて、問屋に お金をはらった。お金は ふえた？', 'lr'); if (!run(g)) return; miss += a.bad;
    const first = !told[c.n]; told[c.n] = 1; const b = $('bub').hidden; await land('pl', c.s, { n: c.n, v: c.v, k: c.s }, a, first || a.bad ? (c.s === 'r' ? '<b>かせいだ</b> お客が くれるお金' : '<b>使った</b> 売る物を買うのに、はらうお金') : ''); if (!run(g)) return; if (!b) $('bub').hidden = false;
  }
  const n = f.net, q = put('pl', 'l', { n: 'あと', v: n, q: 1, c: 'ask' }); foe('owner'); SND.pick(); ask1('左の山に、あと<b>いくら</b> 足したら、右の山と そろう？'); miss += await sel([...new Set([n, f.rev, f.rev + f.exp, f.exp])].map(Y), Y(n), z => z === Y(f.rev) ? 'それは、かせいだ分の ぜんぶ。使った分は？' : z === Y(f.exp) ? 'それは、使った分。のこりは？' : 'かせいだ分から、使った分を ひいてみて'); if (!run(g)) return;
  q.e.className = 'bk p'; q.e.querySelector('s').textContent = 'もうけ'; q.e.querySelector('u').textContent = n0(n); thud(q, 6); await wait(160); $('bub').hidden = true; bye(); tipF(.8); STAGE.pop(`もうけ ${Y(n)}！`, STAGE.W / 2, STAGE.ground - 130, { size: 32, life: 1.3 }); why(`<b>もうけ</b> かせいだ ${n0(f.rev)} − 使った ${n0(f.exp)}。左に置くと、左右が そろう`); await wait(700); if (!run(g)) return; await anyTap(); if (!run(g)) return;
  foe('cal'); say('cal', 'きょうの売り買いが、<b>1枚の日記</b>になった。これの 本当の名前が <b>損益計算書</b>'); board([{ id: 'pl', t: '日記', s: '損益計算書（P/L）', L: '使った', R: 'かせいだ', max: f.rev }]); put('pl', 'l', { n: '仕入', v: f.exp, k: 'X' }); put('pl', 'l', { n: 'もうけ', v: n, c: 'p', k: 'NET' }); put('pl', 'r', { n: '売上', v: f.rev, k: 'R' }); SND.land(5); await tap('なるほど'); if (!run(g)) return;
  miss += await guest([{ who: 'bank', t: '「イマ 店ニ、オ金ハ イクラ アル？」', a: 'none', w: '日記にあるのは「使った」と「かせいだ」だけ。<b>いま 何があるか</b>は、もう1枚の紙で', h: '<b>もうけ</b>は「ふえた分」。きのうから レジにあった お金は、入ってないよ' }], 'この紙には 書いてない'); return miss;
}

/* ───── 段1: 店の写真。いま ある物と、そのお金の出どころ ───── */
const KRI = [{ k: 'L', t: '借りた', s: 'いつか はらう', c: 'rd' }, { k: 'Q', t: '出してもらった', s: '店を始めた時', c: 'pu' }, { k: 'N', t: 'かせいだ', s: '自分で', c: 'pk' }];
async function nBS(f) {
  const g = G; let miss = 0; const D1 = { 現金: 'レジの中の お金', 売掛金: 'ツケ。来月 もらえる', 普通預金: '銀行の口座の お金', 当座預金: '商売用の 口座の お金' }, as = f.as.filter(o => !o.minus), re = f.li.find(o => o.n === '繰越利益剰余金'), li = f.li.filter(o => o !== re);
  foe('cal'); say('cal', 'はい、チーズ！ <b>いまの店</b>を、写真にとるよ'); board([{ id: 'bs', t: '店の写真', L: 'いま ある物', R: 'そのお金の 出どころ', max: f.ta }]); S0.flash = .9; await wait(600); if (!run(g)) return;
  const pick = as.length > 4 ? [...as.filter(o => ['現金', '売掛金'].includes(o.n)), ...as.filter(o => !['現金', '売掛金'].includes(o.n))].slice(0, 3) : as, cs = [...pick.map(o => ({ n: o.n, v: o.v, d: D1[o.n] || (ACC[o.n] || {}).d, y: 1 })), { n: '問屋にはらったお金', v: null, d: 'きのう はらった', y: 0 }, { n: '売れたお菓子', v: null, d: 'お客が持って帰った', y: 0 }], ord = [cs[0], ...R.sh(cs.slice(1))];
  const H = { 現金: 'レジを あけてみて。お金、入ってる？', 売掛金: 'お金は まだ来てない。でも「来月もらえる権利」は、いま持ってる？', 問屋にはらったお金: '問屋に わたしたお金。まだ レジにある？', 売れたお菓子: 'お客の おなかの中。まだ 棚にある？' }, eA = f.ta - sumV(pick); if (eA > 0) put('bs', 'l', { n: 'ほか', v: eA, c: 'g', k: 'etcA' }); const W = { 現金: 'お金は、いま ある物', 売掛金: 'お金は まだでも、<b>「もらえる権利」</b>を いま持ってる', 問屋にはらったお金: '使ったお金は、写真に うつらない', 売れたお菓子: '渡した物は、もう うつらない' };
  for (const c of ord) {
    ask1(`<b>${esc(c.n)}</b>　いまの店の写真に、うつる？`); const a = await aim(fcard(c.n, c.v, c.d), [{ k: 'u', t: 'うつる', s: 'いま、持ってる', c: 'u' }, { k: 'd', t: 'うつらない', s: 'もう、持ってない', c: 'dn' }], c.y ? 'u' : 'd', () => H[c.n] || `${esc(c.n)}は、いまも店の物？`, 'ud'); if (!run(g)) return; miss += a.bad;
    if (c.y) { const o = put('bs', 'l', { n: c.n, v: c.v, k: 'A' + c.n }, a.from); await wait(230); if (!run(g)) return; if (!a.bad) G.combo++; thud(o, G.combo); } else { if (!a.bad) G.combo++; SND.land(G.combo); STAGE.burst(STAGE.W / 2, a.from.top + 40, 16, { k: 'dust', v: 300, life: .7 }); await wait(200); }
    if (!a.bad) tipF(.2); why(`<b>${c.y ? 'うつる' : 'うつらない'}</b> ${W[c.n] || 'いま 持ってる物'}`); await (a.bad || c.n !== '売れたお菓子' ? anyTap() : peek()); if (!run(g)) return;
  }
  const lo = [...R.sh(li.filter(o => ACC[o.src[0] ? o.src[0].k : o.n].g !== 'Q')).slice(0, 2), ...li.filter(o => o.n === '資本金')]; foe('truck'); say('truck', `「ぜんぶで ${Y(f.ta)}か。<b>そのお金、どっから 来たん？</b>」`); await wait(450); if (!run(g)) return;
  const eL = f.tl - sumV(lo) - re.v; if (eL > 0) put('bs', 'r', { n: 'ほか', v: eL, c: 'g', k: 'etcL' }); const D2 = { 買掛金: 'ツケで仕入れて、まだ はらってない', 資本金: '店を始める時、ペンギン社長がくれた', 借入金: '銀行に 返す約束' };
  for (const c of lo) {
    const q = ACC[c.src[0] ? c.src[0].k : c.n].g === 'Q'; foe(q ? 'boss' : c.n === '借入金' ? 'bank' : 'truck'); ask1(`<b>${esc(c.n)}</b>　店のお金のうち、この分は？`); const a = await aim(fcard(c.n, c.v, D2[c.n] || (ACC[c.n] || {}).d), KRI, q ? 'Q' : 'L', () => q ? '店を始める時に もらったお金。返す約束は してない' : 'お菓子は もう来た。でも お金は まだ はらってない。それって…', 'tri'); if (!run(g)) return; miss += a.bad;
    await land('bs', 'r', { n: c.n, v: c.v, c: q ? 't' : 'd', k: 'L' + c.n }, a, q ? '<b>出してもらった</b> 返さなくていい。店の「元手」' : `<b>借りた</b> ${c.n === '買掛金' ? 'まだ はらってない分は、問屋に 借りてるのと 同じ' : 'いつか 返すお金'}`); if (!run(g)) return;
  }
  const rest = sumV(TW.bs.r), q = put('bs', 'r', { n: 'のこり', v: re.v, q: 1, c: 'ask' }); SND.pick(); foe('owner'); ask1('<b>のこりの お金</b>は、どっから来た？'); const a = await aim(fcard('のこり', null, '右の山の、あいてる所'), KRI, 'N', () => '借りてないし、出してもらってもいない。店が 自分で…？', 'tri'); if (!run(g)) return; miss += a.bad; ask1(`<b>かせいだ分</b>が、のこりぜんぶ。いくら？`); miss += await sel([...new Set([re.v, rest, f.ta, re.v + lo[0].v])].map(Y), Y(re.v), () => `店にある ${n0(f.ta)} から、右に積んだ分を ひいてみて`); if (!run(g)) return;
  q.e.className = 'bk p'; q.e.querySelector('s').textContent = '今までのもうけ'; q.e.querySelector('u').textContent = n0(re.v); thud(q, 6); await wait(160); $('bub').hidden = true; bye(); tipF(.8); STAGE.pop('左右ぴったり！', STAGE.W / 2, STAGE.ground - 130, { size: 32, life: 1.3 }); why('<b>左右ぴったり</b> 店にある物は、ぜんぶ どこかから来たお金で できてる。だから、いつも同じ'); await wait(700); if (!run(g)) return; await anyTap(); if (!run(g)) return;
  foe('cal'); say('cal', '写真の左は「いま ある物」、右は「お金の出どころ」。本当の名前は <b>貸借対照表</b>'); board([{ id: 'bs', t: '写真', s: '貸借対照表（B/S）', L: 'いま ある物', R: 'お金の 出どころ', max: f.ta }]); if (eA > 0) put('bs', 'l', { n: 'ほか', v: eA, c: 'g', k: 'etcA' }); for (const o of pick) put('bs', 'l', { n: o.n, v: o.v, k: 'A' + o.n }); if (eL > 0) put('bs', 'r', { n: 'ほか', v: eL, c: 'g', k: 'etcL' }); for (const o of lo) put('bs', 'r', { n: o.n, v: o.v, c: ACC[o.n] && ACC[o.n].g === 'Q' ? 't' : 'd', k: 'L' + o.n }); put('bs', 'r', { n: '今までのもうけ', v: re.v, c: 'p', k: 'L繰越利益剰余金' }); SND.land(5); await tap('なるほど'); if (!run(g)) return;
  const ow = lo.find(o => o.n === '買掛金') || lo.find(o => ACC[o.n] && ACC[o.n].g === 'L'); miss += await guest([...(ow ? [{ who: ow.n === '借入金' ? 'bank' : 'truck', t: ow.n === '買掛金' ? '「うちに まだ はらってへん分、なんぼや？」' : '「カシタ オ金、アト イクラ？」', a: 'L' + ow.n, w: `<b>${ow.n}</b>。返すまで、写真に うつりつづける` }] : []), { who: 'owner', t: '「きょうは なんぼ もうかったん？」', a: 'none', w: '「きょう もうけた分」は できごと。写真じゃなくて、<b>日記</b>（損益計算書）のほう', h: 'それは 店を始めてから <b>今まで ぜんぶ</b>の もうけ。「きょうの分」だけは、ある？' }], 'この紙には 書いてない'); return miss;
}

/* ───── 客が来て、紙のどこを見ればいいか聞いてくる ───── */
async function guest(qs, none = '2枚とも、書いてない') {
  const g = G; let miss = 0; for (const q of qs) { why(''); foe(q.who); say(q.who, q.t); await wait(350); if (!run(g)) return miss; ask1('答えが書いてある所を、おす'); const a = await touch(q.a, none, (k, b) => k === 'NET2' ? '金額は同じ。でも「いくら もうけたか」を書くのは、日記のほう' : q.h || (k === 'none' ? 'どこかに 書いてあるよ' : 'そこは ちがう。「いま」の話？「1年」の話？')); if (!run(g)) return miss; miss += a.bad; if (!a.bad) G.combo++; $('bub').hidden = true; bye(0); tipF(a.bad ? .2 : .5); why(`<b>まいど！</b> ${q.w}`); await wait(300); if (!run(g)) return miss; await anyTap(); if (!run(g)) return miss; a.e.classList.remove('yes'); } return miss;
}
/* 聞いてくる客。紙のどこを見れば分かるか＝紙の使いみち */
const qsOf = (f, n, old) => { const has = k => k === 'none' || $('paper').querySelector(`[data-k="${k}"]`), L = [
  { who: 'owner', t: '「先月から、もうけは ふえたん？」', a: 'none', w: '書いてあるのは <b>1年まるごと</b>の数字だけ。先月の事は わからない' },
  { who: 'bank', t: '「カシタ オ金、アト イクラ ノコッテル？」', a: 'L借入金', w: '<b>借入金</b>は、返し終わるまで 写真に うつる' },
  { who: 'kid', t: '「来年は いくら もうかるの？」', a: 'none', w: '書いてあるのは <b>いまの事</b>と、<b>もう終わった1年の事</b>だけ' },
  { who: 'truck', t: '「うちに まだ はらってへん分、なんぼや？」', a: 'L買掛金', w: 'まだ はらってない ツケは <b>買掛金</b>' },
  { who: 'boss', t: '「1年で、いくら 売れたのかね？」', a: 'R売上高', w: '売れた金額の合計は <b>売上</b>。1年の できごとだから、日記' },
  { who: 'staff', t: '「ぼくらの給料、1年で いくらだった？」', a: 'X給料', w: '<b>給料</b>は、使ったお金。日記のほう' },
  { who: 'alien', t: '「イマ、レジニ アル オカネハ？」', a: 'A現金', w: '「いま ある」は、写真のほう。<b>現金</b>' },
  { who: 'ninja', t: '「となりの店の もうけは、いくらでござる？」', a: 'none', w: '書いてあるのは、<b>この店の事</b>だけ' },
  { who: 'sumo', t: '「お客が まだ はらってない ツケは、いくらでごわす？」', a: 'A売掛金', w: 'これから もらえる分は <b>売掛金</b>。いま 持ってる権利' },
  { who: 'mystery', t: '「売れたお菓子、もとは いくらで 仕入れたの？」', a: 'X売上原価', w: old ? '売れた分の 仕入れ代は <b>仕入</b>' : '売れた商品の、もとの値段が <b>売上原価</b>' },
  { who: 'king', t: '「店を始める時に もらった元手は いくらじゃ？」', a: 'L資本金', w: '店を始めた元手は <b>資本金</b>' },
  { who: 'ghost', t: '「倉庫に、売れのこりは いくら分 ある〜？」', a: 'A商品', w: '売れのこりは、決算書では <b>商品</b>' },
  { who: 'tax', t: '「今年の もうけの税金は、いくらじゃ！」', a: 'X法人税等', w: 'もうけにかかる税金は <b>法人税等</b>' },
  { who: 'kid', t: '「この店で いちばん えらい人は だれ？」', a: 'none', w: '決算書に書くのは <b>お金の事</b>だけ' }].filter(q => has(q.a)); const u = SV.fl.gq || 0; SV.fl.gq = u + n; const r = []; for (let i = 0; r.length < n && i < L.length; i++) r.push(L[(u + i) % L.length]); return r; };

/* ───── 4つの場所 ───── */
const GP = { A: ['bs', 'l'], K: ['bs', 'l'], L: ['bs', 'r'], Q: ['bs', 'r'], X: ['pl', 'l'], R: ['pl', 'r'] }, GN4 = { A: '資産', L: '負債', Q: '純資産', X: '費用', R: '収益' };
const Z4 = of => of ? [{ k: 'bsl', t: '資産', s: 'いま ある物', c: 'l q1' }, { k: 'bsr', t: '負債・純資産', s: 'お金の 出どころ', c: 'r q2' }, { k: 'pll', t: '費用', s: '使った', c: 'l q3' }, { k: 'plr', t: '収益', s: 'かせいだ', c: 'r q4' }] : [{ k: 'bsl', t: 'いま ある物', s: 'いま 持ってる', c: 'l q1' }, { k: 'bsr', t: 'お金の 出どころ', s: 'だれの お金？', c: 'r q2' }, { k: 'pll', t: '使った', s: 'この1年で', c: 'l q3' }, { k: 'plr', t: 'かせいだ', s: 'この1年で', c: 'r q4' }];
/* まちがえた時。紙がちがうのか、左右がちがうのか */
const noQ = (n, g, k) => { const [p, s] = GP[g]; if (!k.startsWith(p)) return { A: `店の中を さがしてみて。${n}は、いまも ある？`, L: `${n}は、まだ 返してない。終わった できごと？`, Q: '元手は、始めた時から ずっと 店にある。今年の できごと？', R: `店の中を さがしても「${n}」は 落ちてない。なにが あったんだっけ？`, X: 'はらったお金は、もう店に無い。写真に うつる？' }[g]; return { A: `${n}は、持ってる物？ それとも、だれかが くれた・貸してくれた話？`, L: `${n}は、もらえる？ それとも、これから はらう？`, Q: '「何があるか」じゃなくて、「そのお金を だれが出したか」の話', R: `${n}で、お金を 使った？`, X: `${n}で、店は かせいだ？` }[g]; };
const twoB = (f, of) => board([{ id: 'bs', t: '店の写真', s: '貸借対照表', L: of ? '資産' : 'いま ある物', R: of ? '負債・純資産' : 'お金の 出どころ', max: f.ta }, { id: 'pl', t: '1年の日記', s: '損益計算書', L: of ? '費用' : '使った', R: of ? '収益' : 'かせいだ', max: Math.max(f.rev, f.exp) }]);
/* 決算書の行を、置く札にする。k=もとの科目、key=紙の中の場所 */
const rowsOf = f => { const r = []; for (const [a, t] of [[f.as, 'A'], [f.li, 'L'], [f.ex, 'X'], [f.re, 'R']]) for (const o of a) { const k = o.src[0] ? o.src[0].k : o.n; if (o.minus || o.n === '繰越利益剰余金') continue; r.push({ n: o.n, k, v: o.v, key: t + o.n, g: ACC[k] ? ACC[k].g : t }); } return r; };
/* 置く札いがいは、先に「ほか」としてまとめて積んでおく。高さは必ず合う */
function rest(f, ls, max = TW.bs.H < 80 ? 2 : 3, one) {
  const re = f.li.find(o => o.n === '繰越利益剰余金'), old = re.v - f.net, rs = rowsOf(f).filter(c => !ls.some(z => z.key === c.key)), T = { A: f.ta, L: f.tl - re.v, X: f.exp, R: f.rev };
  for (const t of 'ALXR') { const on = ls.filter(c => c.key[0] === t).reduce((a, c) => a + c.v, 0), me = rs.filter(c => c.key[0] === t).sort((a, b) => b.v - a.v), [p, s] = { A: ['bs', 'l'], L: ['bs', 'r'], X: ['pl', 'l'], R: ['pl', 'r'] }[t]; let left = T[t] - on; const sh = me.length <= max ? me : me.slice(0, max - 1); for (const c of sh) if (left >= c.v) { put(p, s, { n: c.nn || c.n, v: c.v, c: c.g === 'L' ? 'd' : '', k: c.key }); left -= c.v; } if (left > 0) put(p, s, { n: 'ほか', v: left, c: 'g', k: 'etc' + t }); }
  if (one) put('bs', 'r', { n: '繰越利益剰余金', v: re.v, c: 'p', k: 'L繰越利益剰余金' }); else if (old > 0) put('bs', 'r', { n: '前からのもうけ', v: old, c: 'p', k: 'L繰越利益剰余金' });
}
/* 置く札が大きすぎて「ほか」がマイナスになる時は、その札をやめる */
const fitL = (f, ls) => { const re = f.li.find(o => o.n === '繰越利益剰余金'), T = { A: f.ta, L: f.tl - re.v, X: f.exp, R: f.rev }; for (const t in T) for (;;) { const m = ls.filter(c => c.key[0] === t), s = m.reduce((a, c) => a + c.v, 0); if (s <= T[t] + 1e-6 || !m.length) break; ls.splice(ls.indexOf(m.sort((a, b) => b.v - a.v)[0]), 1); } return ls; };

/* ───── 段2: 客の行列。写真か、日記か ───── */
const LINE = [
  { k: '現金', who: 'mystery', t: ['「レジの中、のぞいちゃった。<b>現金</b>が 入ってたよ」', '「レジの <b>現金</b>、数えといたよ。いま これだけ」'], w: 'いま <b>持ってる物</b>。だから写真' },
  { k: '売上', who: 'kid', t: ['「この店、1年で こんなに <b>売れた</b>んだって！」', '「わたしが買ったお菓子も、<b>売上</b>に 入ってる？」'], w: '売って <b>かせいだ</b>。あった事だから日記' },
  { q: 1, who: 'alien', t: ['「イマ、レジニ アル オカネハ？」'], a: 'A現金', w: '「いま」の事は、<b>写真</b>を見る', h: '「いま ある」お金は、どっちの紙？' },
  { k: '借入金', who: 'bank', t: ['「カシタ オ金、マダ カエシテ モラッテナイ」', '「去年 カシタ オ金、ワスレテナイ？」'], w: '返すまで のこるから写真。銀行に <b>借りた</b>、が出どころ' },
  { k: '仕入', who: 'truck', t: ['「売れたお菓子の 仕入れ代、まいど！」', '「うちで 買うてくれた お菓子の代金や」'], d: '売れた分の、お菓子代', w: '売るために <b>使った</b>。あった事だから日記' },
  { k: '売掛金', who: 'king', t: ['「余のツケは、来月 はらうぞよ」', '「お菓子は もらった。お金は まだじゃ」'], w: '「もらえる権利」を、いま <b>持ってる</b>。だから写真' },
  { q: 1, who: 'kid', t: ['「来年は いくら もうかるの？」'], a: 'none', w: '書いてあるのは <b>いまの事</b>と、<b>もう終わった1年の事</b>だけ', h: '来年の事は、まだ 起きてないよ' },
  { k: '買掛金', who: 'truck', t: ['「ツケの分、まだ もろてへんで」', '「お菓子 わたしたけど、お金は いつや？」'], w: 'まだ はらってない＝問屋に <b>借りてる</b>。お金の出どころ' },
  { k: '給料', who: 'staff', t: ['「バイト代、ありがとう！ ぜんぶ使っちゃった」', '「はたらいた分、ちゃんと もらったよ」'], w: '働いてもらうのに <b>使った</b>。あった事だから日記' },
  { k: '資本金', who: 'boss', t: ['「店を始める時、お金を 出したのは わたしだよ」', '「わたしが 出したお金は、返さなくて いいからね」'], w: '<b>出してもらった</b>元手。返さなくていい、お金の出どころ' }];
async function nTwo(f) {
  const g = G; let miss = 0; const rs = rowsOf(f), ls = fitL(f, LINE.map(l => l.k && rs.find(c => c.k === l.k)).filter(Boolean)); foe('cal'); say('cal', 'きょうは <b>3/31</b>、店の1年が おわる日！ <b>1年分</b>を、写真か 日記に のせよう。<b>預金</b>は もう のせといたよ'); twoB(f); await tap('まかせろ'); if (!run(g)) return; hush();
  for (const c of rs) c.nn = c.k; rest(f, ls); SND.land(2); await wait(300); if (!run(g)) return; const back = [];
  const Q0 = LINE.filter(l => l.q || ls.some(z => z.k === l.k)).map(l => ({ ...l, t: g.rv || SV.fs > 2 ? R.p(l.t) : l.t[0] })), Q = g.rv || SV.fs > 2 ? [...Q0.filter(l => l.k === '現金'), ...R.sh(Q0.filter(l => l.k !== '現金'))] : Q0, zn = {}, all = [...new Set(Q.map(l => l.who))]; for (const [i, l] of Q.entries()) { line2(Q.slice(i + 1).map(z => z.who)); if (l.q) { if (l.a !== 'none' && !$('paper').querySelector(`[data-k="${l.a}"]`)) continue; miss += await guest([l]); if (!run(g)) return; continue; } const c = ls.find(z => z.k === l.k); if (!c) continue; foe(l.who); say(l.who, l.t); const zk = GP[c.g].join(''), b = await place(c, l, 0, 0, zn[zk]); zn[zk] = 1; if (!run(g)) return; miss += b; if (b) back.push([c, l]); }
  for (const [c, l] of back) { foe(l.who); say(l.who, `さっきの もう1回。${l.t}`); await place(c, l, 0, 1); if (!run(g)) return; }
  miss += await carry(f, 0, all); if (!run(g)) return; foe('cal'); say('cal', 'この2枚を あわせて <b>「決算書」</b>。1年の終わりに、どの店も 必ず作る紙'); SND.land(4); await tap('なるほど'); if (!run(g)) return; return miss + await guest(qsOf(f, 1, 1));
}
/* 1枚を4つの場所へ */
async function place(c, l, of, re, soft) {
  const g = G, [p, s] = GP[c.g], n = of ? c.n : c.k, a = await aim(fcard(n, G.veil && G.veil.has(c.key) ? null : c.v, l.d || (l.w ? (ACC[c.k] || {}).d : '')), Z4(of), p + s, k => noQ(esc(n), c.g, k), 'quad'); if (!run(g)) return; const z = SV.zs || (SV.zs = {}), first = !z[c.k]; if (!a.bad) z[c.k] = (z[c.k] || 0) + 1;
  if (re) { if (!a.bad) G.combo++; SND.land(G.combo); bye(0); tipF(.15); hush(); why(''); await wait(260); return a.bad; }
  const w = l.w ? `<b>${esc(n)}</b> ${l.w}` : first || a.bad ? `<b>${esc(n)}</b> ${c.n !== c.k ? `「${esc(c.k)}」を、決算書では こう書く。` : ''}${(ACCW[c.k] || '').replace(/。$/, '')}。だから <b>${GN4[c.g]}</b>` : '';
  await land(p, s, { n, v: c.v, c: c.g === 'L' ? 'd' : '', k: c.key }, a, w, .2, soft || of); return a.bad;
}
/* もうけを出して、写真にも入れる → 左右がそろって、2枚ともぶっとぶ */
async function carry(f, of, all = ['king', 'alien', 'ninja', 'sumo', 'kid', 'mystery', 'bank', 'boss']) {
  const g = G; let miss = 0; const nt = Math.abs(f.net), up = f.net >= 0, nm = up ? (of ? '当期純利益' : 'もうけ') : (of ? '当期純損失' : '赤字'), q = put('pl', up ? 'l' : 'r', { n: nm, v: nt, q: 1, c: 'ask', k: 'NET' }); foe('owner'); say('owner', '「ほんで、1年で <b>なんぼ もうかったん？</b>」'); SND.pick(); ask1(`日記の、左右の差。${of ? '<b>今年の もうけ</b>（当期純利益）は いくら？' : '左に あと<b>いくら</b>で、右と そろう？'}`); miss += await sel([...new Set([nt, f.rev, f.rev + f.exp, f.exp])].map(Y), Y(nt), () => 'かせいだ合計から、使った合計を ひいてみて'); if (!run(g)) return miss;
  hush(); q.e.className = 'bk p'; q.e.querySelector('u').textContent = n0(nt); thud(q, 5); await wait(350); if (!run(g)) return miss; if (up) { const h = put('bs', 'r', { n: of ? nm : 'のこり', v: nt, q: 1, c: 'ask', k: 'NET2' }); let a = { bad: 0 }; if (!of) { foe('truck'); say('truck', '「写真の右が、まだ 足りてへんで」'); SND.pick(); ask1('店のお金の、のこりは <b>どっから 来た？</b>'); a = await aim(fcard('のこり', null, '写真の右の、あいてる所'), KRI, 'N', k => k === 'L' ? '借りた分は、もう ぜんぶ 積んである。店が 自分で…？' : '出してもらった分も、もう 積んである。店が 自分で…？', 'tri'); if (!run(g)) return miss; miss += a.bad; hush(); } else await wait(250);
    const s = q.e.getBoundingClientRect(), d = h.e.getBoundingClientRect(); h.e.className = 'bk p'; h.e.querySelector('s').textContent = nm; h.e.querySelector('u').textContent = n0(nt); if (h.e.animate) h.e.animate([{ transform: `translate(${s.left - d.left}px,${s.top - d.top}px) scale(1,${(s.height / d.height).toFixed(2)})`, transformOrigin: '0 0', zIndex: 9 }, { transform: 'none', transformOrigin: '0 0', zIndex: 9 }], { duration: 420, easing: 'cubic-bezier(.5,.1,.8,.4)' }); SND.fling(); await wait(420); if (!run(g)) return miss; thud(h, 7); await wait(160); }
  fin(all); tipF(1); why(of ? '' : '<b>日記の もうけが、ぴったり入った</b> 自分で かせいだお金も、店のお金の 出どころ'); await wait(of ? 1500 : 800); if (!run(g)) return miss; if (!of) await anyTap(); return miss;
}

/* 2枚ともそろった時は、来た客が 全員いっぺんに ぶっとぶ */
const fin = all => { bye(); S0.wait = []; STAGE.crowd(all); SND.coin(3); STAGE.pop('2枚とも、ぴったり！', STAGE.W / 2, STAGE.ground - 90, { size: 30, life: 1.5 }); STAGE.burst(STAGE.W / 2, 240, 30, { k: 'candy', v: 560 }); setTimeout(() => SND.boom(5), 240); };

/* 科目ごとの客のせりふ。何があった話か＝どの場所か、が分かる言い方 */
const SAYW = {}; `現金|mystery|レジの中の お金、数えといたよ
小口現金|staff|おつかい用の お金、ここに 入れてあるよ
普通預金|bank|アナタノ コウザ、コレダケ アリマス
当座預金|bank|支払イ用ノ コウザ、コレダケ アリマス
定期預金|bank|マンキマデ ダイジニ アズカッテマス
売掛金|king|余のツケは、来月 はらうぞよ
クレジット売掛金|alien|カードデ 買ッタ。お金ハ アトデ 届ク
電子記録債権|ninja|はらう約束を、ネットに 記録したでござる
受取手形|king|この紙を 持っておれ。期日に はらうぞよ
受取商品券|kid|お金のかわりに、商品券で はらったよね
商品|ghost|倉庫に、売れのこりが あるよ〜
繰越商品|ghost|倉庫に、売れのこりが あるよ〜
貯蔵品|kid|まだ 貼ってない切手、ひきだしに あるよ
前払金|truck|手付金、先に もろたで。品物は これからや
未収入金|sumo|古い棚を 買ったでごわす。お金は 来月
貸付金|kid|この前 借りたお金、ちゃんと 返すからね
手形貸付金|ninja|証文を書いて、お金を 借りたでござる
役員貸付金|boss|わたしが 店から 借りたお金、来月 返すよ
立替金|sumo|わしの分、かわりに はらってくれて すまんのう
従業員立替金|staff|ぼくの分、かわりに はらってくれたよね。返すよ
仮払金|staff|出張のお金、先に もらったよ。のこったら返すね
差入保証金|owner|敷金な、店を出る時に 返すで
仮払消費税|tax|買い物の時に はらった消費税、あとで ひいてやるぞ
仮払法人税等|tax|半年分の税金、先に もらっとるぞ
前払保険料|owner|保険、来年の分まで もう はろたで
未収利息|bank|貸シタ日数分ノ 利息、マダ モラッテナイ
備品|staff|この棚とレジ、まだまだ 使えるよ
建物|owner|この店の建物、あんたの物やで
車両運搬具|sumo|配達の車、外に とめてあるでごわす
土地|mystery|この下の土地、ぜんぶ 店の物だよ
買掛金|truck|ツケの分、まだ もろてへんで
電子記録債務|ninja|はらうと、ネットで 約束したはずでござる
支払手形|truck|「期日に はらう」って 書いた紙、持ってるで
未払金|sumo|レジの代金、まだ もらってないでごわす
前受金|kid|手付金、先に わたしたよ。お菓子は 来週ね
借入金|bank|カシタ オ金、マダ カエシテ モラッテナイ
手形借入金|bank|証文ヲ 書イテ、オ金ヲ カリタヨネ
役員借入金|boss|わたしが 店に 貸したお金、いつでも いいよ
当座借越|bank|コウザ、マイナス デス。ソノ分 カシテマス
仮受金|ghost|なぞのお金、ふりこんだの だれだろうね〜
所得税預り金|tax|給料から あずかった税金、あとで 納めるのじゃ
社会保険料預り金|staff|ぼくの給料から、保険料を あずかってるよね
仮受消費税|tax|客から あずかった消費税、使うでないぞ
未払消費税|tax|消費税、まだ 納めておらんぞ！
未払法人税等|tax|もうけの税金、まだ 納めておらんぞ！
未払配当金|boss|もうけの分け前、まだ もらってないよ
未払利息|bank|借リタ日数分ノ 利息、マダ モラッテナイ
未払給料|staff|今月 はたらいた分、まだ もらってないよ
前受家賃|king|来年の分の家賃まで、先に わたしたぞよ
資本金|boss|店を始める時、お金を 出したのは わたしだよ
利益準備金|boss|もうけを 少し、店に ためておいたよ
売上|kid|この店、1年で こんなに 売れたんだって
受取家賃|king|この部屋の家賃、1年分 はらったぞよ
受取手数料|ninja|客を 紹介してもらった お礼でござる
受取利息|bank|アズケタ オ金ニ、利息ガ ツキマシタ
雑益|mystery|なぜか お金が 多かったよ。もらっちゃえ
貸倒引当金戻入|cal|準備しすぎた分を、もどしたよ
償却債権取立益|ghost|あきらめてた お金、返しに来たよ〜
固定資産売却益|sumo|古い車、高く 買ったでごわす
仕入|truck|売れたお菓子の 仕入れ代、まいど！
売上原価|truck|売れたお菓子の 仕入れ代、まいど！
発送費|ninja|送料、いただいたでござる
給料|staff|バイト代、ありがとう！ ぜんぶ 使っちゃった
法定福利費|staff|ぼくの保険料、半分 出してくれて ありがとう
広告宣伝費|alien|チラシ、ゼンブ クバッタ
支払手数料|bank|振込ノ 手数料、イタダキマシタ
支払利息|bank|貸シタ オ金ノ 利息、イタダキマシタ
旅費交通費|staff|電車代、ぜんぶ 使ったよ
通信費|alien|電話代、イタダキマシタ
消耗品費|kid|コピー用紙、もう 使いきっちゃった
水道光熱費|ghost|電気、つけっぱなしだったよ〜
支払家賃|owner|家賃、1年分 まいどあり
支払地代|owner|土地を借りてる代金、まいどあり
保険料|owner|今年の分の 保険、もう 終わったで
租税公課|tax|印紙と土地の税金、たしかに 受けとったぞ
修繕費|sumo|こわれた戸、直しておいたでごわす
諸会費|owner|商店街の会費、おおきに
保管費|ghost|倉庫代、いただいたよ〜
雑損|mystery|お金が 足りない…。ぼくじゃないよ
貸倒損失|ghost|ツケの店、つぶれちゃった。もう もらえないよ〜
貸倒引当金繰入|cal|もらえないかも、の準備を 今年 足したよ
減価償却費|staff|棚とレジ、今年も 使って 古くなったね
固定資産売却損|sumo|古い車、安く 買いたたいたでごわす
固定資産除却損|mystery|こわれた棚、捨てといたよ。もったいない
法人税等|tax|今年の もうけの税金は、こう決まったぞ！`.split('\n').forEach(l => { const [k, w, s] = l.split('|'); SAYW[k] = [w, `「${s}」`]; });

/* ───── 段3: 本当の名前で、一気に ───── */
async function nName(f, n = 8, intro = 1) {
  if (innerHeight < 680) n = Math.min(n, 6); const g = G; let miss = 0; const z = SV.zs || (SV.zs = {}), rs = R.sh(rowsOf(f)).sort((a, b) => (z[a.k] || 0) - (z[b.k] || 0)), kd = {}, ls = []; for (const c of rs) { if (ls.length >= n) break; if ((kd[c.g] || 0) >= Math.ceil(n / 3)) continue; kd[c.g] = (kd[c.g] || 0) + 1; ls.push(c); } fitL(f, ls);
  if (intro) { foe('cal'); say('cal', '4つの場所を、きょうから <b>本当の名前</b>で よぶよ。意味は いっしょ'); board([{ id: 'bs', t: '店の写真', s: '貸借対照表', L: 'いま ある物 ＝ <em>資産</em>', R: '出どころ ＝ <em>負債・純資産</em>', max: 2 }, { id: 'pl', t: '1年の日記', s: '損益計算書', L: '使った ＝ <em>費用</em>', R: 'かせいだ ＝ <em>収益</em>', max: 2 }]); put('bs', 'l', { n: '資産', v: 2 }).e.innerHTML = '<s>現金、もらえる権利…</s>'; put('bs', 'r', { n: '', v: 1, c: 'd' }).e.innerHTML = '<s>負債: 借りた</s>'; put('bs', 'r', { n: '', v: 1 }).e.innerHTML = '<s>純資産: 元手、もうけ</s>'; put('pl', 'l', { n: '', v: 2 }).e.innerHTML = '<s>仕入、給料…</s>'; put('pl', 'r', { n: '', v: 2 }).e.innerHTML = '<s>売上…</s>'; await tap('おぼえた'); if (!run(g)) return; hush(); }
  twoB(f, 1); rest(f, ls); await wait(300); if (!run(g)) return; const back = [], who = () => R.p(['king', 'alien', 'ninja', 'sumo', 'kid', 'ghost', 'mystery', 'staff']), ws = R.sh(['king', 'alien', 'ninja', 'sumo', 'kid', 'ghost', 'mystery', 'staff', 'boss', 'bank', 'truck', 'owner']);
  for (const [i, c] of ls.entries()) { const wh = (q, j) => SAYW[q.k] ? SAYW[q.k][0] : ws[j % 12]; line2(ls.slice(i + 1).map((q, j) => wh(q, i + 1 + j))); foe(wh(c, i)); if (SAYW[c.k]) say(...SAYW[c.k]); else ask1(`<b>${esc(c.n)}</b>は、どこ？`); const b = await place(c, { d: z[c.k] ? '' : (ACC[c.k] || {}).d }, 1); if (!run(g)) return; miss += b; if (b) back.push(c); } for (const c of back) { foe(who()); ask1(`さっきの もう1回。<b>${esc(c.n)}</b>`); await place(c, {}, 1, 1); if (!run(g)) return; } return miss;
}

/* ───── 直すと、もうけは どう動く？ 今日の直しが、日記の山を動かす ───── */
async function nAdj(f, n = 3) {
  const g = G; let miss = 0; const ls = g.S.log.filter(l => l.adj).map(l => { let x = 0, y = 0, k = null; for (const [L, s] of [[l.d, 1], [l.c, -1]]) for (const [a, v] of L) { const t = ACC[a].g; if (t === 'X') { x += s * v; k = k || a; } if (t === 'R') { y -= s * v; k = k || a; } } return { l, x, y, k, d: y - x }; }), pk = ls.filter(z => z.d), ask = [...pk.slice(0, n), ...(pk.length < n ? ls.filter(z => !z.d).slice(0, 1) : [])]; if (!ask.length) return 0;
  let x = f.exp - ask.reduce((a, z) => a + z.x, 0), y = f.rev - ask.reduce((a, z) => a + z.y, 0); const mx = (() => { let a = x, b = y, m = Math.max(a, b); for (const z of ask) { a += z.x; b += z.y; m = Math.max(m, a, b); } return m; })();
  board([{ id: 'pl', t: '1年の日記', s: '損益計算書', L: '費用（使った）', R: '収益（かせいだ）', max: mx }]); const A = put('pl', 'l', { n: '費用ぜんぶ', v: x }), P = put('pl', 'l', { n: 'もうけ', v: Math.max(0, y - x), c: 'p' }), B = put('pl', 'r', { n: '収益ぜんぶ', v: y }); for (const q of [A, P, B]) q.e.querySelector('u').textContent = ''; foe('cal'); say('cal', `今日の直しは <b>${ask.length}つ</b>。1つずつ入れるよ。<b>もうけ</b>は、ふえる？ へる？`); await wait(350); if (!run(g)) return;
  const zr = ask.some(z => !z.d), ZS = [{ k: '-', t: 'へる', c: 'rd' }, ...(zr ? [{ k: '0', t: 'かわらない', c: '' }] : []), { k: '+', t: 'ふえる', c: 'pu' }];
  for (const z of ask) {
    const up = z.k && (ACC[z.k].g === 'X' ? z.x > 0 : z.y > 0), gr = z.k && ACC[z.k].g === 'X' ? '使った分' : 'かせいだ分', v = Math.abs(z.d), a = await aim(fcard(`${z.l.d[0][0]} ／ ${z.l.c[0][0]}`, z.l.d[0][1], '今日の直し'), ZS, z.d < 0 ? '-' : z.d > 0 ? '+' : '0', () => z.k ? `「${esc(z.k)}」は、${gr}。それが ${up ? 'ふえた' : 'へった'}。もうけは？` : 'この2つは、使った？ かせいだ？ どっちでも ない時は？', zr ? 'tri' : 'tri t2'); if (!run(g)) return; miss += a.bad; hush();
    x += z.x; y += z.y; A.v = x; B.v = y; P.v = Math.max(0, y - x); lay('pl'); if (!a.bad) G.combo++; thud(P, G.combo); STAGE.pop(z.d ? `もうけ ${z.d < 0 ? '−' : '＋'}${n0(v)}` : 'もうけ そのまま', STAGE.W / 2, STAGE.ground - 60, { size: 25, col: z.d < 0 ? '#ff8d86' : TEA }); if (!a.bad) tipF(.25); why(z.k ? `<b>${z.d < 0 ? 'へる' : 'ふえる'}</b> ${gr}（${esc(z.k)}）が ${n0(v)} ${up ? 'ふえた' : 'へった'}から` : '<b>かわらない</b> 使った分も、かせいだ分も 動いてない'); await wait(250); if (!run(g)) return; await (a.bad || !SV.fl.adj ? anyTap() : peek()); if (!run(g)) return;
  }
  SV.fl.adj = 1; return miss;
}
/* ───── タヌキの決算書。まちがった所に いる物を見つけて、投げ直す ───── */
async function nSpot(f, n = 2) {
  const g = G; let miss = 0; const T = { bs: f.ta, pl: Math.max(f.rev, f.exp) }, big = c => c.v / T[GP[c.g][0]], rs = R.sh(rowsOf(f).filter(c => big(c) > .05 && big(c) < .75)).sort((a, b) => (SV.zs[a.k] || 0) - (SV.zs[b.k] || 0)), ls = []; for (const c of rs) { if (ls.length >= n) break; if (!ls.some(z => z.g === c.g)) ls.push(c); } if (!ls.length) return 0;
  for (const [i, c] of ls.entries()) {
    const [p, s] = GP[c.g], opt = [[p, s === 'l' ? 'r' : 'l'], [p === 'bs' ? 'pl' : 'bs', s]], [wp, ws] = R.p(opt); twoB(f, 1); TW.bs.max = f.ta + (wp === 'bs' ? c.v : 0); TW.pl.max = T.pl + (wp === 'pl' ? c.v : 0); rest(f, [c], 3); put('pl', 'l', { n: '当期純利益', v: f.net, c: 'p', k: 'NET' }); put('bs', 'r', { n: '当期純利益', v: f.net, c: 'p', k: 'NET2' }); const o = put(wp, ws, { n: c.n, v: c.v, c: c.g === 'L' ? 'd' : '', k: 'BAD', vk: c.key }), B = TW[wp][ws]; if (B.length > 1) { B.splice(B.indexOf(o), 1); const at = R.i(0, B.length - 1); B.splice(at, 0, o); const box = o.e.parentNode; for (const z of B) box.append(z.e); } lay(wp); SND.land(2);
    foe('mystery'); say('mystery', i ? '「あれ？ こっちも <b>1つ</b>、変かも…」' : '「決算書、かわりに 作っといたよ！ …<b>1つ</b>、変な所に いれたかも」'); await wait(300); if (!run(g)) return; ask1('<b>変な所に いるのは、どれ？</b>　おして'); const a = await touch('BAD', '', (k, b) => b > 1 ? `${wp === 'bs' ? '写真' : '日記'}の ほうに いるよ` : 'それは、合ってる。左と右の <b>高さ</b>も 見てみて'); if (!run(g)) return; miss += a.bad; if (!a.bad) tipF(.3);
    const fr = o.e.getBoundingClientRect(); TW[wp][ws].splice(TW[wp][ws].indexOf(o), 1); o.e.remove(); TW.bs.max = f.ta; TW.pl.max = T.pl; lay('bs'); lay('pl'); SND.fling(); STAGE.burst(fr.left + fr.width / 2, fr.top, 10, { k: 'star', v: 300 }); if (SAYW[c.k]) { foe(SAYW[c.k][0]); say(...SAYW[c.k]); } else hush(); ask1(`<b>${esc(c.n)}</b>は、本当は どこ？`); miss += await place(c, {}, 1); if (!run(g)) return; STAGE.pop('なおった！', STAGE.W / 2, STAGE.ground - 90, { size: 28 }); await wait(420); if (!run(g)) return;
  }
  return miss;
}

/* ───── 段4と5: 箱の紙のまま。直す前の数字に、今日の直しを足し引き ───── */
const nb = '\u00a0', jpS = a => a.map(z => `${esc(z[0])}${nb}${n0(z[1])}`).join('、');
async function nBox(f, st, n) {
  const g = G, S = g.S; let miss = 0; const big = { bs: f.ta, pl: Math.max(f.rev, f.exp) }, sg = a => (a < 0 ? '−' : '＋') + nb + n0(Math.abs(a)), ls = R.sh(rowsOf(f).map(c => { const o = [...f.as, ...f.li, ...f.ex, ...f.re].find(z => z.n === c.n && (z.src[0] ? z.src[0].k : z.n) === c.k); return { ...c, pre: o.src.reduce((a, z) => a + z.pre, 0), ad: o.src.reduce((a, z) => a.concat(z.adj), []), ks: o.src.map(z => z.k) }; }).filter(c => c.ad.length && c.v > 0)).sort((a, b) => (b.pre ? 1 : 0) - (a.pre ? 1 : 0)).slice(0, n); if (!ls.length) return 0; ls.sort((a, b) => 'XARL'.indexOf(a.key[0]) - 'XARL'.indexOf(b.key[0]));
  const js = c => S.log.filter(l => l.adj && [...l.d, ...l.c].some(z => c.ks.includes(z[0]))), side = k => ({ d: '左', c: '右' })[HOME[ACC[k].g]];
  if (!SV.fl.f5) { SV.fl.f5 = 1; const c = ls[0], k = c.ks[0], l = js(c)[0], d = l.d.some(z => z[0] === k), v = (d ? l.d : l.c).find(z => z[0] === k)[1], up = (HOME[ACC[k].g] === 'd') === d; foe('cal'); await pages([{ t: 'さっきの直しを、2枚の紙に入れる', h: `店じまいで、<b>${jpS(l.d)}</b> ／ <b>${jpS(l.c)}</b> と直した。<br>斜めの線の <b>左</b>が左の札、<b>右</b>が右の札。` }, { t: 'ふえた？ へった？', h: `<b>${esc(k)}</b>の家は <b>${side(k)}</b>。家の側に書いたら <b>ふえる</b>、反対なら <b>へる</b>。`, v: `<div class="eqs"><p><span>直す前の ${esc(k)}</span><b>${n0(c.pre)}</b></p><i>${esc(k)}は、${d ? '左' : '右'}に ${n0(v)}</i></div>`, q: { q: `この直しで、${k}は？`, a: up ? [`${n0(v)} ふえる`, `${n0(v)} へる`] : [`${n0(v)} へる`, `${n0(v)} ふえる`], w: `家（${side(k)}）${up ? 'と同じ側だから ふえる' : 'の反対側だから へる'}。` } }], '紙に入れる'); if (!run(g)) return; }
  twoB(f, 1); rest(f, ls); const hs = new Map(); for (const c of ls) { const [p, s] = GP[c.g]; hs.set(c, put(p, s, { n: c.n, v: c.v, q: 1, c: 'ask', k: c.key })); } SND.land(2); await wait(350); if (!run(g)) return;
  for (const [i, c] of ls.entries()) {
    const q = ASKW[c.n] || SAYW[c.k] && [SAYW[c.k][0], `「${c.n}は、けっきょく いくら？」`] || ['kid', `「${c.n}は、いくら？」`], o = hs.get(c); foe(q[0]); say(q[0], q[1]); o.e.classList.add('now');
    const memo = `<span class="mem"><b>${esc(c.n)}${c.n !== c.k ? `（もとは ${esc(c.k)}）` : ''}は、いくら？</b><i>直す前</i><u>${n0(c.pre)}</u>${js(c).map((l, j) => `<i>${j ? '' : '今日の直し'}</i><u>${jpS(l.d)} ／ ${jpS(l.c)}</u>`).join('')}</span>`, alt = [c.v, ...fillAlt(c.v, [c.pre, ...c.ad.map(a => Math.abs(a)), c.ad.reduce((a, z) => a - z, c.pre), c.v + Math.abs(c.ad[0])].filter(z => z > 0))], hint = b => b < 2 ? `${esc(c.k)}の家は ${side(c.k)}。家の側に書いたら ふえる、反対なら へる` : `${n0(c.pre)} ${c.ad.map(sg).join(' ')}`; let bad = 0;
    if (st < 5) { ask1(memo); bad = await sel(alt.map(n0), n0(c.v), (z, b) => hint(b)); } else { bad = await new Promise(rr => { let b = 0; g.mode = 'book'; g.bk = { k: 'n', ans: c.v }; pad(memo, c.v, () => rr(b), () => { b++; G.combo = 0; missed(''); why(hint(b), 1); }, '', 1); }); } if (!run(g)) return; miss += bad; hand('', []); hush();
    o.e.className = 'bk ' + (c.g === 'L' ? 'd' : GP[c.g][1] === 'l' ? 'y' : 't'); o.e.querySelector('u').textContent = n0(c.v); if (!bad) G.combo++; thud(o, G.combo); bye(0); tipF(bad ? .2 : .5); why(`<b>${esc(c.n)}</b> ${n0(c.pre)}${nb}${c.ad.map(sg).join(nb)} ＝ <b>${n0(c.v)}</b>`); await wait(250); if (!run(g)) return; await (bad ? anyTap() : peek()); if (!run(g)) return;
  }
  return miss;
}
/* ───── 段6〜8: 本番と同じ形の紙で、数字を出す ───── */
const ASKW = { 減価償却費: ['staff', '「棚とか レジ、今年 いくら分 古くなったの？」'], 備品減価償却累計額: ['staff', '「棚とか レジ、買ってから ぜんぶで いくら分 古くなった？」'], 建物減価償却累計額: ['owner', '「店の建物、建ててから ぜんぶで なんぼ分 古なった？」'], 貸倒引当金: ['bank', '「モラエナイカモ、ノ 準備ハ イクラ？」'], 貸倒引当金繰入: ['bank', '「今年、準備ニ 足シタ分ハ？」'], 売上原価: ['mystery', '「売れたお菓子、もとは いくら？」'], 商品: ['ghost', '「倉庫の 売れのこりは いくら分〜？」'], 前払費用: ['owner', '「来年の分まで 先に はらったんは なんぼ？」'], 未払費用: ['owner', '「もう お世話になったのに、まだ はらってへん分は？」'], 未収収益: ['bank', '「モウ 貸シタノニ、マダ モラッテナイ分ハ？」'], 前受収益: ['king', '「来年の分まで 先に もらったのは いくらじゃ？」'], 未払法人税等: ['tax', '「もうけの税金、あと いくら 納める？」'], 法人税等: ['tax', '「今年の もうけの税金は、ぜんぶで いくらじゃ！」'], 未払消費税: ['tax', '「あずかった消費税、あと いくら 納める？」'], 貯蔵品: ['kid', '「あまってる 切手とか、いくら分？」'], 雑損: ['mystery', '「なくなった お金、いくらだった？」'], 雑益: ['mystery', '「なぜか 多かった お金、いくら？」'], 給料: ['staff', '「ぼくらの給料、1年で いくら？」'], 保険料: ['owner', '「今年の分の 保険は、なんぼ？」'], 支払利息: ['bank', '「今年ノ分ノ 利息ハ？」'], 受取利息: ['bank', '「今年、利息デ カセイダ分ハ？」'], 受取家賃: ['king', '「今年の分の 家賃は、いくら もらった？」'], 通信費: ['kid', '「今年 使った 切手とか電話、いくら？」'], 租税公課: ['tax', '「今年 使った 印紙や税は いくらじゃ！」'], 当期純利益: ['owner', '「ほんで、1年で なんぼ もうかったん？」'], 繰越利益剰余金: ['boss', '「今までの もうけは、ぜんぶで いくら たまった？」'] };
async function nFill(f, st) {
  const g = G, lv = clamp(st - 3, 1, 4), all = st >= 8; let miss = 0; const S = g.S, adj = o => o.src.some(z => z.adj.length), calc = o => ({ pre: o.src.reduce((a, z) => a + z.pre, 0), ad: o.src.reduce((a, z) => a.concat(z.adj), []) }), sg = a => (a < 0 ? '−' : '＋') + '\u00a0' + n0(Math.abs(a)), ymo = n => ((g.memoW || {})[n] || []).map(([i, w]) => `資料の ${i}番。${w}`).join('　') || ''; let bl = [];
  for (const [a, tg] of [[f.ex, 'X'], [f.as, 'A'], [f.li, 'L'], [f.re, 'R']]) for (const o of a) if (adj(o) && o.n !== '繰越利益剰余金' && o.v > 0) { const q = calc(o); bl.push({ key: tg + o.n, k: 'n', n: o.n, ans: o.v, q, tip: st >= 8 ? o.src.map(z => ymo(z.k)).filter(Boolean)[0] : `${o.src[0].k}の家は ${HOME[ACC[o.src[0].k].g] === 'd' ? '左' : '右'}。家の側に書いたら ふえる`, why: `${o.n}。直す前の ${n0(q.pre)} に、直しの ${q.ad.map(sg).join(' ')}。`, alt: [q.pre, o.v + Math.abs(q.ad[0] || 0), Math.abs(q.ad[0] || 0)] }); }
  const first = !SV.fl.f4, kk = R.sh(bl.filter((b, i) => bl.findIndex(z => z.n === b.n) === i)); bl = kk.slice(0, lv <= 3 ? 4 : all ? 99 : 7); const re = f.li.find(o => o.n === '繰越利益剰余金'), nn = f.net >= 0 ? '当期純利益' : '当期純損失';
  bl.push({ key: 'NET', k: 'n', n: nn, ans: Math.abs(f.net), why: `収益 ${n0(f.rev)} − 費用 ${n0(f.exp)}。`, alt: [f.rev, f.exp, Math.abs(f.net) + 10 * g.u], tip: 'かせいだ合計（収益）から、使った合計（費用）を ひく' }); if (lv >= 3 && re.v > 0) bl.push({ key: 'L繰越利益剰余金', k: 'n', n: '繰越利益剰余金', ans: re.v, why: `もとの ${n0(re.v - f.net)} に、今年の${f.net >= 0 ? 'もうけを足す' : '赤字をひく'}。`, alt: [re.v - f.net, f.net, re.v + g.u], tip: 'もとの分に、今年のもうけを 足す' }); if (all) bl.push({ key: 'TA', k: 'n', n: '合計', ans: f.ta, why: '資産を ぜんぶ足す。△の分は ひく。', alt: [], tip: '△がついた分は、ひく' });
  const ord = ['X', 'A', 'L', 'R'], od = b => b.key === 'NET' ? 8 : b.key === 'L繰越利益剰余金' ? 9 : b.key === 'TA' ? 10 : ord.indexOf(b.key[0]); bl.sort((a, b) => od(a) - od(b));
  const preRows = [], pre = {}; for (const k in S.b) pre[k] = S.b[k]; const jr = []; for (const L of S.log) if (L.adj) { for (const [k, v] of L.d) pre[k] -= v; for (const [k, v] of L.c) pre[k] += v; const m = Math.max(L.d.length, L.c.length); for (let i = 0; i < m; i++) jr.push([L.d[i] ? L.d[i][0] : '', L.d[i] ? n0(L.d[i][1]) : '', L.c[i] ? L.c[i][0] : '', L.c[i] ? n0(L.c[i][1]) : '']); } const ok = ['A', 'K', 'L', 'Q', 'R', 'X', 'O']; for (const k of Object.keys(pre).filter(k => Math.abs(pre[k]) > 1e-9).sort((a, b) => ok.indexOf(ACC[a].g) - ok.indexOf(ACC[b].g))) preRows.push([pre[k] > 0 ? n0(pre[k]) : '', k, pre[k] < 0 ? n0(-pre[k]) : '']);
  if (first) { SV.fl.f4 = 1; foe('cal'); sheet('きょうから、本番と同じ形の紙', '<p>上が<b>写真</b>（貸借対照表）、下が<b>日記</b>（損益計算書）。入れる場所も、計算のしかたも、いままでと同じ。</p><p><b>「資料」</b>をおすと、直す前の数字と、今日の直しが見える。</p><p>数字の前の <b>△</b> は、「ひく」のしるし。家が右の「貸倒引当金」や「累計額」は、左に △ を付けて書く。</p>'); await tap('見てみる'); if (!run(g)) return; }
  if (all && !SV.fl.f8) { SV.fl.f8 = 1; foe('tax'); say('tax', '「きょうは <b>直しの文だけ</b>じゃ。仕訳は 自分で考えて、<b>決算書 1枚</b>、ぜんぶ作ってみよ！」'); sheet('1枚まるごと、自力で', '<p>「資料」に、<b>直しの文 10個</b>と <b>直す前の数字</b>がある。まだ帳簿に書いてない取引も まざってる。</p><p>① 直しを1つ読む<br>② 何が いくら ふえた、へった を考える<br>③ 決算書の光ってる所に、直した後の数字を書く</p><p>本番の 第3問と 同じ作り方。時間は いくらでも使っていい。</p>'); await tap('やってやる'); if (!run(g)) return; }
  foe(all ? 'tax' : 'cal'); hush(); S0.boss.hp = S0.boss.max = bl.length; const lab = b => b.q && lv === 1 && !all ? `<b>${esc(b.n)}</b>　直す前は ${n0(b.q.pre)}。今日の直しを 入れると？` : `<b>${esc(b.n)}</b>は、いくら？${b.q && lv === 2 ? '（数字は「資料」に）' : ''}`;
  await fill({ lead: '客が知りたい数字を、決算書に書く', note: '決算整理前残高試算表と決算整理事項をもとに、貸借対照表と損益計算書を完成させる。', bl, tb: [] }, lv, { all: 1, lab, say: !all ? b => ASKW[b.n] || ['kid', `「${b.n}は いくら？」`] : null, onMiss: () => miss++, after: b => `<b>${esc(b.n)} ${n0(b.ans)}</b> ${b.q ? `${n0(b.q.pre)}\u00a0${b.q.ad.map(sg).join('\u00a0')}` : esc(b.why)}${b.q && all && b.tip ? `<br>${esc(b.tip.replace(/^資料の \d+番。/, ''))}` : ''}`, tabs: [{ n: '決算書', tb: [{ html: bsH(f, 0, bl) }] }, { n: '資料', tb: [all ? { html: `<div class="tb"><h3>決算整理事項</h3><ol class="mm">${g.memo.map(z => `<li>${esc(z)}</li>`).join('')}</ol></div>` } : { h: '今日の直し', head: ['借方', '金額', '貸方', '金額'], rows: jr }, { h: '直す前の数字（決算整理前残高試算表）', head: ['借方', '科目', '貸方'], rows: preRows, m2: 1 }] }] }); if (all && run(g)) TEN.note(SV, 3, 'now', Math.max(0, 1 - miss / bl.length), NOW(), .5); return miss;
}
/* 直しを n 個えらぶ。数え方は本番と同じで、売上原価は1個。まず毎回出る物、つぎに ほかの直し。1〜3個は「まだ帳簿に書いていない取引」で、足りない日はそれで うめる */
const LATE = ['kariFix', 'kariDone', 'kariOver', 'shortWhy', 'collectBank', 'credBuy', 'recover', 'payAP', 'utility'], CORE = ['cogs1', 'dep', 'depMon', 'allow', 'taxEnd', 'corpEnd'];
const CLASH = [/^(dep|depMon|declining)$/, /^allow/, /^end(Short|Over)$/, /^pl(Net|Loss)$/, /^kari(Done|Over)$/], clash2 = (a, b) => CLASH.some(r => r.test(a) && r.test(b)), memoN = ids => ids.filter(i => EVM[i] && (!EVM[i].off || i === 'overEnd') && i !== 'cogs2').length;
function memoPick(list, n, ok, z = 0) {
  const has = list.filter(i => !EVM[i].off), can = i => EVM[i] && ok(EVM[i]), mm = [], put = i => { if (mm.includes(i) || [...mm, ...has].some(q => q === i || clash2(q, i))) return 0; mm.push(i); if (i === 'cogs1') mm.push('cogs2'); return 1; }, tot = () => memoN([...has, ...mm]);
  const cl = R.sh([...EV.filter(e => e.close && !e.off && e.id !== 'cogs2' && ok(e)).map(e => e.id), ...(can('overEnd') && !list.includes('overEnd') ? ['overEnd'] : [])]), lt = R.sh(LATE.filter(i => can(i) && !(has.includes('allow') && /^(collectBank|kariFix)$/.test(i)) && !(i === 'shortWhy' && z < 0)));
  if (z) { const i = z > 0 ? 'endShort' : 'endOver'; if (can(i)) put(i); } const nl = Math.min(lt.length, R.i(1, 3)); for (const i of R.sh(CORE.filter(i => cl.includes(i)))) if (tot() < n) put(i); for (const i of cl) if (tot() < n - nl) put(i);
  for (const i of lt) if (tot() < n && !(i === 'shortWhy' && [...mm, ...has].includes('endOver'))) put(i); for (const i of cl) if (tot() < n) put(i); return mm;
}
/* 直しの文だけを作る（仕訳は見せない）。数字は帳簿に入れておく。まだ書いていない取引 → 決算の直し の順 */
function memoOf(ids) {
  const g = G, sh = x => x.replace(/^決算にあたり、?(調べたところ、)?/, '').replace(/^決算日になっても、/, ''), late = x => /判明した。$/.test(x) ? x : x.replace(/([ただ])。$/, '$1が、この取引がまだ記帳されていない。'); g.memo = (g.memoX || []).map(sh); g.memoW = g.memoW || {}; let c1 = null;
  const add = (q, x, id) => { g.S.post(q, id); g.S.log[g.S.log.length - 1].adj = 1; if (x) g.memo.push(x); for (const [k] of [...q.d, ...q.c]) (g.memoW[k] = g.memoW[k] || []).push([g.memo.length, q.why]); };
  for (const id of [...LATE, 'overEnd', ...CORD.filter(i => i !== 'overEnd')].filter(i => ids.includes(i) && EVM[i])) { let q = null; for (let k = 0; k < 20 && !q; k++) q = EVM[id].make(g.S, R, g.u); if (!q) continue; if (id === 'overEnd') g.S.set('当座預金', -q.c[0][1]);
    if (id === 'cogs1') { c1 = q; continue; } if (id === 'cogs2') { const e = q.d[0][1]; g.memo.push(`期末商品棚卸高は${Y(e)}である。${c1 ? `期首の分は、残高試算表の繰越商品${Y(c1.d[0][1])}である。` : ''}売上原価は仕入勘定で計算する。`); if (c1) add(c1, '', 'cogs1'); add(q, '', id); continue; }
    add(q, LATE.includes(id) ? late(q.x) : sh(q.x), id); }
  return g.memo.length;
}

/* ───── 夜の決算書、全体の流れ ───── */
async function report(f0) {
  const g = G, u = g.u; let S = g.S, tiny = null; g.ev = null; g.phase = 'fs'; g.mode = 'les'; hush(); rule(false); why(''); S0.cust = null; let cat = 0; if (!SV.fl.n3) { SV.fl.n3 = 1; if (SV.fs > 0 && f0 == null) cat = 1; SV.fs = 0; }
  for (let rnd = 0; rnd < 3; rnd++) {
    let st = f0 == null ? SV.fs : f0, miss = 0; if (st < 2 && (g.rv || g.day > 3) && !tiny) { tiny = new Ledger({ 現金: R.i(30, 50) * u }); const a = R.i(6, 9) * u, b = R.i(3, 5) * u; for (const [v, w] of [[a, 1], [R.i(2, 3) * u, 0], [b, 1], [R.i(1, 2) * u, 0]]) tiny.post(w ? { d: [['現金', v]], c: [['売上', v]] } : { d: [['仕入', v]], c: [['現金', v]] }, w ? 'cashSale' : 'cashBuy'); } S = st < 2 && tiny ? tiny : g.S; g.Sf = S; g.veil = null; if (st < 2) { if (S.bal('仕入') < 2 * u) S.add0('仕入', 3 * u); if (S.bal('売上') < S.bal('仕入') + 3 * u) S.add0('売上', S.bal('仕入') + R.i(5, 12) * u - S.bal('売上')); if (st === 1) { if (S.bal('売掛金') <= 0) S.need('売掛金', R.i(3, 8) * u); if (S.bal('買掛金') <= 0) S.need('買掛金', R.i(2, 5) * u); if (S.bal('現金') < 10 * u) S.need('現金', 20 * u); const z = statement(S), t = z.li.find(o => o.n === '繰越利益剰余金').v - z.net; if (t < 5 * u) S.add0('繰越利益剰余金', R.i(8, 14) * u - t); } } else { if (st === 2) { S.need('借入金', R.i(8, 12) * 10 * u); S.need('売掛金', R.i(25, 40) * u); S.need('買掛金', R.i(30, 50) * u); if (S.bal('給料') < 5 * u) S.add0('給料', R.i(8, 15) * u); } if (st === 8 && !g.memo) memoOf(g.memoIds || []); tidy(S, u); for (const k of Object.keys(S.b)) if (ACC[k] && ACC[k].g === 'O' && Math.abs(S.b[k]) > 1e-9) S.add0(k, -S.bal(k)); { const z = statement(S), n = z.net; if (n < 5 * u) S.add0('売上', R.i(12, 30) * u - n); const k = statement(S), w = k.li.find(o => o.n === '繰越利益剰余金').v - k.net; if (st > 2 && w < 5 * u) S.add0('繰越利益剰余金', R.i(12, 20) * u - w); } if (st === 2 && S.bal('資本金') < 60 * u) S.add0('普通預金', 90 * u - S.bal('資本金')); if (st === 2) { const k = S.bal('当座預金'); if (k > 0) { S.add0('当座預金', -k); S.add0('普通預金', k); } } }
    if (st > 3 && !S.log.some(l => l.adj)) st = 3; for (let k = 0; k < 9; k++) { const z = statement(S), o = z.li.find(q => q.n === '繰越利益剰余金').v; if (![...rowsOf(z).map(q => q.v), o, z.net * 2].some(v => v === z.net || v === o && v !== z.li.find(q => q.n === '繰越利益剰余金').v)) break; S.add0('売上', u); } const f = g.fs = statement(S); foe('cal'); await ban(['もうかった？', '店の写真！', '写真か、日記か', '決算書を作れ！', '直しを入れろ！', '直しを入れろ！', '直しを入れろ！', '直しを入れろ！', '1枚まるごと！'][st], ['きょうの日記を作る', 'いま、何がある？', '客の行列が来た', '', '', '', '', '', '決算書を、自力で'][st]); if (!run(g)) return;
    if (st === 0) miss = await nPL(f); else if (st === 1) miss = await nBS(f); else if (st === 2) miss = await nTwo(f); else { const z = SV.zs || {}, nw = rowsOf(f).filter(c => (z[c.k] || 0) < 2).length, in3 = !SV.fl.nm; if (st === 3 || in3) { miss = await nName(f, 8, in3); SV.fl.nm = 1; if (!run(g)) return; } else { const w = st === 4 ? 0 : st === 5 ? 1 : st === 6 ? 2 : g.rv ? R.i(0, 2) : g.day % 3, two = [nAdj, nSpot][w]; g.veil = new Set(['NET', 'NET2']); for (const [a, tg] of [[f.as, 'A'], [f.li, 'L'], [f.ex, 'X'], [f.re, 'R']]) for (const o of a) if (o.src.some(z => z.adj.length)) g.veil.add(tg + o.n); miss = two ? await two(f) : nw ? await nName(f, 5, 0) : await nSpot(f); g.veil = null; if (!run(g)) return; hush(); why(''); } if (st === 3) { miss += await carry(f, 1); if (!run(g)) return; miss += await guest(qsOf(f, 2)); } else { if (st < 6) { miss += await nBox(f, st, st === 4 ? 2 : 3); if (!run(g)) return; miss += await carry(f, 1); if (!run(g)) return; } else { miss = await nFill(f, st); if (!run(g)) return; $('bub').hidden = true; why(''); foe('cal'); twoB(f, 1); rest(f, [], 3, 1); put('pl', f.net >= 0 ? 'l' : 'r', { n: f.net >= 0 ? '当期純利益' : '当期純損失', v: Math.abs(f.net), c: 'p', k: 'NET' }); await wait(350); if (!run(g)) return; fin(['king', 'alien', 'ninja', 'sumo', 'kid', 'mystery', 'bank', 'boss']); tipF(1.2); await wait(1500); if (!run(g)) return; } await guest(qsOf(f, 1)); } } if (!run(g)) return;
    learn('_fs', miss <= 1, 0, miss); if (f0 == null && (st < 4 ? miss <= 6 : miss <= 2)) { if (SV.fs < 8 && SV.fs === st) SV.fs++; g.fsUp = st; } g.memo = null; save(true);
    if (!cat || SV.fs !== st + 1 || SV.fs > 2) break; if (SV.fs === 2) { hush(); foe('cal'); say('cal', '写真と日記、2枚そろった！ <b>客の行列</b>が来てるけど、つづけて やる？'); nosheet(); const a = await new Promise(r => chips('', ['つづけて やる', '今日は しめる'], null, 0, r)); hand('', []); if (!run(g)) return; if (a !== 'つづけて やる') break; }
  }
  nosheet(); hush(); why(''); hand('', []); bye(1); addTip(base(g.day) * perks() * 1.5 * (pk('reno') ? 2 : 1), STAGE.W / 2, STAGE.ground - 190, 1); STAGE.pop('店じまい！', STAGE.W / 2, STAGE.ground - 140, { size: 34, life: 1.3 }); hud(); await wait(900); S0.hidePlank = false; S0.boss = null; S0.wait = []; save(true);
}
