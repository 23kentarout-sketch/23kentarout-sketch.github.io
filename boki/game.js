/* ゲームの流れ。1日＝客（新しい取引と、前にやった取引）→ 夜（店じまいと決算書、または税の鬼と帳簿）→ 家賃 → 成長の結果。
   日は進んだら もどらない。家賃に足りない日は、その日をもう1回 */
const $ = i => document.getElementById(i);
const el = (h, t, c) => { const e = document.createElement(h); if (t != null) e.textContent = t; if (c) e.className = c; return e; };
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const jp = n => { n = Math.round(n); if (n < 1e5) return n.toLocaleString('ja-JP'); for (const [k, u] of [[1e12, '兆'], [1e8, '億'], [1e4, '万']]) if (n >= k) { const v = n / k; return (v >= 100 ? Math.floor(v).toLocaleString('ja-JP') : (Math.floor(v * 10) / 10)) + u; } };
const wait = ms => new Promise(r => setTimeout(r, ms * (window.__fast || 1)));
const NOW = () => Date.now() + (window.__skip || 0);
/* iPhoneのアイコンから開いた時: 画面の高さが時計の帯の分だけ短く伝わる（下に帯があまる）のと、帯のすぐ下がぼやけるのをよける */
const fit = () => { const D = document.documentElement, b = el('i'); b.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top)'; document.body.append(b); const s = parseFloat(getComputedStyle(b).paddingTop) || 0; b.remove(); const a = navigator.standalone === true && s > 0, f = innerHeight > innerWidth ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height), d = f - innerHeight, h = a && d > 0 && d <= s + 2 ? f : 0; window.VH = h; D.style.setProperty('--H', h ? h + 'px' : '100%'); if (a) D.style.setProperty('--top', s + 37 + 'px'); else D.style.removeProperty('--top'); };

