/* 電波が弱い・無い所でも開けるようにする（リンクの中で使うため）。2回目からは、開くのも速くなる。
   - 画面（index.html）は、いつも先にネットの新しい物を取りに行く。3.5秒で来ない時・つながらない時だけ、前に開けた時の物を出す。
   - 部品（名前?v=8けた）は、中身がその8けた（sha256 の頭）と合っている物だけを残す。合わない物は残さない。全部そろってから、画面と一緒に入れかえる。
   - 動画・撮った物・記録・グループの通信には、さわらない。
   止め方: このファイルの中身を auto/tsugi/sw-stop.js に入れかえて公開する（入れてあるスマホからも消える）。 */
'use strict';
const C = 'tsugi-app', F = 'tsugi-font', BASE = new URL('./', location.href).pathname, P = BASE + (new URL(location.href).searchParams.get('p') || ''), WAIT = 3500;
const REF = /[\w-]+\.(?:js|css)\?v=[0-9a-f]{8}/g, full = r => new URL(BASE + r, location.origin).href;
const hash = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 4).map(x => x.toString(16).padStart(2, '0')).join('');

async function part(c, r) { const u = full(r); if (await c.match(u)) return true; let q; try { q = await fetch(u); } catch { return false; } if (!q.ok) return false; const b = await q.clone().arrayBuffer(); if (await hash(b) !== r.slice(-8)) return false; await c.put(u, q); return true; }
let busy = null;
const keep = r => busy = (busy || Promise.resolve()).then(async () => { const t = await r.clone().text(), L = [...new Set(t.match(REF) || [])]; if (L.length < 5) return; const c = await caches.open(C); for (const x of await Promise.all(L.map(x => part(c, x)))) if (!x) return; await c.put(new URL(P, location.origin).href, r); const ok = new Set([...L.map(full), new URL(P, location.origin).href]); for (const k of await c.keys()) if (!ok.has(k.url)) await c.delete(k); }).catch(() => {});

async function page(e) { const old = caches.open(C).then(c => c.match(new URL(P, location.origin).href)).catch(() => null);
  const net = fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { if (r.ok) e.waitUntil(keep(r.clone())); else if (r.status >= 500) throw Error('server'); return r; });
  e.waitUntil(net.catch(() => {}));
  const late = new Promise(ok => setTimeout(ok, WAIT)).then(() => old).then(r => r || net);
  return Promise.race([net, late]).catch(async x => (await old) || Promise.reject(x)); }
const asset = async q => { try { const h = await (await caches.open(C)).match(q.url); if (h) return h; } catch { } return fetch(q); };
// 字の形。中身は変わらないので、1回取ったら使い回す。一覧（css）は、出したあとで新しくしておく
async function font(e, css) { const c = await caches.open(F), h = await c.match(e.request.url), get = () => fetch(e.request).then(async r => { if (r.ok && r.type === 'cors') await c.put(e.request.url, r.clone()); return r; }); if (!h) return get(); if (css) e.waitUntil(get().catch(() => {})); return h; }

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (/^tsugi-/.test(k) && k !== C && k !== F) await caches.delete(k); await self.clients.claim(); try { const r = await fetch(new URL(P, location.origin).href, { cache: 'no-cache' }); if (r.ok) await keep(r); } catch { } })()));
self.addEventListener('fetch', e => { const q = e.request; if (q.method !== 'GET') return; const u = new URL(q.url);
  if (u.origin === location.origin) { if (q.mode === 'navigate') { if (u.pathname === P || P === BASE && u.pathname === BASE + 'index.html') e.respondWith(page(e)); } else if (u.pathname.startsWith(BASE) && /^\?v=[0-9a-f]{8}$/.test(u.search) && /^[\w-]+\.(js|css)$/.test(u.pathname.slice(BASE.length))) e.respondWith(asset(q)); return; }
  if (q.mode !== 'cors') return; if (u.origin === 'https://fonts.googleapis.com') e.respondWith(font(e, true)); else if (u.origin === 'https://fonts.gstatic.com') e.respondWith(font(e, false)); });
