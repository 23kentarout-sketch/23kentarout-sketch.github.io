/* 外のページ: ホーム画面のアイコンと、記録の持ちこしと、Google。中のページ（claude.ai）では「記録ごと移る」だけを出す */
(() => {
const GT = window.GATE || {}, OUT = !!GT.on, GREADY = 1, HERE = 'https://23kentarout-sketch.github.io/barebare/', KEY = 'barebare1', KK = 'barebare-k';
let gmsg = '', ask0 = null;
const q = h => { const d = document.createElement('div'); d.innerHTML = h; return d; };
const had = o => o && o.it && Object.keys(o.it).length > 0;
const better = o => had(o) && o.v === 1 && (!had(S) || o.day > S.day || (o.day === S.day && (o.st || 0) > (S.st || 0) && Object.keys(o.it).length >= Object.keys(S.it).length) || (o.day === S.day && Object.keys(o.it).length > Object.keys(S.it).length));
const keep = o => { S = Object.assign({}, S, o); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const pack = async () => { let k = await GT.enc(S); if (k.length > 6500) { const o = JSON.parse(JSON.stringify(S)); o.cur = o.rev = null; k = await GT.enc(o); } return k; };
const sendG = async () => { await GT.write(S); S.gd = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const ready = (async () => {
  if (!OUT) return; await null; try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {}
  if (GT.k) { const mark = GT.k.length + ':' + hash(GT.k); let old = ''; try { old = localStorage.getItem(KK) || ''; } catch (e) {} if (old !== mark) { try { const o = await GT.dec(GT.k); if (better(o)) { keep(o); gmsg = `前の続き（${S.day}日目）を 移しました`; } localStorage.setItem(KK, mark); } catch (e) {} } GT.clean(); }
  const c = GT.take(); if (c) { if (c.err) gmsg = c.err; else try { const o = await GT.read(); if (better(o)) { keep(o); gmsg = 'Googleに残してあった続きを、読みこみました'; } else gmsg = had(S) ? '記録をGoogleに残しました' : 'Googleに残した記録は、まだありませんでした'; if (had(S)) await sendG(); } catch (e) { gmsg = String(e && e.message || e); } }
  if (gmsg && !window.PLAYING) home();
})();
const home = () => window.onLoaded && onLoaded();
const svg = p => `<svg viewBox="0 0 24 24" width="22" height="22" style="vertical-align:-5px" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`, SHR = svg('<path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/>'), PLS = svg('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>'), CMP = svg('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>');
const guide = async () => {
  if (ask0) { const e = ask0; ask0 = null; return e.prompt(); }
  if (GT.ios) try { history.replaceState(null, '', location.pathname + '?k=' + await pack()); } catch (e) {}
  const L = GT.inapp ? [['<b>SafariかChromeで、このページを開く</b>', 'このアプリの中では、足せない']] : GT.ios ? [[`画面の下か上の ${SHR} <b>共有</b>をおす`, '見つからない時は「…」の中にある'], [`${PLS} <b>「ホーム画面に追加」</b>をおす`, `無い時は、下へ動かすか「その他」。それでも無い時は、${CMP} をおしてSafariで開く`], ['右上の <b>「追加」</b>をおす']] : GT.and ? [['右上の <b>︙</b> をおす'], ['<b>「ホーム画面に追加」</b>か<b>「アプリをインストール」</b>をおす'], ['<b>「追加」</b>をおす']] : [['アドレスの欄の右にある<b>インストール</b>の印をおす', '無い時は、ブラウザのメニューの中']];
  const e = $('sheet'); e.innerHTML = `<div class="wrap"><div class="top"><button class="btn small" id="bk">もどる</button><h2>ホーム画面に足す</h2></div><ol class="gd">${L.map(([b, t]) => `<li>${b}${t ? `<small>${t}</small>` : ''}</li>`).join('')}</ol><p class="ja">これからは、できたアイコンから遊ぶ。今の記録も、いっしょに移る。</p></div>`; $('home').hidden = true; e.hidden = false; $('bk').onclick = () => { GT.clean(); home(); };
};
window.outBox = async box => {
  if (!box) return; box.innerHTML = '';
  if (!OUT) { if (!GT.enc) return; const a = q(`<a class="btn wide lk" target="_blank" rel="noopener" href="${HERE}"><b>ホーム画面に足す</b><small>いまの記録も、いっしょに移る</small></a>`).firstChild; box.append(a); try { if (had(S)) a.href = HERE + '?k=' + await pack(); } catch (e) {} return; }
  if (gmsg) { box.append(q(`<p class="gm">${esc(gmsg)}</p>`).firstChild); gmsg = ''; }
  if (!GT.alone() && !S.app) { const b = q('<button class="btn wide lk"><b>ホーム画面に足す</b><small>アイコンから、すぐ続きが開ける</small></button>').firstChild; b.onclick = guide; box.append(b); }
  if (GREADY) { const t = new Date(S.gd || 0), b = q(`<button class="btn small wide lk"><b>${!had(S) ? '前の続きを、Googleから読みこむ' : S.gd ? 'いまの記録を、Googleに残す' : 'Googleでログインして、記録を残す'}</b><small>${S.gd ? `最後に残したのは ${t.getMonth() + 1}/${t.getDate()} ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}` : had(S) ? 'スマホを替えても、続きから遊べる' : '前にGoogleに残した人だけ'}</small></button>`).firstChild, m = b.lastChild; b.onclick = async () => { if (GT.inapp) { m.textContent = 'このアプリの中ではログインできない。SafariかChromeで開いてね'; return; } try { if (GT.live()) { b.disabled = true; await sendG(); gmsg = '記録をGoogleに残しました'; home(); } else GT.go('sync'); } catch (e) { b.disabled = false; m.textContent = String(e && e.message || e); } }; box.append(b); }
};
window.outNote = OUT ? `<p class="ja" style="font-size:13px"><a href="policy.html">記録の扱いと、使った物</a></p>` : '';
if (OUT) {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask0 = e; }); addEventListener('appinstalled', () => { ask0 = null; S.app = 1; save(); if (!window.PLAYING) home(); });
  // 電波が無くても遊べるように、きょうから3日分の声を先に取っておく
  const pre = () => { if (navigator.connection && navigator.connection.saveData) return; const st = Math.min(80, S.st || 31); for (const d of new Set([st, st + 1, st + 2, ...(st < 41 ? [41] : []), ...(st < 51 ? [51] : [])])) if (d < 81) fetch(`a/a${d}.js${window.VER || ''}`).catch(() => {}); }; ready.then(() => setTimeout(pre, 4000));
}
home();
})();