/* ───── 保存。m=取引ごと、a=知ってる科目、done=終わった日 ───── */
const KEY = 'buttobi2';
const blank = () => ({ v: 2, m: {}, a: {}, done: [], pk: {}, fs: 0, fail: 0, rk: 0, plays: 0, tut: 0, when: 'old', fl: {}, cur: '', dl: 0, bonus: 0, gd: 0, app: 0, exam: '2027-02-17', mute: false, upd: 0 });
let SV = blank();
const load = o => { if (o && o.v === 2 && o.m && Array.isArray(o.done)) { SV = Object.assign(blank(), o); return true; } };
try { load(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { }
/* 記録: 1人さばくごとに、スマホと Claude のアカウントの両方へ */
let cloud = null, cBusy = 0, cDirty = 0, cT = 0, cState = '';
const push = now => { if (!cloud) return; if (cBusy || !now && Date.now() - cT < 4000) { if (!cDirty) { cDirty = 1; setTimeout(() => { cDirty = 0; push(); }, 4200); } return; } cBusy = 1; cT = Date.now(); cloud.set(JSON.parse(JSON.stringify(SV))).then(() => { cState = 'ok'; }, () => { cState = 'ng'; }).then(() => { cBusy = 0; }); };
const save = now => { SV.upd = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch (e) { } push(now); };
const better = o => o && o.v === 2 && Array.isArray(o.done) && (o.done.length > SV.done.length || o.done.length === SV.done.length && o.plays > SV.plays);
/* 外のページの時: アドレスに付いた記録と、Google から戻った時 */
const GT = window.GATE || {}, OUT = !!GT.on, GREADY = 1; let gmsg = '';
const local = () => { try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch (e) { } };
async function sendG() { await GT.write(SV); SV.gd = Date.now(); local(); }
const autoG = () => { if (OUT && GT.live()) sendG().catch(() => { }); };
async function outBoot() {
  if (GT.k) { try { const o = await GT.dec(GT.k); if (better(o)) { load(o); local(); } } catch (e) { } GT.clean(); } const c = GT.take();
  if (c) { if (c.err) gmsg = c.err; else { waitBox(() => { }, '記録をGoogleに残しています…'); try { const o = await GT.read(); if (better(o)) { load(o); local(); gmsg = 'Googleに残してあった続きを、読みこみました'; } else gmsg = '記録をGoogleに残しました'; await sendG(); } catch (e) { gmsg = String(e && e.message || e); } } }
}
async function boot() {
  const fresh = () => SV.done.length || SV.cur || gmsg ? home() : start(); if (OUT) { await outBoot(); return fresh(); } if (!window.claude || !claude.use) return fresh(); let on = 0; waitBox(() => { on = 1; fresh(); });
  try { const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); const id = db && user && await user.id(); if (id) { const d = db.doc(`data/users/${id}/save`); for (let i = 0; i < 8 && !cloud; i++) { try { const q = await d.get(), o = q.exists ? JSON.parse(JSON.stringify(q.data())) : null; if (q.exists || !(q.metadata && q.metadata.fromCache)) { cloud = d; cState = 'ok'; if (better(o)) { load(o); try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch (e) { } if (on) { on = 0; } } else if (SV.plays) save(true); } } catch (e) { } if (!cloud) await new Promise(r => setTimeout(r, 1500 + i * 1500)); } } } catch (e) { }
  if (!on) { on = 1; fresh(); }
}

const M = id => SV.m[id] || (SV.m[id] = { lv: 0, n: 0, ok: 0, miss: 0, last: 0, due: 0 });
const lvOf = id => (SV.m[id] || { lv: 0 }).lv;
const seen = id => !!(SV.m[id] && SV.m[id].n);
const allow = e => !e.when || e.when === SV.when;
const GAP = [0, 10e3, 45e3, 4 * 6e4, 20 * 36e5, 3 * 864e5];
/* clean=まちがいもヒントも無し。自力で解いた時だけ上がる */
function learn(id, clean, sec = 0, bad = 0) {
  const m = M(id), t = NOW(), was = m.lv; m.n++; SV.plays++; sec = Math.round(sec * 10) / 10; if (!m.f) m.f = [sec, bad];
  if (clean) { m.ok++; if (sec && (!m.b || sec < m.b)) m.b = sec; if (was < 3 || t >= m.due - 3000) m.lv = Math.min(5, was + 1); } else { m.miss++; if (was >= 3) m.lv = was - 1; else if (was === 2 && bad > 1) m.lv = 1; }
  m.last = t; m.due = clean ? t + GAP[m.lv] : t; m.w = clean ? Math.max(0, (m.w || 0) - 1) : 2; if (G) { const u = G.up.get(id) || { from: was, f: m.n === 1 }; u.to = m.lv; if (clean) u.sec = sec; if (!clean) u.bad = (u.bad || 0) + bad; G.up.set(id, u); } return m.lv - was;
}
const selfN = () => EV.filter(e => allow(e) && lvOf(e.id) >= 3).length, realN = () => EV.filter(e => allow(e) && lvOf(e.id) >= 4).length, total = () => EV.filter(allow).length;
const rankOf = n => { let r = 0; RANKS.forEach((z, i) => { if (n >= z[0]) r = i; }); return r; };

/* ───── 変な客のひとこと（取引の中身は変えない） ───── */
const FLAV = {
  cashSale: [['alien', '宇宙人が地球の味にハマった。'], ['sumo', '力士がおやつを買いに来た。'], ['king', '王様がおしのびで来た。'], ['ninja', '気づいたら忍者がレジにいた。'], ['ghost', 'おばけも甘い物は別腹らしい。']],
  credSale: [['king', '「余にツケてくれ」と王様。'], ['alien', '宇宙人「カネ、ツギノ満月」。'], ['boss', 'ペンギン社長が大人買い。'], ['sumo', '力士が部屋のみんなの分を買いに来た。']],
  mixSale: [['alien', '宇宙人のサイフが小さい。'], ['ninja', '忍者が手裏剣ではらおうとした。'], ['king', '王様、小銭しか持ってない。']],
  collect: [['ninja', '忍者は約束を守る。'], ['king', '王様がツケをはらいに来た。'], ['sumo', '力士が場所で勝ったらしい。']],
  collectBank: [['alien', '宇宙から着金。']], cashBuy: [['sumo', '力士が荷物をかついで来た。']], credBuy: [['alien', 'UFOで仕入れがとどいた。']],
  repair: [['sumo', '力士がぶつかった。'], ['alien', 'UFOが店につっこんだ。']], repairMix: [['sumo', '力士が店の柱で練習した。']],
  badThis: [['ghost', 'お客がおばけになってしまった。']], badLast: [['ghost', '「うらめしや〜」']], badBoth: [['ghost', '夜逃げしたまま、おばけになった。']], recover: [['ghost', 'おばけが律儀に化けて出た。']],
  cashShort: [['mystery', 'タヌキが帰ったあと、']], cashOver: [['mystery', 'タヌキが恩返しに来たあと、']], shortWhy: [['mystery', 'タヌキは無実だった。']], endShort: [['mystery', 'やっぱりタヌキか？']],
  kariIn: [['alien', '宇宙から電波がとどいた。']], kariFix: [['ninja', '忍者がこっそり調べてくれた。']], voucher: [['owner', '商店街のくじで当てたらしい。'], ['ninja', '巻物かと思ったら商品券。']],
  preget: [['king', '王様が城のパーティーに予約。'], ['alien', '宇宙人が星に持って帰りたいらしい。']], usePreget: [['king', '城のパーティーの日。']], card: [['alien', '宇宙人、カードは持ってた。'], ['king', '王様のカードは黄金。'], ['ninja', '忍者がカードを投げてきた。']],
  salary: [['staff', '柴犬のバイト、給料日。']], salary0: [['staff', '柴犬のバイト、しっぽがとまらない。']], kariOut: [['ninja', '忍者の社員が忍びの旅へ。']], kariDone: [['ninja', '忍者の社員、音もなく帰る。']], kariOver: [['sumo', '力士の社員、ちゃんこを食べすぎた。']],
  lendBoss: [['boss', 'ペンギン社長「ちょっと貸して」。']], lend: [['boss', 'となりのペンギンがこまってる。']], propTax: [['tax', '税の鬼がドアをたたいた。']], corpMid: [['tax', '税の鬼「半分だけ先に」。']], corpPay: [['tax', '税の鬼「のこりもな」。']], taxPay: [['tax', '税の鬼が笑ってる。']],
  rentPay: [['owner', '大家のばあちゃんが来た。']], stock: [['boss', 'ペンギンたちが株をほしがってる。']], dividend: [['boss', 'ペンギンが会議室にぎっしり。']], commIn: [['alien', '宇宙人に友だちを紹介した。']], retSale: [['alien', '「コレ、オモチャジャナイ」と宇宙人。'], ['kid', 'ママにおこられたらしい。']], freightOut: [['alien', '火星まで送る。']],
  docSale: [['sumo', '相撲部屋がまるごと来た。']], stamps: [['ghost', 'あの世にも手紙を出す。']], tatekae: [['sumo', '力士の社員が現金をわすれた。']], sellGain: [['alien', '宇宙人が古い備品に感動した。']], sellLoss: [['mystery', 'タヌキに値切られた。']], sellLand: [['alien', '宇宙人が着陸場をほしがった。']]
};
const MOD = { alien: 'wind', ninja: 'smoke' };
const SHOUT = ['ぶっとび！', 'まいど！', 'アレ〜', 'また来るね〜', 'ひゃっほー', 'さらば！', 'ごちそうさま〜'];
const PRAISE = ['いいね！', 'やばい', '天才', '止まらん', '神', '店長！', 'キテる'];

/* ───── 朝の札（経営）。えらんだら、ずっと効く ───── */
const DEAL = [
  { id: 'gacha', ev: 'equip', n: 'ガチャ機を買う', e: '5人に1人、おひねり×3', d: (g) => { ART.jar(0, -6, [RED, YEL, TEA]); }, max: 1 },
  { id: 'ad', ev: 'ad', n: 'チラシをまく', e: '1日の客が2人ふえる', d: 'kid', max: 2 },
  { id: 'tab', ev: 'credSale', n: 'ツケ払いOKにする', e: '売掛金、買掛金の客はおひねり×2', d: 'king', max: 1 },
  { id: 'cardok', ev: 'card', n: 'カード払いOKにする', e: 'おひねり×1.3', d: 'alien', max: 3 },
  { id: 'ins', ev: 'insPay', n: '保険に入る', e: '1日1回、まちがえても客が帰らない', d: 'owner', max: 2 },
  { id: 'loan', ev: 'borrow', n: '銀行から借りる', e: '明日だけ、家賃の4割のおひねりつき', d: 'bank', max: 99 },
  { id: 'stk', ev: 'stock', n: '株を出す', e: 'コンボののびが2倍', d: 'boss', max: 1 },
  { id: 'car', ev: 'car', n: '配達の車を買う', e: '1日2回、まちがえてもコンボが切れない', d: 'truck', max: 1 },
  { id: 'land', ev: 'land', n: '土地を買う', e: '店が広がる。おひねり×1.5', d: g => { ART.SHOP[1](1); }, sc: .42, max: 2 },
  { id: 'dog', ev: 'salary0', n: 'バイトをやとう', e: '1日2回、ヒントを使ってもおひねりがへらない', d: 'staff', max: 1 },
  { id: 'book', ev: 'preget', n: '予約をうけつける', e: 'フィーバーに早く入れる', d: 'ninja', max: 2 },
  { id: 'reno', ev: 'repairMix', n: '店をなおす', e: '夜のおひねりが2倍', d: 'sumo', max: 1 }];

/* ───── 状態 ───── */
const S0 = STAGE.st; let R = rnd(Date.now() % 1e9), G = null, last = 0, paused = false;
const LV = [1, 1.2, 1.4, 1.7, 2, 2.2], pk = id => SV.pk[id] || 0;
const base = d => 100 * Math.pow(1.28, d - 1), unit = d => d <= 3 ? 100 : d <= 8 ? 1000 : d <= 14 ? 10000 : 100000;
const perks = () => Math.pow(1.3, pk('cardok')) * Math.pow(1.5, pk('land'));
const nice = v => { const p = Math.pow(10, Math.max(1, Math.floor(Math.log10(v)) - 1)); return Math.round(v / p) * p; };
/* 家賃: 客の半分くらいを自力で解ければ とどく。同じ日をやり直すたびに、大家がまけてくれる */
const rentOf = (d, N) => { let s = 0; for (let i = 0; i < N; i++) s += 1 + Math.min(20, i * .7) * .12; return nice(s * base(d) * 1.3 * .52 * (d < 20 ? clamp(1 + (d - 4) * .26, 1, 2.2) : 2.4) * Math.pow(perks(), .75) * Math.pow(.8, Math.min(4, SV.fail))); };
const cmul = () => 1 + Math.min(20, G.combo) * .12 * (pk('stk') ? 2 : 1);
const why = (h, bad, ms) => { const w = $('why'); clearTimeout(why.t); if (!h) { w.className = ''; return; } w.innerHTML = h; w.className = 'on' + (bad ? ' bad' : ''); if (ms) why.t = setTimeout(() => w.className = '', ms); };
const ban = (a, b) => { const e = $('ban'); e.className = ''; e.style.fontSize = a.length > 7 ? Math.min(50, 350 / a.length) + 'px' : ''; e.innerHTML = `<div>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</div>`; void e.offsetWidth; e.className = 'on'; return wait(850); };
const layout = () => { const r = $('hand').getBoundingClientRect(), s = $('rule').hidden ? 34 : 44; STAGE.ground = Math.round(r.top - s); };
const hand = (cls, kids = []) => { const h = $('hand'); h.className = cls; h.replaceChildren(...kids); layout(); };
const STK = [1, 3, 6], stars = () => STK.filter(k => G.tip >= G.rent * k).length, STS = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const hud = () => { if (G.rv) { $('day').textContent = '復習'; $('goal').className = ''; $('gfill').style.width = clamp(G.cnt / G.N, 0, 1) * 100 + '%'; $('gtext').innerHTML = `<span>${jp(G.show)}</span><small>／ のこり ${Math.max(0, G.N - G.cnt)}</small>`; return; } $('day').textContent = `${G.day}日目`; const r = G.rent, n = stars(), lo = n ? r * STK[n - 1] : 0, hi = r * (STK[n] || 6); $('gfill').style.width = (n > 2 ? 1 : clamp((G.tip - lo) / (hi - lo), 0, 1)) * 100 + '%'; $('goal').className = n ? 'ok s' + n : ''; $('gtext').innerHTML = `<span>${jp(G.show)}</span><small>${n > 2 ? '★★★' : n ? `${'★'.repeat(n + 1)}まで ${jp(hi)}` : `／ 家賃 ${jp(r)}`}</small>`; };
const addTip = (v, x, y, big) => { v = Math.round(v / 10) * 10; const was = stars(); G.tip += v; STAGE.pop('+' + jp(v), x, y, { size: big ? 40 : 27, col: big ? '#fff' : YEL, vy: -80, life: big ? 1.3 : .95 }); const n = stars(); if (n > was) { SND.luck(); STAGE.pop(n > 1 ? `★${n}つ！` : '家賃クリア！', STAGE.W / 2, 150, { size: 34, col: PNK, life: 1.4, vy: -20 }); STAGE.burst(STAGE.W / 2, 60, 14 + n * 12, { k: 'star', v: 380 }); } };
const star = (s, big) => { STAGE.pop(s, STAGE.W / 2, STAGE.ground - 250, { size: big ? 34 : 25, col: big ? PNK : TEA, life: big ? 1.7 : 1.2, vy: -18 }); STAGE.burst(STAGE.W / 2, STAGE.ground - 240, big ? 26 : 10, { k: 'star', v: big ? 400 : 260 }); if (big) SND.luck(); };
const run = g => G === g;

/* ───── 紙しばい: 紙を1枚見せて、ボタンか答えを待つ ───── */
const sheet = (h, body, cls = '') => { for (const p of S0.pops) p.t = Math.max(p.t, p.life * .8); S0.bon = []; const p = $('paper'); p.hidden = false; p.className = cls; p.innerHTML = `${h ? `<h2>${h}</h2>` : ''}<div id="pbody"><div class="les">${body}</div></div>`; layout(); return p.querySelector('.les'); };
const nosheet = () => { $('paper').hidden = true; };
const tap = (label = 'つぎへ') => new Promise(r => { const b = el('button', label, 'big nx'); b.onclick = () => { if (paused || b.disabled) return; b.disabled = true; SND.init(); SND.key(); hand('', []); r(); }; hand('nx', [b]); });
/* 説明を読んだら、画面のどこでもタップで次へ */
const anyTap = () => new Promise(r => { const g = G, w = $('why'); w.classList.add('tp'); setTimeout(() => { if (G !== g) return; g.skip = () => { g.skip = null; w.classList.remove('tp'); why(''); r(); }; }, 350 * (window.__fast || 1)); });
/* 問い。まちがえたら考え直し、2回目で答えとわけ */
const quiz = (Q, box, next = 'つぎへ') => new Promise(r => {
  let bad = 0; G.cans = Q.a[0]; why('');
  chips('', R.sh(Q.a), Q.a[0], () => { SND.pick(); SND.buzz(12); const ok = el('p', null, 'ok'); ok.innerHTML = `<b>${bad ? 'こたえは' : 'せいかい！'} ${esc(Q.a[0])}</b>${esc(Q.w)}`; box.append(ok); const pb = $('pbody'); pb.scrollTop = pb.scrollHeight; if (!bad) addTip(base(G.day) * .25, STAGE.W * .8, 120); hud(); tap(next).then(() => r(bad)); }, () => { bad++; SND.miss(); SND.buzz([30, 40]); why(bad > 1 ? `こたえは「${esc(Q.a[0])}」。${esc(Q.w)}` : 'おしい。もう1回、考えてみて', 1); });
});
async function pages(ps, end) { const g = G; let bad = 0; for (let i = 0; i < ps.length; i++) { const p = ps[i], b = sheet(p.t || ps[0].t || '', `${p.v || ''}${p.h ? `<p>${p.h}</p>` : ''}${p.q ? `<p class="q">${esc(p.q.q)}</p>` : ''}`); if (p.q) bad += await quiz(p.q, b, i === ps.length - 1 && end || 'つぎへ'); else await tap(i === ps.length - 1 && end || 'つぎへ'); if (!run(g)) return bad; } return bad; }

/* ───── 左右のルール ───── */
const RULE = `<div class="house"><div class="l"><h4>左が家</h4><p><b>資産</b>持ってる物</p><p><b>費用</b>使ったお金</p></div><div class="r"><h4>右が家</h4><p><b>負債</b>返す約束</p><p><b>純資産</b>元手</p><p><b>収益</b>かせいだお金</p></div></div><p class="c">ふえたら <b>自分の家</b>へ　へったら <b>反対</b>へ</p>`;
async function ruleLesson() {
  const g = G; g.mode = 'les'; $('bub').hidden = true; S0.cust = null; await pages([{ t: 'ルールは、これだけ', h: '札には<b>「家」</b>がある。' + RULE }], '練習する'); if (!run(g)) return;
  /* 札と動きを見て、左右を決める。とちゅうからルールをかくす */
  const Q = [['現金', 1], ['売上', 1], ['借入金', 1], ['現金', 0], ['給料', 1], ['借入金', 0]].map(([n, inc]) => ({ n, inc })); let done = 0, hid = 0; sheet('左か右へ、はじく', RULE);
  while (Q.length) { const q = Q.shift(), a = ACC[q.n], up = HOME[a.g], s = q.inc ? up : up === 'd' ? 'c' : 'd', flow = a.g === 'R' || a.g === 'X'; if (done >= 4 && !hid) { hid = 1; sheet('ルールをかくすよ', `<p class="c">のこり ${Q.length + 1}枚。おぼえてる？</p>`); } const c = cardEl(q.n, 0); c.append(el('small', GN[a.g] + '', 'tg'), el('span', flow ? 'が出た' : q.inc ? 'がふえた' : 'がへった', q.inc ? 'up' : ''));
    const ok = await new Promise(r => { g.mode = 'drill'; g.fc = { n: q.n, s, r }; hand('one', [c]); }); if (!run(g)) return; g.mode = 'les';
    if (ok) { done++; SND.land(done); SND.boom(done % 7); SND.buzz(14); STAGE.burst(STAGE.W / 2, 140, 10, { k: 'candy', v: 300 }); why(''); await wait(120); } else { SND.miss(); S0.shake = .8; why(`${esc(q.n)}は${GN[a.g]}。家は${up === 'd' ? '左' : '右'}。${flow ? 'だからそのまま家へ' : q.inc ? 'ふえたから、家へ' : 'へったから、反対へ'}`, 1); Q.splice(Math.min(2, Q.length), 0, q); await anyTap(); } if (!run(g)) return; }
  nosheet(); hand('', []); for (const k of ['現金', '売上', '借入金', '給料']) SV.a[k] = SV.a[k] || 0; SV.tut = 1; save(); star('ルール、おぼえた！', 1); await wait(1500);
}
/* 新しい科目の札。意味を読んで、仲間を当てる */
const GB = [['A', '資産', '持ってる物'], ['X', '費用', '使ったお金'], ['L', '負債', '返す約束'], ['Q', '純資産', '元手、たまり'], ['R', '収益', 'かせぎ']];
async function accCard(n) {
  const g = G, a = ACC[n], ask = 'AXLQR'.includes(a.g); g.mode = 'les'; const box = sheet('新しい札', `<div class="acc"><b>${esc(n)}</b><em></em></div><p class="c">${esc(a.d)}</p>${ask ? '<p class="q">どの仲間？</p>' : ''}`); let bad = 0; SND.pick();
  if (ask) await new Promise(r => { g.grp = a.g; const bs = GB.map(([k, t, s]) => { const b = el('button', null, 'zone g' + k + ('LQR'.includes(k) ? ' c' : '')); b.append(t, el('small', s)); b.dataset.g = k; b.onclick = () => { if (paused || b.disabled) return; if (k === a.g) { hand('', []); why(''); r(); } else { bad++; b.disabled = true; b.classList.add('no'); SND.miss(); SND.buzz([30, 40]); why(bad > 1 ? `${GN[a.g]}。${esc(ACCW[n])}` : `${t}は「${GW[k]}」。ちょっとちがう`, 1); } }; return b; }); hand('grp', bs); }); if (!run(g)) return;
  const e = box.querySelector('em'); e.textContent = ask ? GN[a.g] : a.g === 'K' ? '資産のマイナス' : '仮の置き場'; e.className = 'on g' + a.g; SND.land(4); SND.boom(3); SND.buzz(20); if (ask && !bad) addTip(base(g.day) * .25, STAGE.W * .8, 120); hud(); const q = box.querySelector('.q'); if (q) q.remove(); const p = el('p', null, 'ok'); p.innerHTML = `${esc(ACCW[n])}${ask ? `<br><b>家は${HOME[a.g] === 'd' ? '左' : '右'}</b>` : ''}`; box.append(p); { const pb = $('pbody'); pb.scrollTop = pb.scrollHeight; } g.cards++; SV.a[n] = 0; await tap('札をもらう');
}

/* ───── 客をえらぶ ───── */
function pick() {
  const g = G, t = NOW(), left = g.N - g.cnt, fresh = g.nw.filter(id => !seen(id)), rv = g.rev.find(r => r.at <= g.cnt), pool0 = EV.filter(e => !e.close && allow(e) && seen(e.id)), lastId = g.recent[g.recent.length - 1];
  if (fresh.length && (!pool0.length || g.cnt - g.newAt >= 2 && !(rv && g.cnt - g.newAt < 3) || left <= fresh.length)) return { e: EVM[fresh[0]] };
  if (rv) { g.rev.splice(g.rev.indexOf(rv), 1); return { e: EVM[rv.id], rev: 1 }; }
  const rc = g.recent.slice(-Math.min(3, Math.floor(pool0.length / 2))), pool = pool0.filter(e => !rc.includes(e.id) && e.id !== lastId); if (!pool.length) return { e: fresh.length ? EVM[fresh[0]] : pool0[0] || EVM.cashSale };
  const w = pool.map(e => { const m = M(e.id), late = t >= m.due, td = g.pack.n.includes(e.id); return (td && m.lv < 3 ? 9 : late ? 5 : .5) * (6 - m.lv) * (1 + m.miss / Math.max(1, m.n) * 2); }); let s = w.reduce((a, b) => a + b, 0) * R(); for (let i = 0; i < pool.length; i++) { s -= w[i]; if (s <= 0) return { e: pool[i] }; } return { e: pool[pool.length - 1] };
}
const hl = s => esc(s).replace(/¥[\d,]+/g, m => `<em>${m}</em>`);
const fillAlt = (ans, alt, u = 0) => { const s = new Set(); for (const v of alt || []) if (v > 0 && v % 1 === 0 && v !== ans) s.add(v); const st = Math.max(1, u || Math.pow(10, Math.floor(Math.log10(ans || 10)) - 1)); for (let k = 1; s.size < 3; k++) { if (ans + k * st !== ans) s.add(ans + k * st); if (s.size < 3 && ans - k * st > 0) s.add(ans - k * st); } return [...s].slice(0, 3); };

/* ───── 1人の客 ───── */
async function serve(o) {
  const g = G, { e } = o, lv = M(e.id).lv, nw = !seen(e.id) && !o.again; let q = null; for (let k = 0; k < 20 && !q; k++) q = e.make(g.S, R, g.u); if (!q) { g.cnt++; return after(); }
  const x = lv >= 3, fl = !o.deal && FLAV[e.id] && R() < (nw ? 1 : .6) ? R.p(FLAV[e.id]) : null, who = fl ? fl[0] : e.w, gold = !nw && !o.again && lv >= 2 && R() < .09, mod = lv >= 2 && fl && MOD[who] ? MOD[who] : '';
  const all = [...q.d.map(a => ({ n: a[0], v: a[1], s: 'd' })), ...q.c.map(a => ({ n: a[0], v: a[1], s: 'c' }))], need = all.map(a => a.n);
  /* 自分で打つ金額。慣れるほどふえて、最後は本番のネット試験と同じで全部打つ */
  let asks = []; const txt = q.x + (q.doc ? JSON.stringify(q.doc) : ''); if (lv >= 2 && q.ask) asks = [q.ask]; if (lv >= 4) for (const a of all) if (!txt.includes(Y(a.v)) && !asks.some(k => all.find(z => z.n === k).v === a.v)) asks.push(a.n); if (lv >= 4) for (const a of all) if (asks.length < (lv >= 5 ? 9 : 1) && !asks.some(k => all.find(z => z.n === k).v === a.v)) asks.push(a.n);
  /* まちがいの札。はじめは知ってる科目だけ、慣れたら まぎらわしい科目 */
  const okc = b => !need.includes(b) && ACC[b].g !== 'O' && !ACC[b].old && !TWINS.some(t => t.includes(b) && t.some(z => need.includes(z))) && !/手形|除却|売上原価$|^商品$|銀行$/.test(b), kn = b => SV.a[b] != null, bad = R.sh(q.bad), nMax = o.guide ? need.length : lv === 0 && need.length <= 3 ? 4 : Math.max(6, need.length + 1), cards = need.slice();
  for (const L of lv < 2 ? [bad.filter(kn), R.sh(Object.keys(SV.a)).filter(b => okc(b)), bad] : [bad, R.sh(Object.keys(SV.a)).filter(b => okc(b)), R.sh(Object.keys(ACC)).filter(b => okc(b))]) for (const b of L) if (cards.length < nMax && !cards.includes(b) && ACC[b]) cards.push(b);
  const par = lv <= 1 ? 8 + (all.length - 2) * 2 : lv === 2 ? 8 + (all.length - 2) * 2 + asks.length * 3 : 6 + q.x.length * .1 + (all.length - 2) * 2 + asks.length * 6.5 + (q.doc ? 5 : 0);
  const v = g.ev = { ...o, q, e, lv, nw, x, who, gold, mod, all, asks, asked: 0, par, t: 0, miss: 0, hints: 0, max: o.guide ? 99 : all.length > 3 ? 3 : 2, cards, left: all.length, alt: q.alt }; g.mode = 'les'; nosheet(); why(''); hand('', []);
  if (!S0.cust || S0.cust.out) STAGE.newCust(who); S0.cust.who = who; S0.cust.gold = gold; S0.cust.mood = 0; if (mod) S0.cust.mod = mod; S0.hidePlank = false;
  const b = $('bub'); b.hidden = true; void b.offsetWidth; b.hidden = false; b.className = (x ? 'x' : '') + (o.guide ? ' gd' : ''); const tag = $('tag'), tg = o.again ? '自力でもう1回' : o.rvq ? '復習' : o.deal ? '経営' : o.rev ? 'リベンジ ×2' : nw ? 'NEW' : gold ? '金の客 ×3' : x ? '本番の文' : ''; tag.hidden = !tg; tag.textContent = tg; tag.style.background = o.rev || o.again ? RED : nw ? PNK : gold ? '#c98a00' : '#3a3163'; pips(lv);
  $('txt').innerHTML = hl(x ? q.x : (fl ? fl[1] : '') + q.t); const D = $('doc'); D.replaceChildren(); if (q.doc) { const tb = el('table'), cp = el('caption', q.doc.h); tb.append(cp); for (const r of q.doc.r) { const tr = el('tr'); if (r[1] === '' && r[2] === '') { const a = el('td', r[0]); a.colSpan = 3; tr.append(a, el('td', r[3])); } else r.forEach(z => tr.append(el('td', z))); tb.append(tr); } D.append(tb); }
  if (x && !SV.fl.x) { SV.fl.x = 1; await ban('本番の文！', '試験と同じ書き方の客'); if (!run(g)) return; }
  if ((nw || o.les) && LES[e.id]) { await wait(650); if (!run(g)) return; await pages(LES[e.id], 'やってみる'); if (!run(g)) return; } else if (o.les) { await wait(650); if (!run(g)) return; await pages([{ t: 'この話に出てくる札', v: cardsH(need) }], 'やってみる'); if (!run(g)) return; }
  if (!o.guide) { const nn = need.filter(n => SV.a[n] == null); for (const n of nn) { if (!LES[e.id] || !nw) await wait(500); if (!run(g)) return; await accCard(n); if (!run(g)) return; } }
  nosheet(); g.mode = 'play'; v.t = 0; rule(); drawCards();
}
const pips = (lv, pop) => { $('pip').innerHTML = [1, 2, 3, 4, 5].map(i => `<i class="${i <= lv ? 'on' : ''}${pop && i === lv ? ' pop' : ''}"></i>`).join(''); };
/* ルールのふだ。慣れたら消える（ヒントで見られる） */
const novice = () => SV.tut && EV.filter(e => lvOf(e.id) >= 2).length < 6;
const rule = v => { $('rule').hidden = v === false || !(v || novice()); layout(); };
const cardEl = (n, i, o = {}) => { const c = el('button', null, 'card' + (n.length > 7 ? ' long' : '')); c.dataset.n = n; c.append(el('b', n)); if (o.g) { c.classList.add('g'); const s = el('small', null, 'g' + o.g); s.append(el('i', GN[o.g])); c.append(s); } c.style.animationDelay = i * 25 + 'ms'; c.setAttribute('aria-label', n + '。左の矢印キーで左、右で右'); return c; };
/* 仲間の名前は、その科目に慣れるまでだけ出す。ふえた・へった、左右は出さない */
function drawCards() { const v = G.ev, h = R.sh(v.cards); hand('cards' + (h.length <= 4 ? ' few' : '') + (v.mod ? ' ' + v.mod : '') + (G.theme === 'wind' && v.lv >= 1 ? ' wind' : ''), h.map((n, i) => cardEl(n, i, { g: v.lv <= 1 && (SV.a[n] || 0) < 3 ? ACC[n].g : '' }))); if (v.guide) ghost(); }
function ghost() { const old = $('ghost'); if (old) old.remove(); const v = G.ev; if (!v || G.mode !== 'play') return; const a = v.all.find(z => !z.done); if (!a) return; const c = [...document.querySelectorAll('.card')].find(z => z.dataset.n === a.n && !z.classList.contains('gone')); if (!c) return; const g = el('div'); g.id = 'ghost'; g.className = a.s === 'c' ? 'r' : ''; g.style.left = c.offsetLeft + c.offsetWidth / 2 - 22 + 'px'; g.style.top = c.offsetTop + c.offsetHeight / 2 - 8 + 'px'; $('hand').append(g); why(a.s === 'd' ? '<b>現金</b> がふえた。左へはじく' : '<b>売上</b> が出た。右へはじく'); }

/* ───── はじく ───── */
let drag = null;
const downH = ev => { const c = ev.target.closest && ev.target.closest('.card'); if (!c || c.classList.contains('gone') || drag || paused || !G || !['play', 'fever', 'drill'].includes(G.mode)) return; drag = { c, id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: performance.now(), dx: 0, vx: 0, lx: ev.clientX, lt: performance.now() }; try { c.setPointerCapture(ev.pointerId); } catch (e) { } c.style.animation = 'none'; c.style.zIndex = 5; SND.grab(); };
const moveH = ev => { S0.px = ev.clientX; S0.py = ev.clientY - 40; if (!drag || ev.pointerId !== drag.id) return; const t = performance.now(); drag.dx = ev.clientX - drag.x; drag.dy = ev.clientY - drag.y; drag.vx = (ev.clientX - drag.lx) / Math.max(4, t - drag.lt); drag.lx = ev.clientX; drag.lt = t; drag.c.style.transform = `translate(${drag.dx}px,${Math.min(20, drag.dy)}px) rotate(${drag.dx * .09}deg)`; };
const upH = ev => { if (!drag || ev.pointerId !== drag.id) return; const d = drag; drag = null; SND.init(); if (!SV.mute) SND.play(true); d.c.style.zIndex = ''; let s = null; if (Math.abs(d.dx) > 26 || Math.abs(d.vx) > .35 && Math.abs(d.dx) > 9) s = d.dx < 0 ? 'd' : 'c'; else if (Math.abs(d.dx) < 10 && Math.abs(d.dy || 0) < 14 && ev.type !== 'pointercancel') { const r = d.c.getBoundingClientRect(); s = ev.clientX < r.left + r.width / 2 ? 'd' : 'c'; } if (!s) { d.c.style.transition = 'transform .15s'; d.c.style.transform = ''; setTimeout(() => d.c.style.transition = '', 160); return; } fling(d.c, s); };
function fling(c, s) {
  if (G.mode === 'fever') return feverHit(c, s); if (G.mode === 'drill') { const f = G.fc; G.mode = 'les'; c.classList.add('gone'); SND.fling(); return f.r(f.s === s); } if (G.mode !== 'play' || c.classList.contains('gone')) return;
  const v = G.ev, n = c.dataset.n, r = c.getBoundingClientRect(), a = v.all.find(z => z.n === n && !z.done), ok = !!a && a.s === s; c.classList.add('gone'); c.style.transform = ''; SND.fling(); const gh = $('ghost'); if (gh) gh.remove();
  const hide = v.x || (a && v.asks.includes(n)), bk = STAGE.place(s, n, ok ? (hide ? (v.x && !v.asks.includes(n) ? null : '?') : a.v) : null, { x: r.left + r.width / 2, y: r.top + r.height / 2 }, ok);
  if (ok) { a.done = 1; v.left--; SV.a[n] = (SV.a[n] || 0) + 1; if (!v.left) G.mode = 'wait'; bk.on = () => { SND.land(G.combo + v.all.length - v.left); SND.buzz(12); S0.shake = Math.max(S0.shake, .22); if (v !== G.ev) return; if (!v.left) allIn(); else { why(''); if (v.guide) ghost(); } }; }
  else { if (v.miss + 1 >= v.max && !G.shield) G.mode = 'wait'; bk.on = () => missed(clue(n, a), v); setTimeout(() => { if (v !== G.ev) return; c.classList.remove('gone'); c.style.animation = ''; if (v.guide) ghost(); }, 420 * (window.__fast || 1)); }
}
/* まちがえた時は、答えじゃなくて考え方を言う */
const clue = (n, a) => { const A = ACC[n], g = A.g, h = HOME[g] === 'd' ? '左' : '右'; if (!a) return `${n}は「${A.d}」。この話に出てきた？`; if (g === 'O') return `${n}は、現金（相手）の反対側`; if (g === 'X' || g === 'R') return `${n}は${GN[g]}。家は${h}。出た？ それとも 取り消した？`; return `${n}は${GN[g]}。家は${h}。ふえた？ へった？`; };
const g2 = g => g.car > 0 && g.car--;
function missed(t, v) {
  SND.miss(); SND.buzz([30, 40, 60]); S0.shake = 1; S0.mood = 3; S0.moodT = 1.1; if (S0.cust) S0.cust.mood = 3; if (S0.boss) S0.boss.mood = 1; why(esc(t), 1); if (!v) return; if (G.shield > 0 && !v.guide) { G.shield--; STAGE.pop('保険がきいた！', STAGE.W / 2, STAGE.ground - 210, { size: 26, col: TEA }); if (G.mode === 'wait') G.mode = 'play'; return; }
  v.miss++; if (v.guide) return; if (G.combo > 1 && g2(G)) { STAGE.pop('車でセーフ！', STAGE.W / 2, STAGE.ground - 210, { size: 24, col: TEA }); if (v.miss >= v.max) lose(v); return; } if (G.combo >= 3) STAGE.pop('コンボ終了', STAGE.W / 2, STAGE.ground - 210, { size: 26, col: '#fff' }); G.combo = 0; SND.heat(0); S0.combo = 0; if (v.miss >= v.max) lose(v);
}
/* ヒント: 1回目は「何が動いたか」、2回目は答えを見て もう1回 */
function hint() {
  const g = G, v = g && g.ev; if (paused || !v || v.guide || !(g.mode === 'play' || g.mode === 'ask')) return; SND.key(); v.hints++; if (pk('dog') && v.hints === 1 && g.dog > 0) { g.dog--; v.free = 1; STAGE.pop('ワン！', STAGE.W * .8, STAGE.ground - 60, { size: 24 }); }
  if (v.hints === 1) { rule(true); if (g.mode === 'ask') why(esc(v.q.why)); else why('うごいたのは ' + v.all.map(z => `「${esc(ACC[z.n].d)}」`).join('と')); } else lose(v, 1);
}
/* 2回まちがえたら、客は帰る。わけを見て、同じ種類を自力でもう1回 */
const act = z => { const g = ACC[z.n].g, up = HOME[g] === z.s; return g === 'O' ? '相手の反対側' : g === 'X' || g === 'R' ? GN[g] + (up ? 'が出た' : 'をへらす') : `${g === 'K' ? '資産のマイナス' : GN[g]}が${up ? 'ふえた' : 'へった'}`; };
const ansH = v => `<div class="ans">${['d', 'c'].map(s => `<div class="${s === 'd' ? 'l' : 'r'}"><h4>${s === 'd' ? '左（借方）' : '右（貸方）'}</h4>${v.all.filter(z => z.s === s).map(z => `<p><b>${esc(z.n)}</b><u>${Y(z.v)}</u><small>${act(z)}</small></p>`).join('')}</div>`).join('')}</div><p class="ok">${esc(v.q.why)}</p>`;
async function lose(v, gave) {
  if (v.end) return; v.end = 1;
  const g = G; g.mode = 'wait'; const tries = (v.tries || 0) + 1; if (!gave) { await wait(700); if (!run(g)) return; } hand('', []); why(''); if (gave) { S0.blocks = []; S0.cust && (S0.cust.mood = 0); } else STAGE.leave(); learn(v.e.id, false, v.t, v.miss + v.hints); g.bads.set(v.e.id, v.q.why); if (!v.again) { g.cnt++; if (v.nw) g.newAt = g.cnt; } g.recent.push(v.e.id); save(); rule(false); await wait(gave ? 200 : 650); if (!run(g)) return;
  g.mode = 'les'; sheet(gave ? '答えを見よう' : '客が帰っちゃった。答えはこう', ansH(v)); await tap(tries >= 3 ? 'つぎへ' : '自力で、もう1回'); if (!run(g)) return; nosheet(); $('bub').hidden = true;
  if (tries >= 3) { g.rev.push({ id: v.e.id, at: g.cnt + 2 }); if (v.close && !v.e.off) post(v); return after(); } serve({ e: v.e, close: v.close, again: 1, tries });
}
const post = v => { if (v.e.off) return; G.S.post(v.q, v.e.id); if (v.close) G.S.log[G.S.log.length - 1].adj = 1; };

/* 全部のった → 金額 → ぶっとび */
function allIn() { const v = G.ev; if (v.asked < v.asks.length) return askAmt(); finish(); }
function askAmt() { const v = G.ev, n = v.asks[v.asked], a = v.all.find(z => z.n === n); G.mode = 'ask'; G.ans = a.v; STAGE.amount(n, '?'); if (v.x) pad(`${n} はいくら？`, a.v, okAmt, noAmt); else chips(`<b>${esc(n)}</b> はいくら？`, R.sh([a.v, ...fillAlt(a.v, n === v.q.ask ? v.alt : [], 0)]), a.v, okAmt, noAmt, z => Y(z)); }
const okAmt = () => { if (!G.ev || G.ev.end) return; const v = G.ev, n = v.asks[v.asked]; STAGE.amount(n, G.ans); for (const z of v.all) if (z.v === G.ans) STAGE.amount(z.n, z.v); v.asked++; SND.land(G.combo + v.asked + 2); G.mode = 'wait'; hand('', []); setTimeout(() => { if (v === G.ev) allIn(); }, 90 * (window.__fast || 1)); };
const noAmt = () => { if (!G.ev || G.ev.end) return; const v = G.ev; missed('金額がちがう。' + (v.miss ? '' : '話の数字を、もう1回見て'), v); };
function chips(t, list, ans, ok, no, f = z => z) { if (t) why(t); const w = typeof list[0] === 'string'; hand('chips' + (list.length === 3 ? ' n3' : ''), list.map((z, i) => { const b = el('button', f(z), 'chip' + (w ? ' w' : '')); b.style.animationDelay = i * 25 + 'ms'; b.dataset.v = z; b.onclick = () => { if (paused || b.disabled) return; if (z === ans) { hand('', []); why(''); ok(); } else { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); b.disabled = true; no(z); } }; return b; })); }
function pad(t, ans, ok, no, unitS = '¥') {
  let s = ''; const show = () => { why(`${esc(t)}　<b>${unitS}${s ? Number(s).toLocaleString('ja-JP') : '＿'}</b>`); }; const press = k => { if (paused) return; if (k === 'OK') { if (!s) return; if (Number(s) === ans) { hand('', []); why(''); ok(); } else { no(Number(s)); s = ''; } return; } SND.key(); if (k === '⌫') s = s.slice(0, -1); else if (k === 'C') s = ''; else if ((s + k).length < 11) s = (s + k).replace(/^0+/, ''); show(); };
  const ks = ['7', '8', '9', '⌫', '4', '5', '6', 'C', '1', '2', '3', 'OK', '0', '00', '000']; hand('pad', ks.map(k => { const b = el('button', k, 'key' + (k === 'OK' ? ' ok' : /[⌫C]/.test(k) ? ' f' : '')); b.dataset.k = k; b.onpointerdown = e => { e.preventDefault(); press(k); }; b.onclick = e => { if (e.detail === 0) press(k); }; return b; })); pad.press = press; show();
}
/* つり合った → 客がとぶ */
function finish() {
  if (G.ev.end) return; G.ev.end = 1; const v = G.ev, e = v.e, sec = v.t, clean = !v.miss && !v.hints; G.mode = 'wait'; for (const z of v.all) STAGE.amount(z.n, z.v); post(v); const up = learn(e.id, clean, sec, v.miss + v.hints), lv = lvOf(e.id);
  if (clean) G.combo++; else if (!v.guide) { G.rev.push({ id: e.id, at: G.cnt + 3 }); G.bads.set(e.id, v.q.why); } if (!v.again) { G.cnt++; if (v.nw) G.newAt = G.cnt; } G.recent.push(e.id); if (G.recent.length > 4) G.recent.shift();
  const sp = clamp(1 - sec / v.par, 0, 1), fast = clean && v.lv >= 3 && !v.again && sp > .45; let m = base(G.day) * (.7 + .15 * v.all.length) * LV[v.lv] * cmul() * perks(); if (fast) m *= 1 + sp * .3; if (v.gold) m *= 3; if (v.rev && clean) m *= 2; if (pk('tab') && v.all.some(z => z.n === '売掛金' || z.n === '買掛金')) m *= 2; if (v.close && pk('reno')) m *= 2; if (G.theme === 'fest') m *= 1.5; if (!clean && !(v.free && !v.miss)) m *= .4; if (v.again) m *= .5;
  const lucky = pk('gacha') && clean && R() < .2, sky = clean && !lucky && R() < .09; if (lucky) m *= 3;
  const y = STAGE.ground - 190; STAGE.launch(Math.min(1, G.combo / 9), v.gold || lucky); SND.boom(G.combo % 7); SND.coin(0); SND.buzz([20, 20, 40]); addTip(m, STAGE.W / 2 + (R() - .5) * 60, y, v.gold || lucky || v.rev && clean);
  if (lucky) { STAGE.pop('ガチャ大当たり ×3', STAGE.W / 2, y - 48, { size: 27, col: PNK, life: 1.2 }); SND.luck(); } if (sky) { const h = STAGE.luck(), l = S0.fly[S0.fly.length - 1], bn = m; if (l) l.onHit = (x, yy) => { SND.luck(); addTip(bn, x, yy + 30, 1); STAGE.pop(h === 'ufo' ? 'UFOに命中！' : '鳥に命中！', x, yy - 6, { size: 24, col: TEA, life: 1.2 }); }; }
  /* 上がった事を、その場で見せる */
  if (up > 0 && !v.guide) { pips(lv, 1); if (lv === 4) star('本番の文、解けた！', 1); else if (lv === 3) { star('自力でできた！', 1); STAGE.pop(e.name.split('（')[0], STAGE.W / 2, STAGE.ground - 284, { size: 17, col: '#fff', life: 1.7, vy: -18 }); } else if (lv === 5) star('カンペキ！', 1); else STAGE.pop(`${LVN[lv]}！`, STAGE.W / 2, y - 46, { size: 22, col: TEA, life: 1.1, vy: -20 }); }
  if (fast) STAGE.pop('はやい！', STAGE.W * .8, y + 30, { size: 20, col: PNK }); STAGE.pop(R.p(SHOUT), STAGE.W / 2 + (R() - .5) * 150, y + 66, { size: 19, col: '#fff', vy: -190, rot: (R() - .5) * .4 }); if (G.combo >= 2) STAGE.pop(`${G.combo}コンボ ${G.combo >= 4 ? R.p(PRAISE) : ''}`, STAGE.W / 2, y + 104, { size: 21 + Math.min(12, G.combo), col: TEA, vy: -26, rot: -.06 }); SND.heat(G.combo / 8); S0.combo = G.combo; save(); hud(); hand('', []);
  const g = G, slow = v.nw || v.miss || v.hints || lv <= 1; if (v.guide) { why(''); wait(900).then(() => run(g) && after()); } else if (slow) { rule(false); why('<b>なんで？</b> ' + esc(v.q.why)); g.mode = 'why'; setTimeout(() => { if (run(g) && g.mode === 'why') $('bub').hidden = true; }, 500 * (window.__fast || 1)); wait(450).then(() => { if (run(g)) return anyTap().then(() => { if (!run(g)) return; why(''); after(); }); }); } else { why(''); wait(430).then(() => { if (run(g)) { $('bub').hidden = true; after(); } }); }
}
function after() {
  const g = G; if (!g || g.over) return; g.skip = null; $('bub').hidden = true; rule(false); if (g.phase === 'close') return g.resume && g.resume(); g.sinceF++;
  if (!SV.tut) return ruleLesson().then(() => run(g) && next()); if (g.combo >= 6 - pk('book') && g.sinceF >= 6) { g.sinceF = 0; return fever(); } next();
}
function next() { const g = G; if (!g) return; g.ev = null; if (!SV.tut) return serve({ e: EVM.cashSale, guide: 1 }); if (g.rv) return rvNext(); snap(g); save(); if (g.deal) { const d = g.deal; g.deal = null; return serve({ e: EVM[d], deal: 1 }); } if (g.cnt >= g.N) return night(); serve(pick()); }

