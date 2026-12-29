/* 記録の控え: このスマホの中だけにある記録（点、石、LSD、秒当て、止まった場所、印、描いた線）を、1つのファイルに書き出す・戻す。
   だれが、いつ: 機種を変える前、ブラウザの中身を消す前。石の控えとLSDは、試合前にチームのほかの人へ渡す時にも使う。
   戻す時は足し合わせる。同じ物は新しい方を残し、いまある記録は消さない。動画と、グループやLINEの鍵は、ファイルに入れない。
   使い方: AKKEEP.html(LINEの説明) を置いて AKKEEP.on(要素, { toast(文), done() }) */
window.AKKEEP = (() => { 'use strict';
const isM = v => !!v && typeof v === 'object' && !Array.isArray(v), num = v => Number.isFinite(v) ? v : 0;
// [置き場所, 名前, 数え方（l ならび・m 番号つき）, 同じ物かどうかの見方 か 新しさの見方, 残す数, チームに渡す物か]
const D = [
  ['tsugi-nums', '投球の数字と「決まった・ダメ」', 'm', 'u', 1e9], ['tsugi-ld', '止まった場所', 'm', 'u', 1500], ['tsugi-menu', '練習メニューの点', 'l', x => x.t + '|' + x.id, 600], ['tsugi-rock', '石の控え', 'm', 't', 1e9, 1],
  ['tsugi-lsd', 'LSDの記録', 'l', x => [x.t, x.w, x.io].join('|'), 400, 1], ['tsugi-eye', '秒を当てる', 'l', x => x.t + '|' + x.m, 300], ['tsugi-pen', '描いた線', 'm', 'u', 200]];
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, fit = (d, v) => d[2] === 'l' ? Array.isArray(v) : isM(v), size = v => Array.isArray(v) ? v.length : isM(v) ? Object.keys(v).length : 0;
const pack = team => { const k = {}; for (const d of D) if (!team || d[5]) { const v = read(d[0]); if (fit(d, v) && size(v)) k[d[0]] = v; } return { app: 'tsugi-keep', v: 1, at: Date.now(), k }; };
// よその人のファイルかもしれないので、画面の命令になる文字は落とす。深すぎる物、変な名前も入れない
const clean = (v, n = 0) => typeof v === 'string' ? v.replace(/[<>"'`&]/g, '').slice(0, 200) : typeof v === 'number' ? (Number.isFinite(v) ? v : null) : v === null || typeof v === 'boolean' ? v : n > 7 ? null : Array.isArray(v) ? v.slice(0, 5000).map(x => clean(x, n + 1)) : isM(v) ? Object.fromEntries(Object.entries(v).filter(([k]) => !/^(__proto__|constructor|prototype)$/.test(k) && !/[<>"'`&]/.test(k)).map(([k, x]) => [k, clean(x, n + 1)])) : null;
function parse(s) { let j; try { j = JSON.parse(s); } catch { throw Error('このファイルは読めません。「つぎの1投」で書き出したファイルを選んでください。'); } if (!isM(j) || j.app !== 'tsugi-keep' || !isM(j.k)) throw Error('「つぎの1投」の記録のファイルではありません。'); if (j.v !== 1) throw Error('新しい版で書き出したファイルです。この画面を開き直してから、もう一度選んでください。');
  const k = {}; for (const d of D) { const v = clean(j.k[d[0]]); if (fit(d, v)) k[d[0]] = d[2] === 'l' ? v.filter(x => isM(x) && num(x.t) > 0) : Object.fromEntries(Object.entries(v).filter(([, x]) => isM(x))); } return { at: num(j.at), k }; }
function join(d, a, b) { a = fit(d, a) ? a : d[2] === 'l' ? [] : {};
  if (d[2] === 'l') { const m = new Map(a.map(x => [d[3](x), x])); let n = 0; for (const x of b) if (!m.has(d[3](x))) { m.set(d[3](x), x); n++; } return { v: [...m.values()].sort((x, y) => x.t - y.t).slice(-d[4]), n }; }
  // 投球の数字は、みんなのスマホの分を合わせる時と同じ決め方（印は印どうし、数字は数字どうしで新しい方）
  if (d[0] === 'tsugi-nums' && window.AKST?.merge) { const v = AKST.merge(a, b), n = Object.keys(b).filter(i => v[i] && JSON.stringify(v[i]) !== JSON.stringify(a[i])).length; return { v, n }; }
  const o = { ...a }; let n = 0; for (const i in b) if (!Object.hasOwn(o, i) || num(b[i][d[3]]) > num(o[i][d[3]])) { o[i] = b[i]; n++; } const K = Object.keys(o); if (K.length > d[4]) K.sort((x, y) => num(o[x][d[3]]) - num(o[y][d[3]])).slice(0, K.length - d[4]).forEach(i => delete o[i]); return { v: o, n }; }
// 全部入れるか、何も変えないか。途中で空きが無くなったら、もとに戻す
function merge(p) { const old = {}, r = []; try { for (const d of D) if (p.k[d[0]]) { const q = join(d, read(d[0]), p.k[d[0]]); if (!q.n) continue; old[d[0]] = localStorage.getItem(d[0]); localStorage.setItem(d[0], JSON.stringify(q.v)); r.push([d[1], q.n]); } return r; } catch { for (const k in old) try { old[k] == null ? localStorage.removeItem(k) : localStorage.setItem(k, old[k]); } catch { } throw Error('このスマホの空きが足りないので、戻せませんでした。いまの記録はそのままです。'); } }
const rows = () => D.map(d => [d[1], size(read(d[0])), d[5]]).filter(x => x[1]);
const html = () => { const R = rows(); return `<div id="kpk">${R.length ? `<p>点や石の控えは、このスマホの中だけにあります。機種を変える時や、ブラウザの中身を消す前に、ファイルにしておくと戻せます。</p><ul class="kpL">${R.map(([n, c]) => `<li>${n}<b>${c}</b></li>`).join('')}</ul><button type="button" class="cta" data-all>全部をファイルにする</button>${R.some(x => x[2]) ? '<button type="button" data-team>石の控えとLSDだけをファイルにする（チームに渡す用）</button>' : ''}` : '<p>このスマホには、まだ控える記録がありません。</p>'}<h2>ファイルから戻す</h2><p>いまある記録に足します。同じ物は新しい方が残り、消える記録はありません。</p><label class="btn">ファイルを選ぶ<input type="file" class="vh" accept=".json,application/json" data-in></label><p class="kpM" role="status"></p><p class="small">ファイルに入るのは数字と印と、投げた人の名前です。動画、グループの中身、LINEの確認は入りません。</p></div>`; };
async function send(j, name) { const f = new File([JSON.stringify(j)], name, { type: 'application/json' }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (x) { if (x?.name === 'AbortError') return; } } const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
function on(el, c) { const d = new Date(), ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, q = (s, f) => { const b = el.querySelector(s); if (b) b.onclick = f; }, say = t => { el.querySelector('.kpM').textContent = t; };
  q('[data-all]', () => send(pack(), `tsugi-kiroku-${ymd}.json`)); q('[data-team]', () => send(pack(true), `tsugi-ishi-${ymd}.json`));
  el.querySelector('[data-in]').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { if (f.size > 2e7) throw Error('ファイルが大きすぎます。'); const r = merge(parse(await f.text())); if (!r.length) return say('このファイルの記録は、もう全部入っています。'); c.done?.(); say(r.map(([n, x]) => `${n} ${x}`).join('、') + ' を足しました。'); } catch (x) { say(x.message); } }; }
return { html, on, _t: { pack, parse, join, merge, clean, D } }; })();
