/* ホーム画面のアイコンと、Googleに記録を残す所。
   - 運営者のところには何も来ない。使う人の Google ドライブの「アプリ専用の場所」に、記録（barebare.json）を1つ置くだけ。許してもらうのは drive.appdata だけ。
   - 鍵は1時間で切れ、どこにも書かない。Google の画面へ移って戻る形だけを使う。
   - iPhone は、足した時のアドレスのままアイコンになる。だから記録を縮めてアドレスに付け、アイコンから初めて開いた時に写す。 */
window.GATE = (() => { 'use strict';
const L = location, N = navigator, UA = N.userAgent || '', on = document.documentElement.dataset.app === '1', ID = '427287750487-ptstmdcthga2si4ggkfdbenkar8rcjba.apps.googleusercontent.com', SC = 'https://www.googleapis.com/auth/drive.appdata', API = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files', FILE = 'barebare.json', GO = 'barebare-go';
const ios = /iPhone|iPad|iPod/.test(UA) || /Macintosh/.test(UA) && N.maxTouchPoints > 1, line = /\bLine\//i.test(UA), inapp = line || /FBAN|FBAV|Instagram|Twitter|KAKAOTALK|MicroMessenger|; wv\)/.test(UA), and = /Android/.test(UA);
const alone = () => { try { return N.standalone === true || ['standalone', 'fullscreen', 'minimal-ui'].some(m => matchMedia(`(display-mode:${m})`).matches); } catch (e) { return false; } };
const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return null; } }, rnd = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''), base = () => L.origin + L.pathname.replace(/[^/]*$/, ''), clean = () => { try { history.replaceState(null, '', L.pathname); } catch (e) {} };
let tk = null, came = null, k = '', n = '', home = false;
if (on) {
  if (!ios) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); }
  const h = L.hash.slice(1), q = new URLSearchParams(L.search); home = q.has('home');
  if (/(^|&)state=bb\./.test(h)) {
    const p = new URLSearchParams(h), g = ls(GO) || {}; ls(GO, null); clean(); came = { act: g.act, n: g.n || '', r: /^[\w-]{24}$/.test(g.r || '') ? g.r : '' };
    if (!g.w || p.get('state') !== 'bb.' + g.w || Date.now() - g.t > 36e5) came.err = '途中でやり直しになりました。もう一度押してください。'; else if (p.get('error')) came.err = p.get('error') === 'access_denied' ? 'Googleの画面で止めたので、まだ残していません。' : 'Googleにつながりませんでした。もう一度押してください。'; else if (!p.get('access_token') || !(p.get('scope') || '').split(' ').includes(SC)) came.err = 'ゆるしのチェックが入っていませんでした。もう一度押して、チェックを付けて進んでください。'; else tk = { a: p.get('access_token'), e: Date.now() + (Number(p.get('expires_in')) || 3600) * 1000 - 6e4 };
  } else if (/^[rz][\w-]{8,7000}$/.test(q.get('k') || '')) { k = q.get('k'); n = (new URLSearchParams(h).get('n') || '').slice(0, 8); }
}
const live = () => !!tk && tk.e > Date.now();
function go(act, nick, r) { if (N.onLine === false) throw Error('電波が届いていないようです。つながる所で、もう一度押してください。'); const w = rnd(); if (!ls(GO, { w, act, n: nick || '', r: r || '', t: Date.now() })) throw Error('このブラウザでは記録を残せません。プライベートでない、ふつうの画面で開いてください。'); api.open('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: ID, redirect_uri: base(), response_type: 'token', scope: SC, state: 'bb.' + w, include_granted_scopes: 'false' })); }
async function call(u, o = {}) { let r; try { r = await fetch(u, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + tk.a } }); } catch (e) { throw Error('電波が弱いようです。つながる所で、もう一度押してください。'); } if (r.status === 401) { tk = null; throw Error('時間が切れました。もう一度押してください。'); } if (!r.ok && r.status !== 404) throw Error('Googleに残せませんでした。時間をおいて、もう一度押してください。'); return r; }
const find = async () => (await (await call(API + '?' + new URLSearchParams({ spaces: 'appDataFolder', q: `name='${FILE}'`, orderBy: 'modifiedTime desc', pageSize: '10', fields: 'files(id,modifiedTime)' }))).json()).files || [];
let fid = '';
async function read() { const f = (await find())[0]; fid = f ? f.id : ''; if (!f) return null; const r = await call(`${API}/${encodeURIComponent(f.id)}?alt=media`); if (!r.ok) return null; try { return JSON.parse(await r.text()).d || null; } catch (e) { return null; } }
async function write(d) { const b = JSON.stringify({ v: 1, at: Date.now(), d }); let r = fid && await call(`${UP}/${encodeURIComponent(fid)}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: b }); if (r && r.ok) return; const m = 'bb' + rnd(); r = await call(UP + '?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + m }, body: `--${m}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FILE, parents: ['appDataFolder'] })}\r\n--${m}\r\nContent-Type: application/json\r\n\r\n${b}\r\n--${m}--` }); if (!r.ok) throw Error('Googleに残せませんでした。時間をおいて、もう一度押してください。'); fid = (await r.json()).id || ''; }
async function wipe() { for (const f of await find()) await call(`${API}/${encodeURIComponent(f.id)}`, { method: 'DELETE' }); fid = ''; }
/* アドレスに付ける形。縮められるブラウザでは縮める */
const b64 = u => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, un = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), pipe = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());
async function enc(o) { const u = new TextEncoder().encode(JSON.stringify(o)); try { return 'z' + b64(await pipe(u, CompressionStream)); } catch (e) { return 'r' + b64(u); } }
async function dec(s) { let u = un(s.slice(1)); if (s[0] === 'z') u = await pipe(u, DecompressionStream); return JSON.parse(new TextDecoder().decode(u)); }
const api = { q0: L.search, on, ios, and, line, inapp, alone, live, go, read, write, wipe, enc, dec, clean, get k() { return k; }, get n() { return n; }, get home() { return home; }, take: () => { const c = came; came = null; return c; }, open: u => { L.href = u; }, _t: { set: t => { tk = t; } } };
return api; })();

// iPhoneのアイコンから開いた時: 画面の高さが時計の帯の分だけ短く伝わる（下に帯があまる）のと、帯のすぐ下がぼやけるのをよける
(() => {
const fit = () => { const D = document.documentElement, b = document.createElement('i'); b.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top)'; document.body.append(b); const s = parseFloat(getComputedStyle(b).paddingTop) || 0; b.remove();
  const a = navigator.standalone === true && s > 0, f = innerHeight > innerWidth ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height), d = f - innerHeight, h = a && d > 0 && d <= s + 2 ? f : 0;
  D.style.setProperty('--H', h ? h + 'px' : '100%'); if (a) { D.style.setProperty('--sat', s + 29 + 'px'); D.style.background = '#fff'; } else { D.style.removeProperty('--sat'); D.style.background = ''; } };
fit(); addEventListener('resize', fit); document.addEventListener('visibilitychange', () => { if (!document.hidden) fit(); });
})();