/* ───── フィーバー: 1枚ずつ、左右だけを一瞬で ───── */
async function fever() { const g = G; g.mode = 'wait'; S0.fever = 1; SND.fever0(); SND.fever(true); rule(false); await ban('フィーバー！', '10人まとめて、ぶっとばせ'); if (!run(g)) return; g.mode = 'fever'; g.fN = 0; g.fM = 0; g.fC = 0; S0.cust = null; feverCard(); }
function feverCard() { const ks = Object.keys(SV.a).filter(k => ACC[k] && !'OK'.includes(ACC[k].g) && !/銀行$/.test(k)), n = R.p(ks.length > 3 ? ks : ['現金', '売上', '仕入', '借入金', '給料']), g = ACC[n].g, inc = R() < (g === 'R' || g === 'X' ? .86 : .5), up = HOME[g], s = inc ? up : up === 'd' ? 'c' : 'd'; G.fc = { n, s, g }; const c = cardEl(n, 0); c.append(el('span', g === 'R' || g === 'X' ? (inc ? 'が出た' : 'を取り消し') : inc ? 'がふえた' : 'がへった', inc ? 'up' : '')); hand('one', [c]); if (!S0.cust) STAGE.newCust(R.p(Object.keys(ART.CH))); S0.cust.in = .55; S0.cust.mood = 2; }
function feverHit(c, s) { const f = G.fc, ok = f.s === s; if (ok) { G.fN++; G.fC++; G.combo++; STAGE.launch(.5 + Math.min(.5, G.fN * .05)); SND.land(G.fN); SND.boom(G.fN % 7); SND.buzz(14); addTip(base(G.day) * .2 * perks() * (1 + Math.min(10, G.fC) * .12), STAGE.W / 2 + (R() - .5) * 200, STAGE.ground - 150 - R() * 80); hud(); why(''); if (G.fN >= 10) feverEnd(); else feverCard(); } else { SND.miss(); S0.shake = .8; why(esc(sideWhy(f.n, f.s)), 1); G.fC = 0; G.fM++; c.style.transform = ''; c.classList.remove('no'); void c.offsetWidth; c.classList.add('no'); } }
async function feverEnd() { const g = G; g.mode = 'wait'; S0.fever = 0; SND.fever(false); hand('', []); why(''); S0.cust = null; if (!g.fM) addTip(base(g.day) * 1.5 * perks(), STAGE.W / 2, STAGE.ground - 120, 1); hud(); STAGE.pop(g.fM ? '10人ぶっとばした！' : 'ノーミス！ ごほうび', STAGE.W / 2, STAGE.ground - 170, { size: 30, life: 1.3 }); await wait(700); if (!run(g)) return; next(); }

