/* 秒つきの動画: 撮った1投に、バックラインからホグラインまでの秒を焼きこんで、そのまま送れる1本にする。
   何投か選ぶと、題字 → 1投ずつ → まとめ、の順につないだ1本になる（練習でも試合でも）。
   ぜんぶスマホの中で作る。サーバーには何も送らない。出来上がるまで、動画の長さと同じくらいかかる。
   使い方: AKREEL.make({ items: [{ u, a, b, tb, he, sp, who, sub, ok }], title, sub, name, link, slow, cv, onP, alive }) → File
   items の a・b は使う所の始まりと終わり、tb・he は線に触れた時刻（無ければ秒は出さない） */
window.AKREEL = (() => { 'use strict';
const W = 1280, H = 720, FF = '"Zen Kaku Gothic New","Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif', NF = '"Big Shoulders Display","Arial Narrow",sans-serif', YEL = '#ffc629', RED = '#e23140', INK = '#111519';
const T1 = 1.7, T9 = 2.4, SL = .35;
const type = () => window.MediaRecorder && ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
const can = () => !!type() && !!HTMLCanvasElement.prototype.captureStream;
// 1投のうち、使う所。蹴り出しの少し前から、線を越えて1.2秒まで
const cut = c => { const tb = c.tb, he = c.he ?? (c.th != null ? c.th - .055 : null), end = c.b ?? c.dur ?? 12; if (tb != null && he > tb) return { a: Math.max(c.a || 0, (c.tk ?? tb) - .5), b: Math.min(end, he + 1.3), tb, he }; const th = c.th ?? he; return th != null ? { a: Math.max(c.a || 0, th - 4.5), b: Math.min(end, th + 1.3) } : { a: c.a || 0, b: Math.min(end, (c.a || 0) + 10) }; };
const secs = (items, slow) => items.reduce((s, x) => s + (x.b - x.a) + .5 + (slow && x.he != null ? 2 / SL : 0), 0) + (items.length > 1 ? T1 + T9 : 0);
const wait = (el, ev, ms = 9000) => new Promise((ok, ng) => { const t = setTimeout(() => { el.removeEventListener(ev, f); ng(Error('timeout')); }, ms), f = () => { clearTimeout(t); ok(); }; el.addEventListener(ev, f, { once: true }); });
async function load(x) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; const p = wait(v, 'loadeddata', 20000); v.src = x.u; await p; const q = wait(v, 'seeked'); v.currentTime = Math.max(.01, x.a); await q; return v; }
const fit = (g, s, w, size, wt, f = FF) => { do { g.font = `${wt} ${size}px ${f}`; } while (g.measureText(s).width > w && --size > 16); return size; };
// 上から見た石
function stone(g, x, y, r, a) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = '#8d9aa4'; g.fill(); g.lineWidth = r * .07; g.strokeStyle = '#0b0e11'; g.stroke(); g.beginPath(); g.arc(0, 0, r * .62, 0, 7); g.fillStyle = YEL; g.fill(); g.fillStyle = INK; g.beginPath(); if (g.roundRect) g.roundRect(-r * .13, -r * .5, r * .26, r * .78, r * .13); else g.rect(-r * .13, -r * .5, r * .26, r * .78); g.fill(); g.restore(); }
// 題字とまとめの地: 氷の上に、赤いホグライン
function ground(g, k) { g.fillStyle = INK; g.fillRect(0, 0, W, H); const y = 560; g.fillStyle = RED; g.fillRect(0, y - 7, W, 14); const x = -90 + (W * .8 + 90) * (1 - Math.pow(1 - Math.min(1, k), 3)); stone(g, x, y, 54, k * 2.2); }
function film(g, v) { const a = v.videoWidth || 16, b = v.videoHeight || 9, k = Math.min(W / a, H / b), w = a * k, h = b * k; if (w < W - 2 || h < H - 2) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); } g.drawImage(v, (W - w) / 2, (H - h) / 2, w, h); }
// 映像の上の文字。左下に大きな秒、その右に名前と日付、右上にアプリの名前
function face(g, x, s, o) {
  const y = H - 34; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; let w = 0;
  if (s) { g.font = `800 148px ${NF}`; w = 330; g.fillStyle = s.end ? YEL : INK; g.fillRect(0, H - 168, w, 168); g.fillStyle = s.end ? INK : '#fff'; g.fillText(s.t, 26, y); const q = g.measureText(s.t).width; g.font = `900 34px ${FF}`; g.fillText('秒', 34 + q, y); }
  if (x.who || x.sub) { g.font = `900 34px ${FF}`; const n = Math.min(470, Math.max(g.measureText(x.who || '').width, (g.font = `700 24px ${FF}`, g.measureText(x.sub || '').width)) + 48); g.fillStyle = '#111519d9'; g.fillRect(w, H - 100, n, 100); g.fillStyle = '#fff'; fit(g, x.who || '', n - 48, 34, 900); g.fillText(x.who || '', w + 24, H - (x.sub ? 56 : 36)); g.fillStyle = '#b9c7d2'; fit(g, x.sub || '', n - 48, 24, 700); g.fillText(x.sub || '', w + 24, H - 22); }
  if (s && s.end && x.ok != null) { const t = x.ok ? '決まった' : 'ダメ'; g.font = `900 34px ${FF}`; const q = g.measureText(t).width + 48; g.fillStyle = x.ok ? '#35b277' : '#5b6b78'; g.fillRect(0, H - 226, q, 58); g.fillStyle = '#fff'; g.fillText(t, 24, H - 185); }
  if (s && s.slow) { g.font = `900 28px ${FF}`; g.fillStyle = '#111519d9'; g.fillRect(0, 0, 150, 58); g.fillStyle = '#fff'; g.fillText('スロー', 28, 39); }
  g.font = `900 26px ${FF}`; const q = g.measureText(o.name).width; g.fillStyle = '#111519b8'; g.fillRect(W - q - 44, 0, q + 44, 52); g.fillStyle = '#fff'; g.fillText(o.name, W - q - 22, 35); }
