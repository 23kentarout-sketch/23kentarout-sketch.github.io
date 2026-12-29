/* Googleで記録を残す: 使う人の、自分の Google ドライブの「アプリ専用の場所」（appDataFolder）に、記録の控えを1つだけ置く。
   - 運営者のところには何も来ない。運営者も、ほかの利用者も見られない。運営者の置き場も使わないので、人が増えてもお金はかからない。
   - 許してもらうのは drive.appdata だけ。ふだんのドライブのファイル、メール、名前、メールアドレスは読まない（読めない）。
   - 入れる物: 数字の控え（keep.js の pack）、呼び名と投げる手、ひとりで使う時の予定・試合・振り返り。動画は入れない。
   - 鍵は1時間で切れ、この画面を閉じると消える。どこにも書かない。
   - 合わせ方: 前に残したのがこのスマホなら、いまの中身で書きかえる（消した物は消える）。ほかのスマホなら、足し合わせてから書く。このスマホが空の時は、書きかえずに戻すだけ。
   使い方: AKCLOUD.id に Google の「OAuth クライアント ID」。空なら、入口ごと出さない。AKCLOUD.set({ extra, apply, pre, done }) を先に。 */
window.AKCLOUD = (() => { 'use strict';
const ID = window.AKGID || '', FILE = 'hogukame.json', SC = 'https://www.googleapis.com/auth/drive.appdata', API = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files', K = 'tsugi-cloud', S = 'tsugi-gs';
let cb = {}, tk = null, came = null;
const ls = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }, ss = (k, v) => { try { return v === undefined ? sessionStorage.getItem(k) : v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { return null; } };
const rnd = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
const st = () => ls(K) || {}, mark = o => put(K, { ...st(), ...o }), dev = () => { let d = st().dev; if (!d) mark({ dev: d = rnd() }); return d; };
const back = () => location.origin + location.pathname.replace(/[^/]*$/, '');
// Google から戻ってきた時: 自分が出した合言葉と合う物だけ受け取り、すぐアドレスから消す
(() => { const h = location.hash.slice(1); if (!/(^|&)state=hk\./.test(h)) return; const p = new URLSearchParams(h), [w, act] = (ss(S) || '').split('|'); ss(S, null); history.replaceState(null, '', location.pathname + '#nokosu');
  if (!w || p.get('state') !== 'hk.' + w) { came = { err: '途中でやり直しになりました。もう一度押してください。' }; return; }
  if (p.get('error')) { came = { err: p.get('error') === 'access_denied' ? 'Google の画面で止めたので、何も残していません。' : 'Google につながりませんでした。もう一度押してください。' }; return; }
  if (!(p.get('scope') || '').split(' ').includes(SC)) { came = { err: '記録を残すゆるしが入っていませんでした。もう一度押して、チェックを付けて進んでください。' }; return; }
  tk = { a: p.get('access_token'), e: Date.now() + (Number(p.get('expires_in')) || 3600) * 1000 - 6e4 }; came = { act: act || 'save' }; })();
const live = () => !!tk?.a && tk.e > Date.now();
function go(act) { const w = rnd(); ss(S, w + '|' + act); if (ss(S) !== w + '|' + act) throw Error('このブラウザでは使えません。Safari か Chrome のふつうの画面で開いてください。'); location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: api.id, redirect_uri: back(), response_type: 'token', scope: SC, state: 'hk.' + w, include_granted_scopes: 'false' }); }
async function call(u, o = {}) { let r; try { r = await fetch(u, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + tk.a } }); } catch { throw Error('電波が弱いようです。つながる所で、もう一度押してください。'); } if (r.status === 401) { tk = null; throw Error('時間が切れました。もう一度押してください。'); } if (r.status === 403) { const t = await r.text().catch(() => ''); throw Error(/storageQuota/i.test(t) ? 'Google ドライブの空きが足りません。' : 'いまは Google に残せません。時間をおいて、もう一度押してください。'); } if (!r.ok && r.status !== 404) throw Error('Google に残せませんでした。時間をおいて、もう一度押してください。'); return r; }
const find = async () => { const r = await call(API + '?' + new URLSearchParams({ spaces: 'appDataFolder', q: `name='${FILE}'`, orderBy: 'modifiedTime desc', pageSize: '10', fields: 'files(id,modifiedTime)' })); return (await r.json()).files || []; };
const KP = () => window.AKKEEP._t, obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
// 振り返りの文などは、そのまま戻す（出す時に、画面の方で文字として出している）。変な名前と、深すぎる物だけ落とす
const soft = (v, n = 0) => typeof v === 'string' ? v.slice(0, 5000) : typeof v === 'number' ? (Number.isFinite(v) ? v : null) : v === null || typeof v === 'boolean' ? v : n > 8 ? null : Array.isArray(v) ? v.slice(0, 2000).map(x => soft(x, n + 1)) : obj(v) ? Object.fromEntries(Object.entries(v).filter(([k]) => !/^(__proto__|constructor|prototype)$/.test(k)).map(([k, x]) => [k, soft(x, n + 1)])) : null;
const read = async f => { const r = await call(`${API}/${encodeURIComponent(f.id)}?alt=media`); if (!r.ok) return null; const t = await r.text(); let j; try { j = JSON.parse(t); } catch { throw Error('Google にある記録が読めませんでした。前の物はそのままにしてあります。'); } const p = KP().parse(t); return { at: p.at, k: p.k, dev: typeof j.dev === 'string' ? j.dev : '', x: obj(j.x) ? soft(j.x) : {} }; };
const count = p => Object.values(p.k || {}).reduce((n, v) => n + (Array.isArray(v) ? v.length : obj(v) ? Object.keys(v).length : 0), 0) + ['ev', 'fu', 'mt'].reduce((n, k) => n + (p.x?.local?.[k]?.length || 0), 0);
async function write(id) { cb.pre?.(); const p = { ...KP().pack(), dev: dev(), x: cb.extra?.() || {} }, b = JSON.stringify(p); let r = id && await call(`${UP}/${encodeURIComponent(id)}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: b }); if (!r || r.status === 404) { const m = 'hk' + rnd(); r = await call(UP + '?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + m }, body: `--${m}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FILE, parents: ['appDataFolder'] })}\r\n--${m}\r\nContent-Type: application/json\r\n\r\n${b}\r\n--${m}--` }); if (!r.ok) throw Error('Google に残せませんでした。時間をおいて、もう一度押してください。'); } mark({ at: Date.now(), n: count(p), t: Date.now() }); return count(p); }
let busy = 0;
// 残す（ほかのスマホの分があれば、先に足す）
async function save() { if (busy) return null; busy = 1; try { cb.pre?.(); const L = await find(), r = L[0] && await read(L[0]), mine = count({ ...KP().pack(), x: cb.extra?.() || {} }); let add = 0; if (r && (r.dev !== dev() || !mine)) { const a = KP().merge(r); add = a.reduce((n, x) => n + x[1], 0) + (cb.apply?.(r.x) || 0); cb.done?.(); } return { n: await write(L[0]?.id), add }; } finally { busy = 0; } }
async function wipe() { for (const f of await find()) await call(`${API}/${encodeURIComponent(f.id)}`, { method: 'DELETE' }); const d = st().dev; put(K, { dev: d }); }
async function run(act) { return act === 'wipe' ? (await wipe(), { wiped: 1 }) : save(); }
// Google の部品（小さい窓で許してもらう、Google がすすめる形）。ホーム画面から開いた時と、部品や窓が使えない時は、Google の画面へ移って戻る形にする
let gl = null; const gis = () => window.google?.accounts?.oauth2, load = () => { if (!api.id || gl || gis() || alone()) return; gl = document.createElement('script'); gl.src = 'https://accounts.google.com/gsi/client'; gl.async = true; gl.onerror = () => { gl = null; }; document.head.append(gl); };
const alone = () => navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;
const ask = act => new Promise((ok, ng) => { if (!gis() || alone()) { go(act); return ok(false); } gis().initTokenClient({ client_id: api.id, scope: SC, include_granted_scopes: false, error_callback: e => { if (e?.type === 'popup_failed_to_open') { try { go(act); ok(false); } catch (x) { ng(x); } } else ng(Error('Google の画面を閉じたので、何も変えていません。')); }, callback: q => { if (q?.error || !q?.access_token) return ng(Error('Google の画面で止めたので、何も変えていません。')); if (!String(q.scope || '').split(' ').includes(SC)) return ng(Error('記録を残すゆるしが入っていませんでした。もう一度押して、チェックを付けて進んでください。')); tk = { a: q.access_token, e: Date.now() + (Number(q.expires_in) || 3600) * 1000 - 6e4 }; ok(true); } }).requestAccessToken(); });
// 押した時: 鍵があればすぐ、無ければ Google に許してもらってから
async function press(act) { if (!live() && !await ask(act)) return null; return run(act); }
const api = { id: ID, on: () => !!api.id, set: o => { cb = o; }, st, live, load, press, run, take: () => { const c = came; came = null; return c; }, forget: () => { try { localStorage.removeItem(K); } catch { } ss(S, null); tk = null; }, _t: { count, find, write, save, setTk: t => { tk = t; } } };
return api; })();