/* ───── 1日のはじまり ───── */
const THEME = { fest: ['お祭り！', '今日はおひねり×1.5'], wind: ['強風！', '札がゆれる'], dark: ['停電！', '指のまわりだけ見える'] };
const nextPack = () => PACKS.find(p => (!p.w || p.w === SV.when) && !SV.done.includes(p.i)) || { i: 'x' + SV.done.length, t: 'おさらい', n: [], c: [], b: '', free: 1 };
/* 1日の途中も残す。やめても、同じ客のところから続く */
const snap = g => { if (g.rv || !SV.tut) return; SV.cur = JSON.stringify({ i: g.pack.i, pb: g.pack.b, cnt: g.cnt, N: g.N, newAt: g.newAt, combo: g.combo, tip: g.tip, rent: g.rent, rev: g.rev, recent: g.recent, up: [...g.up], bads: [...g.bads], cards: g.cards, sinceF: g.sinceF, shield: g.shield, dog: g.dog, car: g.car, theme: g.theme, self0: g.self0, real0: g.real0, deal: g.deal, sb: g.S.b, so: g.S.open, sl: g.S.log }); };
const curOf = p => { try { const c = JSON.parse(SV.cur || 'null'); return c && c.i === (p || nextPack()).i && c.sb ? c : null; } catch (e) { return null; } };
function start(deal, rv) {
  const p = rv ? { i: 'rv', t: rv.t, n: [], c: [], b: '', free: 1 } : nextPack(), day = SV.done.length + 1, u = unit(day), c = !rv && !deal && curOf(p); if (p.free && !rv) { if (c) p.b = c.pb; else if (day % 2) p.b = weakBook(); }
  G = { day, pack: p, nw: p.n.slice(), N: clamp(5 + 2 * p.n.length, 6, 13) + 2 * pk('ad') - (day === 1 ? 2 : 0), cnt: 0, newAt: -9, combo: 0, tip: 0, show: 0, rev: [], recent: [], up: new Map(), bads: new Map(), cards: 0, sinceF: 0, shield: pk('ins'), dog: 2, car: pk('car') * 2, theme: '', u, S: new Ledger(day <= 2 && !rv ? { 現金: 50 * u } : { 現金: 50 * u, 普通預金: 260 * u, 当座預金: 60 * u }), phase: 'day', mode: 'wait', self0: selfN(), real0: realN(), deal: deal && seen(DEAL.find(d => d.id === deal).ev) ? DEAL.find(d => d.id === deal).ev : null };
  const g = G; g.rent = rentOf(day, g.N); if (c) { for (const k of 'cnt N newAt combo tip rent rev recent cards sinceF shield dog car theme self0 real0 deal'.split(' ')) g[k] = c[k]; g.show = g.tip; g.up = new Map(c.up); g.bads = new Map(c.bads); g.S.b = c.sb; g.S.open = c.so; g.S.log = c.sl; } else if (!rv) SV.cur = ''; if (!rv) SV.dl = 0; if (rv) { g.rv = rv; g.N = rv.q.length; g.rent = Infinity; }
  clearUp(); S0.shop = Math.min(7, 1 + Math.floor((day - 1) / 4)); $('over').hidden = true; SND.heat(0); if (SND.state && SND.state() === 'running' && !SV.mute) SND.play(true); hud(); dawn(deal, c);
}
const clearUp = () => { S0.fallT = 0; S0.combo = 0; S0.fever = 0; S0.blocks = []; S0.cust = null; S0.boss = null; S0.sky = 0; S0.dark = 0; S0.hidePlank = false; S0.bon = []; S0.line = []; nosheet(); $('bub').hidden = true; why(''); hand('', []); rule(false); SND.fever(false); };
const SHOPN = ['', '屋台', '店になった！', '2階建て！', '百貨店！', 'タワー！', '空に浮いた！', '宇宙一！'];
async function dawn(deal, c) {
  const g = G; if (!SV.tut) return next(); if (g.rv) { await ban('復習', g.rv.t); return run(g) && rvNext(); } if (c) { S0.combo = g.combo; if (g.theme === 'dark') S0.dark = 1; await ban(`${g.day}日目`, 'つづきから'); return run(g) && next(); } S0.shopS = .3; SND.grow(); await ban(`${g.day}日目`, (g.day - 1) % 4 === 0 && g.day > 1 && g.day < 26 ? SHOPN[S0.shop] : g.pack.t); if (!run(g)) return;
  if (deal === 'loan') { addTip(g.rent * .4, STAGE.W / 2, 160, 1); hud(); } if (g.day >= 6 && R() < .35) { g.theme = R.p(Object.keys(THEME).filter(k => k !== 'dark' || g.day >= 9)); if (g.theme === 'dark') S0.dark = 1; SND.pick(); await ban(...THEME[g.theme]); if (!run(g)) return; } if (SV.bonus) { const v = Math.min(SV.bonus, g.rent * .3); SV.bonus = 0; addTip(v, STAGE.W / 2, 160, 1); STAGE.pop('復習のおひねり', STAGE.W / 2, 196, { size: 20, col: '#fff', life: 1.3, vy: -60 }); hud(); await wait(500); if (!run(g)) return; } next();
}
const weakBook = () => { const bs = BK.filter(b => allow(b) && SV.m['b_' + b.id]); if (!bs.length) return ''; const t = NOW(); return bs.map(b => [b.id, (t >= M('b_' + b.id).due ? 5 : .5) * (6 - lvOf('b_' + b.id)) * (.6 + R())]).sort((a, b) => b[1] - a[1])[0][0]; };