const stat = items => { const v = items.map(x => x.sp).filter(Boolean).sort((a, b) => a - b), n = v.length, ok = items.filter(x => x.ok === 1).length, mk = items.filter(x => x.ok != null).length; return { n: items.length, mid: n ? (n % 2 ? v[n >> 1] : (v[n / 2 - 1] + v[n / 2]) / 2) : null, ok: mk ? ok : null }; };

async function make(o) {
  const ty = type(); if (!ty || !can()) throw Error('unsupported'); const items = o.items, c = o.cv || document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); if (!g) throw Error('unsupported');
  if (document.fonts?.load) await Promise.race([Promise.all([document.fonts.load(`800 90px ${NF}`, '0123456789.'), document.fonts.load(`900 40px ${FF}`, '秒決投' + (o.title || ''))]), new Promise(r => setTimeout(r, 2000))]).catch(() => {});
  const alive = o.alive || (() => true), all = secs(items, o.slow), many = items.length > 1; let gone = 0, next = load(items[0]); next.catch(() => {});
  g.fillStyle = INK; g.fillRect(0, 0, W, H); const first = await next; let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch { }
  const rec = new MediaRecorder(c.captureStream(30), { mimeType: ty, videoBitsPerSecond: 4000000 }), parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data); const end = new Promise(ok => rec.onstop = ok);
  const run = (sec, draw) => new Promise((ok, ng) => { const t0 = performance.now(), f = () => { if (!alive()) return ng(Error('stop')); const k = (performance.now() - t0) / 1000; draw(Math.min(1, k / sec)); o.onP?.(Math.min(.99, (gone + Math.min(k, sec)) / all)); if (k >= sec) { gone += sec; return ok(); } requestAnimationFrame(f); }; f(); });
  // 動画を a から b まで流しながら描く
  const play = (v, a, b, rate, draw) => new Promise((ok, ng) => { v.playbackRate = rate; const len = (b - a) / rate, t0 = performance.now(), f = () => { if (!alive()) return ng(Error('stop')); film(g, v); draw(v.currentTime); o.onP?.(Math.min(.99, (gone + Math.max(0, v.currentTime - a) / rate) / all)); if (v.currentTime >= b || v.ended) { gone += len; v.pause(); return ok(); } if (performance.now() - t0 > len * 4000 + 12000) return ng(Error('slow')); requestAnimationFrame(f); }; v.play().then(f, ng); });
  try {
    if (many) { ground(g, 0); rec.start(500); await run(T1, k => { ground(g, k * 1.25); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; fit(g, o.title, W - 160, 92, 900); g.fillText(o.title, 80, 300); g.fillStyle = YEL; fit(g, o.sub || '', W - 160, 46, 900); g.fillText(o.sub || '', 80, 376); g.fillStyle = '#b9c7d2'; g.font = `700 28px ${FF}`; g.fillText(o.name, 80, 120); }); }
    for (let i = 0; i < items.length; i++) { const x = items[i], v = i ? await next : first; if (items[i + 1]) { next = load(items[i + 1]); next.catch(() => {}); } const num = t => x.he == null || !x.sp ? null : t < x.tb ? { t: '0.00' } : t >= x.he ? { t: x.sp.toFixed(2), end: 1 } : { t: Math.min(x.sp, (t - x.tb) / (x.he - x.tb) * x.sp).toFixed(2) };
      film(g, v); face(g, x, num(x.a), o); if (rec.state === 'inactive') rec.start(500);
      await play(v, x.a, x.b, 1, t => face(g, x, num(t), o)); await run(.5, () => { film(g, v); face(g, x, num(x.b), o); });
      if (o.slow && x.he != null) { const a = Math.max(x.a, x.he - 1.6), q = wait(v, 'seeked'); v.currentTime = a; await q; await play(v, a, Math.min(x.b, x.he + .4), SL, t => { const s = num(t); if (s) s.slow = 1; face(g, x, s, o); }); }
      v.removeAttribute('src'); v.load(); }
    if (many) { const S = stat(items); await run(T9, k => { ground(g, k * 1.1); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; let px = 80; for (const [n, u, l] of [[String(S.n), '投', '投げた数'], S.mid && [S.mid.toFixed(2), '秒', '真ん中の秒'], S.ok != null && [String(S.ok), '投', '決まった']].filter(Boolean)) { g.fillStyle = '#b9c7d2'; g.font = `700 30px ${FF}`; g.fillText(l, px, 190); g.fillStyle = YEL; g.font = `800 170px ${NF}`; g.fillText(n, px, 350); const w = g.measureText(n).width; g.font = `900 40px ${FF}`; g.fillStyle = '#fff'; g.fillText(u, px + w + 10, 350); px += Math.max(w + 60, 150) + 90; } g.fillStyle = '#fff'; g.font = `900 34px ${FF}`; g.fillText(o.name, 80, 660); if (o.link) { const w = g.measureText(o.name).width; g.fillStyle = '#b9c7d2'; g.font = `700 24px ${FF}`; g.fillText(o.link, 110 + w, 660); } }); }
    rec.stop(); await end;
  } catch (e) { try { if (rec.state !== 'inactive') rec.stop(); } catch { } throw e; } finally { lock?.release?.().catch(() => {}); }
  o.onP?.(1); const t = ty.split(';')[0]; return new File(parts, (o.file || 'curling') + (t.includes('mp4') ? '.mp4' : '.webm'), { type: t }); }
return { make, cut, secs, can, stat, stone }; })();
