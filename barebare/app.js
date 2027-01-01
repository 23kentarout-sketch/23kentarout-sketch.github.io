// 流れ: ホーム → 1日（型 → 客の列 → 新聞）、復習、図鑑、設定
(() => {
const ALL = {}; for (const k of 'grbtdp') for (const x of D[k]) { x.kind = k; ALL[x.i] = x; }
// はじめの数日は、遊びの種類を1つずつふやす（1日目は3つ、2日目に写真、3日目に会話、4日目に長い書類）
for (const [i, d] of Object.entries({ p1_1: 2, t1_1: 3, t2_1: 7, d3_1: 4 })) if (ALL[i]) { ALL[i].d = d; ALL[i].mv = 1; }
const LAST = 50, by = (k, d, skip) => D[k].filter(x => x.d === d && !(skip && x.mv && S.it[x.i])).map(x => x.i), star = '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.6 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21.2l1.4-7L2 9.4l7-.8z"/></svg>';
const spsOf = x => x.sp ? [x.sp] : x.kind === 'b' ? [...new Set(x.w.map(w => w[3]).filter(Boolean))] : x.q && Array.isArray(x.q) ? [...new Set(x.q.map(q => q.sp))] : x.x.map(y => y[0]);
const seenOf = f => Object.keys(S.it).filter(i => ALL[i] && f(ALL[i], S.it[i]));
const known = sp => { const s = S.sp[sp]; return s ? s.h.slice(-5).reduce((a, b) => a + b, 0) : 0; };
const mastered = sp => { const s = S.sp[sp]; return !!s && s.h.length >= 5 && known(sp) === 5; };
const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : 0;
// その日の列
const due = (d, n, kinds) => seenOf((x, r) => kinds.includes(x.kind) && x.d < d && r.k < 4 && r.d + [1, 1, 3, 7][r.k] <= d).sort((a, b) => S.it[a].k - S.it[b].k || S.it[a].d - S.it[b].d).slice(0, n);
const makeDay = d => {
  let R, G, B, P, T, X;
  if (d <= LAST) [R, G, B, P, T, X] = ['r', 'g', 'b', 'p', 't', 'd'].map(k => by(k, d, 1));
  else { const old = k => D[k].map(x => x.i).sort((a, b) => ((S.it[a] || {}).d || 0) - ((S.it[b] || {}).d || 0) || Math.random() - .5); R = old('r').slice(0, 3); G = old('g').slice(0, 4); B = old('b').slice(0, 1); P = d % 3 ? [] : old('p').slice(0, 1); T = d % 2 ? old('t').slice(0, 1) : []; X = d % 2 ? [] : old('d').slice(0, 1); }
  const extra = d > 1 && d <= LAST ? due(d, 3, S.set.mute ? 'gb' : 'grbp') : [];
  let snd = [...R, ...P, ...T]; if (S.set.mute) { S.later.push(...snd.filter(i => !S.later.includes(i))); snd = []; }
  const back = S.set.mute ? [] : S.later.splice(0, 4); const has = i => snd.includes(i);
  const r = R.filter(has), p = P.filter(has), t = T.filter(has), seq = [];
  const put = (i, o) => i && seq.push(Object.assign({ i }, o));
  put(r.shift()); put(G.shift()); put(B.shift()); put(extra.shift(), { rv: 1 }); put(r.shift()); put(G.shift()); put(p.shift()); put(extra.shift(), { rv: 1 }); put(G.shift()); put(B.shift()); put(r.shift());
  const sure = seenOf((x, q) => x.kind === 'g' && q.k > 0 && x.d < d); if (d > 2 && sure.length) put(mix(sure)[0], { real: 1, rv: 1 });
  G.forEach(i => put(i)); put(extra.shift(), { rv: 1 }); back.forEach(i => put(i)); t.forEach(i => put(i)); X.forEach(i => put(i));
  return { kind: 'day', d, n: 0, q: seq, res: [], t: null };
};
const note = (i, r, rv) => { const q = S.it[i] = S.it[i] || { k: 0, n: 0, m: 0, f: r.ok ? 1 : 0, d: 0 }; q.n++; if (r.ok) q.k = Math.min(4, q.k + 1); else { q.k = 0; q.m++; } q.d = S.day; };
// 進める
const show = id => { for (const x of ['home', 'sheet']) $(x).hidden = x !== id; };
const dots = run => { $('dots').innerHTML = run.q.map((x, n) => `<i class="${n < run.n ? (run.res[n] ? 'y' : 'n') : n === run.n ? 'now' : ''}"></i>`).join(''); };
const need = e => e.real || !ALL[e.i] ? 0 : { r: 2, p: 3 }[ALL[e.i].kind] || 1;
const goal = R => { const seen = {}; let a = 0, b = 0; R.got = R.got || {}; for (const e of R.q) if (!seen[e.i]) { seen[e.i] = 1; a += need(e); b += Math.min(need(e), R.got[e.i] || 0); } return [b, a]; };
const count = (R, pop, live = 0) => { let [b, a] = goal(R); b = Math.min(a, b + live); const c = $('cnt'); c.innerHTML = `<small>つかまえた</small>${FACE}<b>${b}</b><span>/${a}</span>`; if (pop) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } };
const go = async key => {
  const R = S[key]; window.PLAYING = 1; show(null); $('hday').textContent = R.kind === 'day' ? `${R.d}日目` : 'ふくしゅう'; setCombo(); gauge0(); $('bg').innerHTML = bgSvg(Math.min(50, S.day)); $('vis').innerHTML = ''; $('panel').innerHTML = '';
  if (R.t) today = Object.assign(today, R.t); else today = { c: 0, bad: {}, good: {}, l: [0, 0], w: 0 };
  try {
    while (R.n < R.q.length) {
      dots(R); const e = R.q[R.n], it = ALL[e.i]; if (!it) { R.n++; continue; } count(R);
      if (S.set.mute && 'rpt'.includes(it.kind)) { if (!S.later.includes(e.i)) S.later.push(e.i); R.q.splice(R.n, 1); continue; }
      if (e.again && !e.told) { e.told = 1; await card(`<h2>${'rp'.includes(it.kind) ? 'にげた宇宙人が' : 'さっきの宇宙人が'} もどってきた</h2><p class="ja">さっき まちがえた問題。こんどこそ つかまえろ。</p>`); }
      await tutor(it.kind); if (it.kind === 'g' && R.kind === 'day' && !R.tip) { const t = D.tip.find(x => x.d === R.d); if (t) await tip(t, R.d); R.tip = 1; save(); }
      let live = 0; window.onCaught = () => { const g = R.got[e.i] || 0; live++; if (!e.real && live > g) count(R, 1, live - g); };
      const r = await window['enc_' + it.kind](it, { rv: e.rv || e.again, real: e.real, day: R.kind === 'day' ? Math.min(R.d, LAST) : 30 });
      R.res[R.n] = r.ok ? 1 : 0; R.got = R.got || {}; R.got[e.i] = Math.max(R.got[e.i] || 0, r.c || 0); count(R); if (!e.real) note(e.i, r); R.n++; if (!r.ok && !e.real && (e.again || 0) < 2 && 'rgp'.includes(it.kind)) R.q.push({ i: e.i, again: (e.again || 0) + 1 });
      R.t = today; save();
    }
    dots(R); R.kind === 'day' ? finish(R) : endRev(R);
  } catch (x) { if (!(x instanceof Gone)) throw x; }
};
const tip = (t, d) => card(`<div class="who">${alien(t.sp)}<div><h2>${t.t}</h2><p>${d <= LAST ? `きょうの宇宙人のボロ<br>` : ''}<b>${SP[t.sp][0]}</b></p></div></div><div class="ox"><div>${esc(t.x).replace(/\[(.+?)\]/, '<s>$1</s>')}</div><div>${esc(t.x).replace(/\[(.+?)\]/, (m, a) => `<b>${esc(t.a)}</b>`)}</div></div><p class="ja">${t.j}</p><p class="why">${t.b.replace(/-[a-z]+(?: \/ -[a-z]+)?/g, '<span style="white-space:nowrap">$&</span>')}</p>`);
// 1日の終わり
const finish = R => {
  const firsts = R.q.map((e, n) => e.again ? null : R.res[n]).filter(x => x !== null), rate = firsts.length ? firsts.reduce((a, b) => a + b, 0) / firsts.length : 1, st = rate >= .85 ? 3 : rate >= .6 ? 2 : 1;
  const prev = S.log[R.d - 1], t = today, g = [], [gc, ga] = goal(R);
  const fixed = R.q.filter((e, n) => e.rv && !e.real && R.res[n] && S.it[e.i].m > 0).length;
  const sp = Object.keys(t.good).filter(k => mastered(k) && !(S.ms || {})[k]); S.ms = S.ms || {}; sp.forEach(k => S.ms[k] = R.d);
  sp.slice(0, 2).forEach(k => { const f = S.sp[k].f, a = f.reduce((x, y) => x + y, 0); g.push([SP[k][0], a < f.length ? `はじめの${f.length}回は${a}回だけ → いまは5回つづけて見やぶった` : '5回つづけて見やぶった']); });
  if (t.l[1]) g.push([`${t.l[0]} / ${t.l[1]}`, `1回聞いただけで分かった${prev && prev.l && prev.l[1] ? `（きのう ${prev.l[0]} / ${prev.l[1]}）` : ''}`]);
  if (t.w) g.push([`${t.w}語`, `1分に読めた速さ${S.wpm.length > 1 ? `（はじめは ${S.wpm[0]}語）` : ''}。本番の目安は150語`]);
  if (fixed) g.push([`${fixed}問`, '前にだまされた物を、きょうは自分で見やぶった']);
  const w = Object.keys(S.words || {}).length; if (w) g.push([`${w}語`, `意味を見ずに分けられた言いかえ${prev && prev.w0 ? `（きのう ${prev.w0}語）` : ''}`]);
  const re = R.q.filter((e, n) => e.again && R.res[n]).length; if (re) g.push([`${re}問`, 'まちがえたあと、自力で解き直せた']);
  const old = S.log[R.d]; S.log[R.d] = { s: Math.max(st, old ? old.s : 0), l: t.l, w: t.w, w0: w, c: t.c }; const isNew = R.d === S.day; if (isNew) S.day++; S.cur = null; save();
  const bad = Object.entries(t.bad).sort((a, b) => b[1] - a[1])[0], hk = st === 3 || !bad ? null : bad[0], hl = hk ? NEWS[hk] : GOOD[R.d % GOOD.length], face = hk || Object.entries(t.good).sort((a, b) => b[1] - a[1])[0]?.[0] || 'oum';
  const nx = D.tip.find(x => x.d === S.day), skip = isNew && rate >= .9 && S.day < LAST - 1;
  window.PLAYING = 0; sheet(null, `<h2 class="cl">${R.d}日目 おわり！</h2><div class="stars">${[1, 2, 3].map(i => star.replace('<svg', `<svg class="${i <= st ? 'y' : ''}" style="animation-delay:${i * .18}s"`)).join('')}</div><p class="ask big2">${FACE}<span>${ga}ひき中 <b>${gc}ひき</b> つかまえた</span></p><p class="sub">${gc < ga ? `にげた${ga - gc}ひきは、また もどってくる` : '1ぴきも にがさなかった'}${S.best > 4 ? `。最高 ${S.best}れんぞく正解` : ''}</p>
   <h3>きょう できるようになった事</h3><div class="gw">${g.map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('') || '<p class="ja">あした、きょうの問題がもう1回来る。そこで正解できたら本物。</p>'}</div>
   <div class="news"><div class="mast"><b>地球新聞</b><span>${R.d}日目 ${PLACES[Math.min(4, Math.floor((R.d - 1) / 10))][0]}版</span></div><div class="hl"><div><h2>${hl[0]}</h2><p class="ja">${hl[1]}</p></div>${alien(face)}</div></div>
   ${bad ? `<h3>まだ まちがえやすい相手</h3><div class="who" style="display:flex;gap:12px;align-items:center"><div class="dx" style="flex:none">${alien(bad[0])}</div><p class="ja"><b>${SP[bad[0]][0]}</b><br>${SP[bad[0]][6]}</p></div>` : ''}
   ${nx ? `<p class="why">つぎは「${nx.t}」。${S.day % 10 === 1 ? `持ち場が${PLACES[(S.day - 1) / 10][0]}に変わる。` : ''}</p>` : S.day > LAST ? '<p class="why">50日分の型を全部見た。ここからは、全部がまざって来る。</p>' : ''}
   <button class="btn sun wide" id="nx">${isNew ? 'つぎの日へ' : 'ホームへ'}</button>${skip ? `<button class="btn small wide" id="sk">かんたんすぎた。1日とばす</button>` : ''}<button class="btn small wide" id="hm">きょうは ここまで</button>`);
  sfx.fan(); $('nx').onclick = () => { unlock(); isNew ? start() : home(); }; $('hm').onclick = home; if (skip) $('sk').onclick = () => { S.day++; save(); unlock(); start(); };
};
const endRev = R => { const firsts = R.q.map((e, n) => e.again ? null : R.res[n]).filter(x => x !== null), a = firsts.reduce((x, y) => x + y, 0); S.rev = null; save(); window.PLAYING = 0; sfx.fan(); sheet('ふくしゅう おわり', `<div class="stats" style="grid-template-columns:1fr 1fr"><div><b>${a} / ${firsts.length}</b>1回で見やぶった</div><div><b>${today.c}ぴき</b>つかまえた</div></div>${R.sp ? `<div class="dx" style="justify-self:center;width:140px">${alien(R.sp)}<b>${SP[R.sp][0]}</b>${lv(R.sp)}</div>` : ''}<button class="btn sun wide" id="nx">もう1回 ふくしゅう</button><button class="btn wide" id="hm">ホームへ</button>`, review); $('nx').onclick = review; $('hm').onclick = home; };
const start = () => { if (!S.cur) S.cur = makeDay(S.day); save(); pack(Math.min(S.day, LAST)); go('cur'); };
// 紙
const sheet = (t, h, back) => { const e = $('sheet'); e.innerHTML = `<div class="wrap">${t ? `<div class="top"><button class="btn small" id="bk">もどる</button><h2>${t}</h2></div>` : ''}${h}</div>`; show('sheet'); e.scrollTop = 0; if (t) $('bk').onclick = () => (back || home)(); };
const lv = sp => `<div class="st">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= known(sp) ? 'y' : ''}"></i>`).join('')}</div>`;
const dex = () => { const n = spKeys.filter(k => S.sp[k] && S.sp[k].c).length; sheet('星人ずかん', `<p class="ja">${n} / ${spKeys.length}種類。さわると、見やぶり方が読める。緑の印は、さいきん5回のうち1回で見やぶれた数。</p><div class="dex">${spKeys.map(k => { const s = S.sp[k], on = s && (s.c || s.h.length); return `<button class="dx ${on ? '' : 'no'}" data-k="${k}">${alien(k, S.gold[k])}<b>${on ? SP[k][0] : '？？？'}</b>${on ? `${s.c}ぴき${lv(k)}` : ''}</button>`; }).join('')}</div>`); $('sheet').querySelector('.dex').onclick = async e => { const b = e.target.closest('.dx:not(.no)'); if (!b) return; const k = b.dataset.k, s = S.sp[k]; await card(whoCard(k, `「${SP[k][5]}」`) + `<p class="why">${SP[k][6]}</p><p class="ja">はじめの${s.f.length}回は ${s.f.reduce((a, c) => a + c, 0)}回、さいきんの${Math.min(5, s.h.length)}回は ${known(k)}回、1回で見やぶった。${S.gold[k] ? `金の${SP[k][0]}も ${S.gold[k]}ぴき。` : ''}</p>`).catch(() => {}); }; };
// 復習。種類、日、まちがえた物から自分で選ぶ
const begin = (ids, o = {}) => { if (S.set.mute) ids = ids.filter(i => !'rpt'.includes(ALL[i].kind)); if (!ids.length) return card('<h2>いまは無い</h2><p class="ja">音なしの時は、聞き取りの問題は出ない。</p>').catch(() => {}); S.rev = Object.assign({ kind: 'rev', n: 0, q: ids.map(i => ({ i, rv: 1 })), res: [], t: null }, o); save(); unlock(); go('rev'); };
const review = () => {
  const miss = seenOf((x, r) => r.m > 0 && r.k < 2).sort((a, b) => S.it[b].m - S.it[a].m), sps = spKeys.filter(k => S.sp[k] && S.sp[k].h.length).sort((a, b) => known(a) - known(b)), days = Object.keys(S.log).map(Number).filter(d => d <= LAST);
  sheet('ふくしゅう', `${S.rev ? '<button class="btn sea wide" id="rc">ふくしゅうの つづきから</button>' : ''}<button class="btn sun wide" id="rm" ${miss.length ? '' : 'disabled style="opacity:.4"'}>まちがえた物だけ（${miss.length}問）</button>
   <h3>苦手な星人から選ぶ</h3>${sps.length ? `<div class="dex">${sps.map(k => `<button class="dx" data-k="${k}">${alien(k)}<b>${SP[k][0]}</b>${lv(k)}</button>`).join('')}</div>` : '<p class="ja">1日目を遊ぶと、ここに出てくる。</p>'}
   <h3>前の日を もう1回</h3><div class="days">${Array.from({ length: Math.max(5, Math.ceil(Math.min(LAST, S.day) / 5) * 5) }, (_, i) => i + 1).map(d => `<button data-d="${d}" ${days.includes(d) ? '' : 'disabled'}>${d}<small>${'★'.repeat((S.log[d] || {}).s || 0)}</small></button>`).join('')}</div>
   <h3>見やぶり方を読み直す</h3><div class="wl">${D.tip.filter(t => t.d < S.day || (S.cur && t.d <= S.day)).reverse().map(t => `<div data-t="${t.d}" style="cursor:pointer;padding:9px 0"><span style="flex:1">${t.t}</span><span style="flex:none;color:#56636c">${t.d}日目</span></div>`).join('') || '<p class="ja">まだ無い。</p>'}</div>`);
  const e = $('sheet'); if (S.rev) $('rc').onclick = () => { unlock(); go('rev'); }; $('rm').onclick = () => begin(miss.slice(0, 10), { t: null });
  e.querySelectorAll('.dx').forEach(b => b.onclick = () => { const k = b.dataset.k; begin(mix(seenOf(x => spsOf(x).includes(k))).sort((a, c) => S.it[a].k - S.it[c].k).slice(0, 6), { sp: k }); });
  e.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const d = +b.dataset.d; begin('rgbptd'.split('').flatMap(k => by(k, d)), { dd: d }); }); e.querySelectorAll('[data-t]').forEach(b => b.onclick = () => tip(D.tip.find(t => t.d === +b.dataset.t), 99).catch(() => {}));
};
// 設定
const sound = async first => {
  const t = h => sheet(first ? null : '音だめし', h, set);
  t(`<h3 style="text-align:center;font-size:24px;margin-top:20vh">${first ? 'まず、音が出るか ためす' : '英語の声が鳴るか試す'}</h3><p class="ja" style="text-align:center">英語の声を聞くゲームです。イヤホンがおすすめ。</p><button class="btn sun wide" id="a1">声を鳴らす</button><button class="btn small wide" id="a2">${first ? 'いまは音を出せない（読む方だけで始める）' : 'もどる'}</button>`);
  const ask = async () => { unlock(); $('a1').textContent = '…'; const r = await say('sys0'); t(`<h3 style="text-align:center;font-size:24px;margin-top:20vh">${r === false ? 'うまく鳴らなかった' : '「Good morning, officer.」と聞こえた？'}</h3><button class="btn sea wide" id="b1">聞こえた</button><button class="btn wide" id="b2">聞こえない。ほかの鳴らし方を試す</button><button class="btn small wide" id="b3">もう1回 鳴らす</button>${first ? '<button class="btn small wide" id="b4">音なしで始める</button>' : ''}`);
    $('b1').onclick = () => { S.set.mute = 0; S.ear = 1; save(); first ? story() : set(); }; $('b2').onclick = () => { S.set.voice = S.set.voice === 'el' ? 'ac' : 'el'; setVoiceMode(S.set.voice); save(); ask(); }; $('b3').onclick = ask; if (first) $('b4').onclick = () => { S.set.mute = 1; S.ear = 1; save(); story(); }; };
  $('a1').onclick = ask; $('a2').onclick = () => { if (!first) return set(); S.set.mute = 1; S.ear = 1; save(); story(); };
};
const story = async () => { try { await card(`<div class="st3"><div class="v">${human('hero7', 'M')}</div><svg viewBox="0 0 24 24" class="ar"><path d="M4 12h14M13 6l6 6-6 6"/></svg><div class="v">${alien('hin').replace('class="al"', '')}</div></div><h2>きみの仕事は、人間に化けた宇宙人を つかまえる事</h2><p class="ja">見た目では わからない。でも、<b>ことばにボロが出る。</b></p><p class="ja">1日分を全部つかまえて、★3つを目ざそう。</p><p class="ja"><b>まず日本語で、1回れんしゅう。</b></p>`); start(); } catch (e) { if (!(e instanceof Gone)) throw e; } };
const set = () => { sheet('せってい', `<div class="opt"><p>音なしで遊ぶ<small>電車の中など。聞き取りの客は、あとの日に回る</small></p><button class="btn small ${S.set.mute ? 'sea' : ''}" id="m1">${S.set.mute ? 'オン' : 'オフ'}</button></div><div class="opt"><p>効果音</p><button class="btn small ${S.set.sfx ? 'sea' : ''}" id="m2">${S.set.sfx ? 'オン' : 'オフ'}</button></div><div class="opt"><p>音だめし<small>声が鳴らない時はここ</small></p><button class="btn small" id="m3">ひらく</button></div><div class="opt"><p>記録<small>${cloudState() === 'on' ? 'この端末と、自分だけの置き場の両方に残っている' : 'この端末に残っている'}</small></p></div><div class="opt" style="display:block"><p>持ち場を選ぶ<small>かんたんすぎる時は、先の場所から始められる。前の場所にもいつでももどれる</small></p><div class="days" style="margin-top:8px">${PLACES.map(([n], i) => `<button data-p="${i}" style="font-size:13px;${Math.min(4, Math.floor((S.day - 1) / 10)) === i ? 'background:var(--sun)' : ''}">${n}</button>`).join('')}</div></div><div class="opt"><p>最初からやり直す<small>記録が全部消える。もどせない</small></p><button class="btn small" id="m4">消す</button></div><p class="ja" style="color:#56636c;font-size:13px">問題、解説、絵は全部このゲームのために新しく作った物です。英語の声はコンピューターの声です（Kokoro-82M、Apache 2.0。カナダとオーストラリアの話し手は VCTK の録音から作られた声、CC BY 4.0）。TOEIC は ETS の登録商標で、このゲームは ETS や IIBC とは関係ありません。点が必ず上がる事を約束する物ではありません。</p>${window.outNote || ''}`);
  $('m1').onclick = () => { S.set.mute = S.set.mute ? 0 : 1; save(); set(); }; $('m2').onclick = () => { S.set.sfx = S.set.sfx ? 0 : 1; save(); set(); }; $('m3').onclick = () => sound(0); $('sheet').querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const i = +b.dataset.p; if (Math.min(4, Math.floor((S.day - 1) / 10)) === i) return; let d = i * 10 + 1; while (S.log[d] && d < i * 10 + 10) d++; S.day = d; S.cur = null; save(); set(); }); let sure = 0; $('m4').onclick = () => { if (!sure) { sure = 1; $('m4').textContent = '本当に消す'; $('m4').classList.add('coral'); return; } wipe(); home(); }; };
// ホームの見本。人間 → 英語がおかしい → バレバレ → 吸いこまれる、をくり返す
const ACTS = [['hero7', 'M', 'hin', 'I ', 'are', ' a human.'], ['lady3', 'W', 'kaz', 'I am two ', 'human', '.'], ['man12', 'M', 'dou', 'I like ', 'eat', ' lunch.'], ['lady9', 'W', 'jis', 'I ', 'eat', ' pizza yesterday.']];
const attract = async () => {
  const e = $('att'); if (!e) return; const ok = () => e.isConnected && !$('home').hidden, w = ms => new Promise(r => setTimeout(r, ms));
  for (let n = 0; ok(); n++) {
    const [h, x, sp, a, b, c] = ACTS[n % 4]; e.innerHTML = `<div class="v"><div class="fig">${human(h, x)}${alien(sp)}</div><div class="bub en">${a}<i>${b}</i>${c}</div></div>`; const v = e.firstChild;
    await w(1500); if (!ok()) return; v.querySelector('.bub').classList.add('bad'); await w(900); if (!ok()) return; v.querySelector('.bub').remove(); v.classList.add('bust'); e.insertAdjacentHTML('beforeend', '<b class="bb">バレバレ！</b>'); await w(1100); if (!ok()) return; v.classList.add('suck'); await w(700);
  }
};
// ホーム
const home = window.onLoaded = () => {
  window.PLAYING = 0; hush(); const c = S.cur, left = c ? c.q.length - c.n : 0, d = Math.min(LAST, S.day), nw = S.day === 1 && !Object.keys(S.it).length;
  $('home').innerHTML = `<div class="wrap"><div class="pic">${bgSvg(S.day, 0)}<div id="att"></div><div class="dk"></div><h1>バレバレ星人</h1></div>
   <div class="low"><p class="tag2">人間に化けた<b>宇宙人</b>を、<br>英語のまちがいで見つけて つかまえる</p><button class="btn sun wide" id="st">${c ? `${c.d}日目の つづきから<br><small style="font-size:13px">あと${left}組</small>` : S.day === 1 ? 'はじめる' : `${S.day}日目を はじめる`}</button><div id="appbox"></div><div class="tri"><button class="btn" id="rv" ${nw ? 'hidden' : ''}>ふくしゅう</button><button class="btn" id="dx" ${nw ? 'hidden' : ''}>ずかん</button><button class="btn ${nw ? 'small' : ''}" id="se" ${nw ? 'style="grid-column:1/-1"' : ''}>せってい</button></div>${S.day > 1 ? `<div class="stats"><div><b>${spKeys.filter(mastered).length}/${spKeys.length}</b>見やぶれる宇宙人</div><div><b>${Object.keys(S.words || {}).length}</b>言いかえの語</div><div><b>${avg(S.wpm.slice(-3)) || '－'}</b>語 / 1分で読む</div></div><div><div class="bar"><i style="width:${(Math.min(S.day, 51) - 1) * 2}%"></i></div><p class="sub" style="margin-top:4px">${PLACES[Math.floor((d - 1) / 10)][0]}の担当　${Math.min(50, S.day - 1)} / 50日</p></div>` : '<p class="sub">1日10分くらい。途中でやめても続きから</p>'}</div></div>`;
  show('home'); $('home').scrollTop = 0; $('st').onclick = () => { unlock(); S.ear ? start() : sound(1); }; $('rv').onclick = review; $('dx').onclick = dex; $('se').onclick = set; attract(); window.outBox && outBox($('appbox'));
};
$('menu').onclick = () => { leave(); home(); };
setVoiceMode(S.set.voice); home(); document.addEventListener('pointerdown', () => unlock(), { passive: true }); window.BB = { ALL, makeDay, start, home, review };
})();