/* ───── 紙（帳簿と決算書） ───── */
const cellH = (c, bl) => { if (c && typeof c === 'object') { if (Array.isArray(c)) return c.map(z => cellH(z, bl)).join(''); return `<span class="h" data-b="${c.b}">？</span>`; } return esc(c); };
const tbH = (t, bl) => { if (t.html) return t.html; const hd = t.head ? `<tr>${t.head.map((h, i) => `<th class="${i < 2 && t.head.length > 4 && !t.mid ? 'nm' : ''}">${esc(h)}</th>`).join('')}</tr>` : ''; return `<div class="tb${t.t ? ' t' : ''}${t.wide ? ' wide' : ''}${t.mid ? ' mid' : ''}${t.q ? ' q' : ''}${t.m2 ? ' m2' : ''}${t.sl ? ' sl' : ''}${t.ws ? ' ws' : ''}${t.pt ? ' pt' : ''}${t.l2 ? ' l2' : ''}"><h3>${esc(t.h)}</h3><table>${hd}${t.rows.map(r => `<tr class="${r.sum ? 'sum' : ''}">${r.map((c, i) => `<td class="${i === 1 && r.length > 4 && !t.t && !t.mid ? 'nm' : ''}">${cellH(c, bl)}</td>`).join('')}</tr>`).join('')}</table></div>`; };
const blankTx = b => b.k === 'n' ? n0(b.ans) : b.ans;
/* 穴を1つずつうめる。lv2から自分で打つ。まちがい2回で答えとわけを見せて、次へ */
function fill(pb, lv, o = {}) {
  return new Promise(res => {
    const g = G, p = $('paper'); p.hidden = false; p.className = ''; const act = pb.bl.map((b, i) => i).filter(i => o.all || i < (lv <= 0 ? 4 : lv === 1 ? 5 : 99)); const tabs = o.tabs; let tab = 0;
    p.innerHTML = `<h2>${hl(lv >= 3 ? pb.note : pb.lead).replace(/<\/?em>/g, '')}<button id="fh">ヒント</button></h2>${tabs ? `<div class="ptab">${tabs.map((t, i) => `<button data-t="${i}">${t.n}</button>`).join('')}</div>` : ''}<div id="pbody"></div>`; if (lv >= 3) p.querySelector('h2').className = 'ex'; const body = p.querySelector('#pbody'), done = {}; let cur = 0;
    const draw = () => { body.innerHTML = (tabs ? tabs[tab].tb : pb.tb).map(t => tbH(t, pb.bl)).join(''); body.querySelectorAll('.h').forEach(h => { const i = +h.dataset.b, b = pb.bl[i]; if (done[i] || !act.includes(i)) { h.className = done[i] ? 'h done' : ''; h.textContent = blankTx(b); } }); mark(); };
    const mark = () => { if (tabs) p.querySelectorAll('.ptab button').forEach((b, i) => b.className = i === tab ? 'on' : ''); const h = body.querySelector(`.h[data-b="${act[cur]}"]`); if (h && !done[act[cur]]) { h.classList.add('on'); const r = h.getBoundingClientRect(), q = body.getBoundingClientRect(); if (r.top < q.top + 6 || r.bottom > q.bottom - 6) body.scrollTop += r.top - q.top - q.height * .4; if (r.left < q.left || r.right > q.right) { const w = h.closest('.tb'); w.scrollLeft += r.left - q.left - q.width * .5; } } };
    if (tabs) p.querySelectorAll('.ptab button').forEach((b, i) => b.onclick = () => { tab = i; draw(); });
    const put = i => { done[i] = 1; const b = pb.bl[i]; body.querySelectorAll(`.h[data-b="${i}"]`).forEach(z => { z.className = 'h done'; z.textContent = blankTx(b); }); };
    const fin = () => { why(''); p.hidden = true; res(); }, step = () => { cur++; if (S0.boss && cur) S0.boss.hp = act.length - cur; if (cur < act.length) ask(); else wait(500).then(() => run(g) && fin()); };
    const show1 = async (i, t) => { g.mode = 'les'; mark(); await wait(250); if (!run(g)) return; put(i); SND.land(3); why(`<b>${t}</b> ${esc(pb.bl[i].why)}`); await anyTap(); if (!run(g)) return; step(); };
    const ask = () => { const i = act[cur], b = pb.bl[i]; g.mode = 'book'; let bad = 0, hi = 0; g.bk = b; $('fh').onclick = () => { if (paused || hi || g.mode !== 'book') return; hi = 1; if (o.onMiss) o.onMiss(); why(esc(b.why).replace(/ ?= ?[\d,]+。/, '。')); };
      const no = () => { bad++; if (o.onMiss) o.onMiss(); G.combo = 0; S0.combo = 0; if (bad > 1) { missed(''); hand('', []); show1(i, '答えはこう。'); } else missed(b.k === 'n' ? '計算を見直そう。' + (b.tip || 'ヒントも見られる') : 'ちがう。ほかの所を見て、もう1回'); };
      const ok = () => { put(i); if (!bad && !hi) G.combo++; SND.land(G.combo + cur); SND.boom(cur % 7); SND.buzz(16); S0.shake = .4; addTip(base(g.day) * .3 * LV[Math.min(5, lv + 1)] * perks() * (pk('reno') ? 2 : 1) * (bad || hi ? .4 : 1), STAGE.W / 2 + (R() - .5) * 120, STAGE.ground - 90); hud(); if (S0.boss) S0.boss.hit = 1; STAGE.burst(STAGE.W / 2, STAGE.ground - 60, 9, { k: 'star', v: 320 }); if (lv <= 1 && !o.all) { why('<b>せいかい</b> ' + esc(b.why)); anyTap().then(() => run(g) && step()); } else wait(170).then(() => run(g) && step()); };
      mark(); const lab = b.lab ? b.lab : b.k === 'a' ? '光ってる所の科目は？' : '光ってる所はいくら？';
      if (b.k === 'n' && lv >= 2) pad(lab, b.ans, ok, no, ''); else if (b.k === 'n') chips(esc(lab), R.sh([b.ans, ...fillAlt(b.ans, b.alt)]), b.ans, ok, no, n0); else if (b.k === 'a') chips(esc(lab), R.sh([b.ans, ...R.sh(b.alt).slice(0, lv >= 2 ? 5 : 3)]), b.ans, ok, no); else chips(esc(b.lab || lab), b.alt.length === 2 ? b.alt : R.sh(b.alt), b.ans, ok, no); };
    draw(); layout(); if (S0.boss) { S0.boss.hp = S0.boss.max = act.length; } wait(420).then(() => { if (!run(g)) return; if (o.sample) show1(act[0], '1つ目は見本。'); else ask(); });
  });
}
/* ───── 夜 ───── */
async function night() {
  const g = G; g.ev = null; g.mode = 'wait'; S0.dark = 0; hand('', []); $('bub').hidden = true; rule(false); S0.cust = null; S0.sky = .78; why(''); await ban('閉店！'); if (!run(g)) return;
  if (g.pack.b) { await book(g.pack.b); if (!run(g)) return; const w = g.day > 11 && weakBook(); if (w && w !== g.pack.b && lvOf('b_' + w) < 4) { await book(w); if (!run(g)) return; } if (g.pack.c.length) await closing(); } else await closing(); if (!run(g)) return; judge();
}
async function book(id, les) {
  const g = G, b = BKM[id], m = M('b_' + id), nw = !m.n || les; g.phase = 'eve'; S0.boss = { who: 'tax', hp: 0, max: 0 }; S0.hidePlank = true; SND.oni(); await ban('税の鬼が来た！', '帳簿の穴をうめろ'); if (!run(g)) return; g.mode = 'les';
  if (nw) { const h = BOOKH[id]; sheet(esc(h[0]), `<p>${h[1]}</p><p>${h[2]}</p>`); await tap('見てみる'); if (!run(g)) return; } let q = null; for (let k = 0; k < 40 && !q; k++) q = b.make(R, g.u, m.lv); let miss = 0; await fill(q, m.lv, { onMiss: () => miss++, sample: nw }); if (!run(g)) return;
  learn('b_' + id, !miss, 0, miss); STAGE.launch(1, 1); SND.boom(4); SND.luck(); addTip(base(g.day) * perks() * (miss ? .5 : 1.2) * (pk('reno') ? 2 : 1), STAGE.W / 2, STAGE.ground - 170, 1); STAGE.pop('鬼、退治！', STAGE.W / 2, STAGE.ground - 120, { size: 36, life: 1.2 }); hud(); await wait(900); S0.hidePlank = false; S0.boss = null; save();
}
const CORD = 'endShort endOver cogs1 cogs2 dep depMon depBld declining allow allowBack store preIns unpInt unpSal preRent accInt overEnd taxEnd corpEnd plRev plExp plNet plLoss'.split(' ');
async function closing() {
  const g = G, p = g.pack; g.phase = 'close'; S0.sky = 1; const t = NOW(), ids = new Set(p.c), clash = (a, b) => [/^(dep|depMon|declining)$/, /^allow/, /^end(Short|Over)$/, /^pl(Net|Loss)$/].some(r => r.test(a) && r.test(b));
  const z = g.S.bal('現金過不足'); if (z) { const id = z > 0 ? 'endShort' : 'endOver'; if (seen(id)) ids.add(id); else if (!ids.has(id)) g.S.set('現金過不足', 0); }
  const rv = EV.filter(e => e.close && allow(e) && seen(e.id) && !ids.has(e.id) && !/^end/.test(e.id) && !(e.id === 'taxEnd' && !(g.S.has('仮受消費税') || g.S.has('仮払消費税')) && lvOf('taxEnd') > 3)).map(e => [e.id, (t >= M(e.id).due ? 5 : .5) * (6 - lvOf(e.id)) * (.6 + R())]).sort((a, b) => b[1] - a[1]); const cap = p.free || !p.c.length ? 4 : Math.max(2, 4 - p.c.length); let add = 0; for (const [id] of rv) { if (add >= cap) break; if (ids.has(id) || [...ids].some(q => clash(q, id))) continue; ids.add(id); add++; if (/^cogs/.test(id)) { ids.add('cogs1'); ids.add('cogs2'); } }
  const list = CORD.filter(id => ids.has(id) && EVM[id]); if (list.length) { await ban('店じまい', '決算の直し'); if (!run(g)) return; if (!SV.fl.c) { SV.fl.c = 1; g.mode = 'les'; S0.hidePlank = true; S0.boss = { who: 'cal', hp: 0, max: 0 }; await pages([{ t: '決算の直しって？', h: '年の終わりに、帳簿の数字を<b>本当の金額に直す</b>仕事。<br>出てくる直しは、毎年だいたい同じ。1つずつ覚えよう。' }], '直しに行く'); if (!run(g)) return; nosheet(); S0.hidePlank = false; S0.boss = null; } for (const id of list) { await new Promise(r => { g.resume = r; serve({ e: EVM[id], close: 1 }); }); if (!run(g)) return; } }
  await report(g.rv ? 3 : null);
}
/* 決算書の前に、これまでの分の売上などを足す。資本金やたまりがマイナスにならないようにする */
function tidy(S, u) { S.add0('売上', R.i(40, 80) * u); S.add0('仕入', R.i(12, 25) * u); for (const k of ['現金', '普通預金', '当座預金']) if (S.bal(k) < 2 * u) S.need(k, 5 * u); const t = statement(S), re = t.li.find(o => o.n === '繰越利益剰余金').v; if (re < 10 * u) S.add0('繰越利益剰余金', Math.ceil((20 * u - re) / u) * u); const c = S.bal('資本金'); if (c < 40 * u) S.add0('普通預金', Math.ceil((80 * u - c) / u) * u); }
const bsH = (f, hide, bl) => { const cell = (o, tg) => { const i = bl ? bl.findIndex(b => b.key === tg + o.n) : -1; return `<tr><td>${esc(o.n)}</td><td>${o.minus ? '△' : ''}${i >= 0 ? `<span class="h" data-b="${i}">？</span>` : n0(o.v)}</td></tr>`; }, tot = (n, v, tg) => { const i = bl ? bl.findIndex(b => b.key === tg) : -1; return `<tr class="sum"><td>${n}</td><td>${i >= 0 ? `<span class="h" data-b="${i}">？</span>` : n0(v)}</td></tr>`; }; const col = (a, tg, x = '') => `<div><table>${a.map(o => cell(o, tg)).join('')}${x}</table></div>`;
  return `<div class="tb"><h3>貸借対照表（B/S）</h3><div class="bs">${col(f.as, 'A', hide ? '' : tot('合計', f.ta, 'TA'))}${col(f.li, 'L', hide ? '' : tot('合計', f.tl, 'TL'))}</div></div><div class="tb"><h3>損益計算書（P/L）</h3><div class="bs">${col(f.ex, 'X', hide ? '' : tot(f.net >= 0 ? '当期純利益' : '合計', f.net >= 0 ? f.net : f.exp, 'NET'))}${col(f.re, 'R', hide || f.net >= 0 ? '' : tot('当期純損失', -f.net, 'NET'))}</div></div>`; };
