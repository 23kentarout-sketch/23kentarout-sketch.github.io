// 1組ずつの遊び。どれも { ok: 1回で見やぶれた, ... } を返す
(() => {
const $ = window.$ = i => document.getElementById(i);
const esc = window.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// やめたあとは、待っていた続きを動かさない
let run = 0; const wait = window.wait = ms => { const my = run; return new Promise(r => setTimeout(() => { if (my === run) r(); }, window.FAST ? 0 : ms)); };
const mix = window.mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
class Gone extends Error {} window.Gone = Gone;
window.leave = () => { run++; window._dead = 1; hush(); window._dead = 0; $('card').hidden = true; $('app').classList.remove('tut'); document.querySelectorAll('.jg,.fever').forEach(x => x.remove()); $('shout').innerHTML = ''; gauge0(); (window._rej || []).splice(0).forEach(f => f(new Gone())); };
window._rej = [];
const live = f => new Promise((ok, no) => { _rej.push(no); f(v => { _rej = _rej.filter(x => x !== no); ok(v); }); });
const EAR = '<span class="ear"><i></i><i></i><i></i><i></i><i></i></span>';
const MINI = id => S.set.mute ? '' : `<button class="mini" data-say="${id}" aria-label="もう1回聞く">${EAR}</button>`;
const panel = h => { $('panel').innerHTML = h; $('panel').scrollTop = 0; };
const size = c => { const a = $('app'), t = a.classList.contains('tut'); a.className = c || ''; if (t) a.classList.add('tut'); };
const miniOn = e => { const b = e.target.closest('[data-say]'); if (!b) return false; e.stopPropagation(); document.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); say(b.dataset.say).then(() => b.classList.remove('on')); return true; };
// 札（説明）。どこかをさわると消える
window.card = (h, cls = '') => live(ok => { const c = $('card'); c.className = cls; c.innerHTML = `<div class="in">${h}<div class="next">どこでもタップで つぎへ</div></div>`; c.hidden = false; c.scrollTop = 0; const t = Date.now(); c.onclick = e => { if (miniOn(e) || (!window.FAST && Date.now() - t < 380)) return; c.hidden = true; c.onclick = null; hush(); ok(); }; });
const tapOn = (root, sel) => live(ok => { root.onclick = e => { if (miniOn(e)) return; const b = e.target.closest(sel); if (!b || b.disabled || b.classList.contains('x')) return; root.onclick = null; ok(b); }; });
const goOn = (el = $('panel')) => live(ok => { const t = Date.now(); el.onclick = e => { if (miniOn(e) || (!window.FAST && Date.now() - t < 300)) return; el.onclick = null; hush(); ok(); }; });
const shout = async (t, c = '') => { $('shout').innerHTML = `<b class="${c}">${t}</b>`; await wait(620); };
// 正解は ◯、まちがいは ✕。どの遊びでも、えらんだ直後に同じ形で出す。音が無くてもわかる
const RING = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="38"/></svg>', CROSS = '<svg viewBox="0 0 100 100"><path d="M20 20 L80 80"/><path d="M80 20 L20 80"/></svg>';
window.judge = async (ok, t, ms) => { const e = document.createElement('div'); e.className = 'jg ' + (ok ? 'ok' : 'ng'); e.setAttribute('role', 'status'); e.innerHTML = (ok ? RING : CROSS) + `<b>${t || (ok ? '正解！' : 'まちがい！')}</b>`; document.querySelectorAll('.jg').forEach(x => x.remove()); $('app').append(e); ok ? sfx.pin() : sfx.bu(); try { navigator.vibrate && navigator.vibrate(ok ? 30 : [60, 50, 60]); } catch (x) {} setTimeout(() => e.remove(), (ms || 900) + 250); await wait(ms || 900); };
const badge = (el, ok) => el && el.insertAdjacentHTML('beforeend', `<i class="bd ${ok ? 'ok' : 'ng'}">${ok ? RING : CROSS}</i>`);
const TRI = '<svg viewBox="0 0 100 100"><path d="M50 16 L90 84 L10 84 Z" stroke-linejoin="round"/></svg>';
const res = (ok, t) => `<div class="res ${ok === 2 ? 'mi' : ok ? 'ok' : 'ng'}">${ok === 2 ? TRI : ok ? RING : CROSS}<b>${t}</b></div>`;
const who = (sp, t) => `<div class="who">${alien(sp)}<div><h2>${SP[sp][0]}</h2><p>${t || `「${SP[sp][5]}」`}</p></div></div>`;
window.whoCard = who;
// 客
const mkV = (k, sp, seed, sex, gold) => `<div class="v" data-k="${k}"><div class="fig">${human(seed, sex)}${sp ? alien(sp, gold) : ''}</div></div>`;
const vEl = k => $('vis').querySelector(`[data-k="${k}"]`);
const talk = async (k, id) => { const v = vEl(k); v && v.classList.add('talk'); const r = await say(id); v && v.classList.remove('talk'); return r; };
const caught = (sp, gold) => { if (!S.seen || $('app').classList.contains('tut')) return; const s = S.sp[sp] = S.sp[sp] || { c: 0, h: [], f: [] }; s.c++; today.c++; window.onCaught && onCaught(); if (gold) { S.gold[sp] = (S.gold[sp] || 0) + 1; } };
const mark = window.mark = (sp, ok) => { const s = S.sp[sp] = S.sp[sp] || { c: 0, h: [], f: [] }; s.h.push(ok ? 1 : 0); if (s.h.length > 8) s.h.shift(); if (s.f.length < 5) s.f.push(ok ? 1 : 0); if (!ok) today.bad[sp] = (today.bad[sp] || 0) + 1; else today.good[sp] = (today.good[sp] || 0) + 1; };
window.today = { c: 0, bad: {}, good: {}, l: [0, 0], w: 0 };
const isGold = () => Math.random() < .07;
const bust = async (v, sp, gold, quick) => {
  const r = v.getBoundingClientRect(), s = $('stage').getBoundingClientRect(); $('tube').style.left = r.left + r.width / 2 - s.left + 'px';
  v.classList.add('bust'); gold ? sfx.gold() : sfx.bust(); v.insertAdjacentHTML('beforeend', `<div class="name">${gold ? '金の' : ''}${SP[sp][0]}</div>`); caught(sp, gold);
  await wait(quick ? 620 : 860); v.classList.add('suck'); sfx.suck(); await wait(quick ? 330 : 480); v.style.visibility = 'hidden'; $('tube').style.left = '';
};
const combo = ok => { if (ok) { S.combo++; S.best = Math.max(S.best, S.combo); } else S.combo = 0; $('tube').classList.toggle('hot', S.combo >= 10); if (ok && S.combo && S.combo % 10 === 0) { sfx.gold(); const t = document.createElement('div'); t.className = 'fever'; t.innerHTML = `<b>${S.combo}れんぞく！</b>` + Array.from({ length: 26 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#ffd23f', '#ff5a4e', '#20a39e', '#fff'][i % 4]};animation-delay:${Math.random() * .4}s"></i>`).join(''); $('app').append(t); setTimeout(() => t.remove(), 1700); } setCombo(ok); };
const setCombo = window.setCombo = pop => { const c = $('combo'); c.textContent = S.combo > 1 ? S.combo + 'れんぞく' : ''; if (pop && S.combo > 1) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } };
const how = async (k, h) => { if (S.seen[k]) return; await card(h); S.seen[k] = 1; save(); };

// 声の代わりに出す吹き出し（れんしゅうは日本語の文字、本番は声だけ）
const again = t => { let e = document.querySelector('#panel .mis .sub, #panel .bq span'); const m = document.querySelector('#panel .mis'); if (!e && m) { m.insertAdjacentHTML('beforeend', '<p class="sub"></p>'); e = m.lastChild; } if (e) { e.innerHTML = `<b>${t}</b>`; e.classList.add('ag'); } };
const bub = (v, t) => { if (!v) return; v.querySelectorAll('.bub').forEach(x => x.remove()); if (t) v.insertAdjacentHTML('beforeend', `<div class="bub">${esc(t)}</div>`); };
const FACE = '<svg class="face" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c6 0 9 4 9 9 0 6-4 9-9 9s-9-3-9-9c0-5 3-9 9-9z" fill="#4fd08a" stroke="#23303a" stroke-width="2"/><circle cx="8.5" cy="11" r="3" fill="#fff"/><circle cx="15.5" cy="11" r="3" fill="#fff"/><circle cx="8.5" cy="11" r="1.4" fill="#23303a"/><circle cx="15.5" cy="11" r="1.4" fill="#23303a"/><path d="M8 16q4 3 8 0" fill="none" stroke="#23303a" stroke-width="2" stroke-linecap="round"/></svg>';
window.FACE = FACE;
const mission = (a, b) => `<div class="mis"><p class="ask">${FACE}<span>${a}</span></p>${b ? `<p class="sub">${b}</p>` : ''}</div>`;
// はじめての遊びは、日本語で1回やってみる
const TUT = {
  r: { i: 'r0_1', q: '駅は どこ？', a: 'まっすぐ行って 右です', x: [['hai', 'はい、そうです'], ['zure', '7時15分です']], v: 'MWMW', y: '「どこ？」に場所を答えたのは1人だけ。こんなふうに、返事がずれた人が宇宙人。' },
  g: { i: 'g0_1', sp: 'hin', a: 'わたしは とても ', w: '美しい', b: ' です。', x: ['美しさ', '美しく'], y: '宇宙人は、ことばの形をまちがえる。英語の書類でも、同じボロが出る。' },
  b: { i: 'b0_1', t: '買う', j: '', w: [['購入する', '', 1], ['売る', '', 0, 'han'], ['手に入れる', '', 1], ['飼う', '', 0, 'nis']], y: '宇宙人は、意味のちがう荷物をまぜて持ってくる。全部分けると正体がばれる。' }
};
window.tutor = async k => { if (!TUT[k] || S.seen['T' + k]) return; $('app').classList.add('tut'); try { await window['enc_' + k](TUT[k], { tut: 1, day: 1 }); S.seen['T' + k] = 1; save(); } finally { $('app').classList.remove('tut'); } };

// ── 返事（3人のうち2ひき）と写真（4人のうち3びき）。宇宙人の顔をさわって、つかまえる
const PIKI = ['', '1ぴき', '2ひき', '3びき'];
window.enc_r = window.enc_p = async (it, o) => {
  const cam = !!it.s, tut = o.tut, ks = cam ? 'abcd' : 'abc', ps = [{ k: 'a', t: it.a, j: it.ja, ok: 1 }, ...it.x.map(([sp, t, j], i) => ({ k: 'bcd'[i], sp, t, j }))];
  size(cam ? 'mid' : 'talk');
  if (cam) await how('P', `<h2>写真とちがう事を言うのが 宇宙人</h2><p class="ja">1枚の写真を、4人が英語で説明する。本当の事を言うのは1人だけ。</p><p class="ja"><b>うそを言った3びきを つかまえろ。</b></p>`);
  const ord = mix(ps); ord.forEach(p => p.g = !tut && isGold());
  $('vis').innerHTML = ord.map(p => mkV(p.k, p.sp, it.i + p.k + (o.rv ? S.day : ''), it.v[cam ? ks.indexOf(p.k) : 1 + ks.indexOf(p.k)], p.g)).join('');
  ord.forEach((p, n) => vEl(p.k).insertAdjacentHTML('beforeend', `<span class="abc ${tut ? '' : 'vo'}" data-r="${p.k}">${'ABCD'[n]}${tut ? '' : EAR}</span>`));
  const gone = new Set(), left = () => ord.filter(p => p.sp && !gone.has(p.k));
  const goal = () => `${cam ? 'うその人' : '変な返事の人'}を タップ <em>あと${PIKI[left().length]}</em>`;
  panel((cam ? `<div class="photo">${scene(it.s)}</div>` : '') + mission(goal(), cam ? '写真とちがう話は宇宙人。<b>人間をさわると にげられる</b>' : '質問に合わない返事は宇宙人。<b>人間をさわると にげられる</b>') +
    (tut ? `<div class="qq">質問 <b>${esc(it.q)}</b></div>` : `<div class="rep">${cam ? '' : `<button class="btn small play" id="qb" data-q="1">${EAR} 質問をもう1回</button>`}<button class="btn small play" data-all="1">${EAR} 全部もう1回</button></div><p class="sub">頭の上の ${cam ? 'A B C D' : 'A B C'} をさわると、その人だけ聞き直せる</p>`));
  const P = $('panel'), un = new Set(ord.map(p => p.k)); const picks = []; let fled = 0, over = 0, miss = 0, rep = 0, tok = 0, caughtN = 0;
  const lit = (b, f) => { document.querySelectorAll('#app .on').forEach(x => x.classList.remove('on')); b && b.classList.add('on'); return f.then(r => { b && b.classList.remove('on'); return r; }); };
  const play1 = k => { un.delete(k); return k === 'q' ? lit($('qb'), say(it.i + 'q')) : lit(vEl(k).querySelector('.abc'), talk(k, it.i + k)); };
  if (tut) { await wait(350); for (const p of ord) { bub(vEl(p.k), p.t); sfx.tap(); await wait(420); } un.clear(); }
  else P.onclick = e => { const b = e.target.closest('[data-q],[data-all]'); if (!b) return; tok++; if (!un.size) rep++; if (b.dataset.all) { ord.forEach(p => un.add(p.k)); seq(1).catch(() => {}); } else play1('q').then(r => r && seq(0)).catch(() => {}); };
  // 1人ずつ順番に。とちゅうで1ぴきつかまえても、まだ話していない人は続けて話す
  const seq = async q => { if (!un.size || over) return; const my = ++tok; await wait(q ? 450 : 250); for (const k of [...(q && !cam ? ['q'] : []), ...ord.map(p => p.k)]) { if (my !== tok) return; if (k !== 'q' && (!un.has(k) || gone.has(k))) continue; const r = await play1(k); if (r === false) { await card('<h2>音が鳴らなかった</h2><p class="ja">下のボタンをさわると鳴る。だめなら、設定の「音だめし」で鳴らし方を変えてみて。</p>'); un.clear(); return; } if (my !== tok) return; await wait(k === 'q' ? 380 : 260); } };
  if (!tut) seq(1).catch(() => {});
  while (left().length) {
    const hit = await tapOn($('vis'), '.v:not(.out) .vo, .v:not(.out)'); tok++; if (hit.dataset.r) { if (!un.size) rep++; play1(hit.dataset.r).then(r => r && seq(0)).catch(() => {}); continue; }
    const sel = hit; hush(); const p = ps.find(x => x.k === sel.dataset.k); gone.add(p.k); picks.push(p.k); sel.classList.add('out'); bub(sel);
    if (p.ok) {
      miss = 1; over = 1; combo(0); sel.classList.add('mad'); badge(sel, 0); await judge(0, 'その人は人間！', 1100); left().forEach(q => { vEl(q.k).classList.add('fool', 'out'); bub(vEl(q.k)); if (!tut) mark(q.sp, 0); }); fled = left().length; await shout(`${PIKI[fled]} にげた`, 'w'); await wait(350); sel.classList.remove('mad'); sel.querySelector('.bd').remove(); sel.insertAdjacentHTML('beforeend', '<div class="name hm">人間</div>'); break;
    }
    if (!tut) mark(p.sp, 1); combo(1); caughtN++; badge(sel, 1); await judge(1, '正解！', 650); await bust(sel, p.sp, p.g, true);
    if (left().length) { P.querySelector('.ask span').innerHTML = goal(); if (!tut) seq(0).catch(() => {}); }
  }
  over = 1; tok++; P.onclick = null; const ok = !miss;
  if (ok) { const h = vEl('a'); bub(h); h.classList.add('pass'); sfx.stamp(); await shout('全部つかまえた！', 'g'); }
  if (!tut) { today.l[1]++; if (ok && !rep) today.l[0]++; }
  const ln = (p, c) => `<div class="line ${c}"><div class="w"><div class="en">${esc(p.t)}</div>${p.j ? `<div class="ja">${p.j}</div>` : ''}</div>${tut ? '' : MINI(it.i + p.k)}</div>`;
  const L = k => 'ABCD'[ord.findIndex(p => p.k === k)];
  size('low');
  const pk = k => picks.includes(k) ? `<span class="pkd ${k === 'a' ? 'ng' : 'ok'}">${k === 'a' ? CROSS : RING}えらんだ</span>` : '';
  panel(`${res(ok, ok ? `正解！ ${PIKI[ps.length - 1]} つかまえた` : `まちがい。${caughtN ? `${PIKI[caughtN]} つかまえて、` : ''}${PIKI[fled]} にげた`)}${cam ? '' : `<div class="line"><div class="w"><div class="en">${esc(it.q)}</div>${it.jq ? `<div class="ja">${it.jq}</div>` : ''}</div>${tut ? '' : MINI(it.i + 'q')}</div>`}<p class="lab h">${L('a')}　人間${pk('a')}</p>${ln(ps[0], 'hm')}<p class="why">${it.y}</p>${ps.slice(1).map(p => `<p class="lab a">${L(p.k)}　宇宙人${pk(p.k)}</p>${ln(p, 'al2')}`).join('')}${tut ? '<div class="nx2">' + EAR + '<span>ここから本番。<b>英語の声だけ</b>で見やぶる。<br>文字は出ない。何回でも聞き直せる</span></div>' : ''}<div class="next">どこでもタップで つぎへ</div>`);
  await goOn(); return { ok, miss, rep, c: caughtN };
};

// ── 書類検査
window.enc_g = async (it, o) => {
  const d = o.day || S.day, lv = (S.it[it.i] || {}).k || 0, real = o.real, tut = o.tut, blank = !real && !tut && (d > 40 ? Math.random() < .65 : d > 20 ? Math.random() < .4 : lv > 1 && Math.random() < .4);
  size('mid'); const gold = !tut && isGold();
  $('vis').innerHTML = mkV('a', it.sp, it.i + d, 0, gold); const v = vEl('a');
  const words = s => s.trim().split(/\s+/).filter(Boolean).map(w => `<span class="t">${esc(w)}</span>`).join(' '), fake = it.x[0];
  const body = blank ? `${words(it.a)} <span class="gap"></span> ${words(it.b)}` : `${words(it.a)} <span class="t" data-f="1">${esc(real ? it.w : fake)}</span>${/^[.,?!]/.test(it.b) ? `<span>${esc(it.b[0])}</span> ${words(it.b.slice(1))}` : ' ' + words(it.b)}`;
  const mix2 = !tut && !blank && !o.plain && (real || d > 2); if (mix2) await how('N', `<h2>きょうから、本物の人間もまざる</h2><p class="ja">おかしい語があれば、それをタップ。<br><b>どこもおかしくなければ「人間だ」をおす。</b></p>`);
  panel(`<div class="paper"><h3><span>入国書類</span></h3><p class="sent ${blank ? 'view' : ''}" id="sn">${body}</p></div><div id="act">${blank ? mission('空いた所に入る語は どれ？', '字がかすれている。正しい語で、つかまえろ') : mission(`${tut ? '日本語' : '英語'}がおかしい1語を タップ`, mix2 ? 'どこもおかしくなければ「人間だ」' : '')}</div><div class="row" id="low">${!mix2 ? '' : '<button class="btn small" data-real="1">おかしい所は無い。人間だ</button>'}${tut ? '' : '<button class="btn small" data-h="1">日本語を見る</button>'}</div>`);
  let miss = 0, hint = 0; const P = $('panel');
  const showJa = () => { if (!hint) { hint = 1; const b = P.querySelector('[data-h]'); b && (b.outerHTML = ''); $('act').insertAdjacentHTML('beforebegin', `<p class="ja">${it.j}</p>`); } };
  const bad = () => { miss++; combo(0); };
  if (!blank) for (;;) {
    const b = await tapOn(P, '.t:not(.ok),[data-real],[data-h]');
    if (b.dataset.h) { showJa(); continue; }
    if (real) {
      if (b.dataset.real) { await judge(1); break; }
      bad(); b.classList.add('ok'); badge(b, 0); await judge(0); await card(`<h2>そこは正しい英語</h2><p class="ja">${miss > 1 ? 'この書類に、おかしい所は無い。本物だった。' : 'この語はこのままでいい。ほかにおかしい所はあるかな？ 無ければ「人間だ」。'}</p>${miss > 1 ? `<p class="why">${it.y}</p>` : ''}`, 'ng'); if (miss > 1) break; continue;
    }
    if (b.dataset.f) { b.classList.add('hit'); v.classList.add('p1'); await judge(1, '正解！ そこが変'); break; }
    bad(); if (!b.dataset.real) { b.classList.add('ok'); badge(b, 0); } await judge(0);
    if (b.dataset.real) { await card(`<h2>それはニセモノの書類</h2><p class="ja">どこか1語だけ、形か使い方がおかしい。意味はこう：</p><p class="why">${it.j}</p>`, 'ng'); showJa(); }
    again('もう1回。おかしいのは どこ？'); if (miss >= 3) { const f = P.querySelector('[data-f]'); f.classList.add('hit'); await shout('おかしいのは ここ', 'w'); await wait(300); break; }
  }
  const low = $('low'); low && low.remove();
  if (!real) {
    const ch = mix(blank ? [it.w, ...it.x] : [it.w, ...it.x.slice(1)]);
    $('act').innerHTML = `${mission(blank ? '空いた所に入る語は どれ？' : '正しい語に直して、つかまえろ', ' ')}<div class="chs">${ch.map(c => `<button class="ch" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
    for (let n = 0; ;) {
      const b = await tapOn($('act'), '.ch'); if (b.dataset.c === it.w) { b.classList.add('o'); await judge(1); break; }
      n++; bad(); b.classList.add('x', 'shake'); await judge(0); again('もう1回 えらぼう'); if (!tut) await card(who(it.sp, n > 1 ? '' : '「おしい。まだバレてないぞ」') + (n > 1 || tut ? `<p class="why">${it.y}</p>` : `<p class="ja">${SP[it.sp][6]}</p><p class="why">${it.j}</p>`), 'ng');
    }
  }
  const ok = !miss && !hint; if (!tut) mark(it.sp, !miss);
  const txt = `${words(it.a)} <span class="t fill">${esc(it.w)}</span>${/^[.,?!]/.test(it.b) ? `<span>${esc(it.b[0])}</span> ${words(it.b.slice(1))}` : ' ' + words(it.b)}`;
  const sn = $('sn'); sn.className = 'sent view'; sn.innerHTML = txt; $('act').innerHTML = '';
  combo(!miss); sfx.stamp();
  if (real) { v.classList.add('pass'); await shout('人間は通ってよし', 'g'); } else { await bust(v, it.sp, gold); }
  if (!miss) sfx.good(S.combo);
  P.querySelectorAll('.ja').forEach(x => x.remove());
  P.insertAdjacentHTML('afterbegin', res(miss ? 2 : 1, miss ? `${miss}回まちがえて、${real ? '人間だとわかった' : 'つかまえた'}` : real ? '正解！ 人間だった' : '正解！ つかまえた'));
  $('act').innerHTML = `${tut ? '' : `<div class="line"><p class="ja w">${it.j}</p>${MINI(it.i)}</div>`}<p class="why" style="margin-top:8px">${it.y}</p>`; P.insertAdjacentHTML('beforeend', '<div class="next">どこでもタップで つぎへ</div>');
  if (!S.set.mute && !tut) say(it.i);
  await goOn(); return { ok, miss, c: real ? 0 : 1 };
};

// ── 荷物検査（言いかえ）
window.enc_b = async (it, o) => {
  size('mid'); const tut = o.tut, main = (it.w.find(w => !w[2] && w[3]) || [0, 0, 0, 'nis'])[3], gold = !tut && isGold();
  $('vis').innerHTML = mkV('a', main, it.i + S.day, 0, gold); const V = vEl('a');
  let q = mix(it.w.map((w, i) => ({ i, e: w[0], j: w[1], s: w[2], sp: w[3] }))), n = q.length, done = 0, miss = 0, hints = 0, run1 = 0; const C = ['#20a39e', '#2e86ab', '#8f4f9f', '#39507c', '#b5532f'];
  panel(`<div class="mis"><p class="ask"><span><b class="en big">${esc(it.t)}</b>${it.j ? `<small>${it.j}</small>` : ''} と 同じ意味？</span></p><p class="sub">荷物を左右に分ける。全部分けると、正体がばれる</p></div><div class="cnt">${'<i></i>'.repeat(n)}</div><div class="belt" id="belt"></div><div class="row"><button class="btn grow" data-a="0">← ちがう</button>${tut ? '' : '<button class="btn small" data-h="1">意味を見る</button>'}<button class="btn sun grow" data-a="1">同じ →</button></div>`);
  if (!S.set.mute && !tut) { await say(it.i + 't'); await wait(120); }
  const first = {};
  while (q.length) {
    const w = q.shift(), g = document.createElement('div'); g.className = 'bag'; g.style.setProperty('--c', C[w.i % 5]); g.innerHTML = `<div>${esc(w.e)}</div>`; $('belt').replaceChildren(g); $('belt').classList.add('go'); setTimeout(() => $('belt') && $('belt').classList.remove('go'), 320); sfx.slide(); if (!S.set.mute && !tut) say(it.i + 'w' + w.i);
    let hint = 0;
    const a = await live(ok => {
      let x0 = null, dx = 0; const fin = v => { $('panel').onclick = null; ok(v); };
      $('panel').onclick = e => { const b = e.target.closest('[data-a],[data-h]'); if (!b) return; if (b.dataset.h) { if (!hint) { hint = 1; hints++; g.firstChild.insertAdjacentHTML('beforeend', `<small>${w.j}</small>`); } return; } fin(+b.dataset.a); };
      g.onpointerdown = e => { x0 = e.clientX; try { g.setPointerCapture(e.pointerId); } catch (_) {} g.style.animation = 'none'; }; g.onpointermove = e => { if (x0 === null) return; dx = e.clientX - x0; g.style.transform = `translateX(${dx}px) rotate(${dx / 14}deg)`; };
      g.onpointerup = g.onpointercancel = () => { if (x0 === null) return; x0 = null; if (Math.abs(dx) > 62) fin(dx > 0 ? 1 : 0); else { g.style.transform = ''; dx = 0; } };
    });
    const right = a === w.s, c = $('panel').querySelectorAll('.cnt i')[done];
    if (!(w.i in first)) { first[w.i] = right && !hint ? 1 : 0; if (w.sp && !tut) mark(w.sp, right); }
    badge(g, right); if (right) { done++; run1++; c.className = first[w.i] ? 'y' : 'n'; setTimeout(() => g.classList.add(a ? 'r' : 'l'), w.sp && !window.FAST ? 220 : 0); combo(1); if (w.sp) { sfx.bust(); V.classList.remove('p2'); void V.offsetWidth; V.classList.add('p2'); g.insertAdjacentHTML('beforeend', `<div class="pk">${alien(w.sp)}</div>`); } await judge(1, '', 420); V.classList.remove('p2'); }
    else { miss++; run1 = 0; combo(0); g.classList.add('shake'); await judge(0); await card((w.sp ? who(w.sp) : '<h2>それは同じ意味</h2>') + `${tut ? `<p class="ja"><b>${esc(w.e)}</b></p>` : `<div class="line"><div class="w"><div class="en">${esc(w.e)}</div><div class="ja">${w.j}</div></div>${MINI(it.i + 'w' + w.i)}</div>`}<p class="why">くらべる語は <b class="en">${esc(it.t)}</b>${it.j ? `（${it.j}）` : ''}。${w.s ? '言いかえの仲間。' : w.sp === 'han' ? '反対の意味。' : '似て見えても、意味は別。'}</p>`, 'ng'); q.push(w); }
  }
  const ok = !Object.values(first).includes(0); if (!tut) S.words = Object.assign(S.words || {}, Object.fromEntries(it.w.filter((w, i) => first[i]).map(w => [w[0], 1]).concat([[it.t, 1]])));
  $('belt').replaceChildren(); sfx.stamp(); const good = Object.values(first).filter(Boolean).length; await judge(1, ok ? '全部 正解！' : '分けおわり！'); await bust(V, main, gold);
  if (tut) { panel(`${res(ok || (good ? 2 : 0), `${n}個中 ${good}個 正解`)}<p class="why">${it.y}</p><p class="ask">つぎは本番。英語の荷物を分ける</p><div class="next">どこでもタップで つぎへ</div>`); await goOn(); return { ok, miss, c: 1 }; }
  const row = (w, i) => `<div class="${w[2] ? '' : 'no'}"><span class="en">${esc(w[0])}</span><span>${w[1]}</span></div>`;
  panel(`${res(ok || (good ? 2 : 0), `${n}個中 ${good}個 正解${ok ? '！' : ''}`)}<div class="line"><div class="w"><div class="en">${esc(it.e[0])}</div><div class="ja">${it.e[1]}</div></div>${MINI(it.i + 'e')}</div><p class="ask" style="text-align:left;font-size:15px">${esc(it.t)} の言いかえ</p><div class="wl">${it.w.filter(w => w[2]).map(row).join('')}</div><p class="ask" style="text-align:left;font-size:15px">まぎらわしい物</p><div class="wl">${it.w.filter(w => !w[2]).map(row).join('')}</div><div class="next">どこでもタップで つぎへ</div>`);
  if (!S.set.mute) say(it.i + 'e'); await goOn(); return { ok, miss, c: 1 };
};

// ── 大物の問いつめ（会話と文書で共通）
const ask = async (it, q, n, boss, o) => {
  let miss = 0; const box = $('qbox'); const lab = /^\[\d\]$/.test(q.q) ? `空らん ${q.q.slice(1, 2)} に入るのは？` : esc(q.q);
  box.innerHTML = `<p class="bq">${FACE}<span>あと${it.q.length - n}問 正解すると つかまえられる</span></p><p class="q">${lab}</p><div class="chs one">${mix(q.c).map(c => `<button class="ch" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
  for (;;) {
    const b = await tapOn(box, '.ch'); if (b.dataset.c === q.c[0]) { hush(); b.classList.add('o'); badge(b, 1); await judge(1); break; }
    miss++; combo(0); b.classList.add('x', 'shake'); badge(b, 0); boss.classList.add('p2'); setTimeout(() => boss.classList.remove('p2'), 500); await judge(0); again('もう1回 えらぼう');
    if (miss === 1) await card(who(q.sp, '「その記憶はニセモノだ」') + `<p class="ja">${SP[q.sp][6]}</p>${o.tip || ''}`, 'ng'); else { box.querySelectorAll('.ch').forEach(x => x.dataset.c !== q.c[0] && x.classList.add('x')); await card(`<h2>なんで？</h2><div class="ox"><div>${lab}</div><div><b>${esc(q.c[0])}</b></div></div><p class="why">${q.y}</p>`, 'ng'); }
  }
  hush(); mark(q.sp, !miss); combo(!miss); return miss;
};
const gauge = (n, all) => { let g = $('stage').querySelector('.gg'); if (!all) return g && g.remove(); if (!g) { g = document.createElement('div'); g.className = 'gg'; $('stage').append(g); } g.innerHTML = `<b>変装</b>${Array.from({ length: all }, (_, i) => `<i class="${i < all - n ? 'y' : ''}"></i>`).join('')}`; };
window.gauge0 = () => gauge(0, 0);
const peel = async (boss, n, all) => { gauge(n + 1, all); sfx.peel(); if (n === 0) { boss.classList.add('p1'); await shout('かつらが飛んだ', 'g'); } else { boss.classList.add('p2'); await shout('化けの皮が！', 'g'); boss.classList.remove('p2'); } };
const bigIn = async sp => { const gold = isGold(); $('vis').innerHTML = mkV('boss', sp, 'boss' + S.day + Math.random(), 0, gold); await shout('大物だ！'); return [vEl('boss'), gold]; };
const fell = async (v, sp, gold, ok, all) => { gauge(all, all); sfx.boom(); await shout('バレバレ！'); await bust(v, sp, gold); gauge(0, 0); };

// 会話と放送
window.enc_t = async (it, o) => {
  size(it.g ? 'low tiny' : 'low'); const sp = it.q[it.q.length - 1].sp; await how('T', `<h2>大物の宇宙人だ</h2><p class="ja">会話の録音を聞いて、質問に答える。<b>1問当てるごとに変装がはがれて、最後につかまえられる。</b></p><p class="ja">先に質問を読んでから聞くのがコツ。</p>`);
  const [boss, gold] = await bigIn(sp), names = [...new Set(it.l.map(l => l[0]))]; gauge(0, it.q.length);
  const table = it.g ? `<table class="gr"><tr>${it.g[0].map(x => `<th>${esc(x)}</th>`).join('')}</tr>${it.g.slice(1).map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table>` : '';
  panel(`<button class="tape" id="tape">${EAR}<span id="tl">録音を聞く</span></button>${table}<div id="qbox"><p class="sub" style="text-align:left">これから答える質問（先に読む）</p>${it.q.map(q => `<p class="q" style="margin-top:9px">・${esc(q.q)}</p>`).join('')}</div>`);
  let plays = 0, tok = 0, on = false;
  const play = async () => { const my = ++tok; plays++; on = true; $('tape').classList.add('on'); $('tl').textContent = names.length > 1 ? '会話が流れています' : '話が流れています'; for (let i = 0; i < it.l.length; i++) { const r = await say(`${it.i}l${i}`); if (my !== tok || r === null) return false; if (r === false) break; await wait(i + 1 < it.l.length && it.l[i][0] !== it.l[i + 1][0] ? 280 : 200); if (my !== tok) return false; } on = false; const t = $('tape'); if (t) { t.classList.remove('on'); $('tl').textContent = 'もう1回聞く'; } return true; };
  const stop = () => { tok++; on = false; hush(); const t = $('tape'); if (t) { t.classList.remove('on'); $('tl').textContent = 'もう1回聞く'; } };
  await live(ok => { const b = $('tape'); b.onclick = () => { b.onclick = () => { stop(); ok(); }; $('tl').textContent = '…'; play().then(r => r && ok()); setTimeout(() => { if (on && $('tl')) $('tl').textContent = '流れています（押すと質問へ）'; }, 2500); }; if (window.FASTVOICE) { ok(); } });
  $('tape').onclick = () => on ? stop() : play(); let total = 0; const ms = [];
  for (let n = 0; n < it.q.length; n++) { const m = await ask(it, it.q[n], n, boss, { tip: `<p class="ja">下で「もう1回聞く」を押して、その所だけ聞き取ろう。</p>` }); ms.push(m); total += m; stop(); if (n < it.q.length - 1) await peel(boss, n, it.q.length); }
  const ok = !total; await fell(boss, sp, gold, ok, it.q.length); today.l[1]++; if (ok && plays < 2) today.l[0]++;
  panel(`${res(ok || (ms.includes(0) ? 2 : 0), `${it.q.length}問中 ${ms.filter(m => !m).length}問 正解${ok ? '！' : ''}`)}<p class="ask" style="text-align:left">録音の中身</p>${it.l.map((l, i) => `<div class="line"><div class="w"><div class="en">${names.length > 1 ? `<span style="color:${['#0e5f69', '#a13a32', '#7a4a9c'][names.indexOf(l[0])]}">●</span> ` : ''}${esc(l[1])}</div><div class="ja">${l[2]}</div></div>${MINI(it.i + 'l' + i)}</div>`).join('')}<p class="ask" style="text-align:left">答えのわけ</p>${it.q.map((q, i) => `<div class="why"><div class="en">${esc(q.q)}</div><div class="en" style="color:#0e5f69">${esc(q.c[0])}</div>${q.y}</div>`).join('')}<button class="btn sun wide" id="go">つぎへ</button>`);
  await live(r => { $('panel').onclick = e => { if (miniOn(e)) return; if (e.target.closest('#go')) { $('panel').onclick = null; hush(); r(); } }; }); return { ok, miss: total, plays, c: 1 };
};

// 文書
window.enc_d = async (it, o) => {
  size('low tiny'); const sp = it.q[it.q.length - 1].sp; await how('D', `<h2>長い書類の大物だ</h2><p class="ja">書類を読んで、質問に答える。<b>1問当てるごとに変装がはがれて、最後につかまえられる。</b></p><p class="ja">急がなくていい。時間切れは無い。</p>`);
  const [boss, gold] = await bigIn(sp); gauge(0, it.q.length); let ln = 0; const nOf = []; const filled = {};
  const draw = (now, ja) => { ln = 0; let h = '', open = 0; for (const l of it.l) { if (l[2]) { h += (open ? '</div>' : '') + `<div class="paper"><h3><span>${esc(l[1])}</span></h3><h4>${esc(l[0])}</h4>`; open = 1; continue; } ln++; h += `<p data-n="${ln}">${esc(l[0]).replace(/\[(\d)\]/g, (m, d) => filled[d] ? `<span class="bl in">${esc(filled[d])}</span>` : `<span class="bl ${now === d ? 'now' : ''}">${d}</span>`)}${ja ? `<span class="ja">${esc(l[1])}</span>` : ''}</p>`; } return h + '</div>'; };
  const n = it.l.filter(l => !l[2]).reduce((a, l) => a + l[0].split(/\s+/).length, 0) + it.l.filter(l => l[2]).reduce((a, l) => a + l[0].split(/\s+/).length, 0);
  panel(`<div class="doc" id="doc">${draw()}</div><div id="qbox"><button class="btn sun wide" id="rd">読んだ。問いつめる</button></div>`); const t0 = Date.now();
  await live(r => { $('rd').onclick = () => r(); }); const sec = (Date.now() - t0) / 1000; let total = 0, right = 0;
  for (let i = 0; i < it.q.length; i++) {
    const q = it.q[i], bl = /^\[(\d)\]$/.exec(q.q); if (it.f) { $('doc').innerHTML = draw(bl && bl[1]); const e = $('doc').querySelector('.now'); e && e.scrollIntoView({ block: 'center' }); }
    const t1 = total; total += await ask(it, q, i, boss, { tip: '<p class="ja">書類は上にある。その所だけ、もう1回読んでみよう。</p>' });
    if (total === t1) right++; if (bl) { filled[bl[1]] = q.c[0]; $('doc').innerHTML = draw(); }
    if (i < it.q.length - 1) await peel(boss, i, it.q.length);
    else if (!it.f && q.e) {
      $('qbox').innerHTML = `<p class="ask">とどめだ。証拠の文を さわれ</p>`; $('doc').classList.add('ev'); let m = 0;
      for (;;) { const b = await tapOn($('doc'), 'p:not(.bad)'); if (+b.dataset.n === q.e) { b.classList.add('hit'); await judge(1); break; } m++; b.classList.add('bad'); await judge(0); if (m >= 2) { const e = $('doc').querySelector(`[data-n="${q.e}"]`); e.classList.add('hit'); e.scrollIntoView({ block: 'center' }); await wait(900); break; } }
      total += m ? 1 : 0; $('doc').classList.remove('ev');
    }
  }
  const ok = !total, wpm = Math.round(n / sec * 60); if (total <= 1 && wpm < 420 && wpm > 15) { S.wpm.push(wpm); if (S.wpm.length > 60) S.wpm.splice(5, 1); today.w = wpm; }
  await fell(boss, sp, gold, ok, it.q.length);
  panel(`${res(right === it.q.length || (right ? 2 : 0), `${it.q.length}問中 ${right}問 正解${right === it.q.length ? '！' : ''}`)}<div class="doc">${draw(0, 1)}<p class="ask" style="text-align:left;font-family:var(--pop)">答えのわけ</p>${it.q.map(q => `<div class="why" style="margin-bottom:8px"><div class="en">${esc(q.q)}</div><div class="en" style="color:#0e5f69">${esc(q.c[0])}</div>${q.y}</div>`).join('')}</div><button class="btn sun wide" id="go">つぎへ</button>`);
  await live(r => { $('go').onclick = () => r(); }); return { ok, miss: total, wpm, c: 1 };
};
})();