const FSW = { 資産: '持ってる物、もらえるお金', 負債: '返す、はらう約束。株主のお金もここ', 費用: '使って なくなったお金', 収益: 'かせいだお金' };
async function report(f0) {
  const g = G, S = g.S, u = g.u, st = f0 == null ? SV.fs : f0; g.ev = null; g.phase = 'fs'; g.mode = 'les'; $('bub').hidden = true; rule(false); why(''); S0.cust = null; let miss = 0;
  if (st < 2) { if (S.bal('仕入') < 2 * u) S.add0('仕入', 3 * u); if (S.bal('売上') < S.bal('仕入') + 3 * u) S.add0('売上', S.bal('仕入') + R.i(5, 12) * u - S.bal('売上')); if (st === 1) { if (S.bal('売掛金') <= 0) S.need('売掛金', R.i(3, 8) * u); if (S.bal('買掛金') <= 0) S.need('買掛金', R.i(2, 5) * u); if (S.bal('現金') < 10 * u) S.need('現金', 20 * u); } } else tidy(S, u);
  const f = g.fs = statement(S); S0.hidePlank = true; S0.boss = { who: 'cal', hp: 0, max: 0 }; await ban(['もうかった？', '店に何がある？', '決算書を作れ！'][Math.min(2, st)], ['1日のおわりの計算', '持ち物の紙を作る', ''][Math.min(2, st)]); if (!run(g)) return;
  miss = await (st === 0 ? fsPL(f) : st === 1 ? fsBS(f) : st === 2 || !S.log.some(l => l.adj) ? fsSort(f) : fsFill(f));  if (!run(g)) return;
  learn('_fs', miss <= 1, 0, miss); if (f0 == null && miss <= (st < 2 ? 2 : 1)) { SV.fs = Math.min(6, st + 1); g.fsUp = st; } nosheet(); why(''); hand('', []); STAGE.launch(1, 1); SND.boom(5); addTip(base(g.day) * perks() * (miss ? .6 : 1.5) * (pk('reno') ? 2 : 1), STAGE.W / 2, STAGE.ground - 190, 1); STAGE.pop(f.net >= 0 ? `もうけ ${jp(f.net)}円` : `赤字 ${jp(-f.net)}円`, STAGE.W / 2, STAGE.ground - 140, { size: 32, col: f.net >= 0 ? YEL : '#fff', life: 1.3 }); hud(); await wait(900); S0.hidePlank = false; S0.boss = null; save(true);
}
/* 1日目: もうけの紙 */
const fsPL = f => { const s = f.rev, c = f.exp, n = s - c; return pages([
  { t: 'もうかった？', h: '売って <b>かせいだお金</b>と、仕入に <b>使ったお金</b>。今日までの合計を、ならべてみた。', v: V.tt([['仕入', c, 'y']], [['売上', s, 't']], '使った（費用）', 'かせいだ（収益）') },
  { t: 'もうけは？', v: V.tt([['仕入', c, 'y'], ['もうけ', n, 'ask']], [['売上', s, 't']], '使った（費用）', 'かせいだ（収益）'), q: { q: 'あいてる「？」は、いくら？', a: [Y(n), Y(s), Y(s + c), Y(c)], w: `かせいだ ${n0(s)} − 使った ${n0(c)}。これが、もうけ。` } },
  { t: 'この紙の名前は、損益計算書', h: '<b>左に費用、右に収益</b>。あいた所に入るのが、もうけ＝<b>当期純利益</b>。英語で P/L。', v: V.tt([['仕入', c, 'y'], ['当期純利益', n, 'p']], [['売上', s, 't']], '費用', '収益') },
  { t: '損益計算書（P/L）', q: { q: 'この紙を見ると、何が分かる？', a: ['いくら もうけたか', 'いま何を持ってるか', 'だれに借りてるか'], w: '損益計算書は、もうけの紙。' } }], '店をしめる'); };
/* 2日目: 持ち物の紙 */
const fsBS = f => { const as = f.as.map(o => [o.n, o.v, 'y']), re = f.li.find(o => o.n === '繰越利益剰余金'), li = f.li.filter(o => o !== re), rest = li.reduce((a, o) => a + o.v, 0), ar = f.as.find(o => o.n === '売掛金'); return pages([
  { t: 'もう1枚。いま店に何がある？', h: 'P/Lは「いくら もうけたか」。こっちは<b>「いま何を持ってるか」</b>の紙。', v: V.tt(as, [], '持ってる物（資産）', '') },
  { t: '売掛金って、持ってる物？', v: V.tt(as, [], '持ってる物（資産）', ''), q: { q: `お金はまだ来てない。なのに、なんで ここに ${Y(ar.v)} がある？`, a: ['あとで もらえる権利だから', 'あとで はらう約束だから', 'もう お金をもらったから'], w: 'もらえる権利も、持ってる物のうち。' } },
  { t: 'それ、だれのお金で？', h: `右には<b>「どこから来たか」</b>を書く。<br>${li.map(o => `<b>${esc(o.n)}</b>…${o.n === '資本金' ? '店を始めた時の元手' : 'まだはらってない分'}`).join('<br>')}`, v: V.tt(as, li.map(o => [o.n, o.v, 't']), '持ってる物', 'どこから来た？') },
  { t: '左と右は、いつも同じ', v: V.tt(as, [...li.map(o => [o.n, o.v, 't']), ['もうけのたまり', re.v, 'ask']], `合計 ${n0(f.ta)}`, `合計 ${n0(f.ta)}`), q: { q: 'のこりの「？」は、いくら？', a: [...new Set([re.v, rest, f.ta, re.v + li[0].v])].map(Y), w: `${n0(f.ta)} − ${li.map(o => n0(o.v)).join(' − ')}。今までのもうけが、ここにたまる。` } },
  { t: 'この紙の名前は、貸借対照表', h: '<b>左に資産、右に負債と純資産</b>。左と右は、必ず同じ金額になる。英語で B/S。', v: V.tt(as, [...li.map(o => [o.n, o.v, 't']), ['繰越利益剰余金', re.v, 'p']], '資産', '負債・純資産') },
  { t: '2枚の紙', q: { q: '貸借対照表（B/S）で分かるのは？', a: ['いま何を持ってて、だれに返すか', '1年で いくらもうけたか', '明日 いくら売れるか'], w: 'B/Sは持ち物の紙。P/Lはもうけの紙。' } }], '店をしめる'); };
/* 3日目から: 科目を4つの場所に置いて、決算書を組み立てる */
async function fsSort(f) {
  const g = G; let miss = 0; if (!SV.fl.s) { SV.fl.s = 1; await pages([{ t: '決算書は、2枚で1組', h: '科目を<b>4つの場所</b>に置いていくだけ。<br>場所は、はじく時の<b>「家」と同じ</b>。', v: `<div class="four"><h4>持ち物の紙（貸借対照表）</h4><p class="l"><b>資産</b>持ってる物</p><p class="r"><b>負債・純資産</b>返す約束、元手</p><h4>もうけの紙（損益計算書）</h4><p class="l"><b>費用</b>使ったお金</p><p class="r"><b>収益</b>かせいだお金</p></div>` }], '置いてみる'); if (!run(g)) return; }
  const it = []; for (const [a, z] of [[f.as, '資産'], [f.li, '負債'], [f.ex, '費用'], [f.re, '収益']]) for (const o of a) if (!o.minus && o.n !== '繰越利益剰余金') it.push({ ...o, z, k: o.src[0] ? o.src[0].k : o.n }); const ls = R.sh(R.sh(it).sort((a, b) => (SV.a[b.k] != null) - (SV.a[a.k] != null)).slice(0, 8)), box = { as: [], li: [], ex: [], re: [], net: 0 }; const p = $('paper'); p.hidden = false; p.className = ''; S0.boss.max = S0.boss.hp = ls.length;
  const draw = nm => { p.innerHTML = `<h2><span style="font-size:20px">${esc(nm.n)}</span>　${Y(Math.abs(nm.v))}</h2><div id="pbody">${bsH(box, 1)}</div>`; layout(); };
  for (const o of ls) { let bad = 0; await new Promise(r => { draw(o); g.mode = 'book'; const d = (ACC[o.k] || ACC[o.n] || {}).d || '', bt = [['資産', '持ってる物', ''], ['負債', '返す約束、元手', ' c'], ['費用', '使った', ''], ['収益', 'かせいだ', ' c']].map(k => { const b = el('button', null, 'zone' + k[2]); b.append(k[0] === '負債' ? '負債・純資産' : k[0], el('small', k[1])); b.dataset.z = k[0]; b.onclick = () => { if (paused || b.disabled) return; if (k[0] === o.z) { box[{ 資産: 'as', 負債: 'li', 費用: 'ex', 収益: 're' }[k[0]]].push(o); if (!bad) G.combo++; SND.land(G.combo); SND.boom(G.combo % 7); SND.buzz(12); S0.boss.hit = 1; S0.boss.hp--; if (!bad) addTip(base(g.day) * .15 * cmul() * perks(), STAGE.W / 2, STAGE.ground - 80); hud(); hand('', []); draw(o); const kn = !bad && (SV.a[o.k] || 0) >= 4 && o.n === o.k; if (kn) { why(''); wait(260).then(r); } else { why(`<b>${esc(o.n)}</b> ${o.n !== o.k ? `決算書では「${esc(o.k)}」をこう書く。` : ''}${esc(ACCW[o.k] || d)}`); anyTap().then(r); } } else { bad++; miss++; G.combo = 0; b.disabled = true; b.classList.add('no'); missed(bad > 1 ? `${o.n}は「${d}」。だから${o.z === '負債' ? '負債・純資産' : o.z}` : `${o.n}は「${d}」。${k[0] === '負債' ? '負債・純資産' : k[0]}は${FSW[k[0]]}`); } }; return b; }); G.bk = { zone: o.z }; hand('zones', [el('div', '持ち物', 'zl'), bt[0], bt[1], el('div', 'もうけ', 'zl'), bt[2], bt[3]]); }); if (!run(g)) return; }
  const nt = Math.abs(f.net), nn = f.net >= 0 ? 'もうけ' : '赤字', bl = [{ key: 'NET' }, { key: 'L繰越利益剰余金' }, { key: 'TL' }, { key: 'TA' }], b2 = sheet(`のこりは、${nn}だけ`, `${bsH(f, 0, bl)}<p class="q">収益と費用の差は？</p>`); miss += await quiz({ a: [...new Set([nt, f.rev, f.rev + f.exp, f.exp])].map(Y), w: `収益 ${n0(f.rev)} − 費用 ${n0(f.exp)}。` }, b2); if (!run(g)) return miss;
  await pages([{ t: '決算書ができた！', h: `P/Lの<b>${f.net >= 0 ? '当期純利益' : '当期純損失'} ${n0(nt)}</b> を、B/Sの「繰越利益剰余金」に${f.net >= 0 ? '足す' : '入れてへらす'}。すると左右が <b>${n0(f.ta)}</b> でぴったり合う。`, v: bsH(f) }], '店をしめる'); return miss;
}
/* 決算の直しを入れた金額を、自分で計算する */
async function fsFill(f) {
  const g = G, lv = clamp(SV.fs - 2, 1, 4); let miss = 0; const S = g.S, adj = o => o.src.some(z => z.adj.length), src = o => o.src.map(z => z.adj.length ? `${z.pre ? n0(z.pre) : '0'}${z.adj.map(a => (a < 0 ? ' − ' : ' ＋ ') + n0(Math.abs(a))).join('')}` : n0(z.pre)).join(' ＋ '); let bl = [];
  for (const [a, tg] of [[f.ex, 'X'], [f.as, 'A'], [f.li, 'L'], [f.re, 'R']]) for (const o of a) if (adj(o) && o.n !== '繰越利益剰余金' && o.v > 0) bl.push({ key: tg + o.n, k: 'n', ans: o.v, why: `${o.n}は、決算の前の数字に 今日の直しを足し引き。${src(o)}。`, alt: [o.src[0].pre, o.v + Math.abs(o.src[0].adj[0] || 0), Math.abs(o.src[0].adj[0] || 0)], lab: o.n });
  const first = !SV.fl.f; bl = R.sh(bl).slice(0, (lv === 1 ? 2 : lv === 2 ? 3 : lv === 3 ? 5 : 9) + (first ? 1 : 0)); bl.push({ key: 'NET', k: 'n', ans: Math.abs(f.net), why: `収益 ${n0(f.rev)} − 費用 ${n0(f.exp)}。`, alt: [f.rev, f.exp, Math.abs(f.net) + 10 * g.u], lab: f.net >= 0 ? '当期純利益（もうけ）' : '当期純損失（赤字）' }); const re = f.li.find(o => o.n === '繰越利益剰余金'); if (lv >= 3 && re.v > 0) bl.push({ key: 'L繰越利益剰余金', k: 'n', ans: re.v, why: `もとの ${n0(re.v - f.net)} に、今年の${f.net >= 0 ? 'もうけを足す' : '赤字をひく'}。`, alt: [re.v - f.net, f.net, re.v + g.u], lab: '繰越利益剰余金' });
  const ord = ['X', 'A', 'L', 'R', 'N'], od = b => b.key === 'NET' ? 8 : b.key === 'L繰越利益剰余金' ? 9 : ord.indexOf(b.key[0]); bl.sort((a, b) => od(a) - od(b));
  const preRows = [], pre = {}; for (const k in S.b) pre[k] = S.b[k]; const jr = []; for (const L of S.log) if (L.adj) { for (const [k, v] of L.d) pre[k] -= v; for (const [k, v] of L.c) pre[k] += v; const nn = Math.max(L.d.length, L.c.length); for (let i = 0; i < nn; i++) jr.push([L.d[i] ? L.d[i][0] : '', L.d[i] ? n0(L.d[i][1]) : '', L.c[i] ? L.c[i][0] : '', L.c[i] ? n0(L.c[i][1]) : '']); } const ok = ['A', 'K', 'L', 'Q', 'R', 'X', 'O']; for (const k of Object.keys(pre).filter(k => Math.abs(pre[k]) > 1e-9).sort((a, b) => ok.indexOf(ACC[a].g) - ok.indexOf(ACC[b].g))) preRows.push([pre[k] > 0 ? n0(pre[k]) : '', k, pre[k] < 0 ? n0(-pre[k]) : '']);
  if (first) { SV.fl.f = 1; await pages([{ t: '今日の直しを、決算書に入れる', h: '①「資料」を開いて、<b>決算の前の数字</b>を見る。<br>② 今日やった<b>直しの仕訳</b>を、足し引きする。<br>③ 決算書に書く。' }], '見本を見る'); if (!run(g)) return; }
  await fill({ lead: '光ってる所は、いくら？ 「資料」も見られる', note: '決算整理前残高試算表と決算の仕訳をもとに、貸借対照表と損益計算書を完成させる。', bl, tb: [] }, lv, { all: 1, sample: first, onMiss: () => miss++, tabs: [{ n: '決算書', tb: [{ html: bsH(f, 0, bl) }] }, { n: '資料（前の数字と直し）', tb: [{ h: '今日の直し', head: ['借方', '金額', '貸方', '金額'], rows: jr }, { h: '決算の前の数字', head: ['借方', '科目', '貸方'], rows: preRows, m2: 1 }] }] }); return miss;
}
/* ───── 家賃と、成長の結果 ───── */
const mini = (d, sc) => { const c = el('canvas'); c.width = c.height = 148; const x = c.getContext('2d'); x.lineJoin = x.lineCap = 'round'; x.translate(74, 138); x.scale(1.24, 1.24); ART.use(x); if (typeof d === 'string') ART.CH[d](1, 1); else { x.scale(sc || 1.9, sc || 1.9); x.translate(0, sc ? 0 : -14); d(); } return c; };
const nm1 = id => EVM[id] ? EVM[id].name.split('（')[0] : id === '_fs' ? '決算書' : BKM[id.slice(2)] ? BKM[id.slice(2)].name : id;
/* 前の自分と、くらべる */
const growth = () => { const r = []; for (const [id, u] of G.up) { const m = SV.m[id]; if (!EVM[id] || u.to <= u.from || u.sec == null) continue; const f = m.f || [0, 0]; if (f[1] && !u.f) r.push([8 + u.to, nm1(id), `はじめは まちがい${f[1]}回 → いまはノーミス`]); else if (f[1]) r.push([6 + u.to, nm1(id), `さっきは まちがい${f[1]}回 → 自力で解けた`]); else if (u.to >= 3 && f[0] > u.sec * 1.3 && m.n > 1) r.push([4 + u.to, nm1(id), `${f[0]}秒 → ${u.sec}秒`]); else r.push([u.to, nm1(id), LVN[u.to]]); } return r.sort((a, b) => b[0] - a[0]).slice(0, 4); };
async function judge() {
  const g = G; g.mode = 'judge'; g.ev = null; SV.cur = ''; S0.cust = null; S0.boss = null; S0.hidePlank = false; const ok = g.tip >= g.rent; if (!ok) { g.over = 1; SND.play(false); SND.fall(); S0.mood = 2; S0.moodT = 3; const t0 = performance.now(); (function f() { S0.fallT = Math.min(1, (performance.now() - t0) / 900); if (S0.fallT < 1 && g === G) requestAnimationFrame(f); })(); S0.shake = 1; await ban('家賃が足りない！', `あと ${jp(g.rent - g.tip)}`); if (!run(g)) return; SV.fail++; } else { SND.luck(); SND.grow(); STAGE.burst(STAGE.W / 2, 200, 40, { k: 'candy', v: 560 }); SV.done.push(g.pack.i); SV.fail = 0; SV.dl = Math.max(1, stars()); }
  const s1 = selfN(), rk0 = rankOf(g.self0), rk1 = rankOf(s1), up = rk1 > SV.rk; SV.rk = Math.max(SV.rk, rk1); save(true); autoG(); const o = $('over'); o.hidden = false; o.innerHTML = ''; g.star = stars(); const h = el('h1', ok ? `${g.day}日目 クリア！` : 'おしい！'); if (ok) h.append(el('em', STS(g.star), 'sts')); h.append(el('small', `おひねり ${jp(g.tip)} ／ 家賃 ${jp(g.rent)}`)); o.append(h);
  const gr = growth(), b = el('div', null, 'box'); b.innerHTML = `<h3>きょう できるようになった事</h3>${gr.length ? gr.map(z => `<p class="gw"><b>${esc(z[1])}</b><span>${esc(z[2])}</span></p>`).join('') : '<p>まだこれから。つぎは1つ、ヒントなしで解いてみよう</p>'}${g.fsUp === 0 ? '<p class="gw"><b>損益計算書</b><span>もうけの紙が読める</span></p>' : g.fsUp === 1 ? '<p class="gw"><b>貸借対照表</b><span>持ち物の紙が読める</span></p>' : ''}${g.cards ? `<p class="note">新しい札 ${g.cards}枚（ぜんぶで ${Object.keys(SV.a).filter(k => ACC[k]).length}枚）</p>` : ''}`; o.append(b);
  const nx = RANKS[rk1 + 1], lo = RANKS[rk1][0], tt = total(), r = el('div', null, 'box'); r.innerHTML = `<p class="row"><span>${up ? '昇進！' : '今の位'}</span><b>${RANKS[rk1][1]}</b></p><div class="meter"><i style="width:${(nx ? (Math.max(lo, up ? lo : g.self0) - lo) / (nx[0] - lo) * 100 : 100).toFixed(1)}%"></i></div><p class="note">${nx ? `${nx[1]}まで、あと ${nx[0] - s1}個。` : ''}自力で解ける取引 <b>${s1}</b>／${tt}${s1 > g.self0 ? `（きょう +${s1 - g.self0}）` : ''}　本番の文で解けた ${realN()}</p>`; o.append(r); setTimeout(() => { const i = r.querySelector('.meter i'); if (i) i.style.width = (nx ? Math.max(3, (s1 - lo) / (nx[0] - lo) * 100) : 100) + '%'; if (up) { SND.luck(); STAGE.burst(STAGE.W / 2, 260, 30, { k: 'star', v: 480 }); } }, 450);
  const ex = ok && exam(); if (ex) { const w = el('div', null, 'box'); w.innerHTML = ex; o.append(w); }
  if (!ok && g.bads.size) { const w = el('div', null, 'box'); w.innerHTML = `<h3>つまずいた所</h3>${[...g.bads].slice(-3).map(([id, y]) => `<p class="gw"><b>${esc(nm1(id))}</b><span>${esc(y)}</span></p>`).join('')}`; o.append(w); }
  const a = el('button', ok ? 'つぎへ' : `${g.day}日目を もう1回`, 'big'); a.id = 'again'; a.onclick = () => { SND.init(); SND.pick(); cont(); }; o.append(a); const rb = rvBtn(() => revMenu(cont)); if (rb) o.append(rb); o.scrollTop = 0;
}
function deals() {
  const g = G, ok = DEAL.filter(d => pk(d.id) < d.max && (seen(d.ev) || d.id === 'ad' || d.id === 'dog')), o = $('over'), ls = R.sh(ok).slice(0, 3); if (ls.length < 2) return start(); g.mode = 'deal'; o.innerHTML = ''; let k = g.star > 2 ? 2 : 1, dl = ''; const h = el('h1', '店を大きくしよう'), hs = el('small', k > 1 ? '★3つのごほうび。2つえらべる' : '1つえらぶ'); h.append(hs); o.append(h);
  ls.forEach((d, i) => { const b = el('button', null, 'deal'); b.style.animationDelay = 60 + i * 70 + 'ms'; b.append(mini(d.d, d.sc)); const s = el('div'); s.append(el('b', d.n), el('span', d.e)); b.append(s); b.dataset.d = d.id; b.onclick = () => { if (g.mode !== 'deal') return; g.mode = 'wait'; SND.pick(); SND.buzz(20); if (d.id !== 'loan') SV.pk[d.id] = pk(d.id) + 1; if (d.id === 'loan' || !dl) dl = d.id; save(true); if (--k) { b.disabled = true; b.classList.add('got'); hs.textContent = 'あと1つ'; g.mode = 'deal'; } else start(dl); }; o.append(b); });
}
const WD = '日月火水木金土', dayOf = t => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d); }, md = d => `${d.getMonth() + 1}/${d.getDate()}（${WD[d.getDay()]}）`;
const exam = () => { const t0 = new Date(NOW()); t0.setHours(0, 0, 0, 0); const E = dayOf(SV.exam), n = Math.round((E - t0) / 864e5), left = PACKS.filter(p => (!p.w || p.w === SV.when) && !SV.done.includes(p.i)).length; if (!(n >= 0)) return ''; const per = Math.max(1, Math.ceil(left / Math.max(1, n - 5))), fin = new Date(+t0 + Math.ceil(left / per) * 864e5); return `<p class="row"><span>${md(E)}の試験まで</span><b>${n ? `あと${n}日` : 'きょう！'}</b></p><p class="note">${left ? `新しい内容は、のこり<b>${left}日目分</b>。1日に${per}回クリアすれば、${md(fin)}に全部おわる` : '試験に出る取引は、全部さわった。あとは「カンペキ」をふやすだけ'}</p>`; };
const examBox = () => { const w = el('div', null, 'box'), i = el('input'); i.type = 'date'; i.value = SV.exam; i.setAttribute('aria-label', '試験の日'); const v = el('div'); v.innerHTML = exam(); i.onchange = () => { if (!/^20\d\d-\d\d-\d\d$/.test(i.value)) return; SV.exam = i.value; SV.when = i.value < '2027-04-01' ? 'old' : 'new'; save(true); v.innerHTML = exam(); }; const l = el('label', '試験の日を変える', 'exd'); l.append(i); w.append(v, l); return w; };

/* ───── とめる ───── */
function pause(v) {
  if (!G || ['judge', 'deal'].includes(G.mode)) return; paused = v; const o = $('over'); if (!v) { o.hidden = true; SND.sleep(false); return; } SND.sleep(true); o.hidden = false; o.innerHTML = ''; o.append(el('h1', 'ひとやすみ')); const a = el('button', 'つづける', 'big'); a.onclick = () => pause(false); o.append(a);
  const ru = el('div', null, 'box'); ru.innerHTML = RULE; o.append(ru); const r = el('div', null, 'two'), m = el('button', SV.mute ? '音: なし' : '音: あり', 'sub'), z = el('button', 'この日の最初から', 'sub'); m.onclick = () => { SV.mute = !SV.mute; m.textContent = SV.mute ? '音: なし' : '音: あり'; SND.set(!SV.mute); save(); }; z.onclick = () => { paused = false; SND.sleep(false); SV.cur = ''; start(); }; if (G.rv) { z.textContent = '復習をやめる'; z.onclick = () => { paused = false; SND.sleep(false); G.mode = 'judge'; clearUp(); cont(); }; } r.append(m, z); o.append(r);
  const rb = !G.rv && rvBtn(() => revMenu(() => pause(true), 1)); if (rb) o.append(rb); o.append(progBox(), examBox()); o.scrollTop = 0;
}
/* ───── はじめの画面: どこまでやったか ───── */
const packN = () => PACKS.filter(p => !p.w || p.w === SV.when), savedN = () => cloud ? cState === 'ng' ? '記録を送れていない。電波のいい所で もう1回ひらいてね' : '記録は、Claudeのアカウントに保存ずみ。いつやめても、ここから続けられる' : OUT && SV.gd ? '記録は、このスマホとGoogleの両方にある。いつやめても、ここから続けられる' : '記録は、このスマホの中にある。いつやめても、ここから続けられる';
function progBox() { const P = packN(), d = P.filter(p => SV.done.includes(p.i)).length, s1 = selfN(), b = el('div', null, 'box'); b.innerHTML = `<p class="row"><span>クリアした日</span><b>${d}<small>／${P.length}日</small></b></p><div class="dots">${P.map((p, i) => `<i class="${SV.done.includes(p.i) ? 'on' : i === d ? 'now' : ''}"></i>`).join('')}</div><p class="row"><span>自力で解ける取引</span><b>${s1}<small>／${total()}</small></b></p><p class="row"><span>今の位</span><b>${RANKS[SV.rk][1]}</b></p><p class="note">${savedN()}</p>`; return b; }
function home() {
  G = null; paused = false; clearUp(); const o = $('over'), p = nextPack(), c = curOf(p), day = SV.done.length + 1; S0.shop = Math.min(7, 1 + Math.floor((day - 1) / 4)); $('day').textContent = `${day}日目`; $('goal').className = ''; $('gfill').style.width = 0; $('gtext').textContent = ''; $('cfill').style.transform = 'scaleX(0)'; o.hidden = false; o.innerHTML = ''; o.append(el('h1', 'ぶっとび商店'));
  const a = el('button', null, 'big two2'); a.id = 'again'; a.append(el('b', c ? `${day}日目の つづきから` : `${day}日目を はじめる`), el('small', c ? `${p.t}　客 ${c.cnt}／${c.N}人まで` : p.t)); a.onclick = () => { SND.init(); SND.pick(); cont(); }; o.append(a); const rb = rvBtn(() => revMenu(home)); if (rb) o.append(rb); o.append(...(OUT ? outBox() : [moveBox()]), progBox(), examBox()); o.scrollTop = 0;
}
/* 記録を読んでいる間 */
function waitBox(go, t) { const o = $('over'); o.hidden = false; o.innerHTML = ''; o.append(el('h1', 'ぶっとび商店')); const b = el('div', null, 'box'); b.append(el('p', t || '前の続きを読みこみ中…')); o.append(b); setTimeout(() => { if (!b.isConnected) return; const a = el('button', '待たずに はじめる', 'sub'); a.onclick = () => { SND.init(); go(); }; o.append(a); }, 9000); }

/* ───── 外のページ: アイコンと Google ───── */
const HERE = 'https://23kentarout-sketch.github.io/boki/', slim = () => { const o = JSON.parse(JSON.stringify(SV)); o.cur = ''; return o; };
const pack = async () => { let k = await GT.enc(SV); if (k.length > 6500) k = await GT.enc(slim()); return k; };
/* 今のページ（Claudeの中）から、記録ごと外のページへ移る入口 */
function moveBox() { const w = el('div', null, 'box'); w.append(el('p', 'ホーム画面のアイコンで遊ぶ')); const a = el('a', '記録ごと、外のページへ移る', 'sub lnk'); a.target = '_blank'; a.rel = 'noopener'; a.href = HERE; if (GT.enc) pack().then(k => { a.href = HERE + '?k=' + k; }, () => { }); w.append(a, el('p', '移ったあとは、アイコンの方で遊んでね', 'note')); return w; }
function outBox() {
  const r = []; if (gmsg) { r.push(el('p', gmsg, 'gmsg')); gmsg = ''; } const w = el('div', null, 'box');
  if (!GT.alone() && !SV.app) { const b = el('button', null, 'big two2 ylw'); b.append(el('b', 'ホーム画面に足す'), el('small', 'アイコンから、すぐ開ける')); b.onclick = () => { SND.init(); SND.key(); guide(); }; r.push(b); }
  const g = el('button', SV.gd ? 'いまの記録を、Googleに残す' : 'Googleでログインして、記録を残す', 'sub'), t = new Date(SV.gd || 0), m = el('p', SV.gd ? `最後に残したのは ${md(t)} ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}` : 'スマホを替えても、続きから遊べる。無料。あなたのGoogleドライブの、このゲーム専用の場所に記録だけを置く。名前やメールは読まない', 'note');
  g.onclick = async () => { SND.init(); SND.key(); if (GT.inapp) { m.textContent = 'このアプリの中ではログインできない。SafariかChromeで開いてね'; return; } try { if (GT.live()) { g.disabled = true; await sendG(); gmsg = '記録をGoogleに残しました'; home(); } else { local(); GT.go('sync'); } } catch (e) { g.disabled = false; m.textContent = String(e && e.message || e); } }; const a = el('a', '記録の扱い'); a.href = 'policy.html'; m.append('　', a); w.append(g, m); if (GREADY) r.push(w); return r;
}
let ask0 = null; if (OUT) { addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask0 = e; }); addEventListener('appinstalled', () => { ask0 = null; SV.app = 1; local(); if (!G) home(); }); }
async function guide() {
  if (ask0) { const e = ask0; ask0 = null; return e.prompt(); } const o = $('over'); if (GT.ios) try { history.replaceState(null, '', location.pathname + '?k=' + await pack()); } catch (e) { } o.innerHTML = ''; o.append(el('h1', 'ホーム画面に足す')); const w = el('div', null, 'box gd');
  const S = (p, x = '') => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${x}>${p}</svg>`, SHR = S('<path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/>'), PLS = S('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>'), CMP = S('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>');
  const L = GT.inapp ? [['<b>SafariかChromeで、このページを開く</b>', 'このアプリの中では、足せない']] : GT.ios ? [[`画面の下か上の ${SHR} <b>共有</b>をおす`, '見つからない時は「…」の中にある'], [`${PLS} <b>「ホーム画面に追加」</b>をおす`, `無い時は、下へ動かすか「その他」。それでも無い時は、${CMP} をおしてSafariで開く`], ['右上の <b>「追加」</b>をおす']] : GT.and ? [['右上の <b>︙</b> をおす'], ['<b>「ホーム画面に追加」</b>か<b>「アプリをインストール」</b>をおす'], ['<b>「追加」</b>をおす']] : [['アドレスの欄の右にある<b>インストール</b>の印をおす', '無い時は、ブラウザのメニューの中']];
  w.innerHTML = `<ol>${L.map(([b, t]) => `<li>${b}${t ? `<small>${t}</small>` : ''}</li>`).join('')}</ol><p>これからは、できたアイコンから遊ぶ。今の記録も、いっしょに移る。</p>`; const b = el('button', 'もどる', 'sub'); b.onclick = () => { SND.key(); GT.clean(); home(); }; o.append(w, b); o.scrollTop = 0;
}

/* ───── 復習 ───── */
const cardsH = ns => `<div class="cds">${ns.map(n => { const A = ACC[n]; return `<p><b>${esc(n)}</b><em class="g${A.g}">${GN[A.g] || (A.g === 'K' ? '資産のマイナス' : '仮の置き場')}</em><span>${esc(A.d)}</span></p>`; }).join('')}</div>`;
const weak = id => { const m = SV.m[id]; return m && m.n ? m.w != null ? m.w > 0 : m.miss > 0 && m.lv < 3 : false; }, old = id => { const m = SV.m[id], t = NOW(); return !!(m && m.n) && !weak(id) && (m.lv >= 3 ? t >= m.due && m.lv < 5 || t >= m.due + 864e5 : t - m.last > 12 * 36e5); };
const rvAll = () => [...EV.filter(e => allow(e) && seen(e.id)).map(e => e.id), ...BK.filter(b => allow(b) && seen('b_' + b.id)).map(b => 'b_' + b.id)], rvQ = (ids, n) => { const r = R.sh(ids); return [...r.filter(i => EVM[i]).slice(0, n).map(id => ({ id })), ...r.filter(i => !EVM[i]).slice(0, 2).map(id => ({ b: id.slice(2) }))]; };
const rvBtn = f => { if (!rvAll().length) return null; const n = rvAll().filter(weak).length, b = el('button', n ? `復習する（まちがえた物 ${n}）` : '復習する', 'sub rvb'); b.onclick = () => { SND.init(); SND.key(); f(); }; return b; };
/* 前の日の ごほうびえらびが残っていたら、そこから */
const cont = () => { if (!SV.dl) return start(); if (!G) G = { day: SV.done.length, cnt: 0, N: 1, tip: 0, show: 0, rent: 1 }; G.star = SV.dl; deals(); };
function revMenu(back, cut) {
  const o = $('over'); o.hidden = false; o.innerHTML = ''; const h = el('h1', '復習'); h.append(el('small', cut ? '今日のつづきは、残しておく' : 'おひねりは、次の日に持っていける')); o.append(h); const all = rvAll(), W = all.filter(weak), D = all.filter(old);
  const go = (t, q) => { if (!q.length) return; if (G && !G.rv && ['play', 'ask', 'why', 'les', 'book', 'drill', 'fever', 'wait'].includes(G.mode)) save(true); paused = false; SND.sleep(false); SND.pick(); start(null, { t, q }); };
  const btn = (t, s, f, on = 1) => { const b = el('button', null, 'deal rv'); const d = el('div'); d.append(el('b', t), el('span', s)); b.append(d); b.disabled = !on; b.onclick = f; o.append(b); };
  btn('まちがえた物だけ', W.length ? `${W.length}種類。自力で2回つづけて解けたら卒業` : 'いまは無し。全部なおした！', () => go('まちがえた物だけ', rvQ(W, 10)), W.length); if (D.length) btn('忘れかけてる物', `${D.length}種類。時間がたった物`, () => go('忘れかけてる物', rvQ(D, 10))); btn('おまかせ 10人', '覚えた物から、まぜて出す', () => go('おまかせ 10人', rvQ(all, 10)));
  const fold = (t, s, kids, cls = '') => { const d = el('details', null, 'box fold ' + cls), m = el('summary'); m.append(el('b', t), el('span', s)); d.append(m, ...kids); o.append(d); return d; }, line = (n, lv, f, w) => { const b = el('button', null, 'ln' + (w ? ' w' : '')); b.append(el('span', n), el('i', lv)); b.onclick = f; return b; };
  const fs = [['もうけの紙（損益計算書）', 0], ['持ち物の紙（貸借対照表）', 1], ['科目を4つの場所に置く', 2]].filter(z => SV.fs > z[1]).map(([n, k]) => line(n, '説明から', () => go(n, [{ f: k }]))); if (SV.fl.f) fs.push(line('決算の直しから、決算書まで', '説明から', () => go('決算書まで', [{ f: 3 }]))); if (fs.length) fold('決算書', '説明から、もう1回', fs, 'hot');
  o.append(el('p', '日ごとに選ぶ（おすと、説明から もう1回）', 'cap')); const P = packN(); P.forEach((p, i) => { const ids = [...p.n, ...p.c].filter(id => EVM[id] && allow(EVM[id]) && seen(id)); if (!ids.length && !(p.b && seen('b_' + p.b))) return; const ks = ids.map(id => line(nm1(id), LVN[lvOf(id)], () => go(nm1(id), [{ id, les: 1 }, { id }, { id }]), weak(id))); if (p.b && seen('b_' + p.b)) ks.push(line(nm1('b_' + p.b), LVN[lvOf('b_' + p.b)], () => go(nm1('b_' + p.b), [{ b: p.b, les: 1 }]), weak('b_' + p.b))); const n = [...ids, ...(p.b ? ['b_' + p.b] : [])].filter(weak).length; fold(`${i + 1}日目 ${p.t}`, n ? `まちがい ${n}` : '', ks); });
  const ns = Object.keys(SV.a).filter(k => ACC[k]); if (ns.length) { const d = el('div'); d.innerHTML = cardsH(ns.sort((a, b) => 'AKXLQRO'.indexOf(ACC[a].g) - 'AKXLQRO'.indexOf(ACC[b].g))); fold('おぼえた札', `${ns.length}枚`, [d]); }
  const b = el('button', 'もどる', 'sub'); b.onclick = () => { SND.key(); back(); }; o.append(b); o.scrollTop = 0;
}
function rvNext() {
  const g = G; g.ev = null; hud(); let it = g.rv.q.shift(); if (!it && g.rev.length && (g.rv.re = (g.rv.re || 0) + 1) <= 5) { it = { id: g.rev.shift().id }; g.N++; hud(); } if (!it) return rvEnd(); const nx = () => run(g) && rvNext(), night = it.b || it.f != null || EVM[it.id].close; S0.sky = night ? 1 : 0; S0.cust = null; S0.boss = null; S0.hidePlank = false;
  if (it.b) return book(it.b, it.les).then(() => { g.cnt++; nx(); }); if (it.f != null) { if (it.f === 2) SV.fl.s = 0; if (it.f === 3) SV.fl.f = 0; return (it.f === 3 ? closing() : report(it.f)).then(() => { g.cnt = g.N; nx(); }); }
  const e = EVM[it.id]; g.phase = e.close ? 'close' : 'day'; g.resume = nx; serve({ e, close: e.close ? 1 : 0, les: it.les, rvq: 1 });
}
function rvEnd() {
  const g = G, W = rvAll().filter(weak).length; g.mode = 'judge'; S0.cust = null; S0.boss = null; S0.sky = 0; SND.luck(); SND.grow(); STAGE.burst(STAGE.W / 2, 200, 30, { k: 'candy', v: 520 }); SV.bonus = Math.round((SV.bonus || 0) + g.tip); const rk1 = rankOf(selfN()), up = rk1 > SV.rk; SV.rk = Math.max(SV.rk, rk1); save(true); autoG();
  const o = $('over'); o.hidden = false; o.innerHTML = ''; const h = el('h1', '復習 おわり！'); h.append(el('small', `おひねり ${jp(g.tip)}は、次の日に持っていく`)); o.append(h); const gr = growth(), b = el('div', null, 'box'); b.innerHTML = `<h3>できるようになった事</h3>${gr.length ? gr.map(z => `<p class="gw"><b>${esc(z[1])}</b><span>${esc(z[2])}</span></p>`).join('') : '<p>覚えてた物は、そのままキープ</p>'}<p class="note">${W ? `まちがえた物は、あと ${W}種類` : 'まちがえた物は、もう無い！'}</p>${up ? `<p class="row"><span>昇進！</span><b>${RANKS[rk1][1]}</b></p>` : ''}`; o.append(b);
  const a = el('button', SV.dl ? 'つぎの日へ' : curOf() ? `${g.day}日目の つづきへ` : `${g.day}日目へ`, 'big'); a.id = 'again'; a.onclick = () => { SND.init(); SND.pick(); cont(); }; o.append(a); const c = el('button', 'もっと復習する', 'sub'); c.onclick = () => { SND.key(); revMenu(cont); }; o.append(c); o.scrollTop = 0;
}

/* ───── 毎コマ ───── */
const tick = t => {
  requestAnimationFrame(tick); let dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (paused) return; const g = G;
  if (g) { const v = g.ev; if (g.show !== g.tip) { g.show = Math.abs(g.tip - g.show) < 6 ? g.tip : g.show + (g.tip - g.show) * Math.min(1, dt * 9); hud(); }
    if (v && (g.mode === 'play' || g.mode === 'ask')) v.t += dt; $('hintb').hidden = !(v && !v.guide && (g.mode === 'play' || g.mode === 'ask')); const k = clamp(g.cnt / g.N, 0, 1);
    if (g.mode === 'fever') $('cfill').style.transform = `scaleX(${g.fN / 10})`; else $('cfill').style.transform = `scaleX(${k})`; if (g.phase === 'day' && !g.rv) S0.sky += (k * .8 - S0.sky) * Math.min(1, dt * 2);
    g.flyT = (g.flyT || 6) - dt; if (g.flyT <= 0 && g.phase === 'day' && !S0.fever && g.mode === 'play' && v && !v.nw) { g.flyT = 9 + R() * 14; STAGE.flier(R() < .4 ? 'ufo' : 'bird'); } const want = g.phase === 'day' && !S0.fever ? clamp(g.N - g.cnt - 1, 0, 2) : 0; while (S0.line.length > want) S0.line.pop(); while (S0.line.length < want) S0.line.push({ who: R.p(Object.keys(ART.CH)) }); }
  STAGE.frame(dt);
};
fit(); STAGE.init($('bg'), $('fx')); const H0 = $('hand'); H0.addEventListener('pointerdown', downH); addEventListener('pointermove', moveH); addEventListener('pointerup', upH); addEventListener('pointercancel', upH); H0.addEventListener('contextmenu', e => e.preventDefault()); $('hintb').onclick = hint;
addEventListener('pointerdown', e => { const fb = !paused && G && !e.target.closest('button') && STAGE.tap(e.clientX, e.clientY); if (fb) { SND.luck(); SND.buzz(25); addTip(base(G.day) * .5, e.clientX, e.clientY - 26, 1); STAGE.pop(fb === 'ufo' ? 'UFOつかまえた' : '鳥つかまえた', STAGE.W / 2, e.clientY + 26, { size: 20, col: TEA }); hud(); return; } S0.px = e.clientX; S0.py = e.clientY - 40; if (G && G.skip && !paused && !e.target.closest('#pause')) G.skip(); }); addEventListener('click', () => { SND.init(); if (SV.mute) SND.set(false); });
H0.addEventListener('keydown', e => { const c = e.target.closest('.card'); if (c && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); SND.init(); fling(c, e.key === 'ArrowLeft' ? 'd' : 'c'); } }); addEventListener('keydown', e => { if (pad.press && $('hand').className === 'pad') { if (/^\d$/.test(e.key)) pad.press(e.key); else if (e.key === 'Backspace') pad.press('⌫'); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') pad.press('OK'); } });
$('pause').onclick = () => pause(true); addEventListener('resize', () => { fit(); STAGE.size(); layout(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { save(true); autoG(); if (G && !paused && !['judge', 'deal'].includes(G.mode)) pause(true); else SND.sleep(true); } else if (!paused) SND.sleep(false); }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
window.__g = { get G() { return G; }, get SV() { return SV; }, set SV(v) { SV = v; }, fling, hint, STAGE, start, M, EV, BK, PACKS, pad, fever, judge, home, revMenu, rvEnd, get paused() { return paused; } };
SND.set(!SV.mute); requestAnimationFrame(tick); boot(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
